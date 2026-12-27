// The day at a reserve training centre: what is done, what is next, when one may go home. No drawing and no page here (tests/reserve-day.mjs).
// Reception comes first, the rest in any order (published reports: ID scan and smartwatch, then the subjects, then checking out early when all are passed).
// Kept per centre in K.kept: { day, best: { subject: score }, out, times }. A new game day starts a new record, `times` stays.
export const SUBJECTS = [
  { id: 'reception', icon: '🪪', name: '입소 접수' },
  { id: 'screen', icon: '🖥️', name: '영상모의사격' },
  { id: 'range', icon: '🎯', name: '실내사격' },
  { id: 'miles', icon: '🏘️', name: '시가지 전술훈련' },
  { id: 'drone', icon: '🛸', name: '드론 조종과 대공사격' },
  { id: 'cpr', icon: '🫀', name: '심폐소생술 실습' },
];
const known = id => SUBJECTS.some(s => s.id === id);
const score = n => Number.isFinite(+n) ? Math.max(0, Math.min(100, Math.round(+n))) : 0;

/** The record of today. Writes into `kept`, whatever an old or broken save holds */
export function today(kept, day) {
  if (kept.day !== day || !kept.best || typeof kept.best !== 'object') { kept.day = day; kept.best = {}; kept.out = false; }
  if (!(kept.times >= 0)) kept.times = 0;
  return kept;
}
export const passed = (kept, id) => kept.best?.[id] != null;
/** null: may start. Otherwise why not, as a sentence for the player */
export function blocked(kept, id) {
  if (kept.out) return '오늘 훈련은 마쳤어요. 내일 다시 올 수 있어요';
  if (id === 'reception') return passed(kept, id) ? '접수는 이미 마쳤어요' : null;
  return passed(kept, 'reception') ? null : '입소 접수를 먼저 해야 해요';
}
/** One result of a subject. A fail changes nothing, a repeat keeps the best score. Returns true when it was passed */
export function record(kept, { id, pass, score: s } = {}) {
  if (!known(id) || !pass || blocked(kept, id)) return false;
  kept.best[id] = Math.max(score(s), kept.best[id] ?? 0); return true;
}
/** The exercise ends for everybody who stayed to the end: a lost round is taken part in, not failed */
export const fromMiles = r => ({ id: 'miles', pass: true, score: r?.won ? 100 : 50, detail: r });
export const left = kept => SUBJECTS.filter(s => !passed(kept, s.id));
/** Checking out: null while something is missing, else { score, times } once a day */
export function checkOut(kept) {
  if (kept.out || left(kept).length) return null;
  kept.out = true; kept.times++;
  const all = SUBJECTS.filter(s => s.id !== 'reception');
  return { score: Math.round(all.reduce((n, s) => n + kept.best[s.id], 0) / all.length), times: kept.times };
}
