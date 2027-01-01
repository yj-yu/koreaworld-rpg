// What the player can do in the yard with the E key: read the board, drink from the spring, stand with folded hands before the burner. The great bell has its own
// rule for visitors at the hours of the services (public/journey/bell-core.js).
import { pause } from '../../visit/pause.js';
import { SPOUT } from '../pieces/yard.js';
import { boardLines } from '../words.js';

const READ = 2600; // ms for a line
const REACH = { board: 2.2, spring: 2, burner: 2 };

export function createActs(K, hands, place, moment) {
  let reading = null;
  const [board, spring, burner] = ['board', 'spring', 'burner'].map(role => place.pieces.find(q => q.role === role));
  const by = (p, x, z, r) => !!p?.spot && (p.x - x) ** 2 + (p.z - z) ** 2 < (r + p.r) ** 2;
  let drink = null;

  async function read() {
    const mine = reading = {};
    for (const [text, slots] of boardLines(place, moment(), K.L)) {
      if (K.signal.aborted || reading !== mine) return;
      K.say(text, slots);
      await pause(K.signal, READ);
    }
  }
  const drinkAt = spot => hands.only(async () => {
    const [x, z] = spot.point(SPOUT.u + .1, SPOUT.v);
    if (!await hands.touch({ x, y: spot.y + SPOUT.y - .25, z })) return;
    globalThis.__koopSfx?.cue?.('puddle', .3, x, z);
    K.say('바가지로 물을 떠 마셨습니다');
    if (!K.kept[place.id]) { K.kept[place.id] = 1; K.save(); K.reward(5); }
  });
  const stand = hands.only(async () => {
    const { hands: h } = K.G();
    h?.carry?.('palms');
    try { await pause(K.signal, 3000); } finally { h?.carry?.(null); }
    K.say('두 손을 모으고 잠시 섰습니다');
  });
  return {
    near(x, z, out) {
      if (!K.onFoot()) return;
      if (by(board, x, z, REACH.board)) hands.offer(out, x, z, 'board', board.spot, '📋', '안내판 읽기', read, { r: REACH.board });
      if (by(spring, x, z, REACH.spring) && spring.state !== 'frozen') hands.offer(out, x, z, 'spring', spring.spot, '💧', '물 마시기', drink ||= drinkAt(spring.spot), { r: REACH.spring });
      if (by(burner, x, z, REACH.burner)) hands.offer(out, x, z, 'burner', burner.spot, '🙏', '두 손 모으기', stand, { r: REACH.burner });
    },
  };
}
