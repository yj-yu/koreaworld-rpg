// The twin towers and the spire of the red brick church behind Bongcheon-ro, north of Seoul Nat'l Univ. station, which a plain box
//   cannot show. (Gwanak Weverpolis beside the crossing is a model of its own: scripts/lib/gwanak-weverpolis.mjs.)
//   Seen in a photograph, never stored (Wikimedia Commons, 2026-12-23): Seoul National University Station Intersection and Bongcheon-ro
//   Intersection and Gwanak-ro (fitted to the map). Walls: outline of the game's building -5_18/307 (OpenStreetMap contributors, ODbL).
//   Estimates: every size here (read off the photograph, about 4 m for the spire).
//   Drawing: one mesh (+1 draw call within SHOW metres, no shadow pass). Out of the main bundle (loaded by area-streets.js).
export const SHOW = 700, MID = [-2021, 9313];
// church: middle of each tower, half width, top of the brick, top of the spire (0 = none); yaw of its front
export const TOWERS = [[-2018.2, 9315, 2.1, 26.5, 45], [-2024.1, 9310.3, 2, 25.5, 0]], CHURCH_YAW = .7;
const lin = h => [h >> 16, h >> 8 & 255, h & 255].map(v => (v / 255) ** 2.2);
const BRICK = lin(0x7a5040), SLATE = lin(0x4c4a4a);

// Gwanak Plaza, Gwanak-ro 212, OSM way 606883657 (4 storeys), data/snu-station/north.json.
// Exj, Commons, 2014-06-30, file 34650200: a barrel across the block, pale ends and blue-grey centre.
// The cross section, setbacks, panel widths and infill are estimates. Keep the eleven bays and all
// the existing windows below. The rectangle fits the deep part of the actual outline, behind the parapet.
// Leave four metres of flat roof along every edge for both probes of the existing street lift.
const PLAZA = { start: 14.4, span: 28.8, setback: 4, depth: 18.7, rise: 4.6 };
const ivory = lin(0xcac8ba), glass = lin(0x718b93), end = lin(0x536775);

function plazaHost(list) {
  // Use the surveyed wall, not a parcel number. An absent or replaced building gets no extra roof.
  return list?.find(b => b.k === 3 && !b.fittedRoof && !b.ridge && Math.abs(b.top - 66.3) < .25 &&
    b.pts?.length === 32 && Math.hypot(b.pts[16] + 2044.4, b.pts[17] - 9208.1) < .05 &&
    Math.hypot(b.pts[18] + 2013, b.pts[19] - 9179.1) < .05 &&
    Math.hypot(b.pts[0] + 1993.5, b.pts[1] - 9199.1) < .05 && Math.hypot(b.pts[2] + 2017.5, b.pts[3] - 9221.8) < .05);
}

// One elliptical half-cylinder and the matching rounded ridge understood by ChunkCollider.
// u follows a frontage, v points into the building. The deck closes the bottom.
function vault(vertex, tri, host, edge, { start, span, setback, depth, rise }) {
  const p = host.pts, i = edge * 2, j = (i + 2) % p.length;
  const x = p[i], z = p[i + 1], dx = p[j] - x, dz = p[j + 1] - z, length = Math.hypot(dx, dz);
  const ux = dx / length, uz = dz / length, r = span / 2, low = host.top;
  const point = (u, v) => [x + ux * (start + r + u) - uz * (setback + v), z + uz * (start + r + u) + ux * (setback + v)];
  const ends = [0, depth * .26, depth * .76, depth], front = [uz, 0, -ux], back = [-uz, 0, ux];
  const ring = [];
  // Concentrate samples where the surface rises steeply. Lift interior knots by half the chord
  // error so the interpolated skin follows the continuous landing within 6 cm, including the eaves.
  for (let k = -7; k <= 7; k++) {
    const t = (1 - Math.abs(k) / 7) ** 1.7 * Math.PI / 2;
    const u = Math.sign(k) * r * Math.cos(t), h = rise * Math.sin(t) + (k !== 0 && Math.abs(k) < 7 ? .037 : 0);
    const a = rise * u / r, b = r * Math.sin(t), len = Math.hypot(a, b);
    const normal = [ux * a / len, b / len, uz * a / len];
    const row = ends.map(v => { const [x, z] = point(u, v); return [x, low + h, z]; });
    // End the pale perimeter on the one-metre parapet.
    const inner = [row[0][0], low + h - Math.max(0, h - 1) * .18, row[0][2]];
    ring.push({ row, normal, inner });
  }
  for (let k = 1; k < ring.length; k++) {
    const a = ring[k - 1], b = ring[k];
    for (let j = 0; j < 3; j++) {
      const color = j === 1 ? glass : ivory;
      // Keep the analytic normal at each boundary.
      vertex(a.row[j], a.normal, color); vertex(a.row[j + 1], a.normal, color); vertex(b.row[j + 1], b.normal, color);
      vertex(a.row[j], a.normal, color); vertex(b.row[j + 1], b.normal, color); vertex(b.row[j], b.normal, color);
    }
    if (b.inner[1] < b.row[0][1]) tri(a.row[0], b.row[0], b.inner, front, ivory);
    if (a.inner[1] < a.row[0][1]) tri(a.row[0], b.inner, a.inner, front, ivory);
    if (k > 1) {
      tri(ring[0].inner, a.inner, b.inner, front, end);
      tri(ring[0].row[3], b.row[3], a.row[3], back, ivory);
    }
  }
  const q = [point(-r, 0), point(r, 0), point(r, depth), point(-r, depth)];
  const xs = q.map(a => a[0]), zs = q.map(a => a[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), pts: q.flat(),
    low, top: low + rise, walkableRoof: true, ridge: [...point(0, 0), ...point(0, depth), rise, r, 0, 1] };
}

// ground(x, z) -> height. Returns plain arrays: position, normal, colour
export function parts(ground, list) {
  const P = [], N = [], C = [];
  const vertex = (p, n, col) => { P.push(...p); N.push(...n); C.push(...col); };
  const tri = (a, b, c, n, col) => { vertex(a, n, col); vertex(b, n, col); vertex(c, n, col); };
  const quad = (a, b, c, d, n, col) => { tri(a, b, c, n, col); tri(a, c, d, n, col); };
  // prism or pyramid with a square plan turned by yaw
  const tower = (x, z, r, y0, y1, r1, yaw, col) => {
    const q = (k, rr) => { const a = yaw + Math.PI / 4 + k * Math.PI / 2; return [x + Math.cos(a) * rr * Math.SQRT2, z + Math.sin(a) * rr * Math.SQRT2]; };
    for (let k = 0; k < 4; k++) {
      const [ax, az] = q(k + 1, r), [bx, bz] = q(k, r), [cx, cz] = q(k, r1), [dx, dz] = q(k + 1, r1), m = yaw + Math.PI / 2 * (k + 1), H = y1 - y0, s = Math.hypot(H, r - r1), n = [Math.cos(m) * H / s, (r - r1) / s, Math.sin(m) * H / s];
      if (r1 > .05) quad([ax, y0, az], [bx, y0, bz], [cx, y1, cz], [dx, y1, dz], n, col); else tri([ax, y0, az], [bx, y0, bz], [x, y1, z], n, col);
    }
    if (r1 > .05) { const [a, b, c, d] = [0, 1, 2, 3].map(k => { const [u, v] = q(k, r1); return [u, y1, v]; }); quad(d, c, b, a, [0, 1, 0], col); }
  };
  const cb = ground(-2010, 9300);
  for (const [x, z, r, top, spire] of TOWERS) {
    tower(x, z, r, cb, cb + top - 1.2, r, CHURCH_YAW, BRICK); tower(x, z, r + .25, cb + top - 1.2, cb + top, r + .25, CHURCH_YAW, SLATE);
    if (!spire) { tower(x, z, r, cb + top, cb + top + 2, 0, CHURCH_YAW, SLATE); continue; }
    tower(x, z, r * .82, cb + top, cb + spire, 0, CHURCH_YAW, SLATE);
    for (const k of [0, 1, 2, 3]) { const a = CHURCH_YAW + Math.PI / 4 + k * Math.PI / 2; tower(x + Math.cos(a) * r * 1.15, z + Math.sin(a) * r * 1.15, .4, cb + top, cb + top + 3.6, 0, CHURCH_YAW, SLATE); }
  }
  const host = plazaHost(list);
  const roofs = host ? [vault(vertex, tri, host, 8, PLAZA)] : [];
  return { P, N, C, roofs, tris: P.length / 9 };
}

export function createSnuNorth({ THREE }, scene) {
  const G = () => globalThis.__game;
  let mesh, owner, previous, roofs, dead = false;
  function drop() {
    if (roofs?.length) owner.removeExtra(roofs);
    if (mesh) { mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.dispose(); }
    mesh = owner = previous = roofs = null;
  }
  function build(g, coll, list) {
    const shape = parts(g.heightAt, coll?.addExtra && coll.removeExtra ? list : null), { P, N, C } = shape, geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(P), 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(N.map(v => Math.round(v * 127))), 3, true));
    geo.setAttribute('color', new THREE.BufferAttribute(new Uint16Array(C.map(v => Math.round(v * 65535))), 3, true));
    geo.computeBoundingSphere();
    const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .82, metalness: 0, envMapIntensity: .6 });
    mesh = new THREE.Mesh(geo, m); mesh.name = 'snu-north'; mesh.receiveShadow = true; scene.add(mesh);
    owner = coll; previous = list; roofs = shape.roofs;
    if (roofs.length) owner.addExtra(roofs);
  }
  const tick = setInterval(() => {
    const g = G(), p = g?.st?.pos, stream = g?.streamer;
    if (dead) return;
    if (!p || !g.heightAt || Math.hypot(p.x - MID[0], p.z - MID[1]) >= SHOW ||
        !stream?.isChunkLoaded?.(-5, 18, true)) { drop(); return; }
    const coll = stream.collider, list = coll?.byChunk?.get('-5,18');
    // The collider sees a replacement before its walls. Keep the roof of the drawn host
    // until its successor is visible. No back tile means isChunkLoaded already failed.
    if (owner === coll && stream.facadeTiles?.get('-5,18')?.waiting) return;
    if (mesh && owner === coll && previous === list) return;
    drop();
    build(g, coll, list);
  }, 1000);
  return { get mesh() { return mesh; }, dispose() { dead = true; clearInterval(tick); drop(); } };
}
