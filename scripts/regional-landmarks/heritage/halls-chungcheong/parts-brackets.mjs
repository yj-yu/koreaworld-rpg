// Bracket sets between the columns and the roof (dapo): tongues running out of the wall, cross arms on every step, small bearing
// blocks. Local frame of a set: x along the wall, z out of it, y 0 on the plate beam.
const { sin, cos } = Math;

// Side view of a tongue as [z, y] shares of its reach and height. up: a hooked tongue that rises, down: one that droops
// (older halls), blunt: a cut beam end, bud: a rising tongue that carries a lotus bud.
const TONGUE = {
  up: [[0, 0], [.62, 0], [.84, .12], [1, .62], [1.06, 1.3], [.93, .98], [.8, .9], [0, .9]],
  down: [[0, 0], [.55, .02], [.8, -.16], [1.04, -.62], [.98, -.1], [.84, .62], [.72, .9], [0, .9]],
  blunt: [[0, 0], [.8, 0], [.92, .3], [.92, .9], [0, .9]],
};
TONGUE.bud = TONGUE.up;
TONGUE.upFar = TONGUE.budFar = [[0, 0], [.75, 0], [1.05, 1.15], [0, .9]];
TONGUE.downFar = [[0, 0], [1.03, -.55], [.8, .85], [0, .9]];

function plate(k, prof, z1, h, y, t, side, edge) { // flat cut-out: two sides, the underside and the tip
  const P = prof.map(([a, c]) => [a * z1, y + c * h]), n = P.length;
  for (const s of [-1, 1]) {
    const q = P.map(([z, v]) => [s * t / 2, v, z]);
    // Two parts, so that the hook stays hollow.
    const A = n < 8 ? q : [q[0], q[1], q[2], q[6], q[7]], B = n < 8 ? [] : q.slice(2, 7);
    k.poly(s > 0 ? A.reverse() : A, side); if (B.length > 2) k.poly(s > 0 ? B.reverse() : B, side);
  }
  for (const [i, j] of n < 8 ? [[0, 1], [1, 2]] : [[0, 2], [2, 3], [3, 4]]) { const [a, c] = [P[i], P[j]]; k.poly([[-t / 2, a[1], a[0]], [t / 2, a[1], a[0]], [t / 2, c[1], c[0]], [-t / 2, c[1], c[0]]], edge); }
}
// Arm along the wall with its lower corners cut away, seen from the front and from below.
function arm(k, half, y, h, z, t, hex, under, fine) {
  const a = half, c = half * .72, f = z + t / 2, r = z - t / 2;
  if (!fine) { k.poly([[-c, y, f], [c, y, f], [a, y + h, f], [-a, y + h, f]], hex); k.poly([[-c, y, r], [c, y, r], [c, y, f], [-c, y, f]], under); return; }
  k.poly([[-a, y + h * .45, f], [-c, y, f], [c, y, f], [a, y + h * .45, f], [a, y + h, f], [-a, y + h, f]], hex);
  k.poly([[-c, y, r], [c, y, r], [c, y, f], [-c, y, f]], under);
  for (const s of [-1, 1]) { const q = [[s * c, y, r], [s * a, y + h * .45, r], [s * a, y + h * .45, f], [s * c, y, f]]; k.poly(s > 0 ? q : q.reverse(), under); }
}
const block = (k, x, y, z, w, h, hex) => k.poly([[x - w * .36, y, z + w * .36], [x + w * .36, y, z + w * .36], [x + w / 2, y + h, z + w / 2], [x - w / 2, y + h, z + w / 2]], hex);

/** One set. steps: reach outwards in steps of `out`, rise `h` a step. tongues: names for each step from the bottom. fine adds the blocks. */
export function bracketSet(k, p, { steps = 2, out = .28, h = .29, tongues = ['up', 'up', 'blunt'], fine = true, turn = 1, half = .4 } = {}) {
  k.box(-.19, .19, 0, .17, -.05, .2, p.arms[1], { skip: fine ? 'nt' : 'ntewb' });
  for (let i = 0; i <= steps; i++) {
    const y = .16 + i * h, z = out * i, kind = tongues[Math.min(i, tongues.length - 1)], shape = fine || kind === 'blunt' ? kind : kind + 'Far', reach = (z + (kind === 'blunt' ? .3 : .46)) * turn;
    plate(k, TONGUE[shape], reach, h * .72, y, .115, k.v(p.tongue[i % p.tongue.length], .08), p.lip);
    if (kind === 'bud' && fine) for (const s of [-1, 1]) k.poly(s > 0 ? [[.07, y + h * .7, reach * .86], [.07, y + h * 1.05, reach * .74], [.07, y + h * 1.3, reach * .9], [.07, y + h * .95, reach * 1.02]] : [[-.07, y + h * .7, reach * .86], [-.07, y + h * .95, reach * 1.02], [-.07, y + h * 1.3, reach * .9], [-.07, y + h * 1.05, reach * .74]], p.bud ?? '#c4685a');
    const a = half * (.82 + .22 * (i % 2));
    arm(k, a, y + .02, h * .62, z, .11, k.v(p.arms[i % p.arms.length], .08), p.under, fine);
    if (fine) for (const u of [-a * .84, a * .84]) block(k, u, y + h * .64, z, .16, h * .34, p.block);
  }
}
// Reach and height of the outermost purlin over a set.
export const setSize = ({ steps = 2, out = .28, h = .29 } = {}) => ({ reach: out * steps, high: .16 + (steps + 1) * h });

/** Painted seated figure with a halo, for the panels between the sets. */
export function paintedBuddha(k, y, s, z) {
  const disc = (cx, cy, rx, ry, d, hex, n = 8) => k.poly(Array.from({ length: n }, (_, i) => [cx + rx * cos(i / n * 2 * Math.PI), cy + ry * sin(i / n * 2 * Math.PI), z + d]), hex);
  disc(0, y + s * .45, s * .46, s * .52, 0, '#c7a24a'); disc(0, y + s * .42, s * .38, s * .43, .008, '#3f6d58'); disc(0, y + s * .28, s * .32, s * .22, .016, '#a5432f'); disc(0, y + s * .62, s * .14, s * .16, .022, '#d8b678', 6);
}
