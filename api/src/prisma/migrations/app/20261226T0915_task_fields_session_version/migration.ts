#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/0faa998376a48b9e9ffcf836e0f1286a5ca27b262f5f54e02d8d4dee0d5ffa3f/contract';
import startContract from '../../snapshots/0faa998376a48b9e9ffcf836e0f1286a5ca27b262f5f54e02d8d4dee0d5ffa3f/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/37d130fe624fd963709e8897483e481a5dfc5fca1e25a91392fb6843ccf7ef3c/contract';
import endContract from '../../snapshots/37d130fe624fd963709e8897483e481a5dfc5fca1e25a91392fb6843ccf7ef3c/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Task',
        column: col('branch', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Task',
        column: col('prLink', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'Task',
        column: col('repo', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('sessionVersion', 'int4', {
          notNull: true,
          default: lit(0),
          codecRef: { codecId: 'pg/int4@1' },
        }),
      }),
      this.addColumnWithTemporaryDefault({
        schema: 'public',
        table: 'Task',
        column: 'prompt',
        type: 'text',
        temporaryDefault: sql`''`,
      }),
      this.addRequiredColumnToEmptyTable({
        schema: 'public',
        table: 'Task',
        column: 'status',
        type: 'text',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Task',
        constraint: 'Task_status_check_59859b79',
        expression: sql`"status" IN ('QUEUED', 'RUNNING', 'COMPLETED', 'FAILED')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
