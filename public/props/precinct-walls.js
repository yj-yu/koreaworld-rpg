// 절, 서원, 고택 경내 기와집 벽: 전국 건물 자료의 전각은 벽 자료가 없어 워커가 단독주택 벽(벽돌, 미색 타일, 유리창)을 그린다. 그 벽 바로 앞에
//   기둥, 살문, 회벽 한 칸짜리 판을 둘러 한옥 벽으로 보이게 한다. 절차적 추정(칸 수, 문 자리, 단청 무늬는 실측이 아님)
// 구역 = korea-atlas.json cfg.hanok 원 [위도, 경도, 반지름, 넷째 값]: 1 절(붉은 기둥, 녹색 단청 띠), 2 서원과 고택(나무색, 단청 없음),
//   서울 청크는 temple-houses.js가 고른 절 전각 하나하나가 구역이다(1과 같은 벽)
//   3 초가 마을(낙안읍성은 황토벽, 제주 성읍민속마을은 현무암 돌벽; 넓은 관아 건물은 2와 같음). 넷째 값이 없는 한옥 마을은 대상 아님
// 대상 = 구역 안 낮은 집(k 2, 옥상까지 8.5 m 아래; public/app-ext/korea-stream.js PRECINCT_A가 단층으로 낮춘 집)
// 칸: 변마다 폭 BAY m 안팎으로 나눔. 가장 긴 변의 0.7배보다 긴 변 = 살문 칸(0), 짧은 변 = 회벽 칸(1), 서원과 고택 = 나무 칸(2), 초가 = 세 칸에 하나 문(4, 제주 6)이고 나머지 벽(5, 제주 7)
//   벽 높이 = 처마 - 꼭짓점 지반 평균, 2.6 ~ 4.6 m로 자름. 그 아래(비탈에 드러난 밑동) = 돌 기단 칸(3). 다른 건물에 붙은 칸은 없음
// 메시 1개(DC +1, 칸마다 삼각형 2개, 판 셰이더가 768 x 384 px 그림 한 장에서 칸을 고름). 구역 원에서 ON m 안일 때만 만들고 OFF m 밖이면 놓아 줌(public/props/hanok-roofs.js)
import { hallCircles, inTile } from './temple-houses.js';
import { restCanvas } from '../lib/canvas-rest.js';
export const BAY = 2.7, ON = 700, OFF = 900, GAP = 0.09, MAX = 8000;
export function make(L) {
  const { THREE, createStreetProps, pip, ring, run, isBldg } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, atan2: Matan2, round: Mround } = Math;
  // [{ x, z, r, plain, thatch }]: thatch 1 황토벽, 2 제주 돌벽
  const zonesOf = o => {
    const C = o.streamer?.korea?.atlas?.cfg?.hanok, O = o.manifest?.origin;
    const halls = O ? hallCircles(O).map(([x, z]) => ({ x, z, r: 1.5, plain: false, thatch: 0, hall: true })) : [];
    return C && O ? C.filter(c => c[3]).map(([la, lo, r, k]) => ({ x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r, plain: k > 1, thatch: k === 3 ? (la < 34 ? 2 : 1) : 0 })).concat(halls) : halls;
  };
  // 반환 [{ x, y, z(판 가운데), yaw, s: [폭, 높이, 1], c: 칸 }]
  function* placeSteps({ coll: list, H, zones, hall }) {
    const out = [], B = list.filter(b => isBldg(b));
    let k = 0;
    for (const b of B) {
      if (b.k !== (hall ? 0 : 2)) continue;
      const P = b.pts, n = P.length >> 1, [cx, cz, sg] = ring(P, H), q = zones.find(q => (cx - q.x) ** 2 + (cz - q.z) ** 2 <= q.r * q.r);
      if (!q) continue;
      let sum = 0, lo = Infinity, far = 0;
      for (let i = 0; i < n; i++) { const j = (i + 1) % n, g = H(P[i * 2], P[i * 2 + 1]); sum += g; lo = Mmin(lo, g); far = Mmax(far, Mhypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1])); }
      // 워커 기와 우진각 집(gw)의 top은 용마루 높이(처마 + 폭의 0.3배): 처마 밑까지만
      const eave = b.gw ? b.top - 0.15 * Math.abs(sg) / far - 0.24 : b.top;
      if (eave - sum / n > 8.5) continue;
      if (++k % 8 === 0) yield;
      const wall = Mmin(4.6, Mmax(2.6, eave - sum / n)), floor = eave - wall, turn = sg > 0 ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n, ax = P[i * 2], az = P[i * 2 + 1], dx = P[j * 2] - ax, dz = P[j * 2 + 1] - az, l = Mhypot(dx, dz);
        if (l < 0.6) continue;
        // 바깥 방향 (nx, nz)
        const nx = dz / l * turn, nz = -dx / l * turn, m = Mmax(1, Mround(l / BAY)), yaw = Matan2(nx, nz), cell = q.plain ? 2 : l > far * 0.7 ? 0 : 1, straw = q.thatch && Math.abs(sg) / 2 < 260;
        for (let t = 0; t < m; t++) {
          const u = (t + 0.5) / m, x = ax + dx * u + nx * GAP, z = az + dz * u + nz * GAP, px = x + nx * 0.4, pz = z + nz * 0.4;
          if (B.some(o => o !== b && px >= o.x0 && px <= o.x1 && pz >= o.z0 && pz <= o.z1 && pip(px, pz, o.pts))) continue;
          out.push({ x, y: floor + wall / 2, z, yaw, s: [l / m, wall, 1], c: straw ? (q.thatch === 2 ? 6 : 4) + (l > far * 0.7 && t % 3 === (m > 1 ? 1 : 0) ? 0 : 1) : cell });
          const g = Mmin(H(x - dx / m / 2, z - dz / m / 2), H(x + dx / m / 2, z + dz / m / 2)) - 0.15;
          if (floor - g > 0.05) out.push({ x: x + nx * 0.03, y: (floor + g) / 2, z: z + nz * 0.03, yaw, s: [l / m, floor - g, 1], c: 3 });
        }
      }
    }
    return out;
  }
  // 칸 그림 4 x 2 (아래 줄 0, 1, 4, 5, 위 줄 2, 3, 6, 7), 좌표는 칸 한 변 S, 실제 화소는 그 PX배
  const S = 256, PX = 0.75;
  function draw(g) {
    const R = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
    const frame = (ox, oy, post, dark) => { R(post, ox, oy, 15, S); R(post, ox + S - 15, oy, 15, S); R(dark, ox + 13, oy, 3, S); R(dark, ox + S - 16, oy, 3, S); };
    // 살문 두 짝: 창호지 바탕에 나무 살, 아래 궁판
    const doors = (ox, oy, y0, wood, dark, paper) => {
      for (let d = 0; d < 2; d++) {
        const x0 = ox + 20 + d * 108, w = 106, h = S - 14 - y0;
        R(wood, x0, oy + y0, w, h); R(paper, x0 + 8, oy + y0 + 8, w - 16, h * 0.68);
        for (let i = 1; i < 7; i++) R(wood, x0 + 8 + i * (w - 16) / 7 - 1.5, oy + y0 + 8, 3, h * 0.68);
        for (let i = 1; i < 8; i++) R(wood, x0 + 8, oy + y0 + 8 + i * h * 0.68 / 8 - 1.5, w - 16, 3);
        R(dark, x0 + 8, oy + y0 + 14 + h * 0.68, w - 16, 2); R(dark, x0 + w - 1, oy + y0, 2, h);
      }
    };
    // 단청 띠: 녹색 바탕, 붉은 줄, 머리초 자리 밝은 점
    const band = (ox, oy) => {
      R('#40594f', ox, oy, S, 40); R('#6d382d', ox, oy + 17, S, 4); R('#2c4d47', ox, oy + 38, S, 5);
      for (const x of [16, 40, S - 58, S - 34]) { R('#c9b27a', ox + x, oy + 4, 5, 11); R('#a8503a', ox + x + 8, oy + 4, 7, 11); R('#dcd6bf', ox + x + 2, oy + 24, 12, 3); }
    };
    const wall = (ox, oy, y0, c) => { R(c, ox, oy, S, S); for (let i = 0; i < 26; i++) R(`rgba(90,74,52,${0.02 + i % 4 * 0.012})`, ox + i * 71 % S, oy + y0 + i * 47 % (S - y0), 34, 13); };
    let ox = 0, oy = S;
    wall(ox, oy, 40, '#c4b898'); doors(ox, oy, 56, '#735039', '#54331f', '#cfc6ad'); R('#6a372b', ox, oy + 43, S, 12); R('#5e3025', ox, oy + S - 14, S, 14); frame(ox, oy, '#75382d', '#4a231b'); band(ox, oy);
    ox = S; wall(ox, oy, 40, '#c9bd9f'); R('#6a372b', ox, oy + 132, S, 11); R('#6a372b', ox + 122, oy + 40, 11, 92); R('#5e3025', ox, oy + S - 14, S, 14); frame(ox, oy, '#75382d', '#4a231b'); band(ox, oy);
    ox = 0; oy = 0; wall(ox, oy, 0, '#cdc3ab'); R('#6b4c33', ox, oy, S, 22); doors(ox, oy, 60, '#7a5a3e', '#46301f', '#d2c9b3'); R('#6b4c33', ox, oy + 48, S, 11); R('#5e432d', ox, oy + S - 14, S, 14); frame(ox, oy, '#74533a', '#42301f');
    ox = S; R('#6f6a61', ox, oy, S, S);
    // 기단: 다듬은 돌 네 단(칸마다 어긋난 줄눈)
    for (let r = 0; r < 4; r++) for (let i = -1; i < 4; i++) {
      const w = 84, x = Mmax(0, i * w + (r % 2) * 40), e = Mmin(S, i * w + (r % 2) * 40 + w - 3), v = 122 + (r * 5 + i * 11 + 11) % 7 * 5;
      if (e > x) R(`rgb(${v},${v - 5},${v - 15})`, ox + x, oy + r * 64, e - x, 61);
    }
    // 초가: 황토벽(나무 기둥과 인방, 띠살 외짝 문 또는 봉창)과 제주 현무암 돌벽(막돌, 나무 널문)
    const stones = (x0, y0) => {
      R('#2f2d2b', x0, y0, S, S);
      for (let r = 0; r < 9; r++) for (let i = -1; i < 7; i++) {
        const k = (r * 37 + i * 53 + 90) % 17, x = Mmax(0, i * 40 + (r % 2) * 19 + k % 5), e = Mmin(S, i * 40 + (r % 2) * 19 + 36 + k % 7), v = 62 + k * 2.4;
        if (e > x) R(`rgb(${v + 3 | 0},${v | 0},${v - 3 | 0})`, x0 + x, y0 + r * 29 + k % 3, e - x, 25 + k % 3);
      }
    };
    const door = (x0, y0, w, wood, paper) => { R('#3d2b1d', x0 - 7, y0 - 7, w + 14, S - y0 % S + 7); R(wood, x0, y0, w, S - y0 % S - 8); if (paper) { R(paper, x0 + 7, y0 + 7, w - 14, 128); for (let i = 1; i < 8; i++) R(wood, x0 + 7 + i * (w - 14) / 8 - 1, y0 + 7, 3, 128); for (const y of [34, 40, 88, 94]) R(wood, x0 + 7, y0 + y, w - 14, 3); } else for (let i = 1; i < 5; i++) R('#4a3524', x0 + i * w / 5, y0, 2, S - y0 % S - 8); };
    for (const c of [0, 1]) {
      ox = S * (2 + c); wall(ox, S, 0, '#a08a69'); R('#5a4230', ox, S, S, 15); R('#5a4230', ox, S + 150, S, 9); R('#5a4230', ox, S, 11, S); R('#5a4230', ox + S - 11, S, 11, S);
      if (c) { R('#4a3524', ox + 92, S + 52, 74, 58); R('#d2c9b3', ox + 98, S + 58, 62, 46); for (let i = 1; i < 5; i++) R('#4a3524', ox + 98 + i * 12, S + 58, 3, 46); } else door(ox + 78, S + 44, 100, '#5f4a38', '#cfc6ad');
      stones(ox, 0); R('#4a3a2b', ox, 0, S, 13); if (!c) door(ox + 66, 42, 124, '#5a4a3b', null);
    }
  }
  // 줄인 three 셰이더(scripts/vite-glsl-minify.mjs)에서도 #include 이름은 그대로. vColor.r = (칸 + 0.5) / 8, 판 색으로는 쓰지 않음
  const swap = (s, name, b) => { const re = new RegExp('#include\\s*<' + name + '>'); if (!re.test(s)) throw new Error('precinct-walls shader: missing #include <' + name + '>'); return s.replace(re, () => b); };
  const patch = sh => {
    sh.fragmentShader = swap(swap(sh.fragmentShader, 'map_fragment', `{
  float c = floor(vColor.r * 8.0), g = floor(c * 0.25);
  vec2 q = clamp(vMapUv, 0.008, 0.992);
  diffuseColor *= texture2D(map, (vec2(mod(c, 2.0) + g * 2.0, floor(mod(c, 4.0) * 0.5)) + q) * vec2(0.25, 0.5));
}`), 'color_fragment', '');
  };
  const create = o => {
    let cv = null;
    try { cv = globalThis.document?.createElement('canvas'); if (cv) { cv.width = S * 4 * PX; cv.height = S * 2 * PX; const g = cv.getContext('2d'); if (g) { g.scale(PX, PX); draw(g); } } } catch { cv = null; }
    const tex = restCanvas(cv ? new THREE.CanvasTexture(cv) : null);
    if (tex) { tex.colorSpace = 'srgb'; tex.anisotropy = 4; }
    const mat = new THREE.MeshLambertMaterial({ map: tex });
    if (tex) { mat.onBeforeCompile = patch; mat.customProgramCacheKey = () => 'precinct-walls-2'; }
    const zones = zonesOf(o), isKr = ({ tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
    const near = ctx => { const keep = new Set(inTile(zones.filter(q => q.hall).map(q => [q.x, q.z, q]), ctx).map(c => c[2])); return zones.filter(q => keep.has(q)); };
    const api = createStreetProps({
      ...o, geometry: new THREE.PlaneGeometry(1, 1), material: mat, maxCount: MAX, radius: [520, 320], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { const hall = !isKr(ctx), Z = hall ? near(ctx) : zones.filter(q => !q.hall);
        return Z.length ? (yield* placeSteps({ ...ctx, zones: Z, hall })).map(it => ({ ...it, col: [(it.c + 0.5) / 8, 1, 1] })) : []; },
    });
    api.mesh.name = 'precinct-walls';
    return api;
  };
  return { zonesOf, placeSteps, place: o => run(placeSteps(o)), draw, patch, create };
}
