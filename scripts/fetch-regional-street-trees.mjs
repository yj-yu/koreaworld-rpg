#!/usr/bin/env node
// Surveyed street trees outside Seoul: data.go.kr -> raw/regional-street-trees (git-ignored) -> data/regional-street-trees (kept, reduced).
// The files are the ones the portal's download button gives without a key or a sign-in. What is in raw/ already is not asked for again.
// Use: node scripts/fetch-regional-street-trees.mjs, then node scripts/bake-regional-street-trees.mjs
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { portalFile } from './lib/regional-trees/portal.mjs';
import { DATA, LICENSE, RAW, SOURCES, pageOf } from './lib/regional-trees/sources.mjs';
import { TREE_ROWS, decode, records } from './lib/regional-trees/survey.mjs';
import { packSquares, squares } from './lib/regional-trees/reduced.mjs';

mkdirSync(RAW, { recursive: true }); mkdirSync(DATA, { recursive: true });
const about = [];
for (const s of SOURCES) {
  const file = `${RAW}/${s.pk}.csv`;
  if (!existsSync(file)) {
    const got = await portalFile(s.pk);
    if (!got.name.endsWith(s.release.replaceAll('-', ''))) throw Error(`${got.name} is newer than ${s.release}: update sources.mjs`);
    writeFileSync(file, got.body);
  }
  let rows = 0;
  const read = function* () { for (const r of records(decode(readFileSync(file)))) { rows++; const t = TREE_ROWS[s.id](r); if (t) yield t; } };
  const { trees, squares: map } = squares(read());
  writeFileSync(`${DATA}/${s.id}.bin`, packSquares(map));
  about.push({ id: s.id, name: s.name, page: pageOf(s), license: LICENSE, release: s.release, rows, trees, squares: map.size });
  console.log(JSON.stringify(about.at(-1)));
}
writeFileSync(`${DATA}/sources.json`, JSON.stringify(about, null, 1) + '\n');
