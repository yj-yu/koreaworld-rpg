// Who the player's fists can reach besides the named citizens and the police (life/fight.js, carjack.js strikables), and what one blow does to a body.
// Every module that puts people in the street adds a function here: list(add, P) calls add({ ref, kind, x, y, z, hit(harm, nx, nz) -> 'hit' | 'down' | false })
// for whoever stands near P. ref must stay the same for one person. Nobody under ADULT is ever offered.
export const ADULT = 19;
const all = () => globalThis.__koopStrike ||= new Set();

/** Adds a source of people. Returns the function that takes it out again */
export function reachable(list) { all().add(list); return () => all().delete(list); }
/** Everybody the sources know within r metres of P */
export function within(P, r = 4) {
  const out = []; const add = p => { if (Math.abs(p.x - P.x) < r && Math.abs(p.z - P.z) < r) out.push(p); };
  for (const f of all()) f(add, P); return out;
}
/** Metres between two body centres within which a blow lands. Drawn fists end .71 to .78 m from the middle of a grown-up (people/fight-moves.js, measured
 *  on the skeleton), knuckles and the other one's chest add .17, and .15 is left for the step a body makes meanwhile. counter: bent over it, 1.08 to 1.21.
 *  baton: the tip is about 1.0 m out */
export const REACH = { fist: 1.1, counter: 1.6, baton: 1.3 };
/** Is there nothing solid between two people who stand within arm's reach, h metres above their feet? 1.25: where a fist passes, so a counter
 *  or a low fence does not stop it and a wall, a shop window or a high fence does. .5: where a counter keeps two people apart */
const spot = { x: 0, z: 0 };
export function noWall(a, b, y, h = 1.25, coll = globalThis.__game?.streamer?.collider) {
  if (!coll?.push) return true; const dx = b.x - a.x, dz = b.z - a.z, n = Math.min(24, Math.ceil(Math.hypot(dx, dz) / .1));
  for (let i = 1; i < n; i++) { spot.x = a.x + dx * i / n; spot.z = a.z + dz * i / n; if (coll.push(spot, .03, y + h)) return false; } return true;
}
/** A push that comes along (nx, nz), in the axes of a body that faces yaw: x to its left, z ahead. What gestures 'bumped' wants */
export function push(yaw, harm, nx, nz) { const s = Math.sin(yaw), c = Math.cos(yaw); return { x: nx * c - nz * s, z: nx * s + nz * c, hard: Math.min(1, .3 + harm / 36) }; }
/** The same on a body made by npc/citizen-double.js */
export const stagger = (acts, yaw, harm, nx, nz) => acts?.start('bumped', { key: 'blow', t: 0, seconds: 1.2, arg: push(yaw, harm, nx, nz) });
