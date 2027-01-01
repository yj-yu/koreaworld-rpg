// Small solid shapes in world metres, appended to an existing GLB primitive so
// that a station forecourt gains furniture without another draw call.
import assert from 'node:assert/strict';

const sub = (a, b) => a.map((v, i) => v - b[i]);
const cross = (a, b) => [a[1]*b[2]-a[2]*b[1], a[2]*b[0]-a[0]*b[2], a[0]*b[1]-a[1]*b[0]];
export const shade = (c, f) => c.map(v => Math.max(0, Math.min(255, Math.round(v * f))));

export class Kit {
  constructor() { this.pos = []; this.norm = []; this.col = []; this.idx = []; }
  // Convex face, counter-clockwise from outside. One colour, or one a corner.
  face(points, color, normal) {
    let n = normal ?? cross(sub(points[1], points[0]), sub(points[2], points[0]));
    const l = Math.hypot(...n); if (l < 1e-9) return;
    n = n.map(v => v / l);
    const o = this.pos.length / 3;
    points.forEach((p, i) => {
      this.pos.push(...p); this.norm.push(...(Array.isArray(n[0]) ? n[i] : n));
      this.col.push(...(Array.isArray(color[0]) ? color[i] : color));
    });
    for (let i = 2; i < points.length; i++) this.idx.push(o, o + i - 1, o + i);
  }
  both(points, color, under = color) { this.face(points, color); this.face([...points].reverse(), under); }
  // Box about (x, z) from y0 to y1, turned so that local +x points along yaw.
  // skip: letters of hidden sides (b bottom, t top, n -z, s +z, w -x, e +x).
  box(x, z, y0, y1, w, d, color, { yaw = 0, skip = 'b' } = {}) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const P = (u, v, y) => [x + u*c - v*s, y, z + u*s + v*c], a = w/2, b = d/2;
    const put = (k, pts, f) => { if (!skip.includes(k)) this.face(pts, shade(color, f)); };
    put('t', [P(-a,-b,y1), P(-a,b,y1), P(a,b,y1), P(a,-b,y1)], 1.04);
    put('b', [P(-a,-b,y0), P(a,-b,y0), P(a,b,y0), P(-a,b,y0)], .6);
    put('s', [P(-a,b,y0), P(a,b,y0), P(a,b,y1), P(-a,b,y1)], 1);
    put('n', [P(a,-b,y0), P(-a,-b,y0), P(-a,-b,y1), P(a,-b,y1)], .92);
    put('e', [P(a,b,y0), P(a,-b,y0), P(a,-b,y1), P(a,b,y1)], .97);
    put('w', [P(-a,-b,y0), P(-a,b,y0), P(-a,b,y1), P(-a,-b,y1)], .97);
  }
  // Bar of square section between two points.
  bar(a, b, t, color) {
    const d = sub(b, a), l = Math.hypot(...d), u = d.map(v => v / l);
    let s = cross(u, Math.abs(u[1]) > .9 ? [1,0,0] : [0,1,0]); const sl = Math.hypot(...s); s = s.map(v => v/sl*t/2);
    const w = cross(s, u), o = (p, i, j) => p.map((v, k) => v + s[k]*i + w[k]*j);
    for (const [i, j, m, n] of [[1,1,-1,1],[-1,1,-1,-1],[-1,-1,1,-1],[1,-1,1,1]]) {
      const q = [o(a,i,j), o(a,m,n), o(b,m,n), o(b,i,j)];
      const nn = cross(sub(q[1],q[0]), sub(q[2],q[0])), out = s.map((v,k) => v*(i+m)+w[k]*(j+n));
      this.face(nn.reduce((r,v,k) => r+v*out[k],0) > 0 ? q : q.reverse(), color);
    }
    const end = p => [o(p,1,1), o(p,-1,1), o(p,-1,-1), o(p,1,-1)];
    for (const [p, dir] of [[a,-1],[b,1]]) {
      const q = end(p), nn = cross(sub(q[1],q[0]), sub(q[2],q[0]));
      this.face(nn.reduce((r,v,k) => r+v*u[k],0)*dir > 0 ? q : q.reverse(), color);
    }
  }
  // Smooth turned post. profile: [height, radius, colour] from the ground up.
  post(x, y, z, sides, profile) {
    let prev;
    for (const [h, r, color] of profile) {
      const o = this.pos.length / 3, n = r ? sides : 1;
      for (let i = 0; i < n; i++) {
        const t = i*2*Math.PI/sides, c = Math.cos(t), s = Math.sin(t);
        this.pos.push(x + r*c, y + h, z + r*s); this.norm.push(...(r ? [c,0,s] : [0,1,0])); this.col.push(...color);
      }
      if (prev !== undefined) for (let i = 0; i < sides; i++) {
        const j = (i+1) % sides;
        if (r) this.idx.push(prev+i, o+i, o+j, prev+i, o+j, prev+j); else this.idx.push(prev+i, o, prev+j);
      }
      prev = o;
    }
  }
}

// Insert (or replace) a kit in one primitive. `at` keeps later ranges that own
// the tail of the buffers, and `fill` supplies texel coordinates that are plain.
export function graft(prim, matrix, kit, key, { at, fill = {} } = {}) {
  const extras = { ...prim.getExtras() }, old = extras.forecourt;
  const pos = prim.getAttribute('POSITION'), step = pos.getNormalized() ? 1/32767 : 1;
  const semantics = prim.listSemantics(), index = prim.getIndices();
  let arrays = Object.fromEntries(semantics.map(s => [s, Array.from(prim.getAttribute(s).getArray())])), idx = Array.from(index.getArray());
  if (old) {
    for (const s of semantics) arrays[s].splice(old.v * prim.getAttribute(s).getElementSize(), old.nv * prim.getAttribute(s).getElementSize());
    idx.splice(old.i, old.ni); idx = idx.map(k => k >= old.v + old.nv ? k - old.nv : k);
  }
  const v = at?.vertices ?? arrays.POSITION.length / 3, i = at?.indices ?? idx.length, nv = kit.pos.length / 3, ni = kit.idx.length;
  const add = Object.fromEntries(semantics.map(s => [s, []])), wide = pos.getArray() instanceof Int16Array ? [-32767, 32767] : [0, 65535];
  for (let k = 0; k < nv; k++) {
    for (let a = 0; a < 3; a++) {
      const raw = Math.round((kit.pos[3*k+a] - matrix[12+a]) / matrix[5*a] / step);
      assert.ok(raw >= wide[0] && raw <= wide[1], 'outside the coordinate grid');
      add.POSITION.push(raw); add.NORMAL.push(Math.round(127 * kit.norm[3*k+a]));
    }
    add.COLOR_0.push(...kit.col.slice(3*k, 3*k+3)); if (prim.getAttribute('COLOR_0').getElementSize() === 4) add.COLOR_0.push(255);
    for (const s of semantics) if (fill[s]) add[s].push(...fill[s]);
  }
  const put = (list, n, more) => list.slice(0, n).concat(more, list.slice(n));
  for (const s of semantics) {
    const acc = prim.getAttribute(s), n = acc.getElementSize();
    assert.equal(add[s].length, nv * n, s); acc.setArray(acc.getArray().constructor.from(put(arrays[s], v * n, add[s])));
  }
  idx = put(idx.map(k => k >= v ? k + nv : k), i, kit.idx.map(k => k + v));
  assert.ok(prim.getAttribute('POSITION').getCount() < 65536);
  index.setArray(Uint16Array.from(idx));
  prim.setExtras({ ...extras, forecourt: { key, v, nv, i, ni } });
  return { nv, ni };
}
