// Seoul metro boarding and alighting by station and hour -> public/data/seoul-metro-hours.json
// Source: Seoul Open Data Plaza OA-12252 (서울시 지하철 호선별 역별 시간대별 승하차 인원 정보, lines 1 to 9 run by Seoul's agencies,
// one row per station, line and month, card taps summed over the month; licence 공공누리 제1유형).
// Download (no key needed): node scripts/build-seoul-metro-hours.mjs --fetch=202611 saves raw/seoul/transit/subway-hourly-202611.csv
// (git-ignored), then the same command without --fetch, or with --ym=YYYYMM, builds the table.
// Output: st[name] = [on24, off24], daily means (the month's total / its days) for the game stations of public/data/subway-stations.json,
// summed over the lines in the source; hour i is i:00 to i:59. Stations of other operators' lines (Shinbundang, airport railroad,
// Korail-only stops) are missing or only partly counted, and the month mixes weekdays and weekends.
import fs from 'node:fs';

const arg = (k, d) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d;
const FETCH = arg('fetch', ''), YM = arg('ym', FETCH || '202611');
const RAW = `raw/seoul/transit/subway-hourly-${YM}.csv`, OUT = 'public/data/seoul-metro-hours.json';

if (FETCH) {
  const body = new URLSearchParams({ srvType: 'S', infId: 'OA-12252', serviceKind: '1', pageNo: '1', ssUserId: 'SAMPLE_VIEW', strWhere: '',
    strOrderby: 'USE_MM DESC,SBWY_ROUT_LN_NM ASC,STTN ASC', filterCol: 'USE_MM', txtFilter: FETCH });
  const r = await fetch('https://datafile.seoul.go.kr/bigfile/iot/sheet/csv/download.do', { method: 'POST', body, signal: AbortSignal.timeout(120000) });
  if (!r.ok) throw new Error('download failed: HTTP ' + r.status);
  fs.mkdirSync('raw/seoul/transit', { recursive: true });
  fs.writeFileSync(RAW, Buffer.from(await r.arrayBuffer()));
  console.log('saved', RAW);
}

// CSV in EUC-KR (cp949), quoted fields
const text = new TextDecoder('euc-kr').decode(fs.readFileSync(RAW));
const rows = text.trim().split(/\r?\n/).map(l => [...l.matchAll(/"([^"]*)"|([^,]+)|(?<=,)(?=,|$)/g)].map(m => m[1] ?? m[2] ?? ''));
const head = rows[0], col = [];
head.forEach((h, i) => { const m = h.match(/^(\d\d)시-\d\d시 (승차|하차)인원$/); if (m) col.push([i, +m[1] % 24, m[2] === '승차' ? 0 : 1]); });
if (col.length !== 48) throw new Error('expected 48 hour columns, got ' + col.length);
const iM = head.indexOf('사용월'), iS = head.indexOf('지하철역');
const key = n => n.replace(/\(.*?\)/g, '').replace(/역$/, '').replace(/\s+/g, '');
const days = new Date(Date.UTC(+YM.slice(0, 4), +YM.slice(4, 6), 0)).getUTCDate();
const src = new Map();
for (const r of rows.slice(1)) {
  if (r[iM] !== YM) continue;
  const k = key(r[iS]), v = src.get(k) || src.set(k, [new Array(24).fill(0), new Array(24).fill(0)]).get(k);
  for (const [i, h, w] of col) v[w][h] += +r[i] || 0;
}
const game = JSON.parse(fs.readFileSync('public/data/subway-stations.json', 'utf8')).stations;
const st = {}; let hit = 0;
for (const s of game) {
  const v = src.get(key(s.name)); if (!v) continue;
  const tot = v[0].reduce((a, b) => a + b, 0) + v[1].reduce((a, b) => a + b, 0); if (tot < days * 50) continue;
  st[s.name] = v.map(a => a.map(x => Math.round(x / days))); hit++;
}
const out = { src: 'Seoul Open Data Plaza OA-12252 (KOGL type 1), card taps, lines 1 to 9', ym: YM, note: 'daily mean per hour [boarding, alighting]; month mixes weekdays and weekends', st };
fs.writeFileSync(OUT, JSON.stringify(out));
console.log(`${hit} of ${game.length} game stations matched (${src.size} source stations), ${(fs.statSync(OUT).size / 1024).toFixed(1)} KB`);
const g = st['강남역'] || st['강남'], b = st['신림역'] || st['신림'];
if (g) console.log('Gangnam 08h on/off', g[0][8], g[1][8], '18h', g[0][18], g[1][18]);
if (b) console.log('Sillim 08h on/off', b[0][8], b[1][8], '18h', b[0][18], b[1][18]);
