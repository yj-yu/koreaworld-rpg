// The yards of the mountain shelters (대피소). Their houses are already in the building map of the game, at the places in places.js; here come the things round them:
//   the board with the name and the walking distances, tables on the terrace, the water place, solar panels, the rack for rubbish that is carried down.
// ESTIMATES: everything that stands in the yard and where.
import { hash, tint } from '../nature/kit.js';
import { panel } from './signs.js';
const { sin, cos, PI, max } = Math, WOOD = [.47, .37, .27], STEEL = [.6, .62, .63], STONE = [.55, .54, .51];
/** s: a row of SHELTERS with x, z. The yard lies on the side with the gentlest ground, off the buildings */
export function* build(s, env, out) {
  const { H } = env, { far, near } = out, spots = [];
  for (let d = 9; d < 34; d += 2.5) for (let i = 0; i < 16; i++) { const a = i * PI / 8 + d, x = s.x + sin(a) * d, z = s.z + cos(a) * d; yield; const t = Math.abs(H(x + 1.5, z) - H(x - 1.5, z)) + Math.abs(H(x, z + 1.5) - H(x, z - 1.5)); if (t < 1.6 && env.free(x, z, 1.5) && !spots.some(q => Math.hypot(q.x - x, q.z - z) < 3.6)) spots.push({ x, z, a, d, t }); }
  spots.sort((p, q) => p.d + p.t * 6 - q.d - q.t * 6); const take = () => spots.shift(), b = take(); if (!b) return;
  panel(out, b.x, H(b.x, b.z), b.z, b.a, 1.7, .55 + s.to.length * .19, .8, [[s.name, .13], ...s.to.map(([n, d]) => [`${n} ${d.toFixed(1)}km`, .13, [.15, .2, .17]])], { edge: [.36, .265, .19], roof: true }); yield;
  for (let i = 0; i < 4; i++) { // tables with fixed benches, levelled on their feet
    const p = take(); if (!p) return; const y = max(H(p.x - .8, p.z), H(p.x + .8, p.z), H(p.x, p.z)) + .02, w = tint(WOOD, .9 + .2 * hash(i, 1, 3)); far.at(p.x, y, p.z, p.a);
    for (const k of [-.27, 0, .27]) far.box(0, .7, k, 1.7, .05, .24, w); for (const e of [-1, 1]) { far.box(0, .4, e * .72, 1.7, .05, .28, w); far.box(e * .6, -.4, 0, .1, 1.1, .1, tint(w, .8)).box(e * .6, .3, 0, .08, .08, 1.5, tint(w, .8)); } out.solid(p.x, p.z, .75, y + .75); yield;
  }
  const w = take(); if (w) { const y = H(w.x, w.z); near.at(w.x, y, w.z, w.a); far.at(w.x, y, w.z, w.a).box(0, -.4, 0, 1.5, .95, .8, STONE).box(0, .55, 0, 1.1, .02, .45, [.3, .42, .46]).box(0, .3, -.45, 1.5, .9, .14, tint(STONE, .95)); near.bar([0, .95, -.4], [0, .92, -.12], .025, .025, 6, STEEL, 1); out.text('식수', w.x - sin(w.a) * .375, w.z - cos(w.a) * .375, sin(w.a), cos(w.a), .14, y + 1, .13, [.15, .35, .6]); out.solid(w.x, w.z, .6, y + 1); yield; }
  const v = take(); if (v) { const y = H(v.x, v.z); for (const u of [-.55, .55]) { far.at(v.x + cos(0) * u * 2, y, v.z, 0); far.quad([-.5, .55, .35], [.5, .55, .35], [.5, 1.45, -.35], [-.5, 1.45, -.35], [.09, .12, .22]).quad([.5, .55, .35], [-.5, .55, .35], [-.5, 1.45, -.35], [.5, 1.45, -.35], STEEL); for (const e of [-.42, .42]) far.bar([e, -.3, -.3], [e, 1.4, -.33], .03, .03, 4, STEEL).bar([e, -.3, .3], [e, .58, .33], .03, .03, 4, STEEL); } out.solid(v.x, v.z, .9, y + 1.4); }
}
