// Which bus stops lie at the end of a village line or at a depot, which of them are one place, and what a stone or a gate there may say.
import { linked } from '../lib/country-stops/clusters.mjs';

/** "종점방향" and the like stand somewhere along the line and only name its end */
const TOWARDS = /종점\s*(?:방향|방면|행)|방면\)|종점,/;
/** Ends of lines at a station, a school, flats, a factory estate or a coach terminal use the streets and forecourts that are there */
const TOWN = /역(?:\(|종점|환승|\s|$)|터미널|학교|대종점|대학|초교|고등|아파트|빌라|타운|그린빌|병원|산업단지|공단|시설집단|홈플러스|마트|정류장|시장|구치소|주차장|\d번|코스|호텔|모텔|리조트|안전테마|로터리|지구|차후문|출발지|우방/;
const FREIGHT = /화물|트럭|택시|물류|건설|편한세상|BRT/;

export function kindOf(name) {
  if (/차고지/.test(name)) return FREIGHT.test(name) ? null : 'depot';
  if (/종점|회차/.test(name)) return TOWARDS.test(name) || TOWN.test(name) ? null : 'terminus';
  return null;
}

const LINK = { terminus: 150, depot: 200 }; // metres between two stops of one place
const APART = 250;                          // a terminus this near to a depot is its gate

/** [{ kind, stops }] in the order of the list */
export function places(stops) {
  const of = kind => linked(stops.filter(s => kindOf(s.name) === kind), LINK[kind]).map(own => ({ kind, stops: own }));
  const depots = of('depot');
  const near = s => depots.some(p => p.stops.some(q => Math.hypot(q.x - s.x, q.z - s.z) < APART));
  return [...depots, ...of('terminus').filter(p => !p.stops.some(near))];
}

/** What is left of the name of a terminus without the words for the end of a line */
export function placeName(name) {
  const part = name.split(/[./]/).find(p => /종점|회차/.test(p)) || '';
  return part.replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/(?:시내|순환)?(?:버스)?\s*(?:종점|회차)(?:지점|지|장|점)?.*$/, '').replace(/마을회관|회관|입구|건너|앞/g, '').replace(/\s+/g, '');
}

/** The village on the stone, only where the word is surely one: a 리, a 마을, or the stem of a 리 or 마을 that another stop near it has. Else '' */
export function villageOf(own, others) {
  for (const { name } of own) {
    const said = placeName(name);
    if (/^[가-힣]{1,5}\d*리$|^[가-힣]{2,6}마을$/.test(said)) return said;
    if (/^[가-힣]{2,4}$/.test(said) && others.some(o => kindOf(o) === null && !/종점|회차/.test(o) && new RegExp(`^${said}(?:마을|\\d*리)`).test(o))) return said;
  }
  return '';
}

/** The words at the gate of a depot: a public one has its name, any other is a company's and gets the plain word */
export function depotSign(own) {
  const part = own.map(s => s.name.replace(/\([^)]*\)|\[[^\]]*\]/g, '').replace(/\s+/g, '').split(/[./]/).find(p => /공영(?:버스)?차고지/.test(p))).find(Boolean);
  return part ? part.replace(/(차고지).*$/, '$1') : '버스차고지';
}
