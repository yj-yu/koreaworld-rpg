#!/usr/bin/env node
// 7개 광역시,특별자치시(부산, 대구, 인천, 광주, 대전, 울산, 세종) 시청,구청,군청,도청(amenity=townhall 또는 office=government, 이름 끝이 시청|구청|군청|도청)과
//   큰 병원(amenity=hospital: 윤곽 넓이 4000㎡ 이상 또는 beds 150 이상 또는 이름에 대학교,대학병원,의료원,종합병원; 요양,한방,치과,동물,정신,재활 뺌)을
//   Overpass(OSM, ODbL)에서 받아 raw/osm/civic-fronts-korea.json 에 적음(gitignore). 다음 단계: node scripts/bake-civic-fronts.mjs
//   이름 글은 저장하지 않음: 이름은 고르기와 일반 낱말(시청,군청,구청,도청 / 병원,의료원) 번호를 정할 때만 쓰고, 종류(o 관공서, h 병원), 낱말 번호, 위치,윤곽만 남김
import fs from 'node:fs';
const CITY = '^(부산광역시|대구광역시|인천광역시|광주광역시|대전광역시|울산광역시|세종특별자치시)$';
// 광주광역시 경계 관계(2399220)는 boundary=historic으로 적혀 있어 행정 경계 이름 고르기에 안 걸림: 광주는 상자(GJ)로 받고, 상자 안 군청(광주엔 군이 없음, 화순군청)은 뺌
const GJ = '35.05,126.64,35.26,127.02', inGJ = ([lo, la]) => la > 35.05 && la < 35.26 && lo > 126.64 && lo < 127.02;
// 받은 답 검사용 대략 상자(남, 서, 북, 동)
const BOX = { busan: [35.0, 128.75, 35.4, 129.32], daegu: [35.6, 128.35, 36.3, 128.8], incheon: [37.2, 126.3, 37.8, 126.8], gwangju: [35.05, 126.64, 35.26, 127.02], daejeon: [36.18, 127.24, 36.5, 127.56], ulsan: [35.3, 129.0, 35.75, 129.48], sejong: [36.4, 127.1, 36.75, 127.4] };
const q = `[out:json][timeout:300];
area["boundary"="administrative"]["name"~"${CITY}"]->.a;
(nw["amenity"="townhall"](area.a);nw["office"="government"](area.a);nw["amenity"="hospital"](area.a);nw["amenity"="townhall"](${GJ});nw["office"="government"](${GJ});nw["amenity"="hospital"](${GJ}););
out geom tags;
(rel["amenity"="townhall"](area.a);rel["office"="government"](area.a);rel["amenity"="hospital"](area.a););
out center tags;`;
// 서버가 200으로 XML 오류문을 줄 때가 있어 JSON으로 풀리는 답만 받음
// 서버 셋을 돌아가며 최대 5바퀴(바퀴 사이 60초)
let j = null;
for (let round = 0; round < 5 && !j; round++) {
  if (round) await new Promise(r => setTimeout(r, 60000));
  for (const u of ['https://overpass-api.de/api/interpreter', 'https://overpass.private.coffee/api/interpreter', 'https://overpass.kumi.systems/api/interpreter']) {
  const r = await fetch(u, { method: 'POST', body: 'data=' + encodeURIComponent(q), headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'osm-civic-fetch' } }).catch(e => ({ ok: false, status: String(e) }));
  if (r.ok) {
    const t = await r.text(); let v = null;
    try { v = JSON.parse(t); } catch { console.log(u, 'not JSON:', t.slice(0, 200).replace(/\s+/g, ' ')); continue; }
    // 영역(area) 자료가 없는 서버는 광주 상자만 답함: 7개 시 대략 상자마다 시청,구청,군청 이름 요소가 하나 이상일 때만 받음
    const miss = Object.entries(BOX).filter(([, [s0, w0, n0, e0]]) => !v.elements.some(e => { const p = e.center || e.geometry?.[0] || e; return /(시청|구청|군청)$/.test(e.tags?.name || '') && p.lat > s0 && p.lat < n0 && p.lon > w0 && p.lon < e0; })).map(([k]) => k);
    if (!miss.length) { j = v; break; }
    console.log(u, 'incomplete (no area data?), missing', miss.join(','));
    continue;
  }
  console.log(u, r.status);
  }
}
if (!j) process.exit(1);
// 낱말 번호 = public/props/civic-sites.js WORDS 순서(0 시청, 1 군청, 2 구청, 3 도청, 11 병원, 12 의료원)
const OW = { 시청: 0, 군청: 1, 구청: 2, 도청: 3 };
const area = g => { if (!g || g.length < 4) return 0; const la0 = g[0][1], kx = 88237.38 * Math.cos(la0 * Math.PI / 180) / Math.cos(37.5665 * Math.PI / 180), kz = 110950; let s = 0; for (let i = 0, n = g.length; i < n; i++) { const a = g[i], b = g[(i + 1) % n]; s += a[0] * kx * b[1] * kz - b[0] * kx * a[1] * kz; } return Math.abs(s / 2); };
const out = [], st = { office: 0, hospital: 0, smallHospital: 0, skipHospital: 0, otherGov: 0 };
for (const e of j.elements) {
  const t = e.tags || {}, nm = String(t.name || t['name:ko'] || '').replace(/\s*\([^)]*\)\s*$/, '').trim();
  const g = e.geometry ? e.geometry.map(p => [+p.lon.toFixed(6), +p.lat.toFixed(6)]) : null;
  const pt = e.type === 'node' ? [+e.lon.toFixed(6), +e.lat.toFixed(6)] : e.center ? [+e.center.lon.toFixed(6), +e.center.lat.toFixed(6)] : null;
  if (t.amenity === 'hospital') {
    if (/요양|한방|한의|치과|동물|정신|재활|가축|애견/.test(nm)) { st.skipHospital++; continue; }
    const A = e.type === 'way' ? area(g) : 0, beds = parseInt(t.beds, 10);
    if (!(A >= 4000 || beds >= 150 || /대학교|대학병원|의료원|종합병원/.test(nm))) { st.smallHospital++; continue; }
    out.push({ k: 'h', w: /의료원$/.test(nm) ? 12 : 11, ...(e.type === 'way' ? { g } : { p: pt || g?.[0] }) });
    st.hospital++;
  } else {
    const m = nm.match(/(시청|군청|구청|도청)$/);
    if (!m || /의회|출장소|별관|민원/.test(nm)) { st.otherGov++; continue; }
    if (m[1] === '군청' && inGJ(pt || g?.[0] || [0, 0])) { st.otherGov++; continue; }
    out.push({ k: 'o', w: OW[m[1]], ...(e.type === 'way' ? { g } : { p: pt || g?.[0] }) });
    st.office++;
  }
}
fs.mkdirSync('raw/osm', { recursive: true });
fs.writeFileSync('raw/osm/civic-fronts-korea.json', JSON.stringify({ copyright: j.osm3s?.copyright, timestamp: j.osm3s?.timestamp_osm_base, elements: out }));
console.log(`[fetch-osm-civic-fronts] ${JSON.stringify(st)} -> raw/osm/civic-fronts-korea.json`);
