<?php

namespace OCA\DuplicateFinder\Service;

use OCA\DuplicateFinder\AppInfo\Application;
use OCA\DuplicateFinder\Db\FileDuplicate;
use OCA\DuplicateFinder\Db\FileDuplicateMapper;
use OCA\DuplicateFinder\Db\FileInfo;
use OCP\AppFramework\Db\DoesNotExistException;
use OCP\AppFramework\Db\Entity;
use OCP\AppFramework\Db\MultipleObjectsReturnedException;
use OCP\Lock\ILockingProvider;
use Psr\Log\LoggerInterface;

class FileDuplicateService
{
    /** @var FileDuplicateMapper */
    private $mapper;
    /** @var LoggerInterface */
    private $logger;
    /** @var FileInfoService */
    private $fileInfoService;
    /** @var OriginFolderService */
    private $originFolderService;
    /** @var ?string */
    private $currentUserId = null;
    /** @var ILockingProvider */
    private $lockingProvider;
    /** @var ?SurplusRowsMerger */
    private $surplusRowsMerger;

    public function __construct(
        LoggerInterface $logger,
        FileDuplicateMapper $mapper,
        FileInfoService $fileInfoService,
        OriginFolderService $originFolderService,
        ILockingProvider $lockingProvider,
        private LivePhotoStatusService $livePhotoStatusService,
        ?SurplusRowsMerger $surplusRowsMerger = null
    ) {
        $this->mapper = $mapper;
        $this->logger = $logger;
        $this->fileInfoService = $fileInfoService;
        $this->originFolderService = $originFolderService;
        $this->lockingProvider = $lockingProvider;
        $this->surplusRowsMerger = $surplusRowsMerger;
    }

    public function setCurrentUserId(?string $userId): void
    {
        $this->currentUserId = $userId;
        if ($this->originFolderService !== null) {
            $this->originFolderService->setUserId($userId);
        }
    }

    /**
     * @return FileDuplicate
     */
    public function enrich(FileDuplicate $duplicate): FileDuplicate
    {
        $files = $duplicate->getFiles();

        // Track unique node IDs to prevent showing the same file multiple times
        $seenNodeIds = [];
        $uniqueFiles = [];

        // Iterate through each FileInfo object to enrich it
        foreach ($files as $key => $fileInfo) {
            // Enrich the FileInfo object
            $files[$key] = $this->fileInfoService->enrich($fileInfo);

            // A file Nextcloud cannot find any more is no copy to offer: it is listed as a duplicate
            // of files that are still there but deleting it can only fail (issue 183). The entry
            // stays in the database, the clean up job removes it once the file is known to be gone.
            if (!$files[$key]->getNodeId()) {
                $this->logger->debug('Skipping a duplicate entry whose file cannot be found: {path}', [
                    'path' => $fileInfo->getPath(),
                ]);

                continue;
            }

            // Skip if we've already seen this node ID (same physical file)
            if (isset($seenNodeIds[$files[$key]->getNodeId()])) {
                continue;
            }

            $seenNodeIds[$files[$key]->getNodeId()] = true;

            if ($this->currentUserId !== null && $this->currentUserId !== '') {
                $rawPath = $fileInfo->getPath();
                $isForeignUserTree = preg_match('#^/([^/]+)/files/#', $rawPath, $pathMatches) === 1
                    && $pathMatches[1] !== $this->currentUserId;
                if ($isForeignUserTree) {
                    $files[$key]->setIsInOriginFolder(
                        $this->originFolderService->isMountedFileProtected((int)$files[$key]->getNodeId())
                    );
                } else {
                    $normalizedPath = preg_replace('#^/[^/]+/files/#', '/', $rawPath);
                    $protectionInfo = $this->originFolderService->isPathProtected($normalizedPath);
                    $files[$key]->setIsInOriginFolder($protectionInfo['isProtected']);
                }
            } else {
                $files[$key]->setIsInOriginFolder(false);
            }

            $uniqueFiles[] = $files[$key];
        }

        if ($this->currentUserId !== null) {
            $this->livePhotoStatusService->markMissingVideos($uniqueFiles, $this->currentUserId);
        }

        // Sort the enriched FileInfo objects
        uasort($uniqueFiles, function (FileInfo $a, FileInfo $b) {
            return strnatcmp($a->getPath(), $b->getPath());
        });

        // Set the sorted and enriched FileInfo objects back to the duplicate
        $duplicate->setFiles(array_values($uniqueFiles));

        return $duplicate;
    }

    /**
     * @param string|null $type
     * @param string|null $user
     * @param int $page
     * @param int $pageSize
     * @param bool $enrich
     * @param array<array<string>>|null $orderBy
     * @param int $minSize Minimum file size in bytes (0 disables filtering)
     * @param int|null $startOffset Explicit starting DB offset (overrides page-based offset when provided)
     * @return array<string, FileDuplicate|int|mixed>
     */
    public function findAll(
        ?string $type = null,
        ?string $user = null,
        int $page = 1,
        int $pageSize = 20,
        bool $enrich = false,
        ?array $orderBy = [['hash'], ['type']],
        int $minSize = 0,
        ?int $startOffset = null
    ): array {
        $pageSize = max(1, $pageSize);
        $this->setCurrentUserId($user);
        $this->logger->debug('Finding duplicates with parameters: type={type}, user={user}, page={page}, pageSize={pageSize}, enrich={enrich}', [
            'type' => $type ?? 'all',
            'user' => $user ?? 'none',
            'page' => $page,
            'pageSize' => $pageSize,
            'enrich' => $enrich ? 'true' : 'false',
        ]);

        $result = [];
        $isLastFetched = false;
        $entities = [];
        $offset = 0;
        $currentOffset = $startOffset !== null
            ? max(0, $startOffset)
            : max(0, ($page - 1) * $pageSize);
        $nextOffset = $currentOffset;

        while (count($result) < $pageSize && !$isLastFetched) {
            $offset = $currentOffset;
            $entities = $minSize > 0
                ? $this->mapper->findAll($user, $pageSize, $offset, $orderBy, $type, $minSize)
                : $this->mapper->findAll($user, $pageSize, $offset, $orderBy, $type);

            $consumedInBatch = 0;
            foreach ($entities as $entity) {
                $consumedInBatch++;
                if (($type === 'acknowledged' && !$entity->isAcknowledged())
                    || ($type === 'unacknowledged' && $entity->isAcknowledged())) {
                    continue;
                }
                if ($user !== null) {
                    $entity = $this->stripFilesWithoutAccessRights($entity, $user);
                    if (count($entity->getFiles()) <= 1) {
                        continue;
                    }
                }
                if ($enrich) {
                    $entity = $this->enrich($entity);
                }
                if (count($entity->getFiles()) > 1) {
                    if ($type === 'acknowledged' && $entity->isAcknowledged()) {
                        $result[] = $entity;
                    } elseif ($type === 'unacknowledged' && !$entity->isAcknowledged()) {
                        $result[] = $entity;
                    } elseif ($type === 'all' || $type === null) {
                        $result[] = $entity;
                    }
                    if (count($result) >= $pageSize) {
                        break;
                    }
                }
            }

            $nextOffset = $offset + $consumedInBatch;
            $stoppedMidBatch = $consumedInBatch < count($entities);
            $isLastFetched = !$stoppedMidBatch && count($entities) < $pageSize;
            if (count($result) < $pageSize && !$isLastFetched) {
                $currentOffset += $pageSize;
            }
        }

        $this->logger->debug('Found {count} duplicates', ['count' => count($result)]);

        return [
            'entities' => $result,
            'pageKey' => $offset,
            'nextOffset' => $nextOffset,
            'isLastFetched' => $isLastFetched,
        ];
    }

    private function stripFilesWithoutAccessRights(
        FileDuplicate $duplicate,
        string $user
    ): FileDuplicate {
        $files = $this->fileInfoService->findByHash($duplicate->getHash(), $duplicate->getType());

        $accessibleFiles = [];
        foreach ($files as $fileInfo) {
            if ($this->fileInfoService->hasAccessRight($fileInfo, $user)) {
                $accessibleFiles[] = $fileInfo;
            }
        }

        $duplicate->setFiles($accessibleFiles);

        return $duplicate;
    }

    public function find(string $hash, string $type = 'file_hash'): FileDuplicate
    {
        return $this->mapper->find($hash, $type);
    }

    public function update(FileDuplicate $fileDuplicate): Entity
    {
        $fileDuplicate->setKeepAsPrimary(true);
        $fileDuplicate = $this->mapper->update($fileDuplicate);
        $fileDuplicate->setKeepAsPrimary(false);

        return $fileDuplicate;
    }

    public function getOrCreate(string $hash, string $type = 'file_hash'): FileDuplicate
    {
        try {
            $fileDuplicate = $this->mapper->find($hash, $type);
        } catch (MultipleObjectsReturnedException $e) {
            // Several rows already exist for this hash/type (e.g. many
            // empty files sharing the same hash), reuse the oldest one
            // instead of inserting yet another row, which would only grow
            // the collision and make this exception recur on every scan.
            $fileDuplicate = $this->mapper->findFirst($hash, $type);
        } catch (\Exception $e) {
            if (!($e instanceof DoesNotExistException)) {
                $this->logger->error('A unknown exception occured', ['app' => Application::ID, 'exception' => $e]);
            }
            $fileDuplicate = new FileDuplicate($hash, $type);
            $fileDuplicate->setKeepAsPrimary(true);
            $fileDuplicate = $this->mapper->insert($fileDuplicate);
            $fileDuplicate->setKeepAsPrimary(false);
        }

        return $fileDuplicate;
    }

    /**
     * Drop the duplicate group of a hash once fewer than two file entries are left in it.
     */
    public function removeIfOrphaned(?string $hash, string $type = 'file_hash'): void
    {
        if ($hash === null || $hash === '') {
            return;
        }
        if ($this->fileInfoService->countByHash($hash, $type) < 2) {
            $this->delete($hash, $type);
        }
    }

    public function delete(string $hash, string $type = 'file_hash'): ?FileDuplicate
    {
        try {
            // Try to find the duplicate first
            $fileDuplicate = $this->mapper->find($hash, $type);

            // Try to delete associated files first
            $files = $fileDuplicate->getFiles();
            $failedFiles = [];

            foreach ($files as $fileInfo) {
                try {
                    // Try to release any locks first
                    try {
                        $this->lockingProvider->releaseAll($fileInfo->getPath(), ILockingProvider::LOCK_SHARED);
                    } catch (\Exception $e) {
                        $this->logger->warning('Failed to release locks, continuing anyway', [
                            'path' => $fileInfo->getPath(),
                            'error' => $e->getMessage(),
                        ]);
                    }

                    $this->fileInfoService->delete($fileInfo);
                } catch (\Exception $e) {
                    $this->logger->warning('Failed to delete file info, continuing with others', [
                        'path' => $fileInfo->getPath(),
                        'error' => $e->getMessage(),
                    ]);
                    $failedFiles[] = $fileInfo->getPath();
                }
            }

            if (!empty($failedFiles)) {
                $this->logger->warning('Some files failed to delete', [
                    'hash' => $hash,
                    'failedFiles' => $failedFiles,
                ]);
            }

            // Now delete the duplicate entry
            $this->mapper->delete($fileDuplicate);

            return $fileDuplicate;

        } catch (DoesNotExistException $e) {
            return null;
        } catch (MultipleObjectsReturnedException $e) {
            // Several rows for one hash (issue 178) are the same group several times: drop them all
            $this->mapper->deleteByHash($hash, $type);

            return null;
        } catch (\Exception $e) {
            $this->logger->error('Failed to delete duplicate', [
                'hash' => $hash,
                'type' => $type,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
            ]);

            throw new \RuntimeException('Failed to delete duplicate: ' . $e->getMessage(), 0, $e);
        }
    }

    public function clear(): void
    {
        $this->mapper->clear();
    }

    /**
     * Delete the surplus rows of the groups that share a hash and a type, within a time budget
     * (see SurplusRowsMerger). Never throws: it is called at the start of a background job that has
     * its own work to do.
     *
     * @return int The number of rows deleted
     */
    public function mergeSurplusRows(float $timeBudget = 20.0): int
    {
        if ($this->surplusRowsMerger === null) {
            return 0;
        }

        try {
            return $this->surplusRowsMerger->run($timeBudget)['removed'];
        } catch (\Throwable $e) {
            $this->logger->warning('Could not merge the surplus duplicate group rows: {message}', [
                'app' => 'duplicatefinder',
                'message' => $e->getMessage(),
                'exception' => $e,
            ]);

            return 0;
        }
    }

    public function getTotalCount(string $type = 'unacknowledged', ?string $user = null, int $minSize = 0): int
    {
        return $minSize > 0
            ? $this->mapper->getTotalCount($type, $user, $minSize)
            : $this->mapper->getTotalCount($type, $user);
    }
}
