// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 플레이어 차량 파손 (2026-12-10): 내구도, 흰 연기 → 검은 연기 → 불 → 폭발, 폭발 뒤 탈출.
// 불과 연기는 가장자리가 흐린 점 한 묶음(그리기 1번), 쓸 때만 보인다. 외부 에셋 없음.
// 터진 차는 달리던 힘으로 미끄러져 서고, 그을린 채 타다가 불이 꺼지고, 한참 뒤 아무도 보지 않을 때 치워진다.
// 실제 차량 화재는 수십 분 이어지지만 여기서는 BURN 초로 줄였다. 불길과 연기의 양, 치우는 시간은 추정.
export default function make(__lib) {
const { THREE, lifeText } = __lib;

const { max, random, sin, cos, abs } = Math;
const N = 320, BURN = 75, SMOULDER = 170, CLEAR = 240;
const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);

// 하늘 기체(c.smoke 가 있음)는 말과 연기 자리가 다르다
const AIR = { fire: '🔥 기체가 크게 부서졌습니다. 곧 불이 붙을 수 있어요', boom: '💥 기체가 폭발했습니다! 다시 부르면 새 기체가 옵니다', fixed: '🔧 새 기체를 불러왔습니다' };
const BOAT = { fire: '🌊 배에 물이 새기 시작했어요. 가까운 항구로 가세요', boom: '🌊 배가 가라앉고 있어요', fixed: '🔧 새 차를 불러왔습니다' };
function createCarDamage({ scene, st, onToast, onWreck, model, spec }) {
  const pos = new Float32Array(N * 3), look = new Float32Array(N * 4), dim = new Float32Array(N), geo = new THREE.BufferGeometry(), px = { value: 500 };
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aLook', new THREE.BufferAttribute(look, 4)); geo.setAttribute('aDim', new THREE.BufferAttribute(dim, 1));
  for (const a of Object.values(geo.attributes)) a.setUsage?.(THREE.DynamicDrawUsage);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, uniforms: { uPx: px },
    vertexShader: `
      attribute vec4 aLook;
      attribute float aDim;
      uniform float uPx;
      varying vec4 vLook;
      varying float vTurn;
      void main(){
        vec4 p=modelViewMatrix*vec4(position,1.);
        gl_Position=projectionMatrix*p;
        gl_PointSize=min(uPx*aDim/max(.1,-p.z),uPx*.8);
        vLook=aLook;
        vLook.a*=smoothstep(.4,2.2,-p.z);
        vTurn=fract(position.x*3.1+position.z*2.3)*.6+aLook.a*5.;
      }`,
    fragmentShader: `
      varying vec4 vLook;
      varying float vTurn;
      void main(){
        vec2 q=gl_PointCoord*2.-1.;
        float r=length(q),t=atan(q.y,q.x);
        float lump=.84+.1*sin(t*3.+vTurn)+.05*sin(t*7.-vTurn*2.);
        float a=vLook.a*(1.-smoothstep(.1,lump,r));
        if(a<.004)discard;
        gl_FragColor=vec4(vLook.rgb*(.9-.16*q.y),a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const puffs = Object.assign(new THREE.Points(geo, mat), { frustumCulled: false, name: 'car-damage-fx', renderOrder: 3, visible: false });
  // 투명 물(강,호수 renderOrder 1~2, 깊이 씀)보다 뒤에 그려야 깊이 안 쓰는 연기가 물에 덮여 물이 연기를 뚫고 보이지 않는다.
  puffs.onBeforeRender = (r, s, c) => { px.value = (r.getRenderTarget()?.height || r.domElement.height) * .5 * c.projectionMatrix.elements[5]; };
  geo.setDrawRange(0, 0); scene.add(puffs);
  // every slot starts spent (t = life): with t 0 the first update drew all of them as puffs at the world origin, and they stayed drawn for good once the player got out of the car within a second
  const P = Array.from({ length: N }, () => ({ t: 1, life: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 2, a: 0, hot: 0, r: 0, g: 0, b: 0 }));
  const col = new THREE.Color();
  let next = 0, warned = 0, lastX = NaN, lastZ = NaN, wreckT = 0, left = false, charT = 0;
  const car = () => st.car, say = k => onToast?.(car().boat ? BOAT[k] : car().smoke ? AIR[k] : lifeText(k));

  // hot: 스스로 빛나는 불꽃(밤에도 어두워지지 않음), a: 진하기
  function emit(x, y, z, hex, s0, s1, life, vy = 1.6, spread = 0.6, a = .5, hot = 0) {
    const p = P[next]; next = (next + 1) % N;
    col.setHex(hex);
    Object.assign(p, { t: 0, life, x, y, z, vx: (random() - 0.5) * spread, vy: vy * (0.7 + random() * 0.6), vz: (random() - 0.5) * spread, s0, s1, a, hot, r: col.r, g: col.g, b: col.b });
  }

  // 그을린 차체: 도장이 타고 남은 녹과 재의 색을 꼭짓점마다 만들고 재질만 바꿔 끼운다. 원래 것은 기억해 둔다
  // (탈취한 차의 외장과 거리별 형상도 같은 자리라 함께 바뀐다). 모양과 다른 속성은 그대로 나눠 쓴다
  let soot = null, bare = null;
  function ash(g) {
    const { position: p, normal: n, color: c, aCoat: t } = g.attributes, out = new Float32Array(p.count * 3), b = new THREE.BufferGeometry();
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = max(0, c.getX(i)) * .3 + max(0, c.getY(i)) * .5 + max(0, c.getZ(i)) * .2;
      const v = .5 + .25 * sin(x * 3.1 + z * 1.7) + .25 * sin(z * 4.3 - y * 5.2 + 1.3), up = n ? max(0, n.getY(i)) : 0; // 얼룩, 위를 보는 면에는 흰 재
      const k = l < .02 || t?.getX(i) === 2 ? .006 : .024 + .024 * v + .05 * up * v * v; // 타이어, 유리, 고무는 검게
      out[i * 3] = k * (1.06 + .3 * (1 - v)); out[i * 3 + 1] = k; out[i * 3 + 2] = k * (.95 - .15 * (1 - v));
    }
    for (const k in g.attributes) if (k !== 'color') b.setAttribute(k, g.attributes[k]);
    b.setAttribute('color', new THREE.BufferAttribute(out, 3)); b.setIndex(g.index);
    b.boundingSphere = g.boundingSphere; b.boundingBox = g.boundingBox;
    return b;
  }
  function charring() {
  const burnt = new Map(), ashes = new Map(); // 원래 형상 → 그을린 형상
  // 거리에 따라 fleet-light.js 가 형상을 바꾸므로 화면마다 지금 형상을 그을린 것으로 맞춘다
  function sootOn(o, was) {
    const g = o.geometry; if (was.ash === g && g) return;
    was.g = g; was.ash = null;
    if (g.attributes.color?.count) { if (!ashes.has(g)) ashes.set(g, ash(g)); o.geometry = was.ash = ashes.get(g); }
    o.material = was.ash ? soot : bare;
  }
  function char(root) {
    if (!root) return;
    soot ||= new THREE.MeshStandardMaterial({ vertexColors: true, emissive: 0xff8a40, emissiveIntensity: 0, roughness: .95, metalness: 0 });
    bare ||= new THREE.MeshStandardMaterial({ color: 0x17130f, roughness: .95, metalness: 0 });
    root.traverse(o => {
      if (!o.isMesh || burnt.has(o) || !o.material?.isMeshStandardMaterial) return;
      const was = { m: o.material, c: o.instanceColor };
      burnt.set(o, was); sootOn(o, was);
      if (o.instanceColor) o.instanceColor = null; // 지역 차량의 부호화된 도색값은 이 재질로 읽을 수 없다
    });
  }
  function restore() {
    for (const [o, { m, g, c, ash: b }] of burnt) { o.material = m; if (c) o.instanceColor = c; if (b && o.geometry === b) o.geometry = g; }
    for (const b of ashes.values()) { for (const k in b.attributes) if (k !== 'color') b.deleteAttribute(k); b.setIndex(null); b.dispose(); } // 나눠 쓰던 속성은 놓아주고 색만 버린다
    burnt.clear(); ashes.clear();
  }
  return { char, restore, refresh() { for (const [o, was] of burnt) sootOn(o, was); } };
  }
  const { char, restore, refresh } = charring();

  function reset() {
    warned = 0; wreckT = 0; left = false; restore();
    const c = car(); if (!c) return;
    c.hp = 100; c.wrecked = false; c.fire = 0;
  }

  // 충돌 세기 imp(m/s)와 부딪힌 방향(nx,nz: 차에서 바깥쪽, 월드)으로 내구도를 깎고 그 자리에 파편 먼지를 날린다.
  function hit(imp, nx = 0, nz = 0, percent) {
    const c = car(); if (!c || c.wrecked) return;
    if (imp > 0) globalThis.__koopSfx?.hit?.(imp); // 충돌 소리(public/sfx, 효과음을 켰을 때만 있음)
    if (percent == null ? imp < 3.5 : percent <= 0) return;
    c.hp = max(0, (c.hp ?? 100) - (percent ?? (imp - 3) * 2.4));
    if (c.hp < 35 && !warned) { warned = 1; say('fire'); }
  }

  /** p 자리에서 터진다. 배는 터지지 않고 물이 차 가라앉는다 */
  function blast(p, boat) {
    const { x, y, z } = p;
    if (boat) { for (let i = 0; i < 30; i++) emit(x, y + .3, z, 0xe4eef2, .5, 2.4, 1.2 + random(), .9, 2.2); return; }
    for (let i = 0; i < 10; i++) emit(x, y + .9, z, 0xffa040, 1.4, 4.6 + random() * 1.5, .3 + random() * .2, 3, 6, .7, 2.6); // 번쩍이는 불덩이
    for (let i = 0; i < 26; i++) emit(x, y + .8, z, i % 2 ? 0xff7a1a : 0xff4d0c, .8, 2.8, .5 + random() * .6, 4.5, 6, .7, 2.2);
    for (let i = 0; i < 24; i++) emit(x, y + 1, z, 0x1d1a18, 1.2, 4.6, 2.6 + random() * 2, 3.4, 3.6, .55);
    for (let i = 0; i < 16; i++) emit(x, y + .7, z, 0xffb347, .07, .03, .7 + random() * .7, 6, 13, 1, 4); // 불티
  }

  function explode() {
    const c = car();
    // 하늘에서 터진 기체는 가던 속도로 떨어진다(fleet-contacts.js fall)
    if (c.smoke) { c.kickX = (c.kickX || 0) - sin(c.yaw) * c.speed; c.kickZ = (c.kickZ || 0) - cos(c.yaw) * c.speed; }
    c.wrecked = true; c.hp = 0; wreckT = 0; left = false;
    if (c.smoke || st.mode !== 'drive') c.speed = 0;
    blast(c.pos, c.boat);
    if (c.boat) return say('boom');
    // 연료가 한꺼번에 타도 1톤 넘는 차체는 높이 뜨지 않는다. 바퀴가 들썩이는 정도(약 20 cm, 추정)
    if (!(c.agl > 1)) c.vy = max(c.vy || 0, 2);
    say('boom');
  }

  // 엔진룸(차 앞쪽)과 실내에서 연기, 불. 터진 차의 불은 BURN 초 동안 타고 연기는 SMOULDER 초에 멎는다
  const flameOf = (c, t) => (c.boat ? 0 : c.wrecked ? clamp((BURN - t) / 25) : (c.hp ?? 100) < 15 ? .6 : 0), hazeOf = (c, t) => (c.wrecked ? clamp((SMOULDER - t) / 90) : 1);
  // c 탈것(자리, 방향, 내구도), Z 크기, S 다음 연기와 불까지 남은 시간
  const clock = { emitT: 0, fireT: 0 };
  function fume(c, Z, S, flame, haze, dt) {
    const hp = c.hp ?? 100, low = !!globalThis.__game?.mobile?.lowSpecActive;
    if (c.pos.y > -1000 && (c.boat ? hp < 35 && !c.wrecked : c.wrecked ? haze > 0 : hp < 60)) {
      const fx = -sin(c.yaw), fz = -cos(c.yaw), L = Z.length || 4.6, H = Z.height || 1.5, big = clamp(L / 4.6 * .8 + .2) * (L > 6 ? 1.5 : 1);
      const [s, up, f] = c.smoke || [0, c.wrecked && Z.kind === 'moto' ? .3 : H * .64, L * .32];
      const spot = () => { const k = c.wrecked ? f * (random() * 1.5 - .5) : f + (random() - .5) * .5, w = s + (random() - .5) * (Z.width || 1.85) * .6; return [c.pos.x + fx * k - fz * w, c.pos.y + up, c.pos.z + fz * k + fx * w]; };
      if (flame && (S.fireT -= dt) <= 0) {
        S.fireT = (low ? .045 : .025) / flame;
        const [x, y, z] = spot();
        emit(x, y - .15, z, random() < .4 ? 0xff9a2a : 0xff5208, (.9 + .6 * flame) * big, .15, .45 + random() * .5 * flame, 2.7, .5, .8, 1.5);
      }
      if ((S.emitT -= dt) <= 0) {
        S.emitT = (c.wrecked ? .085 / max(.35, haze) : hp < 15 ? .07 : hp < 35 ? .12 : .2) * (low ? 1.7 : 1);
        const [x, y, z] = spot(), dark = hp < 35 && !(c.wrecked && !flame);
        emit(x, y + (flame ? .7 * big : .15), z, dark ? 0x1f1d1c : c.wrecked ? 0x6d6a67 : 0xcfd2d4, .5 * big, (2.2 + 2 * flame) * big, 2.6 + 1.6 * flame, 1.6 + flame, .8, dark ? .42 : .24 * haze);
      }
    }
  }

  function update(dt) {
    const c = car(); if (!c?.pos) return;
    // 멀리 순간 이동(차 다시 부르기)하거나 폭발한 차에 다시 타면 수리
    const far = 15 + 2 * dt * (abs(c.speed || 0) + abs(c.kickX || 0) + abs(c.kickZ || 0)); // 빠른 기체는 한 프레임에 15 m 넘게 간다
    const moved = !c.boat && Number.isFinite(lastX) && (abs(c.pos.x - lastX) > far || abs(c.pos.z - lastZ) > far);
    lastX = c.pos.x; lastZ = c.pos.z;
    if (c.wrecked && st.mode !== 'drive') left = true;
    if ((moved && (c.hp ?? 100) < 100) || (c.wrecked && st.mode === 'drive' && left)) { say('fixed'); reset(); onRepair?.(); return; }
    const hp = c.hp ?? 100;
    if (!c.wrecked && hp < 15 && hp > 0) c.hp = max(0, hp - dt * 4.5);
    if (!c.wrecked && hp <= 0) explode();
    if (c.wrecked) {
      const was = wreckT; wreckT += dt;
      // 달리다 터진 차는 멈춘 뒤에 내린다
      if (wreckT > .6 && st.mode === 'drive' && (c.smoke ? was <= .6 : wreckT > 4 || abs(c.speed) < 1.5 && !c.impactAir)) onWreck?.();
      if (!c.boat && (charT -= dt) <= 0) { charT = .4; char(model?.()); }
      refresh();
      if (left && wreckT > CLEAR && c.pos.y > -1000 && unseen(c.pos)) c.pos.y -= 5000; // 견인(carjack.js tow 와 같은 자리)
    }
    const flame = flameOf(c, wreckT), haze = hazeOf(c, wreckT);
    c.fire = flame;
    fume(c, spec?.() || {}, clock, flame, haze, dt);
    // 연기는 햇빛 밝기를 따르고(불꽃은 아님) 바람에 밀린다
    const g = globalThis.__game, night = clamp(max({ night: 1, sunset: .45 }[g?.env?.tod] || 0, g?.env?.dark || 0)), light = 1.5 * (1 - .9 * night);
    if (soot && flame) soot.emissiveIntensity = flame * (.012 + .008 * random()) * (.3 + .7 * night); else if (soot) soot.emissiveIntensity = 0; // 불빛이 차체에 비친다
    const W = g?.weather?.liveData, ws = Math.min(12, +W?.windSpeedMs || 0) * .45, wd = (+W?.windDirDeg || 0) * Math.PI / 180, bx = -sin(wd) * ws, bz = cos(wd) * ws;
    let n = 0;
    for (const p of P) {
      if (p.t >= p.life) continue;
      p.t += dt; if (p.t >= p.life) continue;
      const k = Math.min(1, dt * (p.hot > 3.5 ? .3 : 1.1));
      p.vx += (bx - p.vx) * k; p.vz += (bz - p.vz) * k; p.vy += p.hot > 3.5 ? -9.81 * dt : (.9 - p.vy) * k * .5;
      p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const f = p.t / p.life, j = n * 3, i = n * 4, lit = p.hot || light, glow = p.hot ? 0 : flame * (.06 + .2 * night) * clamp(1 - p.t * 1.6); // 갓 나온 연기는 불빛을 받는다
      pos[j] = p.x; pos[j + 1] = p.y; pos[j + 2] = p.z;
      dim[n] = p.s0 + (p.s1 - p.s0) * (1 - (1 - f) ** 2);
      look[i] = p.r * lit + glow; look[i + 1] = p.g * lit + glow * .36; look[i + 2] = p.b * lit + glow * .08;
      look[i + 3] = p.a * clamp(f * 14) * (1 - f) ** 1.2;
      n++;
    }
    geo.setDrawRange(0, n); puffs.visible = n > 0;
    if (n) for (const a of Object.values(geo.attributes)) a.needsUpdate = true;
  }

  // 화면에 보이지 않는 자리: 카메라 뒤 25 m 밖이거나 150 m 밖
  function unseen(p) {
    const cam = globalThis.__game?.camera, dx = p.x - st.pos.x, dz = p.z - st.pos.z, d = Math.hypot(dx, dz);
    if (d > 150 || !cam) return d > 150;
    const e = cam.matrixWorld.elements;
    return d > 25 && (p.x - e[12]) * -e[8] + (p.z - e[14]) * -e[10] < 0;
  }

  // 내가 몰지 않는 탈것(traffic-ext/vehicle-wear.js)도 같은 연기와 불을 쓴다
  const at = { pos: null };
  const others = {
    fume(r, dt) { fume(Object.assign(at, { pos: r, yaw: r.yaw, hp: r.hp, wrecked: r.wrecked, boat: r.boat, smoke: r.smoke }), r, r, flameOf(r, r.t), hazeOf(r, r.t), dt); },
    blast: r => blast(r, r.boat), unseen, charring,
  };

  let onRepair = null;
  return {
    hit, update, reset, restore, others,
    set onRepair(fn) { onRepair = fn; },
    dispose() { scene.remove(puffs); restore(); soot?.dispose(); bare?.dispose(); geo.dispose(); mat.dispose(); },
  };
}
return { createCarDamage };
}
