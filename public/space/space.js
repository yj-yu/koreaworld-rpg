// 우주 (public/space): 나로우주센터 발사대, 나로호 발사, 태양계 비행. 번들 밖 모듈이다.
// index.html의 작은 스크립트가 나로우주센터 3 km 안에 오거나 Shift+L, 폰 앱, 권능 칸을 누를 때만 이 파일을 받는다.
// 발사부터 귀환까지는 main.js 루프를 window.__loopHook으로 넘겨받는다. 우주에 있는 동안 한국 세상 갱신은 멈추고,
// 청크 스트리밍 기준점을 세상 밖으로 옮겨 지형, 건물 지오메트리를 돌려준다. 귀환하면 내릴 곳에서 다시 불러온다.
// 거리와 크기는 보기 좋게 줄였다. 행성 위치는 오늘 날짜의 평균 경도로 둔 원 궤도 근사(J2000 궤도 요소)이고,
// 지구 자전은 그리니치 항성시로 돌려 낮과 밤이 실제 시각과 맞는다. 지구 해안선은 Natural Earth(퍼블릭 도메인).
const D = document, M = Math, PI = M.PI, RAD = PI / 180, J2000 = 946728e6;
const NARO = [34.4319, 127.5347]; // 나로우주센터 (전남 고흥 외나로도), 발사대 위치는 근사
const KOREA = [36.4, 127.9];
let G = null, T = null, mode = 0, pad = null, S = null, spaceP = null, ui = null, keysOff = false;
const kd = new Set(), mouse = { dx: 0, dy: 0, drag: false };
const sm = (a, b, x) => { const t = M.min(1, M.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const ease = x => (x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);

// ---------- 공용 ----------
const CSS = `body.sp-on>:not(#c):not(#bigmap):not(#ui-menu):not(#toast):not(.sp-ui){visibility:hidden!important}
body.sp-pick #bigmap{visibility:visible!important}
.sp-ui{position:fixed;z-index:40;color:#e5e7eb;font:500 12.5px/1.45 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif}
#sp-veil{inset:0;pointer-events:none;opacity:0;transition:opacity .25s;z-index:39}
#sp-cd{left:50%;top:22%;transform:translateX(-50%);text-align:center;pointer-events:none;text-shadow:0 2px 16px #000a}
#sp-cd b{display:block;font-size:84px;font-weight:900;color:#fff;letter-spacing:-.02em}#sp-cd small{font-size:14px;color:#cbd5e1}
#sp-btn{left:50%;bottom:120px;transform:translateX(-50%);all:unset;position:fixed;z-index:40;left:50%;bottom:118px;transform:translateX(-50%);cursor:pointer;
padding:11px 18px;border-radius:14px;background:linear-gradient(150deg,#1e293bf2,#0b1220f2);border:1px solid #fbbf2466;color:#fde68a;font:800 14px system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 10px 30px #0007}
#sp-btn small{color:#94a3b8;font-weight:600;margin-left:6px}
#sp-hud{left:14px;top:12px;max-width:min(340px,80vw);padding:10px 13px;border-radius:14px;background:#0b1020cc;border:1px solid #ffffff1a}
#sp-hud b{color:#fff;font-size:14px}#sp-hud .t{color:#a5b4fc;font-variant-numeric:tabular-nums}#sp-hud p{margin:5px 0 0;color:#cbd5e1}
#sp-hud .n{font-size:11px;color:#94a3b8;margin-top:6px}
#sp-list{right:12px;top:12px;display:grid;gap:4px;padding:8px;border-radius:14px;background:#0b1020cc;border:1px solid #ffffff1a}
#sp-list button,#sp-bar button{all:unset;cursor:pointer;padding:5px 10px;border-radius:9px;background:#ffffff10;border:1px solid #ffffff14;font-size:12.5px;white-space:nowrap}
#sp-list button:hover,#sp-bar button:hover{background:#ffffff24}#sp-list button.on,#sp-bar button.on{background:#fbbf2433;border-color:#fbbf2488;color:#fde68a}
#sp-list kbd{font:600 10px ui-monospace,monospace;color:#94a3b8;margin-right:6px}
#sp-bar{left:50%;bottom:16px;transform:translateX(-50%);display:flex;flex-wrap:wrap;justify-content:center;gap:5px;padding:7px;border-radius:14px;background:#0b1020cc;border:1px solid #ffffff1a;max-width:94vw}
#sp-bar .home{background:#16a34a40;border-color:#22c55e77;color:#bbf7d0}
#sp-thr{right:16px;bottom:84px;all:unset;position:fixed;z-index:40;right:16px;bottom:84px;width:68px;height:68px;border-radius:50%;display:none;place-items:center;font-size:26px;background:#f9731640;border:1px solid #fb923c88;touch-action:none}
body.mb-touch #sp-thr{display:grid}
#sp-labels{inset:0;pointer-events:none;z-index:38}
#sp-labels span{position:absolute;transform:translate(-50%,-130%);padding:1px 7px;border-radius:8px;background:#0008;color:#e2e8f0;font-size:11.5px;white-space:nowrap;pointer-events:auto;cursor:pointer}
#sp-labels span.k{color:#fde68a;background:#78350f99}
#sp-home{left:50%;top:50%;transform:translate(-50%,-50%);display:grid;gap:8px;padding:16px;border-radius:16px;background:#0b1020f2;border:1px solid #ffffff22;min-width:250px}
#sp-home button{all:unset;cursor:pointer;padding:9px 12px;border-radius:10px;background:#ffffff12;border:1px solid #ffffff1a;text-align:center}
#sp-home button:hover{background:#ffffff26}
body.mb-touch #sp-list{top:auto;bottom:70px;right:8px;grid-template-columns:repeat(2,auto)}body.mb-touch #sp-list kbd{display:none}`;
function el(id, html = '', tag = 'div') {
  let e = D.getElementById(id);
  if (!e) { e = D.createElement(tag); e.id = id; e.className = 'sp-ui'; D.body.appendChild(e); }
  if (html != null) e.innerHTML = html;
  return e;
}
const rmEl = id => D.getElementById(id)?.remove();
function toast(m) { const t = D.getElementById('toast'); if (!t) return; t.textContent = m; t.style.opacity = 1; clearTimeout(toast.t); toast.t = setTimeout(() => { t.style.opacity = 0; }, 2600); }
const naroXZ = () => { const O = G.manifest.origin; return [(NARO[1] - O.lon) * O.kx, -(NARO[0] - O.lat) * O.kz]; };
// 발사대 자리: 나로우주센터 좌표에서 가장 가까운, 건물이 없고 평평한 땅 (청크가 들어온 뒤 한 번 정한다)
let site = null;
function findSite() {
  if (site) return site;
  const [x0, z0] = naroXZ(), st = G.streamer, col = st.collider, cand = [];
  for (let i = -15; i <= 15; i++) for (let j = -15; j <= 15; j++) cand.push([x0 + i * 40, z0 + j * 40, i * i + j * j]);
  cand.sort((a, b) => a[2] - b[2]);
  for (const [x, z] of cand) {
    if (!st.isChunkLoaded(M.floor(x / 500), M.floor(z / 500))) continue;
    let lo = 1e9, hi = -1e9, ok = true;
    for (let a = -2; a <= 2 && ok; a++) for (let b = -2; b <= 2; b++) {
      const px = x + a * 13, pz = z + b * 13, h = G.heightAt(px, pz);
      if (h < 3 || col.roofAt(px, pz, Infinity) > -1e9) { ok = false; break; }
      lo = M.min(lo, h); hi = M.max(hi, h);
    }
    if (ok && hi - lo < 9) return (site = [x, z]);
  }
  return null;
}

// 꼭짓점 색으로 칠한 상자, 원기둥 여러 개를 메시 하나로 합친다 (Draw Call 1)
function merge(parts) {
  const pos = [], nor = [], col = [], idx = [], c = new T.Color(); let o = 0;
  for (const [g, x, y, z, hex] of parts) {
    g.translate(x, y, z); const p = g.attributes.position, n = g.attributes.normal; c.setHex(hex);
    for (let i = 0; i < p.count; i++) { pos.push(p.getX(i), p.getY(i), p.getZ(i)); nor.push(n.getX(i), n.getY(i), n.getZ(i)); col.push(c.r, c.g, c.b); }
    if (g.index) for (let i = 0; i < g.index.count; i++) idx.push(g.index.getX(i) + o); else for (let i = 0; i < p.count; i++) idx.push(i + o);
    o += p.count; g.dispose();
  }
  const b = new T.BufferGeometry();
  b.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); b.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); b.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  b.setIndex(idx); b.computeBoundingSphere(); return b;
}
const box = (w, h, d, x, y, z, c) => [new T.BoxGeometry(w, h, d), x, y, z, c];
const cyl = (r0, r1, h, y, c, s = 24) => [new T.CylinderGeometry(r0, r1, h, s), 0, y + h / 2, 0, c];
// 독자 디자인의 2단 발사체 (실제 기체를 본뜨지 않은 단순형). 1단 0 ~ 26.8 m, 2단 26.8 ~ 37.6 m
const W = 0xeef0f2, DK = 0x2b2f36, RD = 0xc8323c, BL = 0x1f4fa8;
const stage1Parts = () => [cyl(.85, 1.25, 1.8, 0, DK), cyl(1.45, 1.45, 25, 1.8, W), cyl(1.47, 1.47, 1.6, 2.4, DK), cyl(1.47, 1.47, .5, 15, RD), cyl(1.47, 1.47, .5, 15.6, BL), cyl(1.46, 1.46, 1.8, 25, DK)];
const stage2Parts = () => [cyl(.5, .75, 1.1, 25.7, DK, 16), cyl(1.0, 1.45, 1, 26.8, DK), cyl(1, 1, 5.2, 27.8, W), cyl(.16, 1, 4.6, 33, W), [new T.SphereGeometry(.17, 12, 8), 0, 37.6, 0, W]];
function hangulPlate() {
  const c = D.createElement('canvas'); c.width = 64; c.height = 400; const g = c.getContext('2d');
  g.fillStyle = '#1b2230'; g.font = '900 56px system-ui,"Apple SD Gothic Neo","Malgun Gothic",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  [...'대한민국'].forEach((ch, i) => g.fillText(ch, 32, 50 + i * 100));
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const m = new T.Mesh(new T.PlaneGeometry(1.1, 6.9), new T.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.position.set(0, 10, 1.475); return m;
}

// ---------- 발사대 (한국 세상 안) ----------
function buildPad() {
  const [x, z] = site;
  const g = new T.Group(); g.name = 'naro-pad';
  const P = [box(40, 10, 40, 0, -5, 0, 0x9a9a95), box(6, .25, 16, 0, .02, 8, 0x3a3c40)];
  for (const [mx, mz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) P.push(box(.8, .9, .8, mx, .45, mz, 0x6b6f75));
  const tx = -7.5; // 발사탑: 기둥 4개, 가로대, 팔 3개
  for (const [cx, cz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) P.push(box(.5, 46, .5, tx + cx, 23, cz, 0x878d94));
  for (let y = 3; y < 46; y += 4) { P.push(box(4.5, .3, .3, tx, y, -2, 0x878d94), box(4.5, .3, .3, tx, y, 2, 0x878d94), box(.3, .3, 4.5, tx - 2, y, 0, 0x878d94), box(.3, .3, 4.5, tx + 2, y, 0, 0x878d94)); }
  for (const y of [12, 24, 31]) P.push(box(4.6, .7, 1.4, tx + 4.3, y, 0, 0xd0702f));
  P.push(box(.25, 6, .25, tx, 49, 0, 0x878d94), box(6, 3, 5, tx - 10, 1.5, 6, 0xc9ccd0), box(6.2, .4, 5.2, tx - 10, 3.1, 6, 0x5a6068));
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .8, metalness: .05 });
  const base = new T.Mesh(merge(P), mat); base.receiveShadow = base.castShadow = true;
  const rm = new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .1 });
  const rocket = new T.Group(), s1 = new T.Mesh(merge(stage1Parts()), rm), s2 = new T.Mesh(merge(stage2Parts()), rm);
  s1.castShadow = s2.castShadow = true; s1.add(hangulPlate()); rocket.add(s1, s2); rocket.position.y = .9;
  // 불꽃: 노즐 아래로 뻗는 원뿔, 가산 혼합 셰이더 (발사 전에는 크기 0으로 숨겨 두고 셰이더만 미리 컴파일)
  const fg = new T.CylinderGeometry(1, .12, 1, 18, 1, true); fg.translate(0, -.5, 0);
  const flame = new T.Mesh(fg, new T.ShaderMaterial({
    uniforms: { uT: { value: 0 } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide,
    vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uT;varying vec2 vU;void main(){float y=vU.y,f=.85+.15*sin(uT*60.+vU.x*40.);vec3 c=mix(vec3(1.,.35,.05),vec3(1.,.95,.75),pow(y,2.2));gl_FragColor=vec4(c*f*(.25+y*1.3)*smoothstep(0.,.35,y),1.);}',
  }));
  flame.scale.setScalar(1e-4); flame.frustumCulled = false; rocket.add(flame);
  // 연기: 입자 600개, 나이에 따라 커지고 옅어진다
  const N = 600, pos = new Float32Array(N * 3), age = new Float32Array(N * 2), vel = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) { pos[i * 3 + 1] = -1e5; age[i * 2] = -99; }
  const sgeo = new T.BufferGeometry(); sgeo.setAttribute('position', new T.BufferAttribute(pos, 3)); sgeo.setAttribute('ag', new T.BufferAttribute(age, 2));
  const smoke = new T.Points(sgeo, new T.ShaderMaterial({
    uniforms: { uT: { value: 0 }, uH: { value: 600 } }, transparent: true, depthWrite: false,
    vertexShader: 'attribute vec2 ag;uniform float uT,uH;varying float vA;void main(){float a=uT-ag.x;vA=a<0.?0.:clamp(1.-a/ag.y,0.,1.);vec4 mv=modelViewMatrix*vec4(position,1.);gl_PointSize=clamp(uH*(4.+a*7.)/-mv.z,1.,400.);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=smoothstep(.5,.1,d)*vA*.55;if(a<.01)discard;gl_FragColor=vec4(vec3(.86,.85,.83)*(.75+vA*.25),a);}',
  }));
  smoke.frustumCulled = false;
  g.add(base, rocket, smoke);
  pad = { g, base, rocket, s1, s2, flame, smoke, pos, age, vel, N, sp: 0, x, z, y: -1e9 };
  placePad(); G.scene.add(g);
}
function placePad() {
  let y = -1e9; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) y = M.max(y, G.heightAt(pad.x + i * 18, pad.z + j * 18));
  y = M.max(y, 1.5); if (M.abs(y - pad.y) > .3) { pad.y = y; pad.g.position.set(pad.x, y, pad.z); }
}
function dropPad() {
  if (!pad) return; G.scene.remove(pad.g);
  pad.g.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); pad = null;
}
function emit(x, y, z, vx, vy, vz, life, t) {
  const i = pad.sp = (pad.sp + 1) % pad.N; pad.pos.set([x, y, z], i * 3); pad.vel.set([vx, vy, vz], i * 3); pad.age[i * 2] = t; pad.age[i * 2 + 1] = life;
}
function stepSmoke(dt) {
  const { pos, vel, N } = pad, k = M.max(0, 1 - dt * .9);
  for (let i = 0; i < N * 3; i += 3) { if (pos[i + 1] < -1e4) continue; pos[i] += vel[i] * dt; pos[i + 1] += vel[i + 1] * dt; pos[i + 2] += vel[i + 2] * dt; vel[i] *= k; vel[i + 2] *= k; vel[i + 1] = vel[i + 1] * k + 1.5 * dt; }
  pad.smoke.geometry.attributes.position.needsUpdate = true; pad.smoke.geometry.attributes.ag.needsUpdate = true;
}

// 땅에 있을 때: 1초마다 발사대와의 거리만 본다 (프레임 코드 없음)
function nearTick() {
  if (mode || !G.st) return;
  const [x, z] = naroXZ(), d = M.hypot(G.st.pos.x - x, G.st.pos.z - z);
  if (d < 2600) { if (!pad && (d > 900 || findSite())) { if (site) buildPad(); } else if (pad) placePad(); } else if (d > 4200 && pad) dropPad();
  if (d < 450 && pad) { const b = el('sp-btn', '🚀 나로호 타기<small>Shift+L</small>', 'button'); b.onclick = () => go(); } else rmEl('sp-btn');
}

// ---------- 입력 ----------
const GAME_CODES = /^(Key[A-Z]|Digit\d|Space|Shift(Left|Right)|Enter|Tab|Arrow\w+|F[1-4])$/;
function onKey(e) {
  if (!mode || keysOff || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
  if (e.code === 'Escape') { if (mode === 1 && launch.t < 0) { e.stopImmediatePropagation(); abort(); } return; }
  if (!GAME_CODES.test(e.code)) return;
  e.stopImmediatePropagation(); e.preventDefault();
  if (e.type === 'keyup') { kd.delete(e.code); return; }
  if (!e.repeat) kd.add(e.code); if (e.repeat) return;
  if (mode === 1 && (e.code === 'Enter' || e.code === 'Space') && launch.t < -3) launch.t = -3;
  if (mode === 2) {
    const n = '1234567890'.indexOf(e.key); if (n >= 0 && S.bodies[n]) warpTo(S.bodies[n]);
    if (e.code === 'KeyT') setRate(S.ri + 1);
    if (e.code === 'KeyR') homeMenu();
    if (e.code === 'KeyH') S.hideUi = !S.hideUi, D.body.classList.toggle('sp-hide', S.hideUi);
  }
}
const onMove = e => { if (!mode) return; if (D.pointerLockElement || mouse.drag) { mouse.dx += e.movementX || 0; mouse.dy += e.movementY || 0; } };
const onDown = e => { if (mode && e.target === G.renderer.domElement) mouse.drag = true; };
const onUp = () => { mouse.drag = false; };
let tch = null;
const onTS = e => { if (mode && e.target === G.renderer.domElement && e.touches.length === 1) tch = [e.touches[0].clientX, e.touches[0].clientY]; };
const onTM = e => { if (!tch || !mode) return; const t = e.touches[0]; mouse.dx += (t.clientX - tch[0]) * 1.6; mouse.dy += (t.clientY - tch[1]) * 1.6; tch = [t.clientX, t.clientY]; };
function bindInput(on) {
  const f = on ? addEventListener : removeEventListener;
  f('keydown', onKey, true); f('keyup', onKey, true); f('mousemove', onMove); f('mousedown', onDown); f('mouseup', onUp);
  f('touchstart', onTS, { passive: true }); f('touchmove', onTM, { passive: true }); f('touchend', () => { tch = null; });
  kd.clear(); G.keys?.clear?.();
}

// ---------- 발사 ----------
const launch = { t: -10, cam: null, s1Free: false, s1v: null, prev: null, white: 0, fov: 65, exp: 1, dir: null };
export async function go() {
  if (mode) return;
  const [x, z] = naroXZ();
  if (M.hypot(G.st.pos.x - x, G.st.pos.z - z) > 600) {
    toast('🚀 나로우주센터로 가는 중');
    await G.streamer.ensureInitial(x, z); await G.teleport(x + 60, z + 60);
  }
  if (!findSite()) site = [x, z];
  if (!pad) buildPad(); placePad();
  if (M.hypot(G.st.pos.x - site[0], G.st.pos.z - site[1]) > 200) await G.teleport(site[0] + 60, site[1] + 60);
  if (G.st.mode !== 'walk') G.setMode('walk');
  rmEl('sp-btn'); mode = 1; window.__god?.hit?.('space');
  Object.assign(launch, { t: -10, s1Free: false, white: 0, fov: G.camera.fov, exp: G.renderer.toneMappingExposure, cam: new T.Vector3(), prev: null });
  launch.dir = new T.Vector3(.35, 0, .94).normalize(); // 남남동 쪽으로 비행 (발사 방위는 근사)
  pad.rocket.position.set(0, .9, 0); pad.rocket.quaternion.identity(); if (pad.s1.parent !== pad.rocket) { pad.rocket.add(pad.s1); pad.s1.position.set(0, 0, 0); pad.s1.quaternion.identity(); }
  pad.flame.scale.setScalar(1e-4); pad.flame.position.set(0, 0, 0);
  for (let i = 0; i < pad.N; i++) { pad.pos[i * 3 + 1] = -1e5; pad.age[i * 2] = -99; }
  const p = G.scene.getObjectByName('player'); if (p) p.visible = false;
  D.body.classList.add('sp-on'); bindInput(true);
  el('sp-veil', '').style.background = '#000';
  el('sp-cd', '<b>10</b><small>나로호 발사 준비. Enter로 건너뛰기, Esc로 취소</small>');
  window.__loopHook = launchFrame;
  // 카운트다운 동안 우주 장면을 만들고 셰이더를 미리 컴파일한다 (발사 순간 끊김 없게)
  spaceP ||= buildSpace();
  spaceP.then(() => { try { G.renderer.compile(S.scene, S.cam); } catch (e) { console.warn('[space] compile', e); } });
}
function abort() {
  mode = 0; window.__loopHook = null; bindInput(false);
  D.body.classList.remove('sp-on'); rmEl('sp-cd'); rmEl('sp-veil');
  const p = G.scene.getObjectByName('player'); if (p) p.visible = true;
  G.camera.fov = launch.fov; G.camera.updateProjectionMatrix(); toast('발사를 취소했습니다');
}
const _v = { a: null, b: null, c: null };
function launchFrame(dt) {
  const L = launch, cam = G.camera, r = pad.rocket; L.t += dt; const t = L.t;
  const V = _v.a ||= new T.Vector3(), Q = _v.b ||= new T.Vector3(), U = _v.c ||= new T.Vector3();
  const cd = D.getElementById('sp-cd');
  if (t < 0) { if (cd) cd.firstChild.textContent = M.ceil(-t); }
  else if (cd && t > 2.5) rmEl('sp-cd'); else if (cd) { cd.firstChild.textContent = '발사!'; cd.lastChild.textContent = ''; }
  // 고도: 처음엔 느리게, 점점 빠르게. 8초 뒤부터 남남동으로 기울며 나아간다 (연출용 근사)
  const tt = M.max(0, t - .6), alt = 4.5 * tt * tt + .16 * tt * tt * tt, hor = alt * .32 * sm(7, 30, tt);
  r.position.set(L.dir.x * hor, .9 + alt, L.dir.z * hor);
  if (L.prev) { V.subVectors(r.position, L.prev); if (V.lengthSq() > 1e-6) { V.normalize(); r.quaternion.setFromUnitVectors(U.set(0, 1, 0), V); } }
  (L.prev ||= new T.Vector3()).copy(r.position);
  // 불꽃, 연기
  const fl = pad.flame; fl.material.uniforms.uT.value = pad.smoke.material.uniforms.uT.value = t;
  if (t > -.4) {
    const k = sm(-.4, .4, t), sep = L.s1Free;
    fl.position.y = sep ? 25.7 : 0; fl.scale.set((sep ? .7 : 1.4) * k, (sep ? 9 : 22) * k * (.9 + M.random() * .2), (sep ? .7 : 1.4) * k);
    r.localToWorld(Q.set(0, fl.position.y - 2, 0)); pad.g.worldToLocal(Q);
    const n = tt < 6 ? 9 : alt < 3000 ? 3 : 1;
    for (let i = 0; i < n; i++) {
      if (tt < 7) { const a = M.random() * PI * 2, s = 14 + M.random() * 22; emit(Q.x, M.max(.5, Q.y), Q.z, M.cos(a) * s, 1 + M.random() * 3, M.sin(a) * s + 6, 7 + M.random() * 5, t); }
      else emit(Q.x + (M.random() - .5) * 2, Q.y, Q.z + (M.random() - .5) * 2, (M.random() - .5) * 2, -3, (M.random() - .5) * 2, 9, t);
    }
  }
  stepSmoke(dt);
  // 1단 분리 (발사 17초 뒤): 1단은 떨어져 나가며 천천히 구른다
  if (tt > 17 && !L.s1Free) {
    L.s1Free = true; pad.s1.updateMatrixWorld(); const wp = pad.s1.getWorldPosition(new T.Vector3()), wq = pad.s1.getWorldQuaternion(new T.Quaternion());
    pad.g.add(pad.s1); pad.g.worldToLocal(wp); pad.s1.position.copy(wp); pad.s1.quaternion.copy(wq);
    L.s1v = V.clone().multiplyScalar((9 * tt + .48 * tt * tt) * .8); toast('1단 분리');
  }
  if (L.s1Free) { L.s1v.y -= 9.8 * dt; pad.s1.position.addScaledVector(L.s1v, dt); pad.s1.rotateX(dt * .25); }
  // 카메라: 카운트다운은 천천히 돌며 보고, 이륙 뒤 땅에서 올려다보다가 로켓 뒤 위에서 따라간다
  const W0 = pad.g.position, rw = r.getWorldPosition(Q);
  if (t < 0) { const a = 2.4 + t * .05; L.cam.set(W0.x + M.cos(a) * 105, W0.y + 48, W0.z + M.sin(a) * 105); cam.position.copy(L.cam); cam.lookAt(W0.x, W0.y + 16, W0.z); cam.fov = 50; }
  else {
    const k = sm(6, 11, tt), sh = M.max(0, 1 - tt / 12) * sm(0, .6, t) * .5;
    U.copy(L.cam); V.set(rw.x - L.dir.x * 45 - L.dir.z * 38, rw.y + 4, rw.z - L.dir.z * 45 + L.dir.x * 38); // 뒤 옆에서 나란히 날며 본다
    cam.position.lerpVectors(U, V, k); cam.position.x += (M.random() - .5) * sh; cam.position.y += (M.random() - .5) * sh;
    cam.lookAt(rw.x, rw.y + 18 * (1 - k) + 12 * k, rw.z);
    cam.fov = 50 - 18 * sm(0, 6, tt) * (1 - k) + 10 * k;
  }
  cam.updateProjectionMatrix();
  // 높아질수록 하늘이 어두워지고, 대기권을 벗어나는 순간 하얗게 넘어간다
  const veil = D.getElementById('sp-veil');
  if (veil) { const dk = sm(2500, 9000, alt); L.white = tt > 29 ? M.min(1, L.white + dt * 1.4) : 0; veil.style.background = L.white ? '#fff' : `linear-gradient(#000 0%,#02051a ${(40 + dk * 60) | 0}%,#0000 100%)`; veil.style.opacity = L.white || dk * .92; }
  G.renderer.toneMappingExposure = L.exp * (1 - sm(3000, 9000, alt) * .35);
  G.renderer.render(G.scene, cam);
  if (L.white >= 1 && S?.ready) enterSpace();
}

// ---------- 태양계 ----------
// [id, 이름, 종류, 장반경 AU, J2000 평균 경도 도, 100년당 경도 변화 도, 반지름 km, 자전축 기울기 도, 자전 주기 시간(음수 역행), 색 A, B, C, 무늬 배율, 설명]
const BODY = [
  ['sun', '태양', 9, 0, 0, 0, 696340, 7.25, 609, [1, .62, .2], [1, .93, .7], [1, 1, 1], 9, '반지름 696,340 km. 태양계 질량의 99.8%를 차지하는 별이고 표면 온도는 약 5,500도입니다.'],
  ['mercury', '수성', 0, .3871, 252.2503, 149472.6741, 2440, .03, 1407.6, [.62, .58, .54], [.33, .31, .29], [0, 0, 0], 5, '반지름 2,440 km, 태양에서 0.39 AU, 공전 88일. 대기가 거의 없어 낮과 밤의 온도 차가 600도 가까이 됩니다.'],
  ['venus', '금성', 1, .7233, 181.9791, 58517.8153, 6052, 2.6, -5832.5, [.93, .84, .62], [.78, .64, .40], [0, 0, 0], 3, '반지름 6,052 km, 0.72 AU, 공전 225일. 두꺼운 이산화탄소 대기 때문에 표면이 약 460도로 가장 뜨거운 행성이고, 다른 행성과 거꾸로 돕니다.'],
  ['earth', '지구', 2, 1, 100.4646, 35999.3724, 6371, 23.44, 0, [.3, .5, 1], [0, 0, 0], [0, 0, 0], 6, '반지름 6,371 km, 1 AU, 공전 365.25일. 낮과 밤은 그리니치 항성시로 돌려 실제 시각(모형 시간)과 맞습니다. 노란 점이 대한민국입니다.'],
  ['moon', '달', 0, 0, 0, 0, 1737, 6.7, 0, [.72, .72, .72], [.36, .36, .37], [0, 0, 0], 4, '반지름 1,737 km, 지구에서 평균 384,400 km, 27.3일에 한 바퀴 돌며 늘 같은 면을 지구로 향합니다. 한국의 달 궤도선 다누리(2022년 발사)도 그려 두었습니다.'],
  ['mars', '화성', 3, 1.5237, -4.5534, 19140.3027, 3390, 25.2, 24.62, [.78, .40, .21], [.50, .24, .14], [0, 0, 0], 4, '반지름 3,390 km, 1.52 AU, 공전 687일, 하루 24시간 37분. 산화철 먼지 때문에 붉고, 극지방에 얼음 극관이 있습니다.'],
  ['jupiter', '목성', 5, 5.2029, 34.3964, 3034.7461, 69911, 3.1, 9.93, [.86, .76, .62], [.62, .45, .32], [.96, .93, .86], 13, '반지름 69,911 km, 5.2 AU, 공전 11.9년, 하루 약 10시간. 가장 큰 행성이고 대적점은 지구보다 큰 폭풍입니다.'],
  ['saturn', '토성', 4, 9.5367, 49.9543, 1222.4936, 58232, 26.7, 10.66, [.91, .83, .63], [.74, .64, .45], [.97, .93, .8], 17, '반지름 58,232 km, 9.5 AU, 공전 29.4년. 얼음과 암석 조각으로 된 넓은 고리가 있습니다.'],
  ['uranus', '천왕성', 4, 19.1892, 313.2381, 428.482, 25362, 97.8, -17.24, [.64, .86, .89], [.56, .79, .85], [.78, .93, .96], 5, '반지름 25,362 km, 19.2 AU, 공전 84년. 자전축이 98도 기울어 옆으로 누운 채 돕니다.'],
  ['neptune', '해왕성', 4, 30.0699, -55.1203, 218.4594, 24622, 28.3, 16.11, [.28, .45, .88], [.20, .33, .72], [.56, .69, .96], 8, '반지름 24,622 km, 30.1 AU, 공전 165년. 태양계에서 가장 빠른 바람이 부는 곳으로 알려져 있습니다.'],
];
const distU = a => 760 * a ** .55, radU = km => 6 * (km / 6371) ** .55, MOON_D = 24;
const NOISE = 'float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float vn(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}float fbm(vec3 p){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*vn(p);p=p*2.03+1.7;a*=.5;}return s;}';
const PV = 'varying vec3 vN,vW,vP;varying vec2 vU;void main(){vU=uv;vP=normalize(position);vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*viewMatrix*w;}';
const PF = `uniform int uK;uniform vec3 uA,uB,uC;uniform float uT,uS;uniform sampler2D uMap;varying vec3 vN,vW,vP;varying vec2 vU;${NOISE}
void main(){vec3 n=normalize(vN),L=normalize(-vW),V=normalize(cameraPosition-vW),p=vP,col;float dl=dot(n,L),d=max(dl,0.),lat=asin(clamp(p.y,-1.,1.)),al=abs(lat)*57.2958,sp=0.;
if(uK==9){float f=fbm(p*uS+vec3(uT*.03));gl_FragColor=vec4(mix(uA,uB,f)*(.55+.6*max(dot(n,V),0.))*1.35,1.);return;}
if(uK==0){col=mix(uB,uA,smoothstep(.3,.7,fbm(p*uS)))*(.75+.5*fbm(p*uS*4.+7.));}
else if(uK==1){col=mix(uA,uB,fbm(p*3.+vec3(uT*.002,0.,0.)+fbm(p*2.)));}
else if(uK==2){float m=texture2D(uMap,vU).r,nn=fbm(p*7.);vec3 land=mix(vec3(.15,.29,.10),vec3(.35,.39,.17),nn);
land=mix(land,vec3(.68,.57,.37),smoothstep(.42,.66,fbm(p*3.+3.))*(1.-smoothstep(8.,20.,abs(al-25.))));land=mix(land,vec3(.33,.33,.27),smoothstep(50.,64.,al)*.6);
col=mix(mix(vec3(.01,.045,.15),vec3(.02,.09,.22),nn),land,m);col=mix(col,vec3(.93,.95,1.),max(smoothstep(62.,72.,al+nn*8.)*m,smoothstep(76.,84.,al)));
sp=(1.-m)*pow(max(dot(reflect(-L,n),V),0.),28.)*.7;float c=smoothstep(.52,.78,fbm(p*4.+vec3(uT*.004,0.,uT*.002)));col=mix(col,vec3(1.),c*.85);sp*=1.-c;
col+=vec3(1.,.72,.38)*m*smoothstep(.6,.85,fbm(p*40.))*smoothstep(.05,-.2,dl)*.45*(1.-c);}
else if(uK==3){col=mix(uB,uA,fbm(p*4.));col=mix(col,vec3(.95),smoothstep(76.,84.,al));}
else{float w=fbm(p*vec3(2.,7.,2.)+vec3(uT*.003,0.,0.));col=mix(uA,uB,sin(lat*uS+w*3.)*.5+.5);col=mix(col,uC,smoothstep(.55,.8,fbm(p*vec3(3.,16.,3.)))*.35);
if(uK==5){vec2 q=vec2(atan(p.z,p.x)-1.,lat+.38)*vec2(1.,2.6);col=mix(col,vec3(.72,.34,.22),smoothstep(.17,.1,length(q)));}}
vec3 c=col*(d*1.05+.035)+sp*vec3(1.,.95,.85);float fr=pow(1.-max(dot(n,V),0.),3.);c+=(uK==2?vec3(.25,.5,1.)*.9:uA*.15)*fr*smoothstep(-.2,.4,dl);gl_FragColor=vec4(c,1.);}`;

function glowTex(stops) {
  const c = D.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  stops.forEach(([o, s]) => r.addColorStop(o, s)); g.fillStyle = r; g.fillRect(0, 0, 128, 128);
  return new T.CanvasTexture(c);
}
function buildSpace() {
  return new Promise((res, rej) => {
    const img = new Image(); img.onload = () => res(img); img.onerror = () => rej(new Error('earth-land.png')); img.src = new URL('earth-land.png', import.meta.url).href;
  }).catch(() => null).then(img => {
    const scene = new T.Scene(), cam = new T.PerspectiveCamera(62, innerWidth / innerHeight, .02, 4e4);
    scene.background = new T.Color(0x000004);
    const land = new T.Texture(img || undefined); if (img) land.needsUpdate = true;
    const sphere = new T.SphereGeometry(1, 96, 48), bodies = [];
    for (const b of BODY) {
      const [id, name, k, a, L0, n, km, tilt, day, A, B, C, s, info] = b;
      const r = id === 'sun' ? 70 : radU(km);
      const mat = new T.ShaderMaterial({ vertexShader: PV, fragmentShader: PF, uniforms: { uK: { value: k }, uA: { value: new T.Vector3(...A) }, uB: { value: new T.Vector3(...B) }, uC: { value: new T.Vector3(...C) }, uT: { value: 0 }, uS: { value: s }, uMap: { value: land } } });
      const mesh = new T.Mesh(sphere, mat); mesh.scale.setScalar(r);
      const axis = new T.Group(); axis.add(mesh);
      if (id === 'earth') axis.rotation.x = -tilt * RAD; else axis.rotation.z = tilt * RAD; // 지구 북극은 황경 90도 쪽으로 기운다 (12월엔 해 반대편)
      scene.add(axis);
      bodies.push({ id, name, k, a, L0, n, r, day, info, mesh, axis, pos: axis.position, R: a ? distU(a) : 0 });
    }
    const by = Object.fromEntries(bodies.map(b => [b.id, b]));
    // 태양 빛무리 (스프라이트 2장, 톤매핑 없이 가산)
    const gl = (sc, tex) => { const s = new T.Sprite(new T.SpriteMaterial({ map: tex, blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true })); s.scale.setScalar(sc); scene.add(s); return s; };
    gl(70 * 6, glowTex([[0, '#fff6dcff'], [.25, '#ffcf7099'], [.6, '#ff8a2a22'], [1, '#ff6a0000']])); gl(70 * 22, glowTex([[0, '#ffb45a30'], [.5, '#ff7a2a0c'], [1, '#00000000']]));
    // 토성 고리
    const sat = by.saturn, rg = new T.BufferGeometry(), rp = [], ru = [], ri = [], SEG = 128;
    for (let i = 0; i <= SEG; i++) { const a = i / SEG * PI * 2; for (const [rr, u] of [[1.24, 0], [2.27, 1]]) { rp.push(M.cos(a) * rr, 0, M.sin(a) * rr); ru.push(u, i / SEG); } if (i < SEG) { const o = i * 2; ri.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    rg.setAttribute('position', new T.Float32BufferAttribute(rp, 3)); rg.setAttribute('uv', new T.Float32BufferAttribute(ru, 2)); rg.setIndex(ri);
    const ring = new T.Mesh(rg, new T.ShaderMaterial({
      transparent: true, side: T.DoubleSide, depthWrite: false,
      vertexShader: 'varying vec2 vU;varying vec3 vW;void main(){vU=uv;vec4 w=modelMatrix*vec4(position,1.);vW=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}',
      fragmentShader: `varying vec2 vU;varying vec3 vW;${NOISE}void main(){float u=vU.x,b=vn(vec3(u*90.,0.,0.))*.6+vn(vec3(u*23.,5.,0.))*.4;float gap=smoothstep(.40,.43,u)*(1.-smoothstep(.45,.48,u));float a=(.25+.75*b)*(1.-gap*.9)*smoothstep(0.,.05,u)*smoothstep(1.,.9,u);vec3 c=mix(vec3(.62,.55,.42),vec3(.93,.88,.76),b);gl_FragColor=vec4(c*.9,a*.85);}`,
    }));
    ring.scale.setScalar(sat.r); sat.axis.add(ring);
    // 다누리 (한국 달 궤도선, 작은 상자와 태양전지판)
    const dn = new T.Group(), dm = new T.MeshStandardMaterial({ color: 0xd9b36a, metalness: .6, roughness: .4 }), pm = new T.MeshStandardMaterial({ color: 0x1d3c7a, metalness: .3, roughness: .5 });
    dn.add(new T.Mesh(new T.BoxGeometry(.12, .12, .12), dm)); const pn = new T.Mesh(new T.BoxGeometry(.5, .005, .1), pm); dn.add(pn); scene.add(dn);
    // 궤도선 (LineSegments 한 번에)
    const op = [];
    for (const b of bodies) if (b.R) for (let i = 0; i < 180; i++) { const a0 = i / 180 * PI * 2, a1 = (i + 1) / 180 * PI * 2; op.push(M.cos(a0) * b.R, 0, -M.sin(a0) * b.R, M.cos(a1) * b.R, 0, -M.sin(a1) * b.R); }
    const og = new T.BufferGeometry(); og.setAttribute('position', new T.Float32BufferAttribute(op, 3));
    const orbits = new T.LineSegments(og, new T.LineBasicMaterial({ color: 0x5a7ea8, transparent: true, opacity: .35, toneMapped: false, depthWrite: false }));
    scene.add(orbits);
    // 별: 무작위 별 4,500개와 은하수 띠 5,500개 (실제 별 목록이 아닌 배경)
    const NS = 1e4, sp = new Float32Array(NS * 3), sc = new Float32Array(NS * 3), ss = new Float32Array(NS);
    let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const tl = 62.9 * RAD, nx = new T.Vector3(0, M.cos(tl), M.sin(tl)), e1 = new T.Vector3(1, 0, 0), e2 = new T.Vector3().crossVectors(nx, e1).normalize(), v = new T.Vector3();
    for (let i = 0; i < NS; i++) {
      if (i < 4500) { const u = rnd() * 2 - 1, a = rnd() * PI * 2, q = M.sqrt(1 - u * u); v.set(q * M.cos(a), u, q * M.sin(a)); }
      else { const a = rnd() * PI * 2, h = (rnd() + rnd() + rnd() - 1.5) * .16; v.copy(e1).multiplyScalar(M.cos(a)).addScaledVector(e2, M.sin(a)).addScaledVector(nx, h).normalize(); }
      v.multiplyScalar(2e4).toArray(sp, i * 3);
      const m = rnd(), br = i < 4500 ? .35 + m ** 6 * 1.4 : .18 + m * .35, tc = rnd();
      sc.set(tc < .2 ? [br * .8, br * .88, br * 1.15] : tc > .85 ? [br * 1.15, br * .95, br * .75] : [br, br, br], i * 3); ss[i] = i < 4500 ? 1.2 + m ** 5 * 3.2 : 1.1;
    }
    const sg = new T.BufferGeometry(); sg.setAttribute('position', new T.BufferAttribute(sp, 3)); sg.setAttribute('cl', new T.BufferAttribute(sc, 3)); sg.setAttribute('sz', new T.BufferAttribute(ss, 1));
    const stars = new T.Points(sg, new T.ShaderMaterial({
      uniforms: { uPR: { value: M.min(devicePixelRatio, 1.5) } }, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
      vertexShader: 'attribute vec3 cl;attribute float sz;uniform float uPR;varying vec3 vC;void main(){vC=cl;gl_PointSize=sz*uPR;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 vC;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(vC*smoothstep(.5,.0,d),1.);}',
    }));
    stars.frustumCulled = false; scene.add(stars);
    scene.add(new T.PointLight(0xfff4e6, 9, 0, 0), new T.HemisphereLight(0x9aa8c0, 0x202028, 1.1));
    // 내 우주선: 나로호 2단과 같은 모양을 작게
    const shipM = new T.Mesh(merge(stage2Parts()), new T.MeshStandardMaterial({ vertexColors: true, roughness: .45, metalness: .15 }));
    shipM.geometry.translate(0, -31, 0); shipM.rotation.x = -PI / 2; shipM.scale.setScalar(.022);
    const ship = new T.Group(), jet = new T.Sprite(new T.SpriteMaterial({ map: glowTex([[0, '#fff2d0ff'], [.3, '#ff9a3aaa'], [1, '#ff500000']]), blending: T.AdditiveBlending, depthWrite: false, toneMapped: false, transparent: true }));
    jet.position.z = .16; ship.add(shipM, jet); scene.add(ship);
    S = { scene, cam, bodies, by, stars, ship, jet, dn, land, d: 0, ri: 1, yaw: 0, pitch: 0, vel: new T.Vector3(), q: new T.Quaternion(), auto: null, follow: null, rel: new T.Vector3(), ready: true, kp: new T.Vector3(), camP: new T.Vector3(), t: 0 };
    return S;
  });
}
const RATES = [[0, '멈춤'], [1 / 24, '1시간/초'], [1, '1일/초'], [10, '10일/초'], [100, '100일/초']];
function setRate(i) { S.ri = (i + RATES.length) % RATES.length; D.querySelectorAll('#sp-bar [data-r]').forEach(b => b.classList.toggle('on', +b.dataset.r === S.ri)); }
const _s = {};
function placeBodies() {
  const d = S.d, cy = d / 36525, E = S.by.earth;
  for (const b of S.bodies) {
    if (b.R) { const L = (b.L0 + b.n * cy) * RAD; b.pos.set(M.cos(L) * b.R, 0, -M.sin(L) * b.R); }
    if (b.id === 'earth') b.mesh.rotation.y = ((280.46061837 + 360.98564736629 * d) % 360) * RAD; // 그리니치 항성시
    else if (b.day) b.mesh.rotation.y = ((d * 24 / b.day) % 1) * PI * 2;
  }
  const Lm = (218.316 + 13.176396 * d) * RAD, mo = S.by.moon;
  mo.pos.set(E.pos.x + M.cos(Lm) * MOON_D, 0, E.pos.z - M.sin(Lm) * MOON_D); mo.mesh.rotation.y = Lm + PI; // 같은 면이 지구를 본다
  const da = (d * 24 / 2) % 1 * PI * 2, dr = mo.r * 1.35; // 다누리: 달 극궤도 약 2시간
  S.dn.position.set(mo.pos.x + M.cos(da) * dr * .2, mo.pos.y + M.sin(da) * dr, mo.pos.z + M.cos(da) * dr);
  for (const b of S.bodies) b.mesh.material.uniforms.uT.value = S.t;
  E.axis.updateMatrixWorld(true);
  const la = KOREA[0] * RAD, lo = KOREA[1] * RAD;
  S.kp.set(M.cos(la) * M.cos(lo), M.sin(la), -M.cos(la) * M.sin(lo)).applyMatrix4(E.mesh.matrixWorld);
}

// ---------- 우주에 들어가기, 날기 ----------
let FAR = null;
function enterSpace() {
  mode = 2; launch.white = 1;
  // 한국 세상 정리: 스트리밍 기준점을 세상 밖으로 옮겨 청크, 지형 지오메트리를 돌려준다 (흰 화면 동안)
  FAR ||= new T.Vector3(-9e6, 0, -9e6);
  try { G.streamer.preempt(FAR.x, FAR.z); G.streamer.update(FAR, null, true); G.streamer.drainDisposals?.(); } catch (e) { console.warn('[space] unload', e); }
  pad.g.visible = false; G.renderer.toneMappingExposure = launch.exp; G.camera.fov = launch.fov; G.camera.updateProjectionMatrix();
  S.d = (Date.now() - J2000) / 864e5; setRate(1); S.t = 0; S.auto = S.follow = null; S.vel.set(0, 0, 0);
  placeBodies();
  // 출발: 대한민국 위 궤도에서 지구를 내려다본다
  const E = S.by.earth, up = new T.Vector3().subVectors(S.kp, E.pos).normalize();
  S.ship.position.copy(E.pos).addScaledVector(up, E.r * 2.1);
  lookAt(E.pos, 1); S.follow = E; S.rel.subVectors(S.ship.position, E.pos);
  S.camP.copy(S.ship.position);
  S.cam.aspect = innerWidth / innerHeight; S.cam.updateProjectionMatrix();
  buildUi(); window.__loopHook = spaceFrame;
  const veil = D.getElementById('sp-veil'); veil.style.transition = 'opacity 1.6s'; veil.style.opacity = 0;
  toast('🌏 궤도에 올랐습니다. 숫자 키나 오른쪽 목록으로 천체에 갈 수 있어요');
}
function lookAt(p, k) {
  const v = _s.l ||= new T.Vector3(); v.subVectors(p, S.ship.position).normalize();
  const yaw = M.atan2(-v.x, -v.z), pitch = M.asin(M.max(-1, M.min(1, v.y)));
  let dy = yaw - S.yaw; dy = M.atan2(M.sin(dy), M.cos(dy)); S.yaw += dy * k; S.pitch += (pitch - S.pitch) * k;
}
function warpTo(b) {
  if (mode !== 2) return;
  S.auto = { b, from: S.ship.position.clone(), t: 0, dur: M.max(2.2, M.min(6, S.ship.position.distanceTo(b.pos) / 700)) };
  S.follow = null; S.vel.set(0, 0, 0); S.focus = b; info(b);
}
const _w = {};
function warpTarget(b, out) {
  const dir = _w.d ||= new T.Vector3();
  if (b.id === 'earth') dir.subVectors(S.kp, b.pos).normalize();
  else if (b.id === 'sun') dir.set(.3, .35, 1).normalize();
  else dir.copy(b.pos).multiplyScalar(-1).normalize().add(_w.u ||= new T.Vector3(0, .45, 0)).normalize().applyAxisAngle(_w.y ||= new T.Vector3(0, 1, 0), .5);
  return out.copy(b.pos).addScaledVector(dir, b.r * (b.id === 'sun' ? 3.2 : b.id === 'saturn' ? 4.6 : 3.4));
}
function spaceFrame(dt) {
  S.t += dt; S.d += RATES[S.ri][0] * dt; placeBodies();
  const ship = S.ship, P = ship.position, fwd = _s.f ||= new T.Vector3(), rt = _s.r ||= new T.Vector3(), up = _s.u ||= new T.Vector3(), tg = _s.t ||= new T.Vector3();
  // 시선
  S.yaw -= mouse.dx * .0022; S.pitch = M.max(-1.45, M.min(1.45, S.pitch - mouse.dy * .0022)); mouse.dx = mouse.dy = 0;
  if (kd.has('ArrowLeft')) S.yaw += dt * 1.2; if (kd.has('ArrowRight')) S.yaw -= dt * 1.2; if (kd.has('ArrowUp')) S.pitch = M.min(1.45, S.pitch + dt); if (kd.has('ArrowDown')) S.pitch = M.max(-1.45, S.pitch - dt);
  // 추진 (가장 가까운 천체에 가까울수록 최고 속도를 줄여 지나치지 않게)
  let near = null, nd = 1e9; for (const b of S.bodies) { const d = P.distanceTo(b.pos) - b.r; if (d < nd) { nd = d; near = b; } }
  const boost = kd.has('ShiftLeft') || kd.has('ShiftRight'), vmax = (boost ? 900 : 70) * M.max(.06, M.min(1, nd / (near.r * 12)));
  const ax = (kd.has('KeyW') || S.thr ? 1 : 0) - (kd.has('KeyS') ? 1 : 0), sx = (kd.has('KeyD') ? 1 : 0) - (kd.has('KeyA') ? 1 : 0), sy = (kd.has('Space') ? 1 : 0) - (kd.has('KeyC') ? 1 : 0);
  if (S.auto) {
    const A = S.auto; A.t += dt; const f = M.min(1, A.t / A.dur), e = ease(f);
    warpTarget(A.b, tg); P.lerpVectors(A.from, tg, e); lookAt(A.b.pos, M.min(1, dt * 3.5));
    S.cam.fov = 62 + 26 * M.sin(f * PI); S.cam.updateProjectionMatrix();
    if (f >= 1) { S.auto = null; S.follow = A.b; S.rel.subVectors(P, A.b.pos); if (A.done) A.done(); }
  } else {
    if (ax || sx || sy) S.follow = null;
    (_s.e ||= new T.Euler(0, 0, 0, 'YXZ')).set(S.pitch, S.yaw, 0, 'YXZ'); S.q.setFromEuler(_s.e);
    fwd.set(0, 0, -1).applyQuaternion(S.q); rt.set(1, 0, 0).applyQuaternion(S.q); up.set(0, 1, 0).applyQuaternion(S.q);
    const acc = vmax * 1.6;
    S.vel.addScaledVector(fwd, ax * acc * dt).addScaledVector(rt, sx * acc * dt).addScaledVector(up, sy * acc * dt);
    if (S.vel.length() > vmax) S.vel.setLength(vmax);
    if (!ax && !sx && !sy) S.vel.multiplyScalar(M.max(0, 1 - dt * 1.5));
    if (S.follow) P.copy(S.follow.pos).add(S.rel); else P.addScaledVector(S.vel, dt);
  }
  if (mode === 3) reentry(dt);
  // 천체 안으로 들어가지 않게 (귀환 중에는 지구로 파고든다)
  else for (const b of S.bodies) { const v = tg.subVectors(P, b.pos), d = v.length(), m = b.r * 1.12; if (d < m) { P.copy(b.pos).addScaledVector(v.normalize(), m); S.vel.multiplyScalar(.3); } }
  if (S.follow) S.rel.subVectors(P, S.follow.pos);
  _s.e ||= new T.Euler(0, 0, 0, 'YXZ'); _s.e.set(S.pitch, S.yaw, 0, 'YXZ'); S.q.setFromEuler(_s.e); ship.quaternion.copy(S.q);
  const th = S.auto ? 1 : M.max(ax > 0 ? 1 : 0, boost && ax ? 1.6 : 0); S.jet.scale.setScalar(.035 + th * .22 * (.85 + M.random() * .3));
  // 3인칭 카메라 (우주선 뒤 조금 위)
  fwd.set(0, 0, -1).applyQuaternion(S.q); up.set(0, 1, 0).applyQuaternion(S.q);
  tg.copy(P).addScaledVector(fwd, -1.1).addScaledVector(up, .45);
  S.camP.lerp(tg, S.auto ? 1 : M.min(1, dt * 9)); S.cam.position.copy(S.camP); S.cam.quaternion.copy(S.q);
  if (!S.auto && S.cam.fov !== 62) { S.cam.fov += (62 - S.cam.fov) * M.min(1, dt * 4); if (M.abs(S.cam.fov - 62) < .05) S.cam.fov = 62; S.cam.updateProjectionMatrix(); }
  S.stars.position.copy(S.cam.position);
  if (keysOff) G.map.drawMini(G.st, G.camera);
  else if (mode === 2) { try { G.streamer.update(FAR, null, false); } catch {} }
  G.renderer.render(S.scene, S.cam);
  hud(near, nd, dt);
}

// ---------- 화면 ----------
function buildUi() {
  el('sp-hud', '<b>🚀 태양계</b> <span class="t"></span><p></p><div class="n">거리와 크기는 보기 좋게 줄였습니다. 행성 위치는 오늘 날짜 기준 원 궤도 근사입니다.<br>마우스(끌기)로 둘러보기, W/S 앞뒤, A/D 옆, Space/C 위아래, Shift 가속, T 시간 빠르기, H 화면 숨기기, R 귀환</div>');
  const L = el('sp-list', S.bodies.map((b, i) => `<button type="button" data-b="${i}"><kbd>${(i + 1) % 10}</kbd>${b.name}</button>`).join(''));
  L.onclick = e => { const b = e.target.closest('[data-b]'); if (b) warpTo(S.bodies[+b.dataset.b]); };
  const B = el('sp-bar', RATES.map(([, l], i) => `<button type="button" data-r="${i}">${l}</button>`).join('') + '<button type="button" class="home" data-h="1">🌏 지구로 귀환</button>');
  B.onclick = e => { const r = e.target.closest('[data-r]'); if (r) setRate(+r.dataset.r); if (e.target.closest('[data-h]')) homeMenu(); };
  setRate(S.ri);
  const lb = el('sp-labels', S.bodies.map((b, i) => `<span data-b="${i}">${b.name}</span>`).join('') + '<span class="k" data-k="1">대한민국</span><span data-d="1">다누리</span>');
  lb.onclick = e => { const b = e.target.closest('[data-b]'); if (b) warpTo(S.bodies[+b.dataset.b]); if (e.target.closest('[data-k]')) warpTo(S.by.earth); if (e.target.closest('[data-d]')) warpTo(S.by.moon); };
  const th = el('sp-thr', '🔥', 'button'); th.onpointerdown = () => { S.thr = 1; }; th.onpointerup = th.onpointerleave = () => { S.thr = 0; };
  S.lbl = [...lb.children]; info(S.by.earth);
}
function info(b) { S.focus = b; const p = D.querySelector('#sp-hud p'); if (p) p.innerHTML = `<b>${b.name}</b> ${b.info}`; D.querySelectorAll('#sp-list [data-b]').forEach(x => x.classList.toggle('on', S.bodies[+x.dataset.b] === b)); }
const _h = { v: null, n: 0 };
function hud(near, nd, dt) {
  if ((_h.n += dt) > .25) {
    _h.n = 0; const t = D.querySelector('#sp-hud .t');
    if (t) { const dd = new Date(J2000 + S.d * 864e5); t.textContent = `${dd.getFullYear()}.${dd.getMonth() + 1}.${dd.getDate()} ${String(dd.getHours()).padStart(2, '0')}:${String(dd.getMinutes()).padStart(2, '0')}`; }
    if (!S.auto && near !== S.focus && nd < near.r * 6) info(near);
  }
  const v = _h.v ||= new T.Vector3(), w = innerWidth, h = innerHeight, cp = S.cam.position, toB = _h.c ||= new T.Vector3();
  const put = (e, p, r, hideBehind) => {
    v.copy(p); v.y += r; v.project(S.cam);
    let ok = v.z < 1 && M.abs(v.x) < 1.1 && M.abs(v.y) < 1.1;
    if (ok && hideBehind) {
      const c = hideBehind.pos, r = hideBehind.r;
      if (p.distanceTo(c) < r * 1.01) ok = toB.subVectors(p, c).dot(v.copy(cp).sub(p)) > 0; // 표면의 점: 보이는 반구에 있나
      else { v.subVectors(p, cp); const L = v.length(); v.divideScalar(L); const t = toB.subVectors(c, cp).dot(v); ok = t < 0 || t > L || toB.lengthSq() - t * t > r * r; } // 천체 뒤에 가렸나
    }
    if (!ok) { e.style.display = 'none'; return; }
    v.copy(p); v.y += r; v.project(S.cam); e.style.display = ''; e.style.left = ((v.x + 1) * w / 2) + 'px'; e.style.top = ((1 - v.y) * h / 2) + 'px';
  };
  if (!S.lbl) return;
  S.bodies.forEach((b, i) => put(S.lbl[i], b.pos, b.r * 1.05, null));
  const kl = S.lbl[S.bodies.length]; if (cp.distanceTo(S.by.earth.pos) < 160) put(kl, S.kp, 0, S.by.earth); else kl.style.display = 'none';
  const dn = S.lbl[S.bodies.length + 1]; if (cp.distanceTo(S.by.moon.pos) < 60) put(dn, S.dn.position, .1, S.by.moon); else dn.style.display = 'none';
}

// ---------- 귀환 ----------
function homeMenu() {
  if (mode !== 2) return;
  const m = el('sp-home', '<b>🌏 어디로 내려갈까요?</b><button type="button" data-g="naro">🚀 나로우주센터</button><button type="button" data-g="pick">🗺️ 지도에서 고르기</button><button type="button" data-g="x">계속 우주에 있기</button>');
  m.onclick = async e => {
    const g = e.target.closest('[data-g]')?.dataset.g; if (!g) return; rmEl('sp-home'); if (g === 'x') return;
    let x, z; if (g === 'naro') { [x, z] = site || naroXZ(); x += 45; z += 55; }
    else {
      keysOff = true; D.body.classList.add('sp-pick');
      const r = await G.map.pickDest('우주에서 내릴 곳').catch(() => null);
      keysOff = false; D.body.classList.remove('sp-pick'); if (!r) return; x = r.x; z = r.z;
    }
    startHome(x, z);
  };
}
function startHome(x, z) {
  warpTo(S.by.earth); mode = 3; S.re = { t: 0, ok: false, x, z, from: null }; S.auto.dur = M.min(S.auto.dur, 3.5);
  S.auto.done = () => { S.re.from = S.ship.position.clone(); S.re.go = true; };
  // 내릴 곳의 세상을 미리 불러온다 (우주 장면을 그리는 동안 비동기로)
  (async () => { try { await G.streamer.ensureInitial(x, z); await G.teleport(x, z); } catch (e) { console.warn('[space] home', e); } S.re.ok = true; })();
}
function reentry(dt) {
  const R = S.re; if (!R.go) return;
  R.t += dt; const E = S.by.earth, f = M.min(1, R.t / 3.2), tg = _w.k ||= new T.Vector3();
  tg.subVectors(S.kp, E.pos).normalize(); tg.multiplyScalar(E.r * 1.02).add(E.pos);
  S.follow = null; S.ship.position.lerpVectors(R.from, tg, ease(f)); lookAt(E.pos, M.min(1, dt * 4));
  const veil = D.getElementById('sp-veil');
  if (veil) {
    veil.style.transition = 'none';
    if (f < .85) { veil.style.background = `radial-gradient(circle at 50% 60%,#0000 ${(60 - f * 40) | 0}%,#ff6a1aaa 85%,#ffd27acc 100%)`; veil.style.opacity = sm(.1, .5, f); }
    else { veil.style.background = '#fff'; veil.style.opacity = sm(.85, 1, f); }
  }
  if (f >= 1 && R.ok) finishHome();
}
function finishHome() {
  mode = 0; window.__loopHook = null; bindInput(false);
  ['sp-hud', 'sp-list', 'sp-bar', 'sp-labels', 'sp-thr', 'sp-home'].forEach(rmEl);
  D.body.classList.remove('sp-on', 'sp-hide');
  const p = G.scene.getObjectByName('player'); if (p) p.visible = true;
  if (pad) { pad.g.visible = true; pad.rocket.add(pad.s1); pad.s1.position.set(0, 0, 0); pad.s1.quaternion.identity(); pad.rocket.position.set(0, .9, 0); pad.rocket.quaternion.identity(); pad.flame.scale.setScalar(1e-4); }
  for (let i = 0; pad && i < pad.N; i++) { pad.pos[i * 3 + 1] = -1e5; pad.age[i * 2] = -99; }
  G.camera.fov = launch.fov; G.camera.updateProjectionMatrix();
  const veil = D.getElementById('sp-veil'); if (veil) { veil.style.transition = 'opacity 1.2s'; veil.style.opacity = 0; setTimeout(() => rmEl('sp-veil'), 1400); }
  toast('🌏 지구로 돌아왔습니다');
}

export function init(g) {
  if (G) return; G = g; T = g.THREE;
  const s = D.createElement('style'); s.textContent = CSS + 'body.sp-hide #sp-hud,body.sp-hide #sp-list,body.sp-hide #sp-bar,body.sp-hide #sp-labels{display:none}'; D.head.appendChild(s);
  addEventListener('resize', () => { if (S) { S.cam.aspect = innerWidth / innerHeight; S.cam.updateProjectionMatrix(); } });
  setInterval(nearTick, 1000); nearTick();
  g.space = { L: launch, go, home: () => homeMenu(), get mode() { return mode; }, get S() { return S; }, warp: id => S && warpTo(S.by[id]) };
}
