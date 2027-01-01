// The ski house of each resort: where its door is, the entrance built before the wall, and what its desks do.
//   The doors (DOORS in plan.js) stand on a wall of the real building beside the slopes, the one nearest to the lower stations (building outlines: OpenStreetMap
//   and Overture, ODbL). Which wall the real entrance is on was not surveyed: ESTIMATE. So are the shape of the entrance and all of the inside,
//   a typical one drawn in ../../../interact/rooms/ski.js.
//   The order of things inside is the usual one: a lift pass at the ticket desk, height and shoe size typed in at a screen, gear over the
//   rental counter, boots changed on a bench, the rest in a locker, gear back over the same counter.
import { visitor } from '../../../lib/visitor.js';
import { DOORS } from './plan.js';

const { hypot, atan2 } = Math;

/** hours of the door in the season: from before the first lift until half an hour after the last one (estimate) */
export const isOpen = (h, { day, night }) => h >= day[0] - 1 && h < night[1] + .5;
export const doorsOf = (id, xz) => (DOORS[id] || []).map(([lat, lon, nx, nz]) => { const [x, z] = xz(lat, lon), l = hypot(nx, nz); return { x, z, nx: nx / l, nz: nz / l, yaw: atan2(nx, nz) }; });

/** The entrance: a glazed wind lobby that stands LOBBY metres out of the wall (a wall drawn with its beams and balconies reaches past the outline), a canopy on two posts, a mat and a pair of skis as the sign. Origin: the foot of the wall, z out of it */
const LOBBY = .75;
export function porch(T, b) {
  const F = LOBBY, FRAME = 0x2a3036, WOOD = 0x7a5a3c, GLASS = 0x3b4d5a;
  T.box(b, FRAME, 0, 1.32, F + .05, 3.7, 2.72, .1).box(b, 0xcfcac0, 0, 1.3, F / 2 - 1.2, 3.6, 2.7, 2.4 + F);          // a room behind it, seen where the wall is that of a terrace
  T.lit = 1; for (const x of [-1.32, -.44, .44, 1.32]) T.box(b, 0x7d7565, x, 1.18, F + .105, .78, 2.16, .02); T.box(b, 0x7d7565, 0, 2.46, F + .105, 3.44, .28, .02); T.lit = 0;
  for (const x of [-1.32, -.44, .44, 1.32]) T.box(b, GLASS, x, .28, F + .12, .78, .34, .02);
  for (const x of [-.12, .12]) T.box(b, 0xb9bfc4, x, 1.1, F + .16, .03, .9, .04);
  for (const x of [-2.05, 2.05]) T.box(b, WOOD, x, 1.4, 1.75, .2, 2.8, .2).box(b, WOOD, x, 2.72, .95, .16, .2, 1.8);
  T.box(b, WOOD, 0, 2.72, 1.75, 4.5, .22, .2).box(b, 0x4a4f55, 0, 2.93, .98, 4.9, .12, 2.1, { rx: .06 }).box(b, 0xeef2f4, 0, 3.03, .98, 4.8, .1, 2.0, { rx: .06 });
  T.box(b, 0x23272b, 0, .015, F + .8, 2.6, .03, 1.2);
  // two crossed skis over the beam
  T.lit = .35; for (const s of [1, -1]) T.box(b, s > 0 ? 0xd8362c : 0x2f6fc4, 0, 2.98, 1.9 + s * .02, .1, 1.5, .025, { rz: s * .95 }); T.lit = 0;
}

/** what the door hands to the room: the board over the ticket desk reads it (interact/rooms/ski.js) */
// Four paint colours on the ski house board. The trail announcement uses the full rating.
const paint = { 초심: '초급', 초중급: '중급', 중상급: '상급' };
export const facts = (price, hours, R, runs, lifts) => ({ ...price, hours, lifts: lifts.length, runs: [...new Map(runs.filter(r => r.name && !r.closed).map(r => [r.trail || r.name, paint[r.rating] || r.rating || R.gradeOf(r)]))].slice(0, 6) });

/** The desks of the room. act: { pass, rent, back, about, mine(), paid() } of the resort. Called for the prompts of the E key with the place of the player in the room */
export function desks(K, won, act) {
  return (room, lx, lz, out, till) => {
    const D = room.desks; if (!D) return;
    const offer = (spots, r, icon, label, run, slots) => {
      let d = Infinity;
      for (const [x, z] of spots) d = Math.min(d, hypot(lx - x, lz - z));
      if (!(d < r)) return;
      // K.pay protects a payment in progress. Bind the prompt itself to
      // this visit too, before another player can press the same key.
      const current = visitor(K);
      out.push({ kind: 'desk', d, r, low: -1, icon, label: K.L(label, slots),
        run: () => current() ? run() : undefined });
    };
    // Shop movement is local to this room. The same resort can remain
    // loaded after exit or while a new instance of the room opens.
    const at = (spots, radius) => () => {
      const g = K.G(), pos = g.st.pos, origin = room.group.position;
      return g.interact?.floor === room && spots.some(([x, z]) =>
        hypot(pos.x - origin.x - x, pos.z - origin.z - z) < radius);
    };
    const take = async (kind, x, z) => { if (await act.rent(kind, at(D[kind], .95))) { room.assist?.(x, z); till?.carry?.([kind === 'ski' ? { id: 'skis', colour: '#c8352c' } : { id: 'snowboard', colour: '#2c8f86' }]); } };
    if (!act.paid()) offer(D.ticket, 1.3, '🎫', '리프트권 사기 (4시간 {won}원)', async () => { if (await act.pass(at(D.ticket, 1.3))) room.assist?.(lx, lz); }, { won: won(act.price().pass) });
    offer(act.paid() ? D.ticket : D.info, 1.3, '🎿', '스키장 안내 보기', act.about);
    const mine = act.mine();
    if (!mine) for (const [k, icon, label] of [['ski', '🎿', '스키 빌리기 ({won}원)'], ['board', '🏂', '스노보드 빌리기 ({won}원)']]) offer(D[k], .95, icon, label, () => take(k, lx, lz), { won: won(act.price().rent) });
    else {
      const returns = [...D.back, ...D.ski, ...D.board], here = at(returns, 1.3), gear = K.kept.gear;
      offer(returns, 1.3, '↩️', '장비 반납하기', () => {
        if (!here() || K.kept.gear !== gear || act.mine() !== mine) return;
        act.back(); room.assist?.(lx, lz); till?.carry?.([]);
      });
    }
  };
}
