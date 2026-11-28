<?php

namespace OCA\DuplicateFinder\Command;

use OCA\DuplicateFinder\Db\FileInfoMapper;
use OCA\DuplicateFinder\Service\ShareService;
use OCA\DuplicateFinder\Utils\CMDUtils;
use OCP\IUser;
use OCP\IUserManager;
use Symfony\Component\Console\Command\Command;
use Symfony\Component\Console\Helper\Table;
use Symfony\Component\Console\Input\InputInterface;
use Symfony\Component\Console\Input\InputOption;
use Symfony\Component\Console\Output\OutputInterface;

/**
 * Read-only duplicate storage statistics report for Nextcloud administrators:
 * totals, per-user reclaimable breakdown, top file extensions, and top wasted folders.
 */
class DuplicateStats extends Command
{
    private const BATCH_SIZE = 200;
    private const DEFAULT_TOP = 10;
    private const MAX_TOP = 100;

    /** @var FileInfoMapper */
    private $fileInfoMapper;

    /** @var IUserManager */
    private $userManager;

    /** @var ?ShareService */
    private $shareService;

    /** @var array<string, array<string>> */
    private $receivedSharePrefixesByUser = [];

    public function __construct(
        FileInfoMapper $fileInfoMapper,
        IUserManager $userManager,
        ?ShareService $shareService = null
    ) {
        parent::__construct('duplicates:stats');

        $this->fileInfoMapper = $fileInfoMapper;
        $this->userManager = $userManager;
        $this->shareService = $shareService;
    }

    protected function configure(): void
    {
        $this
            ->setDescription('Read-only duplicate storage statistics: totals, per-user reclaimable space, top extensions, and top wasted folders')
            ->addOption('user', 'u', InputOption::VALUE_REQUIRED | InputOption::VALUE_IS_ARRAY, 'Limit statistics to one or more specific users')
            ->addOption('min-size', 'm', InputOption::VALUE_REQUIRED, 'Only count files of at least this size, in bytes or with a unit (500K, 10M, 1G)', '1')
            ->addOption('top', 't', InputOption::VALUE_REQUIRED, 'Maximum number of top extensions and top folders to display (1-100)', (string)self::DEFAULT_TOP)
            ->addOption('output', null, InputOption::VALUE_REQUIRED, 'Output format: table or json', 'table')
            ->addOption('include-shared', null, InputOption::VALUE_NONE, 'Include shared views of files in other users\' trees (excluded by default)');
    }

    protected function execute(InputInterface $input, OutputInterface $output): int
    {
        $format = strtolower((string)$input->getOption('output'));
        if (!in_array($format, ['table', 'json'], true)) {
            $output->writeln('<error>Unknown output format "' . $input->getOption('output') . '", use table or json.</error>');

            return Command::FAILURE;
        }

        $minSizeRaw = (string)$input->getOption('min-size');
        $minSize = CMDUtils::parseSize($minSizeRaw);
        if ($minSize === null) {
            $output->writeln('<error>Invalid --min-size "' . $minSizeRaw . '", use a number of bytes or a unit such as 500K, 10M or 1G.</error>');

            return Command::FAILURE;
        }

        $topRaw = (string)$input->getOption('top');
        if (!ctype_digit($topRaw) || (int)$topRaw < 1 || (int)$topRaw > self::MAX_TOP) {
            $output->writeln('<error>Invalid --top "' . $topRaw . '", use a whole number between 1 and ' . self::MAX_TOP . '.</error>');

            return Command::FAILURE;
        }
        $top = (int)$topRaw;

        $selectedUsers = array_values(array_unique(array_filter(
            array_map('strval', (array)$input->getOption('user')),
            static function (string $uid): bool {
                return trim($uid) !== '';
            }
        )));
        foreach ($selectedUsers as $uid) {
            if (!$this->userManager->userExists($uid)) {
                $output->writeln('<error>User "' . $uid . '" is unknown.</error>');

                return Command::FAILURE;
            }
        }

        $includeShared = (bool)$input->getOption('include-shared');
        $report = $this->computeStats($minSize, $top, $selectedUsers, $includeShared);

        return $format === 'json'
            ? $this->renderJson($output, $report)
            : $this->renderTable($output, $report);
    }

    /**
     * @param array<string> $selectedUsers
     * @return array<string, mixed>
     */
    private function computeStats(int $minSize, int $top, array $selectedUsers, bool $includeShared): array
    {
        $userFilter = $selectedUsers !== [] ? array_flip($selectedUsers) : null;
        $totalGroups = 0;
        $totalFiles = 0;
        $totalRedundant = 0;
        $totalReclaimable = 0;

        $byUser = [];
        $byExtension = [];
        $byFolder = [];

        foreach ($this->streamGroupsWithCopies($minSize, $includeShared) as $group) {
            $files = $group['files'];
            if ($userFilter !== null) {
                $files = array_values(array_filter(
                    $files,
                    static function (array $file) use ($userFilter): bool {
                        $owner = self::resolveOwner($file);

                        return $owner !== '' && isset($userFilter[$owner]);
                    }
                ));
                if (count($files) <= 1) {
                    continue;
                }
            }

            $copies = count($files);
            if ($copies <= 1) {
                continue;
            }
            $size = max(0, (int)$group['size']);
            $redundant = $copies - 1;
            $reclaimable = $redundant * $size;

            $totalGroups++;
            $totalFiles += $copies;
            $totalRedundant += $redundant;
            $totalReclaimable += $reclaimable;

            // Extension aggregation
            $ext = self::extractGroupExtension($files);
            if (!isset($byExtension[$ext])) {
                $byExtension[$ext] = [
                    'extension' => $ext,
                    'groups' => 0,
                    'files' => 0,
                    'redundant_copies' => 0,
                    'reclaimable_bytes' => 0,
                ];
            }
            $byExtension[$ext]['groups']++;
            $byExtension[$ext]['files'] += $copies;
            $byExtension[$ext]['redundant_copies'] += $redundant;
            $byExtension[$ext]['reclaimable_bytes'] += $reclaimable;

            // Per-user attribution
            $copiesPerUser = [];
            foreach ($files as $file) {
                $owner = self::resolveOwner($file);
                if ($owner === '') {
                    $owner = '(shared/unknown)';
                }
                $copiesPerUser[$owner] = ($copiesPerUser[$owner] ?? 0) + 1;
            }
            foreach ($copiesPerUser as $owner => $userCopies) {
                if (!isset($byUser[$owner])) {
                    $byUser[$owner] = [
                        'user' => $owner,
                        'groups' => 0,
                        'files' => 0,
                        'redundant_copies' => 0,
                        'reclaimable_bytes' => 0,
                    ];
                }
                $userRedundant = count($copiesPerUser) === 1
                    ? $redundant
                    : min($userCopies, $redundant);
                $byUser[$owner]['groups']++;
                $byUser[$owner]['files'] += $userCopies;
                $byUser[$owner]['redundant_copies'] += $userRedundant;
                $byUser[$owner]['reclaimable_bytes'] += $userRedundant * $size;
            }

            // Per-folder attribution
            $copiesPerFolder = [];
            foreach ($files as $file) {
                $folder = self::extractParentFolder((string)($file['path'] ?? ''));
                $copiesPerFolder[$folder] = ($copiesPerFolder[$folder] ?? 0) + 1;
            }
            foreach ($copiesPerFolder as $folder => $folderCopies) {
                if (!isset($byFolder[$folder])) {
                    $byFolder[$folder] = [
                        'folder' => $folder,
                        'groups' => 0,
                        'files' => 0,
                        'reclaimable_bytes' => 0,
                    ];
                }
                $folderWaste = min($folderCopies, $redundant) * $size;
                $byFolder[$folder]['groups']++;
                $byFolder[$folder]['files'] += $folderCopies;
                $byFolder[$folder]['reclaimable_bytes'] += $folderWaste;
            }
        }

        $userRows = array_values($byUser);
        usort($userRows, static function (array $a, array $b): int {
            return ($b['reclaimable_bytes'] <=> $a['reclaimable_bytes'])
                ?: ($b['groups'] <=> $a['groups'])
                ?: strcmp($a['user'], $b['user']);
        });
        foreach ($userRows as &$uRow) {
            $uRow['reclaimable_human'] = CMDUtils::formatSize($uRow['reclaimable_bytes']);
        }
        unset($uRow);

        $extRows = array_values($byExtension);
        usort($extRows, static function (array $a, array $b): int {
            return ($b['reclaimable_bytes'] <=> $a['reclaimable_bytes'])
                ?: ($b['groups'] <=> $a['groups'])
                ?: strcmp($a['extension'], $b['extension']);
        });
        $extRows = array_slice($extRows, 0, $top);
        foreach ($extRows as &$eRow) {
            $eRow['reclaimable_human'] = CMDUtils::formatSize($eRow['reclaimable_bytes']);
            $eRow['share_pct'] = $totalReclaimable > 0
                ? (int)round(($eRow['reclaimable_bytes'] / $totalReclaimable) * 100)
                : 0;
        }
        unset($eRow);

        $folderRows = array_values($byFolder);
        usort($folderRows, static function (array $a, array $b): int {
            return ($b['reclaimable_bytes'] <=> $a['reclaimable_bytes'])
                ?: ($b['groups'] <=> $a['groups'])
                ?: strcmp($a['folder'], $b['folder']);
        });
        $folderRows = array_slice($folderRows, 0, $top);
        foreach ($folderRows as &$fRow) {
            $fRow['reclaimable_human'] = CMDUtils::formatSize($fRow['reclaimable_bytes']);
            $fRow['share_pct'] = $totalReclaimable > 0
                ? min(100, (int)round(($fRow['reclaimable_bytes'] / $totalReclaimable) * 100))
                : 0;
        }
        unset($fRow);

        return [
            'totals' => [
                'groups' => $totalGroups,
                'files' => $totalFiles,
                'redundant_copies' => $totalRedundant,
                'reclaimable_bytes' => $totalReclaimable,
                'reclaimable_human' => CMDUtils::formatSize($totalReclaimable),
            ],
            'by_user' => $userRows,
            'top_extensions' => $extRows,
            'top_folders' => $folderRows,
            'users_without_index' => $this->usersWithoutIndex($selectedUsers),
        ];
    }

    /**
     * @param array<string, mixed> $report
     */
    private function renderTable(OutputInterface $output, array $report): int
    {
        $totals = $report['totals'];
        $output->writeln('<info>Duplicate Finder Storage Statistics</info>');
        $output->writeln(sprintf(
            'Groups: %d | Files: %d | Redundant copies: %d | Reclaimable: %s',
            $totals['groups'],
            $totals['files'],
            $totals['redundant_copies'],
            $totals['reclaimable_human']
        ));

        if ($totals['groups'] === 0) {
            $output->writeln('<info>No duplicate found in the indexed files.</info>');
        } else {
            if ($report['by_user'] !== []) {
                $output->writeln('');
                $output->writeln('<comment>Per-user reclaimable space</comment>');
                $userTable = new Table($output);
                $userTable->setHeaders(['User', 'Groups', 'Files', 'Redundant', 'Reclaimable']);
                foreach ($report['by_user'] as $row) {
                    $userTable->addRow([
                        $row['user'],
                        $row['groups'],
                        $row['files'],
                        $row['redundant_copies'],
                        $row['reclaimable_human'],
                    ]);
                }
                $userTable->render();
            }

            if ($report['top_extensions'] !== []) {
                $output->writeln('');
                $output->writeln('<comment>Top extensions by reclaimable space</comment>');
                $extTable = new Table($output);
                $extTable->setHeaders(['Extension', 'Groups', 'Files', 'Reclaimable', 'Share']);
                foreach ($report['top_extensions'] as $row) {
                    $extTable->addRow([
                        $row['extension'],
                        $row['groups'],
                        $row['files'],
                        $row['reclaimable_human'],
                        $row['share_pct'] . '%',
                    ]);
                }
                $extTable->render();
            }

            if ($report['top_folders'] !== []) {
                $output->writeln('');
                $output->writeln('<comment>Top wasted folders</comment>');
                $folderTable = new Table($output);
                $folderTable->setHeaders(['Folder', 'Groups', 'Files', 'Reclaimable', 'Share']);
                foreach ($report['top_folders'] as $row) {
                    $folderTable->addRow([
                        $row['folder'],
                        $row['groups'],
                        $row['files'],
                        $row['reclaimable_human'],
                        $row['share_pct'] . '%',
                    ]);
                }
                $folderTable->render();
            }
        }

        if ($report['users_without_index'] !== []) {
            $output->writeln('');
            $output->writeln(
                '<comment>Not scanned yet (no indexed file): '
                . implode(', ', $report['users_without_index'])
                . '. Run "occ duplicates:find-all --user=NAME" to index a user.</comment>'
            );
        }

        return Command::SUCCESS;
    }

    /**
     * @param array<string, mixed> $report
     */
    private function renderJson(OutputInterface $output, array $report): int
    {
        $flags = JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_INVALID_UTF8_SUBSTITUTE;
        $output->writeln((string)json_encode($report, $flags), OutputInterface::OUTPUT_RAW);

        return Command::SUCCESS;
    }

    /**
     * @return \Generator<array{hash: string, size: int, copies: int, wasted: int, files: array<array{owner: string, path: string}>}>
     */
    private function streamGroupsWithCopies(int $minSize, bool $includeShared): \Generator
    {
        $batch = [];
        foreach ($this->fileInfoMapper->findDuplicateGroupsAcrossUsers($minSize, 0, $includeShared) as $group) {
            $batch[] = $group;
            if (count($batch) >= self::BATCH_SIZE) {
                yield from $this->hydrateBatch($batch, $includeShared);
                $batch = [];
            }
        }
        yield from $this->hydrateBatch($batch, $includeShared);
    }

    /**
     * @param array<array{hash: string, size: int, copies: int, wasted: int}> $batch
     * @return \Generator<array{hash: string, size: int, copies: int, wasted: int, files: array<array{owner: string, path: string}>}>
     */
    private function hydrateBatch(array $batch, bool $includeShared): \Generator
    {
        if ($batch === []) {
            return;
        }
        $copiesByHash = $this->fileInfoMapper->findCopiesOfHashes(array_column($batch, 'hash'), $includeShared);
        foreach ($batch as $group) {
            $rawFiles = $copiesByHash[$group['hash']] ?? [];
            $deduped = [];
            $seenPaths = [];
            foreach ($rawFiles as $file) {
                $path = (string)($file['path'] ?? '');
                if ($path !== '' && isset($seenPaths[$path])) {
                    continue;
                }
                if ($path !== '') {
                    $seenPaths[$path] = true;
                }
                $deduped[] = $file;
            }
            if (!$includeShared && $this->shareService !== null) {
                $deduped = array_values(array_filter(
                    $deduped,
                    function (array $file): bool {
                        return !$this->isPathInReceivedShare((string)($file['path'] ?? ''), (string)($file['owner'] ?? ''));
                    }
                ));
            }
            if (count($deduped) <= 1) {
                continue;
            }
            $group['copies'] = count($deduped);
            $group['wasted'] = ($group['copies'] - 1) * (int)$group['size'];
            $group['files'] = $deduped;
            yield $group;
        }
    }

    private function isPathInReceivedShare(string $path, string $owner): bool
    {
        if ($this->shareService === null || $path === '') {
            return false;
        }
        $pathUser = $owner;
        if (preg_match('#^/([^/]+)/files/.+$#', $path, $m)) {
            $pathUser = $m[1];
        }
        if ($pathUser === '') {
            return false;
        }
        foreach ($this->getReceivedSharePrefixes($pathUser) as $prefix) {
            if ($path === $prefix || strpos($path, $prefix . '/') === 0) {
                return true;
            }
        }

        return false;
    }

    /**
     * @return array<string>
     */
    private function getReceivedSharePrefixes(string $user): array
    {
        if (isset($this->receivedSharePrefixesByUser[$user])) {
            return $this->receivedSharePrefixesByUser[$user];
        }
        $prefixes = [];
        if ($this->shareService !== null) {
            try {
                foreach ($this->shareService->getShares($user) as $share) {
                    $target = trim((string)$share->getTarget(), '/');
                    if ($target !== '') {
                        $prefixes[] = '/' . $user . '/files/' . $target;
                    }
                }
            } catch (\Throwable $e) {
                // Ignore unreachable share metadata in read-only stats report
            }
        }
        $this->receivedSharePrefixesByUser[$user] = array_values(array_unique($prefixes));

        return $this->receivedSharePrefixesByUser[$user];
    }

    /**
     * @param array<string> $selectedUsers
     * @return array<string>
     */
    private function usersWithoutIndex(array $selectedUsers): array
    {
        $owners = array_flip($this->fileInfoMapper->findOwners());
        if ($selectedUsers !== []) {
            $missing = array_values(array_filter(
                $selectedUsers,
                static function (string $uid) use ($owners): bool {
                    return !isset($owners[$uid]);
                }
            ));
            sort($missing);

            return $missing;
        }

        $missing = [];
        $this->userManager->callForAllUsers(static function (IUser $user) use ($owners, &$missing): void {
            if (!isset($owners[$user->getUID()])) {
                $missing[] = $user->getUID();
            }
        });
        sort($missing);

        return $missing;
    }

    /**
     * @param array{owner?: string, path?: string} $file
     */
    private static function resolveOwner(array $file): string
    {
        $owner = trim((string)($file['owner'] ?? ''));
        if ($owner !== '') {
            return $owner;
        }
        $path = (string)($file['path'] ?? '');
        if (preg_match('#^/([^/]+)/files(?:/|$)#', $path, $m)) {
            return $m[1];
        }

        return '';
    }

    /**
     * @param array<array{owner?: string, path?: string}> $files
     */
    public static function extractGroupExtension(array $files): string
    {
        foreach ($files as $file) {
            $ext = self::extractNormalizedExtension((string)($file['path'] ?? ''));
            if ($ext !== 'other') {
                return $ext;
            }
        }

        return 'other';
    }

    public static function extractNormalizedExtension(string $path): string
    {
        $clean = trim(str_replace('\\', '/', $path));
        if ($clean === '') {
            return 'other';
        }
        $slashPos = strrpos($clean, '/');
        $fileName = $slashPos !== false ? substr($clean, $slashPos + 1) : $clean;
        $dotPos = strrpos($fileName, '.');
        if ($dotPos === false || $dotPos === 0 || $dotPos === strlen($fileName) - 1) {
            return 'other';
        }
        $ext = strtolower(trim(substr($fileName, $dotPos + 1)));

        return $ext !== '' ? '.' . $ext : 'other';
    }

    public static function extractParentFolder(string $path): string
    {
        $clean = trim(str_replace('\\', '/', $path));
        if ($clean === '') {
            return '/';
        }
        $relative = preg_replace('#^/[^/]+/files(?=/|$)#', '', $clean);
        $trimmed = trim((string)$relative, '/');
        if ($trimmed === '') {
            return '/';
        }
        $slashPos = strrpos($trimmed, '/');
        if ($slashPos === false || $slashPos === 0) {
            return '/';
        }

        return '/' . substr($trimmed, 0, $slashPos);
    }
}
