#!/usr/bin/env node
// 서울 밖 지역의 출동 거점: data/bases/<종류>/<지역>.json(위도, 경도) → public/data/bases/<지역>.json(월드 m, seoul-bases.json과 같은 형식)
// 쓰는 곳: public/traffic-ext/bases.js (플레이어가 그 지역 둘레에 있을 때만 받는다). 적는 법은 data/bases/README.md
// 사용: node scripts/bake-bases.mjs [지역 id ...] [--check]     지역을 안 주면 전부
//       node scripts/bake-bases.mjs --find 이름 [이름 ...]       전국 지도 간판(public/korea m_ 타일, OSM과 Overture)에서 이름이 든 점의 좌표를 찾는다
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { O, xz } from './lib/korea-cells.mjs';
import { REGIONS, KINDS } from '../public/traffic-ext/bases.js';
import { strengthen } from './lib/base-strength.mjs';

const ROOT = path.resolve(import.meta.dirname, '..'), SRC = path.join(ROOT, 'data/bases'), OUT = path.join(ROOT, 'public/data/bases'), args = process.argv.slice(2);

if (args[0] === '--find') {
  const want = args.slice(1), KR = path.join(ROOT, 'public/korea'), seen = new Set();
  for (const f of fs.readdirSync(KR).filter(f => /^m_-?\d+_-?\d+\.bin$/.test(f)).sort()) {
    const [, GX, GZ] = f.match(/^m_(-?\d+)_(-?\d+)/).map(Number), m = zlib.inflateRawSync(fs.readFileSync(path.join(KR, f)));
    for (let sl = 0; sl < 1024; sl++) {
      const o0 = m.readUInt32LE(4 + sl * 4), o1 = m.readUInt32LE(8 + sl * 4); if (o1 <= o0 + 2) continue;
      const tx = GX * 32 + (sl & 31), tz = GZ * 32 + (sl >> 5); let o = o0; const nb = m.readUInt16LE(o); o += 2;
      for (let k = 0; k < nb; k++) { const nv = m.readUInt16LE(o) & 15; o += 4 + (nv ? nv * 4 : 6); }
      for (let k = 0, ns = o < o1 ? m[o++] : 0; k < ns && o + 6 <= o1; k++) {
        const x = tx * 500 - 250 + m.readUInt16LE(o) / 64, z = tz * 500 - 250 + m.readUInt16LE(o + 2) / 64, nm = m.subarray(o + 6, o + 6 + m[o + 5]).toString('utf8'); o += 6 + m[o + 5];
        const key = nm + Math.round(x) + Math.round(z);
        if (want.some(w => nm.replace(/\s/g, '').includes(w.replace(/\s/g, ''))) && !seen.has(key)) { seen.add(key); console.log(`${nm}\t${(O.lat - z / O.kz).toFixed(6)}, ${(O.lon + x / O.kx).toFixed(6)}`); }
      }
    }
  }
  console.log(`${seen.size} found`); process.exit(0);
}

const CHECK = args.includes('--check'), ids = args.filter(a => !a.startsWith('--'));
for (const id of ids) if (!REGIONS.some(r => r.id === id)) { console.error(`${id}: ${REGIONS.map(r => r.id).join(', ')}`); process.exit(1); }
let bad = 0;
for (const { id } of REGIONS.filter(r => !ids.length || ids.includes(r.id))) {
  const out = { license: '', note: 'scripts/bake-bases.mjs', cols: ['name', 'x', 'z', 'grade'] }, from = new Set();
  const isles = path.join(SRC, 'islands', id + '.json');
  if (fs.existsSync(isles)) out.islands = JSON.parse(fs.readFileSync(isles, 'utf8')).map(([, s, w, n, e]) => [...xz(w, n), ...xz(e, s)].map(Math.round)); // [x0, z0, x1, z1]
  for (const kind of KINDS) {
    const f = path.join(SRC, kind, id + '.json'), j = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, 'utf8')) : { sources: [], rows: [] };
    if (j.rows.length) for (const s of j.sources) from.add(`${s.name} (${s.license})`);
    out[kind] = j.rows.map(([name, la, lo, grade = 0]) => [name, ...xz(lo, la).map(Math.round), grade]);
  }
  out.license = [...from].join(', ');
  strengthen(id, out); // 거점마다 차와 근무 인원 (data/bases/strength)
  const text = JSON.stringify(out), to = path.join(OUT, id + '.json');
  if (CHECK) { if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== text) { console.error(`public/data/bases/${id}.json is stale: node scripts/bake-bases.mjs ${id}`); bad = 1; } } else fs.writeFileSync(to, text);
  console.log(`${id}: ${KINDS.map(k => `${k} ${out[k].length}`).join(', ')}, ${text.length} B`);
}
// 응급헬기가 있는 큰 병원(전국 한 파일): data/bases/heli/korea.json → heli.json. 응급실 자리와 등급은 병원 목록에서 이름으로 찾는다
{
  const { sources, rows } = JSON.parse(fs.readFileSync(path.join(SRC, 'heli/korea.json'), 'utf8')), er = new Map(JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/seoul-bases.json'), 'utf8')).hospital.map(b => [b[0], b.slice(1, 4)]));
  for (const { id } of REGIONS) { const f = path.join(SRC, 'hospital', id + '.json'); if (fs.existsSync(f)) for (const [n, la, lo, g] of JSON.parse(fs.readFileSync(f, 'utf8')).rows) if (!er.has(n)) er.set(n, [...xz(lo, la).map(Math.round), g]); }
  const heli = rows.map(([name, la, lo, kind, , all = 0]) => { if (!er.has(name)) { console.error(`heli: ${name} is not in the hospital lists`); process.exit(1); } return [name, ...xz(lo, la).map(Math.round), kind, all, ...er.get(name)]; });
  const text = JSON.stringify({ license: sources.map(s => `${s.name} (${s.license})`).join(', '), note: 'scripts/bake-bases.mjs', cols: ['name', 'x', 'z', 'kind', 'all', 'erX', 'erZ', 'grade'], heli }), to = path.join(OUT, 'heli.json');
  if (CHECK) { if (!fs.existsSync(to) || fs.readFileSync(to, 'utf8') !== text) { console.error('public/data/bases/heli.json is stale: node scripts/bake-bases.mjs'); bad = 1; } } else fs.writeFileSync(to, text);
  console.log(`heli ${heli.length}`);
}
process.exit(bad);
