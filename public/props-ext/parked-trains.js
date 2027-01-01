// 서울 차량기지 유치선에 세워 둔 전동차(번들 밖, railways.js가 선로를 만들 때 함께 놓는다). 보이는 기지마다 그리기 1번, 한 량 약 110 삼각형.
// 자리와 량 수: 위성사진에서 열차가 서 있는 선로를 눈으로 읽어 게임 선로에 맞췄다. 사진 찍힌 날의 모습이며 실제 입출고 시각은 따르지 않는다(추정).
// 노선 색은 그 기지를 쓰는 노선의 색(구로와 이문은 1호선으로 둔 추정). 차체 치수는 train-models.js 전동차와 같고 문, 창, 지붕 장치는 단순화한 추정. 상표와 글자 없음.
// 수색에는 붉은 간선 전동차와 흰 객차가 선다(길이로 센 23.5 m 차, 창과 문은 추정). 용산은 아직 비어 있다. 운행하는 열차 수와는 관계없다.
export const PARKED = [
  // trains: [첫 량 가운데 x, z, 나아가는 방향 x, z, 량 수]
  // 구로
  { line: 0x0052a4, trains: [[-8858, 7846.6, -0.013, 1, 10], [-8853.5, 7846.5, -0.013, 1, 10], [-8840.1, 7846.5, -0.013, 1, 10], [-8827.1, 7933.2, 0.064, 0.998, 4], [-8819.9, 7829.2, 0.018, 1, 10], [-8815.6, 7829.2, 0.036, 0.999, 10], [-8780.5, 7839.7, 0.051, 0.999, 10], [-8742.5, 7846.4, 0.077, 0.997, 10], [-8739, 7834, 0.064, 0.998, 10], [-8727.6, 7862.3, 0.083, 0.997, 6]] },
  // 천왕
  { line: 0x747f00, trains: [[-11942.9, 10176.4, -0.312, 0.95, 8], [-11929.9, 10176.4, -0.156, 0.988, 8], [-11912.8, 10179.6, -0.162, 0.987, 8], [-11900.7, 10184.8, -0.145, 0.989, 8], [-11891.4, 10185.4, -0.154, 0.988, 8], [-11907, 10358.4, -0.038, 0.999, 8], [-11898.7, 10358.4, -0.026, 1, 8], [-11894.4, 10358.4, -0.038, 0.999, 8], [-11856.8, 10146.1, 0.328, 0.945, 8]] },
  // 고덕
  { line: 0x996cac, trains: [[16419.8, -505.3, 0.757, 0.654, 8], [16413.9, -498.7, 0.756, 0.655, 8], [16405.4, -488.2, 0.756, 0.655, 8], [16375, -482.9, 0.75, 0.661, 7], [16369.2, -476.9, 0.745, 0.667, 7], [16557.8, -432.2, 0.569, 0.822, 8], [16611.2, -389.9, 0.563, 0.826, 8], [16589.3, -315.8, 0.821, 0.571, 8]] },
  // 방화
  { line: 0x996cac, trains: [[-16511.4, -1325.3, 0.756, -0.655, 6], [-16504.7, -1319.7, 0.757, -0.653, 6], [-16454.1, -1322.6, 0.757, -0.654, 6], [-16354.6, -1341.7, 0.939, -0.343, 6], [-16489.7, -1252.2, 0.977, -0.213, 6], [-16459, -1249.7, 0.977, -0.213, 6], [-16453.5, -1242.3, 0.979, -0.206, 6], [-16353.2, -1256.8, 0.976, -0.218, 6], [-16351.2, -1249, 0.968, -0.252, 6], [-16429, -1228.5, 0.994, -0.106, 6], [-16420.4, -1220, 0.998, -0.062, 6]] },
  // 수서
  { line: 0xef7c1c, trains: [[11782, 9605, 0.462, 0.887, 10], [11787.9, 9605.6, 0.473, 0.881, 10], [11807.3, 9624.2, 0.473, 0.881, 10], [11832.7, 9607.7, 0.457, 0.889, 10]] },
  // 지축: 두 편성은 게임 선로가 사진보다 짧아 14 m와 28 m 남동쪽에 선다
  { line: 0xef7c1c, trains: [[-6658, -9457.8, 0.75, 0.661, 10], [-6682.5, -9472.3, 0.75, 0.661, 10], [-6685.2, -9469.2, 0.744, 0.668, 10], [-6688.2, -9465.8, 0.756, 0.655, 10], [-6691.2, -9462.3, 0.75, 0.661, 10], [-6694.5, -9458.6, 0.757, 0.654, 10], [-6693.6, -9453.5, 0.75, 0.661, 10], [-6696.4, -9450.3, 0.75, 0.661, 10], [-6644.3, -9468.9, 0.749, 0.662, 10], [-6593.7, -9441.7, 0.75, 0.661, 10], [-6579, -9437.1, 0.756, 0.655, 10], [-6576.6, -9439.9, 0.756, 0.655, 10], [-6561.6, -9447.9, 0.761, 0.649, 10]] },
  // 도봉(7호선)
  { line: 0x747f00, trains: [[6654.4, -15249.5, 0.422, -0.906, 8], [6658.2, -15247.7, 0.431, -0.902, 8], [6662, -15246, 0.422, -0.906, 8], [6779.8, -15227.5, 0.423, -0.906, 8], [6795.3, -15215.8, 0.435, -0.901, 8], [6795.8, -15206.7, 0.431, -0.902, 8]] },
  // 신내
  { line: 0xcd7c2f, trains: [[11409.7, -5097.8, 1, 0.013, 8], [11358.3, -5026.4, 0.927, 0.376, 8]] },
  // 이문
  { line: 0x0052a4, trains: [[7960, -4867.3, 0.273, 0.962, 10], [7981, -4708.6, 0.043, 0.999, 8]] },
  // 수색: look 1 붉은 간선 전동차, 2 흰 객차(운전실 없음)
  { line: 0xa01c20, look: 1, pitch: 23.5, trains: [[-7785, -1907, 0.762, 0.648, 4], [-7766.4, -1905, 0.789, 0.615, 6], [-7697.6, -1833.9, 0.768, 0.64, 6]] },
  { line: 0x3a4a66, look: 2, pitch: 23.5, trains: [[-7708.4, -1837.1, 0.763, 0.647, 6], [-7714.4, -1821.2, 0.763, 0.647, 5]] },
];
export const PITCH = 20, HEAD = .47; // 한 량 간격 m, 선로 자료 높이에서 레일 윗면까지 m
const HALF = 9.75, RANGE = 1500;

// 선로를 따라 2 m씩 나아가며 한 량마다 자리를 잡는다. grid: railways.js의 20 m 칸 선로 조각 [x, z, y, dx, dz, dy, 길이, 다리]
export function onRail(grid, x, z, ux, uz, reach) {
  let best = null, far = reach;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const [ax, az, ay, dx, dz, dy, l] of grid.get((Math.floor(x / 20) + i) + ',' + (Math.floor(z / 20) + j)) || []) {
    const along = (dx * ux + dz * uz) / l;
    if (Math.abs(along) < .95) continue;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (l * l))), px = ax + dx * t, pz = az + dz * t, d = Math.hypot(px - x, pz - z);
    if (d < far) { far = d; const s = Math.sign(along) / l; best = [px, pz, ay + dy * t, dx * s, dz * s, dy * s]; }
  }
  return best;
}
export function placeTrain(grid, [x, z, ux, uz, n], pitch = PITCH) {
  const cars = [], steps = Math.round(pitch / 2), step = pitch / steps;
  for (let p = onRail(grid, x, z, ux, uz, 2); p; ) {
    cars.push(p);
    if (cars.length === n) return cars;
    for (let k = 0; k < steps && p; k++) p = onRail(grid, p[0] + p[3] * step, p[1] + p[4] * step, p[3], p[4], .6);
  }
  return null; // 선로가 아직 다 오지 않았거나 끊겨 있으면 놓지 않는다
}

// 한 량: 레일 윗면이 y 0, 앞이 +z. aK: 0 차체, 1 밑과 대차, 2 지붕 장치, 3 앞 통로, 4 뒤 통로(운전실 쪽은 셰이더가 접는다)
function carShape(T) {
  const P = [], N = [], K = [], I = [];
  const quad = (v, n, k) => { const o = P.length / 3; v.forEach((p, i) => { P.push(...p); N.push(...(n[0].length ? n[i] : n)); K.push(k); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x, y0, y1, z0, z1, k, sides = 'xzy') => {
    if (sides.includes('x')) for (const s of [-1, 1]) quad([[y0, s * z1], [y0, s * z0], [y1, s * z0], [y1, s * z1]].map(p => [s * x, p[0], s < 0 ? z0 + z1 + p[1] : p[1]]), [s, 0, 0], k);
    if (sides.includes('z')) for (const s of [-1, 1]) quad([[-s * x, y0], [s * x, y0], [s * x, y1], [-s * x, y1]].map(p => [p[0], p[1], s < 0 ? z0 : z1]), [0, 0, s], k);
    if (sides.includes('y')) quad([[-x, y1, z1], [x, y1, z1], [x, y1, z0], [-x, y1, z0]], [0, 1, 0], k);
  };
  // 단면(오른쪽 아래에서 지붕을 넘어 왼쪽 아래로)
  const half = [[1.42, .98], [1.56, 1.22], [1.55, 3.02], [1.33, 3.5], [.78, 3.74]], S = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
  const nr = S.slice(1).map((b, i) => { const a = S[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; });
  const mid = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l, 0]; };
  for (let i = 0; i < nr.length; i++) {
    const a = i > 2 && i < nr.length - 2 ? mid(nr[i - 1], nr[i]) : nr[i], b = i > 1 && i < nr.length - 3 ? mid(nr[i], nr[i + 1]) : nr[i]; // 지붕 곡면만 부드럽게
    quad([[...S[i], HALF], [...S[i], -HALF], [...S[i + 1], -HALF], [...S[i + 1], HALF]], [a, a, b, b], 0);
  }
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { // 앞뒤 면: 위아래로 자른 사다리꼴
    const [x0, y0] = half[i], [x1, y1] = half[i + 1];
    quad([[-s * x0, y0, s * HALF], [s * x0, y0, s * HALF], [s * x1, y1, s * HALF], [-s * x1, y1, s * HALF]], [0, 0, s], 0);
  }
  box(1.3, .42, 1, -4.6, 4.6, 1, 'xz');
  for (const z of [-6.55, 6.55]) box(1.12, .06, .95, z - 1.55, z + 1.55, 1, 'xz');
  for (const z of [-5.1, 5.1]) box(.92, 3.6, 4.02, z - 1.7, z + 1.7, 2);
  box(.62, 1.05, 3.1, HALF - .02, 10, 3, 'xy'); box(.62, 1.05, 3.1, -10, .02 - HALF, 4, 'xy');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 1)); g.setIndex(I);
  return g;
}

function carPaint(T) {
  const m = new T.MeshStandardMaterial({ roughness: .5, metalness: .25 });
  m.onBeforeCompile = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK;\nattribute float iCab;\nvarying float vK;\nvarying float vCab;\nvarying float vLook;\nvarying vec3 vO;\nvarying vec3 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLook = floor((iCab + 1.5) / 4.); vCab = vLook > 1.5 ? 0. : iCab - vLook * 4.; vK = aK; vO = position; vQ = normal;\nif ((aK == 3. && vCab > .5) || (aK == 4. && vCab < -.5) || (aK == 2. && vLook > .5)) transformed = vec3(0., 2., 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK; varying float vCab; varying float vLook; varying vec3 vO; varying vec3 vQ;
float pcGloss;
float pcBox(vec2 p, vec2 c, vec2 h, float r) { vec2 d = abs(p - c) - h + r; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r, w = max(fwidth(s), 1e-4); return clamp(.5 - s / w, 0., 1.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 line = diffuseColor.rgb, steel = vec3(.41, .43, .44), glass = vec3(.018, .024, .03), c = steel;
  pcGloss = 0.;
  if (vK > 2.5) c = vec3(.05);
  else if (vK > 1.5) c = vec3(.33, .34, .34) * (vQ.y > .5 ? 1. - .45 * pcBox(vec2(abs(vO.x), abs(abs(vO.z) - 5.1)), vec2(0., .8), vec2(.55, .55), .5) : .8);
  else if (vK > .5) c = vec3(.045, .046, .05);
  else if (abs(vQ.z) > .7) {
    if (vCab * vQ.z > .5) { // 운전실
      vec2 p = vec2(abs(vO.x), vO.y);
      c = mix(vLook > .5 ? line : steel, vLook > .5 ? vec3(.5) : line, pcBox(p, vec2(0., 1.62), vec2(1.7, .2), .01));
      float g = pcBox(p, vec2(0., 2.55), vec2(1.3, .62), .12); c = mix(c, glass, g); pcGloss = g;
      c = mix(c, vec3(.8, .8, .74), pcBox(p, vec2(1.05, 1.62), vec2(.2, .09), .05));
    } else c = vec3(.07); // 옆 차에 가려 늘 그늘
  } else if (vO.y > 3.1 && abs(vQ.x) < .93) c = vLook > 1.5 ? vec3(.46, .45, .43) : vLook > .5 ? line * .8 : vec3(.28, .29, .29) * (1. - .16 * smoothstep(.5, .9, vQ.y)); // 지붕
  else if (vLook > .5) {
    // 간선 차: 양 끝 문, 이어진 창 띠
    float red = 2. - vLook, az = abs(vO.z);
    c = mix(vec3(.47, .47, .46), line, max(red, pcBox(vec2(0., vO.y), vec2(0., 1.5), vec2(9., .14), .01)));
    float band = pcBox(vec2(az, vO.y), vec2(0., 2.4), vec2(7.7, .46), .08), post = 1. - pcBox(vec2(abs(fract(vO.z / 1.7) - .5) * 1.7, 0.), vec2(0.), vec2(.72, 9.), .01) * step(az, 7.7);
    float g = band * (1. - post * (1. - red)); // 붉은 차는 한 줄로 이어진 창
    c = mix(c, glass, g);
    float door = pcBox(vec2(az, vO.y), vec2(8.75, 2.05), vec2(.42, 1.), .04), dg = pcBox(vec2(az, vO.y), vec2(8.75, 2.45), vec2(.22, .4), .06);
    c = mix(mix(c, vec3(.36), door), glass, dg); pcGloss = max(g, dg);
  } else {
    // 옆면: 한쪽 문 네 짝, 그 사이 창
    float z = vO.z, d = z - (floor(z / 4.9) + .5) * 4.9, ad = abs(d), e = abs(z) < 9.8 ? 1. : 0.;
    float w = z - floor(z / 4.9 + .5) * 4.9;
    c = mix(c, line, max(pcBox(vec2(0., vO.y), vec2(0., 1.74), vec2(9., .09), .01), pcBox(vec2(0., vO.y), vec2(0., 3.0), vec2(9., .07), .01)));
    float door = e * pcBox(vec2(ad, vO.y), vec2(0., 2.02), vec2(.67, .92), .03);
    c = mix(c, steel * 1.12, door);
    c *= 1. - .75 * door * (1. - smoothstep(.008, .03 + fwidth(d), ad));
    float g = max(e * pcBox(vec2(ad, vO.y), vec2(.33, 2.42), vec2(.2, .4), .06), pcBox(vec2(abs(z) > 8.2 ? 9. : abs(w), vO.y), vec2(0., 2.4), vec2(1.3, .42), .08));
    c = mix(c, glass, g); pcGloss = g;
  }
  diffuseColor.rgb = c;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vK > .5 ? .85 : mix(roughnessFactor, .12, pcGloss);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nif (vK > .5 || pcGloss > .5) metalnessFactor = 0.;');
  };
  m.customProgramCacheKey = () => 'parked-trains';
  return m;
}

export function createParkedTrains(T, scene) {
  let geo = null, mat = null, mesh = null, solids = [];
  const collider = () => globalThis.__game?.streamer?.collider;
  function clear() {
    if (mesh) { mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose(); mesh = null; }
    const ex = collider()?.extra;
    if (ex && solids.length) { const old = new Set(solids); let n = 0; for (const e of ex) if (!old.has(e)) ex[n++] = e; ex.length = n; }
    solids = [];
  }
  return {
    get mesh() { return mesh; },
    // 만드는 중인 새 선로에서 자리를 미리 잡는다(railways.js 생성기 안, 조각마다 쉰다)
    *plan(grid, px, pz, tick) {
      const cars = [];
      for (const yard of PARKED) for (const t of yard.trains) {
        if (Math.hypot(t[0] - px, t[1] - pz) > RANGE) continue;
        if (tick()) yield;
        const p = placeTrain(grid, t, yard.pitch);
        p?.forEach((c, i) => cars.push([c, i === 0 ? -1 : i === p.length - 1 ? 1 : 0, yard]));
      }
      return cars;
    },
    show(cars) {
      clear();
      if (!cars?.length) return;
      geo ||= carShape(T); mat ||= carPaint(T);
      const g = geo.clone(), cab = new Float32Array(cars.length), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), one = new T.Vector3(1, 1, 1), col = new T.Color();
      mesh = new T.InstancedMesh(g, mat, cars.length); mesh.name = 'parked-trains'; mesh.castShadow = mesh.receiveShadow = true;
      cars.forEach(([[x, z, y, ux, uz, uy], end, { line, look = 0, pitch = PITCH }], i) => {
        e.set(-Math.atan(uy), Math.atan2(ux, uz), 0); q.setFromEuler(e);
        mesh.setMatrixAt(i, m4.compose(v.set(x, y + HEAD, z), q, one.set(1, 1, pitch / PITCH))); mesh.setColorAt(i, col.setHex(line)); cab[i] = look * 4 + end;
        const pts = new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([a, b]) => [x + uz * a * 1.56 + ux * b * pitch / 2, z - ux * a * 1.56 + uz * b * pitch / 2]));
        const X = [0, 2, 4, 6].map(k => pts[k]), Z = [1, 3, 5, 7].map(k => pts[k]);
        solids.push({ pts, x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), y: y + HEAD, top: y + HEAD + 3.8 });
      });
      // 게임의 THREE에는 InstancedBufferAttribute가 없어 보통 속성에 표시를 단다
      const a = new T.BufferAttribute(cab, 1); a.isInstancedBufferAttribute = true; a.meshPerAttribute = 1; g.setAttribute('iCab', a);
      mesh.computeBoundingSphere(); scene.add(mesh);
      const C = collider(); if (C?.addExtra) C.addExtra(solids); else C?.extra?.push(...solids);
    },
    dispose() { clear(); geo?.dispose(); mat?.dispose(); geo = mat = null; },
  };
}
