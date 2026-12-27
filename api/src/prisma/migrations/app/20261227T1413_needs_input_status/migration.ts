#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/1ce4555ded5524c01b0d6ecbe9710f0a7acad63a9f35c5c068830045e77df613/contract';
import startContract from '../../snapshots/1ce4555ded5524c01b0d6ecbe9710f0a7acad63a9f35c5c068830045e77df613/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/4dd5289e476f8dc50300e601b3f4c828152950bcc86edea485bc7c697ddc8269/contract';
import endContract from '../../snapshots/4dd5289e476f8dc50300e601b3f4c828152950bcc86edea485bc7c697ddc8269/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, sql } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.dropCheckConstraint({
        schema: 'public',
        table: 'Task',
        constraint: 'Task_status_check_59859b79',
      }),
      this.addCheckConstraint({
        schema: 'public',
        table: 'Task',
        constraint: 'Task_status_check_738e38c2',
        expression: sql`"status" IN ('QUEUED', 'RUNNING', 'NEEDS_INPUT', 'COMPLETED', 'FAILED')`,
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
