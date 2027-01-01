// Furniture of the open ground in front of two large stations, merged into the
// GLB primitives they already draw. node scripts/fit-station-forecourts.mjs [--write]
//
// The Seoul canopy stands about 1 m east of the photo to keep the walking lines of
// the square between its posts. Plan positions were read by eye from a satellite view (Esri World Imagery,
// December 2026) against the road lines of the game. No pixels are stored.
//   Seoul Station: white canopy in four bays (about 7 x 25 m), the long pale roof
//   over the taxi rank island, a vent block and the kerb line of the drop-off lane.
//   Cheongnyangni: a slatted pergola and planting along the curved north edge. The
//   white roof beside them is left out: the raised hall of the game stands there.
// Heights, columns, benches, colours and lamps are estimates.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS, EXTMeshoptCompression } from '@gltf-transform/extensions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { heightAt } from './bake-props.mjs';
import { Kit, graft, shade } from './lib/forecourt-kit.mjs';
import { encodeStreet } from './lib/street-glb.mjs';
import { watermarkGlbBuffer } from './lib/glb-watermark.mjs';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

// Linear RGB bytes.
const WHITE = [196,200,200], STEEL = [120,126,130], DARK = [22,25,28], GRANITE = [118,112,104], STONE = [74,72,69],
  WOOD = [92,48,22], LEAF = [30,52,17], NAVY = [8,24,62], INK = [232,234,232], AMBER = [235,150,14], LIT = [255,240,212];
const G = heightAt, seed = (a, b) => { const v = Math.sin(a*12.9898 + b*78.233)*43758.5453; return v - Math.floor(v); };
const ground = (x, z, w, d, pick = Math.max) => pick(...[-.5,0,.5].flatMap(i => [-.5,0,.5].map(j => G(x+i*w, z+j*d))));

function bench(k, x, z, w, d) {
  const y = ground(x, z, w, d) + .43;
  const along = d > w, n = Math.max(2, Math.round((along ? d : w)/1.8));
  for (let i = 0; i < n; i++) { const t = (i+.5)/n - .5; k.box(x+(along?0:t*w), z+(along?t*d:0), y-.75, y-.06, along?w*.72:.16, along?.16:d*.72, STONE); }
  for (let i = 0; i < 3; i++) { const t = (i-1)/3; k.box(x+(along?t*w:0), z+(along?0:t*d), y-.06, y, along?w/3-.03:w, along?d:d/3-.03, shade(WOOD, .9+.2*seed(i,x+z)), { skip: '' }); }
}
// Granite kerb filled with clipped shrubs.
function planter(k, x, z, w, d, yaw = 0, rise = .42, bush = .5) {
  const c = Math.cos(yaw), s = Math.sin(yaw), at = (u, v) => [x+u*c-v*s, z+u*s+v*c];
  const ys = [-.5,.5].flatMap(i => [-.5,.5].map(j => G(...at(i*w,j*d)))), lo = Math.min(...ys), hi = Math.max(...ys);
  const top = hi + rise;
  k.box(x, z, lo-.3, top-.08, w, d, GRANITE, { yaw });
  k.box(x, z, top-.08, top, w+.08, d+.08, shade(GRANITE,1.22), { yaw });
  const m = Math.max(2, Math.round(w/.42)), n = Math.max(3, Math.round(d/.42)), a = w-.34, b = d-.34, P = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) {
    const edge = i === 0 || j === 0 || i === m || j === n, r = seed(x+i*1.7, z+j*2.3), [u,v] = at((i/m-.5)*a*(edge?1:.98), (j/n-.5)*b);
    P.push([u, top + (edge ? bush*.62 : bush) + .1*r, v]);
  }
  const g = (i, j) => P[i*(n+1)+j], tone = (i, j) => shade(LEAF, .7 + .75*seed(i+x, j+z));
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) {
    const c = [tone(i,j), tone(i,j+1), tone(i+1,j+1), tone(i+1,j)];
    k.face([g(i,j), g(i,j+1), g(i+1,j+1)], c.slice(0,3)); k.face([g(i,j), g(i+1,j+1), g(i+1,j)], [c[0],c[2],c[3]]);
  }
  const skirt = (p, q, t) => k.face([[p[0],top-.02,p[2]], [q[0],top-.02,q[2]], q, p], [shade(LEAF,.42),shade(LEAF,.42),t,t]);
  for (let i = 0; i < m; i++) { skirt(g(i+1,0), g(i,0), tone(i,0)); skirt(g(i,n), g(i+1,n), tone(i,n)); }
  for (let j = 0; j < n; j++) { skirt(g(0,j), g(0,j+1), tone(0,j)); skirt(g(m,j+1), g(m,j), tone(m,j)); }
  return [[...[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([i,j]) => at(i*w,j*d))], top];
}
// Station words as strokes on a unit em, drawn as raised bars on a panel.
const HANGUL = {
  택: [[0,1,.42,1],[0,.72,.4,.72],[0,.45,.46,.45],[0,.45,0,1],[.6,.4,.6,1.05],[.86,.36,.86,1.08],[.6,.74,.86,.74],[.14,.24,.86,.24],[.86,.24,.86,-.08]],
  시: [[.28,1,.02,.1],[.26,.62,.56,.1],[.84,-.08,.84,1.08]],
};
function word(k, text, size, place, color) {
  [...text].forEach((c, i) => { for (const [a,b,u,v] of HANGUL[c]) {
    const du = u-a, dv = v-b, l = Math.hypot(du,dv), px = -dv/l*.055, py = du/l*.055, ex = du/l*.05, ey = dv/l*.05;
    const o = i*1.12 - (text.length*1.12-.2)/2;
    k.face([[a-ex-px,b-ey-py],[u+ex-px,v+ey-py],[u+ex+px,v+ey+py],[a-ex+px,b-ey+py]].map(([p,q]) => place((p+o)*size, (q-.5)*size)), color);
  } });
}

function seoulStation() {
  const k = new Kit(), glow = new Kit(), boxes = [];
  // Four white bays east of the old station's south wing, open below.
  {
    const x0 = -545.45, x1 = -538.05, z0 = 1201.5, z1 = 1226.7, cx = (x0+x1)/2, n = 4, step = (z1-z0)/n;
    const eave = ground(cx, (z0+z1)/2, x1-x0, z1-z0) + 3.05;
    for (let i = 0; i <= n; i++) {
      const z = z0 + i*step;
      for (const x of [x0+.35, x1-.35]) {
        const y = G(x,z);
        k.box(x, z, y-.3, y+.16, .42, .42, STONE); k.post(x, y+.16, z, 10, [[0,.105,STEEL],[eave-y-.3,.095,WHITE]]);
        k.bar([x, eave-.75, z], [x+(x<cx?1:-1)*1.1, eave-.1, z], .08, WHITE);
        boxes.push([x-.21, x+.21, z-.21, z+.21, eave]);
      }
      k.box(cx, z, eave-.2, eave, x1-x0, .16, WHITE, { skip: '' });
    }
    for (const x of [x0, x1]) k.box(x, (z0+z1)/2, eave-.24, eave+.05, .14, z1-z0+.3, STEEL, { skip: '' });
    // Shallow vaults, each a little higher than its gutter, frosted beneath.
    const m = 8, arch = t => .1 + .62*Math.sin(Math.PI*t);
    for (let i = 0; i < n; i++) {
      const a = z0+i*step+.07, b = a+step-.14;
      for (let j = 0; j < m; j++) {
        const [s, t] = [j/m, (j+1)/m], X = q => x0 + (x1-x0)*q;
        const P = [[X(s),eave+arch(s),a],[X(s),eave+arch(s),b],[X(t),eave+arch(t),b],[X(t),eave+arch(t),a]];
        k.both(P, shade(WHITE, 1.08), shade(WHITE, .62));
        for (const [z, f] of [[a,-1],[b,1]]) {
          const q = [[X(s),eave,z],[X(t),eave,z],[X(t),eave+arch(t),z],[X(s),eave+arch(s),z]];
          if (i === 0 && f < 0 || i === n-1 && f > 0) k.both(f > 0 ? q : [...q].reverse(), shade(WHITE,.9), shade(WHITE,.55));
        }
      }
      for (let j = 0; j < m; j++) k.bar([x0+(x1-x0)*j/m, eave+arch(j/m)+.02, a], [x0+(x1-x0)*(j+1)/m, eave+arch((j+1)/m)+.02, a], .09, STEEL);
      glow.box(cx, (a+b)/2, eave-.13, eave-.08, .16, step*.7, LIT, { skip: 't' });
      k.box(cx, (a+b)/2, eave-.08, eave-.02, .24, step*.75, STEEL, { skip: '' });
    }
    for (const z of [1217.5, 1223.3]) { bench(k, x1-.95, z, .52, 3.6); boxes.push([x1-1.21, x1-.69, z-1.8, z+1.8, ground(x1-.95,z,.52,3.6)+.43]); }
  }
  // Taxi rank on the long island between the drop-off lanes and the avenue.
  {
    const x0 = -505.6, x1 = -502.2, z0 = 1214, bay = 5, n = 12, post = x1-.7;
    for (let i = 0; i < n; i += 2) {
      const a = z0+i*bay, b = a+2*bay, top = ground((x0+x1)/2, (a+b)/2, x1-x0, 2*bay) + 2.72;
      // Butterfly section: a slim plate falling to the gutter over the posts.
      const S = [[x0,top+.34],[post,top],[x1,top+.12]];
      for (let j = 0; j < 2; j++) {
        const [p, q] = [S[j], S[j+1]];
        k.face([[p[0],p[1]+.09,a],[p[0],p[1]+.09,b],[q[0],q[1]+.09,b],[q[0],q[1]+.09,a]], shade(WHITE,.95));
        k.face([[p[0],p[1],b],[p[0],p[1],a],[q[0],q[1],a],[q[0],q[1],b]], shade(WHITE,.6));
        for (const z of [a,b]) { const f = [[p[0],p[1],z],[q[0],q[1],z],[q[0],q[1]+.09,z],[p[0],p[1]+.09,z]]; k.face(z===b ? f : f.reverse(), STEEL); }
      }
      k.box(x0, (a+b)/2, top+.26, top+.47, .07, b-a, NAVY, { skip: '' }); k.box(x1, (a+b)/2, top+.06, top+.24, .07, b-a, STEEL, { skip: '' });
      for (let z = a+bay/2; z < b; z += bay) {
        const y = G(post,z);
        k.box(post, z, y-.3, top+.02, .14, .2, STEEL, { skip: 'bt' }); k.bar([post,top-.42,z], [x0+.7,top+.26,z], .08, STEEL);
        boxes.push([post-.09, post+.09, z-.12, z+.12, top]);
      }
      glow.box(x0+1.15, (a+b)/2, top+.15, top+.19, .1, 2*bay-1.4, LIT, { skip: 't' });
      // Waiting rail and a bench on the back of each pair of bays.
      const y = ground(x0+.45, a+3, .1, 5), yr = [G(x0+.45,a+.6), G(x0+.45,a+6.2)];
      for (const h of [.55,1.02]) k.bar([x0+.45,yr[0]+h,a+.6], [x0+.45,yr[1]+h,a+6.2], .055, STEEL);
      for (const z of [a+.6,a+2.47,a+4.33,a+6.2]) { const g = G(x0+.45,z); k.box(x0+.45, z, g-.2, g+1.04, .055, .055, STEEL); }
      boxes.push([x0+.4, x0+.5, a+.6, a+6.2, y+1.02]);
      bench(k, post+.32, a+5, .42, 3.2); boxes.push([post+.11, post+.53, a+3.4, a+6.6, ground(post+.32,a+5,.42,3.2)+.43]);
      if (i % 4 === 0) {
        const c = a+bay, h = top+.86;
        k.box(x0+.02, c, h-.42, h+.42, .1, 2.5, NAVY, { skip: '' });
        word(k, '택시', .56, (u, v) => [x0-.035, h+v, c+u], INK); word(k, '택시', .56, (u, v) => [x0+.075, h+v, c-u], INK);
      }
    }
    // Rank pole at the head of the queue.
    const x = -504, z = 1212.1, y = G(x,z);
    k.box(x, z, y-.3, y+.12, .5, .5, STONE); k.box(x, z, y+.1, y+3.1, .16, .16, STEEL); k.box(x, z, y+2.25, y+3.35, 1.5, .16, NAVY, { skip: '' });
    k.box(x, z, y+2.2, y+2.27, 1.5, .17, AMBER, { skip: '' });
    word(k, '택시', .62, (u, v) => [x-u, y+2.82+v, z-.083], INK); word(k, '택시', .62, (u, v) => [x+u, y+2.82+v, z+.083], INK);
    boxes.push([x-.25, x+.25, z-.25, z+.25, y+3.3]);
    // Clipped hedge towards the avenue, with ways through to the kerb.
    for (let z = 1220; z < 1274; z += 11.6) { const [p, top] = planter(k, -500.6, z, 1.3, 8.6); boxes.push([p[0][0], p[1][0], p[0][1], p[2][1], top+.4]); }
  }
  // Louvred vent block on granite, between the drop-off lane and the square.
  {
    const x = -514.4, z = 1161.3, w = 3.6, d = 6.4, g = ground(x,z,w,d), y = ground(x,z,w,d,Math.min);
    k.box(x, z, y-.3, g+.62, w, d, GRANITE); k.box(x, z, g+.62, g+2.3, w-.36, d-.36, DARK); k.box(x, z, g+2.3, g+2.52, w, d, STEEL, { skip: '' });
    for (let i = 0; i < 9; i++) for (const [a, b, lx, lz] of [[-1,0,.05,d-.3],[1,0,.05,d-.3],[0,-1,w-.3,.05],[0,1,w-.3,.05]])
      k.box(x+a*(w/2-.13), z+b*(d/2-.13), g+.68+i*.18, g+.79+i*.18, lx+.06, lz+.06, shade(STEEL,.8), { skip: a ? 'ns' : 'ew' });
    for (const i of [-1,1]) for (const j of [-1,0,1]) k.box(x+i*(w/2-.1), z+j*(d/2-.1), g+.62, g+2.3, .14, .14, STEEL, { skip: 'bt' });
    boxes.push([x-w/2, x+w/2, z-d/2, z+d/2, g+2.52]);
  }
  // Bollards along the square side of the drop-off lane.
  {
    const file = fs.readFileSync('public/chunks/c_-2_2.bin'), { roads } = decodeChunk(Uint8Array.from(file).buffer);
    const lane = roads.find(r => Math.abs(r.pts[0]+513.5)<.2 && Math.abs(r.pts[1]-1186.4)<.2); assert.ok(lane);
    let left = 1.2;
    for (let i = 2; i < lane.pts.length; i += 2) {
      const [a,b,u,v] = lane.pts.slice(i-2, i+2), l = Math.hypot(u-a, v-b);
      for (; left < l; left += 1.65) {
        const t = left/l, x = a+(u-a)*t - (v-b)/l*(lane.w/2+.75), z = b+(v-b)*t + (u-a)/l*(lane.w/2+.75);
        // Openings where the square's walking lines meet the lane.
        if (z < 1190 || z > 1249 || Math.abs(z-1201) < 5.2) continue;
        k.post(x, G(x,z), z, 8, [[-.2,.085,DARK],[.62,.085,DARK],[.62,.088,AMBER],[.74,.088,AMBER],[.74,.085,DARK],[.86,.085,STEEL],[.9,0,STEEL]]);
        boxes.push([x-.08, x+.08, z-.08, z+.08, G(x,z)+.9]);
      }
      left -= l;
    }
  }
  return { kits: [k, glow], boxes };
}
function cheongnyangni() {
  const k = new Kit(), boxes = [];
  const lamp = (x, z) => {
    const y = G(x,z);
    k.box(x, z, y-.3, y+.14, .5, .5, STONE); k.post(x, y+.12, z, 8, [[0,.12,DARK],[1.1,.1,DARK],[1.15,.07,STEEL],[7.6,.05,STEEL]]);
    for (const s of [-1,1]) { k.bar([x,y+7.45,z], [x+s*1.25,y+7.62,z], .06, STEEL); k.box(x+s*1.3, z, y+7.56, y+7.68, .8, .26, STEEL, { skip: '' }); }
    boxes.push([[x-.25,z-.25],[x+.25,z-.25],[x+.25,z+.25],[x-.25,z+.25],y+7.6]);
  };
  // Slatted pergola with benches, long axis to the south-east.
  {
    const c = [6076.8,-1565.7], yaw = Math.atan2(85,45), L = 12.4, W = 4.4, C = Math.cos(yaw), S = Math.sin(yaw), at = (u,v) => [c[0]+u*C-v*S, c[1]+u*S+v*C];
    const y = Math.max(...[-.5,0,.5].flatMap(i => [-.5,.5].map(j => G(...at(i*L,j*W))))) + 2.75;
    for (const v of [-W/2+.3, W/2-.3]) {
      for (const u of [-L/2+.6, -L/6, L/6, L/2-.6]) { const p = at(u,v), g = G(...p); k.box(...p, g-.3, g+.3, .4, .4, GRANITE, { yaw }); k.box(...p, g+.3, y, .18, .18, WOOD, { yaw, skip: 'bt' });
        boxes.push([[p[0]-.2,p[1]-.2],[p[0]+.2,p[1]-.2],[p[0]+.2,p[1]+.2],[p[0]-.2,p[1]+.2],y]); }
      k.box(...at(0,v), y, y+.24, L, .16, WOOD, { yaw, skip: '' });
    }
    for (let i = 0; i < 21; i++) k.box(...at((i/20-.5)*(L-.3),0), y+.24, y+.42, .09, W+.5, shade(WOOD, .85+.3*seed(i,3)), { yaw, skip: '' });
    for (const u of [-L/3, 0, L/3]) for (const v of [-W/2+.3, W/2-.3]) {
      const p = at(u,v), g = G(...p)+.44; k.box(...p, g-.08, g, 2.4, .46, shade(WOOD,1.25), { yaw, skip: '' });
      for (const e of [-.9,.9]) k.box(...at(u+e,v), g-.8, g-.08, .14, .36, STONE, { yaw });
      boxes.push([...[[-1.2,-.23],[1.2,-.23],[1.2,.23],[-1.2,.23]].map(([a,b]) => at(u+a,v+b)), g]);
    }
  }
  // Planting that closes the curved north edge and the bed by the entrance.
  const arc = [[235,192],[262,158],[297,128],[334,108],[372,95]], px = ([a,b]) => [6088.38+(a-550)*.14545, -1531.11+(b-550)*.14545];
  for (let i = 0; i < 4; i++) { const p = px(arc[i]), q = px(arc[i+1]), l = Math.hypot(q[0]-p[0],q[1]-p[1]);
    const [ring, top] = planter(k, (p[0]+q[0])/2, (p[1]+q[1])/2, l-.9, 1.5, Math.atan2(q[1]-p[1],q[0]-p[0])); boxes.push([...ring, top+.35]); }
  { const p = px([492,118]), q = px([572,152]), l = Math.hypot(q[0]-p[0],q[1]-p[1]);
    const [ring, top] = planter(k, (p[0]+q[0])/2, (p[1]+q[1])/2, l, 2, Math.atan2(q[1]-p[1],q[0]-p[0]), .45, .6); boxes.push([...ring, top+.45]); }
  for (const p of [[455,160],[395,130]]) lamp(...px(p));
  return { kits: [k], boxes };
}

const write = process.argv.includes('--write'), round = v => Math.round(v*1000)/1000;
await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready]);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });
const { heroLandmarks } = JSON.parse(fs.readFileSync('public/data/world-static.json')), proposal = {};
for (const [id, build, materials] of [['seoul-station-street', seoulStation, ['Street_Stone','Street_Glow_Emissive']], ['cheongnyangni-station', cheongnyangni, ['ZincAndGranite']]]) {
  const lm = heroLandmarks.find(p => p.id === id) ?? JSON.parse(fs.readFileSync('public/data/landmarks-meta.json')).meta.find(p => p.id === id);
  const X = (lm.lon-origin.lon)*origin.kx, Z = (origin.lat-lm.lat)*origin.kz, Y = heightAt(X,Z), name = `models/heroes/${id}.glb`;
  const { kits, boxes } = build();
  for (const { pos } of kits) for (let i = 0; i < pos.length; i += 3) { pos[i] -= X; pos[i+1] -= Y; pos[i+2] -= Z; }
  const doc = await io.read('public/'+name), nodes = doc.getRoot().listNodes();
  materials.forEach((material, i) => {
    const kit = kits[i], node = nodes.find(n => n.getMesh()?.listPrimitives().some(p => p.getMaterial().getName() === material));
    const prim = node.getMesh().listPrimitives().find(p => p.getMaterial().getName() === material);
    const key = createHash('sha256').update(JSON.stringify([kit.pos.map(round), kit.col, kit.idx])).digest('hex').slice(0,16);
    if (id === 'seoul-station-street' && !i) {
      // The landing owns the tail of this primitive. Sample the lamps' plain texels.
      const { stationApron: apron, forecourt: old } = prim.getExtras(), at = { vertices: apron.vertices-(old?.nv??0), indices: apron.indices-(old?.ni??0) };
      const fill = Object.fromEntries(['TEXCOORD_0','TEXCOORD_1'].map(s => [s, Array.from(prim.getAttribute(s).getArray().slice(0,2))]));
      const { nv, ni } = graft(prim, node.getWorldMatrix(), kit, key, { at, fill });
      prim.setExtras({ ...prim.getExtras(), stationApron: { ...apron, vertices: at.vertices+nv, indices: at.indices+ni } });
    } else {
      if (id === 'cheongnyangni-station') widen(node, prim, 145);
      graft(prim, node.getWorldMatrix(), kit, key);
    }
    console.log(id, material, '+', kit.idx.length/3, 'triangles');
  });
  doc.createExtension(EXTMeshoptCompression).setRequired(true);
  const raw = id === 'seoul-station-street' ? await encodeStreet(io, doc) : Buffer.from(await io.writeBinary(doc));
  const marked = watermarkGlbBuffer(raw, name);
  console.log(name, marked.buffer.length, 'bytes', marked.tris, 'triangles');
  if (write) fs.writeFileSync('public/'+name, marked.buffer);
  proposal[id] = boxes.map(b => Array.isArray(b[0]) ? { pts: b.slice(0,-1).map(([x,z]) => [round(x-X), round(z-Z)]), h: round(b.at(-1)-Y) }
    : [b[0]-X, b[1]-X, b[2]-Z, b[3]-Z, b[4]-Y].map(round));
}
// Collision for landmarks-meta.json, relative to each anchor.
const out = process.argv.find(a => a.startsWith('--coll='))?.slice(7);
if (out) fs.writeFileSync(out, JSON.stringify(proposal));

// Refit the signed 16 bit grid once so that the square west of the pivot and the
// roof east of it both fit (4.4 mm steps).
function widen(node, prim, scale) {
  const [s] = node.getScale(); if (s >= scale) return;
  assert.deepEqual(node.getRotation(), [0,0,0,1]);
  const t = node.getTranslation(), T = [-12, t[1], t[2]], acc = prim.getAttribute('POSITION');
  acc.setArray(acc.getArray().map((v, i) => Math.round((v/32767*s + t[i%3] - T[i%3])/scale*32767)));
  node.setScale([scale,scale,scale]).setTranslation(T);
}
