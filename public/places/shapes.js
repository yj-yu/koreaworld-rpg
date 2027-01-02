// Builds many simple parts into one mesh with baked vertex colours, so that a whole place costs one or two draws.
//   const S = shapes(THREE); S.box(...); S.tube(...); const mesh = S.mesh(material?)
//   S.unseen = (y, z, ny, nz) => true leaves a triangle out: undersides near the floor, backs against a wall. In the frame of the last at(),
//   y and z of the triangle's highest and farthest corner, its normal along y and z.
//   Colours are '#rrggbb' or [r, g, b] in sRGB. Metres, y up. at: a Matrix4 for everything added until the next at().
export function shapes(THREE) {
  const P = [], N = [], C = [], U = [], I = [], c = new THREE.Color(), v = new THREE.Vector3(), n = new THREE.Vector3(), M = new THREE.Matrix4(), NM = new THREE.Matrix3();
  const col = k => Array.isArray(k) ? c.setRGB(k[0], k[1], k[2], THREE.SRGBColorSpace) : c.set(k);
  const S = {
    unseen: null,
    at(m) { m ? M.copy(m) : M.identity(); NM.getNormalMatrix(M); return S; },
    move(x, y, z, yaw = 0) { M.makeRotationY(yaw).setPosition(x, y, z); NM.getNormalMatrix(M); return S; },
    /** any geometry of THREE. m: Matrix4 of its own, uv: [u0, v0, u1, v1] cell of a picture (default: one white texel at 0,0) */
    geo(g, color, m, uv) {
      const p = g.attributes.position, q = g.attributes.normal, w = g.attributes.uv, k = col(color).clone(), m2 = m && new THREE.Matrix3().getNormalMatrix(m), E = g.index ? g.index.count : p.count, at = i => g.index ? g.index.getX(i) : i, t = S.unseen && [], put = new Int32Array(p.count).fill(-1);
      if (t) for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); if (m) { v.applyMatrix4(m); n.applyMatrix3(m2).normalize(); } t.push(v.y, v.z, n.y, n.z); }
      const add = i => {
        v.fromBufferAttribute(p, i); n.fromBufferAttribute(q, i); if (m) { v.applyMatrix4(m); n.applyMatrix3(m2); }
        v.applyMatrix4(M); n.applyMatrix3(NM).normalize(); put[i] = P.length / 3; P.push(v.x, v.y, v.z); N.push(n.x, n.y, n.z); C.push(k.r, k.g, k.b);
        if (uv && w) U.push(uv[0] + w.getX(i) * (uv[2] - uv[0]), uv[1] + w.getY(i) * (uv[3] - uv[1])); else U.push(0, 0);
      };
      if (!t) for (let i = 0; i < p.count; i++) add(i); // whole parts keep their order: some places move them by vertex number
      for (let i = 0; i < E; i += 3) {
        const j = at(i), k = at(i + 1), l = at(i + 2);
        if (t && S.unseen(Math.max(t[j * 4], t[k * 4], t[l * 4]), Math.max(t[j * 4 + 1], t[k * 4 + 1], t[l * 4 + 1]), Math.max(t[j * 4 + 2], t[k * 4 + 2], t[l * 4 + 2]), Math.max(t[j * 4 + 3], t[k * 4 + 3], t[l * 4 + 3]))) continue;
        for (const e of [j, k, l]) { if (put[e] < 0) add(e); I.push(put[e]); } // corners of triangles left out take no memory
      }
      return S;
    },
    /** box from its foot: centre x, z, lowest y, size w (x), h (y), d (z) */
    box(x, y, z, w, h, d, color, yaw = 0) { const g = new THREE.BoxGeometry(w, h, d); S.geo(g, color, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y + h / 2, z)); g.dispose(); return S; },
    /** upright round thing: radius below and above */
    tube(x, y, z, r0, r1, h, color, seg = 12) { const g = new THREE.CylinderGeometry(r1, r0, h, seg); S.geo(g, color, new THREE.Matrix4().makeTranslation(x, y + h / 2, z)); g.dispose(); return S; },
    /** round bar between two points */
    bar(a, b, r, color, seg = 6) { const A = new THREE.Vector3(...a), d = new THREE.Vector3(...b).sub(A), L = d.length(), g = new THREE.CylinderGeometry(r, r, L, seg, 1); S.geo(g, color, new THREE.Matrix4().compose(A.addScaledVector(d, .5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1))); g.dispose(); return S; },
    ball(x, y, z, r, color, seg = 10, sy = 1) { const g = new THREE.SphereGeometry(r, seg, Math.max(4, seg >> 1)); S.geo(g, color, new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y, z)); g.dispose(); return S; },
    /** upright picture: middle of its lower edge at x, y, z, facing yaw, cell uv of the picture */
    face(x, y, z, w, h, yaw, uv, color = '#ffffff') { const g = new THREE.PlaneGeometry(w, h); S.geo(g, color, new THREE.Matrix4().makeRotationY(yaw).setPosition(x, y + h / 2, z), uv); g.dispose(); return S; },
    /** four corners, counter-clockwise as seen */
    quad(a, b, d, e, color, uv) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...d, ...e], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]); g.computeVertexNormals(); S.geo(g, color, null, uv); g.dispose(); return S; },
    get vertices() { return P.length / 3; },
    get triangles() { return I.length / 3; },
    geometry() {
      const g = new THREE.BufferGeometry(), big = P.length / 3 > 65535;
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2));
      g.setIndex(new THREE.BufferAttribute(big ? new Uint32Array(I) : new Uint16Array(I), 1)); g.computeBoundingSphere(); return g;
    },
    mesh(material, name = 'place') { const m = new THREE.Mesh(S.geometry(), material || new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 })); m.name = name; m.castShadow = m.receiveShadow = true; return m; },
  };
  return S;
}
/** For S.unseen: undersides lower than 1 m */
export const underside = (y, z, ny) => ny < -.99 && y < 1;
/** Picture sheet: draw(g, w, h) paints a canvas. The texel at u 0, v 0 (lower left) must stay white if parts without a cell share the sheet: it is painted white here */
export function sheet(THREE, w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); if (g) { draw(g, w, h); g.fillStyle = '#fff'; g.fillRect(0, h - 6, 6, 6); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
