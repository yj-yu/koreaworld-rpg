// What is known about the work done at a place: bus stops named after a plant or an industrial park, and towns that are known for a trade.
//   data/bus/official/stops.tsv.gz: Korea Transportation Safety Authority, data.go.kr, no restrictions on use. The plant lies beside the stop, not on it. Names of
//   firms are only used to find the place and never written down; the names of the public industrial parks are.
// Towns: Hwangdeung, Ungcheon and Geochang for stone, Oegosan for jars, Gwangcheon and Ganggyeong for salted seafood, Geumsan for ginseng: sources in the heads of
//   public/countryside/workshops/stone.js, pottery.js and cured.js. ESTIMATED (common knowledge): Gomso in Buan, the other towns for ginseng, apples and stone.
import { nationalStops } from '../../bus/lib.mjs';
import { xz } from '../korea-cells.mjs';

const HOME = 13000; // the area of Seoul, public/countryside/index.js
const PARK = /(?:산업|농공)단지/;
const NOT_A_PARK = /문화|유산|공단(?!지)|아파트|초등|병원|교차로|네거리|사거리|삼거리/;

const TRADES = [
  ['rice', /(미곡|양곡)(종합)?처리장|\bRPC/],
  ['mix', /레미콘/],
  ['saw', /제재소|목재(앞|$)/],
  ['stone', /석재(공장|단지|앞|$|\()|석재산업/],
  ['fruit', /선과장|(농산물|농협|과일|사과).*유통센터/],
  ['onggi', /옹기(마을|골|점|$)/],
  ['block', /(벽돌|블록|블럭)(공장|앞|$|\.)/],
  ['brine', /젓갈/],
  ['ginseng', /인삼(시장|유통|농협|판매장|공사)/],
  ['scrap', /고물상|고철|자원앞/],
  ['scale', /계량소|계근/],
];
const NOT_A_PLANT = /^.?(오|불|새|밀)목재|단독|아파트|블럭$|주유소|수자원/;

/** The name of an industrial park in the name of a stop, without 'entrance', direction or number of the stop; null if it is no park */
export function parkName(stop) {
  if (NOT_A_PARK.test(stop)) return null;
  const part = stop.split(/[.,()[\]/]/).map(s => s.trim()).find(s => PARK.test(s));
  const name = part?.match(/^([가-힣0-9 ]*?(?:산업|농공)단지)/)?.[1].replace(/\s+/g, '');
  return name && name.length <= 11 ? name : null;
}

/** What a stop says about the ground beside it: [{ kind, x, z, sign }], outside the area of Seoul */
export function stopsOfWorks() {
  const out = [];
  for (const { name, lat, lon } of nationalStops()) {
    const [x, z] = xz(lon, lat);
    if (Math.hypot(x, z) < HOME) continue;
    const sign = parkName(name);
    if (sign) out.push({ kind: 'gate', x, z, sign });
    const brick = /벽돌/.test(name);
    if (NOT_A_PLANT.test(name) && !brick) continue;
    for (const [kind, words] of TRADES) if (words.test(name)) out.push({ kind, x, z });
  }
  return out.sort((a, b) => a.x - b.x || a.z - b.z || (a.kind < b.kind ? -1 : 1));
}

/** Towns with a trade of their own: how many yards at most, and the smallest building beside which one is laid out, in square metres */
const KNOWN = [
  [/^전북\|익산시\|(황등면|함열읍|낭산면)$/, 'stone', 6, 300],
  [/^충남\|보령시\|웅천읍$/, 'stone', 6, 300],
  [/^경남\|거창군\|(위천면|거창읍)$/, 'stone', 3, 300],
  [/^경기\|포천시\|(영중면|신북면)$/, 'stone', 3, 400],
  [/^울산\|울주군\|온양읍$/, 'onggi', 2, 200],
  [/^충남\|논산시\|강경읍$/, 'brine', 6, 200],
  [/^충남\|홍성군\|광천읍$/, 'brine', 5, 200],
  [/^전북\|부안군\|진서면$/, 'brine', 4, 150],
  [/^충남\|금산군\|(금산읍|제원면|추부면)$/, 'ginseng', 4, 250],
  [/^경북\|영주시\|풍기읍$/, 'ginseng', 3, 250],
  [/^충북\|증평군\|증평읍$/, 'ginseng', 2, 300],
  [/^경북\|(청송군|영주시|안동시|문경시|봉화군)\|.*[읍면]$/, 'fruit', 2, 500],
  [/^경남\|(거창군|함양군)\|.*[읍면]$/, 'fruit', 1, 500],
  [/^전북\|(장수군|무주군)\|.*[읍면]$/, 'fruit', 1, 500],
  [/^충북\|(충주시|제천시|보은군)\|.*[읍면]$/, 'fruit', 1, 500],
  [/^충남\|예산군\|.*[읍면]$/, 'fruit', 1, 500],
];

/** [{ kind, most, least }] of a town 'sido|county|town' */
export const tradesOf = town => KNOWN.filter(([where]) => where.test(town)).map(([, kind, most, least]) => ({ kind, most, least }));
