// node tests/campus-city.mjs [placement.json from Blender, before registration]
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN as origin } from '../src/districts.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = path => JSON.parse(readFileSync(path));
const sites = read(root + 'scripts/blender/campus_city_sites.json');
const cfg = read(process.argv[2] || root + 'public/data/landmarks-meta.json');
const entries = cfg.meta || cfg;
const chunk = ck => decodeChunk(readFileSync(root + 'public/chunks/' + ck + '.bin'));
await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });

// Point-to-segment distance. A segment entering the rectangle crosses an edge.
// Otherwise the closest pair contains a segment endpoint or a corner.
function dist(x, z, a, b, c, d) {
  const u = c-a, v = d-b;
  const t = Math.min(1, Math.max(0, ((x-a)*u+(z-b)*v)/(u*u+v*v || 1)));
  return Math.hypot(x-a-u*t, z-b-v*t);
}
function clearance([x0,x1,z0,z1], a,b,c,d) {
  const point = (x,z) => Math.hypot(Math.max(x0-x, 0, x-x1), Math.max(z0-z, 0, z-z1));
  let gap = Math.min(point(a,b), point(c,d));
  for (const x of [x0,x1]) {
    if ((a-x)*(c-x) <= 0 && c !== a) gap = Math.min(gap, point(x, b+(d-b)*(x-a)/(c-a)));
    for (const z of [z0,z1]) gap = Math.min(gap, dist(x,z,a,b,c,d));
  }
  for (const z of [z0,z1]) {
    if ((b-z)*(d-z) <= 0 && d !== b) gap = Math.min(gap, point(a+(c-a)*(z-b)/(d-b), z));
  }
  return gap;
}

function checkGate(s, m) {
  assert.ok(m.coll.length >= 2);
  const c = Math.cos(m.ry), t = Math.sin(m.ry);
  const local = (x,z) => [(x-s.x)*c-(z-s.z)*t, (x-s.x)*t+(z-s.z)*c];
  let min = Infinity, crossed = 0;
  for (let i=-11; i<=-9; ++i) for (let j=2; j<=4; ++j) {
    for (const {pts, w} of chunk('c_' + i + '_' + j).roads) {
      for (let k=0; k+3<pts.length; k+=2) {
        const [a,b] = local(pts[k],pts[k+1]);
        const [u,v] = local(pts[k+2],pts[k+3]);
        if (Math.min(a,u)>70 || Math.max(a,u)<-70 || Math.min(b,v)>70 || Math.max(b,v)<-70) continue;
        if (clearance([-8,16,3,23],a,b,u,v) === 0) ++crossed;
        for (const box of m.coll) min = Math.min(min, clearance(box,a,b,u,v)-w/2);
      }
    }
  }
  assert.ok(crossed >= 3, 'Expected both paths and the road under Hongmun Hall');
  assert.ok(min > 0, 'Pier intersects a road or sidewalk by ' + (-min) + ' m');
  return min;
}

let bytes = 0, triangles = 0, largest = 0, maxDraws = 0, minGap;
const resolved = new Set();
for (const s of sites) {
  const id = 'campus-city-' + s.id;
  const matches = entries.filter(e => e.id === id);
  assert.equal(matches.length, 1, id);
  const m = matches[0];
  assert.equal(m.glb, 'models/heroes/' + id + '.glb');
  assert.ok(m.approxDims && m.approxFacade, id + ' façade estimates must remain explicit');
  assert.ok(Math.abs((m.lon-origin.lon)*origin.kx-s.x) < .02);
  assert.ok(Math.abs((origin.lat-m.lat)*origin.kz-s.z) < .02);
  assert.equal(m.ry || 0, s.ry || 0);
  const anchor = s.ck + '#' + s.bi;
  assert.ok(!resolved.has(anchor), 'Duplicate anchor ' + anchor);
  resolved.add(anchor);
  const b = chunk(s.ck).buildings[s.bi];
  assert.ok(Math.abs(b.h-s.h) < .01, id + ' survey height');
  if (s.id === 'hongik') {
    assert.ok(new Set(b.pts).size <= 2, 'Remove the old solid below the bridge');
    minGap = checkGate(s,m);
  } else {
    assert.deepEqual(m.coll, [], id + ' must keep the original collision');
    assert.equal(b.pts.length, s.pts.length*2, anchor);
    for (const [i,[x,z]] of s.pts.entries()) {
      assert.ok(Math.hypot(b.pts[2*i]-s.x-x,b.pts[2*i+1]-s.z-z)<.01, anchor + ' survey edge moved');
    }
  }

  const data = readFileSync(root + 'public/' + m.glb);
  const model = (await io.readBinary(data)).getRoot();
  assert.equal(model.listTextures().length + model.listAnimations().length, 0, id);
  assert.ok(model.listMaterials().some(mat => mat.getEmissiveFactor()[0] > .1), id + ' evening lights');
  let draws = 0, tris = 0, ymax = -Infinity, radius = 0, span = 0;
  for (const node of model.listNodes()) {
    const w = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() || []) {
      ++draws;
      assert.ok(prim.getAttribute('COLOR_0'), id + ' missing baked colour');
      const pos = prim.getAttribute('POSITION'), idx = prim.getIndices().getArray();
      tris += idx.length/3;
      const points = [];
      for (let i=0; i<pos.getCount(); ++i) {
        const [u,v,t] = pos.getElement(i,[]);
        const p = [0,1,2].map(n => w[n]*u+w[n+4]*v+w[n+8]*t+w[n+12]);
        ymax = Math.max(ymax,p[1]);
        radius = Math.max(radius,Math.hypot(p[0],p[2]));
        if (s.id === 'hongik') points.push(p);
      }
      if (s.id === 'hongik') for (let i=0; i<idx.length; i+=3) {
        const tri = [points[idx[i]], points[idx[i+1]], points[idx[i+2]]];
        if (tri.every(p => p[0]<-8) || tri.every(p => p[0]>16)) continue;
        assert.ok(tri.every(p => p[1]>20), 'Geometry obstructs Hongmun Hall passage');
        ++span;
      }
    }
  }
  if (s.id === 'hongik') assert.ok(span, 'Bridge missing');
  assert.ok(radius <= m.r+.02, id + ' radius ' + radius + ' exceeds ' + m.r);
  assert.ok(ymax >= (s.top ?? s.h)-.05, id + ' missing crown');
  assert.ok(draws>0 && draws<=4 && data.length<128*1024, id + ' asset budget');
  bytes += data.length;
  triangles += tris;
  largest = Math.max(largest, tris);
  maxDraws = Math.max(maxDraws,draws);
}
console.log({ sites: sites.length, bytes, triangles, maxTriangles: largest, maxDraws, minRouteGap: minGap });
