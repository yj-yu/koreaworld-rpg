// Kkeomeok ("blackened") Bridge, Hwacheon, 1945: a deck of tarred timbers on steel girders, which braced steel trestles carry
// on concrete piers. x runs along the bridge, from the west bank (Hwacheon-eup) to the east bank (Gandong-myeon).
//   node scripts/regional-landmarks/heritage/works/hwacheon-kkeomeok-bridge.mjs
import { finishSite, rect } from '../../../lib/modern-kit.mjs';
import { Kit } from '../../gangwon/wonju-hanok.mjs';
import { KHS, extendSite, groundGrid, lerp, range } from './parts-site.mjs';
import { roundedPier } from './parts-masonry.mjs';
import { members } from './parts-steel.mjs';

const id = 'hwacheon-kkeomeok-bridge', lat = 38.10667, lon = 127.76354, ry = 0;
const L = 204.84, W = 4.5, X0 = -108.6, X1 = X0 + L, SPANS = 14, S = L / SPANS;
const RUST = '#6b3a30', RUST2 = '#553029', TAR = ['#4a443d', '#5c554c', '#39342f', '#6b645a', '#524b43'], CONCRETE = '#a89f8c';
const k = new Kit({ seed: 79110, rough: .92 }), g = groundGrid(lat, lon, ry, [-126, 126, -12, 12], 6);
const deck = x => lerp(9.75, 10.95, (x - X0) / L), under = x => deck(x) - .88; // top of the planks, foot of the girders
const bed = x => (x > -74 && x < -44 ? .6 : g(x, 0)), HZ = 1.45;

// ---- piers and trestles ----------------------------------------------------------------------------------------------
for (let i = 1; i < SPANS; i++) {
  const x = X0 + i * S, y = under(x), top = Math.max(y - 2.15, y - (y - bed(x)) * .45), low = bed(x) - 6, p = k.at(x, 0, Math.PI / 2);
  if (y - bed(x) < 1.6) { k.box(x - .9, x + .9, low, y, -2.3, 2.3, CONCRETE); continue; } // high ground of the east bank: a low sill
  const h = top - bed(x), at = f => bed(x) + h * f;
  roundedPier(p, 2.25, 1.12, [[low, 1.16, '#7d776a'], [bed(x) + .35, 1.16, '#8d8676']]);
  roundedPier(p, 2.25, 1.12, [[bed(x) + .3, 1.08, '#8b806c'], [at(.45), 1.03, CONCRETE], [at(.9), .985, '#b3aa97'], [top, .975, '#6f695e']]);
  if (h > 2.5) for (const z of [-1.1, -.3, .5, 1.1]) for (const s of [-1, 1]) { // dark runs of water on the broad faces
    const q = k.at(x + s * 1.165, z, s * Math.PI / 2), w = .12 + .3 * k.rng(), e = top - h * (.25 + .6 * k.rng());
    q.poly([[-w * .4, e, .02], [w * .4, e, .02], [w, top - .05, -.045], [-w, top - .05, -.045]], '#7b7262');
  }
  // two braced bents on each pier, tied along the bridge
  const T = y - .12, bent = [-.62, .62];
  for (const u of bent) {
    const X = x + u, z = HZ + .25;
    members(k, [[[X, top - .1, -z], [X, T, -HZ]], [[X, top - .1, z], [X, T, HZ]]], .2, RUST);
    members(k, [[[X, top + .15, -z], [X, T - .1, HZ]], [[X, top + .15, z], [X, T - .1, -HZ]]], .11, RUST2);
    members(k, [[[X, T, -HZ - .45], [X, T, HZ + .45]], [[X, top + .1, -z - .1], [X, top + .1, z + .1]]], .2, RUST);
  }
  for (const z of [-HZ, HZ]) members(k, [[[x - .62, top + .15, z * 1.1], [x + .62, T - .1, z]], [[x + .62, top + .15, z * 1.1], [x - .62, T - .1, z]]], .09, RUST2);
}

// ---- girders, sleepers, planks ----------------------------------------------------------------------------------------
for (let i = 0; i < SPANS; i++) {
  const a = X0 + i * S, c = a + S - .06, ya = under(a), yc = under(c);
  for (const z of [-HZ, 0, HZ]) {
    k.beam([a, ya + .23, z], [c, yc + .23, z], .1, .46, RUST, { ends: 'both' });
    if (z) for (const [d, h] of [[.03, .05], [.44, .05]]) k.beam([a, ya + d, z], [c, yc + d, z], .3, h, RUST2, { ends: '' });
  }
  members(k, range(3, j => [[a + S * j / 3, ya + .1, j % 2 ? HZ : -HZ], [a + S * (j + 1) / 3, yc + .1, j % 2 ? -HZ : HZ]]), .08, RUST2); // wind bracing
  for (const z of [-HZ, HZ]) for (let j = 1; j < 4; j++) { const x = a + S * j / 4; k.box(x - .03, x + .03, under(x) + .05, under(x) + .42, z + Math.sign(z) * .04, z + Math.sign(z) * .14, RUST2, { skip: z > 0 ? 'nbt' : 'sbt' }); }
}
for (let x = X0 + .3; x < X1; x += 1.3) { // squared sleepers of uneven length under the planks
  const e = () => W / 2 + .05 + k.rng() * .32, y = deck(x) - .3; k.box(x - .11, x + .11, y - .13, y + .17, -e(), e(), TAR[k.rng() * 5 | 0], { skip: 't' });
}
const slant = 1.15; // the squared deck timbers lie on the diagonal
for (let x = X0; x < X1 - .1; x += .4) {
  const P = (u, z) => { const X = Math.min(X1, Math.max(X0, u + z / W * slant * 2)); return [X, deck(X) - .1, z]; }, w = .37, c = k.v(TAR[k.rng() * 5 | 0], .14), z = W / 2;
  k.poly([P(x, z), P(x + w, z), P(x + w, -z), P(x, -z)], c);
}
for (const s of [-1, 1]) k.poly([[X0, deck(X0) - .14, s * W / 2], [X1, deck(X1) - .14, s * W / 2], [X1, deck(X1) - .14, -s * W / 2], [X0, deck(X0) - .14, -s * W / 2]], '#241f1b');
for (const side of [-1, 1]) for (let b = 0; b < 3; b++) for (let x = X0 + k.rng() * 2; x < X1 - 1;) { // wheel tracks of long boards, worn grey, some missing
  const l = Math.min(X1 - x, 4.5 + k.rng() * 5), z = side * .98 + (b - 1) * .34, y = u => deck(u) - .06;
  if (k.rng() > .06) k.beam([x, y(x), z], [x + l - .05, y(x + l), z], .31, .1, ['#8d857a', '#7a7268', '#9a9286', '#6a6259'][k.rng() * 4 | 0], { ends: 'both', under: false });
  x += l;
}
for (const s of [-1, 1]) for (let x = X0; x < X1 - .1; x += 5.121) k.beam([x + .05, deck(x) + .06, s * (W / 2 - .13)], [Math.min(X1, x + 5.07), deck(x + 5) + .06, s * (W / 2 - .13)], .24, .26, TAR[k.rng() * 5 | 0], { ends: 'both' });

// ---- abutments and the way up from the roads ----------------------------------------------------------------------------
const west = -112.4, yw = g(west, 0) + .12;
for (const [x0, x1] of [[X0 - .9, X0 + .5], [X1 - .5, X1 + .9]]) {
  const m = (x0 + x1) / 2; k.box(x0, x1, g(m, 0) - 4, under(m), -3, 3, '#9a917f', { skip: 'b' });
  const back = m < 0 ? x0 : x1 - .4; k.box(back, back + .4, under(m), deck(m) - .02, -3, 3, '#a59c8a');
}
k.poly([[west, yw, 2.6], [X0 - .5, deck(X0) - .02, 2.6], [X0 - .5, deck(X0) - .02, -2.6], [west, yw, -2.6]], '#8b8372');
for (const s of [1, -1]) { const q = [[west, yw - 4, s * 2.6], [X0 - .5, yw - 4, s * 2.6], [X0 - .5, deck(X0) - .02, s * 2.6], [west, yw, s * 2.6]]; k.poly(s > 0 ? q : q.reverse(), '#8f8776'); }
const east = X1 + 6, ye = Math.max(deck(X1), g(east, 0) + .1);
k.poly([[X1 + .5, deck(X1) - .02, 2.6], [east, ye, 2.6], [east, ye, -2.6], [X1 + .5, deck(X1) - .02, -2.6]], '#8b8372');
for (const s of [1, -1]) { const q = [[X1 + .5, 0, s * 2.6], [east, 0, s * 2.6], [east, ye, s * 2.6], [X1 + .5, deck(X1) - .02, s * 2.6]]; k.poly(s > 0 ? q : q.reverse(), '#8f8776'); }
k.poly([[east, 0, 2.6], [east, 0, -2.6], [east, ye, -2.6], [east, ye, 2.6]], '#8f8776');

const coll = range(SPANS - 1, i => { const x = X0 + (i + 1) * S; return [x - 1.2, x + 1.2, -2.4, 2.4, under(x) - 1]; }).filter(c => bed((c[0] + c[1]) / 2) + 1 < c[4]);
for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { // kerb logs, open below
  const a = X0 + L * i / 7, c = a + L / 7; coll.push({ pts: rect(a, c, s > 0 ? 2.05 : -2.3, s > 0 ? 2.3 : -2.05), h: deck(c) + .2, low: deck(a) - .5 });
}
const entry = await finishSite(k.b, {
  id, name: '화천 꺼먹다리', en: 'Kkeomeok Bridge, Hwacheon', gu: '화천', enGu: 'Hwacheon', lat, lon, ry, town: false, near: 1800, lines: true, maxTris: 18000, h: 11.3,
  footprint: rect(X0 - 1, X1 + 1, -3.2, 3.2), coll,
  notes: `Documented (${KHS}79|0001100000000|32; site panel text of the Academy of Korean Studies heritage wiki): built 1945, 204.84 m long and 4.5 m wide, reinforced concrete piers, steel frame above them, squared deck timbers laid diagonally and tarred. `
    + 'Estimated from the official photographs: 14 spans, rounded tapering piers, height of the piers and trestles, loose track boards, kerb logs. The map has no outline: the bridge runs straight across the river from the west bank road through the official point, on the raw ground, and the deck climbs 1.2 m to clear the east bank.',
});
const line = (deck(X1) - deck(X0)) / L;
extendSite(entry, { reference: { x: -98, z: 0, y: g(-98, 0) }, plat: [
  { pts: rect(X0 - .5, X1 + .5, -W / 2, W / 2), slope: [deck(X0), X0, 0, line, 0] },
  { pts: rect(west, X0 - .5, -2.6, 2.6), slope: [yw, west, 0, (deck(X0) - yw) / (X0 - .5 - west), 0] },
  { pts: rect(X1 + .5, east, -2.6, 2.6), slope: [deck(X1), X1 + .5, 0, (ye - deck(X1)) / (east - X1 - .5), 0] }] });
