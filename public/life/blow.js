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
/** A push that comes along (nx, nz), in the axes of a body that faces yaw: x to its left, z ahead. What gestures 'bumped' wants */
export function push(yaw, harm, nx, nz) { const s = Math.sin(yaw), c = Math.cos(yaw); return { x: nx * c - nz * s, z: nx * s + nz * c, hard: Math.min(1, .3 + harm / 36) }; }
/** The same on a body made by npc/citizen-double.js */
export const stagger = (acts, yaw, harm, nx, nz) => acts?.start('bumped', { key: 'blow', t: 0, seconds: 1.2, arg: push(yaw, harm, nx, nz) });
