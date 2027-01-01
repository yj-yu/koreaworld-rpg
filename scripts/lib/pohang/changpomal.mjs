// Changpomal lighthouse, Yeongdeok (rebuilt 2006). Published: round white concrete tower,
// 12 m to the gallery, red round lantern as the rising sun, a giant snow crab claw in
// bronze that looks bluish by day wrapped around it, open gallery for visitors.
// Estimated: claw path and size, terrace, door, windows, overall 21 m.
import { lathe, surface, tube, railing, GLASS, GLOW, addBox } from '../leveled-kit.mjs';
import { createLeveled, add, unit, cross, spline, lerp, post, rbox, fence } from './common.mjs';

const WHITE = 0xdad8d1, SHADE = 0xc3c1ba, SHELL = 0x73868b, RIDGE = 0x927f58, TEETH = 0xb9b49c;
/** Shell body along points with radii [half width, half thickness]; width lies along the tower face. */
function shell(b, pts, rad, sides, hex, wobble = 0) {
  const n = pts.length - 1, P = (i, a) => {
    const p = pts[i], t = unit(add(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)], -1));
    const o = unit([p[0], 0, p[2]]), w = unit(cross(t, o)), q = unit(cross(w, t)), [rw, rt] = rad(i / n);
    const k = 1 + wobble * Math.sin(i * 2.1 + a * 3), c = Math.cos(a) * rw * k, s = Math.sin(a) * rt * k;
    return p.map((v, m) => v + w[m] * c + q[m] * s);
  };
  surface(b, (u, v) => { const f = v * n, i = Math.min(n - 1, f | 0), A = P(i, u * Math.PI * 2), B = P(i + 1, u * Math.PI * 2); return A.map((x, m) => lerp(x, B[m], f - i)); }, sides, n, hex);
}
const cyl = (deg, r, y) => [Math.cos(deg * Math.PI / 180) * r, y, Math.sin(deg * Math.PI / 180) * r];

export function build() {
  const L = createLeveled({ matte: { rough: .55, metal: .12 }, emissive: [1, .2, .1] }), { b, d } = L;
  // Terrace with a stepped edge and foundation for the slope.
  lathe(b, 0, 0, [[7, -9], [6.6, .15]], SHADE, { sides: 32 });
  lathe(b, 0, 0, [[6.6, .15], [6.2, .15], [6.2, .3], [2, .3]], 0xb9b4a8, { sides: 32 });
  for (let i = 0; i < 16; i++) { const a = i / 16 * 360; d.pushQuad(0, cyl(a - .3, 2.6, .312), cyl(a - .15, 6.1, .312), cyl(a + .15, 6.1, .312), cyl(a + .3, 2.6, .312), 0x928d82, [0, 1, 0]); }
  lathe(d, 0, 0, [[4.42, .312], [4.36, .312]], 0x928d82, { sides: 32 });
  // Tower: flared foot, shaft, corbelled gallery, red lantern.
  lathe(b, 0, 0, [[2.75, .3], [2.75, .9], [2.45, 1.15], [2.05, 2.4], [1.82, 5], [1.7, 10.2]], WHITE, { sides: 28 });
  lathe(b, 0, 0, [[1.7, 10.2], [1.85, 10.7], [2.55, 11.3], [2.7, 11.5], [2.7, 11.85], [1.2, 11.86]], WHITE, { sides: 28 });
  lathe(b, 0, 0, [[1.25, 11.86], [1.25, 13.2], [1.55, 13.3], [1.55, 13.5], [1.1, 13.55]], WHITE, { sides: 24 });
  for (let i = 0; i < 24; i++) post(d, cyl(i * 15, 2.55, 11.85), 1.1, .022, 0xd5d7d6);
  for (const [h, r, k] of [[1.12, .045, b], [.75, .02, d], [.4, .02, d]]) tube(k, Array.from({ length: 24 }, (_, i) => cyl(i * 15, 2.55, 11.85 + h)), r, 0xd5d7d6, { sides: 4, closed: true });
  // The sun: a red ball lantern with thin glazing bars.
  const Y = 15.05, R = 1.62;
  surface(b, (u, v) => { const a = u * Math.PI * 2, e = (v - .5) * Math.PI * .998, c = Math.cos(e) * R; return [Math.cos(a) * c, Y + Math.sin(e) * R, -Math.sin(a) * c]; }, 24, 12, 0xc4311f, GLOW);
  for (let k = 0; k < 8; k++) tube(d, Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + i / 12 * Math.PI, c = Math.cos(a) * (R + .02); return [Math.cos(k * Math.PI / 4) * c, Y + Math.sin(a) * (R + .02), Math.sin(k * Math.PI / 4) * c]; }), .03, 0x8f2417, { sides: 4 });
  for (const y of [-.8, 0, .8]) lathe(d, 0, 0, [[Math.sqrt(R * R - y * y) + .03, Y + y - .04], [Math.sqrt(R * R - y * y) + .03, Y + y + .04]], 0x8f2417, { sides: 24 });
  lathe(b, 0, 0, [[.16, Y + R - .05], [.1, Y + R + .3], [.03, Y + R + 1.3]], 0xd5d7d6, { sides: 8 });
  // Door on the land side (west), slit windows up the shaft.
  const slot = (deg, y0, y1, w, r0, hex, bucket, o = .05) => {
    const a = w / r0 * 90 / Math.PI, r = y => (y < 2.4 ? lerp(2.45, 2.05, (y - 1.15) / 1.25) : y < 5 ? lerp(2.05, 1.82, (y - 2.4) / 2.6) : lerp(1.82, 1.7, (y - 5) / 5.2)) + o;
    b.pushQuad(bucket, cyl(deg - a, r(y0), y0), cyl(deg - a, r(y1), y1), cyl(deg + a, r(y1), y1), cyl(deg + a, r(y0), y0), hex);
  };
  rbox(b, -2.45, 0, Math.PI / 2, 1.7, .9, .3, 2.9, WHITE); rbox(b, -2.5, 0, Math.PI / 2, 2, 1.3, 2.9, 3.08, SHADE);
  b.pushQuad(0, [-2.92, .32, -.5], [-2.92, 2.5, -.5], [-2.92, 2.5, .5], [-2.92, .32, .5], 0x5d6a70);
  d.pushQuad(GLASS, [-2.94, 1.5, -.25], [-2.94, 2.2, -.25], [-2.94, 2.2, .25], [-2.94, 1.5, .25], 0x34444e);
  addBox(d, -3, -2.93, 1.2, 1.4, .32, .38, 0xb0a98c);
  for (const [a, y] of [[180, 4.6], [95, 6], [270, 7], [180, 8.6]]) { slot(a, y - .08, y + 1.08, .62, 1.8, SHADE, 0, .03); slot(a, y, y + 1, .44, 1.8, 0x33434c, GLASS, .05); }
  // Crab leg: three segments climbing around the tower, with swollen joints.
  const path = (list, per = 5) => spline(list, per).map(([a, r, y]) => cyl(a, r, y));
  const body = u => .62 + .38 * Math.sin(Math.PI * Math.min(1, u * 1.05));
  const seg = (list, w, t, per) => shell(b, path(list, per), u => [w * body(u), t * body(u)], 12, (u, v) => (u > .18 && u < .32 ? RIDGE : SHELL));
  seg([[-152, 4.15, -.5], [-128, 3.5, 1.4], [-100, 2.95, 3]], .85, .62);
  seg([[-104, 2.95, 2.8], [-75, 2.75, 4.4], [-42, 2.7, 5.9]], .95, .6, 6);
  seg([[-46, 2.7, 5.6], [-33, 2.75, 6.4], [-20, 2.85, 7.3]], 1.1, .7);
  // Palm, then the fixed finger and the moving finger around the sun.
  shell(b, path([[-26, 2.8, 6.8], [-12, 3, 8.4], [2, 3.25, 10.4], [10, 3.45, 12.4]], 5), u => { const k = u > .985 ? .04 : Math.sin(Math.PI * (.14 + .72 * u)); return [1.75 * k, .8 * k]; }, 16, (u, v) => (u > .2 && u < .3 ? RIDGE : SHELL));
  const finger = (list, w) => { const p = path(list, 6); shell(b, p, u => { const k = Math.max(.05, w * (1 - u * .9) * Math.min(1, Math.sqrt(u * 5 + .002))); return [k, k * .72]; }, 12, (u, v) => (v > .8 ? RIDGE : SHELL)); return p; };
  const f1 = finger([[4, 3.35, 11.4], [-22, 3.35, 13.4], [-52, 3.15, 15.6], [-78, 2.5, 17.9], [-88, 1.35, 19.7]], 1.08);
  const f2 = finger([[14, 3.4, 11.6], [36, 3.35, 13.3], [58, 3.15, 15.1], [76, 2.6, 17], [84, 1.75, 18.6]], .92);
  // Blunt teeth on the inner edges, spines on the shell.
  for (const [f, to] of [[f1, [24, 3.1]], [f2, [-6, 3.1]]]) for (let i = 4; i < f.length - 4; i += 2) {
    const c = cyl(to[0], to[1], f[i][1] + 2.2), v = unit(add(c, f[i], -1)), w = lerp(.8, .22, i / f.length);
    const p = add(f[i], v, w * .85), q = add(f[i], v, w * .85 + .3);
    tube(i % 4 ? d : b, [p, q], t => lerp(.17, .03, t), TEETH, { sides: 5 });
  }
  for (const [a, r, y] of [[-88, 3.4, 4], [-66, 3.38, 5.1], [-48, 3.35, 6], [-30, 3.5, 7.3], [-10, 3.85, 9.2], [0, 4.05, 10.6], [-18, 3.75, 9.8], [8, 3.95, 9.4]]) { const p = cyl(a, r - .12, y); tube(d, [p, add(p, [...cyl(a, .26, .12)])], t => lerp(.12, .02, t), TEETH, { sides: 5 }); }
  // Terrace railing with a gap for the door path, red up lamps at the claw.
  const rail = Array.from({ length: 23 }, (_, i) => cyl(198 + i * 14.7, 6.3, .3));
  fence(b, d, rail, { hex: 0xb8bdbf, wires: 4 });
  for (const a of [-140, -80, -20, 40]) { const p = cyl(a, 4.9, .3); rbox(b, p[0], p[2], a * Math.PI / 180, .3, .4, .3, .55, 0x4a4f52); addBox(b, p[0] - .1, p[0] + .1, .55, .58, p[2] - .1, p[2] + .1, 0xe8a088, GLOW); }
  return L;
}
