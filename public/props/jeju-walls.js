// [BLDG-D 91] 제주 현무암 돌담(밭담,집담) 골목: 제주시 원도심, 노형동, 성읍민속마을(public/props/jeju-data.js JEJU_TOWNS 원). 모두 절차적 추정(실측 아님:
//   OSM barrier=wall은 원도심 76줄뿐이고 돌담 표시 8줄이라 자리 근거로 못 씀)
// 골목: 런타임 길(ctx.roads) 중 등급 4 ~ 6, 폭 ≤ 6 m, 다리 아님, 토막 가운데가 구역 원 안이고 이 청크
// 돌담: 골목 양쪽 반폭 + 0.35 m에 STEP m 조각(두께 0.5, 높이 1.2 ~ 1.6 m, 현무암 3색) + 거친 윗단(조각 반 길이 상자 둘, 높이 ± 0.12 m 들쭉날쭉)
//   생략: 조각 양끝,가운데가 건물 안(0.3 m 둘레 포함)이거나 다른 길(등급 ≤ 6) 0.05 m 안, 담 뒤 0.8 / 1.5 m가 건물 안(건물 앞면이 골목에 닿음),
//     담 뒤 BEHIND m 안에 낮은 집(k 2, 지반 위 ≤ LOW_H m)이 없음(가게,높은 건물 앞,빈 터에는 담 없음), 해시 < GAP(올레 들머리,대문 틈), 이웃 조각 없이 홀로 선 조각
// 메시 1개(DC +1): 단위 상자(Lambert + instanceColor), 로컬 z축이 골목 방향. 돌 무늬는 셰이더(stones): 크기와 모양이 제각각인 막돌, 틈은 어둡게, 돌마다 밝기가 다름. 충돌체 없음. 지방 청크(manifest에 없는 청크)만
// 번들 밖 모듈(public/props, totalJS 밖): public/props/hanok-lanes.js create가 구역 원 가운데 NEAR_ON m 안에서 만들고 NEAR_OFF m 밖이면 해제
import { JEJU_TOWNS, BASALT } from './jeju-data.js';
export const STEP = 3, LOW_H = 9, BEHIND = [3, 6, 9], GAP = 0.12, NEAR_ON = 2000, NEAR_OFF = 3000;
// 현무암 쌓은 돌 무늬: 담을 따라가는 거리와 높이(m)로 돌을 나눔. 텍스처 없음. 멀면(한 점이 돌보다 크면) 평균색으로 흐려짐
export const stones = sh => {
  sh.vertexShader = 'varying vec3 vSt;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
  { vec3 sc = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)), q = (position + .5) * sc;
    vSt = vec3(abs(normal.z) > .5 ? q.x : q.z, abs(normal.y) > .5 ? q.x : q.y, fract(dot(instanceMatrix[3].xz, vec2(.137, .311))) * 64.); }`);
  sh.fragmentShader = 'varying vec3 vSt;\nfloat h1(vec2 p) { p = fract(p * vec2(.1031, .1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  { vec2 p = vSt.xy; float fw = max(fwidth(p.x), fwidth(p.y));
    // Rubble: every stone is the area nearest to its own middle, so no two have the same outline. The middle and the upper side catch the light.
    vec2 g = p / vec2(.31, .235) + vSt.z, b = floor(g), dc = vec2(0.); float d1 = 9., d2 = 9., a = 0.;
    if (fw < .2) for (int i = 0; i < 9; i++) { vec2 n = b + vec2(float(i % 3), float(i / 3)) - 1., o = n + .5 + .72 * (vec2(h1(n), h1(n.yx + 19.7)) - .5) - g; float d = dot(o, o); if (d < d1) { d2 = d1; d1 = d; dc = o; a = h1(n + 5.3); } else d2 = min(d2, d); }
    d1 = sqrt(d1); d2 = sqrt(d2); float gap = smoothstep(.03, .15, d2 - d1);
    float pit = h1(floor(vSt.xy * 55.)) * smoothstep(.02, .006, fw);
    float k = mix(.34, (1.5 + 1.5 * a) * (1.12 - .5 * d1 * d1 - .34 * dc.y) * (1. - .24 * pit), gap);
    diffuseColor.rgb *= mix(k, 2.1, smoothstep(.06, .2, fw)); }`);
};
export function make(L) {
  const { THREE, createStreetProps, pip, isBldg, run, mergeParts, hash } = L;
  const { max: Mmax, min: Mmin, hypot: Mhypot, floor: Mfloor, ceil: Mceil, atan2: Matan2 } = Math;
  const isKr = (o, { tx, tz }) => !!o.manifest?.chunks && !o.manifest.chunks[tx + ',' + tz];
  const zonesOf = O => JEJU_TOWNS.map(([id, la, lo, r]) => ({ id, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz, r }));
  // 반환 [{ x, y, z, yaw, s, col }], 기록 placeSteps.last = { lanes, walls, gaps, noHouse }
  function* placeSteps({ tx, tz, bAt, rd, H, roads = [], zones }) {
    const out = [], st = { lanes: 0, walls: 0, gaps: 0, noHouse: 0 }, x0 = tx * 500, z0 = tz * 500;
    if (!zones.some(q => q.x + q.r > x0 && q.x - q.r < x0 + 500 && q.z + q.r > z0 && q.z - q.r < z0 + 500)) { placeSteps.last = st; return out; }
    const inB = (x, z) => bAt(x, z).some(o => isBldg(o) && pip(x, z, o.pts));
    // 담 뒤 첫 건물이 낮은 집인가(BEHIND 점 차례로, 처음 든 건물로 판정)
    const houseBehind = (x, z, ex, ez) => {
      for (const d of BEHIND) {
        const px = x + ex * d, pz = z + ez * d, o = bAt(px, pz).find(q => isBldg(q) && pip(px, pz, q.pts));
        if (o) return o.k === 2 && o.top - H(px, pz) <= LOW_H;
      }
      return false;
    };
    let n = 0;
    for (const r of roads) {
      if (r.c < 4 || r.c > 6 || r.w > 6 || r.bridge || !(r.pts?.length > 1)) continue;
      const hw = r.w / 2;
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i], l = Mhypot(bx - ax, bz - az);
        if (l < 0.5) continue;
        const mx = (ax + bx) / 2, mz = (az + bz) / 2;
        if (Mfloor(mx / 500) !== tx || Mfloor(mz / 500) !== tz || !zones.some(q => Mhypot(mx - q.x, mz - q.z) < q.r)) continue;
        if (++n % 16 === 0) yield;
        st.lanes++;
        const ux = (bx - ax) / l, uz = (bz - az) / l, nx = -uz, nz = ux, yaw = Matan2(ux, uz), kw = Mceil(l / STEP);
        for (const sd of [1, -1]) {
          const d = hw + 0.35, ex = nx * sd, ez = nz * sd;
          let prev = -9, held = null; // 한 조각만 홀로 서는 담은 안 놓음: 옆 조각이 이어질 때 함께 내보냄
          for (let j = 0; j < kw; j++) {
            const own = [];
            const s0 = l * j / kw, s1 = l * (j + 1) / kw, sm = (s0 + s1) / 2, P = [s0 + 0.1, sm, s1 - 0.1].map(s => [ax + ux * s + ex * d, az + uz * s + ez * d]);
            if (!P.every(([x, z]) => !inB(x, z) && !inB(x + ex * 0.3, z + ez * 0.3) && !inB(x - ex * 0.3, z - ez * 0.3) && !rd(x, z, 0.05, 6))) continue;
            const [cx, cz] = P[1];
            if (inB(cx + ex * 0.8, cz + ez * 0.8) || inB(cx + ex * 1.5, cz + ez * 1.5)) continue;
            if (hash(cx * 0.83 + 1, cz * 0.67 - 2) < GAP) { st.gaps++; continue; }
            if (!houseBehind(cx, cz, ex, ez)) { st.noHouse++; continue; }
            const lo = Mmin(...P.map(([x, z]) => H(x, z))), len = s1 - s0, hh = 1.2 + 0.4 * hash(cx * 1.9, cz * 1.3), k = Mfloor(hash(cz * 0.9, cx * 1.1) * 3) % 3;
            own.push({ x: cx, y: lo - 0.2 + (hh - 0.12 + 0.2) / 2, z: cz, yaw, s: [0.5, hh - 0.12 + 0.2, len + 0.02], col: BASALT[k] });
            // 거친 윗단: 반 조각 둘, 높이,두께 들쭉날쭉
            for (const e of [-1, 1]) {
              const th = 0.18 + 0.12 * hash(cx * 2.3 + e, cz * 1.7), ox = ux * e * len / 4, oz = uz * e * len / 4;
              own.push({ x: cx + ox, y: lo + hh - 0.12 + th / 2, z: cz + oz, yaw, s: [0.42, th, len / 2 - 0.08], col: BASALT[(k + 1 + (e > 0)) % 3] });
            }
            if (prev === j - 1) { if (held) { out.push(...held); st.walls++; held = null; } out.push(...own); st.walls++; } else held = own;
            prev = j;
          }
        }
      }
    }
    placeSteps.last = st;
    return out;
  }
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), CC = new THREE.Color();
    const zones = o.manifest?.origin ? zonesOf(o.manifest.origin) : [];
    const material = new THREE.MeshLambertMaterial({ vertexColors: true });
    material.onBeforeCompile = stones; material.customProgramCacheKey = () => 'jeju-walls-stones';
    const api = createStreetProps({
      ...o, material, geometry: mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), maxCount: 12000, radius: [450, 280], move: 60, target: 'coll', col: true,
      compute: function* (ctx) { return isKr(o, ctx) ? yield* placeSteps({ ...ctx, zones }) : []; },
      write: (it, i, m) => { m.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q.setFromAxisAngle(UP, it.yaw), S.set(...it.s))); m.setColorAt(i, CC.setRGB(...it.col)); },
    });
    api.mesh.name = 'jeju-walls';
    return api;
  };
  return { zonesOf, placeSteps, place: o => run(placeSteps(o)), create };
}
