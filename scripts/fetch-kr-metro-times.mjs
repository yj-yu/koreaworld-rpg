#!/usr/bin/env node
// Provincial urban rail times, step 1: download the pinned upstream files into raw/kr-metro-times/ (git-ignored).
//   node scripts/fetch-kr-metro-times.mjs
// Source, commit and licence: scripts/kr-metro-times/upstream.mjs. Next: node scripts/bake-kr-metro-times.mjs
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { UPSTREAM, rawUrl } from './kr-metro-times/upstream.mjs';

export const RAW = path.resolve(import.meta.dirname, '../raw/kr-metro-times');
// Kept byte for byte under a name the repository's text checks do not read.
export const rawFile = name => path.join(RAW, path.basename(UPSTREAM.files[name][0]) + '.upstream');
export const sha256 = buf => createHash('sha256').update(buf).digest('hex');

if (import.meta.url === `file://${process.argv[1]}`) {
  fs.mkdirSync(RAW, { recursive: true });
  for (const [name, [file, hash]] of Object.entries(UPSTREAM.files)) {
    const res = await fetch(rawUrl(file));
    if (!res.ok) throw new Error(`${file}: HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (hash && sha256(buf) !== hash) throw new Error(`${file}: sha256 ${sha256(buf)} is not the pinned ${hash}`);
    fs.writeFileSync(rawFile(name), buf);
    console.log(`[fetch-kr-metro-times] ${file} @ ${UPSTREAM.commit.slice(0, 7)}: ${buf.length} bytes`);
  }
}
