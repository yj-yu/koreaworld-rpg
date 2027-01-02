// The stands of the sights: a board with its name, stamp posts, a rail of hanbok, archery boards. One mesh for all of them: colours at
// the vertices, the lettering in one small picture whose last field is white. It is rebuilt only when a stand comes near or goes. Sizes are estimates of common park furniture. Signs stay Korean.
const { sin, cos, PI } = Math, WOOD = 0x6b4a2f, DARK = 0x3a2a1e, PALE = 0xe9e0cc, RED = 0xb23327, STONE = 0x9a968c;
const NEAR = 170, CELL = [256, 128], COLS = 4;

// Same local axes as the mesh. Keep the corners as well as the bounds so a
// diagonal rack blocks its rail, not the empty corners of its bounding box.
export function standFootprint(s, x, z, w, d, top) {
  const a = sin(s.yaw), b = cos(s.yaw), pts = [];
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const [i, j] of [[-1,-1], [1,-1], [1,1], [-1,1]]) {
    const u = x + i * w / 2, v = z + j * d / 2;
    const X = s.x + u * b + v * a, Z = s.z - u * a + v * b;
    pts.push(X, Z);
    x0 = Math.min(x0, X); x1 = Math.max(x1, X);
    z0 = Math.min(z0, Z); z1 = Math.max(z1, Z);
  }
  return { x0, x1, z0, z1, pts, top: s.y + top };
}

export function createProps(THREE, scene, floor = () => NaN, collider = () => null) {
  const all = new Set(); const redone = new Map(); let body = null, tex = null;
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82 }), PLAIN = [1 - .5 / COLS, 0], c = new THREE.Color();
  // One registration for the whole visible batch. Keep a small set per
  // stand for its own placement check and the last reach to a stamp.
  let walls = [];
  let owner = null, visible = [];
  function attach(next) {
    if (owner === next) return;
    if (walls.length) {
      owner?.removeExtra?.(walls);
      next?.addExtra?.(walls);
    }
    owner = next;
  }
  function support(B, x, z, w, d, top) {
    const wall = standFootprint(B.stand, x, z, w, d, top);
    B.stand.solids.add(wall);
  }
  function refresh() {
    // Keep identity stable for placement checks. Changing a visitor's
    // tower does not require another canvas or vertex buffer.
    attach(null);
    walls = visible.flatMap(s => [...s.solids]);
    attach(collider());
  }
  // Describe just the main bearing surfaces, never lettering, pads or paint.
  function solidBox(B, x, y, z, w, h, d, hex, top = 1, tilt = 0) {
    box(B, x, y, z, w, h, d, hex, top, tilt);
    const lean = h * sin(tilt);
    support(B, x, z - lean / 2, w, d + Math.abs(lean), y + h * cos(tilt));
  }
  // box in the stand's own metres: x right, y up, z towards the reader. top: the width of the upper edge as a share of the lower
  function box(B, x, y, z, w, h, d, hex, top = 1, tilt = 0) {
    c.setHex(hex, THREE.SRGBColorSpace); const X = w / 2, Z = d / 2, v = [[-X, 0, -Z], [X, 0, -Z], [X, 0, Z], [-X, 0, Z], [-X * top, h, -Z * top], [X * top, h, -Z * top], [X * top, h, Z * top], [-X * top, h, Z * top]].map(p => { const s = sin(tilt), k = cos(tilt); return [p[0] + x, p[1] * k + y, p[2] + z - p[1] * s]; });
    for (const f of [[0, 3, 2, 1], [4, 5, 6, 7], [3, 2, 6, 7], [1, 0, 4, 5], [2, 1, 5, 6], [0, 3, 7, 4]]) quad(B, f.map(i => v[i]), [x, y + h / 2, z - h / 2 * sin(tilt)]);
  }
  function quad(B, q, core) {
    const [a, b, d, e] = q, ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = e[0] - a[0], vy = e[1] - a[1], vz = e[2] - a[2]; let n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; const l = Math.hypot(...n) || 1; n = n.map(v => v / l);
    if (n[0] * (a[0] + d[0] - 2 * core[0]) + n[1] * (a[1] + d[1] - 2 * core[1]) + n[2] * (a[2] + d[2] - 2 * core[2]) < 0) return quad(B, [e, d, b, a], core);          // always outwards
    for (const p of [a, b, d, a, d, e]) { B.p.push(...B.at(p)); B.n.push(...B.turn(n)); B.c.push(c.r, c.g, c.b); B.uv.push(...PLAIN); }
  }
  function disc(B, x, y, z, r, hex, tilt = 0, n = 28, flat = false) {
    c.setHex(hex, THREE.SRGBColorSpace); const at = a => flat ? [x + r * sin(a), y, z + r * cos(a)] : [x + r * sin(a), y + r * cos(a) * cos(tilt), z - r * cos(a) * sin(tilt)], nn = flat ? [0, 1, 0] : [0, sin(tilt), cos(tilt)];
    for (let i = 0; i < n; i++) for (const p of [[x, y, z], at((flat ? i : i + 1) / n * 2 * PI), at((flat ? i + 1 : i) / n * 2 * PI)]) { B.p.push(...B.at(p)); B.n.push(...B.turn(nn)); B.c.push(c.r, c.g, c.b); B.uv.push(...PLAIN); }
  }
  // an egg with smooth sides: rx, ry, rz half sizes
  function ball(B, x, y, z, rx, ry, rz, hex, n = 10, m = 6) {
    c.setHex(hex, THREE.SRGBColorSpace); const at = (i, j) => { const a = i / n * 2 * PI, b = j / m * PI; return [sin(b) * sin(a), cos(b), sin(b) * cos(a)]; }, put = q => { const l = Math.hypot(q[0] / rx, q[1] / ry, q[2] / rz) || 1; B.p.push(...B.at([x + q[0] * rx, y + q[1] * ry, z + q[2] * rz])); B.n.push(...B.turn([q[0] / rx / l, q[1] / ry / l, q[2] / rz / l])); B.c.push(c.r, c.g, c.b); B.uv.push(...PLAIN); };
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { const a = at(i, j), b = at(i, j + 1), d = at(i + 1, j + 1), e = at(i + 1, j); if (j < m - 1) for (const q of [a, b, d]) put(q); if (j) for (const q of [a, d, e]) put(q); }
  }
  const KINDS = {
    // the golden pig on its stone, its nose towards +z, and a low board beside it. Shape and size are estimates
    pig(B) {
      support(B, 0, 0, .74, 1.02, .36);
      support(B, 0, -.06, .42, .66, .86);
      support(B, 0, .25, .30, .32, .89);
      const G = 0xb98a2c, H = 0xd2a64c; box(B, 0, 0, 0, .74, .30, 1.02, STONE, .94); box(B, 0, .30, 0, .62, .06, .90, 0xb4b0a6); ball(B, 0, .66, -.06, .21, .20, .33, G, 12, 8); ball(B, 0, .74, .25, .15, .15, .16, G); ball(B, 0, .70, .39, .068, .062, .06, H, 8, 5);
      for (const k of [-1, 1]) { box(B, k * .022, .69, .447, .016, .022, .008, 0x5a3c10); ball(B, k * .075, .79, .368, .014, .016, .012, 0x2a1c0a, 6, 4); ball(B, k * .10, .885, .22, .05, .062, .02, H, 7, 4); for (const z of [-.24, .13]) ball(B, k * .112, .49, z, .072, .145, .078, G, 8, 6); } ball(B, 0, .74, -.385, .022, .045, .03, H, 6, 4);
      box(B, .74, 0, -.62, .07, .95, .07, DARK); solidBox(B, .74, .72, -.58, .62, .34, .04, WOOD); return [[.74, .89, -.558, .58, .29]];
    },
    // stone towers of those who came before, round a flat rock. seed keeps them where they are
    cairns(B, o) {
      support(B, 0, 0, .6, .52, .09);
      const rn = i => { const v = sin(i * 91.7 + 3.1) * 43758.5; return v - Math.floor(v); }; ball(B, 0, -.05, 0, .30, .14, .26, STONE, 12, 6);
      for (let i = 0; i < 9; i++) {
        const a = .7 + i / 9 * 4.9 + rn(i) * .3, r = .75 + rn(i + 20) * .9, x = sin(a + PI) * r, z = cos(a + PI) * r - .25, n = 3 + Math.floor(rn(i + 40) * 4);
        const radius = .11 + rn(i + 60) * .07;
        let y = o.dy?.(x, z) || 0, w = radius;
        for (let k = 0; k < n; k++) { const h = w * (.34 + rn(i * 9 + k) * .14); ball(B, x + (rn(i * 7 + k) - .5) * .03, y + h * .9, z + (rn(i * 5 + k) - .5) * .03, w, h, w * .86, [0x8f8a80, 0xa39d91, 0x7f7b74][(i + k) % 3], 9, 5); y += h * 1.8; w *= .80; }
        support(B, x, z, 2 * radius, 1.72 * radius, y);
      }
      return [];
    },
    // a board on two posts
    board(B) { box(B, -.62, 0, 0, .09, 1.95, .09, DARK); box(B, .62, 0, 0, .09, 1.95, .09, DARK); box(B, 0, .98, .02, 1.32, .72, .05, WOOD); solidBox(B, 0, 1.93, 0, 1.62, .07, .34, DARK, .8); return [[0, 1.34, .052, 1.24, .62]]; },
    // where to stand for the picture: a low board, and a round mark on the ground
    photo(B, o) { const [mx, my, mz] = o.mark; box(B, 0, 0, 0, .09, 1.15, .09, DARK); solidBox(B, 0, 1.0, .03, .74, .42, .05, 0x23465f); disc(B, mx, my + .02, mz, .42, 0xf2efe6, 0, 32, true); disc(B, mx, my + .026, mz, .34, 0x23465f, 0, 32, true); for (const k of [-1, 1]) box(B, mx + k * .11, my + .03, mz, .1, .006, .27, 0xf2efe6); return [[0, 1.21, .06, .7, .35]]; },
    // a stamp post: stone foot, wooden desk with the pad and the stamp on its string
    stamp(B) { box(B, 0, 0, 0, .5, .12, .4, STONE); box(B, 0, .12, 0, .26, .78, .22, WOOD, .92); solidBox(B, 0, .9, .02, .56, .05, .44, DARK); box(B, -.13, .95, .06, .2, .025, .16, 0x222222); box(B, -.13, .975, .06, .16, .006, .12, RED); box(B, .14, .95, .06, .08, .035, .08, RED); box(B, .14, .985, .06, .035, .09, .035, 0xc9a36a); box(B, -.25, .95, -.17, .05, .55, .05, DARK); box(B, .25, .95, -.17, .05, .55, .05, DARK); box(B, 0, 1.2, -.17, .62, .32, .035, PALE); solidBox(B, 0, 1.5, -.15, .78, .06, .3, DARK, .75); return [[0, 1.36, -.14, .56, .28]]; },
    // a rail with hanbok: short jackets above long skirts or trousers
    hanbok(B, o) {
      for (const k of [-1, 1]) { solidBox(B, k * 1.45, 0, 0, .07, 1.95, .07, DARK); box(B, k * 1.45, 0, 0, .09, .07, .62, DARK); } box(B, 0, 1.86, 0, 2.98, .05, .05, DARK);
      support(B, 0, 0, 2.98, .27, 1.91);
      o.sets.forEach((s, i) => { for (const m of [0, 1]) { const x = -1.2 + i * .69 + m * .34, a = parseInt((m ? s.m[0] : s.f[0]).slice(1), 16), b = parseInt((m ? s.m[2] : s.f[1]).slice(1), 16); if (m) box(B, x, .62, 0, .26, 1.13, .2, b, .72); else { box(B, x, .5, 0, .33, .95, .27, b, .42); } box(B, x, 1.42, .01, .27, .34, .17, a, .8); for (const k of [-1, 1]) box(B, x + k * .165, 1.36, 0, .07, .36, .12, a, .8); box(B, x + .02, 1.18, .1, .035, .34, .012, m ? 0xe9e0cc : 0xb23327); box(B, x, 1.76, 0, .02, .12, .02, 0x888888); } });
      box(B, 2.05, 0, .1, .07, 1.5, .07, DARK); solidBox(B, 2.05, 1.0, .13, 1.0, .56, .05, WOOD); return [[2.05, 1.28, .162, .94, .47]];
    },
    // the board of Korean archery: white, a black bar at the head, the red circle. It leans back 15 degrees
    target(B, o) { const t = .262, b = o.board, dep = v => -v * sin(t), up = v => v * cos(t); solidBox(B, 0, b.low, 0, b.w, b.h, .08, 0xf1eee4, 1, t); const at = (v, f = .055) => [up(v) + b.low, dep(v) + f];
      for (const k of [-1, 1]) box(B, k * .8, 0, -.35, .08, 2.2, .08, DARK, 1, .1); let [y, z] = at(b.h - .62, .06); box(B, 0, y, z, b.w * .8, .3, .012, 0x1b1b1b, 1, t); [y, z] = at((b.cy - b.low) / cos(t), .064); disc(B, 0, y, z, b.circle, RED, t); disc(B, 0, y + .001, z + .004, .18, 0x8d1f16, t); return []; },
    // the line one shoots from and a rack of bows
    line(B) { box(B, 0, .0, 0, 3.2, .035, .1, 0xf2efe6); solidBox(B, -2.1, 0, .2, .08, 1.15, .08, DARK); solidBox(B, -3.3, 0, .2, .08, 1.15, .08, DARK); solidBox(B, -2.7, 1.0, .2, 1.3, .06, .06, DARK); for (let i = 0; i < 4; i++) { const x = -3.1 + i * .27; box(B, x, .18, .28, .03, .55, .035, 0x7d5a2e, .8, .12); box(B, x, .72, .21, .03, .55, .035, 0x7d5a2e, .8, -.12); } return []; },
  };
  function sign(g, i, s) {
    const x = i % COLS * CELL[0], y = Math.floor(i / COLS) * CELL[1]; g.fillStyle = s.back || '#efe6d2'; g.fillRect(x, y, CELL[0], CELL[1]); g.strokeStyle = s.ink || '#4a3120'; g.lineWidth = 4; g.strokeRect(x + 7, y + 7, CELL[0] - 14, CELL[1] - 14);
    g.fillStyle = s.ink || '#4a3120'; g.textAlign = 'center'; g.textBaseline = 'middle'; const [a, b] = s.text; let px = 46; do g.font = `700 ${px}px "Noto Serif KR","Apple SD Gothic Neo","Malgun Gothic",serif`; while (g.measureText(a).width > CELL[0] - 34 && --px > 14); g.fillText(a, x + CELL[0] / 2, y + (b ? 50 : 66));
    if (b) { px = 24; do g.font = `600 ${px}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`; while (g.measureText(b).width > CELL[0] - 34 && --px > 10); g.fillText(b, x + CELL[0] / 2, y + 94); }
  }
  function build(list) {
    drop(); visible = list; if (!list.length) return; const o0 = list[0], B = { p: [], n: [], c: [], uv: [] }, cv = document.createElement('canvas'); cv.width = CELL[0] * COLS; const ROWS = Math.ceil((list.filter(s => s.text).length + 1) / COLS); PLAIN[1] = .5 / ROWS; cv.height = CELL[1] * ROWS; const g = cv.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, cv.width, cv.height); let k = 0;
    for (const s of list) {
      B.stand = s;
      for (const stone of s.stack || []) s.solids.add(stone);
      const a = sin(s.yaw), b = cos(s.yaw), at = p => [p[0] * b + p[2] * a + s.x - o0.x, p[1] + s.y - o0.y, -p[0] * a + p[2] * b + s.z - o0.z], turn = n => [n[0] * b + n[2] * a, n[1], -n[0] * a + n[2] * b]; B.at = at; B.turn = turn;
      for (const [x, y, z, w, h] of KINDS[s.kind](B, s)) { if (!s.text || k >= COLS * ROWS - 1) continue; sign(g, k, s); const u0 = k % COLS / COLS, v1 = 1 - Math.floor(k / COLS) / ROWS, u1 = u0 + 1 / COLS, v0 = v1 - 1 / ROWS; k++; const q = [[-1, -1, u0, v0], [1, -1, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]; for (const i of [0, 1, 2, 0, 2, 3]) { B.p.push(...at([x + q[i][0] * w / 2, y + q[i][1] * h / 2, z])); B.n.push(...turn([0, 0, 1])); B.uv.push(q[i][2], q[i][3]); B.c.push(1, 1, 1); } }
    }
    const e = new THREE.BufferGeometry(); for (const [key, v, n] of [['position', B.p, 3], ['normal', B.n, 3], ['color', B.c, 3], ['uv', B.uv, 2]]) e.setAttribute(key, new THREE.Float32BufferAttribute(v, n));
    tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; const first = !mat.map; mat.map = tex; if (first) mat.needsUpdate = true;
    body = new THREE.Mesh(e, mat); body.castShadow = body.receiveShadow = true; body.name = 'visit-stands'; body.position.set(o0.x, o0.y, o0.z); scene.add(body);
  }
  function drop() {
    attach(null);
    for (const s of visible) s.solids.clear();
    walls.length = visible.length = 0;
    if (body) { body.removeFromParent(); body.geometry.dispose(); }
    tex?.dispose();
    body = tex = null;
  }
  return {
    /** s: { id, kind, x, y, z, yaw, text: [name, line] } */
    add(s) { s.floor = floor(s.x, s.z); s.solids = new Set(); all.add(s); return s; },
    remove(s) { all.delete(s); },
    stack(s, stones) {
      const old = s.stack || [];
      s.stack = stones;
      if (!visible.includes(s)) return;
      for (const stone of old) s.solids.delete(stone);
      for (const stone of stones) s.solids.add(stone);
      refresh();
    },
    step(x, z) {
      const c = collider();
      let list = [...all].filter(s => Math.hypot(s.x - x, s.z - z) < NEAR * (s.on ? 1.15 : 1));
      for (const s of all) s.on = false;
      for (const s of list) s.on = true;
      // Tiles refine the ground or reveal a building. A single redo can
      // remove a whole archery range. Retire all of it on this same step.
      for (const s of list) {
        if (!s.redo || (redone.get(s.id) || 0) >= 12) continue;
        if (!(Math.abs(floor(s.x, s.z) - s.floor) > .12 || c?.hits?.(s, .12, undefined, s.solids))) continue;
        if (s.redo() === false) continue;
        redone.set(s.id, (redone.get(s.id) || 0) + 1);
        list = list.filter(p => all.has(p));
        break;
      }
      if (list.length !== visible.length || list.some((s, i) => s !== visible[i])) {
        build(list);
        refresh();
      } else attach(c);
    },
    get meshes() { return body ? [body] : []; },
    dispose() { drop(); all.clear(); redone.clear(); mat.dispose(); },
  };
}
