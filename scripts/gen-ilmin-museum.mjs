// 일민미술관, the former Dong-A Ilbo building at the Sejong-daero corner.
// node scripts/gen-ilmin-museum.mjs [--write | --check]
// Reference views only. The tilework, glazing and reliefs below are all drawn here.
// West elevation (2005) https://commons.wikimedia.org/wiki/File:Ilmin_Museum_of_Art.jpg
// Door (2012) https://commons.wikimedia.org/wiki/File:Ilmin_Museum_of_Art_entrance.JPG
// Oriel (2012) https://commons.wikimedia.org/wiki/File:Ilmin_Museum_of_Art_building.JPG
// North return (2013) https://commons.wikimedia.org/wiki/File:Seoul_centre_081.JPG
// The six plan vertices and main roof come from the game. Depths, finishes,
// rear openings and the extent of the high service bay are estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { decodeChunk } from '../src/chunk-format.js';
import { isWindowLit, windowBuildingSeed } from '../src/night-windows.js';
import { FILES, heightAt } from './bake-props.mjs';
import { fixed, installRetail } from './lib/retail-install.mjs';
import { hash, pack } from './lib/namsan-hotels.mjs';
import { kit, mix, pair } from './lib/severance-towers.mjs';
import { masonry } from './lib/seoul-icons/masonry.mjs';

const { abs, cos, floor, hypot, max, min, PI, sin } = Math;
const read = file => readFileSync('public/chunks/' + file);
const { origin } = JSON.parse(read('manifest.json'));
const { buildings } = decodeChunk(Uint8Array.from(read('c_-1_-1.bin')).buffer);
const host = buildings[14];
assert.equal(createHash('sha256').update(JSON.stringify(host)).digest('hex'),
  '1d04782c363314ab8096f46d2e2375c709e75a53b87890b80b4230f707f7611b', 'Review changed museum parcel');
const points = Array.from({ length: 6 }, (_, i) => [host.pts[2*i], host.pts[2*i+1]]);
const mean = fn => points.reduce((a, p) => a + fn(...p), 0) / points.length;
const x = mean(x => x), z = mean((_, z) => z), dem = heightAt(x, z);
const id = 'ilmin-museum', seed = windowBuildingSeed(x, z);
const roof = min(dem, mean(heightAt)) - dem + host.h;
const coping = roof + 1.14, serviceTop = coping + 2.43;
const local = ([u, v]) => [fixed(u - x), fixed(v - z)];

// Same mounting row in the bake source and its 1 km runtime tile. Leave the
// original streamed parcel, road layer, signed shops and worker collider intact.
function removeAwning(updates) {
  assert.equal(FILES[5], 'commercial-awning');
  const row = '[5,-38.1,38.7,-373.8,-1.54],';
  for (const file of ['bake.json', 'bake_-1_-1.json']) {
    const source = read(file).toString(), next = source.replace(row, '');
    assert.ok(!next.includes('[5,-38.1,38.7,-373.8,'), 'Review moved or duplicated awning');
    if (next !== source) updates.set('chunks/' + file, Buffer.from(next));
  }
}

// The fallback is a stone museum, even before the detailed mesh loads.
// A plain wall here would receive an extra stair tower in front of the doors.
function fitMuseum(updates) {
  removeAwning(updates);
  const key = 'data/building-colors.json';
  const source = readFileSync('public/' + key, 'utf8'), palette = JSON.parse(source);
  const entry = {
    n: '일민미술관', lat: +(origin.lat - z / origin.kz).toFixed(8), lon: +(origin.lon + x / origin.kx).toFixed(8),
    r: 3, wall: '#c5af99', roof: '#65625c', accent: '#605447', style: 'stone', windows: 'piers',
  };
  const existing = palette.buildings.filter(b => b.n === entry.n ||
    hypot((b.lon-entry.lon)*origin.kx, (b.lat-entry.lat)*origin.kz) < (b.r || 18));
  if (existing.length) assert.deepEqual(existing, [entry]);
  else {
    // Leave generated area runs together at the start of the registry.
    const lines = source.split('\n'), first = lines.indexOf('  "buildings": [') + 1;
    assert.ok(first > 0);
    let index = first;
    while (palette.buildings[index - first]?.area) index++;
    lines.splice(index, 0, '    ' + JSON.stringify(entry) + ',');
    const next = lines.join('\n');
    palette.buildings.splice(index - first, 0, entry);
    assert.deepEqual(JSON.parse(next), palette);
    updates.set(key, Buffer.from(next));
  }
}

const k = kit({ id, x, z }, [
  ['bronze', [67, 58, 50]], ['edge', [131, 119, 100]], ['iron', [47, 50, 49]],
  ['nickel', [176, 174, 165], [13, 12, 10]], ['jamb', [151, 131, 109]],
  ['cream', [215, 196, 166]], ['cut', [198, 190, 179]], ['shadow', [103, 96, 88]],
  ['slate', [98, 95, 90]], ['bulb', [159, 145, 122], [255, 221, 164]],
  ['leaf', [97, 119, 56]], ['brass', [175, 144, 89], [51, 35, 17]], ['lit', [234, 229, 218], [188, 178, 154]],
], .62, 512, 512, { detailWithin: 160 });
const { strip, box, put, cell, uv, detail, write } = k;
const sides = points.map((p, i) => strip(p, points[(i + 1) % points.length]));
const [notch, southWest, west, north, east, southEast] = sides;
const W = west.length, C = W * .625; // measured from the south, the viewer's right
const plan = (s, a, d) => { const [u, , v] = s.p(a, 0, d); return [u, v]; };
const front = (a, d) => plan(west, C - a, d);
const { wall, area, ring, line, plane, turned } = masonry(k, front, 0);
const coll = [], plat = [];
const base = .97, face = .245, stone = .29, skin = ['tile', 4.51, 4];
const grey = ['granite', 5.4, 2.56], rows = [5.69, 10.59, 15.49, 20.39];
const tone = (rgb, t) => rgb.map(v => v + t);
const rock = (i, j) => (hash(i, j) - .5)*18 + (hash(i + 37, j) > .92 ? -27 : 0);
const still = (rgb, n = [3, 3, 4]) => pair(rgb, n);

// Small buff glazed tiles with recessed joints and variations in firing.
cell('tile', 0, 0, 260, 244, (u, v, i, j) => {
  const a = floor(i/8), b = floor(j/6), t = hash(a, b);
  const joint = i % 8 === 0 || j % 6 === 0;
  const bevel = i % 8 === 1 || j % 6 === 1 ? 6 : 0;
  const color = mix([190, 163, 134], [230, 210, 186], t * .46 + .27);
  return still(tone(color, joint ? -23 : bevel + (hash(i, j) - .5)*9));
});
cell('granite', 0, 248, 260, 132, (u, v, i, j) => {
  const a = floor(i/64), b = floor(j/32);
  const groove = i % 64 === 0 || j % 32 === 0;
  return still(tone([183, 176, 166], groove ? -51 : rock(i, j)*.7 + 13*(hash(a, b) - .5)));
});
cell('ashlar', 0, 384, 100, 100, (u, v, i, j) =>
  still(tone([193, 185, 177], rock(i, j) - 22*(v > .97 || u < .015))));
// Alternating eggs and leaves carved into the granite reveals.
cell('egg', 104, 384, 36, 100, (u, v, i, j) => {
  const a = u*2 - 1, b = (v*3 % 1)*2 - 1, r = hypot(a*1.19, b*1.1);
  const indent = abs(r - .85) < .14 || abs(a) > .9;
  return still(tone([193, 184, 173], rock(i, j)*.55 + (indent ? -46 : 19 - 29*b - 13*a)));
});
cell('scroll', 144, 384, 68, 100, (u, v, i, j) => {
  const a = abs(u - .5)*2, b = abs(v - .5)*2, r = hypot(a - .51, (b - .6)*1.45);
  const rim = min(a, 1-a, 1-b) < .06 || abs(r-.35) < .08 || abs(a*.31 - b) < .09;
  return still(tone([158, 148, 132], rock(i, j) + (rim ? -49 : 24 - 16*sin(b*PI*3))));
});
cell('shutter', 216, 384, 44, 100, (u, v, i, j) =>
  still(tone([105, 104, 99], j % 6 === 0 ? -59 : (j % 6)*6 - 14)));

// A deep upper sash has a short transom and two tall leaves. Preserve the
// worker's occupancy seed and sample the same floor/bay at each window centre.
// Both sides of the day/night atlas keep bars and dark rooms non-emissive.
function pane(name, left, top, width, height, kind, variant, lit) {
  cell(name, left, top, width, height, (u, v, i, j) => {
    const ground = kind === 'lobby', door = kind === 'door', a = abs(u - .5);
    const bar = door ? a > .424 || a < .035 || v > .885 || abs(v-.134)<.024 :
      ground ? a > .465 || abs(a-.247)<.036 || (a<.247 && a<.012) ||
        (a<.247 ? abs(v-.17)<.024 || abs(v-.6)<.022 : abs((v*4+.5)%1-.5)<.038) :
      a > .442 || a < .019 || abs(v-.167)<.022 || abs(v-.683)<.011;
    const rim = bar || v < .03 || v > .966;
    if (rim) return still(tone(door ? [66, 48, 35] : ground ? [134, 128, 115] : [66, 56, 47], i % 5 - j % 8));
    const blind = !ground && !door && variant === 1 && v > .18 && v < .8;
    const skyline = v > .3 + .23*hash(floor(u*7), variant);
    const shade = (skyline ? -17 : 6) + (u < .5 ? -6 : 3) - (v < .11 ? 26 : 0);
    const ceiling = v > .245 && v < .273 && u > .13 && u < .87;
    const glow = variant < 2 ? [235, 192, 134] : [207, 211, 199];
    const sky = variant === 2 ? [163, 185, 203] : [125, 146, 158];
    const day = blind ? tone([155, 158, 145], (j%4)*4) :
      tone(mix(sky, [39, 47, 52], min(1, v*.62 + .16 + (ground || door ? .24 : 0))), shade);
    const night = !lit ? [8, 12, 17] : ceiling && !blind ? [245, 224, 183] :
      mix(glow, [108, 77, 47], min(1, v*.76 + (blind ? .08 : 0)));
    return pair(day, night);
  });
}
for (let i = 0; i < 8; i++) {
  pane('pane'+i, 264 + i%4*62, floor(i/4)*124, 60, 122, 'sash', i%4, i >= 4);
}
pane('lobby', 264, 248, 122, 126, 'lobby', 0, true);
pane('closed', 388, 248, 122, 126, 'lobby', 1, false);
pane('door', 264, 376, 96, 116, 'door', 0, true);
cell('cornice', 364, 376, 144, 32, (u, v, i, j) => {
  const leaf = abs(sin(PI*10*u)*.63 + .29 - v);
  const ridge = abs(v-.5) > .40 || leaf < .108;
  return still(tone([123, 115, 103], rock(i, j)*.5 + (ridge ? 47 : -20) - 15*v));
});


// Survey of worker #14, in perimeter order. These 30 columns still carry
// seven rows on the original block, underneath the five-storey cladding.
const counts = [1, 2, 10, 5, 9, 3];
function occupied(s, c, y) {
  const i = sides.indexOf(s), start = counts.slice(0, i).reduce((a, b) => a+b, 0);
  const bay = start + floor(c / s.length * counts[i]);
  return isWindowLit(y < 4 ? 'retail' : 'office', 'night', seed, bay, floor(y*7/(roof-.9)));
}
function windowHole(s, c, f, width, h, placement = c) {
  const lit = occupied(s, placement, f + h/2);
  const variant = floor(hash(floor(placement*10), floor(f)) * 4);
  return { c, f, w: width, h: f + h, q: .164, floor: 'edge',
    draw(t, { a, b, d, h: top, face: wallD }) {
      put(t, a, b, f, top, d, 'pane' + (variant + (lit ? 4 : 0)));
      if (s === west || s === north) {
        // The deep, square reveal remains in standard mode. The raised
        // bronze transom, narrow central bar and lip use the near range.
        detail(() => {
          const cross = top - h*.167;
          box(t, a, b, cross-.05, cross+.045, d, d+.063, 'bronze');
          put(t, c-.021, c+.021, f, top, d+.029, 'bronze');
          put(t, a, b, cross+.014, cross+.036, d+.067, 'edge');
          put(t, a-.037, b+.037, f-.075, f, wallD+.022, 'edge');
        });
      }
    } };
}
function lobbyHole(s, c, w, blind = false) {
  const top = 3.95;
  return { c, w, f: base, h: top, q: .159, floor: 'cut',
    draw(t, { a, b, d }) {
      put(t, a, b, base, top, d, blind ? 'shutter' : occupied(s, c, 1.65) ? 'lobby' : 'closed');
      if (blind) return;
      for (const j of [-1, 1]) {
        const u = c + j*w*.248;
        box(t, u-.056, u+.056, base, top, d, d+.10, 'nickel');
      }
      box(t, a, b, top-.57, top-.46, d, d+.063, 'nickel');
      if (s !== west && s !== north) return;
      for (const u of [a-.16, b]) {
        box(t, u, u+.16, base, top, face, .308, 'cut');
        detail(() => k.tiled(t, u+.022, u+.138, base, top, .316, 'egg', .116, .53));
      }
      box(t, a-.16, b+.16, top, top+.14, face, .318, 'cut');
      box(t, c-.32, c+.32, top+.16, top+.98, face, .306, 'cut');
      put(t, c-.315, c+.315, top+.17, top+.97, .312, 'scroll');
    } };
}

// Mitres use the turn of the actual parcel, including the inward notch at
// the south end. Coping covers the worker's 1 m roof guard without replacing it.
const turn = (p, q) => (p.dx*q.dz - p.dz*q.dx)/(1 + p.dx*q.dx + p.dz*q.dz);
function extents(s, d) {
  const i = sides.indexOf(s);
  return [-d*turn(sides[(i+5)%6], s), s.length + d*turn(s, sides[(i+1)%6])];
}
function band(s, y, d, Y, D, name) {
  const [a, b] = extents(s, d), [l, r] = extents(s, D);
  k.face([s.p(a, y, d), s.p(l, Y, D), s.p(r, Y, D), s.p(b, y, d)], uv(name));
}
function pilaster(s, c) {
  const a = c - .45, b = c + .45;
  box(s, a, b, base, 23.35, face, .343, 'jamb');
  area(s, a, b, base, 23.35, .35, skin);
  for (const [y, Y, w, d, name] of [[23.32, 23.49, .59, .467, 'cut'],
    [23.49, 23.68, .55, .391, 'cream'], [23.68, 23.95, .49, .356, 'cream']])
    box(s, c-w, c+w, y, Y, face, d, name);
  detail(() => {
    for (const j of [-1, 1]) {
      const u = c+j*.405;
      put(s, u-.074, u+.074, base, 23.32, .357, 'jamb');
      box(s, u-.036, u+.036, base, 23.32, .35, .38, 'cream');
      box(s, u-.055, u+.055, 23.49, 23.95, .39, .443, 'cut');
    }
    box(s, c-.21, c+.21, 23.39, 23.81, .43, .50, 'cut');
  });
}

function elevation(s, bays, piers = []) {
  const [a, b] = extents(s, face), [l, r] = extents(s, stone);
  const upper = [], lower = [];
  for (const [c, type] of bays) {
    const small = type === 'short', twin = type === 'pair';
    for (const f of rows) {
      if (twin) {
        for (const j of [-1, 1]) upper.push(windowHole(s, c+j*.682, f, 1.076, 2.82));
      } else upper.push(windowHole(s, c, f+(small ? .56 : 0), small ? .92 : .934, small ? 1.70 : 2.82));
    }
    if (!small) lower.push(lobbyHole(s, c, twin ? 2.32 : 1.14));
  }
  if (s === north) lower.push(lobbyHole(s, 15.125, 3.16, true));
  const sections = s === west ? [[a, C-1.04], [C+1.04, b]] : [[a, b]];
  for (const [u, v] of sections) {
    area(s, u === a ? l : u, v === b ? r : v, -1.30, base, stone, grey);
    wall(s, u, v, base, 5.31, lower.filter(o => o.c > u && o.c < v), skin, 'cut', face);
  }
  wall(s, a, b, 5.31, coping-.275, upper, skin, 'jamb', face);
  if (s === west) {
    s.cap(l, C-1.04, base, face, stone, uv('cut'));
    s.cap(C+1.04, r, base, face, stone, uv('cut'));
  } else band(s, base, stone, base, face, 'cut');
  band(s, 23.25, face, 23.32, .308, 'jamb');
  band(s, 23.32, .308, 23.44, .308, 'cream');
  band(s, 23.44, .308, 23.44, face, 'cut');
  band(s, coping-.275, face, coping-.15, .383, 'shadow');
  band(s, coping-.15, .383, coping, .383, 'slate');
  if (s === west || s === north)
    k.tiled(s, 0, s.length, coping-.15, coping, .392, 'cornice', 1.4, .15);
  band(s, coping, .383, coping, -.22, 'nickel');
  band(s, coping, -.22, roof-.02, -.22, 'shadow');
  for (const c of piers) pilaster(s, c);
}

// North to south: single, two paired bays, oriel, two paired bays, single,
// two paired bays. The exhibition hanging rail spans only the northern pair.
const pitch = 3.81;
const bays = [-3, -2, -1, 1, 2, 3, 4, 5].map(i => [C-i*pitch, abs(i) === 3 ? 'single' : 'pair']);
elevation(west, bays, [-2.5, -1.5, 1.5, 2.5, 3.5, 4.5, 5.5].map(i => C-i*pitch));
elevation(north, [[1.89, 'single'], [5.7, 'pair'], [9.51, 'pair'],
  [13.47, 'short'], [15.87, 'short'], [17.45, 'short']], [3.8, 7.61, 11.42]);
elevation(east, Array.from({length: 8}, (_, i) => [(i+.5)*east.length/8, 'short']));
elevation(southEast, [2.28, 6.35, 10.46].map(c => [c, 'short']));
elevation(southWest, [[1.73, 'single'], [4.45, 'single']]);
elevation(notch, []);


// The four-storey oriel has a narrower central face, two canted returns,
// a splayed underside and a round stone rosette on its raised crown.
function oriel() {
  const outline = (w, d, a) => [[w, .21], [a, d], [-a, d], [-w, .21]].map(p => front(...p));
  const body = outline(2.19, 1.44, .86);
  const lip = outline(2.27, 1.54, .90), foot = outline(2.04, 1.27, .77);
  const top = coping + .41;
  const lift = ([u, v], y) => [u, y, v];
  function frieze(lo, y, hi, Y, name) {
    for (let i = 0; i < 3; i++)
      k.face([lift(lo[i], y), lift(hi[i], Y), lift(hi[i+1], Y), lift(lo[i+1], y)], uv(name));
  }
  frieze(foot, 4.71, lip, 5.11, 'slate');
  frieze(lip, 5.11, lip, 5.27, 'shadow');
  frieze(lip, 5.27, body, 5.31, 'cut');
  frieze(body, top-.30, lip, top-.16, 'jamb');
  frieze(lip, top-.16, lip, top, 'slate');
  plane(foot.map(p => lift(p, 4.71)), 'soffit', [0, -1, 0]);
  plane(lip.map(p => lift(p, top)), 'nickel');
  const back = strip(lip[3], lip[0]);
  put(back, 0, back.length, coping-.1, top, 0, 'shadow');
  for (let i = 0; i < 3; i++) {
    const s = strip(body[i], body[i+1]), c = s.length/2;
    const holes = rows.map(f => windowHole(west, c, f+.08, .932, 2.82, C+(1-i)*1.58));
    wall(s, 0, s.length, 5.31, top-.30, holes, skin, 'jamb');
    k.tiled(s, 0, s.length, top-.144, top-.004, .127, 'cornice', 1.4, .14);
    box(s, 0, s.length, 23.39, 23.55, 0, .086, 'cream');
    box(s, 0, s.length, 23.55, 23.67, 0, .051, 'cut');
    for (const u of [.087, s.length-.087])
      box(s, u-.041, u+.041, 5.31, 23.39, 0, .052, 'cream');
    if (i !== 1) continue;
    box(s, c-.277, c+.277, 5.16, 5.76, 0, .11, 'slate');
    put(s, c-.265, c+.265, 5.17, 5.75, .12, 'scroll');
    const y = 24.68;
    ring(s, c, y, .478, .565, 0, .127, 'cream', 20, 0, 2*PI);
    const at = (r, a, d) => s.p(c - cos(a)*r, y + sin(a)*r, d);
    const out = [s.dz, 0, -s.dx];
    for (let j = 0; j < 12; j++) {
      const a = j*PI/6;
      plane([at(0, a, .026), at(.484, a-PI/12, .026), at(.484, a+PI/12, .026)], 'bronze', out);
      plane([at(.072, a, .169), at(.297, a-.19, .147), at(.46, a, .088),
        at(.297, a+.19, .147)], 'cream', out);
      plane([at(0, a, .215), at(.089, a-PI/12, .147), at(.089, a+PI/12, .147)], 'cut', out);
    }
  }
  coll.push({ pts: lip.map(local), low: 4.71, h: fixed(top) });
}
oriel();

// Projecting lintel and granite reveals. The door stays behind the surround,
// in front of the live worker wall. Each stair has its own walking surface.
function entrance() {
  const ground = heightAt(...front(0, 1.78)) - dem;
  const sill = fixed(ground + .85), head = 3.37;
  const a = C-1.04, b = C+1.04;
  area(west, a, b, head, 5.31, face, skin);
  put(west, a, b, sill, head, .072, 'door');
  for (const j of [-1, 1]) {
    const u = C+j*.522;
    box(west, u-.51, u+.51, sill+.025, sill+.37, .072, .113, 'nickel');
    box(west, C+j*.073-.062, C+j*.073+.062, sill+.985, sill+1.356, .072, .176, 'nickel');
    for (const v of [u-.427, u+.427]) put(west, v-.014, v+.014, sill+.10, sill+.30, .117, 'edge');
    const start = j > 0 ? b : a-.56;
    box(west, start, start+.56, ground-.08, head+.57, .07, .362, 'cut');
    area(west, start, start+.56, ground-.08, head+.57, .371, grey);
    const jamb = j > 0 ? b : a-.187;
    box(west, jamb, jamb+.187, sill, head+.196, .353, .418, 'cut');
    k.tiled(west, jamb, jamb+.187, sill, head+.196, .425, 'egg', .187, .687);
    const plaque = C+j*2.01;
    box(west, plaque-.29, plaque+.29, 1.93, 2.50, face, .326, 'nickel');
    for (let i = 0; i < 3; i++)
      put(west, plaque-.193, plaque+.193, 2.14+.068*i, 2.15+.068*i, .331, 'lit');
    // Metal lanterns with an octagonal waist, paired caps and bronze stiles.
    const lamp = j*2.01;
    box(west, C-lamp-.094, C-lamp+.094, 3.18, 4.06, face, .413, 'iron');
    turned(lamp, .427, [[.071, 3.118], [.117, 3.20], [.117, 3.282]], 'iron', 8);
    turned(lamp, .427, [[.091, 3.282], [.091, 3.944]], 'bulb', 8);
    turned(lamp, .427, [[.117, 3.944], [.132, 4.013], [.024, 4.10]], 'iron', 8);
    for (const d of [-.065, 0, .065])
      box(west, C-lamp+d-.01, C-lamp+d+.01, 3.275, 3.955, .493, .529, 'iron');
  }
  box(west, a, b, head, head+.57, .072, .371, 'cut');
  area(west, a, b, head+.196, head+.57, .375, grey);
  box(west, a, b, head, head+.196, .372, .418, 'cut');
  // Rotate the same small relief for the horizontal stone above the doors.
  const [A, B, D, E] = uv('egg');
  for (let i = 0; i < 4; i++) {
    const l = a+i*.52;
    k.face([west.p(l, head, .425), west.p(l, head+.196, .425),
      west.p(l+.52, head+.196, .425), west.p(l+.52, head, .425)], [B, D, E, A]);
  }
  for (let i = 0; i < 5; i++) {
    const y = fixed(ground + .17*(i+1)), d = 1.94-.319*i;
    const back = i < 4 ? d-.319 : .07;
    box(west, a, b, i ? y-.17 : ground-.15, y, back, d, 'ashlar');
    put(west, a, b, y-.056, y-.033, d+.009, 'shadow');
    plat.push({ pts: [[a, d], [b, d], [b, back], [a, back]].map(([u, v]) => local(plan(west, u, v))), h: y });
  }
  // Planter blocks protect the two exposed sides of the stair.
  for (const j of [-1, 1]) {
    const m = C+1.30*j, l = m-.26, r = m+.26;
    box(west, l, r, ground-.15, .161, .351, 1.887, 'ashlar');
    box(west, l, r, .161, .36, .351, 1.887, 'iron');
    box(west, l+.027, r-.027, .36, .533, .77, 1.68, 'slate');
    box(west, l+.07, r-.07, .533, .693, .80, 1.63, 'hedge');
    detail(() => {
      for (let i = 0; i < 42; i++) {
        const u = m + (hash(i, 0)-.5)*.34, d = .82 + hash(i, 1)*.82;
        const leaf = west.p(u+(hash(i, 4)-.5)*.18, .72+.138*hash(i, 3), d+.04);
        const points = [west.p(u-.027, .665, d), leaf, west.p(u+.027, .665, d)];
        const color = uv(i%2 ? 'leaf' : 'hedge').slice(0,3);
        k.face(points, color);
        k.face(points.reverse(), color);
      }
    });
    coll.push({ pts: [[l,.36], [r,.36], [r,1.89], [l,1.89]].map(([u,v]) => local(plan(west, u, v))), h: .69 });
  }
}
entrance();


// Five small bronze hanja read from the right on the 2012 doorway. Neutral
// geometric strokes, independent of the museum's modern graphic identity.
const characters = {
  社:'20 32/03 53 17/37 3c/46 58/66 c6/91 9b/5b db',
  報:'31 38/12 52/04 64/15 16/55 56/07 67/19 59/38 3d/7c 71 c1 c4 94/76 c6 ba 8c/86 9a dc',
  日:'21 2c bc b1 21/26 b6',
  亞:'11 c1/41 45 15 18 48 4b/91 95 c5 c8 98 9b/0b db',
  東:'61 6d/02 c2/24 29 b9 b4 24/26 b6/68 3b 0c/68 9b cc',
};
for (let i = -2; i <= 2; i++) {
  const c = C+.492*i;
  box(west, c-.149, c+.149, 4.096, 4.412, face, .309, 'iron');
}
line(west, '社報日亞東', C, .492, .020, 4.382, 'brass', .321, characters, .61);
const title = 'ILMIN MUSEUM OF ART';
write((a, b) => north.p(.387+b, 15.73+a, .294), title, .037, 0, 'iron', .87);
write((a, b) => north.p(.41+b, 15.76+a, .353), title, .037, 0, 'lit', .73);

// Metal rails cast a shadow across the northern two bays. Keep the elevation
// legible without copying a rotating exhibition's banner or its artwork.
for (const u of [C+pitch*.566, C+pitch*2.434])
  box(west, u-.044, u+.044, 4.18, 23.22, .249, .502, 'slate');
for (const y of [4.18, 13.97, 18.88, 23.17])
  box(west, C+pitch*.566, C+pitch*2.434, y, y+.056, .431, .51, 'nickel');

// Short extra service storey over the east end of the Jong-ro return.
// The main roof itself belongs to the worker. Keep its open area accessible.
function serviceBay() {
  const outline = [plan(north, 11.42, face), plan(north, north.length+.25, face),
    plan(east, 7.32, face), plan(north, 11.42, -7.32)];
  for (const [i, p] of outline.entries()) {
    const s = strip(p, outline[(i+1)%4]), h = serviceTop, l = s.length;
    const holes = (i === 0 ? [2.05, 4.49, 6.13] : [l*.34, l*.66]).map(c => ({
      c, w: .91, f: h-1.75, h: h-1.09, q: .14, draw(t, o) {
        put(t, o.a, o.b, o.f, o.h, o.d, 'shutter');
      },
    }));
    wall(s, 0, l, i < 2 ? coping-.01 : roof-.01, h-.15, holes, skin, 'jamb');
    box(s, 0, l, h-.15, h, 0, .07, 'cut');
  }
  plane(outline.map(([u, v]) => [u, serviceTop, v]), 'slate');
  coll.push({ pts: outline.map(local), low: roof-.01, h: fixed(serviceTop) });
}
serviceBay();

const asset = await pack(k, k.png);
assert.ok(asset.tris <= 10000 && asset.buffer.length <= 1400000, 'Review museum budget');
const definition = {
  id, name: '일민미술관', gu: '종로구', h: fixed(serviceTop), r: 28,
  near: 620, pre: 125, ev: 290, yOff: 0, hostChunk: [-1, -1], emissiveNight: .92, coll, plat,
};
installRetail({ x, z, origin, dem, fitHeight: fitMuseum }, definition, asset, null, 'Ilmin Museum of Art');
