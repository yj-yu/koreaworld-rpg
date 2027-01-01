// Flat-shaded parts for the tower overlays: wall boxes with reveals, slanted
// ribs, roof decks, parapets, plant rooms and helipads. Optional window maps on the second material.
// Bucket 0 is the cladding, bucket 1 the panes that light after sunset.
import { Color, ShapeUtils, Vector2 } from 'three';

const tone = new Map();
const linear = hex => tone.get(hex) ?? tone.set(hex, new Color(hex).toArray()).get(hex);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
const dot = (a, b) => a[0]*b[0] + a[1]*b[1] + a[2]*b[2];

export class Kit {
  faces = [[], []];

  // Convex face. `n` is the side it is seen from, the order is fixed to match.
  face(pts, n, hex, lit = 0, uv) {
    const g = cross(sub(pts[1], pts[0]), sub(pts[2], pts[0]));
    const l = Math.hypot(...g);
    if (l < 1e-6) return;
    const s = dot(g, n) < 0 ? -1 : 1;
    const face = [s < 0 ? [...pts].reverse() : pts, g.map(v => s*v/l), linear(hex)];
    if (uv) face.push(s < 0 ? [...uv].reverse() : uv);
    this.faces[lit].push(face);
  }

  deck(ring, y, hex, up = 1) {
    const q = ring.map(([x, z]) => new Vector2(x, z));
    for (const t of ShapeUtils.triangulateShape(q, [])) this.face(t.map(i => [ring[i][0], y, ring[i][1]]), [0, up, 0], hex);
  }

  // Box turned by the unit axis [ux, uz]; w runs along it.
  box(cx, cz, [ux, uz], w, d, y0, y1, hex, { top = hex, under } = {}) {
    const p = (a, b, y) => [cx + a*w/2*ux - b*d/2*uz, y, cz + a*w/2*uz + b*d/2*ux];
    for (const [a, b, c, e, n] of [[-1,1,1,1,[-uz,0,ux]], [1,-1,-1,-1,[uz,0,-ux]], [1,1,1,-1,[ux,0,uz]], [-1,-1,-1,1,[-ux,0,-uz]]])
      this.face([p(a,b,y0), p(c,e,y0), p(c,e,y1), p(a,b,y1)], n, hex);
    if (top) this.face([p(-1,-1,y1), p(1,-1,y1), p(1,1,y1), p(-1,1,y1)], [0,1,0], top);
    if (under) this.face([p(-1,-1,y0), p(1,-1,y0), p(1,1,y0), p(-1,1,y0)], [0,-1,0], under);
  }

  // Rectangular bar between two points at one level: two sides, top, underside.
  bar([ax, az], [bx, bz], w, y0, y1, hex, under = null) {
    const l = Math.hypot(bx-ax, bz-az);
    if (l < .05) return;
    const u = [(bx-ax)/l, (bz-az)/l], p = (t, s, y) => [ax + u[0]*t - u[1]*s*w/2, y, az + u[1]*t + u[0]*s*w/2];
    for (const s of [-1, 1]) this.face([p(0,s,y0), p(l,s,y0), p(l,s,y1), p(0,s,y1)], [-u[1]*s, 0, u[0]*s], hex);
    this.face([p(0,-1,y1), p(l,-1,y1), p(l,1,y1), p(0,1,y1)], [0,1,0], hex);
    if (under) this.face([p(0,-1,y0), p(l,-1,y0), p(l,1,y0), p(0,1,y0)], [0,-1,0], under);
  }

  drum(cx, cz, rx, rz, [ux, uz], n, y0, y1, hex, inward = false) {
    const at = i => { const a = i*2*Math.PI/n, p = rx*Math.cos(a), q = rz*Math.sin(a); return [cx+p*ux-q*uz, cz+p*uz+q*ux]; };
    const ring = Array.from({ length: n }, (_, i) => at(i));
    ring.forEach(([x, z], i) => {
      const [u, w] = ring[(i+1)%n], s = inward ? -1 : 1;
      this.face([[x,y0,z],[u,y0,w],[u,y1,w],[x,y1,z]], [s*((x+u)/2-cx), 0, s*((z+w)/2-cz)], hex);
    });
    return ring;
  }

  band(inner, outer, y, hex) {
    inner.forEach((p, i) => {
      const j = (i+1) % inner.length;
      this.face([[p[0],y,p[1]], [inner[j][0],y,inner[j][1]], [outer[j][0],y,outer[j][1]], [outer[i][0],y,outer[i][1]]], [0,1,0], hex);
    });
  }

  // Painted ring and letter, a few centimetres above the pad.
  helipad(cx, cz, axis, y, r, hex = '#e6e8e2', n = 20) {
    const circle = q => Array.from({ length: n }, (_, i) => [cx + q*Math.cos(i*2*Math.PI/n), cz + q*Math.sin(i*2*Math.PI/n)]);
    this.band(circle(r*.8), circle(r), y, hex);
    const [ux, uz] = axis;
    const mark = (a, b, w, d) => {
      const p = (s, t) => [cx + (a+s*w/2)*ux - (b+t*d/2)*uz, y, cz + (a+s*w/2)*uz + (b+t*d/2)*ux];
      this.face([p(-1,-1), p(1,-1), p(1,1), p(-1,1)], [0,1,0], hex);
    };
    mark(-r*.28, 0, r*.16, r*.95); mark(r*.28, 0, r*.16, r*.95); mark(0, 0, r*.4, r*.16);
  }

  // Air handling unit: louvred box on a plinth with two dark fan mouths.
  unit(cx, cz, axis, w, d, y, h, hex = '#b9bdbb') {
    this.box(cx, cz, axis, w, d, y, y+h, hex, { top: '#c9ccc8' });
    for (const s of [-1, 1]) {
      const x = cx + s*w*.25*axis[0], z = cz + s*w*.25*axis[1], r = Math.min(w*.2, d*.36);
      const p = Array.from({ length: 6 }, (_, i) => [x + r*Math.cos(i*Math.PI/3), z + r*Math.sin(i*Math.PI/3)]);
      this.deck(p, y+h+.03, '#3d4345');
    }
  }

  // Coping that caps an existing roof edge. Mitred, with an inner face.
  parapet(ring, y0, y1, out, inside, hex, inner = hex) {
    const a = offset(ring, out), b = offset(ring, -inside);
    a.forEach((p, i) => {
      const j = (i+1) % a.length, n = outward(ring, i);
      this.face([[p[0],y0,p[1]], [a[j][0],y0,a[j][1]], [a[j][0],y1,a[j][1]], [p[0],y1,p[1]]], n, hex);
      this.face([[b[i][0],y0,b[i][1]], [b[j][0],y0,b[j][1]], [b[j][0],y1,b[j][1]], [b[i][0],y1,b[i][1]]], n.map(v => -v), inner);
    });
    this.band(b, a, y1, hex);
  }
}

// Rings run with positive area in x east, z south, so [dz, -dx] points out.
export function outward(ring, i) {
  const [ax, az] = ring[i], [bx, bz] = ring[(i+1) % ring.length], l = Math.hypot(bx-ax, bz-az);
  return [(bz-az)/l, 0, -(bx-ax)/l];
}

export function offset(ring, d) {
  const n = ring.length;
  return ring.map(([x, z], i) => {
    const [a, , b] = outward(ring, (i+n-1) % n), [c, , e] = outward(ring, i), k = 1 + a*c + b*e;
    return [x + d*(a+c)/k, z + d*(b+e)/k];
  });
}

// One elevation, corner i to i+1 of a ring. t runs along the wall, d is the
// distance in front of it. Work that reaches a corner is mitred there.
export class Wall {
  constructor(kit, ring, i) {
    const k = ring.length, [ax, az] = ring[i], [bx, bz] = ring[(i+1)%k];
    const turn = (p, q) => (p[0]*q[2]-p[2]*q[0]) / (1+dot(p, q));
    const own = outward(ring, i), m0 = turn(outward(ring, (i+k-1)%k), own), m1 = turn(own, outward(ring, (i+1)%k));
    this.kit = kit;
    this.w = Math.hypot(bx-ax, bz-az);
    this.u = [(bx-ax)/this.w, (bz-az)/this.w];
    this.n = [this.u[1], 0, -this.u[0]];
    this.p = (t, y, d) => {
      t += t < .011 ? -d*m0 : t > this.w-.011 ? d*m1 : 0;
      return [ax + this.u[0]*t + this.n[0]*d, y, az + this.u[1]*t + this.n[2]*d];
    };
  }

  // Upright panel. The four t values allow a leaning edge.
  pane(l, r, b, t, d, hex, lit = 0, lt = l, rt = r) {
    if (r - l < .02 && rt - lt < .02 || t <= b) return;
    this.kit.face([this.p(l,b,d), this.p(r,b,d), this.p(rt,t,d), this.p(lt,t,d)], this.n, hex, lit);
  }

  side(t, s, b, h, d0, d1, hex, tt = t) {
    this.kit.face([this.p(t,b,d0), this.p(t,b,d1), this.p(tt,h,d1), this.p(tt,h,d0)], [s*this.u[0], 0, s*this.u[1]], hex);
  }

  shelf(l, r, y, d0, d1, up, hex) {
    this.kit.face([this.p(l,y,d0), this.p(r,y,d0), this.p(r,y,d1), this.p(l,y,d1)], [0, up, 0], hex);
  }

  // Upright fin with both returns.
  fin(t, w, b, h, d0, d1, hex, shade, tt = t) {
    this.pane(t-w/2, t+w/2, b, h, d1, hex, 0, tt-w/2, tt+w/2);
    this.side(t-w/2, -1, b, h, d0, d1, shade, tt-w/2);
    this.side(t+w/2, 1, b, h, d0, d1, shade, tt+w/2);
  }

  // Horizontal ledge: front, underside, optional top and ends.
  ledge(l, r, b, h, d0, d1, hex, { under = '#5b646b', top = null, ends = null } = {}) {
    this.pane(l, r, b, h, d1, hex);
    if (under) this.shelf(l, r, b, d0, d1, -1, under);
    if (top) this.shelf(l, r, h, d0, d1, 1, top);
    if (ends) { this.side(l, -1, b, h, d0, d1, ends); this.side(r, 1, b, h, d0, d1, ends); }
  }
}

export function triangles(kit) {
  return kit.faces.map(f => f.reduce((s, [p]) => s + p.length - 2, 0));
}

// Two draws: cladding and lit panes. Quads share their diagonal vertices.
export async function writeTower(kit, { names, emissive, rough = [.42, .34], metal = [.2, .08], glazing, out }) {
  const { Document, NodeIO } = await import('@gltf-transform/core');
  const { mkdtempSync, rmSync } = await import('node:fs');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { execFileSync } = await import('node:child_process');
  const doc = new Document(), buffer = doc.createBuffer(), scene = doc.createScene();
  doc.getRoot().getAsset().copyright = 'Copyright (c) KO-OP (yj-yu/koreaworld-rpg) | CC-BY-SA-4.0';
  for (const [lit, faces] of kit.faces.entries()) {
    const pos = [], norm = [], color = [], idx = [], uv = [];
    for (const [pts, n, c, coords] of faces) {
      if (coords) for (const pair of coords) uv.push(...pair);
      const k = pos.length/3;
      for (const q of pts) { pos.push(...q); norm.push(...n); color.push(...c); }
      for (let i = 2; i < pts.length; i++) idx.push(k, k+i-1, k+i);
    }
    const attr = (array, type = 'VEC3') => doc.createAccessor().setBuffer(buffer).setType(type).setArray(array);
    const mat = doc.createMaterial().setRoughnessFactor(rough[lit]).setMetallicFactor(metal[lit]);
    if (lit) mat.setEmissiveFactor(emissive);
    const prim = doc.createPrimitive().setMaterial(mat).setIndices(attr(new Uint16Array(idx), 'SCALAR'));
    if (lit && glazing) {
      if (uv.length !== 2 * pos.length / 3) throw Error('missing window UV');
      const texture = data => doc.createTexture().setImage(data).setMimeType('image/png');
      mat.setBaseColorTexture(texture(glazing.day)).setEmissiveTexture(texture(glazing.night));
      prim.setAttribute('TEXCOORD_0', attr(new Float32Array(uv), 'VEC2'));
    }
    if (pos.length/3 > 65535) throw Error('split the facade');
    for (const [k, a] of Object.entries({ POSITION: pos, NORMAL: norm, COLOR_0: color })) prim.setAttribute(k, attr(new Float32Array(a)));
    scene.addChild(doc.createNode(names[lit]).setMesh(doc.createMesh().addPrimitive(prim)));
  }
  const tmp = mkdtempSync(join(tmpdir(), 'tower-'));
  try {
    const file = join(tmp, 'raw.glb');
    await new NodeIO().write(file, doc);
    execFileSync('node_modules/.bin/gltf-transform', ['meshopt', file, out, '--level', 'medium']);
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
  console.log('Generated', out, triangles(kit).join(' + '), 'tris');
}
