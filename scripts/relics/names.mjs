// Which bus stops are named after a small monument or old house, and which kind it is.
// The rule: a name is cut into its parts (scripts/lib/country-stops/names.mjs), what only says where the stop lies is taken off, and then the part has to END
//   with the word for the thing itself. So 효자비, 회인서당 and 추곡약수터 count, and 효자동, 비석마을, 고인돌체육관, 봉수초등학교, 약수터가든 and 서당골 do not: those are
//   villages, schools, shops and roads that only carry the word.
//   비석거리 counts although it is a street: it is the word for a place where stones of honour stand in a row by the road. 비석골, 비석마을, 비석삼거리 do not.
//   Words that are the names of many villages by themselves (효자, 서당, 사당, 봉수, 약수) count only with something before or behind that makes them a thing:
//   사당앞, 화현1리.사당앞, 북산서당, 약수터.
//   A former site (서당터) and a direction (서당방면) do not count. The home of a head of state is left out: the game shows no politicians.
// Left out as whole kinds: 서낭당, 성황당 and 당산. The cairns, sacred trees and guardian posts of the villages are drawn by public/countryside/village and the
//   cairns of the passes by public/countryside/hill, and nearly all stops with 당산 or 성황 are the names of villages, schools and mountains.
import { bare, partsOf } from '../lib/country-stops/names.mjs';

const KINDS = [
  { kind: 'honour', end: /(효자|열녀|효부|정려)(비|각|문)$/, link: 300 },
  { kind: 'steles', end: /비석(거리)?$/, link: 300 },
  { kind: 'dolmen', end: /(고인돌|지석묘군?)$/, link: 450 },
  { kind: 'beacon', end: /봉수대$/, link: 450 },
  { kind: 'tower', end: /(충혼탑|현충탑)$/, link: 450 },
  { kind: 'shrine', end: /사당$/, link: 300 },
  { kind: 'school', end: /.서당\d?$/, link: 300 },
  { kind: 'home', end: /(생가|고택)지?$/, link: 450 },
  { kind: 'spring', end: /(약수터|약수탕|[가-힣]{2,}\s?약수)$/, link: 300 },
];
export const LINK = Object.fromEntries(KINDS.map(k => [k.kind, k.link]));
/** Every stop that holds one of these words is looked at, so that what is dropped can be told */
export const ABOUT = /효자|열녀|효부|비각|정려|비석|고인돌|지석묘|봉수|충혼탑|현충탑|사당|서당|생가|고택|약수|서낭|성황|당산/;
const TAIL = /(?:주차장|공원|관광단지|관광지|기점|북단|진입|맞은편|-)+$/;
const WAY = /(?:방면|방향)$/;
const LONE = /^사당$/;

/** { kind, word }: word is the plain word for the sign, without the name of a person or village. null: the stop means something else */
export function relicOf(stop) {
  if (/대통령/.test(stop)) return null;
  for (const part of partsOf(stop)) {
    if (WAY.test(part)) continue;
    const core = bare(bare(part).replace(TAIL, ''));
    if (LONE.test(core) && core === part) continue;
    for (const { kind, end } of KINDS) {
      const m = end.exec(core);
      if (m) return { kind, word: signOf(kind, m) };
    }
  }
  return null;
}

function signOf(kind, m) {
  if (kind === 'honour') return m[1] + m[2];
  if (kind === 'home') return m[1];
  if (kind === 'school') return '서당';
  if (kind === 'spring') return '약수터';
  if (kind === 'steles') return '비석거리';
  return m[0];
}
