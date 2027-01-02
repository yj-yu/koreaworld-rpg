// What another player rides or stands on in one of the sights: skis, the chair of a lift, a surfboard, a sled, the wing over their head.
// A ride (visit/east/ride.js) names it as `gear: { is, lean, ... }` and changes that object as it goes on. It travels in the same number as
// every other movement (place.js), above all those of packBody(). Pure: no page, no THREE. The shapes are in gear-shapes.js.
//   lean   radians to a side: of a turn, of the wing, of the swing
//   skis   tuck, plough 0 to 1; air, down: true or false       surfboard   down 0 to 1       lift   seat: number of the seat on that chair
// Append only: the place in GEAR and in a list of poses is what other players receive. A pose: [movement, seat height, its own argument].
const SNOW = 'snow', LEVEL = 'level', SEAT = 'seat';
export const GEAR = [null,
  { is: 'ski', how: SNOW, poses: [['ski', 0]] },
  { is: 'snowboard', how: SNOW, poses: [['snowboard', 0]] },
  { is: 'chair', how: SEAT, poses: [['hands_lap', .46]] },
  { is: 'gondola', how: SEAT, poses: [['hands_lap', .45]] },
  { is: 'surfboard', how: LEVEL, poses: [['hands_lap', .3], ['crawl', 0], ['fly', 0, { pitch: 1.5 }], ['snowboard', 0], ['tread', 0]] },
  { is: 'sled', how: LEVEL, poses: [['hands_lap', .16]] },
  { is: 'wing', how: LEVEL, poses: [['hands_lap', .4]] },
  { is: 'plane', how: LEVEL, poses: [['hands_lap', .4]] },
  { is: 'fall', how: LEVEL, poses: [['fly', 0]] },
  { is: 'chute', how: LEVEL, poses: [['hands_lap', .4]] },
  { is: 'pulley', how: LEVEL, poses: [['parachute', .4]] },
  { is: 'moonboat', how: LEVEL, poses: [['hands_lap', .34]] },
  { is: 'swing', how: LEVEL, poses: [['pole', .4]] },
  { is: 'horse', how: LEVEL, poses: [['horse', 0]] },          // lean: forward with the speed
  { is: 'dinghy', how: LEVEL, poses: [['hands_lap', .3]] },     // lean: the heel of the hull; down: where the boom is (east/sail/build.js)
  { is: 'angler', how: LEVEL, poses: [['hands_lap', .18]] },    // lean: rod pitch, down: catch size or empty (east/icefish/tackle.js)
];
const { round, min, max } = Math, WHAT = new Map(GEAR.map((g, i) => [g?.is, i])), POSES = 8, LEANS = 32, STATES = 16, MID = 15, MOST = 1.25, AIR = 11, DOWN = 12;
const step5 = v => min(5, max(0, round((v || 0) * 5)));
const state = (how, g) => how === SEAT ? g.seat | 0 : how === LEVEL ? round((g.down || 0) * 15) : g.down ? DOWN : g.air ? AIR : step5(g.tuck) >= step5(g.plough) ? step5(g.tuck) : 5 + step5(g.plough);
/** act: { do, gear } of a ride -> a whole number from 0, or -1 when there is nothing to tell */
export function gearCode(act) {
  const g = act?.gear, i = g ? WHAT.get(g.is) : 0; if (!i) return -1;
  const { how, poses } = GEAR[i], p = max(0, poses.findIndex(q => q[0] === act.do)), lean = min(2 * MID, max(0, MID + round((g.lean || 0) / MOST * MID)));
  return ((i * POSES + p) * LEANS + lean) * STATES + min(STATES - 1, max(0, state(how, g)));
}
/** the number -> { do, sit, gear, arg }, or null for one of a newer version of the game */
export function readGear(n) {
  const s = n % STATES; n = (n - s) / STATES; const l = n % LEANS; n = (n - l) / LEANS; const p = n % POSES, g = GEAR[(n - p) / POSES], pose = g?.poses[p]; if (!pose) return null;
  const arg = { lean: (l - MID) / MID * MOST, tuck: 0, plough: 0, air: 0, down: 0, seat: 0, ...pose[2] };
  if (g.how === SEAT) arg.seat = s; else if (g.how === LEVEL) arg.down = s / 15; else if (s === AIR || s === DOWN) arg[s === AIR ? 'air' : 'down'] = 1; else if (s > 5) arg.plough = (s - 5) / 5; else arg.tuck = s / 5;
  return { do: pose[0], sit: pose[1], gear: g.is, arg };
}
/** what is drawn moves on evenly between two messages */
export function ease(arg, to, dt) { const k = 1 - Math.exp(-dt * 9); for (const n in to) arg[n] = typeof arg[n] === 'number' && n !== 'seat' ? arg[n] + (to[n] - arg[n]) * k : to[n]; return arg; }

// A sight that has the thing itself (the chairs of the lift, the swing) takes the other player along with it.
const holders = new Set();
/** f({ id, first, gear, arg, at }): writes at.x, y, z, yaw and returns true when they are on something that is drawn there. first: they win a seat taken by two at once */
export function hold(f) { holders.add(f); return () => holders.delete(f); }
export function held(who) { for (const f of holders) if (f(who)) return true; return false; }
