// The public opening register lists rooms and pitches separately. Its
// venue column is a better destination than the room or managing body.
import { readFile } from 'node:fs/promises';
import { groundAt } from '../lib/korea-landcover.mjs';
import { pointGrid } from '../heritage-kr/ground.mjs';
import { portalPlaces } from './portal.mjs';

const snapshot = new URL('../../data/places/portal-venues.json', import.meta.url);
const sport = /체육|스포츠|레포츠|운동장|게이트볼|테니스|배드[민맨]턴|파크골프|축구장|풋살|농구장|야구장|수영장|국궁장|궁도장|족구장|빙상장|탁구장|사격장|배구장|씨름장|인라인장|롤러스케이트/;
const civic = /주민|행정복지|생활문화|읍사무소|면사무소|동사무소|마을회관|자치센터|복지관|문화원|복지회관|복지센터|예술|문예|문화센터|문화회관|문화의집|청소년|평생학습|평생교육|학습관|시민회관|구민회관|군민회관|이음터|국악당|공연장|극장|문화관|문화재단|과학관/;
const exclude = /폐쇄|사용중지|운영중단|공사중|임시|예정|미정|주차장|관리사무소|도시공사|관리공단|재단$|회의실|강의실|체력단련실|연습실|동아리실|지하[0-9]|[0-9]층|초등학교|중학교|고등학교|도서관/;
const vague = /^(?:실내|실외|전천후|공공|국민|다목적|종합|생활|공설|문화|주민|군민|시민|구민|청소년|평생|행정|사회|복지|장애인|노인|파크|지역|어린이|체육|스포츠|예술|자치|대|소)*(?:체육시설|체육센터|체육관|운동장|운동시설|회관|강당|극장|복지관|센터|수련관|학습관|테니스장|게이트볼장|골프장|궁도장|축구장|야구장|족구장|수영장|농구장|풋살장|배드민턴장|스포츠파크|스포츠타운|예술의전당|학습원|문화의집)$/;
const key = name => name.normalize('NFC').toLowerCase().replace(/\([^)]*\)|[^가-힣a-z0-9]/g, '');

// Named pitches, arenas and community halls often omit both 체육 and 문화.
// Match a complete suffix so that bare facility types are not destinations.
const grounds = /(?:다목적구장|잔디구장|전용구장|복합구장|그라운드골프장|양궁장|인라인스케이트장|경기장)$/;
const halls = /(?:행복누림터|커뮤니티센터|문학관|미술관|야외무대|아트홀)$/;
const generic = /^(?:종합|실내|실외|전천후|공설|다목적|하키|인라인|국제|아시아드주|월드컵|산악자전거|인조|천연|복합|마을|지역|주민|시민)$/;

function named(label, suffix) {
  const match = suffix.exec(label);
  if (!match || match.index < 2) return false;
  return !generic.test(label.slice(0, match.index));
}

export function venueType(name) {
  const label = name.replace(/\s+/g, '');
  if (exclude.test(label) || vague.test(label) || key(name).length < 4) return;
  if (sport.test(label)) return 'sport';
  if (civic.test(label)) return 'civic';
  if (named(label, grounds)) return 'sport';
  if (named(label, halls)) return 'civic';
}

// Do not add a second pin on an already discoverable venue. An uncovered
// bus stop opposite the building is a distinct destination.
export function* publicVenues(points, groups, areas, terrain = groundAt) {
  const grid = pointGrid(200);
  for (const kind of ['park', 'museum', 'library', 'attraction', 'board', 'school', 'village', 'hamlet', 'heritage']) {
    for (const [name, x, z] of groups.get(kind) ?? []) grid.add(x, z, key(name));
  }
  const candidates = [], extra = [], names = new Map();
  for (const point of points) {
    const kind = venueType(point.name);
    if (!kind) continue;
    const x = Math.round(point.x), z = Math.round(point.z), area = areas.at(x, z);
    if (!area || terrain(x, z).some(c => c === 13 || c === 255)) continue;
    const label = key(point.name), id = area + ':' + label;
    const first = names.get(id);
    if (first) {
      // Reject labels reused for unrelated sites instead of picking one.
      if (Math.hypot(first.x - x, first.z - z) > 400) first.ambiguous = true;
      continue;
    }
    const entry = { point, kind, label, x, z };
    names.set(id, entry);
    // A new alias must not displace an established map pin.
    const compact = point.name.replace(/\s+/g, '');
    if (sport.test(compact) || civic.test(compact)) candidates.push(entry);
    else extra.push(entry);
  }
  for (const { point, kind, label, x, z, ambiguous } of candidates.concat(extra)) {
    if (ambiguous || grid.near(x, z, 400).some(([d, other]) => d < 15 || label === other ||
        (d <= 120 && other.length >= 4 && (label.includes(other) || other.includes(label))))) continue;
    grid.add(x, z, label);
    yield { ...point, kind };
  }
}

export async function* venues(groups, areas) {
  const data = JSON.parse(await readFile(snapshot, 'utf8'));
  yield* publicVenues(portalPlaces(data, { venue: 15013117 }), groups, areas);
}
