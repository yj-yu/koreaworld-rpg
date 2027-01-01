// Run after scripts/fit-yeouido.mjs. Validates the delivered assets, not a source preview.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { MeshoptDecoder } from 'meshoptimizer';
import { decodeChunk } from '../src/chunk-format.js';
import { SEOUL_ORIGIN } from '../src/districts.js';

const read = file => readFileSync(new URL('../public/'+file, import.meta.url));
const registry = JSON.parse(read('data/landmarks-meta.json'));
const { heroLandmarks } = JSON.parse(read('data/world-static.json'));
const chunk = key => decodeChunk(read('chunks/c_'+key+'.bin'));
const parc = chunk('-9_8');
for (const i of [21, 22]) {
  assert.ok(new Set(parc.buildings[i].pts).size <= 2, 'Original Parc parcel still obstructs a pedestrian path');
}
const segments = [];
for (const { roads } of [parc, chunk('-10_8'), chunk('-10_9'), chunk('-9_9')]) {
  for (const { pts, w } of roads) {
    for (let i = 0; i+3 < pts.length; i += 2) {
      segments.push([[pts[i], pts[i+1]], [pts[i+2], pts[i+3]], w/2]);
    }
  }
}

function contains([x,z], polygon) {
  let inside = false;
  for (let i = 0; i < polygon.length; ++i) {
    const [a,b] = polygon[i], [c,d] = polygon[(i+1)%polygon.length];
    if ((b>z) !== (d>z) && x < a+(z-b)*(c-a)/(d-b)) inside = !inside;
  }
  return inside;
}
function distance([x,z], [a,b], [c,d]) {
  const t = Math.min(1, Math.max(0, ((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2 || 1)));
  return Math.hypot(x-a-t*(c-a), z-b-t*(d-b));
}
function side([x,z], [a,b], [c,d]) {
  return (x-a)*(d-b)-(z-b)*(c-a);
}
function clearance(polygon) {
  let gap = Infinity;
  for (const [a,b,hw] of segments) {
    if (contains(a,polygon) || contains(b,polygon)) return -hw;
    for (let i=0; i<polygon.length; ++i) {
      const c = polygon[i], d = polygon[(i+1)%polygon.length];
      if (side(a,c,d)*side(b,c,d)<0 && side(c,a,b)*side(d,a,b)<0) return -hw;
      gap = Math.min(gap, distance(a,c,d)-hw, distance(b,c,d)-hw, distance(c,a,b)-hw, distance(d,a,b)-hw);
    }
  }
  return gap;
}

// Local coordinates relative to the actual collision wall. In this frame
// +X follows the wall, +Z points out of the building.
function projectFace(points, ring, side) {
  const [x,z] = ring[side], [a,b] = ring[(side+1)%ring.length];
  const width = Math.hypot(a-x, b-z), u = (a-x)/width, v = (b-z)/width;
  return {width, local: points.map(([s,y,t]) => [(s-x)*u+(t-z)*v, y, (t-z)*u-(s-x)*v])};
}

// The river-facing office floors must be a single surface. In particular,
// a bright pane on top of a complete glass wall would double count its area.
function checkGlazing(points, faces, site) {
  const parc = site.id === 'parc1';
  const {pts,h} = site.coll[parc ? 0 : 2];
  const {width,local} = projectFace(points,pts,parc ? 7 : 5);
  let facade = 0, lit = 0, strips = 0, lattice = 0;
  const top = h-20, bottom = 20;
  for (const [material,a,b,c] of faces) {
    const tri = [local[a],local[b],local[c]];
    if (material === 'BeaconGlow') {
      if (!tri.every(([x,,d]) => x > -.1 && x < width+.1 && d > 1 && d < 1.4)) continue;
      const ys = tri.map(p => p[1]), xs = tri.map(p => p[0]);
      if (Math.max(...ys)-Math.min(...ys) > 300 && Math.max(...xs)-Math.min(...xs) > 1.2) strips++;
      continue;
    }
    if (material === 'AnodisedAluminium') continue;
    if (!parc && material === 'LobbyGlow') {
      const ys = tri.map(p => p[1]);
      // Diagonal lighting on the IFC bevels spans several floors.
      if (Math.min(...ys) > 70 && Math.max(...ys)-Math.min(...ys) > 15) lattice++;
    }
    if (!tri.every(([x,,d]) => x >= -.04 && x <= width+.04 && d >= -.03 && d < .11)) continue;
    const [[x,y],[i,j],[k,l]] = tri;
    // Clip the triangle to the office floors. A column spans the whole
    // height while the glass beside it is split into individual rooms.
    const [lo,mid,hi] = [y,j,l].sort((u,v) => u-v);
    if (hi <= bottom || lo >= top || lo === hi) continue;
    const below = level => level <= lo ? 0 : level >= hi ? 1 : level < mid
      ? (level-lo)**2/((hi-lo)*(mid-lo)) : 1-(hi-level)**2/((hi-lo)*(hi-mid));
    const area = Math.abs((i-x)*(l-y)-(j-y)*(k-x))*.5*(below(top)-below(bottom));
    facade += area;
    if (material === 'LobbyGlow' || material === 'OfficeGlow') {
      if (parc) assert.ok(tri.every(([x]) => x > 4 && x < width-4),'Office lights behind corner steel');
      lit += area;
    }
  }
  const wall = (top-bottom)*width;
  assert.ok(facade > .99*wall && facade < 1.01*wall, site.id+' missing or doubled glass');
  assert.ok(lit > .12*wall && lit < .45*wall, site.id+' occupied office area');
  if (parc) assert.ok(strips >= 8,'Four continuous pairs of red corner triangles');
  else assert.ok(lattice >= 12,'Warm diagonal lighting missing from the IFC bevels');
  return { coverage:facade/wall, lit:lit/wall };
}

// Leave a continuous gap in the 41 to 46 cm joint between the mall and
// hotel. Fins formerly passed through the Fairmont facade below its roof.
function checkJoint(points, faces, site) {
  const mall = site.coll[2].pts;
  const hotel = site.coll[3].pts;
  const {local} = projectFace(points, mall, 1);
  const {local: [[left,,z1],[right,,z2]]} = projectFace([hotel[0],hotel.at(-1)].map(([x,z])=>[x,0,z]),mall,1);
  for (const [name,a,b,c] of faces) {
    const p = [local[a],local[b],local[c]];
    if (!p.every(([,y])=>y<19.25 && y>-12)) continue;
    if (p.some(([x])=>x<-.1 || x>100)) continue;
    const low = Math.min(...p.map(([x])=>x)), high = Math.max(...p.map(([x])=>x));
    if (high < left+.2 || low > right-.2) continue;
    const d = p.map(([x,,z])=>z-(z1+(z2-z1)*(x-left)/(right-left))/2);
    assert.ok(Math.min(...d)>.01 || Math.max(...d)<-.01, 'Fairmont joint blocked by '+name+' '+JSON.stringify(p));
  }
}

await MeshoptDecoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder });
for (const [id,count] of [['ifc-parc1',6], ['parc1',4]]) {
  const site = registry.meta.find(s => s.id === id);
  const anchor = heroLandmarks.find(s => s.id === id);
  assert.equal(site.glb, 'models/heroes/'+id+'.glb');
  assert.equal(site.ry || 0, 0);
  assert.equal(site.coll.length,count);
  assert.ok(site.far && site.approxDims && site.approxFacade);
  assert.equal(registry.fpRects[id],undefined);
  const far = registry.farShapes[id];
  const x = (anchor.lon-SEOUL_ORIGIN.lon)*SEOUL_ORIGIN.kx;
  const z = (SEOUL_ORIGIN.lat-anchor.lat)*SEOUL_ORIGIN.kz;
  const data = read(site.glb);
  const model = (await io.readBinary(data)).getRoot();
  assert.equal(model.listTextures().length + model.listAnimations().length,0);
  let tris = 0, draws = 0, maxRadius = 0, beaconSpan = 0;
  const points = [], faces = [];
  for (const node of model.listNodes()) {
    const w = node.getWorldMatrix();
    for (const prim of node.getMesh()?.listPrimitives() || []) {
      ++draws;
      assert.ok(prim.getAttribute('COLOR_0'));
      const pos = prim.getAttribute('POSITION'), mat = prim.getMaterial();
      const [red,green] = mat.getEmissiveFactor();
      const idx = prim.getIndices(), offset = points.length;
      tris += idx.getCount()/3;
      for (let j=0; j<idx.getCount(); j+=3) {
        faces.push([mat.getName(),offset+idx.getScalar(j),offset+idx.getScalar(j+1),offset+idx.getScalar(j+2)]);
      }
      let low = Infinity, high = -Infinity;
      for (let i=0; i<pos.getCount(); ++i) {
        const [a,b,c] = pos.getElement(i, []);
        const [u,y,v] = [0,1,2].map(k => w[k]*a+w[k+4]*b+w[k+8]*c+w[k+12]);
        points.push([u,y,v]);
        maxRadius = Math.max(maxRadius,Math.hypot(u,v));
        low = Math.min(low,y);
        high = Math.max(high,y);
      }
      if (red > .3 && green < .05) beaconSpan = Math.max(beaconSpan,high-low);
    }
  }
  const glazing = checkGlazing(points,faces,site);
  if (id === 'parc1') checkJoint(points,faces,site);
  let minGap = Infinity;
  for (const {pts,h} of site.coll) {
    const polygon = pts.map(([u,v]) => [u+x,v+z]);
    minGap = Math.min(minGap, clearance(polygon));
    for (const [a,b] of pts) {
      assert.ok(points.some(([u,y,v]) => y < 0 && Math.hypot(u-a,v-b)<.05), id+' misplaced lobby wall');
    }
    // A distant principal tower must cover the same ground and reach its matching near crown.
    if (h > 100) {
      assert.ok(points.some(([u,y,v]) => Math.abs(y-h)<.1 && contains([u,v],pts)), id+' missing crown '+h);
      assert.ok(far.some(([op,u,y,v,,a,,,b]) =>
        Math.abs(y+(op==='f'?b:a)-h)<6 && contains([u,v],pts)), id+' distant tower at wrong site '+h);
    }
  }
  assert.ok(minGap > 3.5, id+' new footprint approaches a road or path, gap '+minGap);
  assert.ok(draws > 0 && draws <= 5 && tris < 40000 && data.length <= 512*1024);
  assert.ok(maxRadius < site.r);
  assert.ok(model.listMaterials().some(m => m.getEmissiveFactor()[2] > .2),id+' night windows');
  if (id === 'parc1') {
    assert.ok(beaconSpan > 300,'Missing red tower lighting');
    const beacon = model.listMaterials().find(m => m.getName() === 'BeaconGlow');
    const strength = beacon?.getExtension('KHR_materials_emissive_strength')?.getEmissiveStrength() ?? 1;
    assert.ok(strength > 1.5,'Corner lighting must be visible across the river');
  }
  console.log({id,bytes:data.length,tris,draws,minGap,maxRadius,...glazing});
}
