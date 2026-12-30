// Taebaek Paleozoic Natural History Museum: a white metal panel hall on a deck that the approach road runs under, a
// long green glass wing with projecting bays under a flat slab, the striped forecourt and the pole lined bridge head.
// Evidence and estimates: contributions/assets/eco-taebaek-paleozoic.json. Model +Z is the front, y = 0 the forecourt.
import { range, Resort } from './regional-landmarks/gangwon/ski-kit.mjs';
import { write } from './regional-landmarks/gangwon/hangul-strokes.mjs';

import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { PNG } from 'pngjs';
import { createLeveled, exportLeveled } from './lib/leveled-kit.mjs';
import { hexToLinear } from './lib/heritage-park-kit.mjs';
import { markHeritageGlb } from './lib/heritage-watermark.mjs';

const root = resolve(import.meta.dirname, '..');
const id = 'eco-taebaek-paleozoic';
const model = createLeveled({ flat: 'all', seed: 2010, matte: { rough: .61, metal: .064 } });
const s = new Resort(id, { seed: 2010 });
s.b = model.b;
function near(fn) {
  s.b = model.d;
  fn();
  s.b = model.b;
}
const C = { white: '#dfe3e5', joint: '#b9c0c4', deck: '#a4917c', deck2: '#8b7867', dark: '#2f3436', grey: '#a9b0ae', roof: '#a9b5ae', edge: '#8c9892', brick: '#a5583a', brick2: '#b9704b', pale: '#cbb695', rail: '#4b3630', pole: '#eceeec', stone: '#968b7e' };
const G = ['#3c7c74', '#4a8d77', '#326e67', '#519488'], D = 6.4;
const green = (x0, x1, y0, y1, z, n, m, fr = '#405753') => {
  const w = (x1 - x0) / n, h = (y1 - y0) / m; s.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], fr);
  near(() => range(n, i => range(m, j => { const a = x0 + i * w + .06, b = x0 + (i + 1) * w - .06, c = y0 + j * h + .06, d = y0 + (j + 1) * h - .06, lit = s.rng() < .07; s.face([[a, c, z + .06], [b, c, z + .06], [b, d, z + .06], [a, d, z + .06]], lit ? '#a8d9c4' : G[s.rng() * 4 | 0], { glow: lit, shade: lit ? undefined : [.8, .8, 1.15, 1.15] }); })));
};
// Metal panels: one quiet tone per panel over a darker joint.
const panels = (x0, x1, y0, y1, z, w = 2.4, h = 1.1) => { const n = Math.round((x1 - x0) / w), m = Math.round((y1 - y0) / h); w = (x1 - x0) / n; h = (y1 - y0) / m; s.face([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]], C.joint); near(() => range(n, i => range(m, j => s.face([[x0 + i * w + .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + j * h + .03, z + .03], [x0 + (i + 1) * w - .03, y0 + (j + 1) * h - .03, z + .03], [x0 + i * w + .03, y0 + (j + 1) * h - .03, z + .03]], C.white, { vary: .045 })))); };

// Deck over the road: slab, stepped fascia, columns, dark undercroft and the back wall.
s.box(-32, D - 1.5, 4.8, 57.4, D, 38.4, C.deck, { bottom: true, skip: 'b' }); s.box(-32, D - .5, 5, 58.4, D + .12, 39.4, C.deck, { bottom: true, skip: 'b' });
s.box(-32, D + .1, 18, 56, D + .16, 11.4, C.brick2); s.box(-55, D + .1, -1, 10, D + .15, 26, '#8b8a72');
for (let i = 0; i < 11; i++) { const x = -59 + i * 5.4; if (x > -44 && x < -33) continue; s.box(x, 0, 22.6, .9, D - 1.5, .9, C.deck2, { lo: .7, top: false }); s.box(x, 0, 16.4, .8, D - 1.5, .8, C.deck2, { lo: .6, top: false }); }
s.box(-32, -16, 4, 57, D - 1.5, 17, '#4a443e', { lo: .6, skip: 'b' }); s.box(-38.4, .04, 12.6, 9.6, 4.6, .3, '#786d62');
range(4, i => s.box(-56 + i * 3, 1, 12.6, 2.2, 3.9, .2, '#363b3d'));
s.box(-3.6, -16, 5, 1, D - .5, 38, C.deck2, { lo: .6 }); s.box(-60.4, -16, 5, 1, D - .5, 38, C.deck2, { lo: .6 });
for (const y of [.55, 1.05]) s.bar([-60.4, D + y, 24.4], [-3.6, D + y, 24.4], .06, .06, C.rail); range(30, i => s.box(-60.2 + i * 1.94, D + .1, 24.4, .07, D + 1.05, .07, C.rail, { skip: 'b' }));

// West hall.
{ const x0 = -49.5, x1 = -13.5, z0 = -14, z1 = 12, T = 17.2;
  s.box((x0 + x1) / 2, D, (z0 + z1) / 2, x1 - x0, T, z1 - z0, C.white, { skip: 'fr', lo: .9 }); panels(x0, x1, D + 1.4, T, z1, 1.85, 1.27);
  s.at(x1, 0, (z0 + z1) / 2, Math.PI / 2, () => panels(-13, 13, D, T, 0)); s.at(x0, 0, (z0 + z1) / 2, -Math.PI / 2, () => panels(-13, 13, D, T, .02));
  // Retain the historic stroke work above the continuous sun screen.
  s.at(0, 0, z1, 0, () => {
    s.box((x0 + x1) / 2, D, .012, x1 - x0, D + 1.4, .024, C.white, { top: false });
    s.box((x0 + x1) / 2, T - .02, -.3, x1 - x0 + .4, T + .35, 1, C.joint, { bottom: true });
    near(() => write(s, '태백고생대자연사박물관', -38.5, 15.73, .106, 1.04, C.dark));
  });
  // Raking side screen on the west edge, roof plant and the slatted frame.
  for (const z of [z0 + .4, z1 - .4]) s.bar([x0 - 4.4, D, z], [x0 - 5.6, T - .6, z], .35, .5, C.grey); s.bar([x0 - 5.6, T - .6, z0 + .4], [x0 - 5.6, T - .6, z1 - .4], .4, .5, C.grey);
  range(9, i => s.bar([x0 - 5.6, T - .5, z0 + 1.6 + i * 2.8], [x0, T - .2, z0 + 1.6 + i * 2.8], .3, .35, C.pole));
  s.box((x0 + x1) / 2, T, -1, x1 - x0 - 1, T + .06, z1 - z0 - 1.4, '#a5aca8');
  for (const [x, z, w, d] of [[-43, -7.6, 8, 6], [-26, -7.4, 8.5, 5.5]]) { s.box(x, T, z, w, T + 1.1, d, '#5d6769'); range(Math.round(w / 1.1), i => s.box(x - w / 2 + .5 + i * 1.1, T + 1.1, z, .5, T + 1.25, d, '#848e8f', { skip: 'fb' })); }
}
// Low glass link between the two halls.
s.box(-8.6, -16, -4, 10.4, 12.6, 18, C.grey, { skip: 'f', lo: .7 }); green(-13.5, -3.6, D + .1, 12.4, 5, 5, 3); s.box(-8.6, 12.6, -3.6, 10.6, 13, 19, C.roof, { bottom: true });
range(4, i => s.box(-12 + i * 2.4, 13, -6, .8, 13.7, 10, '#6c7675'));

// East wing: glass front in deep bays, oversailing slab above.
{ const x0 = -3.6, x1 = 53.4, z0 = -18, z1 = 1.2, B = 4.6, T = 15.6;
  s.box((x0 + x1) / 2, -16, (z0 + z1) / 2, x1 - x0, T, z1 - z0, C.grey, { skip: 'fr', lo: .7 }); s.box((x0 + x1) / 2, -16, 1.2, x1 - x0, B, 13.6, C.stone, { lo: .55, skip: 'b' });
  s.box((x0 + x1) / 2, B - .4, 1.4, x1 - x0 + .6, B, 14.4, C.deck, { bottom: true, skip: 'b' });
  green(x0, x1, B, T - .4, z1, 36, 5); s.at(x1, 0, (z0 + z1) / 2, Math.PI / 2, () => { s.box(0, -16, -.2, 19.2, B + 1, .4, C.stone, { skip: 'b' }); green(-9.6, 9.6, B + 1, T - .4, .02, 9, 4); });
  range(8, i => { const x = x0 + 4.2 + i * 7.05, h = T - 1.6; s.at(x, 0, z1, 0, () => { s.at(0, 0, 5.4, 0, () => green(-2.1, 2.1, B, h, 0, 3, 5)); for (const k of [-1, 1]) s.at(k * 2.1, 0, 2.7, k * Math.PI / 2, () => green(-2.7, 2.7, B, h, 0, 3, 5)); s.box(0, h, 2.8, 4.7, h + .35, 6, C.pole, { bottom: true }); }); s.box(x + 3.5, B, z1 + 1.1, .22, T - .4, 2.2, C.white, { skip: 'b' }); });
  s.face([[x0 + 1.4, T + .45, z1 + 1.6], [x1 + .6, T + .45, z1 + .4], [x1 + .6, T + .45, z0 - .4], [x0 + .4, T + .45, z0 - .4]], C.roof);
  s.box((x0 + x1) / 2 + .6, T - .4, (z0 + z1) / 2 + .4, x1 - x0 - .4, T + .4, z1 - z0 + 1.6, C.edge, { bottom: true });
  for (const [x, z, w, d] of [[12, -10, 5, 3], [36, -12, 7, 3.4]]) s.box(x, T + .4, z, w, T + 1.5, d, '#7c8784');
}

// Public visit side. Blender bakes triangles, contact surfaces and door
// limits from the same dimensions. No Blender file is used in the game.
function entrance() {
  const dir = mkdtempSync(join(tmpdir(), 'taebaek-museum-'));
  try {
    const path = join(dir, 'entrance.json');
    execFileSync(process.env.BLENDER || 'blender', [
      '-b', '-t', '1', '--factory-startup', '--disable-autoexec', '--python-exit-code', '1',
      '-P', join(import.meta.dirname, 'blender/gen_hero_eco_taebaek_paleozoic.py'), '--', path,
    ], { stdio: 'inherit' });
    return JSON.parse(readFileSync(path, 'utf8'));
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const detail = entrance();
for (const [layer, a, b, c, fine] of detail.triangles) {
  const pack = fine ? model.d : model.b;
  if (!pack.pushTri(layer, a, b, c, a[3])) throw Error('Invalid Blender triangle');
  const channels = pack.buckets[layer].color;
  for (const [offset, point] of [[-6, b], [-3, c]]) {
    const rgb = hexToLinear(point[3]);
    for (let j = 0; j < 3; j++) channels[channels.length+offset+j] = rgb[j];
  }
}

// Bake an emission lookup into the same draw as the stone and glass. The
// vertex colours are still the daytime palette. No additional lights.
function finish(doc) {
  const tints = new Map();
  const key = a => a[0]*65536+a[1]*256+a[2];
  // Coordinates within a band vary vertically only. A glass pane with a
  // pale upper reflection must never sample the adjacent lamp colour.
  const label = (swatches, band, y = 4) => {
    for (const swatch of swatches) {
      const rgb = hexToLinear('#'+swatch).map(v => Math.round(255*v));
      tints.set(key(rgb), [band,y]);
    }
  };
  label(['e3b478','d19961','eeb976'], 1);
  label(['ffe6b8','dfbc83'], 2);
  label(['a8d9c4'], 3);
  label(['968963'], 4, 1);
  label(['dcb887'], 4, 4);
  label(['dac69a'], 4, 6);
  label(['675c46','665e46'], 5, 0);
  label(['d4bb91','dbc5a1'], 5, 7);
  label(['204542','305c53','254c4f','36524f','33535a','2b4e51'], 6, 0);
  label(['488474','6bab9c','55887e','7cb59c','82a5a0','86b1a6'], 6, 7);
  label(['918875'], 7, 0);
  label(['b18356'], 7, 5);
  label(['dbcba6'], 7, 7);
  const palette = ['000000','b37447','ffe3b6','58967c','cea677','d9bd8d','315c55','69523a'];
  const image = new PNG({ width:8, height:8 });
  for (let j = 0; j < 8; j++) palette.forEach((hex, i) => {
    const shade = i<4 ? 1 : [0,0,0,0,.56,.38,.31,.17][i];
    const rgb = Buffer.from(hex,'hex').map(v => Math.round(v*(shade+(1-shade)*j/7)));
    image.data.set([...rgb,255], 4*(j*8+i));
  });
  const tex = doc.createTexture('Gallery lights').setMimeType('image/png').setImage(PNG.sync.write(image));
  const prim = doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const colors = prim.getAttribute('COLOR_0').getArray();
  const uv = new Uint8Array(colors.length*2/3);
  for (let i=0, j=0; i<colors.length; i+=3, j+=2) {
    const [band, v] = tints.get(key(colors.subarray(i, i+3))) ?? [0, 0];
    uv[j] = 16 + band*32;
    uv[j+1] = 16 + v*32;
  }
  const ids = prim.getIndices().getArray();
  for (let i=0; i<ids.length; i+=3) {
    const col = uv[2*ids[i]];
    if (col !== uv[2*ids[i+1]] || col !== uv[2*ids[i+2]]) throw Error('Mixed night bands at triangle '+i/3);
  }
  prim.setAttribute('TEXCOORD_0', doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setArray(uv).setNormalized(true));
  const mat = prim.getMaterial().setEmissiveTexture(tex).setEmissiveFactor([1, 1, 1]);
  mat.getEmissiveTextureInfo().setMagFilter(9729).setMinFilter(9729);
}

const round = v => +v.toFixed(7);
function registration(row) {
  const { ry, yOff } = row, c = Math.cos(ry), s = Math.sin(ry);
  // Unlike collision polygons the game's platform offsets are world aligned.
  const world = ([u,v]) => [round(c*u+s*v),round(c*v-s*u)];
  const plat = detail.plat.map(({ pts, y, dv, z, step }) => {
    const slope = [round(y+yOff),round(c*dv),round(-c*z),round(s*dv),round(-s*z)];
    if (step) slope.push(step);
    return { pts: pts.map(world), slope: dv ? slope : slope.slice(0,3) };
  });
  const coll = [
    [-49.5,-13.5,-14,12.58,8.17],
    [-60.85,-3.17,-14.25,12.75,-2.63],
    [-61.2,-2.8,-14.7,24.7,-2.47,null,-4.23],
    [-60.9,-59.9,12.7,24.0,-4.13],
    [-4.1,-3.1,12.7,24.0,-3.13],
    [-13.8,-3.4,-13,5,3.97],
    [-3.6,53.4,-18,1.2,7.02],
    [-3.6,53.4,1.2,8.6,-4.43],
  ];
  for (const { pts, top, low } of detail.walls) {
    const p = pts.map(pair => pair.map(round)), [a,b,c,d] = p;
    const rect = a[0] === d[0] && b[0] === c[0] && a[1] === b[1] && c[1] === d[1];
    coll.push(rect ? [a[0],b[0],a[1],c[1],round(top+yOff)] : { pts:p, h:round(top+yOff), ...(low==null ? {} : { low:round(low+yOff) }) });
  }
  // On the bridge the white standards rise above the brown handrail.
  // Only the camera needs the tall portions. Keep their openings clear.
  const viewWalls = detail.screens.map(a => a.map((v,i) => +((i<4 ? v : v+yOff).toFixed(3))));
  // Sample the approach to the south curb on both terrain profiles. The
  // original 554.03 m datum remains in effect before the tile arrives.
  const groundOffset = [-67.889758,93.20625,-16.23];
  return { ...row, r:121, groundOffset, plat, walkSlope:true, coll, viewColl:coll.map((_,i)=>i), viewWalls };
}

function register() {
  function patch(file, field) {
    const path = join(root, file), text = readFileSync(path,'utf8');
    const rows = JSON.parse(text)[field];
    const item = rows.find(r => (r.meta || r).id === id);
    if (!item) throw Error('Missing '+id+' in '+file);
    const before = JSON.stringify(item.meta || item);
    const at = text.indexOf(before);
    if (at < 0 || text.indexOf(before, at+1) >= 0) throw Error('Expected unique museum row in '+file);
    const after = JSON.stringify(registration(item.meta || item));
    if (before !== after) writeFileSync(path,text.slice(0,at)+after+text.slice(at+before.length));
  }
  patch('scripts/regional-landmarks/gangwon/r3-caves.json','landmarks');
  patch('public/data/landmarks-meta.json','meta');

  const trees = join(root, 'public/data/landmark-tree-clear.json');
  const data = JSON.parse(readFileSync(trees, 'utf8'));
  for (const [lat,lon,r,n] of [[37.0944578,129.0389707,12,1],[37.0943116,129.038913,12,2],
    [37.0941739,129.0388587,10,3],[37.0940793,129.0388214,7,4]]) {
    const mark = [lat,lon,r,'태백 고생대자연사박물관 진입교 '+n];
    const i = data.circles.findIndex(a => a[3] === mark[3]);
    data.circles[i<0 ? data.circles.length : i] = mark;
  }
  writeFileSync(trees, JSON.stringify(data,null,2)+'\n');

  // Relief under the existing elevated hall and at the base of the stair.
  // 10 m offsets from (181840,52420) in tile 181/52. Decimetres relative
  // to that cell. Detailed terrain only, cut only. No fixed altitude or
  // road edit. This footprint lies wholly within a single terrain tile.
  const cuts = [[-1364,178],[-1363,193],[-1259,142],[-1258,159],[-1155,105],[-1154,107],[-1149,190],[-1050,76],[-1049,71],[-1048,71],[-1047,102],[-1045,151],[-1044,163],[-1043,185],[-1042,195],[-1041,197],[-1038,206],[-945,69],[-944,71],[-943,58],[-942,65],[-941,71],[-940,71],[-939,83],[-938,105],[-937,115],[-936,117],[-935,130],[-933,165],[-932,174],[-838,71],[-837,71],[-836,71],[-835,62],[-834,64],[-833,104],[-832,116],[-831,105],[-830,99],[-829,115],[-828,124],[-729,68],[-728,74],[-724,88]];
  const pad = [181,52,4706,cuts,1,[],[],null,[],1];
  const atlas = join(root,'public/data/korea-atlas.json');
  const cfg = JSON.parse(readFileSync(atlas,'utf8'));
  const pads = cfg.cfg.pads;
  const index = pads.findIndex(([x,z,k])=>x === 181 && z === 52 && k === 4706);
  pads[index<0 ? pads.length : index] = pad;
  writeFileSync(atlas, JSON.stringify(cfg)+'\n');
}

const metrics = await exportLeveled({ ...model, everyDevice:true, fineMargin:158 }, id,
  { root:join(root,'public'), finish });
metrics.bytes = markHeritageGlb(id, join(root,'public/models/heroes/'+id+'.glb'));
register();
console.log(metrics);
