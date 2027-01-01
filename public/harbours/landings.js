// Ticket booth and departure sign at the ends of the car ferry crossings (public/traffic-ext/ferries.js), out of the bundle; made and
// updated by ./runtime.js. The timetable is that ferry's own (ferries.state). Place and shape are ESTIMATED: a small generic booth beside
// the slipway, on dry even ground clear of the car queue, the exit lane, roads and buildings; none where no such place is free.
// Draw calls: 2 (booth, sign), for the nearest landing within SEE m only.
import { boatGeo, kit, block, tube, poly, lathe, PAINT, STEEL, GLASS, LAMP } from '../traffic-ext/boat-geometry.js';
import { CLOSE, gale, fogHold } from '../traffic-ext/ferries.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
const { hypot, sin, cos, atan2, min, max, ceil } = Math;

const SEE = 130, W = 3.4, D = 2.4, H = 2.7, FACE = [640, 176];
const segD = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = max(0, min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return hypot(x - ax - dx * t, z - az - dz * t); };

/** A place for the booth at an end of a crossing: { x, y, z, yaw } with the front to the lane, or null.
 *  E = the baked end, X = its exit lane, slip = [ramp foot, quay point]; free(x, z) = no building or road there */
export function boothPlace(E, X, [p0, p1], heightAt, coverAt, free) {
  const L = hypot(p1[0] - p0[0], p1[1] - p0[1]), fx = (p1[0] - p0[0]) / L, fz = (p1[1] - p0[1]) / L, p2 = [(E.q[0][0] + X[0][0]) / 2, (E.q[0][1] + X[0][1]) / 2], lanes = [...E.q, ...X];
  for (const s of [8, 10, 13, 16]) for (const a of [3, 6, 9, 12, 0, 16, 20]) for (const k of [1, -1]) {
    const x = p1[0] + fx * a + fz * s * k, z = p1[1] + fz * a - fx * s * k;
    if (segD(x, z, p0, p1) < 7 || segD(x, z, p1, p2) < 7 || lanes.some(q => hypot(q[0] - x, q[1] - z) < 5)) continue;
    let lo = 1e9, hi = -1e9, wet = false; for (const i of [-2, 0, 2]) for (const j of [-2, 0, 2]) { const h = heightAt(x + i, z + j); lo = min(lo, h); hi = max(hi, h); wet ||= coverAt(x + i, z + j) === 3; }
    if (wet || lo < 0.5 || hi - lo > 0.6 || !free(x, z)) continue;
    // front (+z of the booth) to the lane
    return { x, y: hi, z, yaw: atan2(-fz * k, fx * k), lo };
  }
  return null;
}
function booth() {
  const G = kit(0), W0 = [0.8, 0.82, 0.83], BL = [0.05, 0.22, 0.45], ST = [0.45, 0.48, 0.5], WOOD = [0.4, 0.24, 0.11], CON = [0.31, 0.31, 0.295], w = W / 2, d = D / 2;
  block(G, 0, -0.8, 0, W + 0.5, 0.95, D + 0.5, CON);
  block(G, 0, 0.15, 0, W, 0.95, D, W0); block(G, 0, 2.3, 0, W, H - 2.3, D, W0); block(G, 0, 0.15, -d + 0.06, W, H - 0.2, 0.12, W0);
  for (const [x, z] of [[-w + 0.08, -d + 0.08], [w - 0.08, -d + 0.08], [-w + 0.08, d - 0.08], [w - 0.08, d - 0.08]]) block(G, x, 1, z, 0.16, 1.4, 0.16, W0);
  // ticket window to the front, glass at the sides
  for (const s of [-1, 1]) poly(G, [[s * (w - 0.03), 1.12, -d + 0.15], [s * (w - 0.03), 1.12, d - 0.15], [s * (w - 0.03), 2.3, d - 0.15], [s * (w - 0.03), 2.3, -d + 0.15]], [0.16, 0.24, 0.28], GLASS, [s, 0, 0]);
  poly(G, [[-w + 0.15, 1.12, d - 0.03], [w - 0.15, 1.12, d - 0.03], [w - 0.15, 2.3, d - 0.03], [-w + 0.15, 2.3, d - 0.03]], [0.16, 0.24, 0.28], GLASS, [0, 0, 1]);
  block(G, 0, 1.06, d + 0.14, 2.2, 0.05, 0.36, WOOD); block(G, 0, 1.12, d, 0.5, 0.24, 0.03, [0.03, 0.04, 0.05]);
  block(G, 0, H, 0.15, W + 0.7, 0.14, D + 0.9, W0); block(G, 0, H - 0.02, 0.15, W + 0.76, 0.1, D + 0.96, BL); block(G, 0, H - 0.05, d + 0.3, 2.2, 0.04, 0.12, [0.95, 0.93, 0.86], LAMP);
  block(G, 0, H - 0.06, d + 0.6, W, 0.98, 0.1, [0.03, 0.09, 0.2]);
  // a bollard and a chain post show the way for people on foot
  for (const x of [-w - 0.8, w + 0.8]) { lathe(G, [x, 0, d + 0.6], [[0.16, 0], [0.05, 0.06], [0.04, 0.95], [0.07, 1], [0.01, 1.05]], ST, STEEL, { n: 8 }); }
  tube(G, [[-w - 0.8, 0.9, d + 0.6], [-w - 0.8, 0.9, d + 0.55]], 0.03, ST);
  return G;
}

export function createLandings({ THREE, scene, mat, say, tr }) {
  const G = () => globalThis.__game; let cur = null, mesh = null, sign = null, cv = null, tex = null, body = null, wait = 0, face = null;
  const spots = new Map();
  let owner = null, routes = null, disposed = false;
  const make = () => {
    mesh = new THREE.Mesh(boatGeo(THREE, booth()), mat); mesh.name = 'ferry-booth'; mesh.castShadow = mesh.receiveShadow = true;
    cv = document.createElement('canvas'); [cv.width, cv.height] = FACE; tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace ?? 'srgb'; tex.anisotropy = 4;
    const g = new THREE.BufferGeometry(), w = W / 2 - 0.04, z = D / 2 + 0.66, y = H - 0.02; g.setAttribute('position', new THREE.Float32BufferAttribute([-w, y, z, w, y, z, w, y + 0.9, z, -w, y + 0.9, z], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2)); g.setIndex([0, 1, 2, 0, 2, 3]);
    sign = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })); sign.name = 'ferry-booth-sign';
    for (const m of [mesh, sign]) { m.visible = false; scene.add(m); }
  };
  function drop() {
    if (body) owner.remove(body);
    owner = body = cur = face = null;
    if (mesh) mesh.visible = sign.visible = false;
  }
  function release() {
    drop();
    spots.clear();
    if (!mesh) return;
    scene.remove(mesh);
    scene.remove(sign);
    mesh.geometry.dispose();
    sign.geometry.dispose();
    sign.material.dispose();
    tex.dispose();
    mesh = sign = cv = tex = null;
  }
  function bind(reg) {
    if (owner === reg) return;
    if (body) owner.remove(body);
    owner = reg;
    body = null;
    if (!reg) return;
    const landing = cur, { r, e, p } = landing;
    const box = (w, d, low, top) => ({ low, top, pts: [[-w, -d], [w, -d], [w, d], [-w, d]] });
    body = reg.add([box(W / 2, D / 2, -1, H + 1.1), box(W / 2 + 0.25, D / 2 + 0.25, -1, 0.15)]);
    reg.move(body, p.x, p.y, p.z, sin(p.yaw), cos(p.yaw));
    const attached = body;
    body.spots = [{
      at: [0, 0.15, D / 2 + 0.8], r: 2, icon: '⛴️',
      get label() { return tr('카페리 출항 시각 묻기'); },
      run() {
        if (body !== attached || cur !== landing || G()?.ferries?.routes !== routes) return false;
        info(r, e);
      },
    }];
  }
  const mins = s => max(1, ceil(s / 60));
  // A number means a boardable departure. Use a primitive status so that
  // a stationary sign needs neither a new message nor a texture upload.
  function status(r, e) {
    const st = G()?.ferries?.state?.(r.i);
    if (!st) return '';
    if (!st.on) return gale() ? '풍랑으로 결항' : fogHold() ? '안개로 결항' : '운항 종료';
    if (st.at !== e) return '배가 오는 중';
    if (!st.boarding) return st.left <= CLOSE ? '출항 준비' : '탑승 준비 중';
    return mins(st.left);
  }
  function info(r, e) {
    const state = status(r, e);
    if (typeof state === 'number') say('{n}분 뒤 출항해요. 걸어서 타거나 차를 몰고 경사로로 올라가세요.', { n: state });
    else if (state === '운항 종료') say('오늘 카페리 운항이 끝났어요.');
    else if (state === '배가 오는 중') say('배가 오는 중이에요. 경사로 앞에서 기다려 주세요.');
    else if (state) say(state);
  }
  function lay(r, e) {
    const g = G(), S = g.streamer, E = r[e], X = e === 'a' ? r.ax : r.bx; if (!S?.hasTerrainAt?.(...E.land)) return null;
    const v = new THREE.Vector3(), free = (x, z) => {
      if ((S.roadSegsAround?.(x, z, 14, 9) || []).some(q => segD(x, z, [q.ax, q.az], [q.bx, q.bz]) < q.w / 2 + 2.4)) return false;
      const y = g.heightAt(x, z); v.set(x, y, z); S.collider?.push?.(v, 2, y + 0.5); return hypot(v.x - x, v.z - z) < 0.05;
    };
    return boothPlace(E, X, r.slip[e], g.heightAt, g.coverAt, free);
  }
  const api = {
    get current() { return cur; }, spots,
    update(dt, P) {
      if (disposed) return;
      const next = G()?.ferries?.routes;
      if (routes !== next) {
        // A ferry layer can reload in place, reusing the same route IDs.
        release();
        routes = next;
        wait = 0;
      }
      if (!routes?.length) {
        if (mesh) release();
        return;
      }
      wait -= dt;
      if (wait <= 0) {
        wait = 1;
        let route = null, end, best = SEE * SEE;
        for (const r of routes) for (const e of ['a', 'b']) {
          const q = r[e].land, dx = q[0] - P.x, dz = q[1] - P.z;
          const d2 = dx * dx + dz * dz;
          if (d2 < best) { best = d2; route = r; end = e; }
        }
        if (!route) {
          if (mesh) release();
          return;
        }
        if (cur?.r !== route || cur.e !== end) {
          drop();
          const key = route.id + end, p = spots.get(key) || lay(route, end);
          if (!p) { release(); return; }
          spots.set(key, p);
          if (!mesh) make();
          cur = { r: route, e: end, key, p };
          for (const m of [mesh, sign]) {
            m.position.set(p.x, p.y, p.z);
            m.rotation.y = p.yaw;
            m.visible = true;
            m.updateMatrixWorld();
          }
        }
      }
      if (!cur) return;
      bind(solidsOf());
      const state = status(cur.r, cur.e);
      if (face === state) return;
      face = state;
      const open = typeof state === 'number';
      const line = open ? (state > 1 ? `타는 중, ${state}분 뒤 출항` : '곧 출항') : state;
      const waiting = state === '배가 오는 중' || state === '탑승 준비 중' || state === '출항 준비';
      const col = open ? '#65f3c1' : waiting ? '#ffcf5c' : '#ff9d8a';
      const title = cur.e === 'a' ? `${cur.r.city}항 카페리 타는 곳` : `${cur.r.city}행 카페리 타는 곳`;
      const x = cv.getContext('2d'), [w, h] = FACE, t = (s, y, z, c) => { x.font = `bold ${z}px sans-serif`; x.fillStyle = c; x.fillText(s, w / 2, y, w - 24); };
      x.fillStyle = '#0b2344'; x.fillRect(0, 0, w, h); x.textAlign = 'center'; x.textBaseline = 'middle'; t(title, 44, 46, '#fff'); t(cur.e === 'a' ? `${cur.r.en} Car Ferry` : `Car Ferry to ${cur.r.en}`, 88, 22, '#b9d2ee'); x.fillStyle = '#081a30'; x.fillRect(0, 108, w, h - 108); t(line, 143, 40, col); tex.needsUpdate = true;
    },
    dispose() {
      disposed = true;
      routes = null;
      release();
    },
  };
  return api;
}
