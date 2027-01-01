// What a mapped building name says: the number of an apartment block, the name of a tower, or neither. No file access.
// The tower rules are the ones scripts/build-tower-names.mjs has always used for Seoul, which imports them from here.

// Residential outlines, or an outline whose use was never mapped. "3동" on a factory or a school is not an apartment number.
const HOMES = new Set(['apartments', 'residential', 'dormitory', null]);

/**
 * Block number of a named building, or 0.
 *   "101동", "한빛마을 101동" on a home or an outline of unknown use
 *   "쌍용아파트101동" (no space) only on class apartments: elsewhere it is mostly a neighbourhood ("효자5동")
 *   "101" alone only on class apartments and with three or four digits, the way Korean estates number their blocks. One or two bare
 *     digits can be a lot or a floor count, so they are left out.
 * Lettered blocks (가동, A동) have no number.
 */
export function blockNumber({ name, cls }) {
  if (!HOMES.has(cls ?? null)) return 0;
  const m = /(?:^|\s)([1-9]\d{0,3})\s?동$/.exec(name) || (cls === 'apartments' && (/[^\d\s-]([1-9]\d{0,3})동$/.exec(name) || /^([1-9]\d{2,3})$/.exec(name)));
  return m ? +m[1] : 0;
}

// Signs of these names already hang on the roof edge (src/signs.js), so the building gets no second name.
export const TOP_RE = /(병원|호텔|빌딩|타워|프라자|플라자|웨딩홀|백화점|증권|컨벤션|교회)$|^.{2,4}은행$/;
const GENERIC = /^(본관|별관|신관|구관|본동|별동|현대|주차장|기숙사|연구동|업무동|판매동)$/;
const clean = n => n.replace(/\s*\([^)]*\)/g, '').replace(/\s*[A-Z0-9]{1,2}\s?동$/, '').replace(/([가-힣])\s?[A-Z]$/, '$1').replace(/\s+/g, ' ').trim();

/** Name for the top of a tower, or null: apartment blocks, bare numbers, general words and names over 12 characters are left out. */
export function towerName({ name, ko, cls }) {
  if (cls === 'apartments' || /아파트/.test(name) || /^[0-9]+\s?동?$/.test(name)) return null;
  const s = clean(ko || name);
  return s.length < 2 || [...s].length > 12 || GENERIC.test(s) || /^[0-9A-Z\s-]+동?$/.test(s) ? null : s;
}
export const TALL = ({ h, fl }) => h >= 45 || fl >= 15;

// Outside Seoul nobody has gone over the names one by one, so what the Seoul list never met is left out by rule:
// a use instead of a name, two or three small letters, and car makers (the game shows no vehicle brand).
const USE = /^(?:제?\d*\s?(?:기숙사|생활관|학생생활관)|기숙사 신관|본관동|오피스동|상가|호텔|주상복합|테라스상가|지식산업센터|칠원|전상동|[a-z]{2,3})$/;
const CARS = /메르세데스|벤츠|BMW|아우디|폭스바겐|토요타|렉서스|르노|쌍용자동차|현대차|현대자동차|기아|쉐보레|테슬라|포르쉐|볼보/;
export function regionalTowerName(r) {
  const s = towerName(r)?.replace(/['"`]+$/, '');
  return !s || USE.test(s) || CARS.test(s) ? null : s;
}
