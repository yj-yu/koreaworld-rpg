// A room is one cell of the atlas, not an object in the scene. The first
// 32 rows hold shopfronts and four narrow lighting samples. All four hotels
// use independent seeds so the same neighbours never leave the lights on.
import { PNG } from 'pngjs';
import { createLeveled, GLOW, mulberry32 } from '../leveled-kit.mjs';
import { pane, rib } from '../modern-kit.mjs';

const W = 256, H = 128;
const bulbs = [[253, 204, 140], [219, 230, 246], [255, 165, 94], [100, 202, 229]];
const pick = (color, amount) => color.map(v => Math.min(255, Math.round(v * amount)));

function bake(doc, { seed, glass, occupied }) {
  const rand = mulberry32(seed);
  const day = new PNG({ width: W, height: H });
  const night = new PNG({ width: W, height: H });
  const paint = (x, y, base, emission) => {
    const j = (y * W + x) * 4;
    day.data.set([...base, 255], j);
    night.data.set([...emission, 255], j);
  };
  // Recessed curtains, a sliding door unit, and bands of shadow from
  // the balcony overhead. Thin mullions stay legible in the lower LOD.
  for (let floor = 0; floor < 16; floor++) for (let room = 0; room < 16; room++) {
    const power = rand() < occupied ? .58 + .41 * rand() : .012;
    const bulb = bulbs[rand() < .14 ? 1 : rand() < .26 ? 2 : 0];
    const blind = rand() < .28 ? 10 : Math.floor(5 * rand());
    const mirror = rand() < .5, tint = .79 + .33 * rand();
    for (let i = 0; i < 16; i++) for (let j = 0; j < 6; j++) {
      const u = mirror ? 15 - i : i;
      const bar = !i || i === 5 || i === 10;
      const curtain = u < blind || u > 13;
      const wall = curtain ? (u % 2 ? 1.24 : 1.43) : 1;
      const shadow = [.62, .91, 1, 1, .97, .82][j];
      const light = bar ? .092 : curtain ? .47 : j === 0 ? .28 : j === 1 ? .64 : j === 5 ? .8 : 1;
      paint(16 * room + i, H - 1 - floor * 6 - j, pick(glass, bar ? .49 : shadow * tint * wall), pick(bulb, power * light));
    }
  }
  // Ground-level glass. A lit soffit, counter, partition and reflections
  // through the doors read from the beach even when detail indices stop.
  for (let bay = 0; bay < 6; bay++) {
    for (let u = 0; u < 32; u++) for (let v = 0; v < 32; v++) {
      const frame = u === 0 || u === 16 || v === 6 || v > 29;
      const column = Math.abs(u - 5 - 4 * bay) < 2;
      const lamp = Math.max(0, 1 - Math.hypot((u % 16 - 8) * .16, (v - 5) * .24));
      const counter = v > 20 && (u + 8 * bay) % 28 < 19;
      const shade = frame ? .03 : column ? .14 : counter ? (v === 21 ? .74 : .16) : lamp + (v < 5 ? .62 : v < 20 ? .4 : .19);
      const shine = .68 + .075 * Math.sin((u + 32 * bay + .31 * v) * .105)
        + .06 * Math.cos((v - u * .41) * .17);
      paint(32 * bay + u, v, pick(glass, shine + shade * .33), pick(bulbs[bay % 3], shade * (bay < 4 ? .93 : .37)));
    }
  }
  for (let x = 192; x < W; x++) for (let y = 0; y < 32; y++) {
    if (x >= 240 && y > 9) {
      const ripple = Math.sin(x * 1.6 + y * .7) + Math.cos(y * 2.6 + x * .2);
      const lamp = Math.exp(-(((x - 252) / 3.6) ** 2 + ((y % 7 - 3) / 1.3) ** 2));
      paint(x, y, pick([66, 156, 162], .96 + .064 * ripple),
        pick([61, 160, 173], .37 + lamp * .92 + .024 * ripple));
      continue;
    }
    const power = y < 9 ? 1 : .06 + .6 * ((y - 9) / 22) ** 2;
    paint(x, y, [255, 255, 255], pick(bulbs[(x - 192) >> 4], power));
  }
  const texture = p => doc.createTexture().setMimeType('image/png').setImage(PNG.sync.write(p, { colorType: 2 }));
  doc.getRoot().listMaterials().find(m => m.getName().endsWith('_glow'))
    .setBaseColorTexture(texture(day)).setEmissiveTexture(texture(night));
}

export function lodging(params) {
  const { b, d } = createLeveled({ flat: true, seed: params.seed, emissive: [1, 1, 1] });
  function tile(k, f, u0, u1, lo, hi, depth, x0, x1, y0, y1, tint = 0xffffff) {
    if (!pane(k, f, u0, u1, lo, hi, depth, tint, GLOW)) throw Error('Collapsed hotel window');
    const uv = k.buckets[GLOW].uv ??= [];
    uv.push(x0/W, y1/H, x1/W, y1/H, x1/W, y0/H, x0/W, y0/H);
  }
  function rooms(f, lo, hi, cols, rows, { u0 = 0, u1 = f.L, depth = .03, column = 0, floor = 0, tint } = {}) {
    tile(b, f, u0, u1, lo, hi, depth, 16 * column + .5, 16 * (column + cols) - .5,
      H - 6 * (floor + rows) + .5, H - 6 * floor - .5, tint);
  }
  function light(k, f, u0, u1, lo, hi, depth, tint, hue = 0, wash = false) {
    const u = 200 + 16 * hue;
    tile(k, f, u0, u1, lo, hi, depth, u, u, wash ? 10 : 4, wash ? 31 : 4, tint);
  }
  // The stone above the terraces reflects the light from below. Sample
  // the cool ramp at the height of each edge so it fades up the wall.
  // A and B can be at different depths on the chamfered balconies.
  function reflected(a, c, lo, hi, tint, base, top) {
    const at = ([x, , z], y) => [x, y, z];
    if (!b.pushQuad(GLOW, at(c, lo), at(a, lo), at(a, hi), at(c, hi), tint))
      throw Error('Collapsed balcony edge');
    const uv = b.buckets[GLOW].uv ??= [];
    for (const y of [lo, lo, hi, hi]) {
      const t = Math.max(0, Math.min(1, (y - base) / (top - base)));
      uv.push(216 / W, (28.5 - 9 * t) / H);
    }
  }
  // The raster-only fallback and the beach profile can meet a window at
  // different heights. Lower the glass to the lower grade and place the
  // transom above the higher one. No second mesh or live fitting step.
  function lobby(f, bottom, hi, count, { depth = .04, seed = 0, trim = 0x9caaab, doors = [], grade, tint } = {}) {
    const w = f.L / count;
    for (let j = 0; j < count; j++) {
      const u = j * w, x = 32 * ((j + seed) % 6);
      const lo = typeof bottom === 'function' ? bottom(u + w / 2) : bottom;
      tile(b, f, u, u + w, lo, hi, depth, x + .5, x + 31.5, .5, 31.5, tint);
      pane(d, f, u, u + .11, lo, hi, depth + .13, trim);
      if (!doors.includes(j)) continue;
      const mid = u + w / 2;
      const high = typeof grade === 'function' ? grade(mid) : grade ?? lo;
      const top = Math.min(hi, high + 2.85);
      const a = Math.min(w * .45, 1.43);
      for (const s of [-1, 0, 1])
        pane(b, f, mid + s * a - .054, mid + s * a + .054, lo, top, depth + .06, trim);
      for (const s of [-.13, .13]) rib(d, f, mid + s - .03, mid + s + .03, lo + .83, Math.min(top - .15, high + 1.65), depth + .05, depth + .2, 0xe4cca5);
      rib(b, f, mid - a - .18, mid + a + .18, top, top + .17, depth, depth + .84, trim);
      light(d, f, mid - a, mid + a, top, top + .052, depth + .86, 0xffe2c4);
    }
  }
  function pool(x, y, z, length, width) {
    const side = (dx, dz) => [x + dx, y, z + dz];
    b.pushQuad(GLOW, side(0, 0), side(0, width), side(length, width), side(length, 0), 0xffffff);
    const uv = b.buckets[GLOW].uv ??= [];
    for (const [u, v] of [[241, 11], [255, 11], [255, 31], [241, 31]]) uv.push(u / W, v / H);
  }
  return { b, d, rooms, light, reflected, lobby, pool, finish: doc => bake(doc, params) };
}
