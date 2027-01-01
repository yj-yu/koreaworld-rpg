// What stands on the low main line platforms (Seoul Station, Yeongdeungpo): track number boards over the platform, benches, bins, drink
// machines, station name boards and the board with the safety line, repeated along each platform within FAR metres of the player, at most MAX boxes.
//   Estimates (추정): the track numbers (counted from the west), what stands where, colours and sizes. No timetable is shown because the
//   game has no live one. Things keep clear of the pillars, the stairs (platform-stairs.js) and the studded tiles at the edge.
//   Drawing: the shared street box pool (+0 draws) and one mesh with all the boards (+1 draw near such a platform only).
import { boxPool } from './box-pool.js';
import { SEOUL_STAIRS } from './platform-stairs.js';

const FAR = 90, FAR_LOW = 50, FULL = 40, MAX = 620, SEOUL = 3;
const STEEL = [.42, .44, .45], DARK = [.06, .065, .07], SEAT = [.30, .32, .34], NAVY = [.012, .03, .085], RED = [.42, .03, .025], WHITE = [.62, .62, .60], ALU = [.50, .52, .53];

// Long axis, width at any place and the places for things along one platform { f, y, bands }
export function platformPlan({ f, y, bands }) {
  const n = f.length / 2, X = i => f[i * 2], Z = i => f[i * 2 + 1];
  let cx = 0, cz = 0, sxx = 0, sxz = 0, szz = 0, t0 = Infinity, t1 = -Infinity;
  for (let i = 0; i < n; i++) { cx += X(i) / n; cz += Z(i) / n; }
  for (let i = 0; i < n; i++) { const dx = X(i) - cx, dz = Z(i) - cz; sxx += dx * dx; sxz += dx * dz; szz += dz * dz; }
  const th = .5 * Math.atan2(2 * sxz, sxx - szz), ux = Math.cos(th), uz = Math.sin(th);
  const along = i => (X(i) - cx) * ux + (Z(i) - cz) * uz, off = i => (Z(i) - cz) * ux - (X(i) - cx) * uz;
  for (let i = 0; i < n; i++) { t0 = Math.min(t0, along(i)); t1 = Math.max(t1, along(i)); }
  const cut = t => {
    let a = Infinity, b = -Infinity;
    for (let i = 0; i < n; i++) { const j = (i + 1) % n, p = along(i), q = along(j); if ((p > t) === (q > t)) continue; const o = off(i) + (off(j) - off(i)) * (t - p) / (q - p); a = Math.min(a, o); b = Math.max(b, o); }
    return b - a > 6 ? [a, b] : null;
  };
  const seoul = cx > -700 && cx < -560 && cz < 1700, spots = [], L = t1 - t0 - .4, bays = Math.max(1, Math.round(L / 6));
  const bare = t => { if (!bands) return false; const e = (t - t0) / (t1 - t0); return bands.find(b => e <= b[1])?.[0] === null; };
  const put = (t, ceiling) => {
    const c = cut(t); if (!c || t < t0 + 5 || t > t1 - 5) return;
    const o = (c[0] + c[1]) / 2, x = cx + ux * t - uz * o, z = cz + uz * t + ux * o;
    if (seoul && SEOUL_STAIRS.some(([a, b]) => z > Math.min(a, b) - 5 && z < Math.max(a, b) + 5)) return;
    spots.push({ x, z, y, w: c[1] - c[0], ceiling, open: seoul && z < 1214 });
  };
  // below the platform roof: midway between two columns (rail-viaduct.js sets one every second bay)
  for (let k = 1; k < bays; k += 2) { const t = t0 + .2 + L * k / bays; if (!bare(t)) put(t, 3.3); }
  // below the halls of Seoul Station: the pillars of the south hall stand 12 m apart from z 1414 on
  if (seoul) for (let z = 1084; z < 1560; z += 12) if (z < 1386 || z > 1412) put((z - cz) / uz, 0);
  spots.sort((a, b) => a.z - b.z);
  return { ux, uz, x: cx, z: cz, seoul, spots, yaw: Math.atan2(ux, uz) };
}

// Boxes [across, up, along, sizes, colour, smooth] of the thing with number i at a spot. full: every seat by itself
export function fittingBoxes(i, spot, full = true) {
  const B = [], put = (x, y, z, sx, sy, sz, c, smooth = 1) => B.push([x, y, z, sx, sy, sz, c, smooth]);
  const kind = i % 4;
  if (kind === 0 || kind === 2) {
    // two rows of four seats back to back on one beam
    put(0, .3, 0, .07, .07, 2.3, DARK);
    for (const z of [-.85, .85]) { put(0, .15, z, .08, .3, .08, DARK); put(0, .02, z, .8, .035, .09, DARK); }
    if (!full) for (const s of [-1, 1]) { put(s * .3, .43, 0, .42, .053, 2.2, SEAT); put(s * .075, .68, 0, .035, .42, 2.2, SEAT); }
    else for (const s of [-1, 1]) for (let k = 0; k < 4; k++) { const z = -.84 + k * .56; put(s * .3, .43, z, .42, .053, .5, SEAT); put(s * .075, .68, z, .035, .42, .5, SEAT); }
    if (kind === 2) for (const [k, c] of [[-.25, [.05, .16, .30]], [.25, [.10, .11, .11]]]) { put(k, .45, 1.9, .42, .9, .42, ALU, 0); put(k, .86, 1.9, .43, .09, .43, c); }
  } else if (kind === 1) {
    // the board over the platform: from the ceiling frame of the roof, or on its own two posts below a high hall
    const w = Math.min(3.4, spot.w - 5);
    put(0, 2.78, 0, w + .08, .56, .16, NAVY);
    if (spot.ceiling) for (const s of [-1, 1]) put(s * w * .36, 3.2, 0, .035, .5, .035, STEEL);
    else { for (const s of [-1, 1]) put(s * (w / 2 + .1), 1.56, 0, .1, 3.12, .1, STEEL); put(0, 3.12, 0, w + .3, .1, .1, STEEL); }
  } else if (i % 8 === 3) {
    // a drink machine and its bin
    put(0, .93, 0, .78, 1.83, 1.05, i % 16 === 3 ? RED : WHITE);
    for (const s of [-1, 1]) { put(s * .392, 1.24, -.08, .012, .92, .8, [.33, .37, .38]); put(s * .395, .42, -.08, .014, .2, .62, DARK); for (let k = 0; k < 3; k++) put(s * .4, .93 + k * .29, -.08, .016, .03, .8, STEEL); }
    put(0, .38, .85, .4, .76, .4, ALU, 0);
  } else {
    // the station name board, read from both tracks
    for (const z of [-1.1, 1.1]) put(0, 1.02, z, .08, 2.04, .08, STEEL);
    put(0, 1.55, 0, .09, .8, 2.3, WHITE);
  }
  return B;
}

const WIDE = 512, HIGH = 88, FINE = .75, CELL = 92 / WIDE;
// Rows of the board texture, painted at FINE of these sizes. A track board is cut into number, words and number, so that one row serves both sides
function paint(rows) {
  const cv = globalThis.document?.createElement?.('canvas'), g = cv && (cv.width = WIDE * FINE, cv.height = HIGH * FINE * rows.length, cv.getContext?.('2d'));
  if (!g) return null;
  g.scale(FINE, FINE);
  rows.forEach((r, i) => {
    const y = i * HIGH, text = (s, x, dy, size, c, align = 'center') => { g.font = `bold ${size}px sans-serif`; g.textAlign = align; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y + dy); };
    if (r.name) {
      g.fillStyle = '#e9eae6'; g.fillRect(0, y, WIDE, HIGH); g.fillStyle = '#1b3f7a'; g.fillRect(0, y + HIGH - 13, WIDE, 13);
      // the board is half as wide for its height as the row: write wide
      g.save(); g.scale(1.92, 1);
      text(r.name[0], WIDE / 3.84, 29, 44, '#15181c'); text(r.name[1], WIDE / 3.84, 60, 21, '#3a3f45');
      g.restore();
    } else if (r.safe) {
      g.fillStyle = '#08090a'; g.fillRect(0, y, WIDE, HIGH);
      text('안전선 뒤로 물러서 주십시오', WIDE / 2, 30, 32, '#ff9b2e'); text('Please stand behind the yellow line', WIDE / 2, 66, 21, '#ffb45c');
    } else {
      g.fillStyle = '#10264a'; g.fillRect(0, y, WIDE, HIGH);
      for (const [k, x] of [[0, 46], [1, WIDE - 46]]) { g.fillStyle = '#f3c31c'; g.fillRect(x - 38, y + 8, 76, HIGH - 16); text(String(r.track[k]), x, 46, 56, '#14181d'); }
      text('타는 곳', WIDE / 2, 32, 38, '#f4f6f5'); text('Track', WIDE / 2, 67, 21, '#c9d3dc');
    }
  });
  return cv;
}

export function createRailPlatforms({ THREE }, scene) {
  const G = () => globalThis.__game, PM = new Float32Array(MAX * 16), PC = new Float32Array(MAX * 3);
  const M = new THREE.Matrix4(), T = new THREE.Matrix4(), S = new THREE.Vector3(), stats = scene.userData.railPlatforms = { boxes: 0, boards: 0 };
  let pool = null, key = '', dusk = 0, version = -1, plans = [], mesh = null, map = null, rows = [];

  function plan(list) {
    plans = list.map(platformPlan).filter(p => p.spots.length);
    // numbered from the west in each station
    for (const seoul of [true, false]) plans.filter(p => p.seoul === seoul).sort((a, b) => a.x - b.x).forEach((p, i) => { const n = (seoul ? SEOUL : 1) + i * 2; p.track = [n, n + 1]; });
    rows = [{ safe: 1 }];
    for (const [seoul, name] of [[true, ['서울', 'Seoul']], [false, ['영등포', 'Yeongdeungpo']]]) {
      const here = plans.filter(p => p.seoul === seoul); if (!here.length) continue;
      for (const p of here) p.name = rows.length;
      rows.push({ name });
    }
    for (const p of plans) { p.row = rows.length; rows.push({ track: p.track }); }
    map?.dispose(); map = null;
  }
  function boards(faces) {
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); }
    if (!faces.length) return;
    if (!map) {
      const cv = paint(rows); if (!cv) return;
      map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4;
    }
    const pos = [], nor = [], uv = [], idx = [];
    // one face: middle, half width along the reading direction (rx, rz), half height, row, numbers changed over?
    for (const [x, y, z, rx, rz, w, h, row, swap] of faces) {
      const v1 = 1 - row / rows.length, v0 = 1 - (row + 1) / rows.length;
      for (const [a, b, from] of swap ? [[0, CELL, 1 - CELL], [CELL, 1 - CELL, CELL], [1 - CELL, 1, 0]] : [[0, 1, 0]]) {
        const o = pos.length / 3;
        for (const [k, q] of [[a, 0], [b, 0], [b, 1], [a, 1]]) { const d = w * (k * 2 - 1); pos.push(x + rx * d, q ? y + h : y - h, z + rz * d); nor.push(-rz, 0, rx); uv.push(Math.min(.998, Math.max(.002, from + k - a)), q ? v1 - .001 : v0 + .001); }
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeBoundingSphere();
    mesh ||= new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ emissive: 0xffffff, roughness: .5 }));
    mesh.geometry = geo; mesh.material.map = mesh.material.emissiveMap = map; mesh.name = 'platform-boards-glow'; mesh.material.name = 'platform-boards-glow';
    // lit from inside: they stand in the shade of a hall by day as well
    mesh.material.emissiveIntensity = .42; scene.add(mesh);
  }
  function draw(px, pz) {
    const far = G().mobile?.lowSpecActive ? FAR_LOW : FAR, near = [], faces = [];
    for (const p of plans) p.spots.forEach((s, i) => { const d = Math.hypot(s.x - px, s.z - pz); if (d < far) near.push([d, p, s, i]); });
    near.sort((a, b) => a[0] - b[0]);
    let n = 0;
    for (const [d, p, s, i] of near) {
      // The pool's boxes take the full sun and no lamp, but these stand below a roof or a deck with tubes.
      // At night the sky lights them blue, which the tint below takes back.
      const shade = (s.open ? 1 : s.ceiling ? .6 : .38) * (1 + dusk * (s.open ? 2 : 6));
      T.makeRotationY(p.yaw).setPosition(s.x, s.y, s.z);
      // across the platform (the box's x axis) and along it (its z axis) in the world
      const ax = Math.cos(p.yaw), az = -Math.sin(p.yaw), lx = p.ux, lz = p.uz;
      for (const [x, y, z, sx, sy, sz, c, smooth] of fittingBoxes(i, s, d < FULL)) {
        if (n >= MAX) break;
        // upside down: smooth paint without rust (box-surface.js)
        (smooth ? M.makeRotationZ(Math.PI) : M.identity()).setPosition(x, y, z).premultiply(T).scale(S.set(sx, sy, sz)).toArray(PM, n * 16);
        for (let k = 0; k < 3; k++) PC[n * 3 + k] = Math.min(3.8, c[k] * shade * (1 - dusk * k * .16)); // over 4 would be a lamp (box-surface.js)
        n++;
      }
      if (i % 4 === 1) {
        const w = Math.min(3.4, s.w - 5) / 2, west = ax < 0 ? 1 : 0;
        // seen looking against the axis (from +along) the reader's right is +across
        for (const e of [1, -1]) faces.push([s.x + lx * .085 * e, s.y + 2.78, s.z + lz * .085 * e, ax * e, az * e, w, .27, i % 8 === 5 ? 0 : p.row, i % 8 !== 5 && !!((e > 0 ? 0 : 1) ^ west)]);
      } else if (i % 8 === 7) for (const e of [1, -1]) faces.push([s.x + ax * .05 * e, s.y + 1.55, s.z + az * .05 * e, -lx * e, -lz * e, 1.12, .37, p.name]);
    }
    stats.boxes = n; stats.boards = faces.length;
    if (n || pool) (pool ||= boxPool(THREE, scene)).set('rail-platforms', PM, PC, n);
    boards(faces);
  }
  function pump() {
    const R = scene.userData.railNear, P = G()?.st?.pos || G()?.camera?.position;
    if (!P || !R) return;
    if (R.version !== version) { version = R.version; plan(R.lowPlatforms || []); key = ''; }
    const env = G().env; // as hallNight in railways.js
    dusk = Math.round(Math.max(env?.tod === 'night' ? 1 : env?.tod === 'sunset' ? .5 : 0, env?.dark || 0) * 5) / 5;
    const next = plans.length ? Math.round(P.x / 20) + ',' + Math.round(P.z / 20) + ',' + !!G().mobile?.lowSpecActive + dusk : 'none';
    if (next !== key) { key = next; draw(P.x, P.z); }
  }
  const timer = setInterval(pump, 700);
  return { dispose() { clearInterval(timer); if (pool) { pool.clear('rail-platforms'); pool.release(); pool = null; } if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); } map?.dispose(); mesh = map = null; delete scene.userData.railPlatforms; } };
}
