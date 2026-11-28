<?php

declare(strict_types=1);

namespace OCA\DuplicateFinder\Migration;

use Closure;
use OCP\DB\ISchemaWrapper;
use OCP\Migration\IOutput;
use OCP\Migration\SimpleMigrationStep;

class Version11019Date20261119000500 extends SimpleMigrationStep
{
    public const INDEX_NAME = 'df_dups_ack_hash_type_idx';
    public const LEGACY_INDEX_NAME = 'duplicatefinder_dups_ack_hash_type_idx';

    /**
     * @param IOutput $output
     * @param Closure $schemaClosure The `\Closure` returns a `ISchemaWrapper`
     * @param array $options
     * @return null|ISchemaWrapper
     */
    public function changeSchema(IOutput $output, Closure $schemaClosure, array $options)
    {
        /** @var ISchemaWrapper $schema */
        $schema = $schemaClosure();

        if ($schema->hasTable('duplicatefinder_dups')) {
            $table = $schema->getTable('duplicatefinder_dups');

            // acknowledged leads so the list filter is the index prefix.
            // hash, type follow so ORDER BY hash, type can be read from the index
            // and the database can stop after one page instead of sorting every row.
            if (
                $table->hasColumn('acknowledged')
                && $table->hasColumn('hash')
                && $table->hasColumn('type')
                && !$this->hasAcknowledgedHashTypeIndex($table)
            ) {
                $table->addIndex(
                    ['acknowledged', 'hash', 'type'],
                    self::INDEX_NAME
                );
            }

            return $schema;
        }

        return null;
    }

    /**
     * Check whether the composite (acknowledged, hash, type) index already exists under
     * the compliant <= 30-character name, the pre-1.11.1 legacy name, or any equivalent index.
     *
     * @param object $table Doctrine\DBAL\Schema\Table (NC <= 34) or OC\DB\Schema\Table (NC 35+)
     */
    private function hasAcknowledgedHashTypeIndex(object $table): bool
    {
        if (method_exists($table, 'hasIndex')) {
            if ($table->hasIndex(self::INDEX_NAME) || $table->hasIndex(self::LEGACY_INDEX_NAME)) {
                return true;
            }
        }

        if (!method_exists($table, 'getIndexes')) {
            return false;
        }

        foreach ($table->getIndexes() as $index) {
            if (!method_exists($index, 'getColumns')) {
                continue;
            }
            $columns = array_map('strtolower', $index->getColumns());
            if ($columns === ['acknowledged', 'hash', 'type']) {
                return true;
            }
        }

        return false;
    }
}
