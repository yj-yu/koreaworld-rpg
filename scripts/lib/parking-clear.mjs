// 길가 주차 금지 구역(도로교통법 32조 근사): 교차로 횡단보도,정지선 노면 판 위(앞뒤 1 m), 횡단보도 앞뒤 10 m, 교차로 모퉁이 5 m.
// 교차로 판은 src/chunk-worker.js와 같은 규칙(c 4 이하, 다리 아님, 0.5 m 격자로 겹친 꼭짓점, 갈래 각이 다른 곳, 폭 6 m 이상 팔에
// 교차 반폭 + 2 m(5.5~22.5) 떨어진 곳부터 최대 12.2 m 판: 앞 3.6 m 횡단보도, 뒤 정지선). 길 중간 횡단보도는 public/data/seoul-crossings.bin.
// scripts/bake-alley-parking.mjs가 자리를 고를 때, tests/parking-crossings.mjs가 검사할 때 쓴다.
const XW = 3.6, XW_CLEAR = 10, PAD_CLEAR = 1, CORNER = 5;
export function parkingClearZones(roadLists, crossingsBuf) {
  const node = new Map(), ways = [], pads = [], corners = [], walks = [];
  for (const roads of roadLists) for (const r of roads) {
    if (r.flags & 1) continue;
    if (r.c === 6 || r.c === 7) addWalk(walks, r);
    if (r.c > 4) continue;
    const P = []; for (let i = 0; i < r.pts.length; i += 2) P.push([r.pts[i], r.pts[i + 1]]);
    const wi = ways.push({ w: r.w, P }) - 1;
    P.forEach((p, i) => { const k = Math.round(p[0] * 2) + ',' + Math.round(p[1] * 2); (node.get(k) || node.set(k, [p[0], p[1], []]).get(k))[2].push([wi, i]); });
  }
  for (const [jx, jz, arms] of node.values()) {
    const dirs = []; let maxHW = 0, minDot = 1;
    for (const [wi, i] of arms) { const P = ways[wi].P, hw = ways[wi].w / 2; maxHW = Math.max(maxHW, hw); for (const d of [-1, 1]) { const p = P[i + d]; if (!p) continue; const dx = p[0] - jx, dz = p[1] - jz, L = Math.hypot(dx, dz) || 1; dirs.push([dx / L, dz / L, wi, hw, L]); } }
    for (let a = 0; a < dirs.length; a++) for (let b = a + 1; b < dirs.length; b++) minDot = Math.min(minDot, Math.abs(dirs[a][0] * dirs[b][0] + dirs[a][1] * dirs[b][1]));
    if (minDot >= .85 || dirs.length < 3 && arms.length < 2) continue;
    for (const [dx, dz, wi, hw, len] of dirs) {
      let chW = 0; for (const [vx, vz, wj, hwj] of dirs) if (wj != wi && Math.abs(dx * vx + dz * vz) < .85 && hwj > chW) chW = hwj;
      const ch = chW || maxHW * .6;
      corners.push([jx, jz, dx, dz, hw, 0, ch + CORNER]);
      if (ways[wi].w < 6) continue;
      const at = Math.min(22, Math.max(5.5, ch + 1.5)) + .5, dLen = Math.min(12.2, len - at - 1);
      if (dLen < XW) continue;
      const px = jx + dx * at, pz = jz + dz * at;
      pads.push([px, pz, dx, dz, hw, -PAD_CLEAR, dLen + PAD_CLEAR], [px, pz, dx, dz, hw, -XW_CLEAR, XW + XW_CLEAR]);
    }
  }
  if (crossingsBuf) for (let i = 0, n = crossingsBuf.readUInt32LE(6); i < n; i++) {
    const q = 10 + i * 14, x = crossingsBuf.readInt32LE(q) / 10, z = crossingsBuf.readInt32LE(q + 4) / 10, ux = crossingsBuf.readInt16LE(q + 8) / 1e4, uz = crossingsBuf.readInt16LE(q + 10) / 1e4;
    pads.push([x - ux * 1.8, z - uz * 1.8, ux, uz, crossingsBuf[q + 12] / 10, -XW_CLEAR, XW + XW_CLEAR]);
  }
  // 판 = [시작 x, z, 방향 ux, uz, 반폭, 길이 방향 시작, 끝]: 그 길 차도 폭(반폭 + 0.3 m) 안, 시작~끝 사이면 걸림
  return { pads: pads.length, corners: corners.length, walks: walks.length,
    hit: zoneHit([...pads, ...corners, ...walks]) };
}

// Include mapped pedestrian ways, paths and steps, even when they run
// parallel to a service lane. These bands use the stored full width, the
// existing 30 cm side allowance and a walker's radius at the ends.
// Only at grade. A path on a bridge does not reserve the space beneath it.
function addWalk(out, { pts, w }) {
  for (let i = 2; i < pts.length; i += 2) {
    const x = pts[i - 2], z = pts[i - 1], dx = pts[i] - x, dz = pts[i + 1] - z;
    const d = Math.hypot(dx, dz);
    if (d > 0 && w > 0) out.push([x, z, dx / d, dz / d, w / 2, -.35, d + .35]);
  }
}

function zoneHit(all) {
  const grid = new Map(), cell = x => Math.floor(x / 50);
  for (const p of all) {
    const [x,z,dx,dz,hw,a,b] = p;
    // Index both ends, including a negative run-in at a crossing.
    // Four metres cover a car half-diagonal plus the side allowance.
    const x0 = x + dx * a, x1 = x + dx * b, z0 = z + dz * a, z1 = z + dz * b;
    const reach = hw + 4;
    for (let i = cell(Math.min(x0,x1) - reach); i <= cell(Math.max(x0,x1) + reach); i++) {
      for (let j = cell(Math.min(z0,z1) - reach); j <= cell(Math.max(z0,z1) + reach); j++) {
        const k = i + ',' + j;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(p);
      }
    }
  }
  // 차(가운데 x, z, 앞 방향 fx, fz, 반 길이 hl, 반 폭 hd) 직사각형과 구역 직사각형이 겹치는가(분리축 4개)
  const hitOne = (x, z, fx, fz, hl, hd, [px, pz, dx, dz, hw, u0, u1]) => {
    const ul = (u1 - u0) / 2, vw = hw + .3, cx = px + dx * (u0 + ul) - x, cz = pz + dz * (u0 + ul) - z;
    for (const [ax, az, ra] of [[fx, fz, hl], [fz, -fx, hd]]) if (Math.abs(cx * ax + cz * az) >= ra + ul * Math.abs(dx * ax + dz * az) + vw * Math.abs(-dz * ax + dx * az)) return false;
    for (const [ax, az, rb] of [[dx, dz, ul], [-dz, dx, vw]]) if (Math.abs(cx * ax + cz * az) >= rb + hl * Math.abs(fx * ax + fz * az) + hd * Math.abs(fz * ax - fx * az)) return false;
    return true;
  };
  return (x, z, fx, fz, hl, hd) => {
    const list = grid.get(cell(x) + ',' + cell(z));
    return !!list && list.some(p => hitOne(x, z, fx, fz, hl, hd, p));
  };
}

// A revised crossing can cover an old simulated parking space. Keep the
// stable ordering, headings and models in ALPK, including empty tiles.
// Match the 4.7 x 1.9 m envelope used by bake-alley-parking.mjs.
export function clearParkedTile(bytes, tx, tz, clear) {
  const count = bytes.readUInt32LE(4);
  if (bytes.toString('ascii', 0, 4) !== 'ALPK' || bytes.length !== 8 + count * 6)
    throw new Error('Invalid ALPK tile');
  let kept = 0;
  const out = Buffer.from(bytes);
  for (let offset = 8; offset < bytes.length; offset += 6) {
    const x = tx * 2000 + bytes.readUInt16LE(offset) * .05;
    const z = tz * 2000 + bytes.readUInt16LE(offset + 2) * .05;
    const yaw = bytes[offset + 4] * Math.PI / 128;
    if (clear.hit(x, z, Math.sin(yaw), Math.cos(yaw), 2.35, .95)) continue;
    bytes.copy(out, 8 + kept++ * 6, offset, offset + 6);
  }
  out.writeUInt32LE(kept, 4);
  return out.subarray(0, 8 + kept * 6);
}
