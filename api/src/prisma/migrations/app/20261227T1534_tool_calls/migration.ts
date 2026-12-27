#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/2aa98e5438a8be7ef1af3c83ccfc01efb5c9134e7abfe662b678178130d99287/contract';
import startContract from '../../snapshots/2aa98e5438a8be7ef1af3c83ccfc01efb5c9134e7abfe662b678178130d99287/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/9722962f718f4fcb268de4f9c3770aecdf0c8eef3531aad84ee5322870a34bc2/contract';
import endContract from '../../snapshots/9722962f718f4fcb268de4f9c3770aecdf0c8eef3531aad84ee5322870a34bc2/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, fn, primaryKey, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'ToolCall',
        columns: [
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('detail', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('finishedAt', 'timestamptz(3)', {
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('name', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('ok', 'bool', { codecRef: { codecId: 'pg/bool@1' } }),
          col('output', 'text', { codecRef: { codecId: 'pg/text@1' } }),
          col('taskId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [primaryKey(['id'])],
      }),
      this.createIndex({
        schema: 'public',
        table: 'ToolCall',
        index: 'ToolCall_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'ToolCall',
        foreignKey: {
          name: 'ToolCall_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'Task', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
