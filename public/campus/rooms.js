// Public lobbies of the KAIST campus: open doorways, furniture and floors to walk on.
//
// The bare shell of each lobby is part of the campus model, so from afar nothing is added. Within NEAR metres of a doorway the
// furniture is built from a list of boxes (public/campus/<room>.json, scripts/gen-kaist-rooms.mjs): one draw for what is solid
// and one for glass, doors and signs. Their light is baked into the colours, since the lamps inside do not follow the sun.
// It is freed again beyond FAR metres.
//
// Room frame: u to the side, d into the building, both from the middle of the doorway. z = -d.
const NEAR = 45, FAR = 70, BODY = .26, LINTEL = .3, EYE = 1.1;
const { min, max, abs, sin, cos, hypot, PI } = Math;
const clamp = (v, a, b) => max(a, min(b, v)), smooth = v => v * v * (3 - 2 * v);

export const frame = (r, x, z) => ({ u: x * r.dir[1] - z * r.dir[0], d: -(x * r.dir[0] + z * r.dir[1]) });
export const inPlan = (r, u, d, body = 0) => {
  if (d < 0 || d > r.bands.at(-1)[2] - body) return false;
  let from = 0;
  for (const [a, b, to] of r.bands) { // at a change in width both parts must leave room for the shoulders
    if (d + body < from) break;
    if (d - body <= to && (u < a + body || u > b - body)) return false;
    from = to;
  }
  return true;
};
const door = (r, u, body = 0) => r.doors.some(([x, w]) => abs(u - x) <= w / 2 - body) ||
  // Between two doors side by side there is only a thin post.
  r.doors.length > 1 && r.doors.some(([x, w], i) => { const n = r.doors[i + 1]; return n && n[0] - n[1] / 2 - x - w / 2 < .1 && u >= x && u <= n[0]; });
const blocked = (r, u, d, body) => r.blocks.some(([a, b, c, e]) => u > a - body && u < b + body && d > c - body && d < e + body);

// May a walker stand here? null: not a matter of this room.
export function stand(r, u, d) {
  if (d <= 0) return -d <= r.reach && door(r, u, BODY) ? true : null;
  if (d < BODY + .05) return door(r, u, BODY);
  if (!inPlan(r, u, d)) return null;
  return inPlan(r, u, d, BODY) && !blocked(r, u, d, BODY);
}

// One step from a to b. Returns where it ends, or null when the walker is outside.
export function step(r, a, b) {
  const from = stand(r, a.u, a.d), to = stand(r, b.u, b.d);
  const within = from !== null && (a.d > 0 || -a.d <= r.reach);
  if (!within) { // from outside only through a doorway
    if (to === null || b.d > .6) return null;
    return to ? b : null;
  }
  if (to) return b;
  if (to === null && b.d <= 0 && -b.d > r.reach) return null; // out into the open
  for (const c of [{ u: a.u, d: b.d }, { u: b.u, d: a.d }]) if (stand(r, c.u, c.d)) return c;
  return from ? a : { u: clamp(a.u, r.bands[0][0] + BODY + .1, r.bands[0][1] - BODY - .1), d: a.d };
}

const linear = c => (c /= 255) < .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4;
const rgb = h => [h >> 16 & 255, h >> 8 & 255, h & 255].map(linear);
const FACES = [[0, 1, 0, 1], [0, -1, 0, .5], [1, 0, 0, .74], [-1, 0, 0, .74], [0, 0, 1, .84], [0, 0, -1, .66]];
// Corners of each face, counter-clockwise from outside.
const CORNERS = [[[-1, 1, 1], [1, 1, 1], [1, 1, -1], [-1, 1, -1]], [[-1, -1, -1], [1, -1, -1], [1, -1, 1], [-1, -1, 1]], [[1, -1, 1], [1, -1, -1], [1, 1, -1], [1, 1, 1]],
  [[-1, -1, -1], [-1, -1, 1], [-1, 1, 1], [-1, 1, -1]], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]];

// How dark it is on the floor: beside walls and under furniture.
function contact(r, u, d) {
  let c = 1;
  for (const [a, b, e, f] of r.blocks) c = min(c, hypot(max(a - u, 0, u - b), max(e - d, 0, d - f)) / .62);
  let from = 0;
  for (const [a, b, to] of r.bands) { if (d >= from && d <= to) c = min(c, (u - a) / .62, (b - u) / .62); from = to; }
  c = min(c, (from - d) / .62);
  return .7 + .3 * smooth(clamp(c, 0, 1));
}

export function solids(r, data) {
  const pos = [], col = [], idx = [], tint = data.colors.map(rgb), B = data.boxes;
  const quad = (pts, colors) => { const i = pos.length / 3; for (const p of pts) pos.push(...p); for (const c of colors) col.push(...c); idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  for (let k = 0, n = 0; k < B.length; k += 9, n++) {
    let [x, y, d, w, h, t] = B.slice(k, k + 6).map(v => v / 1000);
    // A wall over the door would share its plane with the glass front of the building.
    if (w > 1 && h > 1 && d - t / 2 < .06) d = .06 + t / 2;
    const c = tint[B[k + 6]], a = B[k + 7] / 1000, roll = B[k + 8] / 1000;
    if (n < data.shell && y < 0) { // the floor, in tiles fine enough for its shading
      const size = w * t > 300 ? 1.1 : .55, U = Math.ceil(w / size), D = Math.ceil(t / size);
      for (let i = 0; i < U; i++) for (let j = 0; j < D; j++) {
        const at = [[i, j + 1], [i + 1, j + 1], [i + 1, j], [i, j]].map(([p, q]) => [x - w / 2 + w * p / U, d + t / 2 - t * q / D]);
        quad(at.map(([u, e]) => [u, 0, -e]), at.map(([u, e]) => { const s = contact(r, u, e); return c.map(v => v * s); }));
      }
      continue;
    }
    const C = cos(a), S = sin(a), cr = cos(roll), sr = sin(roll);
    FACES.forEach(([nx, ny, nz, own], f) => {
      if (ny < 0 && y - h / 2 < .05) return; // stands on the floor
      if (min(nx ? h : w, nz ? h : t) < .021) return; // the edge of a sheet or a line, too thin to see
      const p = CORNERS[f].map(([i, j, l]) => { const X = i * w / 2, Y = j * h / 2, Z = l * t / 2, lx = cr * X - sr * Y; return [x + C * lx + S * Z, y + sr * X + cr * Y, -d - S * lx + C * Z]; });
      // Light from the ceiling: less of it low down.
      quad(p, p.map(q => c.map(v => v * own * (n < data.shell && y > 1 && ny < 0 ? 1.8 : .8 + .2 * clamp(q[1] / 1.4, 0, 1)))));
    });
  }
  return { pos, col, idx };
}

// Glass, signs and door leaves. Plain colours read the white spot of the sheet.
export function clears(r, data) {
  const pos = [], uv = [], col = [], idx = [], leaves = [], white = data.white.map(v => v / 65535);
  const quad = (p, c, t) => { const i = pos.length / 3; for (const q of p) pos.push(...q); for (let k = 0; k < 4; k++) { col.push(...c); uv.push(...(t ? t[k] : white)); } idx.push(i, i + 1, i + 2, i, i + 2, i + 3); };
  const pane = (x, y, d, w, h, a, c, t) => quad([[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + cos(a) * i * w / 2, y + j * h / 2, -d - sin(a) * i * w / 2]), c, t);
  for (let k = 0; k < data.panes.length; k += 6) pane(...data.panes.slice(k, k + 6).map(v => v / 1000), [.19, .27, .28, .3]);
  for (let k = 0; k < data.prints.length; k += 10) {
    const [u0, v0, u1, v1] = data.prints.slice(k + 6, k + 10).map(v => v / 65535);
    pane(...data.prints.slice(k, k + 6).map(v => v / 1000), [.92, .92, .92, 1], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]);
  }
  for (const [x, w] of r.doors) for (const s of [-1, 1]) {
    const start = pos.length / 3, W = w / 2 - .012, H = r.high - .02, metal = [.47, .5, .48, 1];
    const bar = (a, b, y0, y1, z = 0, c = metal) => { for (const o of [-.022, .022]) quad([[a, y0, z + o], [b, y0, z + o], [b, y1, z + o], [a, y1, z + o]], c); };
    quad([[.04, .1, 0], [W - .04, .1, 0], [W - .04, H - .06, 0], [.04, H - .06, 0]], [.19, .27, .28, .3]);
    bar(0, .045, .012, H); bar(W - .045, W, .012, H); bar(0, W, H - .07, H); bar(0, W, .012, .11);
    bar(W - .13, W - .105, .88, 1.19, .06, [.6, .64, .62, 1]); bar(W - .13, W - .105, .88, 1.19, -.06, [.6, .64, .62, 1]);
    leaves.push({ start, end: pos.length / 3, hinge: x + s * w / 2, side: s, rest: pos.slice(start * 3) });
  }
  return { pos, uv, col, idx, leaves };
}

function swing(leaves, array, angle) {
  const c = cos(angle), s = sin(angle);
  for (const { start, hinge, side, rest } of leaves) for (let i = 0; i < rest.length; i += 3) {
    const u = rest[i], z = rest[i + 2];
    array[start * 3 + i] = hinge - side * (u * c + z * s); array[start * 3 + i + 1] = rest[i + 1]; array[start * 3 + i + 2] = z * c - u * s;
  }
}

const picture = f => fetch(new URL('campus/' + f, document.baseURI)).then(q => { if (!q.ok) throw new Error(f); return q.blob(); }).then(b => createImageBitmap(b, { premultiplyAlpha: 'none' }));

export async function openLobbies(THREE, shell, { load = f => fetch(new URL('campus/' + f, document.baseURI)).then(q => { if (!q.ok) throw new Error(f); return q.json(); }), game = globalThis.__game } = {}) {
  const rooms = await load('rooms.json'), root = new THREE.Group(), here = new THREE.Vector3();
  root.name = 'campus-lobbies';
  // The mesh of the buildings is handed from the loaded file to the landmark. The rooms go where it goes.
  const follow = () => {
    let top = shell; while (top?.parent) top = top.parent;
    if (!top?.isScene) return false; // still being built
    if (root.parent !== shell.parent) shell.parent.add(root);
    return true;
  };
  for (const r of rooms) {
    const g = r.group = new THREE.Group(); g.name = 'lobby-' + r.id; g.position.set(...r.at); g.rotation.y = Math.atan2(...r.dir);
    root.add(g); r.angle = 0; r.reachAll = hypot(r.bands.at(-1)[2], ...r.bands.map(b => max(-b[0], b[1])).sort((a, b) => b - a).slice(0, 1)) + max(r.ramp, r.reach) + 3;
  }
  const origin = () => root.getWorldPosition(here);
  let dead = false, last = null;

  async function furnish(r) {
    r.state = 'loading';
    try {
      const data = await load(r.id + '.json');
      if (dead || r.state !== 'loading') return;
      const mesh = (g, m, name) => { const o = new THREE.Mesh(g, m); o.name = name; o.castShadow = o.receiveShadow = false; r.group.add(o); return o; };
      const s = solids(r, data), a = new THREE.BufferGeometry();
      a.setAttribute('position', new THREE.Float32BufferAttribute(s.pos, 3)); a.setAttribute('color', new THREE.Float32BufferAttribute(s.col, 3)); a.setIndex(s.idx); a.computeBoundingSphere();
      const plain = new THREE.MeshBasicMaterial({ vertexColors: true });
      // Seen from daylight a lobby is dim. The change follows the eye through the door.
      mesh(a, plain, 'lobby-solid').onBeforeRender = (_, __, camera) => {
        const o = origin(), e = camera.matrixWorld.elements, { d } = frame(r, e[12] - o.x - r.at[0], e[14] - o.z - r.at[2]);
        plain.color.setScalar(.6 + .4 * smooth(clamp((d + 2) / 3.5, 0, 1)));
      };
      const map = new THREE.Texture(await picture(r.id + '.webp'));
      map.needsUpdate = true; map.colorSpace = THREE.SRGBColorSpace; map.flipY = false; map.anisotropy = 4;
      if (dead || r.state !== 'loading') return map.dispose();
      const c = clears(r, data), b = new THREE.BufferGeometry();
      b.setAttribute('position', new THREE.Float32BufferAttribute(c.pos, 3)); b.setAttribute('uv', new THREE.Float32BufferAttribute(c.uv, 2)); b.setAttribute('color', new THREE.Float32BufferAttribute(c.col, 4)); b.setIndex(c.idx);
      r.leaves = c.leaves; r.clear = b; swing(r.leaves, b.attributes.position.array, r.angle); b.computeBoundingSphere(); b.boundingSphere.radius += 1;
      mesh(b, new THREE.MeshBasicMaterial({ map, vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide }), 'lobby-clear');
      r.state = 'ready';
    } catch (e) {
      if (dead) return; // the campus was evicted while its room was loading
      console.warn('campus lobby', r.id, e);
      clear(r);
      r.again = performance.now() + 5000;
    }
  }
  function clear(r) {
    for (const o of [...r.group.children]) { o.removeFromParent(); o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
    r.state = r.leaves = r.clear = null;
  }
  // The eye decides what is furnished: a walker, a driver or a camera flying past.
  function look() {
    const eye = (game ||= globalThis.__game)?.camera?.position; if (!eye || !follow()) return;
    if (game.streamer?.collider && game.streamer.collider.lobbies !== lobbies) game.streamer.collider.lobbies = lobbies;
    const o = origin();
    for (const r of rooms) {
      const far = hypot(eye.x - o.x - r.at[0], (eye.y - o.y - r.at[1]) * 1.5, eye.z - o.z - r.at[2]);
      if (!r.state && far < NEAR && !(performance.now() < r.again)) furnish(r);
      else if (r.state && far > FAR) clear(r);
    }
  }

  const lobbies = {
    rooms,
    // Called for every step on foot. Returns the height of the floor, or null outside.
    walk(P, oldX, oldZ, dt, st, heightAt, toast) {
      const o = origin();
      let floor = null, now = null;
      st.hallEye = false;
      for (const r of rooms) {
        const x = P.x - o.x - r.at[0], z = P.z - o.z - r.at[2], y = o.y + r.at[1];
        if (abs(x) > r.reachAll || abs(z) > r.reachAll || abs(P.y - y) > 2.4) { r.angle && turn(r, 0, dt); continue; }
        const a = frame(r, oldX - o.x - r.at[0], oldZ - o.z - r.at[2]), b = frame(r, x, z), e = step(r, a, b), p = e || b;
        turn(r, abs(p.d) < 2.4 && r.doors.some(([x, w]) => abs(p.u - x) < w / 2 + .8) ? 1 : 0, dt);
        if (!e) {
          // The last steps in front of the threshold.
          if (r.ramp && b.d <= 0 && -b.d < r.ramp && door(r, b.u) && st.vy <= 0) { const g = heightAt(P.x, P.z); if (abs(y - g) < 1.2) floor = max(g, g + (y - g) * (1 + b.d / r.ramp)); }
          continue;
        }
        if (e !== b) { P.x = o.x + r.at[0] + e.u * r.dir[1] - e.d * r.dir[0]; P.z = o.z + r.at[2] - e.u * r.dir[0] - e.d * r.dir[1]; }
        const ramp = max(r.ramp, r.reach), g = e.d < 0 ? heightAt(P.x, P.z) : y;
        floor = e.d < 0 ? g + (y - g) * (1 + e.d / ramp) : y;
        if (e.d > -EYE) st.hallEye = true;
        if (e.d > LINTEL) now = r;
        break;
      }
      if (floor != null) { st.vy = 0; st.onGround = true; }
      if (now !== last) { if (now) toast?.(now.name); last = now; }
      return floor;
    },
    close() {
      dead = true; clearInterval(timer);
      if (game?.streamer?.collider?.lobbies === lobbies) delete game.streamer.collider.lobbies;
      for (const r of rooms) clear(r);
      root.removeFromParent();
    },
  };
  function turn(r, open, dt) {
    const to = clamp((r.open ||= 0) + (open ? dt : -dt) * 2.4, 0, 1);
    if (to === r.open && r.angle === smooth(to) * PI * .47) return;
    r.open = to; r.angle = smooth(to) * PI * .47;
    if (r.leaves) { swing(r.leaves, r.clear.attributes.position.array, r.angle); r.clear.attributes.position.needsUpdate = true; }
  }
  const timer = setInterval(look, 250);
  timer.unref?.();
  // The campus goes as a whole. Its first mesh tells.
  shell.geometry.addEventListener('dispose', lobbies.close);
  look();
  return lobbies;
}
