// Build the peninsula figures for the project page.
// node scripts/project-peninsula.mjs --write refreshes the figures, JSON and 100 m density tiles.
// The file is a dated snapshot. It holds landmark points, a 2 km building grid and
// the distance curves. No resident, population or economic data is read here.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { inflateRawSync } from 'node:zlib';
import { cellOf, O } from './lib/korea-cells.mjs';
import { decodeTerrainOverview } from '../src/chunk-format.js';
import { vectorSlots } from '../public/app-ext/north-world.js';

const url = file => new URL('../' + file, import.meta.url);
const json = file => JSON.parse(readFileSync(url(file)));
const north = name => inflateRawSync(readFileSync(url('public/north/' + name + '.bin')));
const buffer = b => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
const xy = (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz];

// Landmark types follow the place name, then the model id. The first match wins.
// Anything left over is a named tower, block of flats, office, hotel, shop or street.
export const TYPES = ['heritage', 'transport', 'civic', 'culture', 'leisure', 'urban'];
const RULES = [
  // Names that a broader rule below would misread.
  ['urban', /오페라W|누리꿈스퀘어|아모레퍼시픽|교보|강남역|코엑스|누리마루|5일장|장터$|두타몰|던던|수산물식당|송도원각|화성각|기자재공장|^tech-/],
  ['heritage', /을밀대|최승대|세병관|서노대|철옹성|덕원수도원|향교|교회|성당|석빙고|세마대|숭례문|흥인지문|석조전|서대문형무소/],
  ['culture', /역사관|빙상관|컨벤시아|킨텍스|핸드볼|소년궁전|문화궁전|태양궁전|중앙회관|문화회관|미술전람관|영화과학연구소/],
  ['transport', /엑스포역|공항|송화거리 고가다리/],
  ['leisure', /곱등어관|전망길|산책길|호반 군상|벼랑길|시중대|상팔담/],
  ['civic', /지방법원/],
  ['civic', /대학교|KAIST|성균관대학|^campus-|^uni-/],
  ['heritage', /공심돈|포석정|삼성혈|촉석루|소쇄원|생금집|동춘당|독립문|상원암|칠층석탑|건봉사|주심포|무지개다리|월파루|부용당|나성|성벽|가마터|발어참성|감신총|박연폭포|총석정|사선정|북장대|귀틀집|옛 살림집|고향집|한옥|홍교|모전교|선죽교|만월대|첨성대/],
  ['urban', /먹자골목|거리$|거리 |길$|시장|상점|백화점|살림집|호텔|려관|객주집|몰 |몰$|플라자|카페|골목/],
  ['culture', /박물관|미술관|기념관|기념비|기념탑|기념공원|전쟁|극장|문학|예술의전당|문화전당|문화회관|문화관|문예회관|예술회관|경기장|운동장|야구장|체육|경기관|바드민톤|보링관|스케이트파크|스타디움|스카이돔|KSPO|아레나|천문|과학관|과학기술전당|도예|자연사|국제친선|교예|전시관|전시장|컨벤션|사적관|선물관|영화|씨네|창작사|소년궁전|전람관|트라이보울|현충원|현충탑|호국원|전적|음악당|오페라하우스|민속관|주체사상탑|우의탑|해방탑|천리마동상|개선문|푸에블로|동상|평화누리|공예|수예|^(arts|culture|memorial|lit|craft|astro|eco)-/],
  ['leisure', /해수욕장|해변|해상산책로|폭포|동굴|대굴|굴$|수목원|휴양림|국립공원|온천|온탕|스키|리조트|케이블카|출렁다리|구름다리|스카이워크|스카이밸리|전망|동물원|식물원|유원지|유희장|물놀이|목장|마리나|아쿠아|수족관|호수공원|한강공원|호반|녹차밭|에버랜드|서울랜드|경주월드|매직|대관람차|엑스포|만물상|옥류동|천지|벼랑길|주상절리|사구|기암|장수못|연못|분수|빙상|창광원|류경원|숲길|어린이대공원|자전거|야영소|세빛섬|자벌레|^(beach|npark|cave|spa|resort|cablecar|sky|arboretum|waterfall|obs|zoo|ranch|garden|forest|aqua|lake|marina|dam|rural|bike|tea)-/],
  ['transport', /역$|역사|역과|역 |KTX|터미널|공항|휴게소|휴계소|영업소|요금소|등대|항$|부두|선착장|승강장|철교|고가다리|환승센터|대교|교$|다리$|서해갑문|유람선|서울로 7017|^(rest|toll|station|terminal|ferry|fport|airport)-/],
  ['civic', /시청|도청|군청|구청|청사|의사당|법원|경찰|소방|119|병원|산원|도서관|우체국|세관|면사무소|학교|학습당|연구소|한국은행|대통령기록관|^(civic|hospital|lib|county|tech)-/],
  ['heritage', /성곽|읍성|산성|[가-힣]성$|토성|성돌|문지|문루|[가-힣]문$|[가-힣]문[과 ]|홍살문|궁|종묘|사직|향교|서원|석탑|전탑|철당간|당간|석등|석불|마애|석비|비$|비[와 ]|사리탑|승탑|부도|다층탑|구층탑|다보탑|사지|[가-힣]사$|[가-힣]사[와 ]|암$|암[ 과]|대웅|전각|명륜당|릉|능침|정자각|능원|고분|총$|호분|묘|고인돌|고택|가옥|전통마을|민속|정자|루$|루[와 ]|정$|정[과 ]|각$|당$|만대$|보신각|종각|성당|교회|사원$|성원$|유적|돈대|진$|보$|객사|관아|동헌|숭령전|벽골제|은행나무|단군|석당|미륵|승전대|금강대|칠릉떼|양악탑|만세루|^(palace|hanyang|hyanggyo|tomb|fort|folk|ruin|ancient|pavilion|church)-|Pagoda|Flagpole/],
];
export function typeOf(id, name) {
  name = name.replace(/ *\((위치|옛|일부)?[^)]*(추정|재현|모습)\)/g, '');
  for (const [type, rule] of RULES) if (rule.test(name) || rule.test(id)) return type;
  return 'urban';
}
export function sites() {
  const hero = new Map(json('public/data/world-static.json').heroLandmarks.map(m => [m.id, m]));
  const label = { ...json('public/i18n/en.json'), ...json('scripts/project-atlas/labels.json') };
  const south = json('public/data/landmarks-meta.json').meta.map(m => m.inline ? m : { ...hero.get(m.id), ...m });
  // Use the atlas convention for temples with the same name in two districts.
  const seen = new Set(), repeated = new Set();
  for (const {name} of south) {
    if (seen.has(name)) repeated.add(name);
    seen.add(name);
  }
  const placed = south.map(({id,name,gu,lat,lon,h}) => {
    const repeat = repeated.has(name);
    if (repeat) assert(gu && label[gu],id);
    const ko = repeat ? name+' ('+gu+')' : name;
    const en = repeat ? label[name]+' ('+label[gu]+')' : label[name];
    return {id,ko,en,lat,lon,h,side:0};
  });
  const atlas = JSON.parse(north('atlas'));
  // Fictional guard posts are excluded from both the map and the distance statistics.
  const kp = atlas.sites.filter(s => !s.name.includes('(가상)'))
    .map(s => ({ id: s.key, ko: s.name, en: s.en, lat: s.lat, lon: s.lon, h: s.h, side: 1 }));
  return [...placed, ...kp].map(s => ({ ...s, type: typeOf(s.side ? 'kp' : s.id, s.ko) }));
}

const X0 = -260000, Z0 = -626000, STEP = 2000, NX = 351, NZ = 566;
const REACH = [.25, .5, .75, 1, 1.5, 2, 3, 4, 5, 7, 10, 15, 20, 30, 50];
const japan = (lat, lon) => (lon > 128 && lat < 34) || (lon > 129.1 && lat < 34.8) || (lon > 130.5 && lat < 36);

export function build(probe) {
  const points = sites();
  const mask = north('surface');
  const mx = mask.readInt32LE(4), mz = mask.readInt32LE(8), mw = mask.readUInt16LE(12) * 8, mh = mask.readUInt16LE(14) * 8;
  const codes = mask.subarray(16 + 7 * mw * mh / 64);
  const inNorth = (x, z) => {
    const i = Math.floor((x - mx) / 250), j = Math.floor((z - mz) / 250);
    return i >= 0 && j >= 0 && i < mw && j < mh && codes[j * mw + i] > 0;
  };
  // The 250 m northern mask decides the side. The coarse line in korea-cells.mjs would
  // drop Baengnyeongdo and its neighbours.
  const land = new Uint8Array(NX * NZ); // 0 sea, 1 South, 2 North
  const count = [new Uint32Array(NX * NZ), new Uint32Array(NX * NZ)];
  const at = (x, z) => Math.floor((z - Z0) / STEP) * NX + Math.floor((x - X0) / STEP);
  const overview = decodeTerrainOverview(buffer(readFileSync(url('public/data/korea-overview.bin'))));
  for (let j = 0; j < overview.nz; j++) for (let i = 0; i < overview.nx; i++) {
    const x = overview.x0 + i * overview.cell, z = overview.z0 + j * overview.cell;
    if (overview.cover[j * overview.nx + i] === 3 || inNorth(x, z)) continue;
    const lat = O.lat - z / O.kz, lon = O.lon + x / O.kx;
    if (!japan(lat, lon)) land[at(x, z)] = 1;
  }
  const kp = new Uint8Array(NX * NZ);
  for (let j = 0; j < mh; j++) for (let i = 0; i < mw; i++) if (codes[j * mw + i]) kp[at(mx + i * 250 + 125, mz + j * 250 + 125)]++;
  kp.forEach((n, k) => { if (n >= 32) land[k] = 2; });

  // Distance from each building to the nearest landmark on the same side of the border.
  // Footprints can reach past their 500 m square, so keep every landmark that could win there.
  const marks = [0, 1].map(side => points.filter(p => p.side === side).map(p => xy(p.lat, p.lon)));
  const reach = [new Float64Array(REACH.length), new Float64Array(REACH.length)], total = [0, 0];
  const bins = [new Uint32Array(6000), new Uint32Array(6000)]; // 50 m steps
  function add(side, tx, tz, centres) {
    if (!centres.length) return;
    const cx = tx * 500 + 250, cz = tz * 500 + 250;
    const far = marks[side].map(([x, z]) => Math.hypot(x - cx, z - cz));
    const best = Math.min(...far), near = marks[side].filter((_, i) => far[i] <= best + 2300);
    for (const [x, z] of centres) {
      let d = Infinity;
      for (const [a, b] of near) d = Math.min(d, Math.hypot(a - x, b - z));
      total[side]++;
      probe?.(side, x, z, d);
      bins[side][Math.min(5999, Math.floor(d / 50))]++;
      REACH.forEach((km, i) => { if (d <= km * 1000) reach[side][i]++; });
    }
    count[side][at(cx, cz)] += centres.length;
  }
  const centre = P => {
    let x = 0, z = 0;
    for (let i = 0; i < P.length; i += 2) { x += P[i]; z += P[i + 1]; }
    return [2 * x / P.length, 2 * z / P.length];
  };
  const cells = new Set();
  for (const f of readdirSync(url('public/korea'))) {
    const m = f.match(/^m_(-?\d+)_(-?\d+)\.bin$/);
    if (m) for (let i = 0; i < 1024; i++) cells.add((m[1] * 32 + (i & 31)) + ',' + (m[2] * 32 + (i >> 5)));
  }
  for (const f of readdirSync(url('public/chunks'))) {
    const m = f.match(/^c_(-?\d+)_(-?\d+)\.bin$/);
    if (m) cells.add(m[1] + ',' + m[2]);
  }
  for (const key of cells) {
    const [tx, tz] = key.split(',').map(Number), x = tx * 500 + 250, z = tz * 500 + 250;
    const lat = O.lat - z / O.kz, lon = O.lon + x / O.kx;
    if (inNorth(x, z) || japan(lat, lon)) continue;
    add(0, tx, tz, cellOf(tx, tz).b.map(centre));
  }
  // The northern pages keep the same record layout once the byte planes are joined.
  for (const [hash, ...row] of JSON.parse(north('atlas')).pages) {
    const page = readFileSync(url('public/north/p_' + hash + '.bin'));
    let start = 0;
    for (let i = 0; i < row.length; i += 4) {
      const [layer, gx, gz, end] = row.slice(i, i + 4);
      if (layer === 3) {
        const slot = vectorSlots(buffer(inflateRawSync(page.subarray(start, end))), true);
        for (let s = 0; s < 1024; s++) {
          const { u8 } = slot(s), b = Buffer.from(u8.buffer, u8.byteOffset, u8.byteLength);
          let o = b.readUInt32LE(4 + s * 4);
          if (b.readUInt32LE(8 + s * 4) <= o + 2) continue;
          const tx = gx * 32 + (s & 31), tz = gz * 32 + (s >> 5), out = [];
          const n = b.readUInt16LE(o); o += 2;
          for (let k = 0; k < n; k++) {
            const nv = b.readUInt16LE(o) & 15, guess = nv && b[o + 3]; o += 4; // estimated houses (scripts/north/infill.py) are not counted
            const P = [];
            for (let v = 0; v < (nv || 1); v++) P.push(tx * 500 - 250 + b.readUInt16LE(o + v * 4) / 64, tz * 500 - 250 + b.readUInt16LE(o + v * 4 + 2) / 64);
            o += nv ? nv * 4 : 6;
            if (!guess) out.push(centre(P));
          }
          add(1, tx, tz, out);
        }
      }
      start = end;
    }
  }
  const rows = [];
  for (let j = 0; j < NZ; j++) {
    let row = '';
    for (let i = 0; i < NX; i++) {
      const k = j * NX + i, side = count[1][k] > count[0][k] || (!count[0][k] && land[k] === 2) ? 1 : 0, n = count[side][k];
      const level = n ? Math.min(8, Math.ceil(Math.log2(n + 1) / 1.75)) : 0;
      row += !n && !land[k] ? '.' : side ? 'abcdefghi'[level] : '012345678'[level];
    }
    rows.push(row);
  }
  const median = side => {
    let sum = 0;
    for (let i = 0; i < 6000; i++) if ((sum += bins[side][i]) >= total[side] / 2) return (i + 1) * .05;
  };
  return {
    schema: 'koop.project-peninsula.v1',
    origin: [O.lat, O.lon, O.kx, O.kz],
    grid: { x0: X0, z0: Z0, step: STEP, rows },
    buildings: total,
    reach: { km: REACH, share: reach.map((r, s) => Array.from(r, n => +(n / total[s]).toFixed(4))), median: [0, 1].map(s => +median(s).toFixed(2)) },
    types: TYPES,
    // [Korean, English, latitude, longitude, height in m, type, side]
    sites: points.map(p => [p.ko, p.en, +p.lat.toFixed(5), +p.lon.toFixed(5), +p.h.toFixed(1), TYPES.indexOf(p.type), p.side]),
  };
}

// Every number quoted on the page, keyed by its data-p attribute.
export function figures(d) {
  const of = side => d.sites.filter(s => s[6] === side), n = v => v.toLocaleString('en-US');
  // Slopes and falls count towards some heritage and nature heights, so the skyline leaves those out.
  const tall = side => of(side).filter(s => !['heritage', 'leisure'].includes(d.types[s[5]]) && s[4] >= 100).length;
  const within = side => Math.round(d.reach.share[side][d.reach.km.indexOf(5)] * 100) + '%';
  return {
    all: n(d.sites.length), south: n(of(0).length), north: n(of(1).length),
    tallsouth: n(tall(0)), tallnorth: n(tall(1)),
    halfsouth: d.reach.median[0].toFixed(2), halfnorth: d.reach.median[1].toFixed(2),
    nearsouth: within(0), nearnorth: within(1), date: d.asOf,
  };
}

// Count the same building centres used in the distance figure. Tiles line up
// with the project projection. A 100 m cell describes density, not a footprint.
function detailGrid() {
  const x0 = -75000, z0 = -62000, cell = 100, pixels = 1200, span = cell*pixels;
  const tiles = new Map();
  function add(_side, x, z) {
    const tx = Math.floor((x-x0)/span), tz = Math.floor((z-z0)/span);
    const key = tx+'_'+tz;
    if (!tiles.has(key)) tiles.set(key, new Uint16Array(pixels*pixels));
    const col = Math.floor((x-x0-tx*span)/cell), row = Math.floor((z-z0-tz*span)/cell);
    tiles.get(key)[row*pixels+col]++;
  }
  async function write(total) {
    const { default: sharp } = await import('sharp');
    const dest = url('public/project/img/density/');
    mkdirSync(dest, {recursive:true});
    const index = { x0, z0, cell, pixels, tiles:[] };
    let counted = 0;
    for (const key of [...tiles.keys()].sort()) {
      const counts = tiles.get(key), raw = Buffer.alloc(3*counts.length);
      const [tx,tz] = key.split('_').map(Number);
      let sum = 0;
      for (let i = 0; i < counts.length; i++) {
        const n = counts[i];
        sum += n;
        // One scale on both sides of the border, with a logarithmic response.
        const ink = Math.min(.95, Math.sqrt(Math.log2(1+n))*.38);
        raw[3*i] = Math.round(244-161*ink);
        raw[3*i+1] = Math.round(247-128*ink);
        raw[3*i+2] = Math.round(252-88*ink);
      }
      const image = await sharp(raw, {raw:{width:pixels,height:pixels,channels:3}})
        .webp({lossless:true,effort:5}).toBuffer();
      const version = createHash('sha256').update(image).digest('hex').slice(0,12);
      writeFileSync(new URL(key+'.webp',dest), image);
      counted += sum;
      index.tiles.push([tx, tz, sum, version]);
    }
    assert.equal(counted, total);
    return index;
  }
  return {add,write};
}

if (process.argv[1]?.endsWith('project-peninsula.mjs')) {
  const detail = process.argv.includes('--write') ? detailGrid() : null;
  const data = build(detail?.add);
  if (detail) data.detail = await detail.write(data.buildings[0]+data.buildings[1]);
  assert.ok(data.sites.every(s => s[0] && s[1] && s.slice(2, 5).every(Number.isFinite)));
  const asOf = execFileSync('git', ['log', '-1', '--format=%cs'], { encoding: 'utf8' }).trim();
  const text = JSON.stringify({ asOf, ...data }) + '\n';
  if (detail) {
    writeFileSync(url('public/project/peninsula.json'), text);
    const page = url('public/project/index.html'), values = figures({ asOf, ...data });
    writeFileSync(page, readFileSync(page, 'utf8').replace(/(data-p="(\w+)">)[^<]*/g, (_, tag, key) => tag + values[key]));
  }
  console.log(asOf, data.sites.length, 'landmarks', data.buildings, 'buildings', data.reach.median, 'km median');
}
