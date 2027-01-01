// The water of a mainland waterfall and the ice it turns into: one mesh of a sheet down the rock, spray at the foot and the pool. The shader knows two shapes of the
// sheet, narrow for water and wide for ice, and goes from one to the other with the frost. ESTIMATED: how water parts, how ice grows, all colours.
import { hash } from './kit.js';
import { pool } from './falls-rock.js';

const { min, max, cos, sin, PI, abs } = Math;
const ACROSS = 16;
export const [SHEET, SPRAY, POOL] = [0, 1, 2];
/** Width of the ice in metres */
export const iceWidth = (fall, made) => min(made.half * 1.1, fall.w * 2.4 + made.height * .17);

/** { P: place as ice, N: place as water, F: metres across, share of the drop, kind, metres of drop }. Round ox, oz */
export function sheet(w, made, fall, H, ox, oz) {
  const out = { P: [], N: [], F: [], I: [] };
  const put = (ice, water, f) => {
    out.P.push(ice[0] - ox, ice[1], ice[2] - oz);
    out.N.push(water[0] - ox, water[1], water[2] - oz);
    out.F.push(...f);
    return out.F.length / 4 - 1;
  };
  const down = max(18, min(46, Math.round(made.height / 3)));
  const wide = iceWidth(fall, made);
  for (let j = 0; j <= down; j++) {
    const t = j / down;
    const over = w.lean(min(1, t + 1.6 / down)) - w.lean(t); // it does not cut the corner of a ledge
    for (let i = 0; i <= ACROSS; i++) {
      const u = i / ACROSS * 2 - 1;
      // pillars of ice stand out, more towards the foot
      const pillar = hash(i, Math.floor(j / 6), 71);
      const thick = (.5 + 1.2 * pillar) * (.5 + .5 * t) * min(1.6, .5 + made.height * .02) * (1 - abs(u) ** 4 * .7);
      const ci = u * wide / 2 * (.72 + .28 * t);
      const cw = u * fall.w / 2 * (.8 + .35 * t);
      put(w.at(ci, t, over + .7 + thick), w.at(cw, t, over + .75 + .25 * hash(i, j, 72)), [cw, t, SHEET, made.height]);
    }
  }
  const n = ACROSS + 1;
  for (let j = 0; j < down; j++) {
    for (let i = 0; i < ACROSS; i++) {
      const a = j * n + i;
      out.I.push(a, a + n, a + 1, a + 1, a + n, a + n + 1);
    }
  }
  // pool: a disc whose rim is ragged
  const r = pool(made);
  const s = w.reach(0) + w.lean(1) + r * .55;
  const level = H(...w.place(s, 0)) + .25;
  const disc = (c, along, k) => {
    const [x, z] = w.place(s + along, c);
    const y = min(level, H(x, z) + .25); // on a slope the lower rim runs off
    return put([x, y, z], [x, y, z], [k, 1, POOL, r]);
  };
  const middle = disc(0, 0, 0);
  const rim = 20;
  for (let k = 0; k < rim; k++) {
    const a = k * 2 * PI / rim;
    const q = r * (.86 + .22 * hash(k, 1, 73));
    disc(sin(a) * q, cos(a) * q, 1);
  }
  for (let k = 0; k < rim; k++) out.I.push(middle, middle + 1 + k, middle + 1 + (k + 1) % rim);
  // spray: upright cards before the foot
  for (let k = 0; k < 7; k++) {
    const c = (k / 6 - .5) * fall.w * 1.8;
    const size = 1.2 + made.height * .035 * (.7 + .6 * hash(k, 1, 74));
    const o = out.F.length / 4;
    for (const [a, y] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) {
      const [x, z] = w.place(w.reach(0) + w.lean(1) + 1 + 1.5 * hash(k, 2, 74), c + a * size);
      put([x, level + y * size * 1.5, z], [x, level + y * size * 1.5, z], [a, y, SPRAY, k / 7]);
    }
    out.I.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return out;
}

export const HEAD = `
attribute vec3 aFwN; attribute vec4 aFw; // place as water; metres across, share of the drop, kind, metres of drop
uniform float uFwIce; varying vec4 vFw; varying vec3 vFwAt;
`;
export const PLACE = `
float fwWide = smoothstep(.05, .75, uFwIce); vec3 transformed = aFw.z < .5 ? mix(aFwN, position, fwWide) : position; vFw = aFw; vFwAt = transformed;
`;
export const PAINT_HEAD = `
uniform float uFwIce, uFwFlow, uFwTime; uniform vec3 uFwFill; varying vec4 vFw; varying vec3 vFwAt;
float fwH(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.3); }
float fwN(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(fwH(i), fwH(i + vec2(1., 0.)), f.x), mix(fwH(i + vec2(0., 1.)), fwH(i + 1.), f.x), f.y); }
vec4 fwPaint(float wide) {
  float x = vFw.x, t = vFw.y, h = vFw.w;
  if (vFw.z < .5) {
    float metres = t * h, edge = 1. - abs(x) / (wide * .5 * (.8 + .35 * t));
    // water: what left the lip together stays together and is drawn out
    float drop = sqrt(.204 * mod(metres, 26.) + .02), v = (drop - uFwTime) * 5., wob = .2 * sin(x * 3. + v) * drop;
    float body = fwN(vec2((x + wob) * .9 + 3., v * .22)), thread = fwN(vec2((x + wob) * 3.6, v * .7 + body * 2.)), fine = fwN(vec2(x * 13., v * 1.7)), d = .5 * body + .32 * thread + .18 * fine;
    float lack = mix(.40, .02, clamp(uFwFlow, 0., 1.)), a = smoothstep(.27 + lack, .56 + lack, d + .10 * edge) * smoothstep(-.03, .22, edge) * .95; vec3 water = vec3(.74, .80, .82) * (.62 + .5 * (.45 * thread + .55 * fine));
    if (uFwIce < .02) return vec4(water, a);
    // ice grows from the sides and the foot, last where most water runs
    float bend = .5 * fwN(vec2(x * .4, metres * .16)), flute = fwN(vec2((x + bend) * 1.5 + 7., metres * .045)), rib = fwN(vec2((x + bend) * 5.5, metres * .10 + 3.)), hang = fwN(vec2((x + bend) * 13., metres * .22 + 4.)), side = 1. - clamp(edge, 0., 1.);
    float grown = uFwIce * 1.55 - .55 * (1. - side) * (1. - uFwIce) - .35 * flute - .12 * hang * (1. - t), ice = smoothstep(.02, .10, grown) * smoothstep(-.02, .12, edge + .34 * (rib - .5) + .04);
    vec3 cold = mix(vec3(.34, .47, .53), vec3(.70, .76, .78), .5 * flute + .5 * rib); cold *= .80 + .34 * hang; // pillars and icicles, blue where they are thick
    cold = mix(cold, vec3(.84, .86, .87), .75 * smoothstep(.62, .8, fwN(vec2(x * .7, metres * .33 + 20.)))); cold = mix(cold, vec3(.46, .42, .32), .25 * smoothstep(.62, .85, fwN(vec2(x * .8, metres * .05 + 9.)))); // rime on the ledges, a stain of earth
    return vec4(mix(water, cold, ice), max(a * (1. - .95 * smoothstep(.8, 1., uFwIce)), ice));
  }
  if (vFw.z < 1.5) { // spray
    float r = length(vec2(x, t * 1.5 - .5)), n = fwN(vec2(x * 1.6 + h * 40., t * 2.4 - uFwTime * .7)) * .6 + fwN(vec2(x * 4., t * 6. - uFwTime * 1.6 + h * 90.)) * .4;
    return vec4(vec3(.80, .84, .85), smoothstep(1., .1, r) * smoothstep(.25, .85, n) * .42 * clamp(uFwFlow, 0., 1.) * (1. - uFwIce));
  }
  float rim = smoothstep(1., .82, x), foam = fwN(vFwAt.xz * 1.4 + uFwTime * .3) * .6 + fwN(vFwAt.xz * 4.3 - uFwTime * .5) * .4; // pool: dark and green, white where the water comes down
  vec3 deep = mix(vec3(.035, .075, .065), vec3(.72, .78, .79), smoothstep(.45 + .5 * x, .95 + .3 * x, foam + .35 * uFwFlow) * (1. - uFwIce)); vec3 lid = mix(vec3(.52, .60, .64), vec3(.76, .79, .81), foam);
  return vec4(mix(deep, lid, smoothstep(.25, .7, uFwIce)), rim * .94);
}
`;
