// Shop fronts of the streets round Seoul Nat'l Univ. station, of Hongdae, Jongno, Gangnam, Myeongdong, Sinchon, Konkuk Univ., Seongsu and Itaewon: data/<place>/fronts/<area>.json -> public/data/storefronts/<area>.json
//   node scripts/snu-station/fronts.mjs                         checks every area and writes the small files the game reads
//   node scripts/snu-station/fronts.mjs --draft AREA WALLS.json  first draft of an area from the names of its shops (WALLS.json: walls.mjs).
//                                                                Walls that are in the file already are kept.
//   node scripts/snu-station/fronts.mjs --list AREA WALLS.json   walls of an area with their shops, and what stands there now
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';
import { FITTINGS, HOODS, KINDS, LAMPS, OUT, S, WINDOWS, rnd } from '../../public/props-ext/storefront-kit.js';
import { AREAS, DISTRICTS, FILES, WALL_REACH } from '../../public/props-ext/storefronts.js';
import { WORK } from '../../public/markets/merchants.js';
import { LINE } from '../../public/props-ext/sharosu-gil.js';
import { areaOf as jongnoArea } from '../jongno/areas.mjs';
import { areaOf as gangnamArea } from '../gangnam/areas.mjs';
import { areaOf as itaewonArea } from '../itaewon/areas.mjs';
import { areaOf as seongsuArea } from '../seongsu/areas.mjs';
import { areaOf as konkukArea } from '../konkuk/areas.mjs';
import { PLACES as REGIONS, placeOf as regionOf } from '../regional-streets/places.mjs';
import { AREAS as STREET, streetAt } from '../streets/areas.mjs';
import { LINE as RED_ROAD } from '../../public/props-ext/red-road.js';
const regional = a => Object.keys(REGIONS).find(p => a.startsWith(p + '-')); // outside Seoul: scripts/regional-streets/README.md
const root = new URL('../../', import.meta.url), PLACES = ['hongdae', 'jongno', 'gangnam', 'myeongdong', 'sinchon', 'konkuk', 'seongsu', 'itaewon'], placeOf = a => PLACES.find(p => a.startsWith(p)) || regional(a) || 'snu-station';
export const src = a => new URL(STREET[a] ? `data/streets/${a}/fronts.json` : `data/${placeOf(a)}/fronts/${a}.json`, root); // the other streets: scripts/streets/README.md
const load = a => STREET[a] && !fs.existsSync(src(a)) ? { walls: [] } : JSON.parse(fs.readFileSync(src(a), 'utf8'));
const dst = a => new URL(`public/data/storefronts/${a}.json`, root);

const toLine = (L, x, z) => { let b = 1e9; for (let i = 1; i < L.length; i++) { const [ax, az] = L[i - 1], dx = L[i][0] - ax, dz = L[i][1] - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz))); b = Math.min(b, Math.hypot(ax + dx * t - x, az + dz * t - z)); } return b; };
/** Which area a wall belongs to. Every wall has exactly one, so two areas never touch the same shop. */
export const areaOf = (x, z) => first(x, z) || streetAt(x, z);
function first(x, z) {
  const far = regionOf(x, z); if (far) return far.name + '-' + far.area;
  const d = DISTRICTS.findLastIndex(({ box: b }) => x >= b[0] && x <= b[1] && z >= b[2] && z <= b[3]);
  if (d < 0) return null;
  if (placeOf(DISTRICTS[d].files[0]) === 'konkuk') return 'konkuk-' + konkukArea(x, z); // round Konkuk Univ. Station: scripts/konkuk/README.md
  if (DISTRICTS[d].files[0] === 'seongsu-station') return 'seongsu-' + seongsuArea(x, z); // round Seongsu Station: scripts/seongsu/README.md
  if (placeOf(DISTRICTS[d].files[0]) === 'itaewon') return 'itaewon-' + itaewonArea(x, z); // round Itaewon Station: scripts/itaewon/README.md
  if (placeOf(DISTRICTS[d].files[0]) === 'gangnam') return 'gangnam-' + gangnamArea(x, z); // round Gangnam Station: scripts/gangnam/README.md
  if (DISTRICTS[d].files[0] === 'myeongdong') return 'myeongdong'; // one area, inside the corner of the Jongno box that has no fronts
  if (placeOf(DISTRICTS[d].files[0]) === 'sinchon') return z > 1240 + (x < -3625 ? .42 : -.3) * (x + 3625) ? 'sinchon-south' : Math.abs(x + 3627) < 40 ? 'sinchon-yonsei' : 'sinchon-myeongmul'; // Sinchon: south of Sinchon-ro, both sides of Yonsei-ro, the alleys
  if (d === 2) { const a = jongnoArea(x, z); return a ? 'jongno-' + a : x >= 930 && z >= -300 ? 'jongno-euljiro' : null; } // round Nakwon Arcade: scripts/jongno/README.md. Euljiro 3-ga to 5-ga lies south of it
  if (d === 1) { // Hongdae: the Red Road with its plaza, then all other streets of the box, north and south of the middle of the street
    const r = toLine(RED_ROAD, x, z);
    return r < 27 ? 'hongdae-red-road' : z < 1400 ? 'hongdae-station' : 'hongdae-club';
  }
  if (x > -2246 && toLine(LINE, x, z) < 15) return 'sharosu';
  const nambu = x < -2255 ? 9440 + (x + 2300) * .11 : 9490 + (x + 2150) * .49; // the middle of Nambusunhwan-ro
  if (x >= -1990) return 'nakseongdae';
  if (z < nambu) return 'north';
  return x < -2255 ? 'gwanak-west' : 'station-back';
}

// What the name of a shop says about its front. First match counts. The choice is an estimate.
const RULES = [
  [/주점|포차|호프|맥주|비어|펍|pub|beer|술집|와인|칵테일|바$|bar/i, ['pub', 'dark', 'izakaya']], [/이자카야|사케|오뎅|꼬치|야키|스시|초밥|라멘|돈카츠|돈까스|우동|소바|텐동|규동|일식|참치/, ['izakaya', 'noodle']],
  [/카페|커피|coffee|cafe|디저트|베이커리|제과|빵|케이크|와플|로스터|찻집|티/i, ['cafe', 'painted', 'brick', 'bistro']], [/파스타|스테이크|비스트로|키친|다이닝|피자|버거|타코|쿠바|멕시|브런치|레스토랑|pasta|kitchen/i, ['bistro', 'painted', 'brick']],
  [/고기|갈비|삼겹|곱창|막창|구이|숯불|정육|한우|족발|보쌈|닭|치킨|오리|돼지|양꼬치|회|수산|횟집|낙지|조개|쭈꾸미/, ['grill', 'grill', 'pub', 'noodle']], [/분식|떡볶이|김밥|순대|튀김|만두|토스트|도시락|핫도그/, ['snack']],
  [/국수|냉면|칼국수|쌀국수|면|국밥|찌개|해장국|설렁탕|백반|식당|밥|찜|탕|집$|옥$|가$/, ['noodle', 'old', 'grill']], [/편의점|GS25|CU|세븐|이마트|미니스톱|은행|부동산|공인중개|사무|병원|의원|치과|한의원|약국|학원|교회|법무|세무|통신|텔레콤|휴대폰|PC|피씨/i, ['clean', 'none', 'none']],
  [/옷|패션|의류|빈티지|소품|문구|꽃|플라워|안경|가방|신발|액세/, ['shop', 'painted', 'cafe']], [/미용|헤어|네일|hair|nail|바버|이용|피부|뷰티/i, ['shop', 'dark', 'clean']], [/세탁|수선|철물|열쇠|마트|슈퍼|상회|청과|방앗간|떡/, ['old', 'shop']],
];
const TINT = {
  izakaya: ['#3d2517', '#4a2d1b', '#2a1c14', '#5a2f1c'], pub: ['#1d1d1f', '#23262b', '#2d1f1c'], cafe: ['#e8e2d5', '#d9cdb8', '#f0ede6', '#c9b9a3'], painted: ['#58b7b2', '#d9a13b', '#3f6fa3', '#c2543f', '#7f9f7a', '#e0b7b0', '#5b4a86'],
  bistro: ['#24443a', '#2b3a4f', '#5a2430', '#3a3a36'], brick: ['#8a4530', '#9c5a40', '#6e3b2e'], grill: ['#8b8d8c', '#6b6e6f', '#a19a8d'], snack: ['#e9e6dc', '#f2dfae'], noodle: ['#b98a52', '#9a6e3e', '#7d5531'],
  shop: ['#f0eee8', '#dcdad2', '#cfd8d6', '#e7ddd0'], old: ['#b9b3a4', '#a8aca4', '#c9c0ae'], clean: ['#b7b2a8', '#c6c4be', '#8f9293'], dark: ['#2a2c2f', '#3a3532', '#23292c'],
};
const HC = { cloth: ['#d8cfbd', '#24443a', '#7a2c2c', '#33506b', '#c89b3c', '#4a4a48'], stripes: ['#c4352b', '#2f6f4f', '#2f5f9a'], metal: ['#262729', '#7d8a92', '#5f87a0', '#7a4a34', '#3f6b5a'], shingle: ['#3a3a3c', '#5a4a3f', '#4c5258'], flat: ['#1b1c1e', '#2b2420', '#8a8c8c'] };
// Hongdae, and the shop streets behind Gangnam-daero with the same chains and trades: clothes, photo booths and trinkets in white, black and light colours, clubs and bars in the dark. Estimates.
const HONGDAE = {
  // asked before RULES: names of the game's signs that say more here than elsewhere
  rules: [
    [/약국|부동산|공인중개|의원|치과|^CU$|GS25|세븐|이마트24/, ['clean', 'none', 'none']], [/뷰티|팩토리|헤어|네일|미용|바버|파티|추얼리|세컨드/, ['shop', 'painted', 'dark', 'clean']],
    [/은행골|토리|오사카|노미|나베|도쿄|카츠|규카|벤토|벤또|멘야|이치|이찌|아비꼬|돈부리|료코|오비야|히메시야|쿠텐|산쪼메|시부야|히노|도리무|요루|토메루|잇쇼|사무람|오카에리|반라이|부엉/, ['izakaya', 'izakaya', 'noodle', 'dark']],
    [/노래|오락|게임|아케이드|펌프|다트|이스케이프|미스터리|제로월드|챔버|보물찾기|사격|비밀기지|점핑/, ['dark', 'painted', 'shop']],
    [/사진관|포토|스튜디오|이즘|다크룸|셀프/, ['shop', 'painted', 'clean']], [/클럽|라운지|LP|엘피|하이파이|로파이|혼술|낭만|술|주신|주막|도깨비|별밤|농담|막걸리|역전|포장마차|대포|목로|생마차|환승역|수작|여우골|소굴|타운$|클로버|에일|맥/i, ['pub', 'dark', 'izakaya', 'pub']],
    [/간장게장|바다나라|바다$|해물|수제비|산오징어|미끼|칼족|암소|육몽|육통령|육값|산장|껍데기|뒷고기|갈매기|대패|칼집|화로|우월|이차돌|숙성|고기|값하네|곱$|은하BBQ/, ['grill', 'grill', 'noodle', 'brick']],
    [/마라|훠궈|훠꿔|중식|반점|짬뽕|슈츄안|칭따오|따롱이|완완|차이나|향미|심양|춘타운/, ['dark', 'noodle', 'painted']], [/인디아|타이|카오산|할랄|누산타라|인도네시아|경양식|식탁|그릴|브라더스|포킹|샐러디|샤브|맨하탄|뉴욕/, ['bistro', 'painted', 'brick']],
    [/츄러스|옥수수|꽈배기|크레페|쿠키|에그드랍|호떡|분식|알촌|요미|핑거|야시장/, ['snack', 'snack', 'painted']],
    [/이디야|스타벅스|투썸|할리스|탐앤탐스|드롭탑|빽다방|공차|설빙|흑화당|차백도|망고|로스|베이글|크레마|다방|초코|쇼콜라|케잌|케이키|파르페|디저브|빙츄르|배스킨|도토리|소과당|달콤|달다/, ['cafe', 'painted', 'shop', 'bistro']],
    [/올리브영|이니스프리|토니모리|홀리카|네이처|스킨|메이크업|뷰러|렌즈|렌즈미|오렌즈|투쿨포|러쉬|로미스토리|퍼퓸|왁싱|스파|피어싱|타투|반지|쥬얼|추얼리|붙임머리|살롱|미니골드|눈썹|브로우/, ['shop', 'clean', 'painted', 'shop']],
    [/무신사|아디다스|TOPTEN|스니커|뉴에라|에어웨어|에이랜드|플레이그라운드|스탠|스탠다드|팔라스|네버댓|마리떼|아트박스|피규어|토이|가챠|소품|진스|빽바지|클로딩|드레스|컷앤컷|플래그|쇼룸|스토어|레코드|기타|드럼|악기|음반|폰케이스|레드로드/, ['shop', 'shop', 'painted', 'dark']],
    [/주$|주식|컴퍼니|커뮤니|인터내셔널|홀딩스|매니지|컨설팅|씨앤엘|에프앤|엘앤엘|코퍼|디벨롭|테크|협동조합|디자인|연구소|메디칼|외과|에듀|교육|빌딩|고시텔|원룸|스테이|게스트하우스|호스텔|랩$|웍스|글로벌|경영|상사|여행사|스터디/, ['clean', 'none', 'none']],
  ],
  any: ['shop', 'shop', 'painted', 'dark', 'cafe', 'clean', 'none'], blank: ['shop', 'dark', 'clean', 'brick', 'painted', 'clean'],
  tint: { shop: ['#f3f2ee', '#e6e4df', '#1f2022', '#f0dfe0', '#d8e2e6', '#efe6cf'], painted: ['#e7a6b4', '#4f9fb5', '#d9b765', '#8f84b0', '#c9826f', '#6fa58a', '#f0ede6'], dark: ['#1c1d20', '#2a2c2f', '#33262a', '#20292e'], clean: ['#c9c7c1', '#e2e0da', '#8f9293'] },
};
export function draft(w) {
  const area = areaOf(...w.at) || '', young = ['hongdae', 'gangnam', 'myeongdong', 'sinchon', 'konkuk', 'seongsu', 'itaewon'].includes(placeOf(area)) || !!regional(area) || !!STREET[area] && !STREET[area].old, // the same clothes and cosmetics shops
    tint = k => young && HONGDAE.tint[k] || TINT[k];
  const base = Math.abs(Math.round(w.at[0] * 7 + w.at[1] * 13)) % 9973, h = (i, k) => rnd(base * .37 + i * 5.1, k), pick = (l, v) => l[Math.floor(v * l.length)], tall = w.top > 32;
  let last = null;
  return w.shops.map((names, i) => {
    let kind = null;
    for (const n of names) for (const [re, kinds] of young ? [...HONGDAE.rules, ...RULES] : RULES) if (!kind && re.test(n)) kind = pick(kinds, h(i, 1));
    if (!kind && names.length) kind = pick(young ? HONGDAE.any : ['shop', 'painted', 'old', 'dark', 'clean', 'none'], h(i, 1));
    // a wide shop runs over the next bay too; other bays without a name keep the game's front or get a plain old one
    if (!kind) { if (last && h(i, 2) < .45) return { ...last, out: [] }; kind = tall || h(i, 3) < .5 ? 'none' : pick(young ? HONGDAE.blank : ['old', 'grill', 'shop', 'noodle', 'brick', 'dark'], h(i, 4)); }
    if (kind === 'none') { last = null; return null; }
    const o = { k: kind, c: pick(tint(kind), h(i, 5)) }, d = KINDS[kind];
    let hood = d.hood; if (h(i, 6) < .25) hood = hood ? 'none' : pick(['cloth', 'metal', 'flat'], h(i, 7)); if (hood !== d.hood) o.hood = hood; if (hood && hood !== 'none') o.hc = pick(HC[hood], h(i, 8));
    const out = d.out.filter((_, j) => h(i, 10 + j) < .7); if (h(i, 14) < .25) out.push(pick(['banner', 'tub', 'menu', 'crates', 'deck'], h(i, 15))); o.out = out;
    last = o; return o;
  });
}

const HEX = /^#[0-9a-f]{6}$/i, FIELD = { fit: v => FITTINGS.includes(v), k: v => v in KINDS, wall: v => v in S, top: v => v === null || v in S, win: v => WINDOWS.includes(v), hood: v => v === null || v === 'none' || HOODS.includes(v), lamp: v => v === null || LAMPS.includes(v), out: v => Array.isArray(v) && v.every(t => OUT.includes(t)), sill: v => v >= 0 && v <= 1.3, deep: v => v >= .4 && v <= 1.5 };
export function check(area, j) {
  const seen = [], bad = [];
  for (const w of j.walls) {
    const at = `${area} ${w.at}`;
    if (areaOf(...w.at) !== area) bad.push(`${at}: belongs to ${areaOf(...w.at)}`);
    if (!(w.face >= 0 && w.face <= 360) || !w.bays?.length) bad.push(`${at}: face or bays missing`);
    if (!w.note) bad.push(`${at}: note missing (what was looked at, or "estimate")`);
    if (seen.some(q => Math.hypot(q.at[0] - w.at[0], q.at[1] - w.at[1]) < .6 && Math.abs(q.face - w.face) < 20)) bad.push(`${at}: twice`);
    seen.push(w);
    for (const o of w.bays || []) if (o) { if (!o.k) bad.push(`${at}: a bay without k`); for (const [k, v] of Object.entries(o)) if (!(FIELD[k] ? FIELD[k](v) : ['c', 'c2', 'hc', 'tc', 'trim', 'pc', 'bc', 'lc'].includes(k) && HEX.test(v))) bad.push(`${at}: ${k} = ${JSON.stringify(v)}`); }
  }
  // shopkeepers seen beside goods outside (public/props-ext/street-keepers.js)
  for (const [i, q] of (j.keepers || []).entries()) {
    const at = `${area} keeper ${q.at}`, off = w => { const f = w.face * Math.PI / 180, dx = q.at[0] - w.at[0], dz = q.at[1] - w.at[1]; return [dx * Math.sin(f) - dz * Math.cos(f), Math.abs(dx * Math.cos(f) + dz * Math.sin(f))]; };
    if (!(q.trade in WORK)) bad.push(`${at}: trade ${q.trade}`);
    if (!j.walls.some(w => Math.abs(w.face - q.face) < 1 && off(w)[0] > .7 && off(w)[0] < 1.4 && off(w)[1] < w.bays.length * 3)) bad.push(`${at}: not in front of a shop`);
    if (j.keepers.some((p, k) => k < i && Math.hypot(p.at[0] - q.at[0], p.at[1] - q.at[1]) < 3)) bad.push(`${at}: twice`);
  }
  return bad;
}
// one line a wall, so that two people's changes show as single lines
export const print = j => '{\n' + Object.entries(j).filter(([k]) => k !== 'walls').map(([k, v]) => JSON.stringify(k) + ': ' + JSON.stringify(v) + ',\n').join('') + '"walls": [\n' + j.walls.map(w => JSON.stringify(w)).join(',\n') + '\n]\n}\n';
// Keep the survey marker only where a fitted lane could cover a recorded front.
const lanes = AREAS.filter(a => a.estimated);
export const small = j => JSON.stringify({ ...j.keepers?.length && { keepers: j.keepers }, walls: j.walls.filter(w => w.bays.some(Boolean)).map(({ at, face, bays, note }) => {
  const wall = { at, face, bays }, [x, z] = at;
  if (/^road view of Kakao Map,/i.test(note) && lanes.some(({ box: b }) =>
    x >= b[0] - WALL_REACH && x <= b[1] + WALL_REACH && z >= b[2] - WALL_REACH && z <= b[3] + WALL_REACH)) wall.surveyed = true;
  return wall;
}) }) + '\n';

if (import.meta.url === pathToFileURL(process.argv[1] || '').href) {
  const [mode, area, file] = process.argv.slice(2);
  if (mode === '--draft' || mode === '--list') {
    const walls = JSON.parse(fs.readFileSync(file)).filter(w => areaOf(...w.at) === area), j = load(area);
    const has = w => j.walls.find(q => Math.hypot(q.at[0] - w.at[0], q.at[1] - w.at[1]) < .6 && Math.abs(q.face - w.face) < 20);
    if (mode === '--list') for (const w of walls) console.log(JSON.stringify(w.at), 'face', w.face, 'top', w.top, 'bay', w.w, w.shops.map((s, i) => `[${s.join(', ')}: ${has(w)?.bays[i]?.k || '-'}]`).join(' '));
    else {
      let added = 0; for (const w of walls) if (!has(w)) { const bays = draft(w); if (bays.some(Boolean)) { j.walls.push({ at: w.at, face: w.face, bays, note: 'estimate' }); added++; } }
      fs.mkdirSync(new URL('./', src(area)), { recursive: true }); fs.writeFileSync(src(area), print(j)); console.log(area, added, 'walls added,', j.walls.length, 'in all');
    }
  }
  if (mode !== '--list') for (const a of FILES) {
    const j = load(a), bad = check(a, j); if (bad.length) { console.error(bad.slice(0, 20).join('\n')); process.exitCode = 1; continue; }
    fs.writeFileSync(dst(a), small(j)); console.log(a, j.walls.length, 'walls', j.walls.flatMap(w => w.bays).filter(Boolean).length, 'fronts', (fs.statSync(dst(a)).size / 1024).toFixed(0) + ' KB');
  }
}
