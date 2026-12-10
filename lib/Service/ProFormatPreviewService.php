<?php

declare(strict_types=1);

namespace OCA\DuplicateFinder\Service;

use OCA\DuplicateFinder\AppInfo\Application;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\Files\FileInfo as NodeInfo;
use OCP\IDBConnection;
use Psr\Log\LoggerInterface;

/**
 * Computes a 100% local, read-only summary of indexed user files eligible for the
 * four advanced detection packs of Duplicate Finder Pro v0.2 (documents/PDF, modern
 * photos & RAW bursts, video/audio media, and archives).
 *
 * Performs zero external network requests and zero telemetry. Walks duplicatefinder_finfo
 * in bounded primary-key windows so memory usage stays constant even on large instances.
 */
class ProFormatPreviewService
{
    public const PACK_DOCUMENTS = 'documents';
    public const PACK_PHOTOS = 'photos';
    public const PACK_MEDIA = 'media';
    public const PACK_ARCHIVES = 'archives';

    private const TABLE_NAME = 'duplicatefinder_finfo';
    private const BATCH_SIZE = 2000;

    /**
     * @var array<string, string>
     */
    private const EXTENSION_TO_PACK = [
        // 1. Documents & PDF
        'pdf' => self::PACK_DOCUMENTS,
        'docx' => self::PACK_DOCUMENTS,
        'doc' => self::PACK_DOCUMENTS,
        'odt' => self::PACK_DOCUMENTS,
        'xlsx' => self::PACK_DOCUMENTS,
        'pptx' => self::PACK_DOCUMENTS,

        // 2. Modern photos, RAW & bursts
        'heic' => self::PACK_PHOTOS,
        'heif' => self::PACK_PHOTOS,
        'avif' => self::PACK_PHOTOS,
        'webp' => self::PACK_PHOTOS,
        'dng' => self::PACK_PHOTOS,
        'cr2' => self::PACK_PHOTOS,
        'cr3' => self::PACK_PHOTOS,
        'nef' => self::PACK_PHOTOS,
        'arw' => self::PACK_PHOTOS,

        // 3. Video & Audio
        'mp4' => self::PACK_MEDIA,
        'mkv' => self::PACK_MEDIA,
        'mov' => self::PACK_MEDIA,
        'webm' => self::PACK_MEDIA,
        'avi' => self::PACK_MEDIA,
        'mp3' => self::PACK_MEDIA,
        'flac' => self::PACK_MEDIA,
        'm4a' => self::PACK_MEDIA,
        'wav' => self::PACK_MEDIA,
        'ogg' => self::PACK_MEDIA,

        // 4. Archives without extraction
        'zip' => self::PACK_ARCHIVES,
        'tar' => self::PACK_ARCHIVES,
        'gz' => self::PACK_ARCHIVES,
        'tgz' => self::PACK_ARCHIVES,
        '7z' => self::PACK_ARCHIVES,
    ];

    private IDBConnection $db;
    private LoggerInterface $logger;

    public function __construct(IDBConnection $db, LoggerInterface $logger)
    {
        $this->db = $db;
        $this->logger = $logger;
    }

    /**
     * @return array{
     *     totalFiles: int,
     *     totalBytes: int,
     *     packs: array{
     *         documents: array{files: int, bytes: int},
     *         photos: array{files: int, bytes: int},
     *         media: array{files: int, bytes: int},
     *         archives: array{files: int, bytes: int}
     *     }
     * }
     */
    public static function emptyPreview(): array
    {
        return [
            'totalFiles' => 0,
            'totalBytes' => 0,
            'packs' => [
                self::PACK_DOCUMENTS => ['files' => 0, 'bytes' => 0],
                self::PACK_PHOTOS => ['files' => 0, 'bytes' => 0],
                self::PACK_MEDIA => ['files' => 0, 'bytes' => 0],
                self::PACK_ARCHIVES => ['files' => 0, 'bytes' => 0],
            ],
        ];
    }

    /**
     * Classify a file path into one of the four Pro format packs, or null if not eligible.
     */
    public static function classifyPath(string $path): ?string
    {
        $trimmed = trim($path);
        if ($trimmed === '') {
            return null;
        }
        $normalized = str_replace('\\', '/', $trimmed);
        $base = basename($normalized);
        $dotPos = strrpos($base, '.');
        if ($dotPos === false || $dotPos === 0 || $dotPos === strlen($base) - 1) {
            return null;
        }
        $ext = strtolower(substr($base, $dotPos + 1));

        return self::EXTENSION_TO_PACK[$ext] ?? null;
    }

    /**
     * Determine whether an indexed row path belongs to the user's own files tree
     * rather than a shared view mounted inside another user's tree.
     */
    public static function isOwnStoragePath(string $path, string $userId): bool
    {
        if ($userId === '' || $path === '') {
            return false;
        }
        $normalized = str_replace('\\', '/', $path);
        if (preg_match('#^/([^/]+)/files(?:/|$)#', $normalized, $matches) === 1) {
            return $matches[1] === $userId;
        }

        return true;
    }

    /**
     * Pure aggregation helper over an iterable of rows with keys {path, size}.
     *
     * @param iterable<array{path?: mixed, size?: mixed}> $rows
     * @return array{
     *     totalFiles: int,
     *     totalBytes: int,
     *     packs: array{
     *         documents: array{files: int, bytes: int},
     *         photos: array{files: int, bytes: int},
     *         media: array{files: int, bytes: int},
     *         archives: array{files: int, bytes: int}
     *     }
     * }
     */
    public static function aggregateRows(iterable $rows, ?string $userId = null): array
    {
        $preview = self::emptyPreview();

        foreach ($rows as $row) {
            $path = isset($row['path']) ? (string)$row['path'] : '';
            $size = isset($row['size']) ? (int)$row['size'] : 0;
            if ($path === '' || $size <= 0) {
                continue;
            }
            if ($userId !== null && !self::isOwnStoragePath($path, $userId)) {
                continue;
            }
            $pack = self::classifyPath($path);
            if ($pack === null) {
                continue;
            }

            $preview['totalFiles']++;
            $preview['totalBytes'] += $size;
            $preview['packs'][$pack]['files']++;
            $preview['packs'][$pack]['bytes'] += $size;
        }

        return $preview;
    }

    /**
     * Compute the local Pro format preview summary for the given Nextcloud user.
     *
     * @return array{
     *     totalFiles: int,
     *     totalBytes: int,
     *     packs: array{
     *         documents: array{files: int, bytes: int},
     *         photos: array{files: int, bytes: int},
     *         media: array{files: int, bytes: int},
     *         archives: array{files: int, bytes: int}
     *     }
     * }
     */
    public function getPreviewForUser(string $userId): array
    {
        if ($userId === '' || str_contains($userId, "\0")) {
            return self::emptyPreview();
        }

        $preview = self::emptyPreview();
        $lastId = 0;

        try {
            while (true) {
                $qb = $this->db->getQueryBuilder();
                $qb->select('id', 'path', 'size')
                    ->from(self::TABLE_NAME)
                    ->where($qb->expr()->gt('id', $qb->createNamedParameter($lastId, IQueryBuilder::PARAM_INT)))
                    ->andWhere($qb->expr()->eq('owner', $qb->createNamedParameter($userId, IQueryBuilder::PARAM_STR)))
                    ->andWhere($qb->expr()->eq('ignored', $qb->createNamedParameter(false, IQueryBuilder::PARAM_BOOL)))
                    ->andWhere($qb->expr()->gt('size', $qb->createNamedParameter(0, IQueryBuilder::PARAM_INT)))
                    ->andWhere($qb->expr()->orX(
                        $qb->expr()->isNull('mimetype'),
                        $qb->expr()->neq('mimetype', $qb->createNamedParameter(NodeInfo::MIMETYPE_FOLDER, IQueryBuilder::PARAM_STR))
                    ))
                    ->orderBy('id', 'ASC')
                    ->setMaxResults(self::BATCH_SIZE);

                $result = $qb->executeQuery();
                $rows = $result->fetchAll();
                $result->closeCursor();

                if (!is_array($rows) || $rows === []) {
                    break;
                }

                foreach ($rows as $row) {
                    $rowId = isset($row['id']) ? (int)$row['id'] : 0;
                    if ($rowId > $lastId) {
                        $lastId = $rowId;
                    }
                    $path = isset($row['path']) ? (string)$row['path'] : '';
                    $size = isset($row['size']) ? (int)$row['size'] : 0;
                    if ($path === '' || $size <= 0 || !self::isOwnStoragePath($path, $userId)) {
                        continue;
                    }
                    $pack = self::classifyPath($path);
                    if ($pack === null) {
                        continue;
                    }

                    $preview['totalFiles']++;
                    $preview['totalBytes'] += $size;
                    $preview['packs'][$pack]['files']++;
                    $preview['packs'][$pack]['bytes'] += $size;
                }

                if (count($rows) < self::BATCH_SIZE) {
                    break;
                }
            }
        } catch (\Throwable $e) {
            $this->logger->debug('Could not compute local Pro format preview: ' . $e->getMessage(), [
                'app' => Application::ID,
                'user' => $userId,
            ]);

            return self::emptyPreview();
        }

        return $preview;
    }
}
