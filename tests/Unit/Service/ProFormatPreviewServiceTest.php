<?php

declare(strict_types=1);

namespace OCA\DuplicateFinder\Tests\Unit\Service;

use OCA\DuplicateFinder\AppInfo\Application;
use OCA\DuplicateFinder\Controller\ScanApiController;
use OCA\DuplicateFinder\Service\FileInfoService;
use OCA\DuplicateFinder\Service\ProFormatPreviewService;
use OCA\DuplicateFinder\Service\ScanStatusService;
use OCP\DB\IResult;
use OCP\DB\QueryBuilder\ICompositeExpression;
use OCP\DB\QueryBuilder\IExpressionBuilder;
use OCP\DB\QueryBuilder\IQueryBuilder;
use OCP\IConfig;
use OCP\IDBConnection;
use OCP\IRequest;
use OCP\ISession;
use OCP\IUser;
use OCP\IUserSession;
use PHPUnit\Framework\TestCase;
use Psr\Log\LoggerInterface;

class ProFormatPreviewServiceTest extends TestCase
{
    public function testClassifyPathCoversAllFourProPacksCaseInsensitively(): void
    {
        // 1. Documents & PDF
        foreach (['pdf', 'DOCX', 'doc', 'odt', 'Xlsx', 'pptx'] as $ext) {
            $this->assertSame(
                ProFormatPreviewService::PACK_DOCUMENTS,
                ProFormatPreviewService::classifyPath('/alice/files/Docs/contract.' . $ext),
                "Expected {$ext} to map to documents pack"
            );
        }

        // 2. Modern photos & RAW bursts
        foreach (['HEIC', 'heif', 'avif', 'webp', 'DNG', 'cr2', 'cr3', 'nef', 'arw'] as $ext) {
            $this->assertSame(
                ProFormatPreviewService::PACK_PHOTOS,
                ProFormatPreviewService::classifyPath('/alice/files/Photos/IMG_1024.' . $ext),
                "Expected {$ext} to map to photos pack"
            );
        }

        // 3. Video & Audio
        foreach (['mp4', 'MKV', 'mov', 'webm', 'avi', 'mp3', 'FLAC', 'm4a', 'wav', 'ogg'] as $ext) {
            $this->assertSame(
                ProFormatPreviewService::PACK_MEDIA,
                ProFormatPreviewService::classifyPath('/alice/files/Media/clip.' . $ext),
                "Expected {$ext} to map to media pack"
            );
        }

        // 4. Archives without extraction
        foreach (['zip', 'tar', 'gz', 'tgz', '7Z'] as $ext) {
            $this->assertSame(
                ProFormatPreviewService::PACK_ARCHIVES,
                ProFormatPreviewService::classifyPath('/alice/files/Backups/snapshot.' . $ext),
                "Expected {$ext} to map to archives pack"
            );
        }
        $this->assertSame(
            ProFormatPreviewService::PACK_ARCHIVES,
            ProFormatPreviewService::classifyPath('/alice/files/Backups/full-backup.tar.gz')
        );

        // Non-eligible or malformed paths
        $this->assertNull(ProFormatPreviewService::classifyPath('/alice/files/notes.txt'));
        $this->assertNull(ProFormatPreviewService::classifyPath('/alice/files/.gitignore'));
        $this->assertNull(ProFormatPreviewService::classifyPath('/alice/files/trailing.'));
        $this->assertNull(ProFormatPreviewService::classifyPath(''));
    }

    public function testAggregateRowsExcludesZeroByteNonEligibleAndForeignSharedViews(): void
    {
        $rows = [
            ['path' => '/alice/files/Reports/q4.pdf', 'size' => 10_000_000],
            ['path' => '/alice/files/Photos/burst1.HEIC', 'size' => 5_000_000],
            ['path' => '/alice/files/Videos/keynote.mp4', 'size' => 50_000_000],
            ['path' => '/alice/files/Archives/project.tar.gz', 'size' => 25_000_000],
            // Foreign recipient tree view of a shared file owned by alice: must not double-count
            ['path' => '/bob/files/Shared/q4.pdf', 'size' => 10_000_000],
            // Relative path without user prefix: allowed
            ['path' => '/Invoices/2026.xlsx', 'size' => 2_000_000],
            // Zero-byte or unsupported extension: skipped
            ['path' => '/alice/files/empty.pdf', 'size' => 0],
            ['path' => '/alice/files/readme.md', 'size' => 4096],
        ];

        $summary = ProFormatPreviewService::aggregateRows($rows, 'alice');

        $this->assertSame(5, $summary['totalFiles']);
        $this->assertSame(92_000_000, $summary['totalBytes']);
        $this->assertSame(['files' => 2, 'bytes' => 12_000_000], $summary['packs']['documents']);
        $this->assertSame(['files' => 1, 'bytes' => 5_000_000], $summary['packs']['photos']);
        $this->assertSame(['files' => 1, 'bytes' => 50_000_000], $summary['packs']['media']);
        $this->assertSame(['files' => 1, 'bytes' => 25_000_000], $summary['packs']['archives']);
    }

    public function testGetPreviewForUserQueriesWindowedRowsAndFailsSafeOnDbException(): void
    {
        $expr = $this->createMock(IExpressionBuilder::class);
        $expr->method('gt')->willReturn('gt');
        $expr->method('eq')->willReturn('eq');
        $expr->method('neq')->willReturn('neq');
        $expr->method('isNull')->willReturn('isnull');
        $expr->method('orX')->willReturn($this->createMock(ICompositeExpression::class));

        $result = $this->createMock(IResult::class);
        $result->expects($this->once())
            ->method('fetchAll')
            ->willReturn([
                ['id' => 1, 'path' => '/qa-user/files/a.pdf', 'size' => 4096],
                ['id' => 2, 'path' => '/qa-user/files/b.cr3', 'size' => 8192],
                ['id' => 3, 'path' => '/other/files/shared-b.cr3', 'size' => 8192],
                ['id' => 4, 'path' => '/qa-user/files/c.txt', 'size' => 1024],
            ]);

        $qb = $this->createMock(IQueryBuilder::class);
        $qb->method('expr')->willReturn($expr);
        $qb->method('createNamedParameter')->willReturn(':p');
        $qb->method('select')->willReturnSelf();
        $qb->method('from')->willReturnSelf();
        $qb->method('where')->willReturnSelf();
        $qb->method('andWhere')->willReturnSelf();
        $qb->method('orderBy')->willReturnSelf();
        $qb->method('setMaxResults')->willReturnSelf();
        $qb->method('executeQuery')->willReturn($result);

        $db = $this->createMock(IDBConnection::class);
        $db->expects($this->once())->method('getQueryBuilder')->willReturn($qb);
        $logger = $this->createMock(LoggerInterface::class);

        $service = new ProFormatPreviewService($db, $logger);
        $preview = $service->getPreviewForUser('qa-user');

        $this->assertSame(2, $preview['totalFiles']);
        $this->assertSame(12288, $preview['totalBytes']);
        $this->assertSame(1, $preview['packs']['documents']['files']);
        $this->assertSame(1, $preview['packs']['photos']['files']);
        $this->assertSame(0, $preview['packs']['media']['files']);
        $this->assertSame(0, $preview['packs']['archives']['files']);

        // Empty or null-byte user returns empty structure without touching DB
        $this->assertSame(ProFormatPreviewService::emptyPreview(), $service->getPreviewForUser(''));
        $this->assertSame(ProFormatPreviewService::emptyPreview(), $service->getPreviewForUser("bad\0uid"));

        // DB failure fails closed/safe to empty preview
        $failingDb = $this->createMock(IDBConnection::class);
        $failingDb->method('getQueryBuilder')->willThrowException(new \RuntimeException('DB offline'));
        $safeService = new ProFormatPreviewService($failingDb, $logger);
        $this->assertSame(ProFormatPreviewService::emptyPreview(), $safeService->getPreviewForUser('qa-user'));
    }

    public function testScanApiControllerExposesProPreviewEndpointAndStartPayload(): void
    {
        $request = $this->createMock(IRequest::class);
        $userSession = $this->createMock(IUserSession::class);
        $user = $this->createMock(IUser::class);
        $user->method('getUID')->willReturn('qa-user');
        $userSession->method('getUser')->willReturn($user);
        $logger = $this->createMock(LoggerInterface::class);
        $fileInfoService = $this->createMock(FileInfoService::class);
        $session = $this->createMock(ISession::class);

        $db = $this->createMock(IDBConnection::class);
        $config = $this->createMock(IConfig::class);
        $config->method('getUserValue')->willReturn('');
        $config->method('getAppValue')->willReturn('');
        $scanStatusService = new ScanStatusService($db, $config, $logger);

        $expectedPreview = [
            'totalFiles' => 1420,
            'totalBytes' => 19_756_849_561,
            'packs' => [
                'documents' => ['files' => 620, 'bytes' => 2_147_483_648],
                'photos' => ['files' => 500, 'bytes' => 6_442_450_944],
                'media' => ['files' => 220, 'bytes' => 9_663_676_416],
                'archives' => ['files' => 80, 'bytes' => 1_503_238_553],
            ],
        ];
        $proPreviewService = $this->createMock(ProFormatPreviewService::class);
        $proPreviewService->method('getPreviewForUser')
            ->with('qa-user')
            ->willReturn($expectedPreview);

        $controller = new ScanApiController(
            Application::ID,
            $request,
            $userSession,
            $logger,
            $fileInfoService,
            $scanStatusService,
            $session,
            null,
            $proPreviewService
        );

        $previewResp = $controller->proPreview();
        $this->assertSame([
            'status' => 'success',
            'proPreview' => $expectedPreview,
        ], $previewResp->getData());

        $startResp = $controller->start();
        $startData = $startResp->getData();
        $this->assertSame('success', $startData['status']);
        $this->assertSame($expectedPreview, $startData['proPreview']);
    }
}
