// Roofs and facade relief for two finished towers: LS Yongsan Tower and Meritz
// Tower. Their Blender exporters (west_ls.py, block_meritz.py) made the walls
// and textures. This adds geometry to those files, keeps both draws and both
// textures, and always starts from the walls in commit BASE, so it can be rerun.
//
// Satellite view (Esri World Imagery, looked at only):
//   Meritz, a green waterproof roof with a pale parapet, a white helipad ring in
//   the north-western part and packed cooling plant along the south-eastern half.
//   LS, a white faceted bowl around the helipad on the long axis and a blue glazed
//   slope framed in white at the head of the south front.
// The size of the plant, bowl height, glazing height, ledges and frames are estimates.
// The game draws the blocks below: roof deck at 121.15 m (LS) and 143.3 m (Meritz).
//
// node scripts/gen-hero-tower-roofs.mjs [output folder] [id]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dequantize } from '@gltf-transform/functions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-decode.js';
import { Kit, Wall, offset, triangles } from './lib/tower-parts.mjs';

const BASE = '5eb94b936f13da833b2b87ba6580fff6977938e9';
const out = process.argv[2] || 'public/models/heroes', only = process.argv[3];

function footprint(tile, h, corners) {
  const raw = readFileSync('public/chunks/c_' + tile + '.bin');
  const { buildings } = decodeChunk(new Uint8Array(raw).buffer);
  const hit = buildings.filter(b => Math.abs(b.h-h) < .1 && b.pts.length === corners*2);
  if (hit.length !== 1) throw Error('footprint changed: ' + tile);
  const p = Array.from({ length: corners }, (_, i) => [hit[0].pts[2*i], hit[0].pts[2*i+1]]);
  const x = p.reduce((s, q) => s+q[0], 0)/corners, z = p.reduce((s, q) => s+q[1], 0)/corners;
  const ring = p.map(q => [q[0]-x, q[1]-z]);
  const area = ring.reduce((s, q, i) => { const r = ring[(i+1)%corners]; return s + q[0]*r[1]-r[0]*q[1]; }, 0);
  return area < 0 ? ring.reverse() : ring;
}

const unit = (a, b) => { const l = Math.hypot(b[0]-a[0], b[1]-a[1]); return [(b[0]-a[0])/l, (b[1]-a[1])/l]; };
const mid = (a, b) => [(a[0]+b[0])/2, (a[1]+b[1])/2];
const place = (c, ax) => (u, v) => [c[0]+u*ax[0]-v*ax[1], c[1]+u*ax[1]+v*ax[0]];

function meritz(kit) {
  const ring = footprint('8_15', 143.3, 4), H = 143.3;
  // Ring from the north corner: NE, SE, SW, NW. Long axis from north-west to south-east.
  const k = ring.reduce((m, p, i) => p[1] < ring[m][1] ? i : m, 0);
  const [ne, se, sw, nw] = [0, 1, 2, 3].map(i => ring[(k+i)%4]);
  const a = mid(nw, ne), b = mid(se, sw), ax = unit(a, b), at = place([0, 0], ax);
  kit.parapet(ring, H-.75, H+1.35, .2, .45, '#d6d9d2', '#a9b2ab');
  kit.deck(offset(ring, -.45), H+.05, '#4f8b6c');
  kit.helipad(...at(-10.4, 0), ax, H+.12, 5.3, '#e9ebe4', 24);
  // Penthouse and cooling plant fill the south-eastern half, east side
  kit.box(...at(3.8, -1.5), ax, 5, 15, H, H+3.4, '#9aa39d', { top: '#5a8f74' });
  kit.box(...at(14, -2.5), ax, 14.6, 14.5, H, H+1.1, '#7d8681', { top: '#6b736f' });
  for (const [u, v] of [[9.6, -6.8], [9.6, -2.4], [9.6, 2], [14.4, -6.8], [14.4, -2.4], [14.4, 2], [19, -6.8], [19, -2.4], [19, 2]])
    kit.unit(...at(u, v), ax, 4, 3.5, H+1.1, 1.9, '#c3c7c2');
  for (const v of [-9.4, 4.4]) kit.box(...at(14, v), ax, 14.6, .25, H, H+3.7, '#b4bab4');
  for (let i = 0; i < 4; i++) kit.bar(at(8+i*4, -9.4), at(8+i*4, 4.4), .22, H+3.45, H+3.7, '#c6cbc5');
  kit.bar(at(-1, 7.6), at(20, 7.6), .5, H+.4, H+.9, '#aeb4ae');

  // Punched windows in the granite: hoods and frames in front of the flat wall.
  const wall = (p, q) => new Wall(kit, ring, ring.findIndex((r, i) => r === p && ring[(i+1)%4] === q || r === q && ring[(i+1)%4] === p));
  const punched = (w, l, r, base, dy, rows, n, d) => {
    for (let f = 0; f < rows; f++) {
      const y = base + f*dy;
      w.ledge(l, r, y-.16, y+.16, d, d+.2, '#7b7a80', { under: '#37373c' });
    }
    for (let j = 0; j <= n; j++) w.fin(l+(r-l)*j/n, .2, base, base+rows*dy, d, d+.24, '#6d6c73', '#3f3f45');
  };
  const s = wall(se, sw), n = wall(nw, ne), top = 119.85;
  // block_meritz.py measures along the wall from the viewer's left
  const south = s.p(0, 0, 0)[0] < s.p(s.w, 0, 0)[0], north = n.p(0, 0, 0)[0] > n.p(n.w, 0, 0)[0];
  const span = (w, left, l, r) => left ? [l, r] : [w.w-r, w.w-l];
  punched(s, ...span(s, south, .3, 12.6), 5, (top-5)/29, 29, 6, .24);
  punched(n, ...span(n, north, 17.6, n.w-.45), 5, (top-5)/26, 26, 5, .26);
}

// Flat swatches of the shared atlas, by name (see atlas() in west_ls.py)
const SWATCH = Object.fromEntries(['ivory', 'satin', 'shade', 'slate', 'iron', 'edge', 'deep', 'gold', 'light', 'strut', 'reveal', 'pane']
  .map((k, i) => [k, [(768+i%4*64+32)/1024, (486+Math.floor(i/4)*72+36)/1024]]));

function yongsan(kit, tag) {
  const ring = footprint('-2_8', 121.7, 10), H = 121.15, t = tag;
  const podium = 12.65, pitch = 4.18;
  ring.forEach((p, i) => {
    const w = new Wall(kit, ring, i);
    // A hood at the head of every ribbon window. Storey 15 is the louvre belt.
    for (let f = 5; f < 20; f++) if (f !== 15) {
      const y = podium + (f-4)*pitch;
      w.ledge(0, w.w, y-.04, y+.22, .17, .52, t.ivory, { under: t.reveal });
    }
    if (w.w < 60) return;
    // South front: blue glazed slope inside the white gable, below the name.
    const c = w.w/2, [y0, y1] = [108.7, 114.6], [b, a] = [10.2, 4.7], d = .34;
    w.pane(c-b-.7, c+b+.7, y0-.5, y1+.5, d-.04, t.ivory, 0, c-a-.7, c+a+.7);
    w.pane(c-b, c+b, y0, y1, d, t.pane, 0, c-a, c+a);
    for (let k = 1; k < 8; k++) { const q = k/4-1; w.fin(c+q*b, .12, y0, y1, d, d+.1, t.satin, t.edge, c+q*a); }
    for (const k of [1/3, 2/3]) { const h = b+(a-b)*k, y = y0+(y1-y0)*k; w.pane(c-h, c+h, y-.05, y+.05, d+.07, t.satin); }
  });
  // White coping, then the faceted bowl that carries the helipad.
  kit.parapet(ring, H-1.5, H+1.15, .3, .45, t.ivory, t.satin);
  kit.deck(offset(ring, -.45), H+.05, t.strut);
  const long = ring.map((p, i) => [p, ring[(i+1)%10]]).sort((p, q) => Math.hypot(q[1][0]-q[0][0], q[1][1]-q[0][1]) - Math.hypot(p[1][0]-p[0][0], p[1][1]-p[0][1]))[0];
  const ax = unit(...(long[0][0] < long[1][0] ? long : [long[1], long[0]])), at = place([0, 3.5], ax);
  const hex = (u, v, s) => [[-u, 0], [-s, -v], [s, -v], [u, 0], [s, v], [-s, v]].map(p => at(...p));
  const foot = hex(27, 13, 14), rim = hex(23, 11.7, 12), lip = hex(21.6, 10.8, 11.2), floor = H+3.3, y = H+5;
  foot.forEach((p, i) => {
    const j = (i+1)%6, q = foot[j], n = [(p[0]+q[0])/2, 2, (p[1]+q[1])/2-3.5];
    kit.face([[p[0],H,p[1]], [q[0],H,q[1]], [rim[j][0],y,rim[j][1]], [rim[i][0],y,rim[i][1]]], n, t.ivory);
    kit.face([[lip[i][0],floor,lip[i][1]], [lip[j][0],floor,lip[j][1]], [lip[j][0],y,lip[j][1]], [lip[i][0],y,lip[i][1]]], [-n[0], 0, -n[2]], t.satin);
  });
  kit.band(lip, rim, y, t.ivory);
  kit.deck(lip, floor, t.strut);
  kit.helipad(...at(3, 0), ax, floor+.06, 7.4, t.ivory, 20);
  kit.box(...at(-12.5, 0), ax, 6, 9, floor, floor+3, t.satin, { top: t.shade });
  for (const [u, v] of [[-31, 15], [-26.6, 15.6], [30.5, -2], [30.5, 3.4], [34.5, .5]]) kit.unit(...at(u, v), ax, 3.6, 3.4, H+.05, 1.9, t.satin);
  kit.box(...at(-20, 14.6), ax, 7, 3.6, H, H+2.6, t.satin, { top: t.shade });
}

// Swatch names pass through Kit as colours; the writer turns them into UVs.
const tags = {}, uvOf = new Map();
{
  let i = 1;
  for (const [k, uv] of Object.entries(SWATCH)) { const hex = '#0000' + (i++).toString(16).padStart(2, '0'); tags[k] = hex; uvOf.set(hex, uv); }
}

async function extend(id, build, textured) {
  if (only && only !== id) return;
  const path = 'public/models/heroes/' + id + '.glb';
  const bytes = execFileSync('git', ['show', BASE + ':' + path], { maxBuffer: 1 << 26 });
  await MeshoptDecoder.ready;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
  const doc = await io.readBinary(new Uint8Array(bytes));
  await doc.transform(dequantize());
  // compress-heroes.mjs packs the result again
  for (const e of doc.getRoot().listExtensionsUsed()) if (e.extensionName === 'EXT_meshopt_compression') e.dispose();
  const kit = new Kit();
  if (textured) {
    // Unit colours that Kit writes itself are mapped to the nearest swatch.
    const alias = { '#c9ccc8': tags.ivory, '#3d4345': tags.iron, '#e6e8e2': tags.ivory };
    const face = kit.face.bind(kit);
    kit.face = (p, n, hex, lit) => {
      const before = kit.faces[0].length, key = alias[hex] ?? hex;
      if (!uvOf.has(key)) throw Error('no swatch for ' + hex);
      face(p, n, key, lit);
      if (kit.faces[0].length > before) kit.faces[0].at(-1)[3] = uvOf.get(key);
    };
  }
  build(kit, tags);
  // Same draw as the opaque cladding: no new primitive or material.
  let node, prim;
  for (const n of doc.getRoot().listNodes()) for (const p of n.getMesh()?.listPrimitives() ?? [])
    if (!p.getMaterial().getEmissiveTexture()) { node = n; prim = p; }
  const [T, S] = [node.getTranslation(), node.getScale()];
  const data = { POSITION: [], NORMAL: [], COLOR_0: [], TEXCOORD_0: [] }, idx = [];
  const size = prim.getAttribute('COLOR_0')?.getElementSize() ?? 3;
  const tf = prim.getMaterial().getBaseColorTextureInfo()?.getExtension('KHR_texture_transform');
  const first = prim.getAttribute('POSITION').getCount();
  for (const [pts, n, c, uv] of kit.faces[0]) {
    const k = first + data.POSITION.length/3;
    for (const p of pts) {
      data.POSITION.push(...p.map((v, i) => (v-T[i])/S[i]));
      data.NORMAL.push(...n);
      data.COLOR_0.push(...c, ...(size === 4 ? [1] : []));
      if (uv) data.TEXCOORD_0.push(...uv.map((v, i) => tf ? (v-tf.getOffset()[i])/tf.getScale()[i] : v));
    }
    for (let i = 2; i < pts.length; i++) idx.push(k, k+i-1, k+i);
  }
  for (const name of prim.listSemantics()) {
    const a = prim.getAttribute(name), old = Array.from({ length: a.getCount() }, (_, i) => a.getElement(i, [])).flat();
    if (data[name].length/a.getElementSize() !== data.POSITION.length/3) throw Error(id + ': ' + name);
    a.setNormalized(false).setArray(new Float32Array([...old, ...data[name]]));
  }
  const ia = prim.getIndices();
  ia.setArray(new Uint16Array([...ia.getArray(), ...idx]));
  const file = out + '/' + id + '.glb';
  writeFileSync(file, await io.writeBinary(doc));
  execFileSync('node', ['scripts/compress-heroes.mjs', file], { stdio: 'inherit' });
  console.log(id, '+', triangles(kit)[0], 'triangles', readFileSync(file).length, 'bytes');
}

await extend('ls-yongsan-tower', yongsan, true);
await extend('meritz-tower', meritz, false);
