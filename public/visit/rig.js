// One skinned mesh made of stiff parts, each bound to one bone: many people and moving things for a single draw call.
//   shapes() collects the parts (the guard of Gwanghwamun, guards.js, and the sights of the south and east, east/). puppet() makes the mesh
//   and writes the bones straight as matrices in the frame of the mesh: no scene graph and no allocation while it moves.
const { sin, cos, PI, min, max, round, floor } = Math;

/** All shapes, each bound to one bone. Coordinates are those of the bone; z ahead, x to the left of the figure */
export function shapes(THREE) {
  const P = [], NO = [], C = [], U = [], B = [], W = [], v = new THREE.Vector3(), n = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), col = new THREE.Color(), crossed = new THREE.Vector3(), a3 = new THREE.Vector3(), b3 = new THREE.Vector3();
  const vert = (p, q, c, u, b, w) => { P.push(p[0], p[1], p[2]); NO.push(q[0], q[1], q[2]); C.push(c.r, c.g, c.b); U.push(u[0], u[1]); B.push(b, 0, 0, 0); W.push(w); }, NONE = [-1, -1];
  const T = {
    THREE,
    /** how brightly the shapes added from here on shine by themselves at night (lanterns, lamps), 0 to 1 */
    lit: 0,
    get triangles() { return P.length / 9; },
    geo(b, geo, hex, x, y, z, { rx = 0, ry = 0, rz = 0, pic = null, wave = false } = {}) {
      const q = geo.index ? geo.toNonIndexed() : geo, p = q.attributes.position, m = q.attributes.normal, t = q.attributes.uv; col.setHex(hex); M.compose(n.set(x, y, z), Q.setFromEuler(E.set(rx, ry, rz, 'YXZ')), one);
      for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M); n.fromBufferAttribute(m, i).applyQuaternion(Q); vert(v.toArray(), n.toArray(), col, pic ? [pic[0] + (pic[2] - pic[0]) * t.getX(i), pic[1] + (pic[3] - pic[1]) * t.getY(i)] : NONE, b, wave ? t.getX(i) : -T.lit); }
      if (q !== geo) q.dispose(); geo.dispose(); return T;
    },
    box: (b, hex, x, y, z, w, h, d, o) => T.geo(b, new THREE.BoxGeometry(w, h, d), hex, x, y, z, o),
    /** triangles that exist already: positions and normals as [x, y, z, ...] in the frame of the bone, one linear [r, g, b] in 0 to 1 for each corner */
    raw(b, pos, nor, rgb) {
      const at = i => [pos[i], pos[i + 1], pos[i + 2]];
      for (let i = 0; i < pos.length; i += 9) {
        // both sides are drawn: the winding has to agree with the normal
        a3.set(...at(i)); b3.set(...at(i + 3)).sub(a3); crossed.set(...at(i + 6)).sub(a3); crossed.crossVectors(b3, crossed);
        for (const k of crossed.dot(n.set(nor[i], nor[i + 1], nor[i + 2])) < 0 ? [0, 6, 3] : [0, 3, 6]) vert(at(i + k), [nor[i + k], nor[i + k + 1], nor[i + k + 2]], col.setRGB(rgb[i + k], rgb[i + k + 1], rgb[i + k + 2]), NONE, b, -T.lit);
      }
      return T;
    },
    /** A smooth skin over rings: [x, y, z, half width, half depth, colour]; a ring without a colour takes that of the ring before. up: rings lie flat, else they stand across the line */
    skin(b, rings, sides, up = true, pic = null) {
      let hue = rings[0][5]; const last = rings.length - 1, down = !up && rings[last][1] < rings[0][1] ? -1 : 1, d = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), f = new THREE.Vector3();
      const pts = rings.map(([x, y, z, rx, rz = rx], i) => { const g = rings[max(0, i - 1)], h = rings[min(last, i + 1)]; d.set(h[0] - g[0], h[1] - g[1], h[2] - g[2]); if (up || !d.lengthSq()) d.set(0, 1, 0); Q.setFromUnitVectors(n.set(0, down, 0), d.normalize()); return Array.from({ length: sides }, (_, k) => { const t = k / sides * 2 * PI; return new THREE.Vector3(sin(t) * rx, 0, cos(t) * rz).applyQuaternion(Q).add(v.set(x, y, z)); }); });
      const at = (i, k) => pts[i][(k + sides) % sides], normal = (i, k) => { a.subVectors(at(min(last, i + 1), k), at(max(0, i - 1), k)); c.subVectors(at(i, k + 1), at(i, k - 1)); n.crossVectors(c, a); if (n.lengthSq() < 1e-12) n.set(0, i ? down : -down, 0); const o = rings[i]; if (n.dot(f.copy(at(i, k)).sub(v.set(o[0], o[1], o[2]))) < 0) n.negate(); return n.normalize().toArray(); };
      for (let i = 0; i < last; i++) { hue = rings[i + 1][5] ?? rings[i][5] ?? hue; col.setHex(hue); for (let k = 0; k < sides; k++) for (const tri of [[[i, k], [i, k + 1], [i + 1, k + 1]], [[i, k], [i + 1, k + 1], [i + 1, k]]]) {
        // both sides are drawn: the winding has to agree with the normal
        a.subVectors(at(...tri[1]), at(...tri[0])); c.subVectors(at(...tri[2]), at(...tri[0])); crossed.crossVectors(a, c); if (crossed.lengthSq() < 1e-14) continue; const m = tri.map(q => normal(...q)), flip = crossed.dot(n.set(m[0][0] + m[1][0] + m[2][0], m[0][1] + m[1][1] + m[2][1], m[0][2] + m[1][2] + m[2][2])) < 0;
        // Use the unwrapped corner index: the last sector ends at the right edge of the picture.
        for (const q of flip ? [0, 2, 1] : [0, 1, 2]) {
          const [row, side] = tri[q];
          const tex = pic ? [pic[0] + (pic[2] - pic[0]) * side / sides, pic[1] + (pic[3] - pic[1]) * row / last] : NONE;
          vert(at(row, side).toArray(), m[q], col, tex, b, -T.lit);
        }
      } }
      return T;
    },
    /** uv: false leaves the places on a picture out where there is none */
    finish(uv = true) {
      const g = new THREE.BufferGeometry(), F = (a, k) => new THREE.BufferAttribute(new Float32Array(a), k); g.setAttribute('position', F(P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(NO.map(a => round(a * 127))), 3, true)); g.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map(a => round(a * 65535))), 3, true)); if (uv) g.setAttribute('uv', F(U, 2));
      // One lone byte for each corner has no vertex format in WebGPU, and the whole picture went back to WebGL at the guards of Gwanghwamun.
      g.setAttribute('aWave', globalThis.__game?.renderer?.isWebGPURenderer ? F(W, 1) : new THREE.BufferAttribute(new Int8Array(W.map(a => round(a * 127))), 1, true));
      g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint16Array(B), 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(B.map((_, i) => i % 4 ? 0 : 255)), 4, true)); return g;
    },
  };
  return T;
}

/** Which rows of a bone texture have changed since the last upload. The first upload, and any with most rows changed, sends all of it */
function touched(tex) {
  const wide = tex.image.width, dirty = new Uint8Array(wide), ranges = Array.from({ length: wide }, (_, i) => ({ start: i * wide * 4, count: wide * 4 }));
  let sent = false, n = 0;
  tex.onUpdate = () => { sent = true; n = 0; dirty.fill(0); };
  return {
    touch(b, count = 1) { for (let r = floor(b * 4 / wide), last = floor((b + count) * 4 / wide - 1e-9); r <= last; r++) if (!dirty[r]) { dirty[r] = 1; n++; } },
    flush() {
      if (!n) return;
      const list = tex.updateRanges;
      list.length = 0;
      // WebGPU does not empty the list, it gets the whole texture
      if (sent && n < wide * .6 && !globalThis.__game?.renderer?.isWebGPURenderer) for (let r = 0; r < wide; r++) if (dirty[r]) { ranges[r].start = r * wide * 4; ranges[r].count = wide * 4; list.push(ranges[r]); }
      tex.needsUpdate = true;
    },
  };
}

/** z of the bone looks ahead. x, y, z: where the frame of the mesh stands. reach: metres round it that the parts stay in. night: { value } 0 to 1 */
/** partial: only the rows of the bone texture that touch() named are sent, nothing when there are none */
export function puppet(THREE, T, count, { name, x, y, z, reach = 60, map = null, night = { value: 0 }, roughness = .8, partial = false }) {
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness: 0, envMapIntensity: .6, map, side: THREE.DoubleSide });
  mat.onBeforeCompile = s => {
    s.uniforms.uNight = night;
    s.vertexShader = 'attribute float aWave;varying float vLit;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvLit=max(0.,-aWave);');
    s.fragmentShader = 'varying float vLit;uniform float uNight;\n' + s.fragmentShader
      .replace('#include <map_fragment>', map ? 'if(vMapUv.x>=-.5){vec4 tx=texture2D(map,vMapUv);diffuseColor*=tx;}' : '')
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*(vLit*uNight*1.6);' +
        // paper so thin that the day shines through: its place on the picture has y below -1.5
        (map ? 'if(vMapUv.y<-1.5)totalEmissiveRadiance+=diffuseColor.rgb*(.42-.36*uNight);' : ''));
  };
  mat.customProgramCacheKey = () => 'visit-puppet' + (map ? 1 : 0);
  // the matrices are written straight: one empty bone stands in for all
  const skel = new THREE.Skeleton(new Array(count).fill(new THREE.Object3D()), new Array(count).fill(new THREE.Matrix4()));
  skel.boneMatrices.fill(0); skel.computeBoneTexture(); skel.update = () => {};
  const bones = skel.boneMatrices, mesh = new THREE.SkinnedMesh(T.finish(!!map), mat);
  mesh.name = name; mesh.bindMode = 'detached'; mesh.bind(skel, new THREE.Matrix4()); mesh.raycast = () => {};
  mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 2, 0), reach); mesh.geometry.boundingSphere = mesh.boundingSphere.clone();
  mesh.castShadow = mesh.receiveShadow = true; mesh.position.set(x, y, z);
  const M = new THREE.Matrix4(), root = new THREE.Matrix4(), up = new THREE.Matrix4(), m = M.elements;
  // turned about z, then x, then y, written straight into the matrix: this runs for every part in every frame
  const compose = (px, py, pz, yaw, rx, rz, s) => {
    const a = cos(rx), b = sin(rx), c = cos(yaw), d = sin(yaw), e = cos(rz), f = sin(rz);
    m[0] = (c * e + d * f * b) * s; m[1] = a * f * s; m[2] = (c * f * b - d * e) * s;
    m[4] = (d * e * b - c * f) * s; m[5] = a * e * s; m[6] = (d * f + c * e * b) * s;
    m[8] = a * d * s; m[9] = -b * s; m[10] = a * c * s;
    m[12] = px; m[13] = py; m[14] = pz;
    return M;
  };
  const rows = touched(skel.boneTexture);
  return {
    mesh, mat,
    /** a part by itself */
    put(b, px, py, pz, yaw = 0, rx = 0, rz = 0, s = 1) { compose(px, py, pz, yaw, rx, rz, s).toArray(bones, b * 16); },
    /** the body that the limbs written next hang on */
    body(b, px, py, pz, yaw = 0, rx = 0, rz = 0, s = 1) { compose(px, py, pz, yaw, rx, rz, s); root.copy(M).toArray(bones, b * 16); },
    limb(b, px, py, pz, rx = 0, rz = 0, yaw = 0) { compose(px, py, pz, yaw, rx, rz, 1).premultiply(root).toArray(bones, b * 16); },
    /** a part that hangs on another part: elbow, knee, something held. The parent must have been written before */
    joint(b, parent, px, py, pz, rx = 0, rz = 0, yaw = 0, s = 1) {
      compose(px, py, pz, yaw, rx, rz, s);
      const o = b * 16, p = parent * 16;
      for (let c = 0; c < 16; c += 4) {
        const x = m[c], y = m[c + 1], z = m[c + 2], w = c === 12 ? 1 : 0;
        for (let r = 0; r < 3; r++) bones[o + c + r] = bones[p + r] * x + bones[p + 4 + r] * y + bones[p + 8 + r] * z + bones[p + 12 + r] * w;
        bones[o + c + 3] = w;
      }
    },
    /** where a point of part b is now, in the frame of the mesh */
    point: (b, px, py, pz, out) => out.set(px, py, pz).applyMatrix4(up.fromArray(bones, b * 16)),
    hide(b, n = 1) { bones.fill(0, b * 16, (b + n) * 16); },
    bones, touch: rows.touch, flush: partial ? rows.flush : () => { skel.boneTexture.needsUpdate = true; },
    free() { skel.dispose(); },
  };
}
