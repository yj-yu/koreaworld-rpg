// South gate Yeonghwaru of the Eonyang town wall with its half-round outer wall.
// Published (encykorea.aks.ac.kr E0036174): square plan on flat ground, wall about 6 m
// wide and up to 4.5 m high, half-round barbicans standing 10.3 m out with a 4.5 m
// opening, passage about 3.5 m, bastions 7 to 8 m wide and 8 to 9.7 m long beside the gates.
// The outline follows aerial views (Esri World Imagery, viewed only): a low restored face with
// a turfed bank behind on both sides, the south road through a gap east of the gate, and the
// large half-round outer wall open on its east side. Estimated: heights, stone sizes,
// pavilion of three by two bays. Frame: x along the wall, +z outside.
import { createLeveled, addBox } from '../leveled-kit.mjs';
import { C, place, at, boxPts, tone } from './hanok.mjs';
import { STONE, CAP, TURF, facing, face, parapet, pavilion } from './rampart.mjs';

export const F = { ry: 0 };
const T = 4.5, HW = 3.6; // walk height, front line of the gate
/** Low wall runs: x0, z0, x1, z1 of the front line, top, outside ground, turf end inside. */
export const RUNS = [[-63, 1.9, -36, 2.7, 1.3, -.7, .1], [-36, 2.7, -8.2, HW, 1.6, -.9, .1], [8.8, HW, 18.4, HW, 2.4, -.2, .9], [30, HW, 52, 3.2, 1.9, .1, .8], [52, 3.2, 76, 2.4, 1.6, -.1, 0]];
const AR = { cx: 4.4, cz: 13, out: 14, inn: 7.4 };
/** Ring stations: straight west arm, half circle, short east end next to the road. */
const ring = r => [[AR.cx - r, HW], [AR.cx - r, 8.4], ...Array.from({ length: 13 }, (_, i) => { const a = Math.PI * (1 - i / 12); return [AR.cx + Math.cos(a) * r, AR.cz + Math.sin(a) * r]; })];

export function eonyang() {
  const L = createLeveled({ flat: true, matte: { rough: .9, metal: 0 }, seed: 14 });
  place(L, F, L => {
    const { b, d } = L;
    RUNS.forEach(([x0, z0, x1, z1, top, g, gi], i) => {
      const e = facing([x0, z0], [x1, z1], [(x0 + x1) / 2, 60]);
      face(b, e, g - .2, top, { seed: 20 + i, base: .7, course: .5, foot: 1.3, lean: .15 });
      // Capstones along the edge, then turf falling to the ground inside.
      const n = Math.round((x1 - x0) / 2.4), up = [0, 1, 0], zz = x => z0 + (z1 - z0) * (x - x0) / (x1 - x0);
      for (let k = 0; k < n; k++) { const u = x0 + (x1 - x0) * k / n, v = x0 + (x1 - x0) * (k + 1) / n; b.pushQuad(0, [u, top, zz(u) - .9], [v, top, zz(v) - .9], [v, top, zz(v) + .02], [u, top, zz(u) + .02], tone(CAP, .92 + .16 * ((k * 7 + i * 3) % 5) / 5), up); }
      b.pushQuad(0, [x0, top, z0 - .9], [x1, top, z1 - .9], [x1, gi - .5, z1 - 7.6], [x0, gi - .5, z0 - 7.6], TURF, [0, 1, -.15]);
      for (const [x, z, k] of [[x0, z0, -1], [x1, z1, 1]]) { b.pushTri(0, [x, top, z], [x, -1.6, z], [x, gi - .5, z - 7.6], tone(STONE, .88), [k, 0, 0]); b.pushTri(0, [x, -1.6, z], [x, -1.6, z - 7.6], [x, gi - .5, z - 7.6], tone(STONE, .8), [k, 0, 0]); }
    });
    // Gate block with a square-headed passage 3.5 m wide.
    const W = 1.75, H = 3.55, X = 8.2, Zi = -5;
    for (const [z, to] of [[HW, 50], [Zi, -50]]) for (const s of [-1, 1]) { const e = facing(s < 0 ? [-X, z] : [W, z], s < 0 ? [-W, z] : [X, z], [0, to]); face(b, e, -.4, T, { seed: 40 + s + to, course: .55, len: 1.05, base: .95, lean: 0 }); }
    for (const s of [-1, 1]) { const e = facing([s * W, Zi], [s * W, HW], [0, 0]); face(b, e, -.3, T, { seed: 60 + s, course: .75, len: 1.5, base: .9, lean: 0 }); b.pushQuad(0, [s * X, -2, Zi], [s * X, -2, HW], [s * X, T, HW], [s * X, T, Zi], tone(STONE, .85), [s, 0, 0]); }
    for (let i = 0; i < 7; i++) { const z = Zi + .05 + i * 1.23; addBox(b, -W - .3, W + .3, H, H + .5, z, z + 1.1, i % 2 ? 0x6e513b : 0x775941, 0, { bottom: true }); }
    addBox(b, -W, W, H + .5, T, Zi, HW, tone(STONE, .95), 0, { bottom: true });
    addBox(b, -X, X, T - .02, T + .22, Zi - .12, HW + .12, CAP); addBox(b, -W, W, -1.4, .1, Zi - .8, HW + .8, 0x9a9387);
    for (let i = 1; i < 8; i++) d.pushQuad(0, [-W, .11, Zi - .8 + i * 1.28], [W, .11, Zi - .8 + i * 1.28], [W, .11, Zi - .76 + i * 1.28], [-W, .11, Zi - .76 + i * 1.28], C.joint, [0, 1, 0]);
    // Plank doors with iron straps, folded open.
    for (const s of [-1, 1]) { const x = s * 1.62; addBox(b, x - .07, x + .07, .12, H - .1, -.6, 1.05, 0x5b4434); for (const y of [.6, 1.5, 2.5]) { d.pushQuad(0, [x - s * .08, y, -.6], [x - s * .08, y, 1.05], [x - s * .08, y + .16, 1.05], [x - s * .08, y + .16, -.6], 0x2d2c2a, [-s, 0, 0]); } for (const z of [-.2, .2, .6]) d.pushQuad(0, [x - s * .075, .12, z], [x - s * .075, .12, z + .025], [x - s * .075, H - .1, z + .025], [x - s * .075, H - .1, z], 0x3d2d22, [-s, 0, 0]); addBox(b, s * 1.75 - .16, s * 1.75 + .16, .1, H, 1.05, 1.35, 0x6a4c37); }
    // Pavilion on the gate, its parapet front and sides.
    place(L, { z: -.7 }, L => pavilion(L, { xs: [-6.1, -2.1, 2.1, 6.1], zs: [-2.9, 0, 2.9], y: T + .22, h: 3.1, X: 8.3, Z: 5.1, rise: 3.3, rail: true }));
    parapet(L, facing([-X, HW], [X, HW], [0, 50]), T + .2, { step: 2, h: .8 });
    for (const s of [-1, 1]) parapet(L, facing([s * X, Zi], [s * X, HW], [s * 50, 0]), T + .2, { step: 2.2, h: .8 });
    // Stairs up the inside at the east end.
    for (let i = 0; i < 9; i++) addBox(b, 8.2 + i * .5, 8.7 + i * .5, -.5, T + .1 - (i + 1) * .4, Zi + .2, Zi + 2, i % 2 ? CAP : tone(CAP, .93));
    // Outer wall: west arm, half circle, open on the east between its end and the gate wall.
    const O = ring(AR.out), I = ring(AR.inn), top = T - .7;
    for (let i = 0; i < O.length - 1; i++) {
      const p = O[i], q = O[i + 1], r = I[i + 1], s = I[i], mo = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], mi = [(r[0] + s[0]) / 2, (r[1] + s[1]) / 2], eo = facing(p, q, [2 * mo[0] - mi[0], 2 * mo[1] - mi[1]]), ei = facing(s, r, [2 * mi[0] - mo[0], 2 * mi[1] - mo[1]]);
      face(b, eo, -1.5, top, { seed: 80 + i, len: 1.7, course: .75, foot: 1.6, lean: .2 }); face(b, ei, -1.2, top, { seed: 100 + i, course: .85, len: 1.7, base: 0, foot: 1, lean: 0 }); parapet(L, eo, top, { step: 3.6, seed: 50 + i, h: .9 });
      b.pushQuad(0, [p[0], top, p[1]], [q[0], top, q[1]], [r[0], top, r[1]], [s[0], top, s[1]], i % 2 ? 0xb0a48f : 0xaa9e8a, [0, 1, 0]);
    }
    face(b, facing(O.at(-1), I.at(-1), [12, 0]), -1.4, top, { seed: 130, course: .6, len: 1.2, base: 1, lean: 0 });
    b.pushQuad(0, [O[0][0], -1.5, HW], [X * -1, -1.5, HW], [-X, top, HW], [O[0][0], top, HW], tone(STONE, .85), [0, 0, -1]);
  });
  const box = (x0, x1, z0, z1, h) => ({ pts: boxPts(F, x0, x1, z0, z1), h }), O = ring(AR.out), I = ring(AR.inn), k = [0, 1, 3, 5, 7, 9, 11, 13, 14];
  return { L, coll: [box(-8.2, -1.8, -5, HW, 5.6), box(1.8, 8.8, -5, HW, 5.6), ...RUNS.map(r => box(r[0], r[2], Math.min(r[1], r[3]) - .9, Math.max(r[1], r[3]), r[4])), ...k.slice(1).map((v, i) => ({ pts: [O[k[i]], O[v], I[v], I[k[i]]].map(p => at(F, p)), h: 4.7 }))], poly: [[-64, -6], [77, -5], [77, 4], [19, 5], [19, 16], [14.5, 24], [5, 28], [-5, 24], [-10.5, 15], [-10.5, 5], [-64, 3]].map(p => at(F, p)) };
}
