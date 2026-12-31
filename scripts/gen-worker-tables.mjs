#!/usr/bin/env node
/**
 * gen-worker-tables.mjs, public/data/worker-tables.json(청크 워커가 fetch하는 색,재질 표, JS-DIET)을
 *   src/worker-tables.js WORKER_TABLES(원본, Node bake 스크립트,테스트가 직접 import)에서 그대로 다시 쓴다.
 *   손으로 맞추면 부동소수 끝자리가 어긋날 수 있음(A5co: lin(0.42) 1 ulp → data-contracts 실패). 표를 바꾸면 이 스크립트를 돌릴 것.
 * 사용: node scripts/gen-worker-tables.mjs [--check]   (--check: 쓰지 않고 다르면 exit 1)
 */
import fs from 'node:fs';
import path from 'node:path';
import { shopWallBands } from './shop-wall-boxes.mjs';

function emit(name, value) {
  const out = path.resolve(import.meta.dirname, '..', name);
  const want = JSON.stringify(value), have = fs.existsSync(out) ? fs.readFileSync(out, 'utf8') : null;
  if (have === want) console.log(`[gen-worker-tables] ${name} ${want.length}B, 변화 없음`);
  else if (process.argv.includes('--check')) {
    console.error(`[gen-worker-tables] --check: ${name} 다시 생성하려면 node scripts/gen-worker-tables.mjs 실행`);
    process.exit(1);
  } else {
    fs.writeFileSync(out + '.tmp', want);
    fs.renameSync(out + '.tmp', out);
    console.log(`[gen-worker-tables] ${name} ${want.length}B 씀`);
  }
}

// The many consumers of WORKER_TABLES can read the small precomputed list
// without opening hundreds of map tiles at startup.
emit('data/shop-wall-boxes.json', await shopWallBands());
const { WORKER_TABLES } = await import('../src/worker-tables.js');
emit('public/data/worker-tables.json', WORKER_TABLES);
