// Which bus stops are named after a hot spring or a public cemetery, and what the place itself is called.
// A name is cut into its parts: at full stops and commas, and what stands in brackets is a part of its own ("금암4리(대구시립묘지)"). A part counts when it
// ends with the word for the place, after words that only say where the stop lies ("입구", "건너") have been taken off.
//
// Hot springs. The part has to end with 온천, or with 온천 and a word for a house or quarter of baths. Whatever goes on in another way is something else that is
//   only called after a spring: 온천동, 온천리, 온천교, 온천역, 온천초교, 온천시장, 온천지점. A bare 온천 says nothing about which of these it is and counts only with
//   another spring close by (clusters.mjs).
// Cemeteries. The part has to end with one of the words for a burial ground that is open to the public. Left out:
//   memorials of the state and of war (국립, 민주묘지, 충혼묘지, 현충), which have another form and in part a model of their own;
//   clan vaults (납골터); names that also belong to homes for the old, churches or parks (영락원, 영락동산, 하늘공원);
//   villages, whose names happen to have the same syllables (묘원1리, 봉안리, 영락리).

const ASIDE = /(?:\s|입구|앞|건너편|건너|아래|하단|정문|종점|회차|방면|방향)+$/;

const SPRING = /^(.*?)온천(장|탕|단지|(?:관광)?호텔|랜드|타운|스파|리조트)?$/;
const BURIAL = /^(.*?)(공원묘지|공원묘원|공원묘역|공설묘지|시립묘지|공동묘지|교회묘지|천주교묘지|추모공원|납골공원|메모리얼파크|영락공원|묘원|제\d묘지|묘지)$/;
const STATE = /국립|민주묘지|충혼|현충|호국|순국/;

const TAIL = /(?:관리사무소|관리소|하늘문|광장|\d단지)+$/; // parts of the grounds, which are not in the name on the gate

/** The parts of a stop name, brackets last */
export function partsOf(name) {
  const inside = [];
  const outside = name.replace(/[([]([^)\]]*)[)\]]/g, (_, s) => {
    inside.push(s);
    return '';
  });
  return [...outside.split(/[.,/]/), ...inside].map(s => s.trim()).filter(Boolean);
}

/** Takes off what only says where the stop lies */
export function bare(part) {
  let s = part;
  for (let was = ''; was !== s;) {
    was = s;
    s = s.replace(ASIDE, '').trim();
  }
  return s;
}

/** The spring a stop is named after: { name, said } with said false for the bare word, or null */
export function springOf(stop) {
  for (const part of partsOf(stop)) {
    // "온천방면" is a direction, not a place
    if (/(방면|방향)$/.test(part)) continue;
    const core = bare(part);
    const m = SPRING.exec(core);
    if (!m) continue;
    // "온천앞" stands before a thing, the word alone may be a village
    return { name: core, said: !!(m[1] || m[2] || core !== part) };
  }
  return null;
}

/** The public cemetery a stop is named after: { name, memorial } with memorial true for a park with walls of urns, or null */
export function cemeteryOf(stop) {
  if (STATE.test(stop)) return null;
  for (const part of partsOf(stop)) {
    const core = bare(part);
    const m = BURIAL.exec(core.replace(TAIL, ''));
    if (!m) continue;
    return { name: core.replace(TAIL, ''), memorial: /추모|납골|메모리얼|영락/.test(m[2]) };
  }
  return null;
}

export const WORDS = { spring: /온천/, cemetery: /묘지|묘원|묘역|추모|납골|봉안|메모리얼파크|영락|하늘공원/ };
