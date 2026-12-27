#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/0faa998376a48b9e9ffcf836e0f1286a5ca27b262f5f54e02d8d4dee0d5ffa3f/contract';
import endContract from '../../snapshots/0faa998376a48b9e9ffcf836e0f1286a5ca27b262f5f54e02d8d4dee0d5ffa3f/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/cb3c021a1814e53b0bd1f4acb3cc6edbe04f89bac3f1e09241547132558ce0f9/contract';
import startContract from '../../snapshots/cb3c021a1814e53b0bd1f4acb3cc6edbe04f89bac3f1e09241547132558ce0f9/contract.json' with { type: 'json' };
import { Migration, MigrationCLI, col } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [
      ...this.renameColumn({ schema: 'public', table: 'User', column: 'github', to: 'githubId' }),
      this.addColumn({
        schema: 'public',
        table: 'User',
        column: col('githubToken', 'text', { codecRef: { codecId: 'pg/text@1' } }),
      }),
    ];
  }
}

MigrationCLI.run(import.meta.url, M);
