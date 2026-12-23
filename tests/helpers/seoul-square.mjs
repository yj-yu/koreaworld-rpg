// Keep the existing 4.5 m limit outside the west arcade and its short
// return. Check each side against its own measured pavement and signs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { Raycaster, Vector3 } from 'three';
import { decodeTerrainOverview, ROOF_PALETTE } from '../../src/chunk-format.js';
import { loadWorkerData } from '../../src/worker-init-data.js';
import { ChunkCollider, decodeSurfaceTile, pickY, pointInPoly, sampleTri } from '../../src/streamer.js';
import { planChunkSigns, setSignBrands } from '../../src/signs.js';
import { landmarkMeshes } from './landmark-meshes.mjs';

const read = file => readFileSync(new URL('../../public/' + file, import.meta.url));
const raw = key => Uint8Array.from(read('chunks/' + key + '.bin')).buffer;

async function streets() {
  const saved = { fetch, self: globalThis.self };
  try {
    globalThis.fetch = async p => p.endsWith('.json') ? Response.json(JSON.parse(read(p))) : new Response(null, { status: 404 });
    const { tables, bldgColors, signFaces } = await loadWorkerData(p => p);
    let built;
    globalThis.self = { postMessage(m) { built = m; } };
    await import('../../src/chunk-worker.js?square');
    self.onmessage({ data: { type: 'init', tables, bldgColors, roofPalette: ROOF_PALETTE,
      overview: decodeTerrainOverview(raw('terrain_overview')) } });
    self.onmessage({ data: { type: 'build', lod: 'near', buffer: raw('c_-1_2'), demBuf: raw('height_-1_1') } });
    assert.equal(built.type, 'built', built.message);
    return { built, signFaces: signFaces.get('-1,2') };
  } finally {
    Object.assign(globalThis, saved);
  }
}

export async function checkedSquareFloors({ pts }, asset, dem) {
  const meshes = await landmarkMeshes(asset), anchor = dem + asset.yOff;
  assert.equal(meshes.length, 2);
  assert.ok(meshes.some(m => m.material.emissiveMap && m.material.userData.receiveShadow));
  const { built, signFaces } = await streets();
  const ring = Array.from({ length: pts.length/2 }, (_, i) => new Vector3(pts[2*i], 0, pts[2*i+1]));
  const center = ring.reduce((s, v) => s.add(v), new Vector3()).divideScalar(ring.length);
  const a = ring[1], w = a.distanceTo(ring[0]), axis = ring[0].clone().sub(a).normalize();
  const out = new Vector3(-axis.z, 0, axis.x);
  const at = (t, d) => a.clone().addScaledVector(axis, t).addScaledVector(out, d);
  assert.ok(w > 101 && w < 102 && axis.z > .999);
  const collider = new ChunkCollider();
  collider.setChunk('-1,2', built.coll, built.bounds);
  collider.setRoad('-1,2', built.road, built.roadSegs);
  const tile = decodeSurfaceTile(raw('height_-1_1'));
  const ground = (x, z) => sampleTri(tile.heights, tile.n, tile.n, tile.x0, tile.z0, tile.cell, x, z, tile.cover);
  const surface = ({ x, z }) => {
    const g = ground(x, z);
    return pickY(g, collider.roadAt(x, z, g+1.6, g), g) - anchor;
  };
  const [owner, other] = built.coll.filter(b => b.pts && !b.in && pointInPoly(center.x, center.z, b.pts));
  assert.ok(owner && !other && owner.pts.length === 74 && !owner.pil);
  assert.equal(collider.roofAt(center.x, center.z, Infinity), owner.top);
  assert.ok(!owner.sg.includes(0), 'the stock storefronts must remain on their own returns');

  // The shop mesh also drives independent 3D props. Hiding just the
  // metal bands would leave a second row of doors and shutters.
  const walls = built.shop.pos;
  const starts = (p, i) => Math.hypot(walls[i]-p.x, walls[i+2]-p.z) < .01;
  for (let i = 0; i < walls.length; i += 12)
    assert.ok(!starts(ring[0], i) || !starts(ring[1], i+3), 'stock doors over the west arcade');
  for (const side of [5, 6, 34])
    assert.ok(owner.sg.includes(side), 'keep shop trim on the returns');

  // Decode the marked GLB in world space. Classify each complete triangle,
  // including its furthest relief. Check the narrow return separately.
  const east = ring[2], north = a.clone().sub(east), span = north.length(), limit = span*8/19;
  north.normalize();
  const normal = new Vector3(-north.z, 0, north.x), feet = [];
  assert.ok(span > 38 && span < 39 && normal.z < -.99 && !owner.sg.includes(1));
  const low = [], gaps = [];
  const bottoms = [];
  for (const mesh of meshes) {
    let bottom = Infinity;
    const { index, attributes: { position } } = mesh.geometry;
    const vertex = i => {
      const p = new Vector3().fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld).add(center);
      const v = p.clone().sub(a);
      return { p, t: v.dot(axis), d: v.dot(out), y: p.y };
    };
    for (let i = 0; i < index.count; i += 3) {
      const tri = [0, 1, 2].map(j => vertex(index.getX(i+j)));
      const y = Math.min(...tri.map(v => v.y)), h = Math.max(...tri.map(v => v.y));
      if (y > 4.5) continue;
      const left = Math.min(...tri.map(v => v.t)), right = Math.max(...tri.map(v => v.t));
      const d = Math.max(...tri.map(v => v.d));
      if (left < -.008 || tri.some(v => v.d < .008)) {
        const onReturn = tri.every(({ p }) => {
          const q = p.clone().sub(east), x = q.dot(north), z = q.dot(normal);
          return x > limit-.004 && x < span+.096 && z > .008 && z < .098;
        });
        const onCorner = left > -.096 && right < .224 && tri.every(v => v.d > .008 && v.d < .098);
        assert.ok(h < 4.68 && (onReturn || onCorner), 'outside the northwest corner');
        const floor = tri.filter(({ p }) => p.y-surface(p) < .11);
        for (const { p } of tri) assert.ok(p.y >= surface(p));
        if (floor.length === 2) {
          for (let j = 0; j <= 12; j++) {
            const p = floor[0].p.clone().lerp(floor[1].p, j/12);
            feet.push(p.y - surface(p));
          }
        }
        continue;
      }
      assert.ok(left > -.008 && right < w+.008 && h < 4.68, 'apron must stay within the west lobby span');
      const canopy = left >= 44 && right <= 60 && y > -.44 && h < -.14;
      const doors = left >= 48 && right <= 57 && h < -4.36;
      assert.ok(d < (canopy ? 1.38 : doors ? .19 : .105), 'relief projects into a walking path');
      for (const v of tri) {
        assert.ok(v.d > .008 && v.y >= surface(v.p), 'behind the wall or below pavement');
        if (canopy) assert.ok(v.y - surface(v.p) > 5.4);
      }
      const foot = tri.filter(v => v.y < -5);
      if (foot.length === 2) {
        for (let j = 0; j <= 12; j++) {
          const p = foot[0].p.clone().lerp(foot[1].p, j/12);
          gaps.push(p.y - surface(p));
        }
      }
      low.push({ left, right, y, h, d });
      bottom = Math.min(bottom, y);
    }
    bottoms.push(bottom);
  }
  assert.ok(gaps.length >= 650 && Math.min(...gaps) >= 0 && Math.max(...gaps) < .095,
    'plinth should follow the pavement across all 50 panes');
  assert.ok(feet.length >= 11*13 && Math.min(...feet) >= 0 && Math.max(...feet) < .095,
    'northwest return should meet the pavement');
  for (let bay = 8; bay < 19; bay++) {
    const atSide = d => east.clone().lerp(a, (bay+.5)/19).addScaledVector(normal, d);
    for (const y of [surface(atSide(.055))+.15, 2]) {
      const r = new Raycaster(atSide(3).sub(center).setY(y), normal.clone().negate());
      const side = r.intersectObjects(meshes)[0];
      assert.ok(side?.distance < 2.96 && side.object.material.emissiveMap, 'incomplete northern return');
    }
    for (const d of [.44, 1.5, 5, 9]) assert.ok(!collider.hits(atSide(d), .30), 'blocked northern approach');
    assert.ok(collider.hits(atSide(.1), .30));
  }
  const hit = (t, y) => new Raycaster(at(t, 4).sub(center).setY(y), out.clone().negate()).intersectObjects(meshes)[0];
  for (let i = 0; i < 50; i++) {
    const t = .84+(i+.5)*(w-1.68)/50;
    const pane = hit(t, 46), pier = hit(t-.88, 46);
    assert.ok(pane?.object.material.emissiveMap && pane.distance < 3.90);
    assert.ok(pier?.distance < pane.distance-.18 && !pier.object.material.emissiveMap);
    const u = w*(i+.5)/50;
    assert.ok(hit(u, surface(at(u,.055))+.15)?.distance < 3.96, 'hole below entrance');
    for (const d of [.44, 1.5, 5, 9]) assert.ok(!collider.hits(at(u, d), .30), 'blocked approach');
    assert.ok(collider.hits(at(u, .1), .30), 'preserve the original wall collision');
    const road = at(u, 16);
    assert.ok(Number.isFinite(collider.roadAt(road.x, road.z)), 'expected a separate road surface');
  }

  // The 20 upper floors have a small horizontal return inside the
  // deeper vertical reveals. Cast onto both surfaces from street and sky.
  const pitch = (77.5-10.35)/20;
  for (const bay of [0, 12, 25, 37, 49]) {
    const t = .84+(bay+.5)*(w-1.68)/50;
    for (let j = 0; j < 20; j++) {
      const y = 77.5-(j+9/14)*pitch;
      const window = hit(t, y+.15), sill = hit(t, y-.15);
      assert.ok(sill?.object.material.emissiveMap && window?.object.material.emissiveMap);
      const depth = window.distance-sill.distance;
      assert.ok(depth > .019 && depth < .04, 'missing or oversized spandrel return');
      const inner = new Raycaster(at(t, 4-sill.distance-.01).sub(center).setY(y-.15),
        out.clone().negate(), 0, .05).intersectObjects(meshes);
      assert.equal(inner.length, 0, 'duplicate pane behind the spandrel');
      const mid = 4-(window.distance+sill.distance)/2;
      const lip = new Raycaster(at(t, mid).sub(center).setY(y+.09),
        new Vector3(0,-1,0), 0, .18).intersectObjects(meshes)[0];
      assert.ok(lip && Math.abs(lip.point.y-y) < .005, 'open ledge in the media facade');
    }
  }

  for (const t of [50.61, 54.67]) assert.ok(hit(t, -6)?.distance < 3.86, 'curved entrance leaf');

  // The two curved door heads meet a glazed transom between the shop signs.
  for (const bay of [12, 13]) {
    for (const u of [.2, .4, .5, .6, .8]) {
      const t = w*(bay+u)/25;
      const top = new Raycaster(at(t,.10).sub(center).setY(-3.8), new Vector3(0,-1,0), 0, 1)
        .intersectObjects(meshes)[0];
      assert.ok(top && Math.abs(top.point.y+4.39) < .005, 'open revolving door head');
      const light = hit(t, -3.91);
      assert.ok(light?.distance < 3.96 && light.object.material.emissiveMap, 'interrupted lobby glazing');
    }
  }

  // Check both the daylight slot behind the crown and the lower overhang
  // on all three elevations, including the backs of the two returns.
  for (const [j, count] of [[0,50], [1,19], [36,19]]) {
    const start = ring[(j+1)%ring.length], along = ring[j].clone().sub(start);
    const n = new Vector3(-along.z, 0, along.x).normalize();
    for (let bay = 0; bay < count; bay++) {
      const p = start.clone().lerp(ring[j], (bay+.5)/count).sub(center);
      const panel = (d, y, dy) => new Raycaster(p.clone().addScaledVector(n,d).setY(y),
        new Vector3(0,dy,0), 0, 1).intersectObjects(meshes)[0];
      for (const d of [.1,.2,.3,.4]) {
        const cap = panel(d, 80, -1);
        assert.ok(cap && Math.abs(cap.point.y-79.73) < .005, 'open crown return');
      }
      const lip = panel(.43, 10, 1);
      assert.ok(lip && Math.abs(lip.point.y-10.17) < .005, 'open sill above the arcade');
    }
  }

  // Inspect the actual compressed UVs and the embedded night map. A flipped
  // image or a misplaced return can hide the picture behind a ceramic rib.
  const file = read(asset.glb), end = 20+file.readUInt32LE(12);
  const glb = JSON.parse(file.toString('utf8', 20, end));
  const light = glb.materials.find(m => m.emissiveTexture).emissiveTexture;
  const img = glb.images[glb.textures[light.index].source];
  const view = glb.bufferViews[img.bufferView], off = end+8+view.byteOffset;
  const { data, info } = await sharp(file.subarray(off, off+view.byteLength)).removeAlpha().raw()
    .toBuffer({ resolveWithObject: true });
  const rgb = (bay, row) => {
    const pane = hit(.84+(bay+.5)*(w-1.68)/50, 77.5-67.15*row);
    const map = pane.object.material.emissiveMap;
    map.updateMatrix();
    const uv = pane.uv.applyMatrix3(map.matrix);
    const p = (Math.floor(uv.y*info.height)*info.width+Math.floor(uv.x*info.width))*3;
    return [...data.subarray(p, p+3)];
  };
  const sun = rgb(32, .35), wing = rgb(21, .56), wake = rgb(31, .82);
  assert.ok(sun[0] > 200 && sun[2] < 115 && wing[0] < 80 && wing[2] > 175, 'sun and folded blue wing');
  assert.ok(Math.min(...rgb(31, .46)) > 195 && wake[0] > 210 && wake[1] > 155, 'neck and reflection');
  assert.ok(Math.max(...rgb(10, .22)) < 15, 'the surrounding dark office glass stays dark');

  // The sign system and pavement are shared by the low/high detail presets.
  // Test the entire projected plate, including bar rails at d=.03 and both
  // sides of a vertical blade, whose inboard edge is at d=.12 (src/signs.js).
  const shops = JSON.parse(read('chunks/s_-1_2.json'));
  const brands = JSON.parse(read('data/sign-brands.json')).brands;
  for (const style of [{}, brands]) for (const maxSigns of [400, 1200]) {
    setSignBrands(style);
    let boxes = 0, blades = 0, side = 0;
    const labels = planChunkSigns(shops, { blds: built.coll, shop: built.shop, pip: pointInPoly,
      signFaces, heightAt: ground, maxSigns });
    for (const [f, s, hw, , lo, hi, style] of labels) {
      if (f[11] !== owner) continue;
      const p = new Vector3(f[0]+s*f[8], 0, f[1]+s*f[9]).sub(a);
      if (p.dot(out) < -1) {
        assert.ok(p.dot(out)+hw < -20);
        assert.ok(p.add(a).sub(east).dot(north)+hw < limit-1, 'north wall sign at the first pier');
        side++;
        continue;
      }
      const t = p.dot(axis), blade = style === 5, half = blade ? .042 : hw;
      if (blade) blades++;
      else boxes++;
      for (const r of low) {
        if (r.right < t-half || r.left > t+half || r.h < lo-anchor || r.y > hi-anchor) continue;
        assert.ok(r.d < (blade ? .108 : .026), 'obstructed dynamic sign');
      }
    }
    assert.deepEqual([boxes, blades, side], [8, 5, 2]);
    const tenants = labels.filter(([f,,,,,,floor]) => f[11] === owner && floor < 5);
    assert.deepEqual(tenants.map(row => row[8]).sort(),
      ['고레카레', '공차', '동화고옥', '본우리반상', '봉추찜닭', '블러섬랜드', '서울로인', '투뿔등심', '하코야', '해초섬'].sort());
  }
  setSignBrands({});
  return bottoms;
}
