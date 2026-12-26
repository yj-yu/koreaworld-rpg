// 소방대원 셋과 호스, 물줄기 (번들 밖 모듈, traffic-ext/fires.js 가 첫 출동 때 받는다).
// 차가 서면 관창수와 보조가 내려 옆면 토출구에서 호스를 끌고 가 불에서 몇 m 떨어져 서고, 기관원은 펌프 조작판에서 물을 보낸다.
//   불이 꺼지면 관창을 닫고 호스를 걷으며 돌아와 탄다. 사람 몸과 걷기는 구급대원과 같은 emergency-crew.js 다(벽과 선 차를 돌아가고 내 차에 치이면 넘어졌다 일어난다).
// 그리기는 호스와 관창 한 번, 물(줄기, 튀는 물, 젖은 바닥) 한 번. 출동이 없으면 아무것도 그리지 않는다.
// 방화복, 안전모, 공기호흡기의 색과 모양은 추정이고 실제 표장과 글자는 넣지 않는다.
import { createCrew } from './emergency-crew.js';
import { HOSE } from '../people/gestures.js';

const { sin, cos, atan2, hypot, min, max, abs, random, PI } = Math;
const RUN = 4.2, WALK = 3, JET = 17, G = 9.8;          // 장비를 메고 뛰는 빠르기, 끄고 돌아갈 때 m/s, 관창을 떠나는 물의 빠르기(추정)
const RINGS = 58, SIDES = 7, DROPS = 340;
const lerp = (a, b, k) => a + (b - a) * k, clamp = (x, a, b) => min(b, max(a, x)), turn = a => atan2(sin(a), cos(a));

/** 방화복 차림: 황갈색 상하의와 형광 반사 띠, 안전모, 등에 멘 공기호흡기, 검은 장화 */
export function turnout(look, id) {
  const f = look.hashOf(id) % 10 === 0, cloth = '#a48c62';
  const profile = look.archAvatar({ uuid: id, age: 25 + look.hashOf(id) % 24 }, f ? 'kr-office-f' : 'kr-office-m');
  delete profile.trim;
  if (!f) profile.hair = 'm-crop';
  profile.acc = {};
  Object.assign(profile, f ? { top: 'f-worker-top', legs: 'f-worker-legs', feet: 'f-worker-feet' } : { top: 'm-worker-top', legs: 'm-worker-legs', feet: 'm-worker-feet' });
  Object.assign(profile.colors, { top: cloth, bottom: cloth, shoes: '#1a1a1c' });
  return { profile, opts: { id, age: 32, gear: { hat: ['fire', '#d8c224'], sleeve: cloth, chest: ['bands', 'tank'], wear: ['jacket-work *'], boots: 'winter-boots',
    dye: { top: { [f ? 'White' : 'LightBrown']: cloth, Worker_Vest: cloth, Worker_Yellow: '#c3da2a' }, legs: { Brown: cloth, Brown_02: cloth, Brown2: '#5f4f2e' }, feet: { Brown: '#1a1a1c', Brown2: '#101012' } } } } };
}

const VERT = `
  attribute vec3 aVel;
  attribute vec4 aLook;
  attribute vec2 aCorner;
  varying vec4 vLook;
  varying vec2 vC;
  void main(){
    vC=aCorner; vLook=aLook;
    if(aLook.z>.5){
      float s=aLook.x; vec3 p=position+vec3(aCorner.x*s,0.,aCorner.y*s*.8);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); gl_Position.z-=.0004*gl_Position.w;
      return;
    }
    vec4 p=modelViewMatrix*vec4(position,1.); vec3 v=(modelViewMatrix*vec4(aVel,0.)).xyz;
    float l=length(v.xy); vec2 d=l>.01?v.xy/l:vec2(0.,1.);
    p.xy+=vec2(-d.y,d.x)*aCorner.x*aLook.x+d*aCorner.y*(aLook.x+l*.022);
    gl_Position=projectionMatrix*p;
  }`;
const FRAG = `
  uniform float uLight;
  varying vec4 vLook;
  varying vec2 vC;
  void main(){
    float r=length(vC);
    if(vLook.z>.5){
      float t=atan(vC.y,vC.x),e=.80+.12*sin(t*3.+vLook.w)+.07*sin(t*7.-vLook.w*2.);
      gl_FragColor=vec4(vec3(.030,.034,.040)*uLight,vLook.y*(1.-smoothstep(e-.25,e,r)));
    }else{
      float a=vLook.y*(1.-smoothstep(.25,1.,r));
      if(a<.004)discard;
      gl_FragColor=vec4(mix(vec3(.62,.72,.80),vec3(.95,.98,1.),vLook.w)*uLight,a);
    }
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;

export function createFireCrew(ctx) {
  const { THREE, scene, coll } = ctx, people = createCrew(ctx, { blows: () => 'citizen' }), surf = (x, z, y) => ctx.surf(x, z, y + .8);
  const own = [], probe = { x: 0, z: 0 };

  // ---- 호스: 고리 RINGS 개짜리 관 하나. 끝의 몇 고리는 관창이다
  const hoseGeo = new THREE.BufferGeometry(), hp = new Float32Array(RINGS * SIDES * 3), hn = new Float32Array(RINGS * SIDES * 3), hc = new Float32Array(RINGS * SIDES * 3), ix = [];
  for (let i = 0; i < RINGS - 1; i++) for (let j = 0; j < SIDES; j++) { const a = i * SIDES + j, b = i * SIDES + (j + 1) % SIDES, c = a + SIDES, d = b + SIDES; ix.push(a, b, c, b, d, c); }
  hoseGeo.setAttribute('position', new THREE.BufferAttribute(hp, 3)); hoseGeo.setAttribute('normal', new THREE.BufferAttribute(hn, 3)); hoseGeo.setAttribute('color', new THREE.BufferAttribute(hc, 3)); hoseGeo.setIndex(ix);
  const hoseMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75, side: THREE.DoubleSide }), hose = new THREE.Mesh(hoseGeo, hoseMat);
  hose.name = 'fire-hose'; hose.frustumCulled = false; hose.visible = false;
  // 관창의 고리: [손잡이에서 끝까지의 몫, 반지름 m, 색]
  const NOZZLE = [[.0, .036, .02], [.02, .046, .55], [.16, .046, .55], [.18, .030, .03], [.62, .030, .03], [.64, .044, .04], [.94, .050, .04], [.96, .050, .60], [1, .046, .60]];
  const CLOTH = RINGS - NOZZLE.length;
  for (let i = 0; i < RINGS; i++) for (let j = 0; j < SIDES; j++) { const o = (i * SIDES + j) * 3, g = i < CLOTH ? null : NOZZLE[i - CLOTH][2]; if (g == null) { const k = i === 0 ? .1 : j % 2 ? .55 : .62; hc[o] = k; hc[o + 1] = k * .93; hc[o + 2] = k * .76; } else hc[o] = hc[o + 1] = hc[o + 2] = g; }

  // ---- 물: 날아가는 방향으로 늘어난 조각들
  const wGeo = new THREE.BufferGeometry(), wp = new Float32Array(DROPS * 12), wv = new Float32Array(DROPS * 12), wl = new Float32Array(DROPS * 16), wc = new Float32Array(DROPS * 8), wi = [];
  for (let i = 0; i < DROPS; i++) { wc.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); const a = i * 4; wi.push(a, a + 1, a + 2, a, a + 2, a + 3); }
  for (const [k, a, n] of [['position', wp, 3], ['aVel', wv, 3], ['aLook', wl, 4], ['aCorner', wc, 2]]) { const t = new THREE.BufferAttribute(a, n); if (k !== 'aCorner') t.setUsage?.(THREE.DynamicDrawUsage); wGeo.setAttribute(k, t); }
  wGeo.setIndex(wi); wGeo.setDrawRange(0, 0);
  const uLight = { value: 1 }, wMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uLight }, vertexShader: VERT, fragmentShader: FRAG });
  const water = Object.assign(new THREE.Mesh(wGeo, wMat), { name: 'fire-water', frustumCulled: false, renderOrder: 3, visible: false });
  own.push(hoseGeo, hoseMat, wGeo, wMat); scene.add(hose, water);
  const drops = [], pools = [];

  // ---- 사람
  let crew = [], S = null;
  function recruit(key) {
    if (crew.length) return;
    crew = [0, 1, 2].map(i => { const m = people.add({ id: 'fire-' + key + '-' + i, dress: turnout, x: 0, z: 0 }); m.o.name = 'firefighter'; m.o.visible = false; return Object.assign(m, { i, way: [], out: false, doing: null, wait: 0 }); });
  }
  const world = (m, p) => { const k = m.n.d?.body?.size || 1, s = sin(m.yaw), c = cos(m.yaw); return [m.x + (p[0] * c + p[2] * s) * k, m.y + p[1] * k, m.z + (p[2] * c - p[0] * s) * k]; };
  const T = (x, z) => [S.t.x + S.t.fz * x + S.t.fx * z, S.t.z - S.t.fx * x + S.t.fz * z]; // 소방차 기준 자리(+x 왼쪽, +z 앞)
  const local = (x, z) => { const dx = x - S.t.x, dz = z - S.t.z; return [dx * S.t.fz - dz * S.t.fx, dx * S.t.fx + dz * S.t.fz]; };
  const clear = (x0, z0, x1, z1, y) => { const d = hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 1.5); for (let i = 0; i <= n; i++) { probe.x = lerp(x0, x1, i / n); probe.z = lerp(z0, z1, i / n); if (coll?.push?.(probe, .3, y + .8)) return false; } return true; };

  // 물을 쏠 자리: 불에서 6 ~ 8 m, 소방차 쪽에서 비스듬히. 건물에 막히지 않고 바람을 등지는 쪽, 건물 불은 앞면 정면(nx, nz)
  function post(f, wind) {
    const a0 = atan2(S.t.x - f.x, S.t.z - f.z), R = 5.6 + min(6, f.length / 2); let best = null, score = -1e9;
    for (const a of [0, .4, -.4, .8, -.8, 1.25, -1.25, 1.8, -1.8]) for (const r of [R, R * .8]) {
      const x = f.x + sin(a0 + a) * r, z = f.z + cos(a0 + a) * r, [lx, lz] = local(x, z); if (abs(lx) < S.t.width / 2 + 1 && abs(lz) < S.t.length / 2 + 1) continue;
      const y = surf(x, z, f.y); if (abs(y - f.y) > 2 || !clear(x, z, f.x + (x - f.x) * .3, f.z + (z - f.z) * .3, y)) continue;
      const s = -abs(a) - (r < R ? .5 : 0) + (f.nx != null ? 1.2 * (sin(a0 + a) * f.nx + cos(a0 + a) * f.nz) : 0) + .35 * (wind ? -(sin(a0 + a) * wind.x + cos(a0 + a) * wind.z) : 0); if (s > score) { score = s; best = [x, z]; }
    }
    return best;
  }
  // 소방차를 돌아가는 길: 옆면에서 앞뒤 모서리를 거친다
  function round(to) { const [lx, lz] = local(...to), w = S.t.width / 2 + 1, l = S.t.length / 2 + 1, out = []; if (lz > l - 1 && lx * S.side < w) out.push(T(S.side * w, l)); else if (lz < 1 - l && lx * S.side < w) out.push(T(S.side * w, -l)); out.push(to); return out; }

  /** 소방차 t { x, y, z, fx, fz, length, width } 가 불 f 앞에 섰다. 자리가 없으면 false */
  function deploy(t, f, wind) {
    recruit('x');
    S = { t, f, side: 1, phase: 'out', t0: 0, trail: [], wet: 0, wind, laid: 0 };
    S.side = local(f.x, f.z)[0] >= 0 ? 1 : -1;
    const to = post(f, wind); if (!to) { S = null; return false; }
    S.post = to; S.port = [...T(S.side * (t.width / 2 + .02), 1.05), t.y + .78];
    const doors = [[S.side, 2.05], [-S.side, 2.05], [S.side, 3.1]];          // 뒷자리 두 사람, 기관원
    for (const m of crew) {
      const [s, z] = doors[m.i], w = t.width / 2 + .55; [m.x, m.z] = T(s * w, z); m.y = surf(m.x, m.z, t.y); m.yaw = atan2(t.fx, t.fz) + s * PI / 2; m.v = 0; m.stop(); m.face(m.yaw); m.wait = .3 + m.i * .8; m.out = true; m.doing = null;
      if (m.i === 0) m.way = [T(S.side * w, 1.05)]; else if (m.i === 1) m.way = [T(-S.side * (w + .2), t.length / 2 + .8), T(S.side * (w + .4), t.length / 2 + .8), T(S.side * (w + .3), .2)]; else m.way = [T(S.side * w, 1.34)];
    }
    return true;
  }
  function walk(m, dt, speed) {
    if (!m.ready) m.wait = max(m.wait, .4);          // 몸을 다 받을 때까지는 차 안에 있다
    if ((m.wait -= dt) > 0 || m.down || !m.way.length) return;
    const [x, z] = m.way[0]; if (m.go(x, z, { speed, near: m.way.length > 1 ? .5 : .15 })) m.way.shift();
  }

  function track() { const m = crew[0], p = S.trail.at(-1); if (!p || hypot(m.x - p[0], m.z - p[2]) > .45) S.trail.push([m.x, surf(m.x, m.z, m.y), m.z]); }

  function update(dt, f, addOb) {
    if (S && f) S.f = f;
    if (S && dt > 0) {
      const [a, b, c] = crew, F = S.f, s = S; s.t0 += dt;
      const go = (p) => { s.phase = p; s.t0 = 0; };
      if (s.phase === 'out') {
        if (!a.way.length) { a.doing = null; if ((s.hook = (s.hook || 0) + dt) > .9) { s.trail = [[s.port[0], surf(s.port[0], s.port[1], s.t.y), s.port[1]]]; hose.visible = true; a.way = round(s.post); go('advance'); } else a.face([s.port[0], s.port[1]]); }
      } else if (s.phase === 'advance' || s.phase === 'move') {
        track();
        const d = hypot(b.x - a.x, b.z - a.z); if (d > 1.9) b.way = [s.trail[max(0, s.trail.length - 4)] || s.trail[0]].map(p => [p[0], p[2]]); else b.way.length = 0;
        a.doing = 'hose';
        if (!a.way.length) { go('aim'); b.way = [[a.x - sin(s.dir = atan2(F.x - a.x, F.z - a.z)) * 1.05, a.z - cos(s.dir) * 1.05]]; }
      } else if (s.phase === 'aim' || s.phase === 'spray') {
        a.face([F.x, F.z]); if (!b.way.length) { b.face([F.x, F.z]); b.doing = 'hose_back'; }
        if (s.phase === 'aim' && s.t0 > 1.2 && (!b.way.length || s.t0 > 4) && !c.way.length) go('spray');
      } else if (s.phase === 'close') {
        if (s.t0 > 1.4) { a.doing = b.doing = null; go('back'); a.way = s.trail.filter((_, i) => i % 3 === 0).reverse().map(p => [p[0], p[2]]); a.way.push(T(s.side * (s.t.width / 2 + .5), 1.9)); b.way = [...round([b.x, b.z]).slice(0, -1), T(s.side * (s.t.width / 2 + .7), 2.5)]; }
      } else if (s.phase === 'back') { // 걸어온 길을 되짚으며 호스를 걷는다
        while (s.trail.length > 1 && hypot(s.trail.at(-1)[0] - a.x, s.trail.at(-1)[2] - a.z) < 1) s.trail.pop();
        if (a.way.length < 2 || s.t0 > 40) hose.visible = false;
        if (s.t0 > 1.5 && c.doing) { c.doing = null; c.way = [T(s.side * (s.t.width / 2 + .5), 3.1)]; }
        for (const m of crew) if (m.out && !m.way.length && !m.doing && (m.i !== 0 || !hose.visible)) { m.out = false; m.remove(); }
        if (crew.every(m => !m.out)) { hose.visible = false; go('aboard'); }
      }
      if (!c.way.length && c.out && s.phase !== 'back') { c.face([...T(0, 1.34)]); c.doing = 'valve'; }
      s.wet += clamp((/aim|spray|move/.test(s.phase) ? 1 : 0) - s.wet, -dt * .7, dt * .6);
      const jet = s.phase === 'spray'; s.on = jet && s.t0 > .4;
      for (const m of crew) {
        if (m.down) m.hurt = true; else if (m.hurt) { // 치였다 일어났다: 하던 자리로 돌아간다
          m.hurt = false; if (m.i === 2) m.way = [T(s.side * (s.t.width / 2 + .5), s.phase === 'back' ? 3.1 : 1.34)]; else if (/aim|spray/.test(s.phase)) { a.way = [s.post]; b.doing = null; go('move'); }
        }
        m.o.visible = m.out && m.wait < .1 && m.ready; if (!m.out) continue;
        walk(m, dt, s.phase === 'back' ? WALK : RUN * (m.i === 0 && s.phase !== 'out' ? .82 : 1));
        if (!m.down) m.act(m.wait > 0 ? null : m.doing, m.doing === 'hose' ? { arg: { pitch: s.pitch || 0 } } : {});
      }
      people.frame(dt, addOb && ((x, y, z, r, h, m) => m.o.visible && addOb(x, y, z, r, h, m)));
      if (a.down) s.on = false;
      if (s.on) shoot(dt, a, F);
      if (hose.visible) lay();
    }
    flow(dt);
  }

  // ---- 호스를 땅에 깔고 두 사람의 손을 지나 관창까지 잇는다
  const pts = [], P = new THREE.Vector3(), Q = new THREE.Vector3();
  function lay() {
    const s = S, [a, b] = crew, tail = world(a, HOSE.tail), grip = world(a, HOSE.grip), tip = world(a, HOSE.tip); if (a.down) for (const p of [tail, grip, tip]) p[1] = a.y + .06; const held = !b.down && b.doing === 'hose_back'; pts.length = 0;
    pts.push([s.port[0], s.port[2], s.port[1]]); { const o = T(s.side * (s.t.width / 2 + .32), 1.05); pts.push([o[0], s.port[2] - .12, o[1]]); const g = T(s.side * (s.t.width / 2 + .62), 1.0); pts.push([g[0], surf(g[0], g[1], s.t.y) + .04, g[1]]); }
    const n = s.trail.length, slack = min(1, n / 10) * (.12 + .16 * s.wet);
    for (let i = 2; i < n - 2; i += 2) { const p = s.trail[i], q = s.trail[i + 1], dx = q[0] - p[0], dz = q[2] - p[2], l = hypot(dx, dz) || 1, w = slack * sin(i * .55 + 1) * min(1, min(i, n - i) / 6); pts.push([p[0] - dz / l * w, max(p[1], s.trail[i - 1][1], q[1]) + .04, p[2] + dx / l * w]); }
    if (held) { const h = world(b, HOSE.hold), k = world(b, [HOSE.hold[0], 0, -.75]); pts.push([k[0], surf(k[0], k[2], b.y) + .05, k[2]], [lerp(k[0], h[0], .5), b.y + .5, lerp(k[2], h[2], .5)], h); }
    else { const k = world(a, [HOSE.tail[0], 0, -1.15]); pts.push([k[0], surf(k[0], k[2], a.y) + .05, k[2]], [lerp(k[0], tail[0], .6), a.y + .52, lerp(k[2], tail[2], .6)]); }
    pts.push(tail, grip);
    let L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + max(.01, hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1], pts[i][2] - pts[i - 1][2])));
    const all = L.at(-1), at = d => { let i = 1; while (i < L.length - 1 && L[i] < d) i++; const u = clamp((d - L[i - 1]) / (L[i] - L[i - 1]), 0, 1), p0 = pts[max(0, i - 2)], p1 = pts[i - 1], p2 = pts[i], p3 = pts[min(pts.length - 1, i + 1)]; return [0, 1, 2].map(k => k === 1 && i > 3 && i < pts.length - 5 ? lerp(p1[1], p2[1], u) : .5 * (2 * p1[k] + (p2[k] - p0[k]) * u + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * u * u + (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * u * u * u)); };
    const near = min(all * .5, 3.2), C = []; // 손에 든 끝은 촘촘하게
    for (let i = 0; i < CLOTH; i++) { const k = i / (CLOTH - 1); C.push(at(k < .66 ? k / .66 * (all - near) : all - near + (k - .66) / .34 * near)); }
    for (const [u] of NOZZLE) C.push([0, 1, 2].map(k => lerp(grip[k], tip[k], u)));
    for (let i = 0; i < RINGS; i++) {
      const p = C[i], q = C[min(RINGS - 1, i + 1)], o = C[max(0, i - 1)]; P.set(q[0] - o[0], q[1] - o[1], q[2] - o[2]).normalize(); Q.set(-P.z, 0, P.x); if (Q.lengthSq() < .01) Q.set(1, 0, 0); Q.normalize();
      const ux = P.y * Q.z - P.z * Q.y, uy = P.z * Q.x - P.x * Q.z, uz = P.x * Q.y - P.y * Q.x, cloth = i < CLOTH, r = cloth ? .034 : NOZZLE[i - CLOTH][1], flat = cloth ? lerp(.35, 1, s.wet) : 1, wide = cloth ? lerp(1.35, 1, s.wet) : 1;
      for (let j = 0; j < SIDES; j++) { const e = j / SIDES * PI * 2, x = cos(e) * wide, y = sin(e) * flat, k = (i * SIDES + j) * 3; hp[k] = p[0] + (Q.x * x + ux * y) * r; hp[k + 1] = p[1] + (Q.y * x + uy * y) * r; hp[k + 2] = p[2] + (Q.z * x + uz * y) * r; hn[k] = Q.x * cos(e) + ux * sin(e); hn[k + 1] = Q.y * cos(e) + uy * sin(e); hn[k + 2] = Q.z * cos(e) + uz * sin(e); }
    }
    hoseGeo.attributes.position.needsUpdate = hoseGeo.attributes.normal.needsUpdate = true;
  }

  // ---- 물
  function put(p) { if (drops.length < DROPS - 14) drops.push(p); }
  function shoot(dt, m, F) {
    const s = S, o = world(m, HOSE.tip), w = s.t0, sweep = min(3, F.length * .32), h = F.height || 1.4;
    const ax = F.x + sin(F.yaw || 0) * sin(w * .8) * sweep + sin(w * 2.3) * .25, az = F.z + cos(F.yaw || 0) * sin(w * .8) * sweep, ay = F.y + h * (.55 + .3 * sin(w * 1.7));
    const dx = ax - o[0], dz = az - o[2], d = hypot(dx, dz) || 1, t = d / JET, vy = (ay - o[1]) / t + G / 2 * t; s.pitch = atan2(vy, JET);
    s.rate = (s.rate || 0) + dt * (globalThis.__game?.mobile?.lowSpecActive ? 90 : 165);
    while (s.rate > 1) { s.rate--; const k = (random() - 1) * dt, sp = .5 + 1.5 * random() * random(), e = (random() - .5) * sp, u = (random() - .5) * sp; put({ k: 0, x: o[0] + dx / d * JET * k, y: o[1] + vy * k, z: o[2] + dz / d * JET * k, vx: dx / d * JET - dz / d * e, vy: vy + u, vz: dz / d * JET + dx / d * e, t: 0, life: t * (.9 + random() * .14), s0: .024, s1: .05 + .10 * sp, a: .8, w: random() }); }
    if ((s.pool = (s.pool || 0) - dt) < 0 && pools.length < 14) { s.pool = 1.3; const e = random() * 6.28, r = random() * (1 + F.length * .5), x = F.x + sin(e) * r, z = F.z + cos(e) * r; pools.push({ x, y: surf(x, z, F.y) + .025, z, s: .3, to: 1 + random() * 1.4, a: 0, t: 0, w: random() * 6 }); }
  }
  function flow(dt) {
    let n = 0; const light = globalThis.__game?.env, night = clamp(max({ night: 1, sunset: .45 }[light?.tod] || 0, light?.dark || 0), 0, 1); uLight.value = 1.25 * (1 - .5 * night);
    const add = (x, y, z, vx, vy, vz, s, a, kind, w) => { for (let j = 0; j < 4; j++) { const i = (n * 4 + j) * 3, l = (n * 4 + j) * 4; wp[i] = x; wp[i + 1] = y; wp[i + 2] = z; wv[i] = vx; wv[i + 1] = vy; wv[i + 2] = vz; wl[l] = s; wl[l + 1] = a; wl[l + 2] = kind; wl[l + 3] = w; } n++; };
    for (let i = pools.length - 1; i >= 0; i--) { const p = pools[i]; p.t += dt; p.s += (p.to - p.s) * min(1, dt * .35); p.a = min(1, p.t / 3) * clamp((95 - p.t) / 30, 0, 1); if (p.t > 95) { pools.splice(i, 1); continue; } add(p.x, p.y, p.z, 0, 0, 0, p.s, p.a * .42, 1, p.w); }
    for (let i = drops.length - 1; i >= 0; i--) {
      const p = drops[i]; p.t += dt;
      p.vy -= G * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      if (p.t >= p.life) { // 줄기는 차체에 부딪혀 사방으로 튀고, 튄 물은 떨어져 사라진다
        if (p.k || random() < .25) { drops[i] = drops.at(-1); drops.pop(); continue; }
        const e = random() * 6.28, v = .8 + random() * 2.6; p.k = 1; p.t = 0; p.life = .28 + random() * .4; p.vx = p.vx * -.06 + sin(e) * v; p.vz = p.vz * -.06 + cos(e) * v; p.vy = .6 + random() * 2.8; p.s0 = .03 + random() * .05; p.s1 = .10 + random() * .26; p.a = .42;
      }
      const u = p.t / p.life; add(p.x, p.y, p.z, p.vx, p.vy, p.vz, lerp(p.s0, p.s1, u), p.a * (p.k ? 1 - u : 1 - .45 * u), 0, p.w);
    }
    water.visible = n > 0; wGeo.setDrawRange(0, n * 6);
    if (n) for (const k of ['position', 'aVel', 'aLook']) wGeo.attributes[k].needsUpdate = true;
  }

  function dismiss() { for (const m of crew) m.remove(); crew = []; S = null; hose.visible = false; }
  return {
    recruit, deploy, update, dismiss, give: people.give,
    get phase() { return S?.phase || null; }, get spraying() { return !!S?.on; }, get crew() { return crew; }, get busy() { return !!S || drops.length + pools.length > 0; }, hose, water,
    /** 다음 불로 옮긴다. 자리가 없으면 false */
    move(f) { S.f = f; const to = post(f, S.wind); if (!to) return false; S.post = to; crew[0].way = [to]; crew[1].doing = null; S.phase = 'move'; S.t0 = 0; S.on = false; return true; },
    /** 물을 잠그고 돌아온다 */
    finish() { if (S && !/close|back|aboard/.test(S.phase)) { S.on = false; S.phase = 'close'; S.t0 = 0; } },
    dispose() { dismiss(); people.dispose(); hose.removeFromParent(); water.removeFromParent(); for (const x of own) x.dispose(); },
  };
}
