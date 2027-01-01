// Seoul city bus boardings by stop and hour -> public/data/seoul-bus-stop-hours.json
// Sources (Seoul Open Data Plaza, KOGL type 1, no key needed):
//   OA-12913 서울시 버스노선별 정류장별 시간대별 승하차 인원 정보 (card taps per route, stop and hour, a month's total)
//   OA-15067 서울시 버스정류소 위치정보 (stop ID, name, longitude, latitude, kind)
// Download: NODE_USE_ENV_PROXY=1 node scripts/build-seoul-bus-stop-hours.mjs --fetch=202611 (saves both into raw/seoul/transit, git-ignored),
// then the same command without --fetch, or with --ym=YYYYMM, builds the table.
// Output: mean[24] = boardings an hour at the average stop (daily mean), shapes[K][24] = typical days (k-means of each stop's hours,
// per mille of its day), s = base64 of records [x int16 (2 m), z int16 (2 m), daily boardings uint16, shape uint8] in game metres
// from the world origin. Summed over all routes at the stop; the month mixes weekdays and weekends.
import fs from 'node:fs';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const FETCH = arg('fetch', ''), YM = arg('ym', FETCH || '202611'), K = 16;
const DIR = 'raw/seoul/transit', RAW = `${DIR}/bus-hourly-${YM}.csv`, STOPS = `${DIR}/bus-stops-oa15067.csv`, OUT = 'public/data/seoul-bus-stop-hours.json';
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38064104556, kz: 110950 }; // game origin (scripts/build-seoul-transit-real.mjs)

async function sheet(infId, file, extra) {
  const body = new URLSearchParams({ srvType: 'S', infId, serviceKind: '1', pageNo: '1', ssUserId: 'SAMPLE_VIEW', strWhere: '', ...extra });
  const r = await fetch('https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do', { method: 'POST', body, signal: AbortSignal.timeout(600000) });
  if (!r.ok) throw new Error(infId + ' download failed: HTTP ' + r.status);
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer())); console.log('saved', file);
}
if (FETCH) {
  fs.mkdirSync(DIR, { recursive: true });
  await sheet('OA-12913', RAW, { strOrderby: 'USE_YM DESC,STOPS_ID ASC', filterCol: 'USE_YM', txtFilter: FETCH });
  await sheet('OA-15067', STOPS, { strOrderby: '', filterCol: '필터선택', txtFilter: '' });
}

const csv = f => new TextDecoder('euc-kr').decode(fs.readFileSync(f)).trim().split(/\r?\n/).map(l => [...l.matchAll(/"([^"]*)"|([^,]+)|(?<=,)(?=,|$)/g)].map(m => m[1] ?? m[2] ?? ''));
const B = csv(RAW), S = csv(STOPS);
const col = []; B[0].forEach((h, i) => { const m = h.match(/^(\d+)시승차총승객수$/); if (m) col.push([i, +m[1] % 24]); });
if (col.length !== 24) throw new Error('expected 24 boarding columns, got ' + col.length);
const iM = B[0].indexOf('사용년월'), iId = B[0].indexOf('표준버스정류장ID');
const days = new Date(Date.UTC(+YM.slice(0, 4), +YM.slice(4, 6), 0)).getUTCDate();
const on = new Map();
for (const r of B.slice(1)) { if (r[iM] !== YM) continue; const v = on.get(r[iId]) || on.set(r[iId], new Array(24).fill(0)).get(r[iId]); for (const [i, h] of col) v[h] += +r[i] || 0; }
const sId = S[0].indexOf('정류소번호'), sX = S[0].indexOf('X좌표'), sY = S[0].indexOf('Y좌표'), sK = S[0].indexOf('정류소 타입');
const stops = [];
for (const r of S.slice(1)) {
  const v = on.get(r[sId]), lon = +r[sX], lat = +r[sY]; if (!v || r[sK] === '한강선착장' || !Number.isFinite(lon) || !Number.isFinite(lat)) continue;
  const tot = v.reduce((a, b) => a + b, 0); if (tot < days) continue; // under one boarding a day
  const x = (lon - O.lon) * O.kx, z = -(lat - O.lat) * O.kz; if (Math.abs(x) > 65000 || Math.abs(z) > 65000) continue;
  stops.push({ x, z, day: v.map(a => a / days), tot: tot / days });
}
// mean stop, then K typical days by k-means on each stop's shape (seeded on a fixed spread of stops, deterministic)
const mean = new Array(24).fill(0); for (const s of stops) for (let h = 0; h < 24; h++) mean[h] += s.day[h] / stops.length;
const shp = stops.map(s => s.day.map(v => v / s.tot));
let C = Array.from({ length: K }, (_, k) => [...shp[Math.floor((k + .5) * shp.length / K)]]), lab = new Array(shp.length).fill(0);
for (let it = 0; it < 30; it++) {
  for (let i = 0; i < shp.length; i++) { let b = 0, bd = 1e9; for (let k = 0; k < K; k++) { let d = 0; for (let h = 0; h < 24; h++) d += (shp[i][h] - C[k][h]) ** 2; if (d < bd) { bd = d; b = k; } } lab[i] = b; }
  const S2 = Array.from({ length: K }, () => new Array(24).fill(0)), n = new Array(K).fill(0);
  for (let i = 0; i < shp.length; i++) { n[lab[i]]++; for (let h = 0; h < 24; h++) S2[lab[i]][h] += shp[i][h]; }
  C = C.map((c, k) => (n[k] ? S2[k].map(v => v / n[k]) : c));
}
const buf = Buffer.alloc(stops.length * 7);
stops.forEach((s, i) => { buf.writeInt16LE(Math.round(s.x / 2), i * 7); buf.writeInt16LE(Math.round(s.z / 2), i * 7 + 2); buf.writeUInt16LE(Math.min(65535, Math.round(s.tot)), i * 7 + 4); buf.writeUInt8(lab[i], i * 7 + 6); });
const out = { src: 'Seoul Open Data Plaza OA-12913 and OA-15067 (KOGL type 1), card taps, city buses', ym: YM,
  note: 'mean: boardings an hour at the average stop; shapes: per mille of a stop day; s: base64 int16 x/2, int16 z/2, uint16 boardings a day, uint8 shape',
  n: stops.length, mean: mean.map(v => +v.toFixed(2)), shapes: C.map(c => c.map(v => Math.round(v * 1000))), s: buf.toString('base64') };
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`${stops.length} stops (${on.size} in the ridership file), ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB; mean stop ${mean.reduce((a, b) => a + b, 0).toFixed(0)} boardings a day, peak hour ${mean.indexOf(Math.max(...mean))}`);
