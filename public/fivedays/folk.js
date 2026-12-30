// The people of a market: the trader at every open stall near the player, some who stand before it and look, those who unload in the morning.
//   They are guests of the street crowd (public/visit/west/kit/people.js) and cost no draw call. Passers-by come from public/npc/regional-crowd.js.
// ESTIMATED: ages, how many stop at which stall.
import { hash } from '../nature/kit.js';
import { BEHIND, KINDS } from './kinds.js';

const SEEN = 45;
const MOST = 14;
const COLOURS = [0x6b2f45, 0x30476b, 0x4d5b3a, 0x7a3a2a, 0x3d3d46, 0x8a5a3a, 0x594a6e, 0x2f5a5a];

const place = ({ x, z, yaw }, a, b) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b });

/** Who belongs to a stall in its state: the trader first. Each is what people.add() takes */
export function folkOf(market, trader, state) {
  const { kind, seed, no } = trader;
  const pitch = market.pitches[no];
  const { age: [young, old], sex, seat, stand = BEHIND } = KINDS[kind];
  const draw = k => hash(seed, k, 91);
  const id = `fd-${market.no}-${no}`;
  const busy = state.phase !== 'open';
  const own = {
    id, ...place(pitch, ...stand), yaw: pitch.yaw,
    age: Math.round(young + (old - young) * draw(2)), sex, col: COLOURS[seed % COLOURS.length],
    ...(seat && !busy ? { seat } : { task: 'prep', taskY: .75 }),
  };
  const out = [own];
  const eager = (market.great ? 1.6 : 1) * (kind === 'soup' || kind === 'sweets' || kind === 'popper' ? 1.4 : 1);
  if (!busy && draw(3) < .42 * eager) {
    out.push({ id: id + 'a', ...place(pitch, (draw(4) - .5) * 1.2, 1.15), yaw: pitch.yaw + Math.PI, age: Math.round(35 + 45 * draw(5)), sex: draw(6) < .68 ? '여자' : '남자', col: COLOURS[(seed >> 3) % COLOURS.length] });
  }
  return out;
}

/** Keeps people round the player: places the nearest and takes the others away. Answers a function (market, x, z) for the slow clock */
export function createFolk(people) {
  const on = new Map(); // id -> person
  let shown = '';
  return {
    /** The person who sells at a pitch, or null */
    trader: (market, no) => on.get(`fd-${market.no}-${no}`) || null,
    gather(market, x, z) {
      const near = [];
      market?.traders.forEach((t, i) => {
        const state = market.states[i];
        if (!state) return;
        const p = market.pitches[t.no];
        const d = Math.hypot(p.x - x, p.z - z);
        if (d < SEEN) near.push({ t, state, d });
      });
      near.sort((a, b) => a.d - b.d);
      const wanted = near.flatMap(({ t, state }) => folkOf(market, t, state)).slice(0, MOST);
      const key = wanted.map(w => w.id + (w.seat ? 's' : '')).sort().join();
      if (key === shown) return;
      shown = key;
      const ids = new Set(wanted.map(w => w.id));
      for (const [id, q] of on) if (!ids.has(id)) { people.remove(q); on.delete(id); }
      for (const w of wanted) {
        const old = on.get(w.id);
        if (old && !!old.seat === !!w.seat) continue;
        if (old) people.remove(old);
        on.set(w.id, people.add(w));
      }
    },
  };
}
