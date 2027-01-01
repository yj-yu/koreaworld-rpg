// 서울 지하철 자료(import-seoul-rail.mjs의 JSON)를 휴대폰용 작은 파일로 묶는다. 읽는 쪽과 파일 꼴: public/journey/rail-timetable.js
//   사용: node scripts/pack-seoul-rail.mjs raw/seoul/seoul-subway-real.json [public/data/seoul-rail-times.bin]
import fs from 'node:fs';
import { deflateRawSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';
import { decTimes, stnKey } from '../public/journey/seoul-transit-core.js';

const NAME = new Map([[Uint8Array, 'u8'], [Uint16Array, 'u16'], [Uint32Array, 'u32']]);
// 형식 배열은 넘치는 값을 말없이 자르므로 담기 전에 확인한다
const as = (T, a) => { const t = T.from(a); for (let i = 0; i < t.length; i++) if (t[i] !== a[i]) throw new Error(`${T.name}에 담을 수 없는 값 ${a[i]}`); return t; };
function join(head, arrays) {
  head.a = Object.entries(arrays).map(([k, v]) => [k, NAME.get(v.constructor), v.length]);
  const h = Buffer.from(JSON.stringify(head)), pad = b => Buffer.concat([b, Buffer.alloc(-b.length & 3)]), n = Buffer.alloc(4);
  n.writeUInt32LE(h.length);
  return deflateRawSync(Buffer.concat([pad(Buffer.concat([n, h])), ...Object.values(arrays).map(v => pad(Buffer.from(v.buffer, v.byteOffset, v.byteLength)))]), { level: 9 });
}
const offsets = lens => { const o = [0]; for (const l of lens) o.push(o.at(-1) + l); return o; };

export function packRail({ src, ym, q, st, runs }) {
  // st 열쇠는 '노선|역'. 열차 묶음의 역 id는 노선 안에서 st 번호로 바꾼다
  const keys = Object.entries(st).map(([k, v]) => [...k.split('|'), v.id || '', v.on ? 1 : 0]), at = new Map(keys.map(([l, , id], i) => [l + '|' + id, i]));
  if (keys.some(k => k[1] !== stnKey(k[1]))) throw new Error('역 이름 열쇠가 다름');
  const R = [], P = [], start = [], vec = [], V = new Map();
  for (const [line, day, ids, clocks] of runs) {
    R.push(+line, day, P.length, start.length);
    for (const id of ids) { const i = at.get(line + '|' + id); if (i === undefined) throw new Error(`${line}호선에 없는 역 ${id}`); P.push(i); }
    for (const c of clocks) {
      const t = decTimes(c), d = t.slice(1).map((v, i) => v - t[i]).join();
      if (t.length !== ids.length) throw new Error('역 수와 시각 수가 다름');
      if (!V.has(d)) V.set(d, V.size); // 역 사이 걸리는 시간이 같은 열차는 한 벌만 적는다
      start.push(t[0]); vec.push(V.get(d));
    }
  }
  R.push(0, 0, P.length, start.length);
  const vecs = [...V.keys()].map(d => (d ? d.split(',').map(Number) : [])), hours = Object.values(st).flatMap(v => [...(v.on || Array(24).fill(0)), ...(v.off || Array(24).fill(0))]);
  return join({ src, ym, q, st: keys }, { vecAt: as(Uint32Array, offsets(vecs.map(v => v.length))), on: as(Uint16Array, hours), runs: as(Uint16Array, R), path: as(Uint16Array, P), start: as(Uint16Array, start), vec: as(Uint16Array, vec), vecs: as(Uint8Array, vecs.flat()) });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [input, out = 'public/data/seoul-rail-times.bin'] = process.argv.slice(2);
  if (!input) { console.error('사용: node scripts/pack-seoul-rail.mjs seoul-subway-real.json [출력]'); process.exit(1); }
  const b = packRail(JSON.parse(fs.readFileSync(input, 'utf8'))); fs.writeFileSync(out, b); console.log(out, b.length);
}
