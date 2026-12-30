// The two kilns that climb a slope: the one in chambers, humped like loaves in a row, for celadon, buncheong and white ware, and the long onggi kiln.
// Fire mouth at the lower end (+z), flue at the upper end, side holes above steps on the left, an open roof that climbs along. On flat ground the kiln lies on a bank of earth.
// Onggi kiln: 20 m long, 2 m wide and 1.8 m high inside, side holes every 30 to 40 cm (m.go.seoul.co.kr 2015-07-13). Chambers linked by holes: encykorea E0000156.
// Slope of old kilns 13 to 15 degrees (same article: Yongun-ri 13, Sansu-ri 15). ESTIMATED: size of the chambered kiln, roof, bank, thickness of the walls.
import { hash, mix, tint } from '../../nature/kit.js';
import { downhill, slope } from '../../heritage-kr/place.js';
import { stand } from '../../retreats/stand.js';
import { EARTH, POST } from '../shed.js';
import { KILNS, chamberHeat, glow, shine } from './firing.js';

const { PI, cos, max, sin } = Math;
const CLAY = [.62, .45, .32];
const BURNT = [.4, .27, .2];
const SOOT = [.09, .08, .07];
const TIN = [.38, .37, .36];
const SIDES = 8;

/** half: outer half width, high: outer height, long: from the mouth to the flue, climb: least rise per metre, box: length of the fire box */
export const SPEC = {
  kiln: { half: 1.35, high: 1.75, long: 10, climb: .23, box: 1.6, room: 7.5 },
  onggi: { half: 1.2, high: 2, long: 20, climb: .13, box: 2, room: 11.5 },
};

/** Places along the kiln, the mouth at the front: middle of chamber c (1 is the lowest) */
export const middleOf = (kind, c) => {
  const { long, box } = SPEC[kind];
  return long / 2 - box - (long - box) * (c - .5) / KILNS[kind].chambers;
};

/** Frame of a kiln with its floor line: turned so that it climbs the land where the land has a slope */
export function settle(env, out, piece, kind) {
  const { half, long, climb, room } = SPEC[kind];
  const sloping = slope(env, piece.x, piece.z, long / 2) > .05 * long;
  const h = stand(env, out, sloping ? { ...piece, yaw: downhill(env, piece.x, piece.z, long / 2) } : piece, { half: [half + 1.4, long / 2], fall: .45 * long, move: false });
  if (!h) return null;
  const z0 = long / 2;
  const foot = max(...[-1, 0, 1].map(e => h.ground(e * half, z0)));
  const rise = max(climb, ...[-1, 0, 1].map(e => (h.ground(e * half, -z0) - foot) / long));
  piece.spot = { x: h.x, y: h.y, z: h.z, yaw: h.yaw, point: h.point, floor: v => foot + rise * (z0 - v), room };
  return { ...h, floor: piece.spot.floor };
}

/** The clay skin: slices along the kiln, each a half round */
function* skin(h, kind) {
  const { half, high, long, box } = SPEC[kind];
  const { chambers } = KILNS[kind];
  const humps = kind === 'kiln' ? chambers : 1;
  const slices = [[long / 2, .72]];
  const start = long / 2 - box;
  const steps = kind === 'kiln' ? 5 : 14;
  slices.push([start + .02, .8]);
  for (let c = 0; c < humps; c++) {
    for (let i = 1; i <= steps; i++) {
      const q = i / steps;
      const swell = kind === 'kiln' ? .78 + .22 * sin(q * PI) ** .6 : .9 + .1 * sin(q * PI);
      slices.push([start - (start + long / 2) * (c + q) / humps, swell]);
    }
  }
  const at = ([z, k], i) => {
    const a = i / SIDES * PI;
    return [cos(a) * half * (.86 + .14 * k), h.floor(z) + (i % SIDES ? sin(a) ** .75 * high * k : -.25), z];
  };
  for (let s = 1; s < slices.length; s++) {
    const [a, b] = [slices[s - 1], slices[s]];
    for (let i = 0; i < SIDES; i++) {
      const c = tint(mix(CLAY, BURNT, .25 + .5 * hash(s, i, 621)), .9 + .16 * hash(s, i, 622));
      h.far.quad(at(a, i), at(b, i), at(b, i + 1), at(a, i + 1), c);
    }
    if (s % 4 === 3) yield;
  }
  for (const [slice, front] of [[slices[0], true], [slices.at(-1), false]]) {
    const P = Array.from({ length: SIDES + 1 }, (_, i) => at(slice, i));
    for (let i = 1; i < SIDES; i++) front ? h.far.tri(P[0], P[i], P[i + 1], CLAY) : h.far.tri(P[0], P[i + 1], P[i], BURNT);
  }
}

/** Bank of earth below the kiln and the steps beside its side holes */
function bank(h, kind) {
  const { half, long } = SPEC[kind];
  const n = kind === 'kiln' ? 6 : 10;
  const wide = half + 1.15;
  for (let i = 0; i < n; i++) {
    const [z1, z0] = [long / 2 - long * i / n, long / 2 - long * (i + 1) / n];
    const top = h.floor((z0 + z1) / 2);
    const low = Math.min(h.ground(wide, z0), h.ground(wide, z1), h.ground(-wide, z0), h.ground(-wide, z1)) - .25;
    if (top - low < .27) continue;
    h.far.box(0, low, (z0 + z1) / 2, 2 * wide, top - low, z1 - z0 + .01, tint(EARTH, .82 + .1 * hash(i, 3, 623)), { taper: 1, top: tint(EARTH, 1.05) });
    // field stones hold the edge of every step
    for (const e of [-1, 1]) for (let k = 0; k < 3; k++) h.near.rock(e * wide, top - .14, z0 + (z1 - z0) * (k + .5) / 3, .12, .15, (z1 - z0) / 6.2, tint([.56, .54, .5], .8 + .35 * hash(i, k * 2 + e, 624)), { seed: i * 9 + k, sides: 6, rows: 2, rough: .22, sunk: .42 });
  }
  if (h.floor(-long / 2) - h.ground(0, -long / 2 - .3) > .3) h.wall(-wide, -long / 2, wide, -long / 2, .3, h.floor(-long / 2));
}

function roof(h, kind) {
  const { half, long } = SPEC[kind];
  const wide = half + 1.35;
  const [z1, z0] = [long / 2 + 1.1, -long / 2 - .5];
  const line = (u, z, up) => [u, h.floor(z) + up, z];
  for (const e of [-1, 1]) {
    const eave = [line(e * (wide + .45), z1, 2.5), line(e * (wide + .45), z0, 2.5)];
    const ridge = [line(0, z0, 3.6), line(0, z1, 3.6)];
    const [a, b, c, d] = e > 0 ? [...eave, ...ridge] : [eave[1], eave[0], ridge[1], ridge[0]];
    h.far.quad(a, b, c, d, tint(TIN, e > 0 ? 1.08 : .94));
    const under = p => [p[0], p[1] - .07, p[2]];
    h.far.quad(under(d), under(c), under(b), under(a), tint(POST, .7));
    const n = Math.round(long / 3.3);
    for (let i = 0; i <= n; i++) {
      const z = long / 2 + .7 - (long + .9) * i / n;
      h.far.bar([e * wide, h.ground(e * wide, z) - .3, z], line(e * wide, z, 2.62), .09, .08, 6, POST);
      h.solid(e * wide, z, .15, h.floor(z) + 2.4);
      if (e > 0) h.near.bar(line(-wide, z, 2.55), line(wide, z, 2.55), .07, .07, 4, tint(POST, .9));
    }
  }
}

/** Arched hole on a face that looks to +z, dark or as bright as the heat behind it */
function mouth(S, y, z, w, high, heat) {
  const P = Array.from({ length: 7 }, (_, i) => [cos(i / 6 * PI) * w, y + (i % 6 ? sin(i / 6 * PI) * high : 0), z]);
  S.mark(0, shine(heat));
  for (let i = 1; i < 6; i++) S.tri(P[0], P[i], P[i + 1], shine(heat) ? glow(heat) : SOOT);
  S.mark();
}

function holes(h, kind, fire) {
  const { half, high, long } = SPEC[kind];
  const stoked = fire.phase === 'fire';
  const z0 = long / 2 + .02;
  for (let i = 0; i < 9; i++) { // soot above the mouth
    const a = i / 8 * PI;
    h.near.box(cos(a) * .55, h.floor(z0) + .1 + sin(a) * .85, z0 - .04, .24, .22, .12, mix(BURNT, SOOT, .5), { yaw: 0 });
  }
  // bricked up when the last side holes are done
  mouth(h.far, h.floor(z0) + .06, z0 + .03, .42, .72, stoked ? fire.heat : 0);
  const { chambers } = KILNS[kind];
  const gap = kind === 'kiln' ? null : .4;
  for (let c = 1; c <= chambers; c++) {
    const z = middleOf(kind, c);
    const heat = chamberHeat(kind, fire, c);
    const list = gap ? [-2, -1, 0, 1, 2].map(k => z + k * gap) : [z];
    for (const v of list) for (const e of gap ? [-1, 1] : [1]) {
      const lit = stoked && fire.chamber === c;
      const s = gap ? .07 : .15;
      const y = h.floor(v) + high * (gap ? .55 : .3);
      const u = e * (half * (gap ? .9 : .97) + .07);
      if (!gap) h.near.box(e * half * .97, y, v, .12, s * 2.2, s * 2, tint(BURNT, .8));
      const [a, b] = [v + e * s, v - e * s];
      h.near.mark(0, lit ? shine(heat) : 0).quad([u, y, a], [u, y, b], [u, y + 2 * s, b], [u, y + 2 * s, a], lit ? glow(heat) : tint(SOOT, 1.4)).mark();
    }
    if (!gap && fire.phase !== 'open') h.near.box(half + .02, h.floor(z - .5), z - .55, .16, .95, .5, tint(CLAY, 1.08)); // the door of the chamber, walled up
    if (!gap && fire.phase === 'open') h.near.box(half - .02, h.floor(z - .5), z - .55, .16, .95, .5, SOOT);
  }
}

export function* build(piece, env, out, { kind, fire }) {
  const h = settle(env, out, piece, kind);
  if (!h) return;
  bank(h, kind);
  yield;
  yield* skin(h, kind);
  const { half, long } = SPEC[kind];
  h.far.box(0, h.floor(-long / 2) - .3, -long / 2 - .25, half * 1.3, 1.5, .6, tint(BURNT, 1.15), { taper: .8, top: SOOT }); // flue
  yield;
  holes(h, kind, fire);
  roof(h, kind);
  // the steps beside the side holes can be climbed
  const [x, z0] = h.point(half + .62, long / 2);
  const climb = Array.from({ length: long + 1 }, (_, t) => [t, h.floor(long / 2 - t)]);
  out.path(x, z0, h.y, h.yaw + PI / 2, climb, .5);
  yield;
  for (let z = long / 2 - half; z >= -long / 2; z -= half * 1.6) h.solid(0, z, half * .92, h.floor(z) + 1.7);
}
