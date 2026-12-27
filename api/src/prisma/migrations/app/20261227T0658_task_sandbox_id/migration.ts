#!/usr/bin/env -S node
import type { Contract as Start } from '../../snapshots/37d130fe624fd963709e8897483e481a5dfc5fca1e25a91392fb6843ccf7ef3c/contract';
import startContract from '../../snapshots/37d130fe624fd963709e8897483e481a5dfc5fca1e25a91392fb6843ccf7ef3c/contract.json' with { type: 'json' };
import type { Contract as End } from '../../snapshots/4d194306854bf00d24e9bf396b5dc64675bde84534b42fa0aa051968f3dab699/contract';
import endContract from '../../snapshots/4d194306854bf00d24e9bf396b5dc64675bde84534b42fa0aa051968f3dab699/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col, lit } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      this.addColumn({
        schema: 'public',
        table: 'Task',
        column: col('sandboxId', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
      this.setDefault({
        schema: 'public',
        table: 'Task',
        column: col('status', 'text', {
          default: lit('QUEUED'),
          codecRef: { codecId: 'pg/text@1' },
        }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
