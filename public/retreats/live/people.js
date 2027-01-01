// Two people at most who sit at a retreat: at the foot bath, or in a folding chair before a tent. They are bodies of the game (visit/kit.js). They come and go while
// the player is far enough away not to see it. Nobody on low settings, where one body costs half a millisecond a frame.
// ESTIMATED: how many sit at a bath at which hour, ages, clothes.
import { hash } from '../../nature/kit.js';
import { seatsOf } from './seats.js';

const MOST = 2;
const SEEN = 75;
const UNSEEN = 24;
const { floor, hypot } = Math;

/** Folding chair of a pitch, as ../camp/pitch.js and gear.js draw it: the first of the row behind the table */
const chair = p => {
  const chairs = 2 + p.seed % 2;
  const [x, z] = p.spot.point(1.6 - (chairs - 1) / 2 * .75, 2.2 - .74);
  return { x, z, y: p.spot.y, yaw: p.spot.yaw, sit: .41 };
};

const sitting = p => p.spot && (p.role === 'bath' && p.state.startsWith('open') ||
  p.role === 'pitch' && /^(fire|morning|day)/.test(p.state));

/** Where somebody sits now, and which piece still supports the seat. */
export function sitters(pieces, hour, day) {
  const out = [];
  for (const p of pieces) {
    if (!sitting(p)) continue;
    const q = k => hash(p.seed % 9973, floor(hour) + k, day);
    if (p.role === 'bath') {
      const seats = seatsOf(p);
      const first = floor(q(1) * seats.length);
      for (const i of [first, (first + 3) % seats.length]) out.push({ piece: p, key: `${p.x},${p.z},${i},${floor(hour)}`, seat: seats[i], doing: q(i + 2) < .5 ? 'hands_lap' : 'phone', age: 52 + floor(q(i + 9) * 28), body: q(i + 20) < .55 ? 'f' : 'm' });
    }
    if (p.role === 'pitch') out.push({ piece: p, key: `${p.x},${p.z},${p.state}`, seat: chair(p), doing: p.state.startsWith('fire') ? 'warm' : 'cup', age: 28 + floor(q(3) * 22), body: q(4) < .5 ? 'f' : 'm' });
  }
  return out;
}

export function createPeople(K) {
  const here = new Map();
  let busy = false;
  let pending = null;
  let dead = false;
  let fresh = true;
  async function come(s) {
    busy = true;
    pending = s;
    const { seat, age, body, key } = s;
    const A = await K.person({ id: 'retreat-' + key, age, body, x: seat.x, z: seat.z, y: seat.y, yaw: seat.yaw }).catch(() => null);
    busy = false;
    const current = pending === s;
    pending = null;
    if (!A) return;
    if (dead || !current) { A.leave(); return; }
    Object.assign(A.pose, { sit: true, st: { seatHeight: seat.sit }, gesture: s.doing });
    here.set(key, Object.assign(A, { seat, piece: s.piece }));
  }
  return {
    here,
    get moving() { return here.size > 0; },
    taken(s) {
      if (pending && hypot(pending.seat.x - s.x, pending.seat.z - s.z) < .5) return true;
      for (const A of here.values()) if (hypot(A.x - s.x, A.z - s.z) < .5) return true;
      return false;
    },
    /** twice a second */
    tick(pieces, x, z, { hour, day }, low, occupied) {
      const off = s => hypot(s.x - x, s.z - z);
      const wanted = low ? [] : sitters(pieces, hour, day).filter(s => off(s.seat) < SEEN && !occupied?.(s.seat)).sort((a, b) => off(a.seat) - off(b.seat));
      // A load may span a closing time or a change of date. Do not seat
      // the old visitor at a bath or tent that has since disappeared.
      if (pending && !wanted.some(w => w.key === pending.key)) pending = null;
      for (const [key, A] of here) {
        const d = off(A.seat);
        // Keep a visible guest across an ordinary change of hour, but
        // never leave someone seated in a closed bath or a packed tent.
        if (low || d > SEEN + 15 || !sitting(A.piece) || !pieces.includes(A.piece) ||
            d > UNSEEN && !wanted.some(s => s.key === key)) { A.leave(); here.delete(key); }
      }
      if (!busy && here.size < MOST) {
        const s = wanted.find(w => !here.has(w.key) && (fresh || off(w.seat) > UNSEEN));
        if (s) come(s);
      }
      if (wanted.length) fresh = false; // whoever arrives by a jump finds people already there
    },
    step(dt) { for (const A of here.values()) A.step(dt, 0); },
    dispose() { dead = true; pending = null; for (const A of here.values()) A.leave(); here.clear(); },
  };
}
