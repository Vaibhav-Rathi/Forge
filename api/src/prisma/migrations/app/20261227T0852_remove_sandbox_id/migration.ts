#!/usr/bin/env -S node
import type { Contract as End } from '../../snapshots/1ce4555ded5524c01b0d6ecbe9710f0a7acad63a9f35c5c068830045e77df613/contract';
import endContract from '../../snapshots/1ce4555ded5524c01b0d6ecbe9710f0a7acad63a9f35c5c068830045e77df613/contract.json' with { type: 'json' };
import type { Contract as Start } from '../../snapshots/4d194306854bf00d24e9bf396b5dc64675bde84534b42fa0aa051968f3dab699/contract';
import startContract from '../../snapshots/4d194306854bf00d24e9bf396b5dc64675bde84534b42fa0aa051968f3dab699/contract.json' with { type: 'json' };
import { Migration, MigrationCLI } from '@prisma/orm-postgres/migration';

export default class M extends Migration<Start, End> {
  override readonly startContractJson = startContract;
  override readonly endContractJson = endContract;

  override get operations() {
    return [this.dropColumn({ schema: 'public', table: 'Task', column: 'sandboxId' })];
  }
}

MigrationCLI.run(import.meta.url, M);
