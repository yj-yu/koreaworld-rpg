// 탈것이 남기는 것들 (번들 밖, flight-fx.js 가 만들고 화면마다 부른다):
//   착륙하는 바퀴의 고무 연기, 젖은 활주로와 젖은 길의 물보라, 습한 날 날개 끝의 김, 낮게 뜬 헬기 바람에 이는 먼지, 눈, 물안개,
//   디젤 기관차와 농기계, 부두 장비의 매연, 미끄러지는 타이어의 연기와 흙먼지, 배가 지나간 물살.
// 그리기 2번: 부드러운 알갱이 한 묶음(점), 물살 띠 한 묶음. 아무 일도 없으면 둘 다 그리지 않는다.
// 자리와 속도는 scene-movers.js. 알갱이 수, 크기, 색, 사라지는 시간은 추정. 비행운은 넣지 않는다: 이 게임의 비행 고도(2.6 ~ 3.1 km)에서는
// 공기가 충분히 차지 않아 실제로도 생기지 않는다.
import { movers } from './scene-movers.js';

const { min, max, abs, hypot, random, cos, sin, PI } = Math, clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);
export const CAP = 640, WAKES = 4, SEGS = 40, STEP = 4; // 물살: 배 4척, 4 m 간격 40점(160 m)
const WATER = 3, SOFT = new Set([1, 2, 4, 5, 7, 8, 9, 10, 11, 12, 15]); // 지표 피복 번호는 sfx-core.js groundSurface 와 같은 뜻

// 땅 상태: 'water' | 'snow' | 'wet' | 'dust'(마른 흙, 풀) | 'hard'(마른 포장)
export function groundState(cover, W, surface) {
  if (cover === WATER) return 'water';
  if (surface) return surface.snow>.35?'snow':surface.wet>.3?'wet':'hard';
  if ((W?.snowCover || 0) > .35) return 'snow';
  if (max(W?.wet || 0, W?.wetCover || 0) > .3) return 'wet';
  return SOFT.has(cover) ? 'dust' : 'hard';
}
// 헬기 바람이 땅을 때리는 세기: 회전익 지름(약 11 m)만큼 높아지면 거의 사라진다
export const downwash = agl => clamp(1 - agl / 14) ** 1.3;
// 날개 끝의 김: 습한 날(비, 젖은 공기, 옅은 안개) 기수를 들거나 크게 기울여 돌 때만
export const vapour = (c, W) => (c.kind !== 'jet' || !c.air || c.speed < 60 ? 0 : clamp(max(W?.wet || 0, W?.foggy ? .8 : 0, W?.mode === 'rain' ? .8 : 0) * (max(0, c.pitch) * 4 + abs(c.roll) * 2 + (c.ride && /climb|approach/.test('' + c.stage) ? .5 : 0))));

export function createVehicleFx(THREE, scene, src = movers()) {
  const n3 = CAP * 3, pos = new Float32Array(n3), vel = new Float32Array(n3), look = new Float32Array(CAP * 4), dim = new Float32Array(CAP);
  const age = new Float32Array(CAP), life = new Float32Array(CAP), s0 = new Float32Array(CAP), s1 = new Float32Array(CAP), a0 = new Float32Array(CAP), drag = new Float32Array(CAP), fall = new Float32Array(CAP), floor = new Float32Array(CAP).fill(-1e9);
  const geo = new THREE.BufferGeometry(), light = { value: 1 }, px = { value: 500 };
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4)); geo.setAttribute('aDim', new THREE.BufferAttribute(dim, 1));
  for (const a of Object.values(geo.attributes)) a.setUsage(THREE.DynamicDrawUsage);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uLight: light, uPx: px },
    vertexShader: `
      attribute vec4 aLook;
      attribute float aDim;
      uniform float uPx;
      varying vec4 vLook;
      varying float vTurn;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=min(uPx*aDim/max(.1,-p.z),uPx*.6);
        vLook=aLook;
        vLook.a*=smoothstep(.8,3.5,-p.z)*(1.-smoothstep(700.,1000.,-p.z));
        vTurn=fract(aDim*7.31+aLook.r*3.7)*6.2832;
      }`,
    fragmentShader: `
      uniform float uLight;
      varying vec4 vLook;
      varying float vTurn;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=length(q),t=atan(q.y,q.x);
        float lump=.86+.09*sin(t*3.+vTurn)+.05*sin(t*7.-vTurn*2.);
        float a=vLook.a*(1.-smoothstep(.15,lump,r));
        if(a<.004)discard;
        gl_FragColor=vec4(vLook.rgb*uLight*(.86-.14*q.y),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const puffs = new THREE.Points(geo, mat);
  puffs.name = 'vehicle-puffs';

  // 물살: 배마다 지나온 자리를 따라 벌어지는 띠. uv.x 는 가로 -1..1, uv.y 는 지나온 거리(m), aFade 는 옅어짐
  const WV = WAKES * SEGS * 2, wp = new Float32Array(WV * 3), wu = new Float32Array(WV * 2), wf = new Float32Array(WV), wg = new THREE.BufferGeometry(), idx = [];
  for (let b = 0; b < WAKES; b++) for (let i = 0; i < SEGS - 1; i++) { const a = (b * SEGS + i) * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  wg.setAttribute('position', new THREE.BufferAttribute(wp, 3)); wg.setAttribute('uv', new THREE.BufferAttribute(wu, 2)); wg.setAttribute('aFade', new THREE.BufferAttribute(wf, 1)); wg.setIndex(idx);
  for (const a of Object.values(wg.attributes)) a.setUsage(THREE.DynamicDrawUsage);
  const wm = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { uLight: light },
    vertexShader: `
      attribute float aFade;
      varying vec2 vUv;
      varying float vFade;
      varying vec2 vAt;
      void main(){
        vUv=uv;
        vFade=aFade;
        vAt=position.xz;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader: `
      uniform float uLight;
      varying vec2 vUv;
      varying float vFade;
      varying vec2 vAt;
      float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);
      }
      void main(){
        vec2 p=mod(vAt,512.);
        float foam=n(p*.9)*.55+n(p*2.3)*.3+n(p*5.1)*.15,x=abs(vUv.x);
        float edge=smoothstep(.62,.86,x)*(1.-smoothstep(.9,1.,x));
        float core=(1.-smoothstep(.12,.5,x))*exp(-vUv.y*.022);
        float a=vFade*(edge*.8*smoothstep(.34,.68,foam)+core*smoothstep(.22,.62,foam));
        if(a<.004)discard;
        gl_FragColor=vec4(vec3(.86,.92,.94)*uLight,min(.85,a));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const wake = new THREE.Mesh(wg, wm);
  wake.name = 'boat-wakes';
  // 물(1 ~ 2)보다 뒤에 그린다. 물살이 먼저, 알갱이가 그 위
  for (const [o, k] of [[wake, 3], [puffs, 4]]) { o.frustumCulled = false; o.visible = false; o.renderOrder = k; scene.add(o); }
  puffs.onBeforeRender = (r, s, c) => { px.value = (r.getRenderTarget()?.height || r.domElement.height) * .5 * c.projectionMatrix.elements[5]; };

  // Every drawn slot (including any expired gaps) is current in the arrays.
  // Replace the range even if rendering skipped the previous update.
  function upload(g, start, count) {
    for (const a of Object.values(g.attributes)) {
      a.clearUpdateRanges();
      if (count < a.count) a.addUpdateRange(start * a.itemSize, count * a.itemSize);
      a.needsUpdate = true;
    }
  }

  let next = 0, alive = 0, low = false;
  const col = {}, tint = hex => (col[hex] ||= new THREE.Color(hex));
  // 알갱이 하나. o: 색, 처음과 끝 지름(m), 진하기, 수명(초), 떠오르는 속도, 공기 저항, 떨어지는 가속
  function puff(x, y, z, vx, vy, vz, o) {
    const i = next, c = tint(o.c); next = (next + 1) % CAP;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    look[i * 4] = c.r; look[i * 4 + 1] = c.g; look[i * 4 + 2] = c.b; look[i * 4 + 3] = 0;
    age[i] = 0; life[i] = o.life * (.75 + random() * .5); s0[i] = o.s0; s1[i] = o.s1 * (.8 + random() * .4); a0[i] = o.a; drag[i] = o.drag ?? 1.4; fall[i] = o.fall || 0; floor[i] = o.floor ?? -1e9; dim[i] = o.s0;
  }
  const LOOK = {
    rubber: { c: 0xd0d0cd, s0: 1.2, s1: 7.5, a: .5, life: 2.6, drag: 1.5 }, spin: { c: 0xdededb, s0: .5, s1: 3.4, a: .42, life: 1.6, drag: 2 },
    dust: { c: 0xa8926e, s0: .8, s1: 4.6, a: .34, life: 2, drag: 1.5 }, dirt: { c: 0x9c8764, s0: .5, s1: 2.6, a: .3, life: 1.5, drag: 2 },
    grit: { c: 0xb9b4aa, s0: .7, s1: 3.6, a: .13, life: 1.4, drag: 1.7 }, snow: { c: 0xf2f6fa, s0: .6, s1: 4.2, a: .42, life: 2, drag: 1.5 },
    mist: { c: 0xdfeaf0, s0: .5, s1: 3.8, a: .42, life: 1.4, drag: 1.7, fall: 2.5 }, spray: { c: 0xd6e0e6, s0: .3, s1: 2, a: .36, life: .75, drag: 2.2, fall: 4 },
    jetSpray: { c: 0xdbe5ea, s0: .8, s1: 5, a: .34, life: 1.1, drag: 1.6, fall: 4 }, vapour: { c: 0xf4f7fa, s0: .9, s1: 1.6, a: .36, life: .7, drag: 3 },
    soot: { c: 0x4a4744, s0: .7, s1: 4.4, a: .4, life: 2.4, drag: .9 }, haze: { c: 0x85827d, s0: .6, s1: 3.6, a: .3, life: 2.2, drag: .9 },
    pipe: { c: 0x5c5955, s0: .22, s1: 1.4, a: .3, life: 1.2, drag: 1.2 }, bow: { c: 0xe6eef2, s0: .5, s1: 2, a: .4, life: .9, drag: 1.4, fall: 5 },
  };
  // 초당 rate 개를 화면 길이만큼. 이름마다 남은 몫을 이어 간다
  const owe = new Map(), used = new Set();
  const times = (key, rate, dt) => { used.add(key); let k = (owe.get(key) || 0) + rate * dt * (low ? .5 : 1); const n = min(24, k | 0); owe.set(key, k - (k | 0)); return n; };
  const jit = k => (random() - .5) * 2 * k;

  function craft(c, g, dt) {
    const W = g.weather, rx = -c.fz, rz = c.fx, gy = c.y - c.agl, ground = groundState(g.coverAt?.(c.x, c.z) ?? 0, W); // (rx, rz) 는 옆
    const at = (side, along) => [c.x + rx * side + c.fx * along, c.z + rz * side + c.fz * along];
    if (c.kind === 'heli') {
      const k = c.agl < 14 ? downwash(c.agl) : 0; if (k <= .02) return;
      const o = LOOK[ground === 'water' || ground === 'wet' ? 'mist' : ground === 'snow' ? 'snow' : ground === 'dust' ? 'dust' : 'grit'];
      for (let i = times('wash', 110 * k, dt); i > 0; i--) { // 바람이 땅에 부딪혀 사방으로 퍼지는 고리
        const a = random() * 2 * PI, r = 3.5 + random() * 3, v = (7 + random() * 6) * (.5 + .5 * k);
        puff(c.x + cos(a) * r, gy + .3 + random() * .4, c.z + sin(a) * r, cos(a) * v, .8 + random() * 1.6, sin(a) * v, { ...o, a: o.a * (.4 + .6 * k), floor: gy + .1 });
      }
      return;
    }
    const jet = c.kind === 'jet', half = jet ? 3.8 : 1.2, back = jet ? -1 : -.3, v = abs(c.speed);
    if (c.landed && v > 12) {
      const wet = ground === 'wet' || ground === 'water', o = LOOK[ground === 'snow' ? 'snow' : wet ? 'jetSpray' : ground === 'dust' ? 'dust' : 'rubber'], m = jet ? 1 : .35;
      for (const s of [-half, half]) for (let i = 0; i < (jet ? 34 : 8) * (low ? .5 : 1); i++) {
        const [x, z] = at(s + jit(.5), back - random() * v * .1), k = .25 + random() * .3;
        puff(x, gy + .3 * m, z, c.fx * v * k + jit(1.4), .5 + random() * 1.5 * m, c.fz * v * k + jit(1.4), { ...o, s0: o.s0 * m, s1: o.s1 * m, floor: gy + .1 });
      }
    }
    if (!c.air && v > 14 && (ground === 'wet' || ground === 'snow')) {
      const k = min(1, v / 60), o = LOOK[ground === 'snow' ? 'snow' : 'jetSpray'], m = jet ? 1 : .4;
      for (const s of [-half, half]) for (let i = times('roll' + s, (jet ? 48 : 20) * k, dt); i > 0; i--) {
        const [x, z] = at(s + jit(.5), back - 1 - random() * v * dt);
        puff(x, gy + .25, z, c.fx * v * .3 + rx * s * .5 + jit(1), 1.5 + 3 * k * random(), c.fz * v * .3 + rz * s * .5 + jit(1), { ...o, s0: o.s0 * m, s1: o.s1 * m, floor: gy + .05 });
      }
    }
    const k = vapour(c, W);
    if (k > .1) for (const s of [-17.9, 17.9]) { // 날개 끝마다 지나온 길을 1.2 m 간격으로 채운다
      const n = min(low ? 3 : 6, Math.ceil(v * dt / 1.2)), up = 6.3 - sin(c.roll) * s;
      for (let i = 0; i < n; i++) { const [x, z] = at(s * cos(c.roll), -5.5 - i / n * v * dt); puff(x, c.y + up, z, 0, 0, 0, { ...LOOK.vapour, a: LOOK.vapour.a * k }); }
    }
  }

  // 슈트(flight-feel.js): 분사가 땅을 때리는 바람, 닿거나 부딪힌 순간의 먼지, 급선회 때 어깨에 맺히는 김
  const kindAt = (P, y) => { const g = globalThis.__game, c = g?.coverAt?.(P.x, P.z) ?? 0, roof = y > (g?.heightAt?.(P.x, P.z) ?? y) + 1.5; return groundState(roof && c !== WATER ? 0 : c, g?.weather); };
  const downLook = s => LOOK[s === 'water' || s === 'wet' ? 'mist' : s === 'snow' ? 'snow' : s === 'dust' ? 'dust' : 'grit'];
  function wash(P, y, k, speed, v, dt) {
    if (k <= .03) return;
    const o = downLook(kindAt(P, y)), run = clamp(speed / 30), l = speed || 1, bx = v.x / l, bz = v.z / l;
    for (let i = times('suit', 46 * k * (1 + run), dt); i > 0; i--) { // 멈춰 있으면 고리로, 빠르면 뒤로 두 갈래로 퍼진다
      const a = random() * 2 * PI, s = random() < .5 ? -1 : 1, q = (2.4 + random() * 3) * (.5 + k), d = .5 + random() * .7, back = run * (1 + random() * speed * .05);
      const vx = cos(a) * q * (1 - run) + (-bz * s * q + bx * speed * .12) * run, vz = sin(a) * q * (1 - run) + (bx * s * q + bz * speed * .12) * run;
      puff(P.x + cos(a) * d - bx * back, y + .15 + random() * .2, P.z + sin(a) * d - bz * back, vx, .3 + random() * .8, vz, { ...o, s0: o.s0 * .5, s1: o.s1 * .55, a: o.a * (.35 + .65 * k), life: o.life * .8, floor: y + .06 });
    }
  }
  // wall: 벽에 부딪힘. nx, nz 는 벽이 보는 쪽이고 가루가 벽면을 따라 퍼진다
  function thump(P, y, k, wall) {
    const o = downLook(kindAt(P, y)), n = (low ? 12 : 26) * (.4 + k) | 0;
    for (let i = 0; i < n; i++) {
      const a = (i + random()) / n * 2 * PI, q = (2 + random() * 5) * (.4 + k), c = cos(a) * q, s = sin(a) * q;
      if (wall) puff(P.x - wall.nx * .5 - wall.nz * c * .1, P.y + 1 + s * .1, P.z - wall.nz * .5 + wall.nx * c * .1, wall.nx * 1.4 - wall.nz * c * .7, s * .7, wall.nz * 1.4 + wall.nx * c * .7, { ...o, s0: o.s0 * .5, s1: o.s1 * (.35 + .4 * k), a: min(.5, o.a * (1 + k)), floor: y + .06 });
      else puff(P.x + cos(a) * .5, y + .15, P.z + sin(a) * .5, c, .5 + random() * 2 * k, s, { ...o, s0: o.s0 * .6, s1: o.s1 * (.5 + .5 * k), a: min(.5, o.a * (1 + k)), floor: y + .06 });
    }
  }
  function tips(P, v, f, dt) {
    const s = hypot(v.x, v.y, v.z), k = clamp((abs(f.bank) - .75) * 3) * clamp((s - 95) / 80); if (k <= .05) return;
    const ux = v.x / s, uy = v.y / s, uz = v.z / s, l = hypot(ux, uz) || 1, n = min(low ? 2 : 4, Math.ceil(s * dt / 1.1));
    for (const e of [-1, 1]) for (let i = 0; i < n; i++) {
      const b = .4 + (i + random()) / n * s * dt, w = .34 * e;
      puff(P.x - uz / l * w * cos(f.bank) - ux * b, P.y + 1 - uy * b - w * sin(f.bank), P.z + ux / l * w * cos(f.bank) - uz * b, 0, 0, 0, { ...LOOK.vapour, s0: .16, s1: .7, a: .3 * k, life: .45 });
    }
  }

  // 물 위 스침: 몸 뒤로 솟는 물보라. 지나온 길을 고르게 채우고, 물살 띠는 배의 것(wakes)을 같이 쓴다
  let trace = null;
  function skim(P, y, h, v, dt) {
    const s = hypot(v.x, v.z), k = clamp(1 - (h - 1) / 6) * clamp((s - 12) / 60), ux = v.x / (s || 1), uz = v.z / (s || 1);
    if (k <= .03) return;
    if (h < 3.5) { trace ||= { id: 'suit', len: 2.4, wid: .8 }; Object.assign(trace, { x: P.x, y, z: P.z, fx: ux, fz: uz, v: min(9, s * .1), moved: true, t: 0 }); }
    for (let i = times('skim', (low ? 220 : 420) * k, dt); i > 0; i--) {
      const back = 1.2 + random() * s * dt, e = random() < .5 ? -1 : 1, q = (1.2 + random() * 3.4) * (.4 + .6 * k), w = random();
      puff(P.x - ux * back - uz * e * .25, y + .1, P.z - uz * back + ux * e * .25, ux * s * .16 - uz * e * q, (2 + w * w * 7) * k, uz * s * .16 + ux * e * q, { ...LOOK.jetSpray, s0: .22, s1: 1.1 + 1.9 * (1 - w), a: .2 + .22 * k, life: .75, fall: 7, floor: y + .03 });
    }
  }

  // 차의 뒷바퀴. 내 차는 미끄러질 때 연기나 흙먼지, 젖은 길에서는 모든 가까운 차가 물보라
  function wheels(key, x, y, z, fx, fz, v, slide, ground, wid, len, dt) {
    const wet = ground === 'wet' || ground === 'water', big = wid > 2.1 ? 1.5 : 1;
    let o = null, rate = 0;
    if (wet) { if (v > 7) { o = LOOK.spray; rate = 60 * min(1, (v - 7) / 16) * big; } }
    else if (ground === 'snow') { if (v > 5) { o = LOOK.snow; rate = 14 * min(1, v / 18); } }
    else if (ground === 'dust') { if (v > 4) { o = LOOK.dirt; rate = 16 * min(1, v / 16) + 30 * slide; } }
    else if (slide > .02) { o = LOOK.spin; rate = 80 * min(1, slide * 3); }
    if (!o) return;
    const m = o === LOOK.snow ? .4 : big;
    for (let i = times(key, rate, dt); i > 0; i--) {
      const s = (random() < .5 ? -1 : 1) * wid * .4, b = -len * .32 - random() * v * dt;
      puff(x - fz * s + fx * b, y + .15, z + fx * s + fz * b, fx * v * .35 + jit(.7), .5 + random() * (wet ? 1.6 : .8), fz * v * .35 + jit(.7), { ...o, s0: o.s0 * m, s1: o.s1 * m, floor: y + .03 });
    }
  }

  function cars(g, P, dt) {
    const st = g.st, W = g.weather, c = st.car;
    if (st.mode === 'drive' && !g.fleet?.isAircraft && !g.fleet?.isBoat && c?.pos && !c.wrecked) {
      const s = g.fleet.currentSpec, v = abs(c.speed || 0), sl = max(c.slip ?? abs(c.drift || 0), (g.fleet.motion?.spin || 0) * .3), road = g.streamer?.collider?.roadAt?.(c.pos.x, c.pos.z, c.pos.y + 1.6, c.pos.y) > c.pos.y - 1;
      const ground = groundState(g.coverAt?.(c.pos.x, c.pos.z) ?? 0, W, W?.winter?.at(c.pos.x,c.pos.y,c.pos.z)), sg = c.speed < 0 ? -1 : 1;
      if (v > 4 || sl > .2) wheels('me', c.pos.x, c.pos.y, c.pos.z, -sin(c.yaw) * sg, -cos(c.yaw) * sg, v, (v > 6 || g.fleet.motion?.spin > .3) && sl > .12 ? sl - .12 : 0, ground === 'dust' && (road || c.pos.y > (g.heightAt?.(c.pos.x, c.pos.z) ?? c.pos.y) + .6) ? 'hard' : ground, s?.width || 1.8, s?.length || 4.5, dt);
    }
    if (!W?.winter && max(W?.wet || 0, W?.wetCover || 0) <= .3) return;
    let n = 0;
    for (const a of g.traffic?.agents || []) {
      const m = a.motion; if (!m || !a.active || abs(m[1]) < 7 || abs(m[4] - P.x) > 70 || abs(m[6] - P.z) > 70) continue;
      if (++n > (low ? 4 : 10)) break;
      wheels(a.slot != null ? 'a' + a.kind + a.slot : 'a' + n, m[4], m[5], m[6], sin(m[9]), cos(m[9]), abs(m[1]), 0, W?.winter ? groundState(0,W,W.winter.at(m[4],m[5],m[6])) : 'wet', a.wid || 1.8, a.len || 4.5, dt);
    }
  }

  function smoke(m, dt, P) {
    for (const t of m.trains) if (t.diesel && t.headOn && hypot(t.x - P.x, t.z - P.z) < 600) {
      const pull = !t.dwell && t.v < t.vmax * .97, o = LOOK[pull ? 'soot' : 'haze'];
      for (let i = times('loco' + m.trains.indexOf(t), pull ? 20 : 16, dt); i > 0; i--) puff(t.x + jit(.25) + t.fx * jit(t.v * dt * .5), t.y + 4.4, t.z + jit(.25) + t.fz * jit(t.v * dt * .5), t.fx * t.v * .55, 2.4 + random() * 1.6, t.fz * t.v * .55, o);
    }
    for (const w of m.work) if (w.v > .2 && hypot(w.x - P.x, w.z - P.z) < 160) {
      const yard = w.kind === 'yard', h = yard ? 3.6 : 2.1, b = yard ? -1 : 1;
      for (let i = times(w.id, yard ? 7 : 6, dt); i > 0; i--) puff(w.x + w.fx * b + jit(.05), w.y + h, w.z + w.fz * b + jit(.05), w.fx * w.v * .5, 1.3 + random() * .6, w.fz * w.v * .5, LOOK.pipe);
    }
  }

  // 배가 지나온 자리: STEP m 마다 한 점. 가까운 배 WAKES 척만 그린다
  const tracks = new Map();
  function wakes(m, dt, P) {
    const near = [], seen = new Set();
    const boats = trace && (trace.t += dt) < 14 ? [...m.boats, trace] : m.boats; if (trace?.t > .1) trace.v = 0;
    for (const b of boats) {
      seen.add(b.id);
      let t = tracks.get(b.id); if (!t || !b.moved) tracks.set(b.id, t = { pts: [], run: 0, k: 0 });
      t.k += (min(1, max(0, b.v - .6) / 5) - t.k) * min(1, dt * .8);
      const l = t.pts[0], sx = b.x - b.fx * b.len * .42, sz = b.z - b.fz * b.len * .42, d = l ? hypot(sx - l.x, sz - l.z) : 0;
      for (const p of t.pts) p.t += dt;
      if (!l || d >= STEP) { t.run += d; t.pts.unshift({ x: sx, z: sz, t: 0, s: t.run, k: t.k }); if (t.pts.length > SEGS - 1) t.pts.length = SEGS - 1; }
      while (t.pts.length && t.pts[t.pts.length - 1].t > 26) t.pts.pop();
      const q = hypot(b.x - P.x, b.z - P.z);
      if (q < 900 && t.pts.length > 1) near.push([q, b, t, sx, sz]);
      if (q < 260 && b.v > 2) for (const s of [-1, 1]) for (let i = times(b.id + s, 16 * min(1, b.v / 8.5), dt); i > 0; i--) { // 뱃머리 물보라
        const f = b.len * (.4 - random() * .16), w = b.wid * (.47 + random() * .06) * s;
        puff(b.x + b.fx * f - b.fz * w, b.y + .3, b.z + b.fz * f + b.fx * w, b.fx * b.v * .5 - b.fz * s * 1.8, .8 + random() * 1.4, b.fz * b.v * .5 + b.fx * s * 1.8, { ...LOOK.bow, floor: b.y });
      }
    }
    for (const k of tracks.keys()) if (!seen.has(k)) tracks.delete(k);
    near.sort((a, b) => a[0] - b[0]);
    let any = false;
    for (let j = 0; j < WAKES; j++) {
      const e = near[j], base = j * SEGS;
      for (let i = 0; i < SEGS; i++) {
        const v = (base + i) * 2; wf[v] = wf[v + 1] = 0;
        if (!e) { wp.fill(0, v * 3, v * 3 + 6); continue; }
        const [, b, t, sx, sz] = e, P2 = t.pts, last = P2[P2.length - 1], p = i ? P2[i - 1] || last : { x: sx, z: sz, t: 0, k: t.k, s: t.run + hypot(sx - P2[0].x, sz - P2[0].z) };
        // 옆 방향은 앞뒤 점에서. 물살은 배 폭에서 시작해 나이만큼 벌어진다
        const a = i ? P2[i - 2] || { x: sx, z: sz } : { x: b.x, z: b.z }, c = P2[i] || last; let dx = a.x - c.x, dz = a.z - c.z; const l = hypot(dx, dz); if (l < .01) { dx = b.fx; dz = b.fz; } else { dx /= l; dz /= l; }
        const w = b.wid * .42 + p.t * .85, far = clamp(1 - i / min(SEGS - 1, P2.length)), y = b.y + .06, o = v * 3;
        wp[o] = p.x - dz * w; wp[o + 1] = y; wp[o + 2] = p.z + dx * w; wp[o + 3] = p.x + dz * w; wp[o + 4] = y; wp[o + 5] = p.z - dx * w;
        wu[v * 2] = -1; wu[v * 2 + 2] = 1; wu[v * 2 + 1] = wu[v * 2 + 3] = max(0, t.run - p.s);
        wf[v] = wf[v + 1] = p.k * far * clamp(1 - p.t / 26) * (i > P2.length ? 0 : 1); if (wf[v] > .01) any = true;
      }
    }
    wake.visible = any;
    const strips = any ? min(near.length, WAKES) : 0;
    wg.setDrawRange(0, strips * (SEGS - 1) * 6);
    if (strips) upload(wg, 0, strips * SEGS * 2);
  }

  function move(dt, W, offset) {
    // 떠 있는 알갱이는 바람에 밀린다(기상 자료의 10 m 풍속, 방향을 모르면 그대로)
    const ws = min(12, +W?.liveData?.windSpeedMs || 0) * .45, wd = (+W?.liveData?.windDirDeg || 0) * PI / 180, bx = -sin(wd) * ws, bz = cos(wd) * ws;
    let first = CAP, end = 0;
    alive = 0;
    for (let i = 0; i < CAP; i++) {
      if (!life[i]) continue;
      const t = (age[i] += dt) / life[i], j = i * 3;
      if (t >= 1) { life[i] = 0; look[i * 4 + 3] = 0; dim[i] = 0; pos[j + 1] = -1e4; continue; }
      if (!alive) first = i;
      end = i + 1;
      const k = min(1, drag[i] * dt);
      vel[j] += (bx - vel[j]) * k; vel[j + 2] += (bz - vel[j + 2]) * k; vel[j + 1] += ((fall[i] ? 0 : .25) - vel[j + 1]) * k - fall[i] * dt;
      pos[j] += vel[j] * dt; pos[j + 1] = max(floor[i], pos[j + 1] + vel[j + 1] * dt); pos[j + 2] += vel[j + 2] * dt;
      dim[i] = s0[i] + (s1[i] - s0[i]) * (1 - (1 - t) ** 2); look[i * 4 + 3] = a0[i] * min(1, t * 12) * (1 - t) ** 1.3; alive++;
    }
    puffs.visible = alive > 0;
    // Keep ring order for blending, including the frame it wraps. WebGPU
    // renders points as instanced quads starting at instance zero.
    const start = alive && offset ? first : 0;
    geo.setDrawRange(start, end - start);
    if (alive) upload(geo, start, end - start);
  }

  return {
    parts: [puffs, wake], downdraft: (c, dt) => craft(c, globalThis.__game, dt) /* 남이 모는 헬기의 바람(traffic-ext/air-ambulance.js) */, wash, thump, tips, skim, get alive() { return alive; }, puffs, wake,
    update(dt, g = globalThis.__game) {
      if (!g?.st || !(dt > 0)) return;
      dt = min(.1, dt);
      const st = g.st, P = st.mode === 'drive' && st.car?.pos ? st.car.pos : st.pos, dark = clamp(max({ night: 1, sunset: .45 }[g.env?.tod] || 0, g.env?.dark || 0));
      low = !!g.mobile?.lowSpecActive; light.value = 1.9 * (1 - .9 * dark); // 한낮 햇빛을 받은 흰 면의 밝기에 맞춤
      used.clear();
      const m = src.update(performance.now(), P);
      if (m.craft) craft(m.craft, g, dt);
      cars(g, P, dt); smoke(m, dt, P); wakes(m, dt, P); move(dt, g.weather, g.renderer?.isWebGLRenderer);
      if (owe.size > 64) for (const k of owe.keys()) if (!used.has(k)) owe.delete(k);
    },
    dispose() { for (const o of [puffs, wake]) { scene.remove(o); o.geometry.dispose(); o.material.dispose(); } },
  };
}
