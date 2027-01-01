#!/usr/bin/env node
/**
 * 빌드 뒤 dist/models 안에서 glb-lite(src/glb-lite.js loadGlbGeometries)로만 읽는 GLB를 gzip으로 바꿔 둔다.
 *   대상: public/data/rooftop-props-meta.json files(165개, 시작할 때 모두 받음) + seoul-signal, models/arch/*.glb(arch-instancing).
 *   호스팅(GitHub Pages 등)이 .glb를 압축해 보내지 않아도 전송량이 약 7 MB에서 1.4 MB로 준다. glb-lite는 1f 8b로 시작하면
 *   DecompressionStream('gzip')으로 풀어 읽는다. 궁궐 GLB는 전용 전송 모듈에서 해제한 뒤 GLTFLoader에 넘긴다. 원본(public/models)은 그대로.
 *   사용: vite build 뒤 node scripts/gzip-lite-glbs.mjs [distDir]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const ROOT = path.resolve(import.meta.dirname, '..'), DIST = path.resolve(process.argv[2] || path.join(ROOT, 'dist'));
import { liteGeometryPaths } from './lib/lite-geometry-paths.mjs';
let n = 0, a = 0, b = 0;
// Street and roof props: 313 requests of a few KB each took many round trips. The game reads these two files instead
// (src/props/rooftop-props.js). The single files stay for everything else that asks for one.
{
  const read = f => { const p = path.join(DIST, 'models', f); if (!fs.existsSync(p)) return null; const x = fs.readFileSync(p); return x[0] === 0x1f && x[1] === 0x8b ? zlib.gunzipSync(x) : x; };
  const { files } = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/rooftop-props-meta.json'), 'utf8')), levels = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/prop-levels.json'), 'utf8'));
  for (const [k, tag] of [['near', ''], ['far', '-far']]) {
    const list = [...new Set(files)].filter(f => !tag || levels[f]?.far).map(f => [f, read(f + tag + '.glb')]).filter(e => e[1]);
    if (!list.length) continue;
    const head = Buffer.from(JSON.stringify(list.map(([f, x]) => [f, x.length]))), size = Buffer.alloc(4); size.writeUInt32LE(head.length);
    const gz = zlib.gzipSync(Buffer.concat([size, head, ...list.map(e => e[1])]), { level: 9 });
    fs.writeFileSync(path.join(DIST, 'models/props-' + k + '.pack'), gz);
    console.log(`[gzip-lite-glbs] props-${k}.pack ${list.length} models ${(gz.length / 1e3) | 0} KB`);
  }
}
for (const f of liteGeometryPaths(ROOT, DIST)) {
  const p = path.join(DIST, f);
  if (!fs.existsSync(p)) continue;
  const raw = fs.readFileSync(p);
  if (raw[0] === 0x1f && raw[1] === 0x8b) continue; // 이미 gzip
  const gz = zlib.gzipSync(raw, { level: 9 });
  if (gz.length > raw.length * .8) continue; // 이득 적으면 그대로
  fs.writeFileSync(p, gz); n++; a += raw.length; b += gz.length;
}
console.log(`[gzip-lite-glbs] ${n}개 GLB ${(a / 1e6).toFixed(2)} MB -> ${(b / 1e6).toFixed(2)} MB`);

// The dedicated palace loader accepts plain and gzip bodies at the same URL.
// No asset is resampled. Verify the full round trip before writing to dist.
const khs = path.join(DIST, 'models/khs');
let packed = 0, saved = 0;
for (const dir of [khs, path.join(khs, 'survey')]) {
  if (!fs.existsSync(dir)) continue;
  for (const file of fs.readdirSync(dir)) {
    if (!file.endsWith('.glb')) continue;
    const dest = path.join(dir, file);
    const bytes = fs.readFileSync(dest);
    if (bytes[0] === 31 && bytes[1] === 139) continue;
    const gz = zlib.gzipSync(bytes, { level: 5 });
    if (gz.length > bytes.length * .98) continue;
    if (!zlib.gunzipSync(gz).equals(bytes)) throw Error('Heritage transport mismatch ' + file);
    fs.writeFileSync(dest, gz);
    packed++;
    saved += bytes.length - gz.length;
  }
}
console.log('[palaces] compressed', packed, 'saved bytes', saved);
