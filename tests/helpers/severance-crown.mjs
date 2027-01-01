import assert from 'node:assert/strict';
import { PNG } from 'pngjs';
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector2, Vector3 } from 'three';
import { buildTerrainTileMesh, ChunkCollider, pointInPoly } from '../../src/streamer.js';

// The stock map roof is the landing surface. The silver lip should bridge
// from inside it to the curtain on all four sides, including the cut-ins.
export function checkSeveranceRoof(scene, center, pts) {
  const boundary = new Map(), points = new Map();
  scene.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry;
    for (let i = 0; i < g.index.count; i += 3) {
      const face = [0,1,2].map(j => new Vector3().fromBufferAttribute(g.attributes.position,
        g.index.getX(i+j)).applyMatrix4(o.matrixWorld).add(center));
      if (face.some(p => p.y < 104.96)) continue;
      const keys = face.map(p => {
        const k = p.x + ',' + p.z;
        points.set(k, p);
        return k;
      });
      for (let j = 0; j < 3; j++) {
        const a = keys[j], b = keys[(j+1)%3];
        if (boundary.delete(b+' '+a)) continue;
        assert.ok(!boundary.has(a+' '+b), 'overlapping roof strips');
        boundary.set(a+' '+b, [a,b]);
      }
    }
  });
  const next = new Map(boundary.values()), rings = [];
  assert.equal(next.size, boundary.size, 'branched roof edge');
  while (next.size) {
    const first = next.keys().next().value;
    let key = first, area = 0;
    const inner = pointInPoly(points.get(key).x, points.get(key).z, pts);
    do {
      const a = points.get(key), b = points.get(next.get(key));
      assert.ok(b, 'open Severance roof');
      for (const t of [0, .25, .5, .75]) {
        const p = a.clone().lerp(b,t);
        assert.equal(pointInPoly(p.x,p.z,pts), inner, 'upper return crossed the map wall');
      }
      area += a.x*b.z-a.z*b.x;
      const from = key;
      key = next.get(key);
      next.delete(from);
    } while (key !== first);
    // Both full loops, wound opposite ways and covering the 16-point lot.
    assert.ok(Math.abs(area/2) > 2400 && (area > 0) === inner, 'undersized or reversed silver cap');
    rings.push(inner);
  }
  assert.deepEqual(rings.sort(), [false,true]);
}

// Sample the exported joints from below and along the fascia. Count all
// front faces so two sheets at the same distance still fail.
function checkCanopy(scene, center, ring) {
  const u = ring[14].clone().sub(ring[0]).normalize();
  const n = new Vector3(-u.z, 0, u.x), up = new Vector3(0, 1, 0);
  const base = ring[0].clone().lerp(ring[14], .5).sub(center);
  const cast = (x, y, d, dir = up, far = .25) => {
    const p = base.clone().addScaledVector(u, x).addScaledVector(n, d).setY(y);
    return new Raycaster(p, dir, 0, far).intersectObject(scene);
  };
  const near = (value, target) => Math.abs(value-target) < .004;
  for (let i = -18; i <= 18; i++) {
    const hits = cast(i+.127, 4.5, .231);
    assert.equal(hits.length, 1, 'duplicate or missing canopy soffit');
    assert.ok(near(hits[0].point.y, 4.66));
  }
  for (let i = -3; i <= 3; i++) {
    const x = i*5.46, w = Math.abs(i) === 3 ? 2.09 : 2.28;
    const [pane] = cast(x, 4.5, 1.6);
    assert.ok(pane?.object.material.emissiveMap && near(pane.point.y, 4.62), 'light well');
    for (const [dx,d] of [[-w-.03,1.6],[w+.03,1.6],[0,.69],[0,3.46]]) {
      const [rim] = cast(x+dx, 4.5, d);
      assert.ok(near(rim?.point.y, 4.64) && !rim.object.material.map, 'missing bevel');
    }
  }
  for (const sign of [-1,1]) {
    const across = u.clone().multiplyScalar(-sign);
    // Project the outer sill back from the actual bowed curtain wall.
    for (const x of [18.68,19.4,21.2,24.2]) {
      const [glass] = cast(sign*x, 4.71, .6, n.clone().negate());
      const d = .6-glass.distance;
      assert.equal(cast(sign*x, 4.5, d-.004).length, 1, 'gap below transom');
      assert.equal(cast(sign*x, 4.5, d+.004).length, 0, 'sill beyond glass');
    }
    assert.equal(cast(sign*18.7, 4.5, 2).length, 0, 'light extends beyond canopy');
    assert.ok(near(cast(sign*18.6, 4.5, 2)[0]?.point.y, 4.66), 'lost edge margin');
    assert.ok(near(cast(sign*3.5, 5, 4.106, across, .4)[0]?.distance, .32), 'open sign side');
    assert.ok(near(cast(sign*.15, 6.84, .482, across)[0]?.distance, .11), 'open mullion');
  }
  for (const y of [4.64, 5.46]) {
    assert.ok(near(cast(.1, y, 3.91, n)[0]?.distance, .17), 'open back of projecting name');
  }
  const header = cast(.012, 8.025, .6, n.clone().negate(), .12);
  assert.equal(header.length, 1, 'mullion continues over header');
  assert.ok(near(header[0].distance, .105));
}

export function checkSeveranceLettering(glb, hit, scene, center, ring) {
  checkCanopy(scene, center, ring);
  const size = glb.readUInt32LE(12), json = JSON.parse(glb.toString('utf8',20,20+size));
  const wall = json.materials.find(m => m.emissiveTexture);
  assert.notEqual(wall.pbrMetallicRoughness.baseColorTexture.index, wall.emissiveTexture.index);
  // Project the two bilingual signs through the exported material transform.
  // A mirrored UV, a plate facing away or a curtain in front would fail.
  for (const [u,h,x,y] of [[-17,102.8,59,277],[17,102.8,269,277],[0,104.6,164,266],
                            [-3,5,9,311],[3,5,215,311],[0,4.7,112,322]]) {
    const ray = hit(u,h);
    const m = ray.object.material.map;
    m.updateMatrix();
    const uv = ray.uv.clone().applyMatrix3(m.matrix).multiplyScalar(328);
    assert.ok(uv.distanceTo(new Vector2(x,y)) < 1.5, 'lettering position or direction changed');
  }
  // Only edges 14 and 15 face Seoul Station. All the remaining walls
  // should sample the unlettered metal swatch, including the narrow returns.
  for (let i = 0; i < 14; i++) {
    const a = ring[i], b = ring[i+1];
    const n = new Vector3(b.z-a.z, 0, a.x-b.x).normalize();
    for (const t of [.2,.5,.8]) {
      const p = a.clone().lerp(b,t).sub(center).setY(102.8).addScaledVector(n,1.7);
      const r = new Raycaster(p,n.clone().negate()).intersectObject(scene)[0];
      const m = r.object.material.map;
      m.updateMatrix();
      const uv = r.uv.clone().applyMatrix3(m.matrix).multiplyScalar(328);
      assert.ok(uv.x > 283 && uv.x < 323 && uv.y > 308 && uv.y < 324, 'duplicate name');
    }
  }
  for (const texture of [wall.pbrMetallicRoughness.baseColorTexture, wall.emissiveTexture]) {
    const v = json.bufferViews[json.images[json.textures[texture.index].source].bufferView];
    const start = 28 + size + (v.byteOffset || 0);
    const img = PNG.sync.read(glb.subarray(start,start+v.byteLength));
    assert.deepEqual([img.width,img.height], [328,328]);
    const night = texture === wall.emissiveTexture;
    const mean = (x, y, w, h, channel) => {
      let sum = 0;
      for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) {
        sum += img.data[4*(j*img.width+i)+channel];
      }
      return sum/(w*h);
    };
    if (night) assert.ok(mean(10,270,31,14,1) < 65, 'unlit backing behind crown name');
    else assert.ok(mean(55,66,117,152,2) > mean(55,252,117,12,2) + 75, 'lower reflections');
    // Separate strokes on both lines of English and the adjacent Korean.
    for (const [x,y,w,h] of [[68,269,147,16],[218,269,90,9],[218,278,68,8],
                              [31,294,184,17],[29,312,188,11]]) {
      let dark = 0, light = 0, glowing = 0;
      for (let j = y; j < y+h; j++) for (let i = x; i < x+w; i++) {
        const g = img.data[4*(j*img.width+i)+1];
        if (g < 60) dark++;
        if (g > 110) light++;
        if (g > 170) glowing++;
      }
      if (night && y < 289) assert.ok(glowing > .17*w*h, 'illuminated crown lettering');
      assert.ok(dark > .10*w*h && light > .25*w*h, 'lost name contrast');
    }
  }
}

export function checkSeveranceLanding(coll, pts, originY) {
  const world = new ChunkCollider();
  world.setChunk('-1,2',coll);
  const roof = (x,z) => {
    const y = world.roofAt(x,z,Infinity);
    assert.ok(y-originY >= 104.985 && y-originY <= 105.01, 'loss of the flat landing');
  };
  for (let i = 0; i < pts.length; i += 2) {
    const j = (i+2)%pts.length;
    const dx = pts[j]-pts[i], dz = pts[j+1]-pts[i+1], s = .35/Math.hypot(dx,dz);
    roof(pts[i]+dx*.5-dz*s, pts[i+1]+dz*.5+dx*s);
  }
  const dx = pts[28]-pts[0], dz = pts[29]-pts[1], length = Math.hypot(dx,dz);
  const at = (u,d) => [pts[0]+dx*.5+(dx*u-dz*d)/length, pts[1]+dz*.5+(dz*u+dx*d)/length];
  for (const u of [-23,-13.65,-5.46,0,5.46,13.65,23]) {
    roof(...at(u,-.35));
    for (const d of [.48,1,3,5,12]) {
      const [x,z] = at(u,d);
      assert.ok(!world.hits({x,z},.28), 'pedestrian route obstructed');
      assert.equal(world.roofAt(x,z,Infinity), -Infinity, 'portico must not extend the roof collision');
    }
  }
}

// At pedestrian height the DEM used to swallow the bottom of the steel strip.
// Cast against the actual near geometry from the opposite sidewalk. Probe both
// ends of each segment as the walk slopes across all three glazed portals.
export async function checkSeveranceSills(built, trim, pts, ground, demBuf) {
  const terrain = await buildTerrainTileMesh(demBuf, true, true, new Map());
  const material = new MeshBasicMaterial({ side:DoubleSide });
  const scene = [built.det, built.road, built.glass, built.wall, built.shop, terrain].map(({ pos, idx }) => {
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(pos, 3));
    // Keep triangles spanning the sight lines, including long road edges.
    const near = [];
    for (let k=0; k<idx.length; k+=3) {
      const a=idx[k]*3, b=idx[k+1]*3, c=idx[k+2]*3;
      if (Math.max(pos[a],pos[b],pos[c]) < -432 || Math.min(pos[a],pos[b],pos[c]) > -400 ||
          Math.max(pos[a+2],pos[b+2],pos[c+2]) < 1053 || Math.min(pos[a+2],pos[b+2],pos[c+2]) > 1079) continue;
      near.push(idx[k],idx[k+1],idx[k+2]);
    }
    g.setIndex(near);
    return new Mesh(g, material);
  });
  const eye = new Vector3(-431.137, 0, 1077.481);
  eye.y = ground(eye.x,eye.z)+1.68;
  const mean = k => pts.reduce((sum,x,i) => i%2 === k ? sum+x : sum,0)*2/pts.length;
  const y0 = ground(mean(0),mean(1));
  let count = 0;
  for (const [edge, parts] of Object.entries(trim)) {
    const i = 2*edge, j = (i+2)%pts.length;
    const dx = pts[j]-pts[i], dz = pts[j+1]-pts[i+1], len = Math.hypot(dx,dz);
    for (const [u, offset, y, w, h] of parts) {
      if (offset !== .112 || y >= -2) continue;
      count++;
      for (const f of [-.495,0,.495]) {
        const t = u + f*w/len;
        const x = pts[i]+dx*t+dz*offset/len, z = pts[i+1]+dz*t-dx*offset/len;
        const height = y0+y+h, reveal = height-ground(x,z);
        assert.ok(reveal >= .04 && reveal <= .15 && reveal < h, 'sill must meet the sloping walk');
        const to = new Vector3(x,height-.04,z);
        const ray = new Raycaster(eye, to.clone().sub(eye).normalize(), 0, eye.distanceTo(to)+.01);
        const [hit] = ray.intersectObjects(scene);
        assert.ok(hit?.object === scene[0] && hit.point.distanceTo(to)<.002, 'sill hidden from sidewalk');
        assert.ok(built.det.col[3*hit.face.a] > .7, 'lost brushed steel contrast');
      }
    }
  }
  assert.equal(count,10); // Three strips per door. One is split across edges 14 and 15.
}
