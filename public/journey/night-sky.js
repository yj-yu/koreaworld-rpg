// 지방 밤하늘: 맑은 밤, 서울과 광역시 도심에서 먼 곳(시골 청크)에서 별과 은하수 띠. 외부 그림 없이 셰이더로만 그림(새 셰이더, 다른 재질을 고치지 않음)
// 카메라를 따라가는 큰 공(반경 DOME_R, 카메라 먼 면 24 km 안) 하나, 투명 더하기, 깊이 쓰기 없음(산,건물이 가림). 밝기가 0 이면 보이지 않음(그리기 0)
// 밝기 = 밤(env.tod) x 맑음(날씨: 맑음 1, 바람 .9, 연무 .35, 비,눈 0, 흐림 uOvc 만큼 줄임) x 어둠(1 - 빛 공해)
// 빛 공해: 서울 시청 둘레 18 km 안 1, 35 km 에서 0 / 광역시 중심 5 km 안 1, 14 km 에서 0 / 다른 시군 중심 1.5 km 안 .55, 5 km 에서 0. 가장 큰 값
// A/B(gpu-a): __game.nightSky.setEnabled(false|true), 미리 보기 __game.nightSky.preview(0..1)(조건 무시, null 이면 해제)
export const DOME_R = 2e4, FADE_S = 2.5, STATE_MS = 500;
export const CLARITY = { clear: 1, wind: 0.9, haze: 0.35, rain: 0, snow: 0 };
export const LP = { seoul: [18e3, 35e3, 1], metro: [5e3, 14e3, 1], town: [1.5e3, 5e3, 0.55] };
export const SEOUL_LL = [37.5665, 126.978];
// 은하수 띠의 극(띠 평면의 법선, 월드 y 위). 놀이용 고정 방향: 띠가 남동,북서로 하늘을 비스듬히 가로지름
export const BAND_POLE = [0.45, 0.62, -0.64];

const ramp = (d, [r0, r1, k]) => (d <= r0 ? k : d >= r1 ? 0 : k * (1 - (d - r0) / (r1 - r0)));
export function lightPollution(x, z, sources) {
  let lp = 0;
  for (const s of sources) { const v = ramp(Math.hypot(x - s.x, z - s.z), LP[s.kind]); if (v > lp) lp = v; }
  return lp;
}
// sources: CITY_DATA 도시(광역시는 metro, 나머지 town)와 서울
export function lightSources(cities, toXZ, projected) {
  const out = [{ kind: 'seoul', name: '서울', ...xz(toXZ, SEOUL_LL[0], SEOUL_LL[1]) }];
  for (let i = 0; i < (cities?.length ?? 0); i++) {
    const c = cities[i];
    if (!Number.isFinite(c.lat) || !Number.isFinite(c.lon)) continue;
    const [x, z] = toXZ(c.lat, c.lon);
    const point = { kind: /광역시$/.test(c.full || '') ? 'metro' : 'town', name:c.name, x, z };
    if (projected) point.city = projected[i];
    out.push(point);
  }
  return out;
}
// A single projection serves the night sky, meteors and photo captions.
// Seoul is a light source only. Preserve the city order for equal distances.
export function nearestCitySource(sources, x, z) {
  let index = -1, min = Infinity;
  for (let i = 1; i < sources.length; i++) {
    const p = sources[i];
    const d = (p.x - x) ** 2 + (p.z - z) ** 2;
    if (d < min) { index = i; min = d; }
  }
  return sources[index];
}
const xz = (toXZ, la, lo) => { const [x, z] = toXZ(la, lo); return { x, z }; };
export function skyAmount({ tod, weather, ovc = 0, x, z, sources }) {
  const night = tod === 'night' ? 1 : 0, clarity = (CLARITY[weather] ?? 1) * (1 - Math.min(1, Math.max(0, +ovc || 0)));
  const dark = 1 - lightPollution(x, z, sources);
  return { night, clarity, dark, amt: night * clarity * dark };
}

export const VERT = `varying vec3 vDir;
void main() {
  vDir = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;
// 별: 방향을 두 크기 격자로 나눠 칸마다 해시로 별 하나(있으면), 칸 안 임의 자리, 거리로 부드러운 점, 반짝임. 은하수: 띠 극과의 각도로 가우스 띠 x 값 잡음(fbm), 가운데 먼지 골
export const FRAG = `uniform float uAmt, uTime;
uniform vec3 uPole;
varying vec3 vDir;
float h13(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float vnoise(vec3 p) {
  vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h13(i), h13(i + vec3(1, 0, 0)), f.x), mix(h13(i + vec3(0, 1, 0)), h13(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h13(i + vec3(0, 0, 1)), h13(i + vec3(1, 0, 1)), f.x), mix(h13(i + vec3(0, 1, 1)), h13(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
float fbm(vec3 p) { float s = 0.0, a = 0.5; for (int i = 0; i < 4; i++) { s += a * vnoise(p); p *= 2.03; a *= 0.5; } return s; }
float starLayer(vec3 d, float k, float keep, float size) {
  vec3 q = d * k, c = floor(q), r = h33(c);
  if (r.x > keep) return 0.0;
  vec3 sp = c + 0.2 + 0.6 * h33(c + 17.0);
  float dist = length(q - sp), tw = 0.75 + 0.25 * sin(uTime * (1.5 + 3.0 * r.y) + r.z * 40.0);
  return (1.0 - smoothstep(0.0, size, dist)) * (0.35 + 0.65 * r.z * r.z) * tw;
}
void main() {
  vec3 d = normalize(vDir);
  float up = smoothstep(0.0, 0.18, d.y);
  if (up <= 0.0 || uAmt <= 0.0) discard;
  float b = dot(d, normalize(uPole)), band = exp(-b * b / 0.028);
  float n = fbm(d * 6.0 + 3.1), dust = smoothstep(0.55, 0.75, fbm(d * 11.0 + 7.7)) * exp(-b * b / 0.0035);
  float mw = band * (0.35 + 0.9 * n) * (1.0 - 0.75 * dust);
  float st = starLayer(d, 90.0, 0.10, 0.22) * 1.6 + starLayer(d, 260.0, 0.22 + 0.25 * band, 0.30) * (0.55 + 0.6 * band);
  vec3 col = vec3(0.80, 0.86, 1.0) * st + mix(vec3(0.32, 0.36, 0.52), vec3(0.62, 0.58, 0.52), n) * mw * 0.16;
  gl_FragColor = vec4(col * uAmt * up, 1.0);
}`;

// THREE, scene: 게임, G: env.tod, weather.mode, st.pos, cities: CITY_DATA.cities, toXZ
// 게임이 주는 THREE 는 src/three-ns.js 의 골라 낸 이름들이라 BackSide 가 없음(shots-1212-o: side 가 FrontSide 로 떨어져 공이 스스로 가려져 별 없음).
// three 의 BackSide 값은 1. 있으면 그것, 없으면 1
export const BACK_SIDE = 1;
export function createNightSky({ THREE, scene, G, cities, toXZ, sources = lightSources(cities, toXZ), now = () => performance.now() }) {
  const uni = { uAmt: { value: 0 }, uTime: { value: 0 }, uPole: { value: new THREE.Vector3(...BAND_POLE) } };
  const mat = new THREE.ShaderMaterial({ name: 'journey-night-sky', uniforms: uni, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.BackSide ?? BACK_SIDE, fog: false, toneMapped: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(DOME_R, 48, 24), mat);
  mesh.name = 'journey-night-sky'; mesh.frustumCulled = false; mesh.renderOrder = -1; mesh.visible = false;
  let enabled = true, preview = null, target = 0, cur = 0, lastS = -1e9, lastT = null, state = null;
  const ovcOf = () => { const s = scene.children.find(o => o.material?.uniforms?.uOvc); return s ? s.material.uniforms.uOvc.value : 0; };
  // 프레임마다 한 번(보이지 않으면 onBeforeRender 가 불리지 않으므로 city-discovery 의 requestAnimationFrame 고리에서 부름)
  function update(cam) {
    const t = now();
    if (t - lastS >= STATE_MS) {
      lastS = t;
      const p = G?.st?.pos || { x: 0, z: 0 };
      state = skyAmount({ tod: G?.env?.tod, weather: G?.weather?.mode, ovc: ovcOf(), x: p.x, z: p.z, sources });
      target = !enabled ? 0 : preview != null ? preview : state.amt;
    }
    const dt = lastT == null ? 0 : Math.min(0.25, (t - lastT) / 1000); lastT = t;
    cur += (target - cur) * Math.min(1, dt / FADE_S * 3);
    if (Math.abs(target - cur) < 1e-3) cur = target;
    uni.uAmt.value = cur; uni.uTime.value = (t / 1000) % 1e4;
    mesh.visible = cur > 0.004;
    if (cam && mesh.visible) mesh.position.copy(cam.position);
    return cur;
  }
  scene.add(mesh);
  return {
    mesh, material: mat, sources, update,
    setEnabled(on) { enabled = !!on; lastS = -1e9; return enabled; },
    preview(v) { preview = v == null ? null : Math.min(1, Math.max(0, +v)); lastS = -1e9; return preview; },
    get enabled() { return enabled; }, get amount() { return cur; }, get state() { return state; },
    dispose() { scene.remove(mesh); mesh.geometry.dispose(); mat.dispose(); },
  };
}
