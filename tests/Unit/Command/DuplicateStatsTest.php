<?php

namespace OCA\DuplicateFinder\Tests\Unit\Command;

use OCA\DuplicateFinder\Command\DuplicateStats;
use OCA\DuplicateFinder\Db\FileInfoMapper;
use OCA\DuplicateFinder\Service\ShareService;
use OCP\IUser;
use OCP\IUserManager;
use OCP\Share\IShare;
use PHPUnit\Framework\TestCase;
use Symfony\Component\Console\Tester\CommandTester;

class DuplicateStatsTest extends TestCase
{
    private $mapper;
    private $userManager;
    private $tester;

    protected function setUp(): void
    {
        parent::setUp();

        $this->mapper = $this->createMock(FileInfoMapper::class);
        $this->userManager = $this->createMock(IUserManager::class);
        $this->tester = new CommandTester(new DuplicateStats($this->mapper, $this->userManager));
    }

    private function user(string $uid): IUser
    {
        $user = $this->createMock(IUser::class);
        $user->method('getUID')->willReturn($uid);

        return $user;
    }

    private function usersAre(array $uids): void
    {
        $this->userManager->method('callForAllUsers')->willReturnCallback(function (\Closure $callback) use ($uids) {
            foreach ($uids as $uid) {
                $callback($this->user($uid));
            }
        });
        $this->userManager->method('userExists')->willReturnCallback(function (string $uid) use ($uids): bool {
            return in_array($uid, $uids, true);
        });
    }

    private static function rows(array $groups): \Generator
    {
        yield from $groups;
    }

    private function group(string $hash, int $size, int $copies): array
    {
        return ['hash' => $hash, 'size' => $size, 'copies' => $copies, 'wasted' => $size * ($copies - 1)];
    }

    public function testCommandNameMatchesAppNamespace(): void
    {
        $command = new DuplicateStats($this->mapper, $this->userManager);
        $this->assertSame('duplicates:stats', $command->getName());
    }

    public function testCommandIsStrictlyReadOnly(): void
    {
        $reads = ['findDuplicateGroupsAcrossUsers', 'findCopiesOfHashes', 'findOwners'];
        $writes = ['insert', 'update', 'delete', 'insertOrUpdate', 'repairPathHashes', 'removeSurplusRows'];
        $mapper = $this->getMockBuilder(FileInfoMapper::class)
            ->disableOriginalConstructor()
            ->onlyMethods(array_merge($reads, $writes))
            ->getMock();
        $mapper->method('findDuplicateGroupsAcrossUsers')->willReturnCallback(fn () => self::rows([]));
        $mapper->method('findCopiesOfHashes')->willReturn([]);
        $mapper->method('findOwners')->willReturn([]);
        foreach ($writes as $writeMethod) {
            $mapper->expects($this->never())->method($writeMethod);
        }
        $this->usersAre(['alice']);

        $tester = new CommandTester(new DuplicateStats($mapper, $this->userManager));
        $this->assertSame(0, $tester->execute([]));
    }

    public function testTableRendersTotalsPerUserExtensionsFoldersAndUnindexedNotice(): void
    {
        $this->usersAre(['alice', 'bob', 'carol']);
        $this->mapper->method('findOwners')->willReturn(['alice', 'bob']);
        $this->mapper->method('findDuplicateGroupsAcrossUsers')->willReturn(self::rows([
            $this->group('h_video', 5 * 1024 * 1024, 3),
            $this->group('h_doc', 1 * 1024 * 1024, 2),
        ]));
        $this->mapper->method('findCopiesOfHashes')->willReturn([
            'h_video' => [
                ['owner' => 'alice', 'path' => '/alice/files/Videos/clip.mp4'],
                ['owner' => 'alice', 'path' => '/alice/files/Backups/clip.mp4'],
                ['owner' => 'bob', 'path' => '/bob/files/Imports/clip.mp4'],
            ],
            'h_doc' => [
                ['owner' => 'bob', 'path' => '/bob/files/Docs/report.pdf'],
                ['owner' => 'bob', 'path' => '/bob/files/Imports/report.pdf'],
            ],
        ]);

        $this->assertSame(0, $this->tester->execute([]));
        $display = $this->tester->getDisplay();

        $this->assertStringContainsString('Duplicate Finder Storage Statistics', $display);
        $this->assertStringContainsString('Groups: 2 | Files: 5 | Redundant copies: 3 | Reclaimable: 11.0 MB', $display);
        $this->assertStringContainsString('Per-user reclaimable space', $display);
        $this->assertStringContainsString('Top extensions by reclaimable space', $display);
        $this->assertStringContainsString('.mp4', $display);
        $this->assertStringContainsString('.pdf', $display);
        $this->assertStringContainsString('Top wasted folders', $display);
        $this->assertStringContainsString('/Imports', $display);
        $this->assertStringContainsString('Not scanned yet (no indexed file): carol', $display);
    }

    public function testJsonOutputsCompleteDeterministicReport(): void
    {
        $this->usersAre(['alice', 'bob', 'carol']);
        $this->mapper->method('findOwners')->willReturn(['alice', 'bob']);
        $this->mapper->method('findDuplicateGroupsAcrossUsers')->willReturn(self::rows([
            $this->group('g1', 2000, 3),
            $this->group('g2', 500, 2),
        ]));
        $this->mapper->method('findCopiesOfHashes')->willReturn([
            'g1' => [
                ['owner' => 'alice', 'path' => '/alice/files/Photos/img.JPG'],
                ['owner' => 'alice', 'path' => '/alice/files/Archive/img.jpg'],
                ['owner' => 'alice', 'path' => '/alice/files/Archive/img-copy.jpg'],
            ],
            'g2' => [
                ['owner' => 'bob', 'path' => '/bob/files/Docs/spec.md'],
                ['owner' => 'bob', 'path' => '/bob/files/Backup/spec.md'],
            ],
        ]);

        $this->assertSame(0, $this->tester->execute(['--output' => 'json']));
        $data = json_decode($this->tester->getDisplay(), true);

        $this->assertIsArray($data);
        $this->assertSame(2, $data['totals']['groups']);
        $this->assertSame(5, $data['totals']['files']);
        $this->assertSame(3, $data['totals']['redundant_copies']);
        $this->assertSame(4500, $data['totals']['reclaimable_bytes']);

        $this->assertCount(2, $data['by_user']);
        $this->assertSame('alice', $data['by_user'][0]['user']);
        $this->assertSame(4000, $data['by_user'][0]['reclaimable_bytes']);
        $this->assertSame('bob', $data['by_user'][1]['user']);
        $this->assertSame(500, $data['by_user'][1]['reclaimable_bytes']);

        $this->assertSame('.jpg', $data['top_extensions'][0]['extension']);
        $this->assertSame(4000, $data['top_extensions'][0]['reclaimable_bytes']);
        $this->assertSame(89, $data['top_extensions'][0]['share_pct']);
        $this->assertSame('.md', $data['top_extensions'][1]['extension']);

        $this->assertSame('/Archive', $data['top_folders'][0]['folder']);
        $this->assertSame(4000, $data['top_folders'][0]['reclaimable_bytes']);
        $this->assertSame(['carol'], $data['users_without_index']);
    }

    public function testEmptyIndexReturnsCleanJsonAndMessage(): void
    {
        $this->usersAre(['alice']);
        $this->mapper->method('findOwners')->willReturn(['alice']);
        $this->mapper->method('findDuplicateGroupsAcrossUsers')->willReturnCallback(fn () => self::rows([]));

        $this->assertSame(0, $this->tester->execute(['--output' => 'json']));
        $data = json_decode($this->tester->getDisplay(), true);
        $this->assertSame(0, $data['totals']['groups']);
        $this->assertSame([], $data['by_user']);
        $this->assertSame([], $data['top_extensions']);
        $this->assertSame([], $data['top_folders']);

        $this->assertSame(0, $this->tester->execute([]));
        $this->assertStringContainsString('No duplicate found in the indexed files.', $this->tester->getDisplay());
    }

    public function testUserFilterLimitsReportAndRejectsUnknownUser(): void
    {
        $this->usersAre(['alice', 'bob']);
        $this->mapper->method('findOwners')->willReturn(['alice', 'bob']);
        $this->mapper->method('findDuplicateGroupsAcrossUsers')->willReturn(self::rows([
            $this->group('g_alice', 1000, 2),
            $this->group('g_bob', 5000, 2),
        ]));
        $this->mapper->method('findCopiesOfHashes')->willReturn([
            'g_alice' => [
                ['owner' => 'alice', 'path' => '/alice/files/A/a1.png'],
                ['owner' => 'alice', 'path' => '/alice/files/B/a2.png'],
            ],
            'g_bob' => [
                ['owner' => 'bob', 'path' => '/bob/files/X/b1.zip'],
                ['owner' => 'bob', 'path' => '/bob/files/Y/b2.zip'],
            ],
        ]);

        $this->assertSame(0, $this->tester->execute(['--user' => ['alice'], '--output' => 'json']));
        $data = json_decode($this->tester->getDisplay(), true);
        $this->assertSame(1, $data['totals']['groups']);
        $this->assertSame(1000, $data['totals']['reclaimable_bytes']);
        $this->assertSame(['alice'], array_column($data['by_user'], 'user'));

        $this->assertSame(1, $this->tester->execute(['--user' => ['ghost']]));
        $this->assertStringContainsString('User "ghost" is unknown.', $this->tester->getDisplay());
    }

    public function testTopAndMinSizeOptionsAreHonored(): void
    {
        $this->usersAre(['alice']);
        $this->mapper->method('findOwners')->willReturn(['alice']);
        $this->mapper->expects($this->once())
            ->method('findDuplicateGroupsAcrossUsers')
            ->with(10 * 1024 * 1024, 0, false)
            ->willReturn(self::rows([
                $this->group('g1', 12 * 1024 * 1024, 2),
                $this->group('g2', 11 * 1024 * 1024, 2),
            ]));
        $this->mapper->method('findCopiesOfHashes')->willReturn([
            'g1' => [
                ['owner' => 'alice', 'path' => '/alice/files/DirA/one.mov'],
                ['owner' => 'alice', 'path' => '/alice/files/DirB/two.mov'],
            ],
            'g2' => [
                ['owner' => 'alice', 'path' => '/alice/files/DirC/one.iso'],
                ['owner' => 'alice', 'path' => '/alice/files/DirD/two.iso'],
            ],
        ]);

        $this->assertSame(0, $this->tester->execute([
            '--min-size' => '10M',
            '--top' => '1',
            '--output' => 'json',
        ]));
        $data = json_decode($this->tester->getDisplay(), true);
        $this->assertCount(1, $data['top_extensions']);
        $this->assertSame('.mov', $data['top_extensions'][0]['extension']);
        $this->assertCount(1, $data['top_folders']);
    }

    public function testReceivedSharesAreExcludedByDefaultAndIncludedWithFlag(): void
    {
        $share = $this->createMock(IShare::class);
        $share->method('getTarget')->willReturn('/SharedProject');

        $shareService = $this->createMock(ShareService::class);
        $shareService->method('getShares')->willReturnCallback(function (string $user) use ($share): array {
            return $user === 'bob' ? [$share] : [];
        });

        $this->usersAre(['alice', 'bob']);
        $this->mapper->method('findOwners')->willReturn(['alice', 'bob']);
        $this->mapper->method('findDuplicateGroupsAcrossUsers')->willReturnCallback(function (int $min, int $limit, bool $includeShared) {
            return self::rows([$this->group('shared_hash', 2048, 2)]);
        });
        $this->mapper->method('findCopiesOfHashes')->willReturn([
            'shared_hash' => [
                ['owner' => 'alice', 'path' => '/alice/files/Project/spec.pdf'],
                ['owner' => 'alice', 'path' => '/bob/files/SharedProject/spec.pdf'],
            ],
        ]);

        $tester = new CommandTester(new DuplicateStats($this->mapper, $this->userManager, $shareService));

        $this->assertSame(0, $tester->execute(['--output' => 'json']));
        $excluded = json_decode($tester->getDisplay(), true);
        $this->assertSame(0, $excluded['totals']['groups']);

        $this->assertSame(0, $tester->execute(['--include-shared' => true, '--output' => 'json']));
        $included = json_decode($tester->getDisplay(), true);
        $this->assertSame(1, $included['totals']['groups']);
        $this->assertSame(2048, $included['totals']['reclaimable_bytes']);
    }

    public function testInvalidOptionsFailBeforeQueryingDatabase(): void
    {
        $this->mapper->expects($this->never())->method('findDuplicateGroupsAcrossUsers');
        $this->mapper->expects($this->never())->method('findOwners');

        $this->assertSame(1, $this->tester->execute(['--output' => 'yaml']));
        $this->assertStringContainsString('Unknown output format', $this->tester->getDisplay());

        $this->assertSame(1, $this->tester->execute(['--min-size' => 'huge']));
        $this->assertStringContainsString('Invalid --min-size', $this->tester->getDisplay());

        $this->assertSame(1, $this->tester->execute(['--top' => '0']));
        $this->assertStringContainsString('Invalid --top', $this->tester->getDisplay());

        $this->assertSame(1, $this->tester->execute(['--top' => '101']));
        $this->assertStringContainsString('Invalid --top', $this->tester->getDisplay());
    }
}
