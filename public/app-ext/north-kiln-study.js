// Pongam-ri kiln 1. One unit is one metre. +X follows the long section
// uphill from the firebox. Heights here are offsets from the sloping datum.
const PI = Math.PI;
const TAU = 2 * PI;
const GRADE = 7.29 / 44;
const WIDTH = .95;
const HALF = WIDTH / 2;
const COURSE = .075;
const SPRING = 1 - HALF;
const START = -19.2;
const BAY = 2.25;
const END = START + 17 * BAY;
const UPPER = END * GRADE;
const TOOLS = 'specimenTray';
const FRAME = 'cutBay';
const GRID = 128;

const BRICK = 0, FIRED = 1, ROCK = 2, SAND = 3, EARTH = 4, LAYERS = 5;
const ASH = 6, CLAY = 7, CHAR = 8, SAGGAR = 9, GLAZE = 10, PATCH = 11;
const BANK = 12, BED = 13, SECTION = 14;
const sides = [-1, 1];
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = x => Math.min(1, Math.max(0, x));
const blend = (x, a, b) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
function sequence(seed) {
  return () => {
    seed = Math.imul(seed, 1664525) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

function texture(T) {
  const c = document.createElement('canvas');
  c.width = c.height = 4 * GRID;
  const g = c.getContext('2d', { alpha: false });
  const rand = sequence(0x1c02ab);
  const noise = new Float32Array(16384);
  for (let i = 0; i < noise.length; i++) noise[i] = rand() - .5;
  function field(x, y) {
    const i = x | 0, j = y | 0;
    const a = (j & 127) * 128, b = (a + 128) & 16383;
    const l = i & 127, r = (i + 1) & 127;
    return lerp(lerp(noise[a + l], noise[a + r], x - i),
      lerp(noise[b + l], noise[b + r], x - i), y - j);
  }
  const pixels = g.createImageData(GRID, GRID);
  for (let tile = 0; tile < 15; tile++) {
    const left = (tile % 4) * GRID, top = (tile >> 2) * GRID;
    const glass = tile === GLAZE, earth = [EARTH, LAYERS, BANK, BED].includes(tile);
    const turned = tile === SAGGAR || glass;
    const stratified = tile === LAYERS || tile === BED;
    const pits = [BRICK, FIRED, ROCK, CHAR, SAGGAR, EARTH, CLAY, SECTION].includes(tile);
    const scatter = glass ? 10 : tile === SAND || tile === ASH ? 54 : pits ? 41 : 38;
    const base = [221, 214, 227, 232, 214, 221, 214, 227, 203, 229, 243, 221, 213, 223, 234][tile];
    for (let y = 0, i = 0; y < 256; y += 2) for (let x = 0; x < 256; x += 2, i += 4) {
      const s = 11 * tile;
      const slow = field(s + x / 44, y / 48);
      const grain = field(x / 6, s + y / 7);
      const ripple = stratified ? field(x / 90, y / 6 + 1 + slow * 1.9) : 0;
      let value = base + scatter * (rand() - .5 + grain * .77 + slow * 1.33 + ripple * 1.15);
      if (turned) value += (glass ? 2.5 : 8) * Math.sin(y * .78 + slow * 3);
      if (tile === PATCH) {
        const q = Math.hypot((x - 127) / 122, (y - 115) / 147);
        value -= (1 - blend(q + grain * .3, .18, 1)) * 124;
      }
      if (tile === BRICK || tile === FIRED) value -= 24 * blend(y, 144, 255);
      if (tile === BANK) value -= 12 * blend(y, 194, 255);
      if (tile === SAND) value += 27 * field(x * .4, y * .4) - 23 * slow;
      pixels.data[i] = value;
      pixels.data[i + 1] = value - (earth ? 6 + slow * 11 : 1);
      pixels.data[i + 2] = value - (earth ? 14 + slow * 14 : 1);
      pixels.data[i + 3] = 255;
    }
    g.putImageData(pixels, left, top);
    g.save();
    g.translate(left, top);
    g.scale(GRID / 256, GRID / 256);
    g.beginPath();
    g.rect(0, 0, 256, 256);
    g.clip();
    for (let j = 0; j < (glass ? 52 : earth ? 405 : 238); j++) {
      const x = rand() * 256, y = rand() * 256, r = rand() ** 3 * (earth ? 4 : pits ? 2.8 : .75) + .3;
      g.fillStyle = j % 4 === 0 ? '#fffbcb71' : j % 3 === 0 ? '#37251169' : '#43331d43';
      g.beginPath();
      g.ellipse(x, y, r, r * (.24 + rand() * .7), rand() * 2, 0, TAU);
      g.fill();
    }
    if (pits || stratified || glass) {
      for (let i = 0; i < (stratified ? 28 : 7); i++) {
        let x = stratified ? 0 : rand() * 245, y = rand() * 256;
        g.beginPath();
        g.moveTo(x, y);
        const dy = (rand() - .5) * (stratified ? 1 : 20);
        for (let j = 0; j < (stratified ? 36 : 8); j++) {
          x += 7 + rand() * 6;
          y += dy + (rand() - .5) * (stratified ? 5 : 18);
          g.lineTo(x, y);
        }
        g.strokeStyle = glass ? '#65442118' : i % 3 ? '#59320b25' : '#fff9bc48';
        g.lineWidth = stratified ? .7 + rand() * 2.6 : .3 + rand();
        g.stroke();
      }
    }
    g.restore();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

// The viewer switches between named batches. The sections expose the
// ends of individual bricks and the 5 cm sand layer above the earth.
const rectUV = [[0, 1], [1, 1], [1, 0], [0, 0]];
function batch(T, parent, name, mat, seed, slope = GRADE) {
  const pos = [], norm = [], colors = [], uv = [], ix = [];
  const rand = sequence(seed);
  const c = new T.Color();
  const swatch = new Map();
  const u = new T.Vector3(), v = new T.Vector3();
  let turn = 0;
  function polygon(p, hex, tile, shade = 1, coords = null, normals = null, tint = null) {
    const first = pos.length / 3, [a, b, d] = p;
    if (!normals) {
      const dx = b[0] - a[0], dz = d[0] - a[0];
      u.set(dx, b[1] - a[1] + dx * slope, b[2] - a[2]);
      v.set(dz, d[1] - a[1] + dz * slope, d[2] - a[2]);
      u.cross(v).normalize();
    }
    if (!swatch.has(hex)) swatch.set(hex, new T.Color(hex));
    c.copy(swatch.get(hex)).multiplyScalar(shade);
    const flip = (turn++ % 7) % 2;
    const size = coords ? 1 : .63 + rand() * .36;
    const tx = (tile % 4) * 256 + 5 + (1 - size) * 246 * rand();
    const ty = (tile >> 2) * 256 + 5 + (1 - size) * 246 * rand();
    for (let i = 0; i < p.length; i++) {
      const point = p[i], f = tint ? tint[i] : 1;
      pos.push(point[0], point[1] + point[0] * slope, point[2]);
      if (normals) norm.push(...normals[i]);
      else norm.push(u.x, u.y, u.z);
      colors.push(c.r * f, c.g * f, c.b * f);
      const st = (coords || rectUV)[i];
      uv.push((tx + 246 * size * (flip && !coords ? 1 - st[0] : st[0])) / 1024,
        1 - (ty + 246 * size * st[1]) / 1024);
    }
    ix.push(first, first + 1, first + 2);
    if (p.length === 4) ix.push(first, first + 2, first + 3);
  }
  function join(a, b, hex, tile, shade = 1, omit = -1) {
    for (let i = 0; i < a.length; i++) {
      if (i === omit) continue;
      const j = (i + 1) % a.length;
      polygon([a[i], a[j], b[j], b[i]], hex, tile, shade);
    }
  }
  function surface(xs, zs, y, tone, tile, shadow, scale = .8) {
    // Shared grid vertices let the sand darken where a brick, pot or
    // jamb meets it. Only the close study views require this density.
    const at = pos.length / 3, n = zs.length;
    const normal = 1 / Math.hypot(slope, 1);
    const repeat = x => 1 - Math.abs(x - 2 * Math.floor(x * .5) - 1);
    c.setHex(tone);
    for (let i = 0; i < xs.length; i++) {
      const x = xs[i], s = repeat((x - xs[0]) / scale);
      for (let j = 0; j < n; j++) {
        const z = zs[j], t = repeat((z - zs[0]) / scale);
        const f = shadow(x, z);
        pos.push(x, y + x * slope, z);
        colors.push(c.r * f, c.g * f, c.b * f);
        norm.push(-slope * normal, normal, 0);
        uv.push(((tile % 4) + .035 + s * .93) / 4, 1 - ((tile >> 2) + .035 + t * .93) / 4);
        if (i && j) {
          const k = at + i * n + j;
          ix.push(k - 1 - n, k - n, k, k - 1 - n, k, k - 1);
        }
      }
    }
  }
  function encode(data, Type, range) {
    const a = new Type(data.length);
    for (let i = 0; i < a.length; i++) a[i] = Math.round(Math.min(1, data[i]) * range);
    return a;
  }
  function finish() {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new T.BufferAttribute(encode(norm, Int16Array, 32767), 3, true));
    g.setAttribute('color', new T.BufferAttribute(encode(colors, Uint8Array, 255), 3, true));
    g.setAttribute('uv', new T.BufferAttribute(encode(uv, Uint16Array, 65535), 2, true));
    g.setIndex(ix);
    const mesh = new T.Mesh(g, mat);
    mesh.name = name;
    parent.add(mesh);
  }
  return { polygon, join, rand, finish, slope, surface };
}

function rect(x0, x1, y, z0, z1) {
  return [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]];
}
function block(q, x, y, z, length, height, width, tone, tile, bevel = 0, shade = 1, openTop = false) {
  const p = (h, d) => rect(x - length / 2 + d, x + length / 2 - d, h,
    z - width / 2 + d, z + width / 2 - d);
  const a = p(y, 0), b = p(y + height - bevel, 0);
  q.join(a, b, tone, tile, shade);
  if (openTop) return;
  q.polygon([...a].reverse(), tone, tile, shade * .7);
  if (bevel) {
    const top = p(y + height, bevel);
    q.join(b, top, tone, tile, shade * 1.09);
    q.polygon(top, tone, tile, shade);
  } else q.polygon(b, tone, tile, shade);
}

function stone(q, x, y, z, width, depth, height, tone, tile = ROCK, n = 6) {
  const a = [], b = [], t = [];
  const phase = q.rand() * TAU;
  if (height <= .08 && tile !== CLAY) {
    const peak = [x + .09 * width * Math.cos(phase), y + height, z + .05 * depth];
    for (let j = 0; j < 5; j++) {
      const v = phase + j * TAU / 5;
      a.push([x + width * Math.sin(v) * (.48 + .17 * q.rand()), y, z + depth * Math.cos(v) * (.48 + .17 * q.rand())]);
    }
    for (let j = 0; j < 5; j++) q.polygon([a[j], a[(j + 1) % 5], peak], tone, tile);
    return;
  }
  for (let j = 0; j < n; j++) {
    const v = phase + j * TAU / n;
    const dx = width * Math.sin(v) * (.4 + .15 * q.rand());
    const dz = depth * Math.cos(v) * (.4 + .15 * q.rand());
    a.push([x + dx, y, z + dz]);
    b.push([x + dx, y + height * (.64 + .16 * q.rand()), z + dz]);
    t.push([x + dx * .79, y + height * (.84 + .16 * q.rand()), z + dz * .83]);
  }
  q.join(a, b, tone, tile, .88);
  q.join(b, t, tone, tile);
  for (let j = 0; j < n; j++) {
    const k = (j + 1) % n;
    q.polygon([t[j], t[k], [x, y + height, z]], tone, tile);
    q.polygon([a[k], a[j], [x, y, z]], tone, tile, .63);
  }
}

const bottom = -1.265;
const openingSide = i => i < 12 ? 1 : -1;
const centre = i => START + (i + .5) * BAY;
const hearthFloor = x => -.8 + (-21.3 - x) * GRADE;
const outlet = x => UPPER - x * GRADE - .60 * blend(x, END, 20.71);
const gap = (x, side) => {
  const i = Math.floor((x - START) / BAY);
  if (i < 0 || i >= 17 || side !== openingSide(i)) return 0;
  return blend(Math.abs(x - centre(i)), .58, .324);
};

const seats = [
  [-1.716, -.018, -.263, 2],
  [-1.677, -.016, .246, 3],
  [-.708, -.018, -.281, 2],
  [-.083, -.017, -.194, 3],
  [.328, -.017, -.231, 1],
  [.632, -.017, -.236, 2],
  [1.484, -.018, .238, 3],
  [2.22, -.016, .186, 1],
  [.037, -.017, .232, 1],
];
const minor = [[-.793, -.022, .258], [1.645, -.021, -.236]];
const floorPots = [...seats, ...minor];
const span = (a, b, n) => Array.from({length: n + 1}, (_, i) => lerp(a, b, i / n));

function bedFace(q, bay, trial = false) {
  const start = START + BAY * bay;
  const detailed = arched(bay);
  const xs = detailed ? span(start, start + BAY, 60)
    : [0, .017, .042, .17, .203, .253, .384, .65, 1, 1.4, 1.75, 2.09, BAY].map(x => x + start);
  const zs = detailed ? span(-HALF, HALF, 26)
    : [-HALF, -.432, -.341, -.283, -.208, -.152, -.083, -.032,
       .031, .079, .15, .217, .285, .337, .417, HALF];
  q.surface(xs, zs, 0, 0xbca67e, SAND, (x, z) => {
    const r = Math.abs(z);
    const side = z < 0 ? -1 : 1;
    const arch = detailed && !trial ? .67 : 1;
    const opening = gap(x, side);
    const bed = .99 + .07 * Math.sin(x * 8.2 + z) - .06 * Math.sin(z * 11 + x * 6.1);
    const edge = 1 - (.61 + .19 * opening) * blend(r, .284, .482);
    const xa = Math.abs(x - start - .108) - .082;
    const za = Math.min(r, Math.abs(r - .25)) - .046;
    const shade = .31 + .69 * blend(Math.max(xa, za), -.012, .072);
    let occlusion = 1;
    if (detailed) for (const [u, , v] of floorPots) {
      const d = (x - u) ** 2 + (z - v) ** 2;
      if (d < .04) occlusion *= .17 + .83 * blend(d, .0022, .026);
    }
    return arch * bed * edge * shade * occlusion;
  }, .56);
}

function bed(q) {
  // The 5 cm sand cover is visible as a separate layer along the exposed edge.
  function segment(a, b, ha, hb, w, kind) {
    const at = (x, h, z) => [x, h, z * w];
    const sand = kind === SAND;
    const rising = (x, y) => at(x, y, 1);
    const down = (x, y) => at(x, y, -1);
    const ma = ha - (sand ? .05 : 0), mb = hb - (sand ? .05 : 0);
    const rock = kind === ASH ? 0x6f5544 : 0x866345;
    for (const s of sides) {
      const strip = (a0, a1, b0, b1, col, tile) => {
        const l = [at(a, a0, s), at(b, a1, s), at(b, b1, s), at(a, b0, s)];
        q.polygon(s < 0 ? l.reverse() : l, col, tile);
      };
      strip(bottom, bottom, ma, mb, rock, LAYERS);
      if (sand) strip(ma, mb, ha, hb, 0xd9bd91, SAND);
    }
    q.polygon([down(a, bottom), down(b, bottom), rising(b, bottom), rising(a, bottom)], 0x80624e, BED);
    if (sand) return;
    const v = [-1, -.82, -.34, .32, .82, 1];
    const tone = kind === ASH ? 0x574a41 : 0x806f5b;
    const edge = k => [.52, .84, 1, 1, .85, .57][k];
    for (let j = 0; j < v.length - 1; j++) {
      const p = v[j], r = v[j + 1];
      q.polygon([at(a, ha, p), at(a, ha, r), at(b, hb, r), at(b, hb, p)], tone, kind,
        1, null, null, [edge(j), edge(j + 1), edge(j + 1), edge(j)]);
    }
  }
  function end(x, lo, hi, w, reverse) {
    const l = [[x, lo, -w], [x, lo, w], [x, hi, w], [x, hi, -w]];
    q.polygon(reverse ? l.reverse() : l, 0x825e49, LAYERS);
  }
  segment(-22.16, -21.3, hearthFloor(-22.16), -.8, .5, ASH);
  end(-22.16, bottom, hearthFloor(-22.16), .5);
  end(-21.3, -.8, -.131, .5);
  segment(-21.3, START, -.131, -.131, .5, FIRED);
  end(START, -.131, 0, HALF);
  for (let j = 0; j < 68; j++) {
    const x = START + j * BAY / 4;
    segment(x, x + BAY / 4, 0, 0, HALF, SAND);
    if (j % 4 === 0) bedFace(q, j / 4);
  }
  for (let j = 0; j < 9; j++) {
    const x = lerp(END, 22.15, j / 9), y = lerp(END, 22.15, (j + 1) / 9);
    segment(x, y, outlet(x), outlet(y), .632, ASH);
  }
  end(22.15, bottom, outlet(22.15), .632, true);
}

function ridge(x, z, s) {
  const w = Math.abs(z);
  const ripple = .064 * Math.sin(1.98 * x + 2.71 * z) + .032 * Math.sin(6.2 * x - 2.3 * z)
    + .017 * Math.cos(15.3 * z + 3.5 * x) + .013 * Math.cos(16 * x - 6 * z);
  const lip = .085 + blend(w, .61, 1.19) * (.248 + .092 * Math.sin(.59 * x - s) + .071 * Math.cos(4.2 * w));
  const spill = .17 * blend(w, 1, 1.77) - .12 * blend(w, 1.7, 2.16);
  const fire = gap(x, s) * blend(w, 1.85, 1.21);
  let h = lerp(lip + spill + ripple, -.048 + ripple * .22, fire);
  h = lerp(-.015 + .054 * ripple - .032 * fire, h, blend(w, .496, .808));
  if (x < START) h -= blend(x, START, -21.31) * (.24 + .2 * blend(w, 1.4, .62));
  if (x > END) h += .84 * outlet(x) * blend(w, 2, .635);
  return h;
}

function bank(q, s) {
  const stations = [-22.16, -21.79, -21.39, -21.3, -20.84, -20.39, -19.74];
  for (let j = 0; j <= 170; j++) stations.push(START + j * BAY / 10);
  for (let j = 1; j <= 9; j++) stations.push(lerp(END, 22.15, j / 9));
  function row(x) {
    const edge = 2.12 + .071 * Math.sin(.73 * x + s) + .036 * Math.cos(4 * x - s);
    const z0 = (x < START ? .50 : x > END ? .632 : HALF) - .00075;
    const top = [z0, .676, .816, 1.11, 1.375, 1.62, 1.88, edge].map(w => [x, ridge(x, s * w, s), s * w]);
    const side = [top.at(-1)];
    for (const y of [-.38 + .06 * Math.cos(x * 1.7), -.66 + .05 * Math.cos(.91 * x - s), -.92 + .047 * Math.sin(x), bottom]) {
      side.push([x, y, s * edge]);
    }
    return { top, side, end: [x, bottom, s * z0] };
  }
  const poly = (p, hex, tile, f = 1, shade) => {
    if (s < 0) { p.reverse(); shade?.reverse(); }
    q.polygon(p, hex, tile, f, null, null, shade);
  };
  const rows = [];
  let prior;
  for (const [i, x] of stations.entries()) {
    const r = row(x);
    rows.push(r.top);
    if (i === 0 || i === stations.length - 1) {
      for (let j = 0; j < r.top.length - 1; j++) {
        const a = r.top[j], b = r.top[j + 1];
        const points = [[x, bottom, a[2]], [x, bottom, b[2]], b, a];
        poly(i ? points.reverse() : points, 0xa17956, LAYERS);
      }
    }
    if (prior) {
      const charcoal = gap(x - .11, s);
      for (let j = 0; j < r.top.length - 1; j++) {
        const ash = charcoal > .54 && j < 4;
        const tone = j === 0 ? 0x795c3c : j <= 2 ? 0x9d7d5e : 0xb49671;
        const f = lerp(1, .84, q.rand());
        const p = [prior.top[j], prior.top[j + 1], r.top[j + 1], r.top[j]];
        const grime = p.map(([x, , z]) =>
          1 - .835 * gap(x, s) * blend(Math.abs(z), 1.57, .84));
        poly(p, tone, ash ? ASH : j <= 1 ? EARTH : BANK, f, grime);
      }
      for (let j = 0; j < r.side.length - 1; j++) {
        poly([prior.side[j], prior.side[j + 1], r.side[j + 1], r.side[j]],
          [0x997b5e, 0x815e44, 0x906c51, 0x694f40][j], j === 0 ? LAYERS : BED);
      }
      poly([prior.side.at(-1), prior.end, r.end, r.side.at(-1)], 0x74513c, EARTH);
      poly([prior.top[0], r.top[0], r.end, prior.end], 0x8c6040, CLAY);
    }
    prior = r;
  }
  return (x, z) => {
    const i = stations.findIndex(v => v > x);
    const t = s === 1 ? i - 1 : i, a = rows[t], b = rows[t + s];
    const j = Math.max(0, a.findIndex(p => s * p[2] > s * z) - 1);
    const u = (x - a[j][0]) / (b[j][0] - a[j][0]);
    const lo = lerp(a[j][2], b[j][2], u);
    const hi = lerp(a[j + 1][2], b[j + 1][2], u);
    const v = clamp((z - lo) / (hi - lo));
    return (1 - Math.max(u, v)) * a[j][1] + Math.min(u, v) * b[j + 1][1]
      + (u > v ? (u - v) * b[j][1] : (v - u) * a[j + 1][1]);
  };
}

// Individual bricks have alternating joints. Courses survive unevenly
// outside the short vaulted demonstration section.
const firedColors = [0x855f46, 0x755348, 0x926a58, 0x60544c, 0x74614e, 0xa27459];
const weathered = [0x767369, 0x6a625c, 0x85786f, 0x625950, 0x766559, 0x896b53];
const stoneColors = [0xa99984, 0x8d8072, 0xb09b7e, 0x826f60, 0x7c6e61, 0xa28165];
const pick = (q, colors) => colors[Math.floor(q.rand() * colors.length)];
const arched = i => i >= 7 && i <= 9;
function wallLength(q, s, a, b, high, index) {
  if (b - a < .04) return;
  const roof = arched(index);
  const runs = roof ? 7 : high;
  const z = s * (HALF + .076);
  if (roof) block(q, (a + b) / 2, -.019, z, b - a - .005, SPRING + .012, .107, 0x604334, CLAY);
  const breaks = (.23 + .116 * Math.sin(index)) * (index === 3 || index === 13 ? .42 : 1);
  const damage = x => breaks + .074 * Math.sin(6 * x - s) + .071 * Math.cos(2.9 * x + 3.1 * s);
  const limit = [];
  // Use one height at each exposed brick so a missing course never
  // leaves isolated upper bricks in the open excavation.
  for (let layer = 0; layer < runs; layer++) {
    const bottom = layer * COURSE;
    const thisRow = [];
    let x = a;
    while (x < b - .018) {
      const whole = .161 + .021 * q.rand();
      let next = x + (x === a && layer % 2 ? .109 : whole);
      if (next > b - .063) next = b;
      const peak = damage(x);
      const seated = !layer || limit[layer - 1].some(([a, b]) => Math.min(next, b) - Math.max(x, a) > .038);
      if (roof || !layer || (bottom < peak && seated)) {
        thisRow.push([x, next]);
        const shade = (roof ? .74 : .99) * (.82 + q.rand() * .31) * (layer === 0 ? .71 : 1);
        const brick = layer === 0 && q.rand() < .29 ? 0x564e48 : pick(q, roof ? firedColors : weathered);
        const width = .147 + q.rand() * .013;
        const top = !roof && (layer === runs - 1 || bottom + COURSE > peak);
        const irregular = roof ? .003 : .011;
        const h = COURSE + .001 + (top ? q.rand() * .004 : 0);
        block(q, (x + next) / 2, bottom - .001, z + irregular * Math.sin(x * 16 + layer),
          next - x - .002, h, width, brick, layer < 2 ? FIRED : BRICK,
          top ? .013 : roof ? .005 : 0, shade);
      }
      x = next;
    }
    limit.push(thisRow);
  }
}
function walls(q, s, surface) {
  for (let i = 0; i < 17; i++) {
    const x = centre(i), a = x - BAY / 2, b = x + BAY / 2;
    const high = 2 + Math.floor(4 * q.rand());
    if (s === openingSide(i)) {
      wallLength(q, s, a, x - .438, high, i);
      wallLength(q, s, x + .438, b, high, i);
      for (const end of sides) {
        const k = x + .394 * end;
        const h = arched(i) ? .525 : .33 + q.rand() * .191;
        stone(q, k, -.058, s * .565, .174, .305, h + .035, pick(q, stoneColors), ROCK, 7);
        stone(q, k, -.101, s * .783, .194, .269, h * (.53 + q.rand() * .28), pick(q, stoneColors));
        stone(q, k + end * .101, -.024, s * .897, .14, .174, .139, pick(q, stoneColors));
      }
      // Carbon-rich side opening framed by paired stones.
      for (let j = 0; j < 11; j++) {
        const u = x + (q.rand() - .5) * .593, z = s * (.534 + q.rand() * .596);
        const w = .025 + q.rand() * .073, d = .009 + q.rand() * .031;
        const y = surface(u, z) + .002 + .004 * q.rand();
        q.polygon([[u - w, y - .002, z], [u + w * .53, y, z + d], [u + w, y, z - d * .16]], 0x413932, CHAR);
      }
      for (let j = 0; j < 17; j++) {
        const a = q.rand() * TAU, r = .268 * Math.sqrt(q.rand());
        const z = s * .823 + r * Math.cos(a), u = x + r * Math.sin(a);
        stone(q, u, surface(u, z) - .006, z, .028 + q.rand() * .075, .015 + q.rand() * .054,
          .011 + q.rand() * .025, j % 2 ? 0x352b25 : 0x493d34, CHAR, 4);
      }
      for (let j = 0; j < 6; j++) {
        const u = x + (q.rand() - .5) * .652;
        stone(q, u, -.006, s * (.22 + q.rand() * .248),
          .035 + q.rand() * .039, .018 + q.rand() * .032, .014 + q.rand() * .013, 0x4d3c30, CHAR, 4);
      }
      if (arched(i)) {
        block(q, x, .438, s * .558, .87, .083, .177, 0x786453, ROCK, .01);
      }
    } else {
      wallLength(q, s, a, b, high, i);
    }
  }
}

function dividers(q, first = 0, stop = 17) {
  for (let i = first; i < stop; i++) {
    const x = START + i * BAY + .108;
    for (const j of [-1, 0, 1]) {
      const z = j * .25;
      const u = arched(i) ? x : x + .009 * Math.sin(i * .776 + j * 8);
      block(q, u, -.008, z, .17, .112 + .013 * q.rand(), .10,
        i % 3 === 0 ? 0x695d53 : 0x675e56, FIRED, .012);
      if (!arched(i)) {
        for (let k = 0; k < 3; k++) {
          const v = z + (k % 2 ? 1 : -1) * (.04 + .034 * q.rand());
          const d = .013 + .021 * q.rand();
          stone(q, u + q.rand() * .24 - .12, -.006, v, d, d * .7,
            d * .43 + .006, pick(q, weathered), FIRED, 4);
        }
      }
    }
  }
}


// Short conjectural vault over bays eight through ten. The interior has
// a 0.95 m span and 1 m crown. Both halves close at the longitudinal cut.
function vault(q, s, a = START + 7 * BAY, b = a + 3 * BAY, coated = true) {
  const arc = PI / 16;
  const polar = (x, r, t) => [x, SPRING + r * Math.sin(t), s * r * Math.cos(t)];
  function voussoir(x, y, u, v, ri, ro, tone, tile, strength) {
    const side = r => [polar(x, r, u), polar(x, r, v), polar(y, r, v), polar(y, r, u)];
    const inner = side(ri), outer = side(ro);
    if (s > 0) { inner.reverse(); outer.reverse(); }
    q.join(inner, outer, tone, tile, strength * .78);
    q.polygon([...inner].reverse(), tone, tile, strength * .66);
    q.polygon(outer, tone, tile, strength);
  }
  for (let row = 0; row < 8; row++) {
    // Backing between the fired voussoirs. It reads as mortar in the joints.
    const start = row * arc, end = start + arc;
    voussoir(a + .011, b - .011, start, end, .494, .557, 0x573d32, CLAY, .8);
    const count = Math.max(2, Math.round((b - a) / .169));
    for (let i = 0; i <= count; i++) {
      const dx = (b - a) / count;
      const x0 = a + Math.max(0, (i - .5 * (row % 2)) * dx);
      const x1 = Math.min(b, x0 + ((i === 0 && row % 2) ? .5 : 1) * dx);
      if (x1 - x0 < .04) continue;
      const color = q.rand() > .53 ? 0x96674f : pick(q, firedColors);
      voussoir(x0 + .002, x1 - .002, start + .004, end - .004,
        HALF + .002 * q.rand(), .578 + .007 * q.rand(), color, BRICK, .95 + .18 * q.rand());
    }
    // A short coat of fired earth leaves the masonry exposed at both ends.
    if (!coated) continue;
    const lo = a + .64 + .18 * Math.sin(2.47 * row - s);
    const hi = b - .81 + .29 * Math.cos(1.32 * row);
    for (let i = 0; i < 10; i++) {
      const x0 = lerp(lo, hi, i / 10), x1 = lerp(lo, hi, (i + 1) / 10);
      const panel = (x, t) => polar(x, .636 + .008 * Math.sin(5 * t) + .003 * x, t);
      const strip = [panel(x0, start), panel(x0, end), panel(x1, end), panel(x1, start)];
      if (s > 0) strip.reverse();
      q.polygon(strip, 0xb18968, EARTH, .91 + .1 * q.rand());
      // Close the chipped edge of the clay coating against the brick backing.
      const seam = (x, y, t, u) => q.polygon([polar(x, .567, t), polar(y, .567, u),
        panel(y, u), panel(x, t)], 0x966442, SECTION);
      if (!i) seam(x0, x0, start, end);
      if (i === 9) seam(x1, x1, end, start);
      if (!row) seam(x1, x0, start, start);
      if (row === 7) seam(x0, x1, end, end);
    }
    if (row < 7) {
      const nextLo = a + .64 + .18 * Math.sin(2.47 * (row + 1) - s);
      const nextHi = b - .81 + .29 * Math.cos(1.32 * (row + 1));
      for (const [u, v] of [[lo, nextLo], [hi, nextHi]]) {
        q.polygon([polar(u, .568, end), polar(v, .568, end),
          polar(v, .636 + .008 * Math.sin(5 * end) + .003 * v, end),
          polar(u, .636 + .008 * Math.sin(5 * end) + .003 * u, end)], 0xa46744, CLAY);
      }
    }
  }
}

function lowerEnd(q) {
  // 70 by 100 cm firebox. Its floor is 80 cm below the paving at the lip.
  const ash = 0x40362e;
  const face = (x, z, y) => [x, hearthFloor(x) + y, z];
  const inside = -.49;
  for (let i = 0; i < 5; i++) {
    const x = -21.3 + (i + .5) * .42;
    const slab = i % 2 ? 0x938673 : 0x7b7369;
    block(q, x, -.133, 0, .412, .133 + .006 * q.rand(), .945, slab, ROCK, .023);
    for (const s of sides) {
      for (let j = 0; j < 4; j++) {
        const xx = x + (j - 1.5) * .102;
        stone(q, xx, .002, s * (.438 + q.rand() * .037), .062, .038, .024,
          j % 2 ? 0x958066 : 0x675048, ROCK, 4);
      }
    }
  }
  for (let j = 0; j < 3; j++) {
    const start = -.5 + j / 3, end = start + .329;
    q.polygon([face(-21.301, start, .005), face(-21.301, end, .005),
      face(-21.311, end, .646), face(-21.311, start, .646)], 0x8b5a42, PATCH);
  }
  for (let i = 0; i < 7; i++) {
    const y = i * .107;
    for (let j = 0; j < 6; j++) {
      const z = inside + .082 + j * .162;
      block(q, -22.064, hearthFloor(-22.064) + y, z, .129, .103, .156,
        i < 4 ? 0x5a4030 : 0x88563e, FIRED, .008);
    }
  }
  for (let i = 0; i < 54; i++) {
    const x = -21.35 - q.rand() * .595, z = (q.rand() - .5) * .818;
    stone(q, x, hearthFloor(x) - .007, z, .025 + .075 * q.rand(), .022 + .04 * q.rand(),
      .017 + .05 * q.rand(), i % 3 ? ash : 0x665443, CHAR, 5);
  }
}
function lowerSide(q, s) {
  for (let i = 0; i < 4; i++) {
    const x = -22 + .086 + i * .174;
    const total = i < 2 ? 8 : 10;
    for (let j = 0; j < total; j++) {
      block(q, x, hearthFloor(x) + .105 * j, s * .571, .168, .102, .149,
        j < 5 ? 0x614032 : pick(q, firedColors), FIRED, .006);
    }
  }
  for (let i = 0; i < 12; i++) {
    const x = -21.3 + (i + .5) * .175;
    const rows = 3 + Math.floor(q.rand() * 3);
    for (let j = 0; j < rows; j++) block(q, x, -.119 + j * .104, s * .562, .171,
      .102, .16, pick(q, firedColors), FIRED, .007);
  }
}

function flue(q) {
  // Only the low circular chimney foot is shown. The flue floor descends
  // 60 cm below the last firing bay. The opening faces the incoming channel.
  const cx = 21.511, radius = .462, arch = 2.448;
  const p = (r, a, h) => {
    const x = cx + r * Math.cos(a);
    return [x, UPPER - .60 - x * GRADE + h, r * Math.sin(a)];
  };
  const at = (a, b, h, offset) =>
    [p(.615, a, h), p(radius + offset, a, h), p(radius + offset, b, h), p(.615, b, h)];
  for (let j = 0; j < 8; j++) {
    const pitch = arch * 2 / 16;
    for (let i = 0; i <= 16; i++) {
      const a = Math.max(-arch, -arch + pitch * (i - .5 * (j % 2)));
      const b = Math.min(arch, -arch + pitch * (i + 1 - .5 * (j % 2)));
      if (b - a < .09) continue;
      const t = (a + b) * .5;
      if (j > 3.95 + 1.49 * Math.cos(1.85 * t) + .83 * Math.sin(5 * t)) continue;
      const inset = q.rand() * .013 - .0065;
      const y = j * .094 - .005;
      const lo = at(a + .005, b - .005, y, inset);
      const hi = at(a + .005, b - .005, y + .0945, inset + .006);
      const stone = j < 2 ? 0x584338 : pick(q, weathered);
      q.join(lo, hi, stone, FIRED, .89);
      q.polygon(hi, stone, ROCK);
      q.polygon([...lo].reverse(), stone, FIRED, .52);
    }
  }
  // Earth behind the surviving brickwork closes the uphill end of the cut.
  const rear = x => UPPER - .60 - x * GRADE;
  for (let j = 0; j < 7; j++) {
    const z = -.54 + j * .18;
    stone(q, 22.055, rear(22.055) - .031, z, .168, .299, .307 + .084 * Math.cos(4 * z), 0x8d785f, BANK);
  }
  for (let i = 0; i < 26; i++) {
    const theta = q.rand() * TAU;
    const r = .405 * q.rand();
    const x = cx + Math.sin(theta) * r;
    stone(q, x, outlet(x) - .012, r * Math.cos(theta), .031 + .062 * q.rand(),
      .034 + .051 * q.rand(), .018 + .044 * q.rand(), 0x685443, ASH, 4);
  }
}
function channel(q, s) {
  for (let i = 0; i < 13; i++) {
    const x = END + (i + .5) * .154;
    const z = s * (.555 - .19 * i / 12);
    const rows = 4 + Math.floor(q.rand() * 3);
    for (let j = 0; j < rows; j++) {
      block(q, x, outlet(x) - .065 + j * .102, z, .149, .098, .156,
        j < 2 ? 0x725342 : pick(q, stoneColors), j < 2 ? FIRED : ROCK, .008);
    }
  }
}


// Sections of the ceramic firing furniture. The bowl-shaped saggar has a
// through-hole in its base. All of the celadons in this early kiln are plain.
const roundCase = [
  [[.21, 0], [.63, 0], [.68, .06], [.77, .23], [.92, .51], [1, .86], [.978, 1]],
  [[.21, .135], [.55, .135], [.61, .183], [.684, .31], [.815, .567], [.89, .862], [.871, .992]],
];
const cylinder = [
  [[0, 0], [.82, 0], [.94, .06], [.982, .3], [1, .89], [.969, 1]],
  [[0, .13], [.73, .13], [.804, .168], [.838, .303], [.851, .89], [.846, .994]],
];
const flaredCase = [
  [[0, 0], [.58, 0], [.66, .082], [.811, .29], [.947, .57], [1, .874], [.964, 1]],
  [[0, .103], [.514, .103], [.582, .16], [.726, .345], [.863, .61], [.903, .863], [.876, .992]],
];
const support = [
  [[0, .08], [.69, 0], [.8, .14], [.82, .47], [.99, .79], [1, .99]],
  [[0, 1], [.4, 1], [.52, 1], [.63, 1], [.81, 1], [.91, 1]],
];
const lid = [
  [[0, .218], [.45, .21], [.714, .09], [.9, 0], [.964, .06], [1, .37]],
  [[0, 1], [.42, .997], [.622, .89], [.816, .69], [.94, .56], [.982, .48]],
];
const bowl = [
  [[0, .08], [.316, .08], [.327, .012], [.395, 0], [.408, .087], [.52, .18],
    [.684, .352], [.85, .62], [.996, .939], [1, .993]],
  [[0, .147], [.309, .16], [.341, .185], [.372, .234], [.425, .281], [.51, .36],
    [.644, .491], [.79, .715], [.94, .985], [.98, 1]],
];
const flask = [
  [[0, .029], [.361, .029], [.394, 0], [.543, 0], [.548, .064], [.737, .122],
    [.914, .201], [.994, .313], [.977, .436], [.912, .54], [.785, .652],
    [.604, .736], [.387, .814], [.294, .872], [.303, .917], [.353, .939], [.371, .982], [.347, 1]],
  [[0, .066], [.341, .067], [.493, .089], [.636, .142], [.764, .193], [.853, .253],
    [.91, .325], [.906, .399], [.863, .49], [.796, .56], [.687, .649],
    [.533, .727], [.322, .813], [.21, .87], [.208, .921], [.225, .959], [.23, .986], [.264, .998]],
];
const knob = [
  [[0, .05], [.48, .06], [.82, 0], [1, .12], [.946, .31], [.7, .478], [.44, .56], [.217, .62], [.26, .88]],
  [[0, .997], [.08, 1], [.104, 1], [.131, .99], [.167, .982], [.207, .978], [.23, .96], [.26, .938], [.272, .9]],
];

function vessel(q, form, center, radius, height, tone, option = {}) {
  const [cx, cy, cz] = center;
  const { count = 20, from = 0, arc = TAU, broken = false, glazed = false, upsideDown = false } = option;
  const n = count, full = arc === TAU, rim = form[0].length - 1;
  const profile = form[0].concat(form[1].slice().reverse());
  const hole = profile[0][0] > 0;
  if (hole) profile.push(profile[0]);
  const rings = profile.length;
  const warp = q.rand() * 7;
  const tile = glazed ? GLAZE : SAGGAR;
  const angles = Array.from({ length: n + 1 }, (_, i) => from + arc * (full && i === n ? 0 : i / n));
  const points = profile.map(([r, y], j) => angles.map((theta, i) => {
    const cut = broken ? Math.max(0, 1 - Math.min(i, n - i) * .51) : 0;
    const chip = cut * (.24 + .043 * Math.sin(y * 6.12 + warp));
    const scale = 1 + (glazed ? .006 : .019) * Math.sin(theta * 4 + warp);
    const dx = radius * r * Math.sin(theta) * scale;
    const warpRim = form === cylinder ? Math.pow(y, 4) * (.044 + .049 * Math.cos(theta * 2 + warp)) : 0;
    const h = y * (1 - chip) + r * (glazed ? .002 : .011) * Math.cos(theta * 3 + warp) - warpRim;
    return [cx + dx, cy + (upsideDown ? 1 - h : h) * height - q.slope * dx,
      cz + radius * r * Math.cos(theta) * scale];
  }));
  const surface = (p, hex, k, shade, map, normals, tint) => {
    if (upsideDown) {
      p.reverse();
      if (map) map.reverse();
      if (normals) normals.reverse();
      if (tint) tint.reverse();
    }
    q.polygon(p, hex, k, shade, map, normals, tint);
  };
  const tangent = (j, k) => {
    const a = profile[j], b = profile[j + 1];
    let u = radius * (b[0] - a[0]), v = height * (b[1] - a[1]);
    if (glazed && k >= 0 && k < rings - 1 && k !== rim && j !== rim) {
      const p = profile[k], t = profile[k + 1];
      const x = radius * (t[0] - p[0]), y = height * (t[1] - p[1]);
      const aspect = Math.hypot(u, v) / Math.hypot(x, y);
      if (u * x + v * y > .85 * (x*x + y*y) * aspect) {
        u += aspect * x;
        v += aspect * y;
      }
    }
    const length = Math.hypot(u, v);
    return angles.map(t => [v * Math.sin(t) / length, (upsideDown ? u : -u) / length, v * Math.cos(t) / length]);
  };
  for (let j = 0; j < rings - 1; j++) {
    const [r0, y0] = profile[j], [r1, y1] = profile[j + 1];
    const lo = tangent(j, j - 1), hi = glazed ? tangent(j, j + 1) : lo;
    const exposed = glazed && j < 4 && form !== knob;
    const col = exposed ? 0xc29972 : tone;
    const band = j > rim ? .77 : .98;
    const a = j === rim ? 1.24 : band * (.66 + .41 * blend(y0, 0, .8));
    const b = j === rim ? 1.24 : band * (.66 + .41 * blend(y1, 0, .8));
    for (let i = 0; i < n; i++) {
      const u = i / n, v = (i + 1) / n;
      const p = [points[j][i], points[j][i + 1], points[j + 1][i + 1], points[j + 1][i]];
      const normal = [lo[i], lo[i + 1], hi[i + 1], hi[i]];
      const coords = [[u, 1 - y0], [v, 1 - y0], [v, 1 - y1], [u, 1 - y1]];
      const f = [a, a, b, b];
      if (!r0 || !r1) for (const list of [p, normal, coords, f]) list.splice(!r0 ? 0 : 2, 1);
      surface(p, col, exposed ? CLAY : tile, 1, coords, normal, f);
    }
  }
  if (!full) for (const i of [0, n]) {
    const end = form[0].length * 2 - 1;
    for (let j = 0; j < rim; j++) {
      const p = [points[j][i], points[end - j][i], points[end - j - 1][i], points[j + 1][i]];
      surface(i ? p : p.reverse(), glazed ? 0xbca988 : 0xc69166, SECTION, .98);
    }
  }
}

function stand(q, green, x, y, z, levels, detail = false, cut = false) {
  // The inclination is taken up in the clay support. The saggars stand
  // plumb. The number, seating and order show one possible firing load.
  const count = detail ? 36 : 15;
  const center = h => [x, y + h, z];
  const section = cut ? { from: 1.08, arc: TAU - 2.16 } : {};
  vessel(q, support, center(0), .094, .052, 0xa17d61, { count });
  for (let j = 0; j < levels; j++) {
    const seat = .052 + .145 * j;
    vessel(q, roundCase, center(seat), .123, .12, j % 2 ? 0x8d7462 : 0xa48466,
      { count, ...section });
    if (detail || j === levels - 1) {
      for (let dot = 0; dot < 3; dot++) {
        const a = TAU * dot / 3, dx = .030 * Math.sin(a);
        stone(q, x + dx, y + seat + .015 - q.slope * dx, z + .030 * Math.cos(a),
          .014, .014, .0105, 0xe9d9bb, CLAY, 6);
      }
      vessel(green, bowl, center(seat + .024), .081, .072,
        [0x85afa5, 0x718f7b, 0x92b8ad][j], { count, glazed: true });
    }
    if (j < levels - 1 || cut) {
      vessel(q, lid, center(seat + .12), .124, .025, 0xb7936d, { count, ...section });
    }
  }
}

function examples(q, green) {
  for (const p of seats) stand(q, green, ...p);
  vessel(q, cylinder, minor[0], .09, .101, 0x9b7657);
  vessel(q, flaredCase, minor[1], .119, .19, 0x93775b);
}

function spoil(q, side, surface) {
  // Truncated lips of the sherd banks. Only a narrow slice of the reported
  // waste deposit is included beside the kiln.
  for (let i = 0; i < 188; i++) {
    const x = -21.85 + 43.80 * q.rand();
    const z = side * (.844 + 1.14 * q.rand());
    if (gap(x, side) > .1 && Math.abs(z) < 1.45) continue;
    const y = surface(x, z);
    const r = .051 + q.rand() ** 1.5 * .089;
    stone(q, x, y - .115, z, r * 1.75, r, .107 + r * .52,
      i % 3 ? pick(q, weathered) : pick(q, stoneColors), i % 2 ? BRICK : ROCK, 5);
  }
  for (let i = 0; i < 90; i++) {
    const x = -20.8 + (i + q.rand()) * .46;
    if (gap(x, side) > .1 || Math.abs(x) < 3.7) continue;
    const z = side * (.491 + .307 * q.rand());
    const y = surface(x, z) - .078;
    stone(q, x, y, z, .142 + q.rand() * .145, .15, .104 + q.rand() * .09, pick(q, weathered));
    if (i % 2) {
      const z = side * (.31 + q.rand() * .157);
      stone(q, x, -.017, z, .032 + q.rand() * .106, .091, .048, pick(q, weathered), ROCK, 4);
    }
  }
  for (let i = 0; i < 26; i++) {
    const x = -20.83 + (i + q.rand()) * 1.59;
    const z = side * (1.14 + .77 * q.rand());
    const isGreen = i % 4 === 1;
    const from = TAU * q.rand(), arc = .76 + 2.67 * q.rand();
    const mid = from + arc / 2, reach = isGreen ? .041 : .066;
    const dx = reach * Math.sin(mid);
    const y = surface(x + dx, z + reach * Math.cos(mid)) + GRADE * dx - (isGreen ? .041 : .064);
    vessel(q, isGreen ? bowl : i % 7 ? roundCase : cylinder, [x, y, z],
      isGreen ? .094 : .124, isGreen ? .084 : .119,
      isGreen ? 0x729888 : i % 2 ? 0x9b7759 : 0xb38a65, {
        count: 5, from, arc, broken: true, glazed: isGreen,
      });
  }
}

function pad(q, x, z, w, d, contacts, lift = 0) {
  q.surface(span(x - w / 2, x + w / 2, Math.round(w / .018)),
    span(z - d / 2, z + d / 2, Math.round(d / .018)), lift, 0xb9a782, SAND, (a, b) => {
      let shadow = 1;
      for (const [u, v, r] of contacts) {
        const k = ((a - u) ** 2 + (b - v) ** 2) / (r * r);
        if (k < 3.25) shadow *= .21 + .79 * blend(k, .31, 2.54);
      }
      return shadow;
    });
}

function types(q, green) {
  // An isolated comparison of the forms on the excavation plates. Its
  // horizontal tray is a modern display convention, outside the site cut.
  block(q, 0, -.064, 0, 1.212, .038, .66, 0x664b37, BED, .012);
  block(q, 0, -.026, 0, 1.192, .026, .64, 0xa18a67, SAND, 0, 1, true);
  pad(q, 0, 0, 1.192, .64, [
    [-.381, -.085, .10], [-.38, .173, .116], [.46, -.18, .093], [.358, .131, .084],
    [.105, .155, .073], [.137, -.113, .069], [-.093, -.183, .061], [-.139, .117, .081],
  ]);
  stand(q, green, -.381, 0, -.085, 2, true, true);
  vessel(q, lid, [-.38, 0, .173], .121, .028, 0xb08c68, { count: 38 });
  vessel(q, cylinder, [.46, 0, -.18], .09, .1, 0x86634f, { count: 38 });
  vessel(q, flaredCase, [.358, 0, .131], .108, .161, 0x9f7d5e, { count: 38 });
  vessel(green, bowl, [.105, 0, .155], .113, .078, 0x769784, { count: 42, glazed: true });
  vessel(green, flask, [.137, 0, -.113], .087, .261, 0x63897e, { count: 44, glazed: true });
  vessel(green, knob, [-.093, 0, -.183], .06, .046, 0x809f97, { count: 36, glazed: true });
  // A broken pale bowl lies upside down in a wider dark one, as in
  // plate 5. Their juxtaposition is a display arrangement.
  vessel(green, bowl, [-.139, 0, .117], .116, .077, 0x596e62,
    { count: 31, from: .69, arc: 4.85, broken: true, glazed: true });
  vessel(green, bowl, [-.139, .039, .117], .077, .055, 0xa6b7a4,
    { count: 32, from: .47, arc: 5.21, glazed: true, broken: true, upsideDown: true });
}


// The section and the load share one cut stack. A single bay is
// detached so it can be turned even when the rest of the kiln is hidden.
function cutaway(T, group, earth, green) {
  const a = START + 8 * BAY, b = a + BAY;
  const shell = batch(T, group, 'vault', earth, 40409);
  const pots = batch(T, group, 'vessels', green, 4437);
  const sample = batch(T, group, 'studyBase', earth, 417);
  const clay = batch(T, group, 'cases', earth, 2908);
  const glaze = batch(T, group, 'bowls', green, 903);
  block(shell, (a + b) / 2, -.192, 0, BAY, .142, 1.312, 0x806249, LAYERS, .007);
  block(shell, (a + b) / 2, -.05, 0, BAY, .05, WIDTH, 0xc6a882, SAND, 0, 1, true);
  for (const s of sides) {
    block(shell, (a + b) / 2, -.05, s * .565, BAY, .05, .18, 0x816346, CLAY, .003);
  }
  bedFace(shell, 8, true);
  dividers(shell, 8, 9);
  wallLength(shell, -1, a, b, 7, 8);
  vault(shell, -1, a, b, false);
  for (const [x0, x1] of [[a, a + .345], [b - .346, b]]) {
    wallLength(shell, 1, x0, x1, 7, 8);
    vault(shell, 1, x0, x1, false);
  }
  stand(shell, pots, ...seats[2]);
  stand(shell, pots, ...seats[4]);
  stand(shell, pots, ...seats[5]);
  stand(shell, pots, ...seats[8]);
  vessel(shell, cylinder, minor[0], .09, .101, 0x9b7657);
  const [x, , z] = seats[3];
  stand(clay, glaze, ...seats[3], true, true);
  block(sample, x, -.081, z, .317, .031, .305, 0x84674e, LAYERS, .005);
  block(sample, x, -.05, z, .313, .05, .301, 0xc6a882, SAND, 0, 1, true);
  pad(sample, x, z, .313, .301, [[x, z, .088]]);
  for (const q of [shell, pots, sample, clay, glaze]) q.finish();
}

export function build(T) {
  const root = new T.Group();
  const body = new T.Group(), tray = new T.Group(), exhibit = new T.Group();
  body.name = 'kilnSite';
  tray.name = TOOLS;
  tray.position.z = 3.2;
  exhibit.name = FRAME;
  exhibit.position.z = -3.2;
  root.add(body, tray, exhibit);
  const map = texture(T);
  const earth = new T.MeshStandardMaterial({
    map, vertexColors: true, side: T.DoubleSide, roughness: .94, metalness: 0,
  });
  const green = new T.MeshStandardMaterial({
    map, vertexColors: true, side: T.DoubleSide, roughness: .24, metalness: 0,
  });
  const back = batch(T, body, 'firingBed', earth, 125);
  const near = batch(T, body, 'nearBank', earth, 5938);
  const ware = batch(T, body, 'load', green, 788);
  bed(back);
  lowerEnd(back);
  dividers(back);
  flue(back);
  for (const [s, q] of [[-1, back], [1, near]]) {
    const surface = bank(q, s);
    lowerSide(q, s);
    walls(q, s, surface);
    vault(q, s);
    channel(q, s);
    spoil(q, s, surface);
  }
  examples(back, ware);
  for (const q of [back, near, ware]) q.finish();
  const tools = batch(T, tray, 'saggars', earth, 29834, 0);
  const celadon = batch(T, tray, 'celadons', green, 5109, 0);
  types(tools, celadon);
  tools.finish();
  celadon.finish();
  cutaway(T, exhibit, earth, green);

  const caption = [
    '황해남도 봉천군 봉암리에서 발굴한 고려 초기의 청자 가마입니다. 천장과 그릇 배치는 추정했습니다.',
    'Early Goryeo celadon kiln at Pongam-ri in Pongchon County, South Hwanghae. The vault and firing load are estimates.',
  ];
  const cut = [TOOLS, 'kilnSite'];
  function view(label, note, position, target, fov, hide = [TOOLS, FRAME], mode = 'orbit') {
    return { label, note, position, target, fov, hide, mode };
  }
  const views = [
    view(['비탈을 오른 가마', 'Climbing kiln'],
      ['낮은 쪽 아궁이에서 높은 쪽 굴뚝까지 약 44m입니다. 둥근 천장은 가운데 세 칸만 복원했습니다.',
        'The kiln runs uphill for about 44 m from firebox to chimney. Only three central bays have a reconstructed vault.'],
      [-36.82, 48.47, 90.87], [-.1, -1.47, 0], 17.35),
    view(['아궁이와 돌바닥', 'Firebox and stone paving'],
      ['깊이 80cm의 아궁이에서 가마 안쪽으로 약 2.1m까지 긴 돌을 깔았습니다.',
        'Long stones pave the first 2.1 m of the kiln beyond the 80 cm deep firebox.'],
      [-22.68, -.524, 1.535], [-21.34, -3.665, 0], 45),
    view(['모래 바닥과 간벽돌', 'Sand bed and dividers'],
      ['모래를 5cm 깐 바닥에 약 2.25m 간격으로 벽돌 세 장씩 놓아 불길이 지날 틈을 냈습니다.',
        'Three bricks cross the 5 cm sand bed at intervals of about 2.25 m, leaving gaps for the hot gases.'],
      [-13.42, -.075, -1.03], [-12.328, -1.985, .04], 37),
    view(['두 돌 사이의 출입구', 'Stone-framed opening'],
      ['옆벽에 남은 돌 한 쌍과 숯층으로 미루어 그릇이나 땔감을 넣던 자리로 봅니다.',
        'Paired stones and charcoal along the side suggest openings for loading pottery or adding fuel.'],
      [-7.44, .15, 2.04], [-6.825, -1.005, .625], 42),
    view(['궁륭 천장의 단면', 'Cutaway of the vault'],
      ['한 칸을 떼어 앞벽 일부를 걷어 냈습니다. 벽돌을 둥글게 쌓은 궁륭의 높이는 약 1m로 추정했습니다.',
        'One bay with part of the near wall removed. The reconstructed brick vault rises about 1 m above the floor.'],
      [-2.098, 1.247, .136], [-.085, .214, -3.351], 35.5, [...cut, 'studyBase']),
    view(['번조실 안쪽', 'Inside the firing chamber'],
      ['그릇을 굽던 좁은 통로를 낮은 눈높이에서 봅니다. 출입구와 간벽돌로 약 17칸을 짐작합니다.',
        'A low view along the narrow chamber. Openings and divider bricks suggest about 17 bays.'],
      [-.965, .274, .01], [.634, .34, -.189], 72, [TOOLS, FRAME], 'look'),
    view(['갑발 속의 완', 'Bowls inside saggars'],
      ['갑발은 그릇에 재가 닿는 것을 막습니다. 출토된 흰 내화토 받침을 참고해 세 단으로 쌓은 모습을 추정했습니다.',
        'Saggars kept ash off the bowls. White clay supports were found at the kiln. The three tiers show one possible arrangement.'],
      [.105, .314, -2.427], [-.083, .122, -3.394], 43, [...cut, 'vault', 'vessels']),
    view(['굴뚝 밑자리', 'Chimney base'],
      ['마지막 칸보다 60cm 낮은 자리에 벽돌을 둥글게 둘렀습니다. 굴뚝 윗부분의 높이는 알려지지 않았습니다.',
        'The circular brick base sits 60 cm below the last bay. The height of the chimney above it is unknown.'],
      [19.916, 4.95, .91], [21.375, 2.927, 0], 42),
    view(['출토품의 모양', 'Vessels and kiln furniture'],
      ['출토 사진을 토대로 무늬 없는 청자와 사발형, 원통형, 화분형 갑발을 나란히 놓았습니다.',
        'A study of plain celadon with bowl-shaped, cylindrical and flowerpot-shaped saggars, based on excavation photographs.'],
      [.279, 1.284, 5.859], [0, .037, 3.2], 20.3, ['kilnSite', FRAME]),
  ];
  return { root, views, caption };
}
