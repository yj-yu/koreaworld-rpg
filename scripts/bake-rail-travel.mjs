// 지방 철도 여행 카드,철도 여행자 도장 데이터 굽기 (public/journey/rail-data.js)
// 역 순서는 regional_rail.json을 따른다. 도장과 여행 카드의 좌표는 게임 정문 밖에 둔다.
// 시간: research/nationsim/data/travel_korea.npz 의 rg_r(역 대 역 철도 시간 초, 기다림,갈아타기 포함, 속도 가정 = 추정).
// 각 역은 rg_x, rg_z(같은 세계 좌표)에서 가장 가까운 역 노드로 맞춤(50 m 넘으면 실패). numpy 없이 npz(zip)를 직접 읽음.
// 사용: node scripts/bake-rail-travel.mjs [--check]
import { readFileSync, writeFileSync } from 'node:fs';
import { inflateRawSync } from 'node:zlib';
import { hubPlan, stationPins } from '../public/metro/rail-hubs.js';
import { shift } from '../public/metro/metro-rail.js';

const root = new URL('../', import.meta.url);
const read = p => readFileSync(new URL(p, root));
const O = JSON.parse(read('public/chunks/manifest.json')).origin;
const toXZ = (la, lo) => [(lo - O.lon) * O.kx, -(la - O.lat) * O.kz];
const rail = JSON.parse(read('research/nationsim/data/regional_rail.json'));
const OUT = new URL('public/journey/rail-data.js', root);

// npz = zip of .npy. 중앙 디렉터리로 항목을 찾고(저장 또는 deflate), .npy 머리말(dtype, shape)을 읽음
function readNpz(buf) {
  let e = buf.length - 22; while (e >= 0 && buf.readUInt32LE(e) !== 0x06054b50) e--;
  if (e < 0) throw Error('npz: no end of central directory');
  const n = buf.readUInt16LE(e + 10); let p = buf.readUInt32LE(e + 16); const out = {};
  for (let i = 0; i < n; i++) {
    const method = buf.readUInt16LE(p + 10), csize = buf.readUInt32LE(p + 20), nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32), off = buf.readUInt32LE(p + 42);
    const name = buf.toString('utf8', p + 46, p + 46 + nl); p += 46 + nl + xl + cl;
    const ln = buf.readUInt16LE(off + 26), lx = buf.readUInt16LE(off + 28), d0 = off + 30 + ln + lx, raw = buf.subarray(d0, d0 + csize);
    const data = method === 0 ? raw : method === 8 ? inflateRawSync(raw) : null;
    if (!data) throw Error('npz: method ' + method);
    const hl = data[6] === 1 ? data.readUInt16LE(8) : data.readUInt32LE(8), h0 = data[6] === 1 ? 10 : 12, hdr = data.toString('latin1', h0, h0 + hl);
    const descr = /'descr':\s*'([^']+)'/.exec(hdr)[1], shape = /'shape':\s*\(([^)]*)\)/.exec(hdr)[1].split(',').filter(s => s.trim()).map(Number);
    if (/'fortran_order':\s*True/.test(hdr)) throw Error('npz: fortran order');
    const body = data.subarray(h0 + hl), T = { '<u2': Uint16Array, '<f4': Float32Array, '<i4': Int32Array, '|u1': Uint8Array }[descr];
    out[name.replace(/\.npy$/, '')] = T && { shape, a: new T(body.buffer.slice(body.byteOffset, body.byteOffset + body.length)) };
  }
  return out;
}
const npz = readNpz(read('research/nationsim/data/travel_korea.npz'));
const { rg_r, rg_x, rg_z } = npz, N = rg_x.a.length;
if (rg_r.shape[0] !== N || rg_r.shape[1] !== N) throw Error('rg_r shape');

const LINE_NAME = { 'ktx-gyeongbu': 'KTX 경부선', 'ktx-honam': 'KTX 호남선', 'ktx-jeolla': 'KTX 전라선', 'ktx-gyeongjeon': 'KTX 경전선', 'srt-gyeongbu': 'SRT 경부선', 'srt-honam': 'SRT 호남선', 'ktx-gangneung': 'KTX 강릉선', 'ktx-jungang': 'KTX 중앙선' };
const lines = rail.lines.filter(l => l.kind === 'ktx');
for (const l of lines) if (!LINE_NAME[l.id]) throw Error('no display name for ' + l.id);
const ids = [...new Set(lines.flatMap(l => l.stations))];
const r5 = v => Math.round(v * 1e5) / 1e5;
const stations = ids.map((i, index) => {
  const s = rail.stations[i], [x, z] = toXZ(s.lat, s.lon);
  let best = -1, bd = Infinity; for (let k = 0; k < N; k++) { const d = Math.hypot(rg_x.a[k] - x, rg_z.a[k] - z); if (d < bd) { bd = d; best = k; } }
  if (bd > 50) throw Error(`${s.name}: no rail node within 50 m (${Math.round(bd)} m)`);
  // Keep the original research node for travel times. Its city location
  // may be kilometres from the boarding platform. A journey card takes
  // the player to the street, one metre beyond the 2.6 m entrance lip.
  const [name, , lat, lon] = stationPins[index] ?? [];
  const expected = s.name === '신경주' ? '경주' : s.name.replace(/역$/, '');
  if (name !== expected) throw Error('Check express stop ' + index + ' for ' + s.name);
  const hub = hubPlan(index, ...toXZ(lat, lon), name);
  const door = shift(hub.front, 0, -3.6);
  return { name: s.name, lat: r5(O.lat - door.z / O.kz), lon: r5(O.lon + door.x / O.kx), node: best };
});
// 분 단위 시간표(행 = 출발, 열 = 도착), 0 = 이을 수 없음
const min = stations.map(a => stations.map(b => { if (a === b) return 0; const v = rg_r.a[a.node * N + b.node]; return v >= 65535 ? 0 : Math.max(1, Math.round(v / 60)); }));
const data = {
  version: 1, estimated: true,
  lines: lines.map(l => [l.id, LINE_NAME[l.id], l.stations.map(i => ids.indexOf(i))]),
  stations: stations.map(s => [s.name, s.lat, s.lon]),
  min,
};
const body = `// 자동 생성: node scripts/bake-rail-travel.mjs (손으로 고치지 말 것)
// 노선은 research/nationsim/data/regional_rail.json(OSM, ODbL-1.0), 시간은 travel_korea.npz rg_r(추정)에서 가져온다.
// 정문 좌표는 public/metro/rail-hubs.js의 게임 속 출입구를 기준으로 한다.
// lines: [id, 이름, 역 번호들], stations: [이름, 위도, 경도], min[출발][도착] = 철도 시간(분, 추정, 0 = 없음)
export const RAIL_DATA = ${JSON.stringify(data)};
`;
if (process.argv.includes('--check')) {
  let cur = ''; try { cur = readFileSync(OUT, 'utf8'); } catch {}
  if (cur !== body) { console.error('rail-data.js 가 굽기 결과와 다름: node scripts/bake-rail-travel.mjs'); process.exit(1); }
  console.log(`rail-data.js OK (${stations.length} stations)`);
} else {
  writeFileSync(OUT, body);
  const at = n => stations.findIndex(s => s.name === n);
  console.log(`stations ${stations.length}, lines ${lines.length}, bytes ${Buffer.byteLength(body)}`);
  for (const [a, b] of [['서울역', '부산역'], ['용산', '광주송정역'], ['수서', '부산역'], ['서울역', '강릉'], ['청량리', '안동'], ['서울역', '대전역'], ['동대구역', '부산역']]) console.log(a, '>', b, min[at(a)]?.[at(b)], 'min');
}
