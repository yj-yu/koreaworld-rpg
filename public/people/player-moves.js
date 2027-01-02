// Movements only the player makes: at home, at a car, in the water, after being knocked over. Same recipes as gestures.js
// (hands in arm lengths from the shoulder: x away from the middle, y up, z ahead), kept apart because no citizen needs them.
// arg.k is how far a movement that somebody else times has gone, 0 to 1.
import { GESTURES, gesture } from './gestures.js';
import { smooth } from './poser.js';

const { sin, cos, PI, max, abs } = Math, TURN = 2 * PI;
const both = f => { f('L', 1); f('R', -1); }, pulse = (x, at, len) => { x = (x - at) / len; return x <= 0 || x >= 1 ? 0 : sin(PI * x) ** 2; };
const front = (o, x, y, z) => [x * o.scale, y, o.joint('Chest')[2] + z * o.scale];          // a spot of the room: metres from the middle, above the floor, ahead of the chest
const top = o => o.arg?.height || .90;                                                       // worktop, basin

// Raise the tip in front of the body before spreading the ribs. Reversing
// during a shower uses the same hand and the same progress, even mid turn.
const pole = x => !x.at && (x.need === 'umbrella' || x.need === 'umbrella-closed');
function liftPole(a, dt, open, spare, unit) {
  const t = a.lift = Math.max(0, Math.min(1, (a.lift || 0) + dt * (open ? 1 : -1) / .85));
  // Open in front of the forehead. A spreading rib is lower than the
  // final rim and would pass through the face if centred too early.
  const h = smooth(t / .42), spread = smooth((t - .42) / .34), over = smooth((t - .76) / .24);
  const side = a.side === 'L' ? 1 : -1;
  const grip = a.arg = a.to ||= { point: [0, 0, 0], axis: {}, unit };
  grip.span = .055 + .945 * spread;
  const p = grip.point, axis = grip.axis;
  p[0] = side * (.30 - .10 * h - .02 * over) * unit;
  p[1] = (.88 + .53 * h - .07 * over) * unit;
  p[2] = (.12 + .28 * h - .08 * over) * unit;
  const pitch = 3.03 - 2.67 * h - .56 * over, roll = side * (.14 - .32 * over);
  axis.dx = sin(roll); axis.dy = cos(roll) * cos(pitch); axis.dz = cos(roll) * sin(pitch);
  axis.shift = 0;
  axis.assist = spare ? smooth((t - .28) / .18) * smooth((.88 - t) / .15) : 0;
  axis.other = .09 + .13 * spread;
}

// What the hands hold while the player walks about: st.seat.hands in a shop (interact/till.js), st.hands in the street. Entries
// { key, do, side, need, colour, arg, at }, at: a spot of the world the hand is at instead of an arg. The body walks on as usual.
const movement = x => x.do === 'bag' && !x.at &&
  (x.need === 'shopping-bag' || x.need === 'grocery-bag' || x.need === 'shop-basket') ? 'shop_load' : x.do;
const parcel = side => ({ key: 'delivery.' + side, side, do: 'bag', need: 'shopping-bag', colour: '#ce8a3e', grip: 'hang' });
const left = parcel('L'), right = parcel('R'), alone = [left];

export function carryGoods(body, carried, host, list, dt, street, order) {
  if (street && order?.kind === 'delivery' && order.phase === 'dropoff') {
    if (!list?.length) list = alone;
    else if (list.length === 1 && list[0].grip !== 'both')
      list = [list[0], list[0].side === 'L' ? right : left];
  }
  for (const [key, a] of carried) {
    if (a.to?.span != null) {
      if (street && list?.some(x => pole(x) && x.side === a.side)) continue;
      // The receipt can outlive the parcels. Put a lone umbrella away
      // when it clears, but give the hand to a door or another item at once.
      if (street && a.lift && !list?.some(x => pole(x) || x.side === a.side || x.grip === 'both')) {
        liftPole(a, dt, false, !list?.length, a.to.unit);
        continue;
      }
      a.k = 0;
    } else {
      if (!a.ending && list?.some(x => x.key === key && movement(x) === a.g.name && !(street && pole(x)))) continue;
      if (a.need === 'umbrella-closed' || key === left.key || key === right.key) a.k = 0;
    }
    a.ending = true;
    carried.delete(key);
  }
  if (list) for (const x of list) {
    if (street && pole(x)) {
      const key = 'pole.' + x.side;
      const a = body.acts.start('umbrella', { key, side: x.side, need: 'umbrella', colour: x.colour });
      carried.set(key, a);
      liftPole(a, dt, x.need === 'umbrella', list.length === 1, body.driver.marks.size);
      continue;
    }
    const move = movement(x), g = gesture(move);
    if (!g) continue;
    const a = body.acts.start(move, { key: x.key, side: x.side || 'R', need: x.need, colour: x.colour, seconds: 1e9 }); carried.set(x.key, a);
    if (g.seconds && a.t > g.seconds) a.t -= g.seconds;
    if (x.at) { const p = host.position, s = Math.sin(host.rotation.y), k = Math.cos(host.rotation.y), z = 1 / (body.obj.scale.y || 1), dx = x.at.x - p.x, dz = x.at.z - p.z; a.arg = { p: [(dx * k - dz * s) * z, (x.at.y - p.y) * z, (dx * s + dz * k) * z], how: x.how, lean: x.lean }; } else a.arg = x.arg || null;
  }
}

const LIST = {
  // Keep a suspended load outside the thigh, even in the hands-behind
  // idle. Counter the near leg so the bag follows the walking cadence.
  shop_load: [o => {
    const s = o.side, k = s === 'L' ? 1 : -1, hip = o.joint('UpperLeg.' + s), knee = o.joint('LowerLeg.' + s);
    const x = k * (max(.08 * o.scale, k * hip[0], k * knee[0]) + .22 * o.scale);
    const point = [x, hip[1] - .07 * o.scale, hip[2] + .06 * o.scale - .34 * (knee[2] - hip[2])];
    o.hand(s, { point, palm: [-1, 0, .1], fingers: [.02, -1, .05], pole: [.5, -.3, -1], hand: 'bag', via: 'grip' });
  }, .16],
  // ---- in the air. kind: 0 both feet, 1 off one foot while running, 2 arms up. v: 1 leaving the ground, 0 at the top, -1 coming down
  leap: [(o) => {
    const v = max(-1, Math.min(1, o.arg?.v ?? 0)), up = smooth((v + 1) / 2), a = o.arg?.lead ? 'L' : 'R', b = a === 'L' ? 'R' : 'L', kind = o.arg?.kind || 0;
    if (kind === 1) {
      o.spine(.10); o.knee(a, 1.15 - .25 * (1 - up), 1.0 - .55 * (1 - up)); o.knee(b, -.35, .55 + .5 * up);
      o.hand(b, { off: [-.02, -.18 + .10 * up, .52], palm: [-1, 0, 0], fingers: [-.1, .7, .7], pole: [.5, -1, -.3], hand: 'loose' });
      o.hand(a, { off: [.14, -.62, -.38], palm: [-1, 0, 0], fingers: [0, -.5, .8], pole: [.5, .1, -1], hand: 'loose' });
    } else {
      const tuck = 1 - abs(v) * .7; o.spine(kind === 2 ? -.06 : .14 * tuck); both((s, k) => o.knee(s, .25 + .55 * tuck + .06 * k, .45 + .75 * tuck));
      if (kind === 2) both(s => o.hand(s, { off: [.26, .84 + .08 * up, .16], palm: [-.3, 0, 1], fingers: [.1, 1, 0], pole: [1, -.3, -.1], hand: 'palm' }));
      else both((s, k) => o.hand(s, { off: [.26 + .16 * (1 - up), -.42 + .66 * up, .42 + .04 * k], palm: [-.7, -.5, 0], fingers: [.1, .3 + .4 * up, .8], pole: [.7, -.8, -.5], hand: 'loose' }));
    }
  }, .1],
  thrown: [(o, t) => { both((s, k) => { const a = t * 9 + k; o.knee(s, .55 + .35 * sin(a), .8 + .3 * cos(a), .12); o.hand(s, { off: [.62, .22 + .30 * sin(a), .30 * cos(a)], palm: [0, -.6, .8], fingers: [.9, .3, .2], pole: [.4, -.6, -1], hand: 'palm' }); }); o.head(-.15); o.mood({ open: .5, brows: .8, sad: .4 }); }, .1],
  tuck: [(o) => { o.spine(.75); o.head(.45); both(s => { o.knee(s, 1.75, 1.9, .05); o.hand(s, { off: [-.12, -.42, .50], palm: [-1, 0, -.2], fingers: [-.5, -.2, .7], pole: [.9, -.6, 0], hand: 'fist' }); }); o.mood({ blink: .8, frown: .5 }); }, .08],

  // ---- on the back: the whole person has been laid down by whoever placed them, so up is ahead (z) here
  sprawl: [(o, t) => { const b = .012 * sin(t * 2.2); o.knee('L', .50, .85, .14); o.knee('R', .05, .12, .10); o.head(.05, .35); o.hand('L', { off: [.62, -.42, .02 + b], palm: [0, .2, 1], fingers: [.7, -.7, 0], pole: [.6, 0, -1], hand: 'loose' }); o.hand('R', { off: [.52, .50, .02 + b], palm: [0, 0, 1], fingers: [.4, .9, 0], pole: [1, 0, -.4], hand: 'loose' }); o.mood(o.arg?.hurt ? { blink: 1, open: .15 } : { blink: .35, frown: .6, open: .2 }); }, .2],
  sleep: [(o, t) => { const b = sin(t * 1.35); o.spine(-.012 * b); o.head(.22, .10); o.knee('L', .02, .04, .07); o.knee('R', .22, .42, .12); o.hand('L', { at: 'belly', off: [.02, .02, .022 + .006 * b], palm: [-.1, .05, -1], fingers: [-.95, .1, 0], pole: [1, -.35, -.5], hand: 'rest' }); o.hand('R', { off: [.30, -.98, .0], palm: [-.2, 0, -1], fingers: [.05, -1, 0], pole: [1, 0, -.3], hand: 'rest', level: true }); o.mood({ blink: 1 }); }, .7],

  // ---- at home
  // The home's pot supplies both targets. Its spoon moves with the
  // cooking clock, including after a skipped render.
  stirPot: [(o) => {
    const g = o.arg; if (!g?.hand || !g.handle) return;
    o.spine(.18); o.head(.29);
    o.hand(o.side, { point:g.hand, palm:[-.72, -.48, .28], fingers:[-.22, -.78, .68], pole:[.88, -.7, -.28], hand:'shaft', via:'grip' });
    o.hand(o.other, { point:g.handle, palm:[-.25, -.93, 0], fingers:[-.15, -.08, 1], pole:[.85, -.77, -.31], hand:'shaft', via:'grip' });
  }, .25],
  stir: [(o, t) => { const a = t * 3.6, y = top(o); o.spine(.12); o.head(.34); o.hand(o.side, { point: front(o, -.14 + .055 * cos(a), y + .17, .42 + .055 * sin(a)), palm: [-.6, -.5, -.4], fingers: [-.35, -.55, .75], pole: [.9, -.7, -.3], hand: 'pinch', via: 'index' }); o.hand(o.other, { point: front(o, .20, y + .07, .34), palm: [-.6, -.7, 0], fingers: [-.2, -.05, 1], pole: [.9, -.7, -.4], hand: 'shaft', via: 'grip' }); }, .4, 'spoon'],
  scrub: [(o, t) => { const a = t * 6.5, y = top(o); o.spine(.24); o.head(.32); o.hand(o.side, { point: front(o, -.05 + .05 * cos(a), y + .03 + .02 * sin(a), .40 + .04 * sin(a)), palm: [-.9, -.3, -.2], fingers: [-.4, -.3, .8], pole: [.9, -.7, -.3], hand: 'cup' }); o.hand(o.other, { point: front(o, .07, y + .02, .42), palm: [-.9, .3, -.2], fingers: [-.35, -.1, .9], pole: [.9, -.7, -.3], hand: 'cup' }); }, .4],
  wash_face: [(o, t) => { const u = (t % 2.6) / 2.6, k = smooth((u - .28) / .16) * smooth((.86 - u) / .14), y = top(o); o.spine(.52 + .06 * k); o.head(.30); both((s, z) => { o.hand(s, { point: front(o, z * .045, y + .10, .34), palm: [-.5, .85, 0], fingers: [-.25, 0, 1], pole: [.9, -.6, -.3], hand: 'cup' }); o.hand(s, { at: 'cheek', off: [.012, .008 + .018 * sin(t * 13), .022], palm: [-.35, 0, -1], fingers: [-.2, 1, 0], pole: [.8, -1, .1], hand: 'flat', via: 'palm', k }); }); o.mood({ blink: .15 + .85 * k }); }, .4],
  wash_hair: [(o, t) => { o.spine(-.04); o.head(-.12 + .05 * sin(t * 2)); both((s, z) => o.hand(s, { at: 'scalp', off: [.012 + .012 * sin(t * 9 + z), .006, .014 * cos(t * 9 + z)], palm: [-.85, -.5, .1], fingers: [-.5, .5, -.4], pole: [1, -.05, .1], hand: 'loose', via: 'middle' })); o.mood({ blink: .9 }); }, .5],
  pour: [(o, t) => { const k = .5 - .5 * cos(Math.min(t, 1.6) / 1.6 * PI); o.spine(.20); o.head(.36); o.hand(o.side, { off: [-.16, -.40, .62], palm: [-.85, -.35 * k, 0], fingers: [-.2, .1 - .5 * k, 1], pole: [.6, -1, -.2], hand: 'cup', via: 'grip' }); }, .4, 'cup'],
  sort: [(o, t) => { const a = t * 2.4; o.spine(.30); o.head(.26); both((s, z) => o.hand(s, { off: [-.10, -.42 + .10 * sin(a + z * 1.5), .66 + .08 * cos(a + z * 1.5)], palm: [-.7, -.4, 0], fingers: [-.1, -.2, 1], pole: [.7, -.9, -.3], hand: 'loose' })); }, .4],
  pat: [(o, t) => { const k = sin(t * 2.6); o.hips(0, -.52 * o.leg, -.09 * o.scale); o.spine(.62); o.head(.02); o.hand(o.side, { point: front(o, -.05, .30 * o.scale, .36 + .09 * k), palm: [0, -1, 0], fingers: [-.2, -.15, 1], pole: [.9, -.4, -.3], hand: 'flat' }); o.hand(o.other, { at: 'knee', off: [.0, .03, .0], palm: [0, -1, 0], fingers: [-.4, -.3, .8], pole: [1, -.5, -.2], hand: 'rest' }); o.mood({ smile: .5 }); }, .5],
  gamepad: [(o, t) => { both((s, z) => o.hand(s, { off: [-.31, -.50 + .006 * sin(t * 8 + z), .50], palm: [-.8, .35, -.35], fingers: [-.45, .15, .9], pole: [.55, -1, -.3], hand: 'cup' })); o.spine(.10); o.head(.05 + .03 * sin(t * 1.3)); }, .5],
  sing: [(o, t) => { const s = sin(t * 2.1); o.spine(-.03 + .03 * s, .05 * s); o.head(-.08, .05 * sin(t * 1.1)); o.hand(o.side, { at: 'mouth', off: [.02, -.065, .075], palm: [-1, .2, -.1], fingers: [-.4, .5, .6], pole: [.8, -1, 0], hand: 'shaft', via: 'grip' }); o.hand(o.other, { off: [.12 + .08 * s, -.40, .52], palm: [-.2, .9, .1], fingers: [.1, .3, 1], pole: [.5, -1, -.3], hand: 'loose' }); o.mood({ talk: 1, open: .12 }); }, .4],

  // ---- at a car. The driver's door is on the player's left hand when they face the car from its left side
  handle: [(o) => { const k = o.arg?.k ?? 1, jig = o.arg?.jig || 0; o.spine(.10); o.head(.20); o.hand(o.side, { off: [-.10 + .02 * jig, -.50, .70 - .26 * k], palm: [-.3, .35 * (1 - k), -.9], fingers: [-.75, .25, .5], pole: [.8, -.9, -.2], hand: 'shaft' }); o.hand(o.other, { off: [.12, -.62, .34], palm: [-1, 0, 0], fingers: [0, -.4, .9], pole: [.4, -.6, -1], hand: 'loose', k: .7 }); }, .15],
  grab: [(o) => { const k = o.arg?.k ?? 1; o.hips(0, -.05 * o.scale, -.05 * k * o.scale); o.spine(.52 - .42 * k); o.head(-.12 + .12 * k); both((s, z) => o.hand(s, { off: [-.20, -.34 + .10 * k + z * .03, .92 - .30 * k], palm: [-.85, -.1, -.2], fingers: [-.25, .1, 1], pole: [.8, -.8, -.2], hand: 'fist' })); o.mood({ frown: .7 }); }, .12],
  duck: [(o) => { const k = o.arg?.k ?? 1; o.hips(0, -.16 * k * o.leg, -.06 * k * o.scale); o.spine(.55 * k); o.head(.10 * k); o.knee('R', .55 * k, .55 * k); o.hand('L', { off: [.02, -.10, .64], palm: [-.2, -.7, -.6], fingers: [-.2, .4, .8], pole: [.8, -.6, -.2], hand: 'shaft', k }); }, .15],
  // Keep the heels on the car floor even if the underlying seated clip crosses its legs.
  drive: [(o) => {
    const back = o.arg?.back ?? .17; o.spine(-back); o.head(back * .9); GESTURES.steer.run(o, 0, 0);
    if (!o.arg?.footwell || !o.seat) return;
    const m = o.seat.height, floor = o.arg.footwell.floor * m + o.floor, arch = o.arg.footwell.arch * m;
    // Estimated footrest and pedal angles. Knees open a little under a low steering wheel.
    const spread = .24 + (o.arg.hub ? .18 * smooth((.78 - o.arg.hub[1] / o.scale) / .1) : 0);
    both((s, k) => {
      const pedal = s === 'R' && o.arg.hub, angle = PI / 4 - (pedal ? .32 : .12);
      const reach = (pedal ? .84 : .78) * o.leg, room = arch - (pedal ? .13 : .25) * o.scale;
      const ankle = [k * .135 * o.scale, floor + (pedal ? .086 : .081) * o.scale, arch > 0 ? Math.min(reach, room) : reach];
      o.foot(s, ankle, [sin(angle), 0, 0, cos(angle)], 1, [k * spread, .8, 1], true);
    });
  }, .3],

  // ---- in the water. arg.y: how high the hips are above the player's own spot, which swim.js keeps below the surface
  breaststroke_swim: [(o, t, u) => { lay(o, .30); GESTURES.breaststroke.run(o, t, u); }, .5],
  crawl_swim: [(o, t, u) => { lay(o, .10); GESTURES.crawl.run(o, t, u); }, .5],
  climb_out: [(o) => { const k = o.arg?.k ?? 0, up = 1 - k; o.spine(.45 * up); o.head(-.20 * up); o.knee('L', 1.25 * sin(PI * k), 1.4 * sin(PI * k), .1); both(s => o.hand(s, { off: [.10, -.52 - .45 * k, .50 * up], palm: [0, -1, 0], fingers: [-.4, 0, .9], pole: [.9, 0, -.7], hand: 'palm', k: smooth(up * 3) })); }, .1],
};
const lay = (o, y) => o.height((o.arg?.y ?? y) * o.scale);

for (const [name, [run, ease, need = null]] of Object.entries(LIST)) GESTURES[name] = { name, seconds: 0, run, ease, need };
export const MOVES = Object.keys(LIST);

// What the player does in a place, by the names that place uses. home.js: the key of the activity.
export const HOME = {
  console: { do: 'gamepad' }, pc: { do: 'type', table: .74 }, game: { do: 'type', table: .74 }, sleep: { do: 'sleep' }, nap: { do: 'sleep' }, cook: { do: 'stir' }, eatHome: { do: 'eat', table: .74 },
  snack: { do: 'sort' }, water: { do: 'sip' }, dishes: { do: 'scrub' }, wash: { do: 'wash_face', height: .85 }, shower: { do: 'wash_hair' }, bath: { do: 'wash_hair' }, laundry: { do: 'sort' }, plant: { do: 'pour' }, guitar: { do: 'guitar' }, mic: { do: 'sing' }, pet: { do: 'pat' },
};

// The two strokes are timed by swim.js, whose phase starts over with every stroke. Counts strokes so that nothing jumps.
export function createStroke() { let last = 0, n = 0; return phase => { let d = phase - last; if (d < -.5) d += 1; else if (d > .5) d -= 1; last = phase; n = max(0, n + d); return n; }; }
export const STROKE = { breaststroke: 1 / .75, crawl: TURN / 4.4 };          // seconds one stroke takes in gestures.js
