#!/usr/bin/env node
/**
 * gen-worker-tables.mjs — [BLDG-A5cp] public/data/worker-tables.json(청크 워커가 fetch하는 색,재질 표, JS-DIET)을
 *   src/worker-tables.js WORKER_TABLES(원본 — Node bake 스크립트,테스트가 직접 import)에서 그대로 다시 쓴다.
 *   손으로 맞추면 부동소수 끝자리가 어긋날 수 있음(A5co: lin(0.42) 1 ulp → data-contracts 실패). 표를 바꾸면 이 스크립트를 돌릴 것.
 * 사용: node scripts/gen-worker-tables.mjs [--check]   (--check: 쓰지 않고 다르면 exit 1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { WORKER_TABLES } from '../src/worker-tables.js';

const OUT = path.resolve(import.meta.dirname, '../public/data/worker-tables.json');
const want = JSON.stringify(WORKER_TABLES), have = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : null;
if (have === want) console.log(`[gen-worker-tables] public/data/worker-tables.json ${want.length}B — 변화 없음`);
else if (process.argv.includes('--check')) { console.error('[gen-worker-tables] --check: public/data/worker-tables.json ≠ src/worker-tables.js WORKER_TABLES — node scripts/gen-worker-tables.mjs 로 다시 쓸 것'); process.exit(1); }
else { fs.writeFileSync(OUT + '.tmp', want); fs.renameSync(OUT + '.tmp', OUT); console.log(`[gen-worker-tables] public/data/worker-tables.json ${want.length}B 씀`); }
