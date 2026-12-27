#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/2aa98e5438a8be7ef1af3c83ccfc01efb5c9134e7abfe662b678178130d99287/contract';
import endContract from '../../snapshots/2aa98e5438a8be7ef1af3c83ccfc01efb5c9134e7abfe662b678178130d99287/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4dd5289e476f8dc50300e601b3f4c828152950bcc86edea485bc7c697ddc8269/contract';
import startContract from '../../snapshots/4dd5289e476f8dc50300e601b3f4c828152950bcc86edea485bc7c697ddc8269/contract.json' with { type: 'json' };
import {
  Migration,
  MigrationCLI,
  checkExpression,
  col,
  fn,
  primaryKey,
  sql,
} from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.createTable({
        schema: 'public',
        table: 'Message',
        columns: [
          col('content', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('createdAt', 'timestamptz(3)', {
            notNull: true,
            default: fn(sql`now()`),
            codecRef: { codecId: 'pg/timestamptz-date@1', typeParams: { precision: 3 } },
          }),
          col('id', 'SERIAL', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
          col('role', 'text', { notNull: true, codecRef: { codecId: 'pg/text@1' } }),
          col('taskId', 'int4', { notNull: true, codecRef: { codecId: 'pg/int4@1' } }),
        ],
        constraints: [
          primaryKey(['id']),
          checkExpression('Message_role_check_e8086ca8', sql`"role" IN ('USER', 'ASSISTANT')`),
        ],
      }),
      this.createIndex({
        schema: 'public',
        table: 'Message',
        index: 'Message_taskId_idx_4965c936',
        columns: ['taskId'],
      }),
      this.addForeignKey({
        schema: 'public',
        table: 'Message',
        foreignKey: {
          name: 'Message_taskId_fkey',
          columns: ['taskId'],
          references: { schema: 'public', table: 'Task', columns: ['id'] },
          onDelete: 'cascade',
        },
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
