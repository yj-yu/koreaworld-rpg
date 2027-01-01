// Which bus stops are named after a place where goods are stored, moved, auctioned or taken apart, what kind of place it is, and what its sign may say.
// Nearly all of these names begin with a firm. A firm is only used to find the place: a sign gets the plain word for the kind of place, and the name of the
// village only where the stop says that the store belongs to the village.
import { linked } from '../lib/country-stops/clusters.mjs';

const KINDS = [
  { kind: 'meat', word: /축산물\s?(?:공판장|도매시장|유통센터)|축산물시장/, link: 350 },
  { kind: 'cold', word: /(?:저온|냉동|냉장)\s?(?:창고|저장고?)/, link: 250 },
  { kind: 'cattle', word: /우시장|가축시장/, link: 300 },
  { kind: 'auction', word: /공판장|(?:농산물|농수산물|수산물|농협|감귤|마늘|참외|산림조합)\s?(?:종합|산지)?유통센터/, link: 350 },
  { kind: 'scrap', word: /폐차장/, link: 300 },
  { kind: 'lorries', word: /화물(?:자동)?차?\s?공영차고지|화물터미널/, link: 350 },
  { kind: 'store', word: /창고/, link: 250 },
  { kind: 'logistics', word: /물류|유통단지|화물/, link: 350 },
];
/**
 * Former places, 화물 as a part of a firm that makes something else, schools, institutes, offices and shopping centres; 창고 and 우시장 inside other words
 * (서창고등학교, 원창고개, 말바우시장); cargo desks of stations and airports, which are parts of larger buildings
 */
const FORMER = /^구[.)목]/;
const NOT = /창고(?:등|개|인돌)|(?:바|선|토|송)우시장|고등학교|초등학교|연구소|환경|협회|공제|청사|취급소|성화물|동화물산|마트$|경매장|교차로$|공판장방면|맞은편|기계유통|국제유통|생활용품/;
const PLAIN = { logistics: '물류센터', store: '창고', cold: '저온창고', meat: '축산물공판장', cattle: '우시장', auction: '공판장', scrap: '폐차장', lorries: '화물차공영차고지' };

export function kindOf(name) {
  if (FORMER.test(name)) return null;
  // a stop may name two places: 법원구터미널.우시장
  for (const part of name.split(/[.,]/)) {
    if (NOT.test(part.trim())) continue;
    const found = KINDS.find(k => k.word.test(part));
    if (found) return found.kind;
  }
  return null;
}

/** What is sold in an auction hall, as far as the name says it */
export function goodsOf(name) {
  const said = [[/수협|수산물유통/, 'fish'], [/감귤/, 'citrus'], [/마늘/, 'garlic'], [/참외/, 'melon']].find(([word]) => word.test(name));
  return said && !/농수산물/.test(name) ? said[1] : 'mixed';
}

export function signOf(kind, name) {
  if (kind === 'store') return name.match(/([가-힣]+(?:\d*리|마을))창고/)?.[0].replace(/^.*(?:농협)/, '') || PLAIN.store;
  if (kind === 'cold') return /냉동/.test(name) ? '냉동창고' : PLAIN.cold;
  if (kind === 'lorries') return /터미널/.test(name) ? '화물터미널' : PLAIN.lorries;
  if (kind === 'logistics') return name.match(/물류단지|유통단지/)?.[0] || PLAIN.logistics;
  if (kind !== 'auction') return PLAIN[kind];
  const what = name.match(/농수산물|농산물|수산물|감귤|마늘|참외/)?.[0] || (/수협/.test(name) ? '수산물' : /농협/.test(name) ? '농산물' : '');
  return what + (/공판장/.test(name) ? '공판장' : '유통센터');
}

/** [{ kind, name, stops }]: stops of one kind in a chain are one place, whatever their order */
export function placesOf(stops) {
  const known = stops.map(s => ({ ...s, kind: kindOf(s.name) })).filter(s => s.kind).sort((a, b) => a.x - b.x || a.z - b.z || (a.name < b.name ? -1 : 1));
  return KINDS.flatMap(({ kind, link }) => linked(known.filter(s => s.kind === kind), link).map(group => ({ kind, name: group[0].name, stops: group })));
}
