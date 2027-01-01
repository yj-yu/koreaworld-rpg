// Building shade by day without a shadow map, for phones and Low quality.
//
// Nothing of the scene is drawn again. The outlines and heights that the collision
// grid already holds are pulled out along the light, one quad per wall edge, into a
// flat map around the viewer. Each texel keeps the height below which the sun is
// hidden there: the roof height at the wall, less by the slope of the light with
// every metre. The highest one wins. Whatever stands lower than that is in shade,
// be it ground, a wall or a person, without another pass.
//
// Only box shaped buildings of the near tiles count. Landmarks, trees, bridges and
// everything that moves cast nothing here.

const SIZE = 1024, HALF = 440, FLOOR = 30, NONE = -200, LONGEST = 700, NUDGE = 1.3, STEP = 90;

// Wall edges: both ends and the roof height, five numbers each. Every outline runs the same way round, so that the
// graphics card can skip the walls facing the sun: their shade always lies under that of the walls behind.
export function edgesOf(list, quadsOf = b => [b]) {
  const out = [];
  let turn;
  for (const b of list) {
    // Balconies, canopies and railings have air below them.
    if (b.ledge || b.low != null || !b.pts || !(b.top > -1e4)) continue;
    const w = b.x1 - b.x0, d = b.z1 - b.z0;
    if (Math.max(w, d) < 5 || Math.min(w, d) < 2) continue;
    // A pitched roof hides the sun up to about the middle of its slope.
    const top = b.top - (b.ridge ? b.ridge[4] * .5 : 0);
    for (const { pts } of quadsOf(b)) for (let i = 0, n = pts.length; i < n; i += 2) {
      if (!i) { turn = 0; for (let k = 0; k < n; k += 2) turn += pts[k] * pts[(k + 3) % n] - pts[(k + 2) % n] * pts[k + 1]; }
      const j = (i + 2) % n, a = turn > 0 ? i : j, c = turn > 0 ? j : i;
      if (Math.hypot(pts[j] - pts[i], pts[j + 1] - pts[i + 1]) > .05) out.push(pts[a], pts[a + 1], pts[c], pts[c + 1], top);
    }
  }
  return out;
}

// The height map as numbers, for tests: how high the shade reaches at a place, or -Infinity.
export function shadeAt(edges, x, z, away, slope) {
  let best = -Infinity;
  for (let i = 0; i < edges.length; i += 5) {
    const ax = edges[i], az = edges[i + 1], ex = edges[i + 2] - ax, ez = edges[i + 3] - az, det = ex * away[1] - ez * away[0];
    if (Math.abs(det) < 1e-9) continue;
    const s = ((x - ax) * away[1] - (z - az) * away[0]) / det, t = (ex * (z - az) - ez * (x - ax)) / det;
    if (s >= 0 && s <= 1 && t >= 0) best = Math.max(best, edges[i + 4] - t * slope);
  }
  return best;
}

export function createBlockShade({ THREE, renderer }) {
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, format: THREE.RedFormat, depthBuffer: false });
  const uniforms = { uAt: { value: new THREE.Vector3() }, uAway: { value: new THREE.Vector3() } };
  const material = new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false, transparent: true, toneMapped: false, side: THREE.FrontSide,
    blending: THREE.CustomBlending, blendEquation: 104 /* MaxEquation */, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor,
    vertexShader: `uniform vec3 uAt, uAway; varying float vTop;
void main() {
  // Position holds x, z and roof height. The corner number tells the end of the edge (bit 0) and of the shade (bit 1).
  float far = float((gl_VertexID >> 1) & 1), top = position.z - uAt.y, run = clamp((top + ${FLOOR}.) / uAway.z, 0., ${LONGEST}.) * far;
  vec2 p = position.xy + modelMatrix[3].xz + uAway.xy * run - uAt.xz;
  vTop = top - run * uAway.z;
  gl_Position = vec4(p.x / ${HALF}., -p.y / ${HALF}., 0., 1.);
}`,
    fragmentShader: 'varying float vTop; void main() { gl_FragColor = vec4(vTop, 0., 0., 1.); }',
  });
  const stage = new THREE.Scene(), camera = new THREE.OrthographicCamera(), tiles = new Map(), low = new THREE.Color(0), clear = new THREE.Color();

  function mesh(list, quadsOf) {
    const e = edgesOf(list, quadsOf), n = e.length / 5;
    if (!n) return null;
    // Kept near the corner of the tile, 32 bit numbers stay exact.
    const x0 = Math.round(e[0]), z0 = Math.round(e[1]), at = new Float32Array(n * 12), index = new Uint16Array(n * 6);
    for (let i = 0; i < n; i++) {
      for (let v = 0; v < 4; v++) {
        const o = i * 5 + (v & 1) * 2, k = i * 4 + v;
        at.set([e[o] - x0, e[o + 1] - z0, e[i * 5 + 4]], k * 3);
      }
      index.set([0, 1, 2, 2, 1, 3].map(v => v + i * 4), i * 6);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    const m = new THREE.Mesh(g, material);
    m.frustumCulled = false; m.position.set(x0, 0, z0); m.updateMatrixWorld();
    return m;
  }

  // A tile holds up to a thousand buildings. A few are worked out in each frame, about a millisecond, and drawn as one part.
  // Fast flight (globalThis.__koopRush) only lets go of tiles: a new tile is far behind before its houses are all in.
  function sync(collider) {
    for (const [key, t] of tiles) if (collider.byChunk.get(key) !== t.list || t.list.length !== t.size) { drop(key, t); return true; }
    if (globalThis.__koopRush) return false;
    for (const [key, list] of collider.byChunk) {
      let t = tiles.get(key);
      if (!t) tiles.set(key, t = { list, size: list.length, next: 0, parts: [] });
      if (t.next >= list.length) continue;
      const m = mesh(list.slice(t.next, t.next += STEP), collider.quads);
      if (m) { stage.add(m); t.parts.push(m); }
      return true;
    }
    return false;
  }
  function drop(key, t) { for (const m of t.parts) { stage.remove(m); m.geometry.dispose(); } tiles.delete(key); }

  const from = new THREE.Vector3();
  let cx = 1e9, cz = 1e9, cy = 0, stale = true, last = -1e9;
  return {
    target, tiles, half: HALF,
    get at() { return [cx, cy, cz]; },
    // How far the picture is read towards the sun, so that a sunlit wall does not catch the shade of its own roof.
    nudge: dir => { const h = Math.hypot(dir.x, dir.z) || 1; return [dir.x / h * NUDGE, dir.y / h * NUDGE, dir.z / h * NUDGE]; },
    update(x, y, z, dir, collider, now) {
      if (sync(collider)) stale = true;
      const moved = Math.hypot(x - cx, z - cz) > 60 || Math.abs(y - cy) > 25 || from.dot(dir) < .99995;
      if (!moved && !(stale && now - last > 1000)) return false;
      if (cx < 1e8 && now - last < 500) return false;
      cx = Math.round(x); cy = Math.round(y); cz = Math.round(z); stale = false; last = now; from.copy(dir);
      const h = Math.hypot(dir.x, dir.z) || 1;
      uniforms.uAt.value.set(cx, cy, cz); uniforms.uAway.value.set(-dir.x / h, -dir.z / h, Math.max(.03, dir.y / h));
      const before = renderer.getRenderTarget(), alpha = renderer.getClearAlpha(), auto = renderer.shadowMap.autoUpdate;
      renderer.getClearColor(clear);
      renderer.shadowMap.autoUpdate = false;
      low.setRGB(NONE, 0, 0);
      renderer.setRenderTarget(target); renderer.setClearColor(low, 1); renderer.clear();
      renderer.render(stage, camera);
      renderer.setRenderTarget(before); renderer.setClearColor(clear, alpha); renderer.shadowMap.autoUpdate = auto;
      return true;
    },
    // A few more buildings while a camera shot or a measurement waits for the scene (settle in src/lazy-entry.js).
    // True while some are left. At night, and with shadow maps, nothing is asked for.
    prepare(collider) { if (cx > 1e8 || !collider || !sync(collider)) return false; return stale = true; },
    rest() { if (cx < 1e8) { target.dispose(); for (const [k, t] of tiles) drop(k, t); cx = cz = 1e9; } },
  };
}
