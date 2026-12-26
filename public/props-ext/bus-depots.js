// 서울 버스 차고지 열 곳(양천, 은평, 송파, 중랑, 진관, 강동 공영차고지와 우이동, 월계동, 난곡, 도봉동)에 세워 둔 시내버스와 충전 지붕(번들 밖, sign-extras.js가 부른다).
// 자리와 색: public/data/bus-depots.json (위성사진에서 눈으로 읽은 추정, 사진 찍힌 날의 모습). 실제 배차와 시간에 따른 드나듦은 따르지 않는다.
// 마당 바닥은 scripts/paint-bus-depots.mjs가 지형 칸에 아스팔트로 칠한다. 운행하는 버스 수와는 관계없다.
// 그리기: 보이는 차고지 하나에 인스턴스 메시 1번. 버스 한 대 약 80 삼각형이고 창, 문, 바퀴는 셰이더가 그린다. 지붕과 기둥은 같은 메시의 상자 부분만 쓴다.
// 차 치수(11 x 2.5 x 3.3 m)는 저상 시내버스 일반 크기, 문과 창 배치는 단순화한 추정. 상표, 노선 번호, 글자 없음.
import { every } from './season-tick.js';
export const COLORS = { g: 0x4b8a52, b: 0x3b629c, r: 0xb24a34, w: 0xd6d7d3 };
export const LEN = 11, HALF_W = 1.25;
const RANGE = 900, HL = LEN / 2, WHEELS = [2.75, -2.9];

// aK: 0 차체, 1 지붕 장치, 2 거울, 3 상자(지붕판과 기둥, 버스에서는 접힌다), 4 바닥 주차선
export function busShape(T) {
  const P = [], N = [], K = [], I = [];
  const quad = (v, n, k) => { const o = P.length / 3; v.forEach((p, i) => { P.push(...p); N.push(...(n[0].length ? n[i] : n)); K.push(k); }); I.push(o, o + 1, o + 2, o, o + 2, o + 3); };
  const box = (x0, x1, y0, y1, z0, z1, k, sides = 'xzy') => {
    if (sides.includes('x')) { quad([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], [1, 0, 0], k); quad([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], [-1, 0, 0], k); }
    if (sides.includes('z')) { quad([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], [0, 0, 1], k); quad([[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], [0, 0, -1], k); }
    if (sides.includes('y')) quad([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], [0, 1, 0], k);
    if (sides.includes('b')) quad([[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], [0, -1, 0], k);
  };
  // 옆 단면(오른쪽 아래에서 지붕을 넘어 왼쪽 아래로), 앞뒤 끝은 위로 갈수록 조금 눕는다
  const half = [[1.2, .3], [HALF_W, .8], [1.22, 2.7], [1.02, 3]], S = [...half, ...half.map(([x, y]) => [-x, y]).reverse()];
  const rake = y => HL - (y > 1.1 ? (y - 1.1) * .13 : 0), back = y => -HL + (y > 1.6 ? (y - 1.6) * .05 : 0);
  const nr = S.slice(1).map((b, i) => { const a = S[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]; });
  const mid = (a, b) => { const x = a[0] + b[0], y = a[1] + b[1], l = Math.hypot(x, y); return [x / l, y / l, 0]; };
  nr.forEach((n, i) => {
    const a = S[i], b = S[i + 1], na = i > 1 && i < 5 ? mid(nr[i - 1], n) : n, nb = i > 0 && i < 5 ? mid(n, nr[i + 1] || n) : n;
    quad([[...a, rake(a[1])], [...a, back(a[1])], [...b, back(b[1])], [...b, rake(b[1])]], [na, na, nb, nb], 0);
  });
  for (let i = 0; i < 3; i++) {
    const [x0, y0] = half[i], [x1, y1] = half[i + 1];
    quad([[-x0, y0, rake(y0)], [x0, y0, rake(y0)], [x1, y1, rake(y1)], [-x1, y1, rake(y1)]], [0, i ? .13 : 0, 1], 0);
    quad([[x0, y0, back(y0)], [-x0, y0, back(y0)], [-x1, y1, back(y1)], [x1, y1, back(y1)]], [0, 0, -1], 0);
  }
  box(-.85, .85, 2.9, 3.27, -.9, 1.7, 1); box(-.95, .95, 2.9, 3.22, -4.6, -2.3, 1);
  for (const s of [-1, 1]) box(s > 0 ? 1.27 : -1.45, s > 0 ? 1.45 : -1.27, 1.75, 2.25, HL - .02, HL + .1, 2, 'xz');
  for (const s of [-1, 1]) for (const z of WHEELS) quad([[s * 1.19, 0, z + s * .16], [s * 1.19, 0, z - s * .16], [s * 1.19, .32, z - s * .45], [s * 1.19, .32, z + s * .45]], [s, 0, 0], 2); // 차체 밑으로 나온 타이어
  // 칸을 나누는 흰 선. 옆 차와 붙은 줄에서는 두 선이 겹쳐 한 줄로 보인다. 폭과 길이는 추정
  for (const s of [-1, 1]) quad([[s * 1.72 - .07, .04, HL + .4], [s * 1.72 + .07, .04, HL + .4], [s * 1.72 + .07, .04, -HL - .4], [s * 1.72 - .07, .04, -HL - .4]], [0, 1, 0], 4);
  box(-.5, .5, 0, 1, -.5, .5, 3, 'xzyb');
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('aK', new T.Float32BufferAttribute(K, 1)); g.setIndex(I);
  return g;
}

function busPaint(T) {
  const m = new T.MeshStandardMaterial({ roughness: .42, metalness: .05 });
  m.onBeforeCompile = s => {
    // iBox: 0 버스, 1 기둥, 그 위는 지붕판의 길이 m
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aK;\nattribute float iBox;\nvarying float vK;\nvarying float vL;\nvarying vec3 vO;\nvarying vec3 vQ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvK = aK; vL = iBox; vO = position; vQ = normal;\nif ((aK > 2.5 && aK < 3.5) != (iBox > .5)) transformed = vec3(0., .5, 0.);');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vK; varying float vL; varying vec3 vO; varying vec3 vQ;
float bdGloss;
float bdBox(vec2 p, vec2 c, vec2 h, float r) { vec2 d = abs(p - c) - h + r; float s = length(max(d, 0.)) + min(max(d.x, d.y), 0.) - r, w = max(fwidth(s), 1e-4); return clamp(.5 - s / w, 0., 1.); }
float bdDisc(vec2 p, vec2 c, float r) { float s = length(p - c) - r, w = max(fwidth(s), 1e-4); return clamp(.5 - s / w, 0., 1.); }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 body = diffuseColor.rgb, glass = vec3(.016, .021, .026), c = body;
  bdGloss = 0.;
  if (vK > 3.5) c = vec3(.4) * (.75 + .25 * sin(vO.z * 2.1 + vO.x) * sin(vO.z * .7)); // bay line, worn
  else if (vK > 2.5) { // roof slab: a seam every metre, posts (vL 1) plain
    float r = vO.z * vL, w = fwidth(r);
    c = body * (vQ.y < -.5 ? .55 : 1.) * (1. - .28 * step(1.5, vL) * smoothstep(1., .3, w) * (1. - smoothstep(.03, .05 + w, abs(fract(r) - .5))));
  }
  else if (vK > 1.5) c = vec3(.03);
  else if (vK > .5) c = vec3(.52, .53, .52) * (vQ.y > .5 ? 1. - .4 * bdBox(vec2(abs(vO.x), fract(vO.z * 1.1)), vec2(.42, .5), vec2(.26, .4), .2) : .8);
  else if (abs(vQ.z) > .7) {
    vec2 p = vec2(abs(vO.x), vO.y);
    float f = step(0., vQ.z);
    float g = bdBox(p, vec2(0., mix(2.2, 1.8, f)), vec2(1.1, mix(.42, .72, f)), .1);
    c = mix(c, glass, g);
    c = mix(c, vec3(.02), bdBox(p, vec2(0., 2.78), vec2(.92, .14), .03)); // destination sign, off
    c = mix(c, mix(vec3(.3, .012, .01), vec3(.72, .72, .68), f), bdBox(p, vec2(.95, mix(1.05, .78, f)), vec2(.15, mix(.24, .1, f)), .05));
    c = mix(c, vec3(.03), bdBox(p, vec2(0., .4), vec2(2., .1), .01));
    c = mix(c, vec3(.68), bdBox(p, vec2(0., mix(1.02, .62, f)), vec2(.26, .06), .01)); // blank number plate
    bdGloss = g;
  } else if (vO.y > 2.72 && vQ.y > .3) c = body * mix(1., .82, smoothstep(.6, .95, vQ.y)); // roof
  else {
    // side: windows all along, two doors on the kerb side (-x)
    float z = vO.z, door = step(vO.x, 0.); vec2 p = vec2(z, vO.y);
    float post = 1. - bdBox(vec2(abs(fract((z + .3) / 1.45) - .5) * 1.45, 0.), vec2(0.), vec2(.69, 9.), .01);
    float g = bdBox(p, vec2(.1, 2.08), vec2(5.05, .52), .1) * (1. - .75 * post);
    vec3 pane = mix(vec3(.02), glass, 1. - post);
    c = mix(c, pane, min(1., g));
    float d = door * max(bdBox(p, vec2(4.4, 1.55), vec2(.56, 1.12), .06), bdBox(p, vec2(.55, 1.55), vec2(.72, 1.12), .06));
    float leaf = max(bdBox(vec2(abs(z - 4.4), vO.y), vec2(.27, 1.6), vec2(.22, .98), .05), bdBox(vec2(abs(z - .55), vO.y), vec2(.35, 1.6), vec2(.3, .98), .05));
    c = mix(c, vec3(.05), d); c = mix(c, glass * 1.6, d * leaf);
    c = mix(c, vec3(.035), bdBox(p, vec2(0., .36), vec2(9., .07), .01));
    for (int i = 0; i < 2; i++) { // wheel arch, tyre, rim
      vec2 w = vec2(i == 0 ? ${WHEELS[0]} : ${WHEELS[1]}, .48);
      c = mix(c, vec3(.012), bdDisc(p, w, .58)); c = mix(c, vec3(.03), bdDisc(p, w, .48));
      c = mix(c, vec3(.42), bdDisc(p, w, .27)); c = mix(c, vec3(.12), bdDisc(p, w, .1));
    }
    bdGloss = max(g * (1. - post), d * leaf);
  }
  if (vK < .5 && bdGloss < .5) c *= 1. - .22 * smoothstep(1.3, .3, vO.y); // dust low on the body
  diffuseColor.rgb = c;
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = vK > .5 ? .8 : mix(roughnessFactor, .12, bdGloss);');
  };
  m.customProgramCacheKey = () => 'bus-depots';
  return m;
}

// 한 차고지에 놓을 것: 버스 [x, y, z, 방향, 기울기, 색], 상자 [x, y0, z, 방향, 폭, 높이, 길이, 색]
export function layout(depot, ground) {
  const buses = [], boxes = [];
  for (const [x, z, deg, c] of depot.buses) {
    const a = deg * Math.PI / 180, ux = Math.sin(a), uz = Math.cos(a), f = ground(x + ux * 2.8, z + uz * 2.8), b = ground(x - ux * 2.8, z - uz * 2.8);
    if (!Number.isFinite(f + b)) return null;
    buses.push([x, (f + b) / 2 + .02, z, a, Math.atan2(f - b, 5.6), COLORS[c]]);
  }
  for (const [x, z, a, len, wid, col] of depot.canopies) {
    const ux = Math.sin(a), uz = Math.cos(a), n = Math.max(2, Math.round(len / 9) + 1), posts = [];
    for (let i = 0; i < n; i++) { const t = (i / (n - 1) - .5) * (len - 2); posts.push([x + ux * t, z + uz * t]); }
    const ys = posts.map(([px, pz]) => ground(px, pz)), top = Math.max(...ys) + 4.8;
    if (!Number.isFinite(top)) return null;
    boxes.push([x, top, z, a, wid, .35, len, col]);
    posts.forEach(([px, pz], i) => boxes.push([px, ys[i] - .1, pz, a, .32, top - ys[i] + .1, .32, 0xb9bcba]));
  }
  return { buses, boxes };
}

export function createBusDepots({ THREE: T }, scene, heightAt) {
  let D = [], at = null, mesh = null, geo = null, mat = null, solids = [], dead = 0;
  const S = () => globalThis.__game?.streamer, collider = () => S()?.collider;
  fetch(new URL('data/bus-depots.json', document.baseURI)).then(r => r.json()).then(a => { if (!dead) D = a.depots; }, () => {});
  function clear() {
    if (mesh) { mesh.removeFromParent(); mesh.dispose(); mesh.geometry.dispose(); mesh = null; }
    const ex = collider()?.extra;
    if (ex && solids.length) { const old = new Set(solids); let n = 0; for (const e of ex) if (!old.has(e)) ex[n++] = e; ex.length = n; }
    solids = []; at = null;
  }
  const solid = (x, z, a, hw, hl, y, top) => {
    const ux = Math.sin(a), uz = Math.cos(a), pts = new Float32Array([[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([p, q]) => [x + uz * p * hw + ux * q * hl, z - ux * p * hw + uz * q * hl]));
    const X = [0, 2, 4, 6].map(k => pts[k]), Z = [1, 3, 5, 7].map(k => pts[k]);
    solids.push({ pts, x0: Math.min(...X), z0: Math.min(...Z), x1: Math.max(...X), z1: Math.max(...Z), y, top });
  };
  function show(d) {
    const L = layout(d, heightAt);
    if (!L) return;
    clear(); at = d; geo ||= busShape(T); mat ||= busPaint(T);
    const n = L.buses.length + L.boxes.length, g = geo.clone(), isBox = new Float32Array(n), m4 = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ'), v = new T.Vector3(), s = new T.Vector3(1, 1, 1), col = new T.Color();
    mesh = new T.InstancedMesh(g, mat, n); mesh.name = 'bus-depots'; mesh.castShadow = mesh.receiveShadow = true;
    let i = 0;
    for (const [x, y, z, a, tilt, c] of L.buses) {
      e.set(-tilt, a, 0); mesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e), s.set(1, 1, 1))); mesh.setColorAt(i++, col.setHex(c));
      solid(x, z, a, HALF_W, HL, y, y + 3.2);
    }
    for (const [x, y, z, a, w, h, l, c] of L.boxes) {
      e.set(0, a, 0); isBox[i] = Math.max(1, l); mesh.setMatrixAt(i, m4.compose(v.set(x, y, z), q.setFromEuler(e), s.set(w, h, l))); mesh.setColorAt(i++, col.setHex(c));
      solid(x, z, a, w / 2, l / 2, y, y + h);
    }
    // 게임의 THREE에는 InstancedBufferAttribute가 없어 보통 속성에 표시를 단다
    const b = new T.BufferAttribute(isBox, 1); b.isInstancedBufferAttribute = true; b.meshPerAttribute = 1; g.setAttribute('iBox', b);
    mesh.computeBoundingSphere(); scene.add(mesh);
    const C = collider(); if (C?.addExtra) C.addExtra(solids); else C?.extra?.push(...solids);
  }
  const api = {
    get mesh() { return mesh; },
    update(px, pz) {
      let best = null, far = RANGE;
      for (const d of D) { const l = Math.hypot(d.x - px, d.z - pz) - (d === at ? 60 : 0); if (l < far) { far = l; best = d; } } // 경계에서 껐다 켰다 하지 않게
      if (best === at) return;
      if (!best) return clear();
      // 땅이 다 와야 버스가 뜨거나 묻히지 않는다
      const c = v => Math.floor(v / 500);
      if (S()?.isChunkLoaded && !S().isChunkLoaded(c(best.x), c(best.z))) return;
      show(best);
    },
    dispose() { dead = 1; stop(); clear(); geo?.dispose(); mat?.dispose(); geo = mat = null; },
  };
  const stop = every(1000, () => { const p = globalThis.__game?.st?.pos; if (p && D.length) api.update(p.x, p.z); });
  return api;
}
