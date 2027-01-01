// Traders and customers are guests of the street crowd, with the same cap as
// the other local visits. Times and customer demographics are game estimates.
import { hash } from '../nature/kit.js';
import { BEHIND, KINDS } from './kinds.js';

const SEEN2 = 45 ** 2;
const MOST = 14;
const COLOURS = [0x6b2f45, 0x30476b, 0x4d5b3a, 0x7a3a2a, 0x3d3d46, 0x8a5a5a, 0x594a6e, 0x2f5a5a];
const FOOD = new Set(['soup', 'sweets', 'cakes', 'popper']);
const WORKING_COUNTER = new Set(['soup', 'sweets', 'cakes', 'popper', 'fish', 'tofu', 'dried']);

const place = ({ x, z, yaw }, a, b) => ({ x: x + Math.cos(yaw) * a + Math.sin(yaw) * b, z: z - Math.sin(yaw) * a + Math.cos(yaw) * b });

/** Customer volume changes over the market day. The model is an estimate,
 * not a measured footfall or a resident's real shopping history. */
export function customerShare(kind, hour, great) {
  const morning = hour < 9 ? .48 : hour < 12 ? .73 : hour < 14 ? .55 : .31;
  const lunch = FOOD.has(kind) && hour >= 11 && hour < 14 ? 1.45 : 1;
  return Math.min(.95, morning * lunch * (great ? 1.3 : 1));
}

function shopperOf(market, trader, pitch, id) {
  const { kind, seed } = trader;
  const hour = market.now?.hour ?? 11;
  const day = market.now?.number ?? 0;
  // Each seller has a different turnover boundary, so a quarter-hour tick
  // does not replace the whole crowd at once.
  const offset = Math.floor(hash(seed, 8, 91) * 45);
  const minutes = Math.floor(hour * 60) + offset;
  const turn = Math.floor(minutes / 45);
  const draw = k => hash(seed ^ day, turn, k);
  if (draw(3) >= customerShare(kind, hour, market.great)) return null;
  const a = (draw(4) - .5) * 1.1;
  return {
    id: id + 'a-' + day + '-' + turn,
    seller: id,
    pitchNo: trader.no,
    ...place(pitch, a, 1.15),
    entry: place(pitch, a, 1.65),
    yaw: pitch.yaw + Math.PI,
    age: Math.round(24 + 56 * draw(5)),
    sex: draw(6) < .6 ? '여자' : '남자',
    col: COLOURS[Math.floor(draw(7) * COLOURS.length)],
    stage: minutes % 45 < 30 ? 'browse' : 'choose',
  };
}

/** The owner is first. Customers can appear only while the counter is open. */
export function folkOf(market, trader, state) {
  const { kind, seed, no } = trader;
  const pitch = market.pitches[no];
  const { age: [young, old], sex, seat, stand = BEHIND } = KINDS[kind];
  const draw = k => hash(seed, k, 91);
  const id = `fd-${market.no}-${no}`;
  const busy = state.phase !== 'open';
  const own = {
    id, kind, ...place(pitch, ...stand), yaw: pitch.yaw,
    age: Math.round(young + (old - young) * draw(2)), sex, col: COLOURS[seed % COLOURS.length],
    ...(seat && !busy ? { seat } : busy || WORKING_COUNTER.has(kind) ? { task: 'prep', taskY: .75 } : {}),
  };
  if (busy) return [own];
  const shopper = shopperOf(market, trader, pitch, id);
  return shopper ? [own, shopper] : [own];
}

// The aisle between two rows may be narrow. The short approach is only
// used when it cannot pass through an adjacent occupied pitch or lorry.
// These are conservative footprint estimates; browsing in place is safe
// when the layout has insufficient room for a walking animation.
export function canApproach(market, w) {
  if (!w.entry) return false;
  const dx = w.x - w.entry.x, dz = w.z - w.entry.z;
  const length2 = dx * dx + dz * dz;
  const near = (p, radius) => {
    const t = length2 ? Math.max(0, Math.min(1, ((p.x - w.entry.x) * dx + (p.z - w.entry.z) * dz) / length2)) : 0;
    return (p.x - w.entry.x - t * dx) ** 2 + (p.z - w.entry.z - t * dz) ** 2 < radius ** 2;
  };
  for (let i = 0; i < market.traders.length; i++) {
    const no = market.traders[i].no;
    if (no !== w.pitchNo && market.states[i] && near(market.pitches[no], 1.8)) return false;
  }
  for (const lorry of market.lorries || []) if (near(lorry, 2.7)) return false;
  return true;
}

/** The nearby 14 people use existing guest models and the existing slow
 * clock. No new animation loop, network request or NPC mesh is required. */
export function createFolk(people) {
  const on = new Map();
  let lastMarket = null, lastVersion, lastX, lastZ;

  function add(market, w, x, z) {
    // Only customers arriving at a counter where the player has already
    // seen the seller make the small approach. A newly loaded crowd can
    // already be shopping. Both endpoints stay on the customers' side.
    const { entry, arriving, pitchNo, ...person } = w;
    const approach = entry && arriving && (w.x - x) ** 2 + (w.z - z) ** 2 > 2.4 ** 2 && canApproach(market, w);
    const q = people.add(approach ? { ...person, x: entry.x, z: entry.z } : person);
    if (approach) people.walk(q, [[w.x, w.z]], person => {
      person.yaw = w.yaw;
      people.act(person, person.stage === 'choose' ? 'nod' : 'look', 1.2);
    });
    else if (w.seller) people.act(q, w.stage === 'choose' ? 'nod' : 'look', 1.2);
    on.set(w.id, q);
  }

  return {
    trader: (market, no) => on.get(`fd-${market.no}-${no}`) || null,
    gather(market, x, z) {
      if (market && market.version != null && lastMarket === market &&
          lastVersion === market.version && lastX === x && lastZ === z) return;
      lastMarket = market;
      lastVersion = market?.version;
      lastX = x;
      lastZ = z;
      const near = [];
      market?.traders.forEach((t, i) => {
        const state = market.states[i];
        if (!state) return;
        const p = market.pitches[t.no];
        const d = (p.x - x) ** 2 + (p.z - z) ** 2;
        if (d < SEEN2) near.push({ t, state, d });
      });
      near.sort((a, b) => a.d - b.d);
      const wanted = new Map();
      for (const { t, state } of near) {
        for (const w of folkOf(market, t, state)) {
          if (w.seller) w.arriving = on.has(w.seller);
          wanted.set(w.id, w);
          if (wanted.size === MOST) break;
        }
        if (wanted.size === MOST) break;
      }
      // Retire unwanted guests before adding others so even momentary
      // replacement never exceeds the rendering budget.
      for (const [id, q] of on) {
        const w = wanted.get(id);
        if (!w || w.seat !== q.seat || w.task !== q.task || w.kind !== q.kind) {
          people.remove(q);
          on.delete(id);
        }
      }
      for (const w of wanted.values()) {
        const old = on.get(w.id);
        if (!old) {
          add(market, w, x, z);
        } else if (w.seller && w.stage !== old.stage) {
          old.stage = w.stage;
          if (!old.way) people.act(old, w.stage === 'choose' ? 'nod' : 'look', 1.2);
        }
      }
    },
  };
}

