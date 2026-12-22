// 서울시 가로수 위치정보 xlsx (서울 열린데이터광장 OA-22904 "2026 서울시 가로수 위치정보.xlsx") → raw/seoul-street-trees/grid.bin
// 열: A 자치구, B 노선, C 수종, D 도로명주소, E 지번주소, F 경도, G 위도. 시트 27개(25개 구 + 중부공원여가센터 + 서울시설공단).
// 50 m 칸마다 수종군(1 은행, 2 그 밖의 활엽, 3 침엽, 4 양버즘, 5 벚) 그루 수를 세어 가장 많은 군을 4비트로 적는다. '공분'(빈 식재 구덩이)은 뺀다.
// 사용: node scripts/seoul-street-trees-grid.mjs "<xlsx 경로>" && node scripts/build-seoul-street-trees.mjs
import fs from 'node:fs';
import zlib from 'node:zlib';
const [lat0, lon0, kx, kz] = [37.5665, 126.978, 88237.38064104556, 110950];
const CS = 50, X0 = -19000, Z0 = -18000, W = 780, H = 720;
const buf = fs.readFileSync(process.argv[2]);
let e = buf.length - 22; while (buf.readUInt32LE(e) !== 0x06054b50) e--;
const files = {}; let p = buf.readUInt32LE(e + 16);
for (let i = 0, n = buf.readUInt16LE(e + 10); i < n; i++) {
  const nl = buf.readUInt16LE(p + 28), xl = buf.readUInt16LE(p + 30), cl = buf.readUInt16LE(p + 32);
  files[buf.toString('utf8', p + 46, p + 46 + nl)] = { m: buf.readUInt16LE(p + 10), cs: buf.readUInt32LE(p + 20), off: buf.readUInt32LE(p + 42) };
  p += 46 + nl + xl + cl;
}
const unz = name => { const f = files[name], s = f.off + 30 + buf.readUInt16LE(f.off + 26) + buf.readUInt16LE(f.off + 28), d = buf.subarray(s, s + f.cs); return (f.m ? zlib.inflateRawSync(d) : d).toString('utf8'); };
const ss = [...unz('xl/sharedStrings.xml').matchAll(/<si>([\s\S]*?)<\/si>/g)].map(m => m[1].replace(/<[^>]+>/g, ''));
const cls = s => /은행/.test(s) ? 1 : /소나무|반송|잣나무|향나무|주목|메타세쿼이아|낙우송|전나무|가문비|섬잣|스트로브|측백|편백|삼나무|히말라야/.test(s) ? 3 : /버즘|플라타너스/.test(s) ? 4 : /벚/.test(s) ? 5 : 2;
const cnt = new Map(); let trees = 0;
for (const name of Object.keys(files).filter(f => /^xl\/worksheets\/sheet\d+\.xml$/.test(f))) {
  for (const m of unz(name).matchAll(/<row [^>]*>([\s\S]*?)<\/row>/g)) {
    const o = {};
    for (const c of m[1].matchAll(/<c r="([A-Z]+)\d+"([^>]*)>(?:<v>([^<]*)<\/v>)?/g)) o[c[1]] = /t="s"/.test(c[2]) ? ss[+c[3]] : c[3];
    const lon = +o.F, lat = +o.G;
    if (!(lon > 126 && lon < 128 && lat > 37 && lat < 38) || !o.C || o.C === '공분') continue;
    const i = Math.floor(((lon - lon0) * kx - X0) / CS), j = Math.floor((-(lat - lat0) * kz - Z0) / CS);
    if (i < 0 || j < 0 || i >= W || j >= H) continue;
    const k = j * W + i; let a = cnt.get(k); if (!a) cnt.set(k, a = [0, 0, 0, 0, 0, 0]); a[cls(o.C)]++; trees++;
  }
}
const g = new Uint8Array(W * H / 2);
for (const [k, a] of cnt) g[k >> 1] |= a.indexOf(Math.max(...a)) << ((k & 1) * 4);
fs.mkdirSync('raw/seoul-street-trees', { recursive: true });
fs.writeFileSync('raw/seoul-street-trees/grid.bin', g);
console.log(`[street-trees-grid] ${trees} trees, ${cnt.size} cells`);
