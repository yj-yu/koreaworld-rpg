// 길가 주차 금지 구역(도로교통법 32조 근사): 교차로 횡단보도,정지선 노면 판 위(앞뒤 1 m), 횡단보도 앞뒤 10 m, 교차로 모퉁이 5 m.
// 교차로 판은 src/chunk-worker.js와 같은 규칙(c 4 이하, 다리 아님, 0.5 m 격자로 겹친 꼭짓점, 갈래 각이 다른 곳, 폭 6 m 이상 팔에
// 교차 반폭 + 2 m(5.5~22.5) 떨어진 곳부터 최대 12.2 m 판: 앞 3.6 m 횡단보도, 뒤 정지선). 길 중간 횡단보도는 public/data/seoul-crossings.bin.
// scripts/bake-alley-parking.mjs가 자리를 고를 때, tests/parking-crossings.mjs가 검사할 때 쓴다.
const XW = 3.6, XW_CLEAR = 10, PAD_CLEAR = 1, CORNER = 5;
export function parkingClearZones(roadLists, crossingsBuf) {
  const node = new Map(), ways = [], pads = [], corners = [];
  for (const roads of roadLists) for (const r of roads) if (r.c <= 4 && !(r.flags & 1)) {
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
  const all = [...pads, ...corners], grid = new Map();
  for (const p of all) { const ex = p[0] + p[2] * p[6], ez = p[1] + p[3] * p[6]; for (let gx = Math.floor((Math.min(p[0], ex) - 25) / 50); gx <= Math.floor((Math.max(p[0], ex) + 25) / 50); gx++) for (let gz = Math.floor((Math.min(p[1], ez) - 25) / 50); gz <= Math.floor((Math.max(p[1], ez) + 25) / 50); gz++) { const k = gx + ',' + gz; (grid.get(k) || grid.set(k, []).get(k)).push(p); } }
  // 차(가운데 x, z, 앞 방향 fx, fz, 반 길이 hl, 반 폭 hd) 직사각형과 구역 직사각형이 겹치는가(분리축 4개)
  const hitOne = (x, z, fx, fz, hl, hd, [px, pz, dx, dz, hw, u0, u1]) => {
    const ul = (u1 - u0) / 2, vw = hw + .3, cx = px + dx * (u0 + ul) - x, cz = pz + dz * (u0 + ul) - z;
    for (const [ax, az, ra] of [[fx, fz, hl], [fz, -fx, hd]]) if (Math.abs(cx * ax + cz * az) >= ra + ul * Math.abs(dx * ax + dz * az) + vw * Math.abs(-dz * ax + dx * az)) return false;
    for (const [ax, az, rb] of [[dx, dz, ul], [-dz, dx, vw]]) if (Math.abs(cx * ax + cz * az) >= rb + hl * Math.abs(fx * ax + fz * az) + hd * Math.abs(fz * ax - fx * az)) return false;
    return true;
  };
  return {
    pads: pads.length, corners: corners.length,
    hit: (x, z, fx, fz, hl, hd) => { const a = grid.get(Math.floor(x / 50) + ',' + Math.floor(z / 50)); return !!a && a.some(p => hitOne(x, z, fx, fz, hl, hd, p)); },
  };
}
