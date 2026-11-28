<?php

namespace OCA\DuplicateFinder\Tests\Unit\Migration;

use Doctrine\DBAL\Platforms\AbstractPlatform;
use Doctrine\DBAL\Platforms\SqlitePlatform;
use Doctrine\DBAL\Schema\Schema;
use Doctrine\DBAL\Schema\Table;
use OCA\DuplicateFinder\Migration\Version11019Date20261119000500;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use PHPUnit\Framework\TestCase;

class Version11019Date20261119000500Test extends TestCase
{
    private const NEXTCLOUD_MAX_IDENTIFIER_LENGTH = 30;

    public function testAddsShortAcknowledgedHashTypeIndexWithinNextcloudLimit(): void
    {
        $migration = new Version11019Date20261119000500();
        $schema = $this->createStrictLengthSchemaWrapper();
        $table = $schema->createTable('duplicatefinder_dups');
        $table->addColumn('id', 'integer', ['notnull' => true]);
        $table->addColumn('type', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('hash', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('acknowledged', 'boolean', ['notnull' => false, 'default' => false]);

        $result = $migration->changeSchema(
            $this->createMock(IOutput::class),
            static fn () => $schema,
            []
        );

        $this->assertSame($schema, $result);
        $indexName = Version11019Date20261119000500::INDEX_NAME;
        $this->assertLessThanOrEqual(self::NEXTCLOUD_MAX_IDENTIFIER_LENGTH, strlen($indexName));
        $index = $schema->getTable('duplicatefinder_dups')->getIndex($indexName);
        $this->assertSame(['acknowledged', 'hash', 'type'], $index->getColumns());
    }

    public function testKeepsExistingShortAcknowledgedIndex(): void
    {
        $migration = new Version11019Date20261119000500();
        $schema = $this->createStrictLengthSchemaWrapper();
        $table = $schema->createTable('duplicatefinder_dups');
        $table->addColumn('type', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('hash', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('acknowledged', 'boolean', ['notnull' => false]);
        $table->addIndex(['acknowledged', 'hash', 'type'], Version11019Date20261119000500::INDEX_NAME);

        $result = $migration->changeSchema(
            $this->createMock(IOutput::class),
            static fn () => $schema,
            []
        );

        $this->assertSame($schema, $result);
        $this->assertCount(1, $schema->getTable('duplicatefinder_dups')->getIndexes());
    }

    public function testKeepsExistingLegacyLongAcknowledgedIndexWithoutDuplicating(): void
    {
        $migration = new Version11019Date20261119000500();
        $schema = $this->createSchemaWrapper();
        $table = $schema->createTable('duplicatefinder_dups');
        $table->addColumn('type', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('hash', 'string', ['notnull' => true, 'length' => 200]);
        $table->addColumn('acknowledged', 'boolean', ['notnull' => false]);
        $table->addIndex(['acknowledged', 'hash', 'type'], Version11019Date20261119000500::LEGACY_INDEX_NAME);

        $result = $migration->changeSchema(
            $this->createMock(IOutput::class),
            static fn () => $schema,
            []
        );

        $this->assertSame($schema, $result);
        $this->assertCount(1, $schema->getTable('duplicatefinder_dups')->getIndexes());
        $this->assertTrue($schema->getTable('duplicatefinder_dups')->hasIndex(Version11019Date20261119000500::LEGACY_INDEX_NAME));
        $this->assertFalse($schema->getTable('duplicatefinder_dups')->hasIndex(Version11019Date20261119000500::INDEX_NAME));
    }

    public function testSkipsWhenDuplicatesTableIsMissing(): void
    {
        $migration = new Version11019Date20261119000500();
        $schema = $this->createStrictLengthSchemaWrapper();

        $result = $migration->changeSchema(
            $this->createMock(IOutput::class),
            static fn () => $schema,
            []
        );

        $this->assertNull($result);
    }

    public function testStrictSchemaWrapperRejectsIndexNamesOver30Characters(): void
    {
        $schema = $this->createStrictLengthSchemaWrapper();
        $table = $schema->createTable('duplicatefinder_dups');
        $table->addColumn('acknowledged', 'boolean', ['notnull' => false]);

        $this->expectException(\InvalidArgumentException::class);
        $this->expectExceptionMessage('is too long');
        $table->addIndex(['acknowledged'], Version11019Date20261119000500::LEGACY_INDEX_NAME);
    }

    public function testAllMigrationIndexAndConstraintNamesRespectNextcloud30CharLimit(): void
    {
        $migrationDir = dirname(__DIR__, 3) . '/lib/Migration';
        $files = glob($migrationDir . '/Version*.php');
        $this->assertIsArray($files);
        $this->assertNotEmpty($files);

        foreach ($files as $file) {
            $source = (string)file_get_contents($file);
            $basename = basename($file);

            // Resolve class string constants used as index/constraint names (e.g. self::INDEX_NAME)
            $constants = [];
            if (preg_match_all('/const\s+([A-Z0-9_]+)\s*=\s*[\'"]([^\'"]+)[\'"]/', $source, $constMatches, PREG_SET_ORDER)) {
                foreach ($constMatches as $cm) {
                    $constants[$cm[1]] = $cm[2];
                }
            }

            // Check addIndex / addUniqueIndex explicit index name (2nd argument)
            if (preg_match_all('/->add(?:Unique)?Index\s*\(\s*\[[^\]]*\]\s*,\s*(?:[\'"]([^\'"]+)[\'"]|self::([A-Z0-9_]+))/s', $source, $idxMatches, PREG_SET_ORDER)) {
                foreach ($idxMatches as $m) {
                    $name = $m[1] !== '' ? $m[1] : ($constants[$m[2]] ?? '');
                    $this->assertNotSame('', $name, "Could not resolve index name in {$basename}");
                    $this->assertLessThanOrEqual(
                        self::NEXTCLOUD_MAX_IDENTIFIER_LENGTH,
                        strlen($name),
                        "Index name '{$name}' in {$basename} exceeds Nextcloud's 30-character limit (" . strlen($name) . ' chars)'
                    );
                }
            }

            // Check addForeignKeyConstraint explicit constraint name (5th argument)
            if (preg_match_all('/->addForeignKeyConstraint\s*\([^;]+,\s*[\'"]([^\'"]+)[\'"]\s*\)/s', $source, $fkMatches, PREG_SET_ORDER)) {
                foreach ($fkMatches as $m) {
                    $name = $m[1];
                    $this->assertLessThanOrEqual(
                        self::NEXTCLOUD_MAX_IDENTIFIER_LENGTH,
                        strlen($name),
                        "Foreign key name '{$name}' in {$basename} exceeds Nextcloud's 30-character limit (" . strlen($name) . ' chars)'
                    );
                }
            }

            // Check createTable names (table name + 3-char 'oc_' prefix <= 30 chars)
            if (preg_match_all('/->createTable\s*\(\s*[\'"]([^\'"]+)[\'"]\s*\)/', $source, $tblMatches, PREG_SET_ORDER)) {
                foreach ($tblMatches as $m) {
                    $tableName = $m[1];
                    $this->assertLessThanOrEqual(
                        self::NEXTCLOUD_MAX_IDENTIFIER_LENGTH - 3,
                        strlen($tableName),
                        "Table name '{$tableName}' in {$basename} leaves insufficient room for 'oc_' prefix within 30 chars"
                    );
                }
            }
        }
    }

    private function createSchemaWrapper(): ISchemaWrapper
    {
        return new class implements ISchemaWrapper {
            private Schema $schema;

            public function __construct()
            {
                $this->schema = new Schema();
            }

            public function getTable($tableName): Table
            {
                return $this->schema->getTable($tableName);
            }

            public function hasTable($tableName): bool
            {
                return $this->schema->hasTable($tableName);
            }

            public function createTable($tableName): Table
            {
                return $this->schema->createTable($tableName);
            }

            public function dropTable($tableName)
            {
                return $this->schema->dropTable($tableName);
            }

            public function getTables(): array
            {
                return $this->schema->getTables();
            }

            public function getTableNames(): array
            {
                return $this->schema->getTableNames();
            }

            public function getTableNamesWithoutPrefix(): array
            {
                return $this->schema->getTableNames();
            }

            public function getDatabasePlatform(): AbstractPlatform
            {
                return new SqlitePlatform();
            }
        };
    }

    private function createStrictLengthSchemaWrapper(): ISchemaWrapper
    {
        return new class implements ISchemaWrapper {
            /** @var array<string, Table> */
            private array $tables = [];

            public function getTable($tableName): Table
            {
                return $this->tables[$tableName];
            }

            public function hasTable($tableName): bool
            {
                return isset($this->tables[$tableName]);
            }

            public function createTable($tableName): Table
            {
                $table = new class($tableName) extends Table {
                    public function addIndex(array $columnNames, $indexName = null, array $flags = [], array $options = [])
                    {
                        if (is_string($indexName) && strlen($indexName) > 30) {
                            throw new \InvalidArgumentException(
                                sprintf('Index name "%s"."%s" is too long.', $this->getName(), $indexName)
                            );
                        }

                        return parent::addIndex($columnNames, $indexName, $flags, $options);
                    }

                    public function addUniqueIndex(array $columnNames, $indexName = null, array $options = [])
                    {
                        if (is_string($indexName) && strlen($indexName) > 30) {
                            throw new \InvalidArgumentException(
                                sprintf('Index name "%s"."%s" is too long.', $this->getName(), $indexName)
                            );
                        }

                        return parent::addUniqueIndex($columnNames, $indexName, $options);
                    }
                };
                $this->tables[$tableName] = $table;

                return $table;
            }

            public function dropTable($tableName)
            {
                unset($this->tables[$tableName]);

                return $this;
            }

            public function getTables(): array
            {
                return array_values($this->tables);
            }

            public function getTableNames(): array
            {
                return array_keys($this->tables);
            }

            public function getTableNamesWithoutPrefix(): array
            {
                return array_keys($this->tables);
            }

            public function getDatabasePlatform(): AbstractPlatform
            {
                return new SqlitePlatform();
            }
        };
    }
}
