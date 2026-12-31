import { SEAT } from './cloth/loom.js';
import { WHEEL } from './fire/pots.js';

// The phone and the interaction key share a standing point in front of
// the model, clear of the wheel and roof posts.
export const BENCHES = new Map([
  ['wheel', [{ u: WHEEL.u, v: WHEEL.v + 1.05 }, '🏺', '도자기 공방']],
  ['loom', [{ u: SEAT.u, v: SEAT.v + .4 }, '🧵', '베틀 체험']],
  ['sheets', [{ u: 0, v: 1.05 }, '✂️', '한지 오리기']],
  ['culms', [{ u: 0, v: 1.4 }, '🎋', '채상 무늬 맞추기']],
  ['meju', [{ u: 0, v: 1.1 }, '🏺', '장독길 한붓그리기']],
  ['forge', [{ u: 1.9, v: 2.45 }, '🔆', '방짜 징 빛맞추기']],
  ['still', [{ u: 0, v: 1.35 }, '🏺', '그릇 카드 섞기']],
  ['lines', [{ u: 0, v: 2 }, '🟦', '쪽빛 무늬 염색']],
]);
