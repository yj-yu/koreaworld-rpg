// Optional art near the Beon practice site. Trace the actual intersection
// between water and ground. Rocks and plants are illustrative and have no
// authority over the shared surface, paths, collision, or throw results.
import { Document, NodeIO } from '@gltf-transform/core';
import { Vector3 } from 'three';

function sampler({ pos, idx }) {
  const cells = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    const points = [0, 1, 2].map(k => new Vector3().fromArray(pos, idx[i+k]*3));
    const [a, b, c] = points;
    const x = Math.floor((a.x + b.x + c.x) / 30), z = Math.floor((a.z + b.z + c.z) / 30);
    const id = x + ',' + z;
    if (!cells.has(id)) cells.set(id, []);
    cells.get(id).push(points);
  }
  return (x, z) => {
    const key = Math.floor(x/10) + ',' + Math.floor(z/10);
    for (const [a, b, c] of cells.get(key) || []) {
      const u = b.x-a.x, v = c.x-a.x, w = b.z-a.z, l = c.z-a.z, d = u*l-v*w;
      const f = ((x-a.x)*l - (z-a.z)*v)/d, k = ((z-a.z)*u - (x-a.x)*w)/d;
      if (f >= -1e-5 && k >= -1e-5 && f+k <= 1.00001) return a.y*(1-f-k) + b.y*f + c.y*k;
    }
    return null;
  };
}

export async function bankArt(tile, anchor, roads) {
  const { pos, idx } = tile.lake, ground = sampler(tile), water = sampler(tile.lake);
  let seed = 192425;
  const rnd = () => ((seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296);
  const vertex = id => new Vector3().fromArray(pos, 3*id);
  const p = [], c = [], n = [], indices = [];
  const normal = new Vector3(), ab = new Vector3();
  function triangle(a, b, v, rgb, factor = 1) {
    normal.subVectors(v, a).cross(ab.subVectors(b, a)).negate().normalize();
    if (normal.lengthSq() < .9) return;
    for (const pt of [a, b, v]) {
      indices.push(p.length / 3);
      p.push(pt.x - anchor[0], pt.y, pt.z - anchor[2]);
      n.push(normal.x, normal.y, normal.z);
      c.push(rgb[0] * factor, rgb[1] * factor, rgb[2] * factor);
    }
  }
  function rock(at, radius) {
    const grey = .08 + rnd() * .22, colour = [grey * 1.08, grey, grey * (.75 + .21*rnd())];
    const angle = rnd() * Math.PI, h = radius * (.31 + rnd() * .37);
    const top = at.clone().add(new Vector3(.1 * radius, h, -.07 * radius)), base = [], rim = [];
    for (let i = 0; i < 6; i++) {
      const a = angle + i * Math.PI/3;
      const x = Math.cos(a) * radius * (.84 + .25*rnd()), z = Math.sin(a) * radius * (.57 + .25*rnd());
      base.push(new Vector3(at.x + x, at.y - h * .65, at.z + z));
      rim.push(new Vector3(at.x + .75*x, at.y + h * (.35 + .48*rnd()), at.z + .74*z));
    }
    for (let i = 0; i < 6; i++) {
      const j = (i+1) % 6;
      triangle(top, rim[j], rim[i], colour, 1.22);
      triangle(base[i], rim[i], rim[j], colour, .72);
      triangle(base[i], rim[j], base[j], colour, .63);
    }
  }
  function grass(at, height) {
    const grass = [.19 + .11*rnd(), .16 + .08*rnd(), .057];
    for (let j = 0; j < 10; j++) {
      const a = rnd() * 6.283, x = Math.cos(a), z = Math.sin(a);
      const slope = (.2 + rnd()*.77) * height;
      const h = height * (.42 + .6*rnd());
      const low = new Vector3(at.x + x * .09, at.y - .03, at.z + z * .09);
      const mid = new Vector3(low.x + .25*x*slope, at.y + h*.55, low.z + .25*z*slope);
      const end = new Vector3(low.x + x*slope, at.y + h*.78, low.z + z*slope);
      const edge = new Vector3(z*.019, 0, -x*.019);
      const left = low.clone().sub(edge), right = mid.clone().add(edge);
      triangle(left, low.clone().add(edge), mid, grass, .62);
      triangle(low.clone().add(edge), right, mid, grass, .7);
      triangle(mid, right, end, grass, 1.38);
    }
    if (height > .63) {
      const head = at.clone().add(new Vector3(.04, height, -.032));
      const side = head.clone().add(new Vector3(.018, .079, .019));
      triangle(at, at.clone().add(new Vector3(.011, 0, .012)), head, grass, 1.5);
      triangle(head, side, head.clone().add(new Vector3(-.02, .19, -.017)), [.71, .58, .32]);
    }
  }
  // Do not put decorative vegetation into the road or bridge footprint.
  const blocked = new Set();
  for (const road of roads) {
    for (let k = 0; k < road.idx.length; k += 3) {
      const tri = [0, 1, 2].map(j => 3*road.idx[k+j]);
      const xs = tri.map(i => road.pos[i]), zs = tri.map(i => road.pos[i+2]);
      const x0 = Math.floor(Math.min(...xs)), x1 = Math.ceil(Math.max(...xs));
      const z0 = Math.floor(Math.min(...zs)), z1 = Math.ceil(Math.max(...zs));
      if (x1 < 5180 || x0 > 5470 || z1 < -7810 || z0 > -7390) continue;
      for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) blocked.add(x*100000 + z);
    }
  }
  for (let k = 0; k < idx.length; k += 3) {
    const tri = [0,1,2].map(j => vertex(idx[k+j]));
    if (tri[0].distanceToSquared(new Vector3(5318, 30, -7590)) > 145*145) continue;
    const depth = tri.map(v => v.y - ground(v.x, v.z));
    const cuts = [];
    for (let i = 0; i < 3; i++) {
      const j = (i+1) % 3;
      if ((depth[i] > 0) !== (depth[j] > 0))
        cuts.push(tri[i].clone().lerp(tri[j], depth[i] / (depth[i] - depth[j])));
    }
    if (cuts.length !== 2) continue;
    const [a,b] = cuts, edge = b.clone().sub(a), length = edge.length();
    const lateral = edge.cross(new Vector3(0,1,0)).normalize();
    if (lateral.dot(tri[depth.findIndex(d => d <= 0)].clone().sub(a)) < 0) lateral.negate();
    for (let d = rnd()*.4; d < length; d += .24 + .22*rnd()) {
      const v = a.clone().lerp(b, d/length);
      const reed = rnd() < .43 && Math.sin(v.z*.31 + v.x*.4) > -.24;
      v.addScaledVector(lateral, reed ? .33 + 1.9*rnd() : rnd()*.92 - .15);
      if (blocked.has(Math.floor(v.x) * 100000 + Math.floor(v.z))) continue;
      const bottom = ground(v.x, v.z), top = water(v.x, v.z);
      if (bottom === null || (top !== null && top - bottom > (reed ? 0 : .036))) continue;
      v.y = bottom;
      if (reed) grass(v, .28 + rnd()*.74);
      else rock(v, .045 + .36*rnd()**2);
    }
  }
  if (!indices.length) throw Error('no bank art');
  const doc = new Document(), buf = doc.createBuffer();
  const attr = (type, data) => doc.createAccessor().setBuffer(buf).setType(type).setArray(data);
  const mat = doc.createMaterial('det').setDoubleSided(true).setMetallicFactor(0).setRoughnessFactor(.9);
  const prim = doc.createPrimitive().setAttribute('POSITION', attr('VEC3', Float32Array.from(p)))
    .setAttribute('NORMAL', attr('VEC3', Float32Array.from(n)))
    .setAttribute('COLOR_0', attr('VEC3', Float32Array.from(c)))
    .setIndices(attr('SCALAR', Uint32Array.from(indices))).setMaterial(mat);
  Object.assign(doc.getRoot().getAsset(), { version: '2.0', generator: 'KO-OP', copyright: 'KO-OP (yj-yu/koreaworld-rpg) CC-BY-SA-4.0' });
  const scene = doc.createScene('Illustrative riverbank').setExtras({ illustrative: true, anchor });
  scene.addChild(doc.createNode('bank_detail').setMesh(doc.createMesh('bank').addPrimitive(prim)));
  doc.getRoot().setDefaultScene(scene);
  return new NodeIO().writeBinary(doc);
}
