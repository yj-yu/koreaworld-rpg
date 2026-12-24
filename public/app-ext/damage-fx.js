// 부서진 탈것의 연기, 불, 폭발을 그린다 (번들 밖, fleet-damage.js 가 만들고 먹인다). 외부 에셋 없음.
// 그리기 1번: 카메라를 보는 네모 한 묶음. 알갱이마다 종류(KIND)가 있고, 멀리 있는 것부터 그려 연기와 불이 서로 바르게 가린다.
//   연기: 뭉게뭉게 갈라지는 결에 햇빛 쪽은 밝고 반대쪽은 어둡다. 불덩이: 밝게 타다가 식으며 검은 연기가 된다.
//   불길: 위로 핥아 오르는 혀. 불티: 날아가는 쪽으로 길게. 파편: 튀어 구르는 조각. 바닥: 불빛과 그을음 자국.
// 결은 켤 때 한 번 계산하는 128 x 128 무늬 한 장. 불의 색은 온도(검붉음, 주황, 노랑)로 정한다. 크기, 속도, 수명은 추정.
const { min, max, random, sin, cos, floor, PI } = Math;
export const CAP = 480, FLATS = 14, KIND = { smoke: 0, ball: 1, flame: 2, spark: 3, chip: 4, glow: 5, scorch: 6, flash: 7 };

/** 이어 붙여도 틈이 없는 무늬: r 뭉게구름 결, g b 그 기울기(빛 받는 방향), a 불길 결 */
export function billowPixels(S = 128) {
  const grid = (n, seed) => { let s = seed; return Array.from({ length: n * n }, () => ((s = (s * 16807) % 2147483647) / 2147483647)); };
  const layer = (n, seed) => {
    const G = grid(n, seed);
    return (x, y) => {
      const u = x * n / S, v = y * n / S, i = floor(u), j = floor(v), f = u - i, g = v - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g);
      const at = (p, q) => G[(q % n) * n + p % n];
      return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
    };
  };
  const L = [[4, .5], [8, .27], [16, .14], [32, .07]], puff = L.map(([n, w], i) => [layer(n, 7 + i * 31), w]), lick = L.map(([n, w], i) => [layer(n, 901 + i * 47), w]);
  const h = new Float32Array(S * S), t = new Float32Array(S * S), out = new Uint8Array(S * S * 4);
  const norm = A => { let lo = 9, hi = -9; for (const v of A) { lo = min(lo, v); hi = max(hi, v); } for (let i = 0; i < A.length; i++) A[i] = (A[i] - lo) / (hi - lo); };
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    for (const [f, w] of puff) h[i] += w * (1 - Math.abs(f(x, y) * 2 - 1)); // 접힌 결: 둥근 덩이 사이에 골이 진다
    for (const [f, w] of lick) t[i] += w * f(x, y);
  }
  norm(h); norm(t);
  for (let y = 0, i = 0; y < S; y++) for (let x = 0; x < S; x++, i++) {
    const dx = h[y * S + (x + 1) % S] - h[y * S + (x + S - 1) % S], dy = h[((y + 1) % S) * S + x] - h[((y + S - 1) % S) * S + x];
    out[i * 4] = h[i] * 255; out[i * 4 + 1] = max(0, min(255, 128 - dx * 700)); out[i * 4 + 2] = max(0, min(255, 128 - dy * 700)); out[i * 4 + 3] = t[i] * 255;
  }
  return out;
}

const VERT = `
  attribute vec2 aCorner;
  attribute vec4 aLook;
  attribute vec4 aForm;
  attribute vec4 aSize;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec4 vForm;
  varying vec2 vTurn;
  varying float vLow;
  void main(){
    float kind=aForm.x;
    vec2 c=aCorner;
    vec4 p=modelViewMatrix*vec4(position,1.);
    vec3 up=normalize((modelViewMatrix*vec4(0.,1.,0.,0.)).xyz),off;
    vTurn=vec2(1.,0.);
    vLook=aLook;
    float near=1.;
    if(kind>4.5&&kind<6.5){
      off=(modelViewMatrix*vec4(c.x*aSize.x,0.,-c.y*aSize.x,0.)).xyz;
      p.xyz+=off;
      p.xyz*=1.-min(.2,.18/max(.1,length(p.xyz)));
    }else if(kind>2.5&&kind<3.5){
      vec3 way=(modelViewMatrix*vec4(aLook.rgb,0.)).xyz;
      vec2 d=normalize(way.xy+vec2(1e-4,0.));
      off=way*(c.y*.5)+vec3(-d.y,d.x,0.)*(c.x*aSize.x)+vec3(d*(c.y*aSize.x),0.);
      p.xyz+=off;
    }else{
      if(kind>1.5&&kind<2.5){
        vec3 tall=normalize(mix(up,vec3(0.,1.,0.),.35));
        off=vec3(c.x*aSize.x,0.,0.)+tall*(c.y*aSize.y);
      }else{
        vTurn=vec2(cos(aSize.z),sin(aSize.z));
        off=vec3(c.x*vTurn.x-c.y*vTurn.y,c.x*vTurn.y+c.y*vTurn.x,0.)*aSize.x;
      }
      if(kind<3.)near=smoothstep(.4,1.4+aSize.x*.9,-p.z);
      p.xyz+=off;
    }
    vLow=kind<2.5?(position.y+dot(up,off)-aSize.w)/max(.12,aSize.x*.3):1.;
    vLook.a*=near;
    vUv=c;
    vForm=aForm;
    gl_Position=projectionMatrix*p;
  }`;
const FRAG = `
  uniform sampler2D uTex;
  uniform vec3 uSun;
  uniform float uLight;
  uniform float uTime;
  varying vec2 vUv;
  varying vec4 vLook;
  varying vec4 vForm;
  varying vec2 vTurn;
  varying float vLow;
  vec3 heatColor(float t){
    t=clamp(t,0.,1.3);
    return vec3(4.4*t,.4*t+2.*t*t,1.1*t*t*t*t);
  }
  void main(){
    float kind=vForm.x,seed=vForm.y,age=vForm.z,heat=vForm.w,r=length(vUv),a,add=0.;
    vec3 rgb;
    if(kind<1.5){
      vec2 at=vUv*.2+vec2(seed,seed*1.7);
      float bend=texture2D(uTex,at*.6+vec2(0.,uTime*.015)).a-.5;
      vec4 n=texture2D(uTex,at+bend*.12+vec2(0.,-age*.05));
      float d=1.-r+(n.r-.55)*(.75+.35*age);
      a=vLook.a*smoothstep(.04,.62-.12*heat,d)*smoothstep(1.,.7,r);
      vec2 g=vUv*.85+(n.gb-.5)*1.5;
      vec3 dir=normalize(vec3(g.x*vTurn.x-g.y*vTurn.y,g.x*vTurn.y+g.y*vTurn.x,.75));
      float lit=.5+.5*dot(dir,uSun);
      rgb=vLook.rgb*uLight*(.3+.95*lit*lit)*(.7+.45*n.r);
      if(heat>.01){
        float t=heat*(1.3-.5*r)*(.3+1.2*n.a)-(1.-heat)*.75*(1.-n.r);
        rgb+=heatColor(max(0.,t));
        add=.35*clamp(t,0.,1.);
      }
      a*=clamp(vLow,0.,1.);
    }else if(kind<2.5){
      float y=vUv.y*.5+.5;
      vec4 n=texture2D(uTex,vec2(vUv.x*.16+seed,y*.3-uTime*.62+seed*3.));
      float m=texture2D(uTex,vec2(vUv.x*.42+seed*2.,y*.55-uTime*1.15)).a;
      float x=vUv.x+(n.a-.5)*1.5*y+(m-.5)*.45*y;
      float wide=.62*smoothstep(-.06,.2,y)*(1.-.72*y);
      float t=(1.-abs(x)/max(.02,wide))*(1.12-.75*y)+(m-.5)*.75;
      t*=smoothstep(1.,.72,y)*smoothstep(1.,.8,abs(vUv.x))*heat;
      a=vLook.a*smoothstep(.0,.5,t)*clamp(vLow+.35,0.,1.);
      rgb=heatColor(.16+.85*t);
      add=.72;
    }else if(kind<3.5){
      a=vLook.a*smoothstep(1.,.1,abs(vUv.x))*smoothstep(1.,.2,abs(vUv.y));
      rgb=heatColor(heat)*1.6;
      add=1.;
    }else if(kind<4.5){
      a=vLook.a*step(abs(vUv.x*(1.+seed)+vUv.y*.4)+abs(vUv.y)*(.5+seed*.5),.8);
      rgb=vLook.rgb*uLight+heatColor(heat*.3)*.5;
    }else if(kind<5.5){
      a=vLook.a*exp(-r*r*5.)*smoothstep(1.,.6,r);
      rgb=vLook.rgb;
      add=1.;
    }else if(kind<6.5){
      vec4 n=texture2D(uTex,vUv*.35+seed);
      a=vLook.a*smoothstep(.0,.5,1.-r+(n.r-.6)*.8)*smoothstep(1.,.8,r);
      rgb=vLook.rgb*uLight;
    }else{
      a=vLook.a*(exp(-r*r*22.)+.35*exp(-r*r*5.))*smoothstep(1.,.7,r);
      rgb=vLook.rgb;
      add=1.;
    }
    if(a<.004)discard;
    gl_FragColor=vec4(rgb,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    gl_FragColor=vec4(gl_FragColor.rgb*a,a*(1.-add));
  }`;

export function createDamageFx({ THREE, scene }) {
  const Q = CAP + FLATS, V = Q * 4, geo = new THREE.BufferGeometry();
  const pos = new Float32Array(V * 3), look = new Float32Array(V * 4), form = new Float32Array(V * 4), size = new Float32Array(V * 4), corner = new Float32Array(V * 2), idx = new Uint16Array(Q * 6);
  for (let i = 0; i < Q; i++) { corner.set([-1, -1, 1, -1, 1, 1, -1, 1], i * 8); idx.set([0, 1, 2, 0, 2, 3].map(k => i * 4 + k), i * 6); }
  const live = [['position', pos, 3], ['aLook', look, 4], ['aForm', form, 4], ['aSize', size, 4]].map(([name, array, n]) => {
    const a = new THREE.BufferAttribute(array, n); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(name, a); return a;
  });
  geo.setAttribute('aCorner', new THREE.BufferAttribute(corner, 2)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.setDrawRange(0, 0);
  const tex = new THREE.DataTexture(billowPixels(), 128, 128);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.magFilter = THREE.LinearFilter; tex.minFilter = THREE.LinearMipmapLinearFilter; tex.generateMipmaps = true; tex.needsUpdate = true;
  const U = { uTex: { value: tex }, uSun: { value: new THREE.Vector3(.4, .8, .4) }, uLight: { value: 1 }, uTime: { value: 0 } };
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, premultipliedAlpha: true, uniforms: U, vertexShader: VERT, fragmentShader: FRAG });
  // 투명 물(강,호수 renderOrder 1~2, 깊이 씀)보다 뒤에 그려야 깊이 안 쓰는 연기가 물에 덮여 물이 연기를 뚫고 보이지 않는다.
  const mesh = Object.assign(new THREE.Mesh(geo, mat), { frustumCulled: false, name: 'car-damage-fx', renderOrder: 3, visible: false });
  let sun = null;
  mesh.onBeforeRender = (r, s, c) => {
    sun ||= scene.children.find(o => o.isDirectionalLight);
    const v = U.uSun.value; if (sun) v.copy(sun.position).sub(sun.target.position); else v.set(.4, .8, .4);
    v.transformDirection(c.matrixWorldInverse);
  };
  scene.add(mesh);

  // every slot starts spent (t = life): with t 0 the first update drew all of them as puffs at the world origin, and they stayed drawn for good once the player got out of the car within a second
  const P = Array.from({ length: CAP }, () => ({ t: 1, life: 1, kind: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 2, a: 0, r: 0, g: 0, b: 0, pale: 0, heat: 0, up: 0, drag: 1, spin: 0, turn: 0, seed: 0, tall: 1, floor: -1e9, d: 0 }));
  const tints = {}, tint = hex => (tints[hex] ||= new THREE.Color(hex)), flats = [], order = [];
  let next = 0, alive = 0;

  /** 알갱이 하나. o: kind, c 색, s0 s1 처음과 끝 반지름(m), life 초, a 진하기, up 떠오르는 빠르기, drag 공기 저항, heat 온도 0..1, pale 흩어지며 옅은 회색이 되는 정도, tall 세로 비율, floor 바닥 높이 */
  function emit(x, y, z, vx, vy, vz, o) {
    const p = P[next], c = tint(o.c ?? 0x201d1b); next = (next + 1) % CAP;
    p.kind = o.kind || 0; p.t = 0; p.life = o.life * (.8 + random() * .4); p.x = x; p.y = y; p.z = z; p.vx = vx; p.vy = vy; p.vz = vz;
    p.s0 = o.s0; p.s1 = (o.s1 ?? o.s0) * (.8 + random() * .4); p.a = o.a ?? 1; p.r = c.r; p.g = c.g; p.b = c.b; p.pale = o.pale || 0; p.heat = o.heat || 0;
    p.up = o.up ?? .9; p.drag = o.drag ?? 1.1; p.spin = random() * 2 * PI; p.turn = (random() - .5) * (o.turn ?? .5); p.seed = random(); p.tall = o.tall || 1; p.floor = o.floor ?? -1e9;
  }
  /** 이번 화면에만 바닥에 까는 것: 불빛(glow), 그을음 자국(scorch) */
  function flat(kind, x, y, z, s, hex, gain, a, seed = 0) { if (flats.length < FLATS) flats.push({ kind, x, y, z, s, c: tint(hex), gain, a, seed }); }

  function write(n, x, y, z, r, g, b, a, kind, seed, age, heat, w, h, spin, floorY) {
    for (let k = n * 4, e = k + 4; k < e; k++) {
      const i = k * 3, j = k * 4;
      pos[i] = x; pos[i + 1] = y; pos[i + 2] = z;
      look[j] = r; look[j + 1] = g; look[j + 2] = b; look[j + 3] = a;
      form[j] = kind; form[j + 1] = seed; form[j + 2] = age; form[j + 3] = heat;
      size[j] = w; size[j + 1] = h; size[j + 2] = spin; size[j + 3] = floorY;
    }
  }
  /** light 햇빛 밝기, bx bz 바람(m/s), flame 과 night 갓 나온 연기가 불빛을 받는 정도, cam 카메라 */
  function step(dt, { light = 1, bx = 0, bz = 0, flame = 0, night = 0, cam = null } = {}) {
    U.uLight.value = light; U.uTime.value = (U.uTime.value + dt) % 1000;
    const e = cam?.matrixWorld.elements;
    order.length = 0;
    for (const p of P) {
      if (p.t >= p.life) continue;
      p.t += dt; if (p.t >= p.life) continue;
      const K = p.kind, k = min(1, dt * p.drag);
      p.vx += (bx - p.vx) * k; p.vz += (bz - p.vz) * k;
      if (K === 3 || K === 4) p.vy -= 9.81 * dt; else p.vy += (p.up - p.vy) * k * .6;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.spin += p.turn * dt;
      if (p.y < p.floor + .04 && p.vy < 0 && (K === 3 || K === 4)) { p.y = p.floor + .04; p.vy *= -.32; p.vx *= .55; p.vz *= .55; p.turn *= .4; }
      p.d = e ? (p.x - e[12]) * e[8] + (p.y - e[13]) * e[9] + (p.z - e[14]) * e[10] : 0; // 카메라 뒤로 갈수록 크다
      order.push(p);
    }
    alive = order.length;
    if (e) order.sort((a, b) => a.d - b.d);
    let n = 0;
    for (const f of flats) write(n++, f.x, f.y + .05, f.z, f.c.r * f.gain, f.c.g * f.gain, f.c.b * f.gain, f.a, f.kind, f.seed, 0, 0, f.s, f.s, 0, -1e9);
    flats.length = 0;
    for (const p of order) {
      const f = p.t / p.life, K = p.kind, s = p.s0 + (p.s1 - p.s0) * (1 - (1 - f) ** 2.2);
      if (K === 3) { // 불티: 0.04 초 동안 지나온 길이만큼 길다
        write(n++, p.x, p.y, p.z, p.vx * .04, p.vy * .04, p.vz * .04, p.a * (1 - f) ** .5, K, p.seed, f, p.heat * (1 - .75 * f), p.s0, 0, 0, p.floor);
      } else if (K === 4) write(n++, p.x, p.y, p.z, p.r, p.g, p.b, min(1, (1 - f) * 6), K, p.seed, f, p.heat * max(0, 1 - f * 3), p.s0, p.s0, p.spin, p.floor);
      else if (K === 7) write(n++, p.x, p.y, p.z, p.r * p.heat, p.g * p.heat, p.b * p.heat, p.a * (1 - f) ** 2, K, 0, f, 0, s, s, 0, p.floor);
      else if (K === 2) write(n++, p.x, p.y, p.z, 0, 0, 0, p.a * min(1, f * 9), K, p.seed, f, p.heat * (1 - f) ** .55, s, s * p.tall, 0, p.floor);
      else {
        const m = p.pale * f, glow = K ? 0 : flame * (.05 + .22 * night) * max(0, 1 - p.t * 1.2) / max(.2, light); // 갓 나온 연기는 불빛을 받는다
        write(n++, p.x, p.y, p.z, p.r + (.2 - p.r) * m + glow, p.g + (.195 - p.g) * m + glow * .34, p.b + (.19 - p.b) * m + glow * .07,
          p.a * min(1, f * 12 + (K ? .5 : 0)) * (1 - f) ** 1.15, K, p.seed, f, K ? p.heat * max(0, 1 - f * 1.9) : 0, s, s, p.spin, p.floor);
      }
    }
    geo.setDrawRange(0, n * 6); mesh.visible = n > 0;
    if (n) for (const a of live) { a.clearUpdateRanges?.(); a.addUpdateRange?.(0, n * 4 * a.itemSize); a.needsUpdate = true; }
  }
  /** 자리가 모자랄수록 덜 내뿜게 하는 배수: 여러 대가 함께 타도 연기가 중간에 끊겨 사라지지 않는다 */
  const crowd = () => 1 + max(0, alive / CAP - .55) * 7;

  return { mesh, emit, flat, step, crowd, get alive() { return alive; }, dispose() { scene.remove(mesh); geo.dispose(); mat.dispose(); tex.dispose(); } };
}

const jit = k => (random() - .5) * 2 * k;
/** 한 번에 터지는 모습. big 덩치 배수, low 저사양, floor 바닥 높이(하늘이면 -1e9) */
export function burst(fx, x, y, z, { big = 1, low = false, floor = y } = {}) {
  const n = k => Math.round(k * (low ? .6 : 1)), ring = (v, up) => { const a = random() * 2 * PI, q = v * (.45 + random() * .55); return [cos(a) * q, up, sin(a) * q]; };
  const ground = floor > -1e8;
  fx.emit(x, y + 1.2, z, 0, 0, 0, { kind: KIND.flash, c: 0xffc27a, s0: 9 * big, s1: 13 * big, life: .22, a: 1, heat: 7, up: 0 });
  for (let i = n(18); i > 0; i--) { // 불덩이: 솟으며 식어 검은 연기로 바뀐다
    const [vx, , vz] = ring(6.5 * big, 0);
    fx.emit(x + jit(.7), y + .8 + random() * .7, z + jit(.7), vx, 3 + random() * 7, vz, { kind: KIND.ball, c: 0x1a1715, s0: .7 * big, s1: 3.1 * big, life: 2.1, a: .92, heat: 1, up: 3, drag: 2.1, turn: 1.4, floor });
  }
  for (let i = n(16); i > 0; i--) { // 뒤따라 오르는 검은 연기 기둥
    const [vx, , vz] = ring(2.6 * big, 0);
    fx.emit(x + jit(.9), y + 1 + random() * 1.8, z + jit(.9), vx, 2.5 + random() * 5, vz, { c: 0x171514, s0: .9 * big, s1: 4.4 * big, life: 6, a: .62, pale: .5, up: 2.1, drag: 1.1, floor });
  }
  if (ground) for (let i = n(16); i > 0; i--) { // 바닥을 타고 퍼지는 먼지
    const [vx, , vz] = ring(15 * big, 0);
    fx.emit(x + vx * .06, y + .35, z + vz * .06, vx, .5 + random(), vz, { c: 0x8f867a, s0: .5 * big, s1: 2.5 * big, life: 2.1, a: .34, pale: .3, up: .35, drag: 2.6, floor });
  }
  for (let i = n(34); i > 0; i--) { const [vx, , vz] = ring(15, 0); fx.emit(x, y + .9, z, vx, 3 + random() * 11, vz, { kind: KIND.spark, s0: .03 + random() * .025, life: 1.5, heat: 1.1, drag: .5, floor }); }
  for (let i = n(16); i > 0; i--) { const [vx, , vz] = ring(9, 0); fx.emit(x, y + .8, z, vx, 4 + random() * 7, vz, { kind: KIND.chip, c: i % 3 ? 0x1b1a19 : 0x6b6a68, s0: .05 + random() * .1, life: 3.6, heat: random() * .6, drag: .15, turn: 26, floor }); }
}
/** 배에 물이 차 넘칠 때: 물보라 기둥과 김 */
export function splash(fx, x, y, z) {
  for (let i = 0; i < 30; i++) fx.emit(x + jit(1.4), y + .2, z + jit(1.4), jit(2.6), 1.5 + random() * 4.5, jit(2.6), { c: 0xdfe9ee, s0: .35, s1: 1.7, life: 1.7, a: .5, up: -2.5, drag: 1.3, floor: y - .3 });
}
