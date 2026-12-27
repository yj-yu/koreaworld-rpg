// Where the player is indoors, so that friends playing together meet there (함께하기, public/online/univ-online.js).
// Most rooms are small scenes of their own, and every device puts them on a slightly different spot. So two players share a room
// by its id, and the network carries where somebody stands inside it: `at` (a spot of the map both sides know) + room metres.
//
//   const close = open({ id: roomId('shop', name, x, z), scene, o, at, layer })   when the room is ready
//     scene   what is drawn while inside      o   { x, y, z } where the room's own zero stands in that scene
//     layer   of the room's camera, for rooms that draw one layer only
//   close()   BEFORE the scene is thrown away: friends are taken out of it at once
//   here()    the room now, or null
//   friends(room)   who else is in it: [{ id, name, x, y, z, sit, lie, first }] in room metres. first: they win a seat taken by two at once
//   A seat (st.seat) says what the player does there through netPose(), or `doing` as public/people/player.js reads it:
//   { sit: seat height, lie: height of the bed, do: movement, dish: number of the dish, y: the floor if st.pos.y is not on it }. standUp() gives the seat back.
let now = null, source = null;
const watchers = new Set();
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.codePointAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
export const FAR = 150;           // m around `at`: nobody in the room is further away, so two places with the same id stay apart
/** Kind, name and place give the id. Never starts like a station (s), a train (r), a flight (jet) or a duty (dt) */
export const roomId = (kind, name, x, z) => 'i' + hash(`${kind}|${name}|${Math.round(x)}|${Math.round(z)}`).toString(36);

export const here = () => now;
export function open(room) {
  const mine = now = { layer: null, ...room };
  for (const f of watchers) f(mine);
  return () => { if (now !== mine) return; now = null; for (const f of watchers) f(null); };
}
/** f(room | null) runs at once whenever the player goes in or out */
export function watch(f) { watchers.add(f); return () => watchers.delete(f); }
/** The multiplayer client lends its list: f({ id, at }) */
export const lend = f => { source = f; };
const NOBODY = [];
export const friends = (room = now) => room && source?.(room) || NOBODY;
export const seatedAt = (x, z, r = .35, room = now) => friends(room).find(f => f.sit && Math.hypot(f.x - x, f.z - z) < r) || null;

// ---- a home of somebody else: everything needed to build it fits into the id ----
// h, kind of flat, wall, floor covering, two characters for the storey, five for the furniture (one bit each), three to tell neighbours apart
const FLATS = ['studio', 'villa', 'apt59', 'apt84'], GRID = 16, b36 = (n, w) => Math.max(0, Math.min(36 ** w - 1, n | 0)).toString(36).padStart(w, '0');
export const homeSpot = (x, z) => ({ x: Math.round(x / GRID) * GRID + 0, z: Math.round(z / GRID) * GRID + 0 });
export function homeId({ type, wall = 0, floor = 0, storey = 1, items = [], name = '' }, known) {
  let bits = 0; known.forEach((k, i) => { if (items.includes(k)) bits += 2 ** i; });
  return 'h' + b36(FLATS.indexOf(type), 1) + b36(wall, 1) + b36(floor, 1) + b36(storey, 2) + b36(bits, 5) + b36(hash(name) % 46656, 3);
}
export const isHome = id => /^h[0-3][0-9a-z]{12}$/.test(id || '');
export function homeOf(id, known) {
  if (!isHome(id)) return null;
  const n = (a, b) => parseInt(id.slice(a, b), 36), bits = n(6, 11);
  return { type: FLATS[n(1, 2)], wall: n(2, 3), floor: n(3, 4), storey: n(4, 6), items: known.filter((_, i) => Math.floor(bits / 2 ** i) % 2) };
}

// ---- what somebody does on the spot, in the one number the server passes on untouched (`speed`, below zero) ----
// Append only: the number of a movement is what other players receive.
export const DOES = ['', 'eat', 'sip', 'cup', 'type', 'sing', 'gamepad', 'sleep', 'on_stretcher', 'hands_lap', 'book', 'guitar', 'stir', 'sort', 'scrub', 'wash_face', 'wash_hair', 'pour', 'pat', 'v_sign', 'phone', 'listen', 'think', 'photo', 'table', 'counter', 'drink'];
const STEP = 1e-5, D = 64, H = 200;
const POSE = { stand: 0, sit: 1, lie: 2 };
/** a: { sit, lie, do, dish } -> a number below zero, or 0 when there is nothing to tell */
export function pack(a) {
  if (!a) return 0;
  const what = Math.max(0, ...[].concat(a.do || []).map(n => DOES.indexOf(n))), pose = a.lie != null && a.lie !== false ? 'lie' : a.sit ? 'sit' : 'stand';
  if (pose === 'stand' && !what) return 0;
  const h = Math.max(0, Math.min(H - 1, Math.round((pose === 'lie' ? +a.lie || 0 : pose === 'sit' ? (a.sit === true ? .45 : a.sit) : 0) * 100))), dish = Math.max(0, Math.min(D - 1, a.dish | 0));
  return -(1 + ((POSE[pose] * D + what) * H + h) * D + dish) * STEP;
}
export function unpack(speed) {
  if (!(speed < 0)) return null;
  let n = Math.round(-speed / STEP) - 1; if (n < 0 || n >= 3 * D * H * D) return null;
  const dish = n % D; n = (n - dish) / D; const h = n % H; n = (n - h) / H; const what = n % D, pose = (n - what) / D;
  return { sit: pose === 1 ? h / 100 : 0, lie: pose === 2 ? h / 100 : null, do: DOES[what] || '', dish };
}
