// 번들 밖 모듈(public/app-ext, src/lazy-entry.js 가 URL로 불러 make(의존성)을 부름; node 테스트,스크립트는 src 의 같은 이름 파일이 같은 make 를 불러 같은 이름으로 내보냄)
// 플레이어 차량 파손 (2026-12-10): 내구도, 흰 연기 → 검은 연기 → 불 → 폭발, 폭발 뒤 탈출.
// 불, 연기, 폭발의 모습은 damage-fx.js 가 그린다(그리기 1번, 쓸 때만 보인다). 여기는 언제 어디서 얼마나 내뿜을지만 정한다.
// 터진 차는 달리던 힘으로 미끄러져 서고, 그을린 채 타다가 불이 꺼지고, 한참 뒤 아무도 보지 않을 때 치워진다.
// 실제 차량 화재는 수십 분 이어지지만 여기서는 BURN 초로 줄였다. 불길과 연기의 양, 치우는 시간은 추정.
import { createDamageFx, burst, splash, KIND } from './damage-fx.js';

export default function make(__lib) {
const { THREE, lifeText } = __lib;

const { min, max, random, sin, cos, abs, hypot } = Math;
const BURN = 75, SMOULDER = 170, CLEAR = 240;
const clamp = v => (v < 0 ? 0 : v > 1 ? 1 : v);

// 하늘 기체(c.smoke 가 있음)는 말과 연기 자리가 다르다
const AIR = { fire: '🔥 기체가 크게 부서졌습니다. 곧 불이 붙을 수 있어요', boom: '💥 기체가 폭발했습니다! 다시 부르면 새 기체가 옵니다', fixed: '🔧 새 기체를 불러왔습니다' };
const BOAT = { fire: '🌊 배에 물이 새기 시작했어요. 가까운 항구로 가세요', boom: '🌊 배가 가라앉고 있어요', fixed: '🔧 새 차를 불러왔습니다' };
function createCarDamage({ scene, st, onToast, onWreck, model, spec }) {
  const fx = createDamageFx({ THREE, scene });
  const clock = { emitT: 0, fireT: 0, wet: 0, steam: 0 }; // 내 차의 불 상태
  let warned = 0, lastX = NaN, lastZ = NaN, wreckT = 0, left = false, charT = 0;
  const car = () => st.car, say = k => onToast?.(car().boat ? BOAT[k] : car().smoke ? AIR[k] : lifeText(k));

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
    warned = 0; wreckT = 0; left = false; lastX = NaN; restore(); // 바꿔 탄 차는 옮겨 온 것이 아니다. 상한 거리 차를 빼앗으면 상한 그대로다
    const c = car(); if (!c) return;
    c.hp = 100; c.wrecked = false; c.fire = 0; clock.wet = clock.steam = 0; clock.tended = clock.kept = false;
  }

  // 충돌 세기 imp(m/s)와 부딪힌 방향(nx,nz: 차에서 바깥쪽, 월드)으로 내구도를 깎고 그 자리에 파편 먼지를 날린다.
  function hit(imp, nx = 0, nz = 0, percent) {
    const c = car(); if (!c || c.wrecked) return;
    if (imp > 0) globalThis.__koopSfx?.hit?.(imp); // 충돌 소리(public/sfx, 효과음을 켰을 때만 있음)
    if (percent == null ? imp < 3.5 : percent <= 0) return;
    c.hp = max(c.floor || 0, (c.hp ?? 100) - (percent ?? (imp - 3) * 2.4)); // floor: 상금 레이스 차는 터지기 전에 서서 완주하지 못한 것이 된다 (racing/racing.js)
    if (c.hp < 35 && !warned) { warned = 1; say('fire'); }
  }

  const low = () => !!globalThis.__game?.mobile?.lowSpecActive, sizeOf = L => clamp(L / 4.6 * .8 + .2) * (L > 6 ? 1.5 : 1);
  // 연기와 불이 닿는 바닥. 하늘에 뜬 기체는 바닥이 없다
  const floorOf = c => (c.agl > 1 || c.craft === 'policeHeli' ? -1e9 : c.pos.y);
  /** p 자리에서 터진다. 배는 터지지 않고 물이 차 가라앉는다 */
  function blast(p, boat, floor = p.y, L = 4.6) {
    if (boat) splash(fx, p.x, p.y, p.z);
    else burst(fx, p.x, p.y, p.z, { big: sizeOf(L), low: low(), floor });
  }

  function explode() {
    const c = car();
    // 하늘에서 터진 기체는 가던 속도로 떨어진다(fleet-contacts.js fall)
    if (c.smoke) { c.kickX = (c.kickX || 0) - sin(c.yaw) * c.speed; c.kickZ = (c.kickZ || 0) - cos(c.yaw) * c.speed; }
    c.wrecked = true; c.hp = 0; wreckT = 0; left = false; clock.wet = 0;
    if (c.smoke || st.mode !== 'drive') c.speed = 0;
    blast(c.pos, c.boat, floorOf(c), spec?.()?.length);
    if (!c.boat) globalThis.__koopStreetEvents?.post('blast', c.pos.x, c.pos.z, { y: c.pos.y, who: c }); // public/npc/street-events.js
    if (c.boat) return say('boom');
    globalThis.__koopCasualties?.blast(c.pos.x, c.pos.y, c.pos.z); // 가까운 사람이 다친다(life/casualties.js)
    // 연료가 한꺼번에 타도 1톤 넘는 차체는 높이 뜨지 않는다. 바퀴가 들썩이는 정도(약 20 cm, 추정)
    if (!(c.agl > 1)) c.vy = max(c.vy || 0, 2);
    say('boom');
  }

  // 엔진룸(차 앞쪽)과 실내에서 연기, 불. 터진 차의 불은 BURN 초 동안 타고 연기는 SMOULDER 초에 멎는다
  // S.wet: 물을 맞아 꺼진 정도 0..1 (1 이면 꺼졌다), S.outT: 꺼진 뒤 지난 시간, S.steam: 김이 더 피어오를 시간
  const flameOf = (c, t, S) => (c.boat ? 0 : c.wrecked ? clamp((BURN - t) / 25) : (c.hp ?? 100) < 15 ? .6 : 0) * (1 - (S.wet || 0));
  const hazeOf = (c, t, S) => (!c.wrecked ? 1 : S.wet >= 1 ? min(clamp((SMOULDER - t) / 90), .5 * clamp(1 - (S.outT || 0) / 45)) : clamp((SMOULDER - t) / 90));
  // S.tended: 소방차가 오는 중이면 끌 때까지 불이 스스로 잦아들지 않는다
  const burnt = (t, S) => (S.tended && !(S.wet >= 1) ? min(t, BURN - 25) : t);
  /** 불 난 탈것에 물을 뿌린다. part: 이번에 끈 몫(다 끄는 데 1). 남은 불의 세기 0..1 을 돌려준다 */
  function douse(c, t, S, part) {
    if (!(part > 0) || !flameOf(c, t, S)) return flameOf(c, t, S);
    S.wet = min(1, (S.wet || 0) + part); S.steam = .7; S.outT = 0; S.outHp = c.hp ?? 100;
    return flameOf(c, t, S);
  }
  // 꺼진 차가 다시 크게 부딪히면 또 불이 붙을 수 있다
  function cooling(c, S, dt) {
    S.steam = max(0, (S.steam || 0) - dt);
    if (!S.wet) return;
    S.outT += dt;
    if (!c.wrecked && (c.hp ?? 100) < S.outHp - 1 && S.wet >= 1 || (c.hp ?? 100) > 15) S.wet = 0;
  }

  // c 탈것(자리, 방향, 내구도), Z 크기, S 다음 연기와 불까지 남은 시간과 지난 자리
  let night = 0;
  function fume(c, Z, S, flame, haze, dt) {
    const hp = c.hp ?? 100, { x: X, y: Y, z: Q } = c.pos;
    let vx = (X - (S.px ?? X)) / dt, vz = (Q - (S.pz ?? Q)) / dt; S.px = X; S.pz = Q;
    if (!(hypot(vx, vz) < 120)) vx = vz = 0; // 순간 이동
    if (!(Y > -1000 && (c.boat ? hp < 35 && !c.wrecked : c.wrecked || hp < 60))) return;
    const sx = sin(c.yaw), cz = cos(c.yaw), L = Z.length || 4.6, W = Z.width || 1.85, H = Z.height || 1.5, big = sizeOf(L), floor = floorOf(c), lean = low() ? 1.7 : 1;
    const [s, up, f] = c.smoke || [0, c.wrecked && Z.kind === 'moto' ? .3 : H * .64, L * .32];
    const at = (side, ahead, y) => { const b = random() * dt; return [X - sx * ahead + cz * side - vx * b, Y + y, Q - cz * ahead - sx * side - vz * b]; }; // 달리는 차는 지나온 길을 따라 고르게
    const spot = () => at(s + (random() - .5) * W * .6, c.wrecked ? f * (random() * 1.7 - .7) : f + (random() - .5) * .5, up);
    if (c.wrecked && !c.boat && floor > -1e8 && !(hypot(vx, vz) > 1)) fx.flat(KIND.scorch, X, Y, Q, L * .72, 0x0b0a09, 1, .78 * min(1, (S.scorch = (S.scorch || 0) + dt) / 3), .37); // 바닥의 그을음
    else S.scorch = 0;
    if (flame && floor > -1e8) fx.flat(KIND.glow, X - sx * f * .5, Y, Q - cz * f * .5, 7.5 * big, 0xff6a1c, 1.6, flame * (.05 + .75 * night) * (.82 + .18 * random()));
    const dense = fx.crowd(), wet = S.wet || 0;
    if (S.steam > 0) for (let i = random() < dt * 34 / lean / dense ? 1 : 0; i > 0; i--) { // 물이 닿은 자리의 흰 김
      const [x, y, z] = spot();
      fx.emit(x, y, z, (random() - .5) * 2.4, 2.2 + random() * 1.6, (random() - .5) * 2.4, { c: 0xe6eaec, s0: .35 * big, s1: 2.3 * big, life: 2.3, a: .42, up: 1.6, drag: 1.2, floor });
    }
    S.fireT -= dt; S.emitT -= dt;
    for (let i = 0; flame && S.fireT <= 0 && i < 4; i++) {
      S.fireT += .042 * lean * dense / flame;
      const pool = c.wrecked && random() < .3; // 새어 나온 기름이 차 밑과 둘레에서 탄다
      const [x, y, z] = pool ? at((random() < .5 ? -1 : 1) * W * (.45 + random() * .2), (random() - .4) * L * .8, .3) : spot(), h = (pool ? .5 : .75 + .5 * flame) * big * (.7 + random() * .6);
      fx.emit(x, y + h * .55, z, vx * .35 + (random() - .5) * .4, 1.1, vz * .35 + (random() - .5) * .4, { kind: KIND.flame, s0: h * .8, s1: h * .62, tall: 1.4, life: .62, a: .9, heat: .75 + .4 * flame, up: 2.2, drag: 1.6, floor });
      if (random() < .14) fx.emit(x, y + h, z, (random() - .5) * 2, 2 + random() * 3, (random() - .5) * 2, { kind: KIND.spark, s0: .018, life: 1.1, heat: .9, drag: .6, floor });
    }
    if (flame) S.fireT = max(S.fireT, -.05); else S.fireT = 0;
    if (haze <= 0) return;
    for (let i = 0; S.emitT <= 0 && i < 3; i++) {
      S.emitT += (c.wrecked ? .1 / max(.35, haze) : hp < 15 ? .09 : hp < 35 ? .13 : .17) * lean * dense;
      const [x, y, z] = spot(), dark = hp < 35 && !(c.wrecked && !flame) && wet < 1;
      fx.emit(x, y + (flame ? 1.1 * big : .1), z, vx * .3 + (random() - .5) * .5, 1.3 + flame, vz * .3 + (random() - .5) * .5, dark // 엔진 열과 새는 물의 김은 희고 빨리 흩어진다. 기름과 고무가 타면 검고 오래 솟는다
        ? { c: wet > .35 ? 0x55514e : 0x1b1918, s0: (.28 + .3 * flame) * big, s1: (1.5 + 1.7 * flame) * big, life: 3.4 + 2.8 * flame, a: (.5 + .16 * flame) * (1 - .4 * wet), pale: .7, up: 1.3 + 1.1 * flame, drag: .9, floor }
        : { c: c.wrecked ? 0x6d6a67 : 0xc9cdd0, s0: .22 * big, s1: 1.5 * big, life: 2.8, a: (c.wrecked ? .42 : .46) * haze, up: 1.1, drag: 1, floor });
    }
    S.emitT = max(S.emitT, -.05);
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
    cooling(c, clock, dt);
    if (!c.wrecked && hp < 15 && hp > 0) c.hp = max(0, hp - dt * 4.5 * (1 - (clock.wet || 0)));
    if (!c.wrecked && hp <= 0) explode();
    if (c.wrecked) {
      const was = wreckT; wreckT = burnt(wreckT + dt, clock);
      // 달리다 터진 차는 멈춘 뒤에 내린다
      if (wreckT > .6 && st.mode === 'drive' && (c.smoke ? was <= .6 : wreckT > 4 || abs(c.speed) < 1.5 && !c.impactAir)) onWreck?.();
      if (!c.boat && (charT -= dt) <= 0) { charT = .4; char(model?.()); }
      refresh();
      if (left && !clock.kept && wreckT > CLEAR && c.pos.y > -1000 && unseen(c.pos)) c.pos.y -= 5000; // 견인(carjack.js tow 와 같은 자리)
    }
    const flame = flameOf(c, wreckT, clock), haze = hazeOf(c, wreckT, clock);
    c.fire = flame;
    // 연기는 햇빛 밝기를 따르고(불꽃은 아님) 바람에 밀린다
    const g = globalThis.__game; night = clamp(max({ night: 1, sunset: .45 }[g?.env?.tod] || 0, g?.env?.dark || 0));
    if (dt > 0) fume(c, spec?.() || {}, clock, flame, haze, dt);
    if (soot && flame) soot.emissiveIntensity = flame * (.012 + .008 * random()) * (.3 + .7 * night); else if (soot) soot.emissiveIntensity = 0; // 불빛이 차체에 비친다
    const W = g?.weather?.liveData, ws = Math.min(12, +W?.windSpeedMs || 0) * .45, wd = (+W?.windDirDeg || 0) * Math.PI / 180, bx = -sin(wd) * ws, bz = cos(wd) * ws;
    fx.step(dt, { light: 2.6 * (1 - .93 * night), bx, bz, flame, night, cam: g?.camera });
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
    fume(r, dt) { fume(Object.assign(at, { pos: r, yaw: r.yaw, hp: r.hp, wrecked: r.wrecked, boat: r.boat, smoke: r.smoke, craft: r.id === 'police-heli' ? 'policeHeli' : '' }), r, r, flameOf(r, r.t, r), hazeOf(r, r.t, r), dt); },
    cooling, burnt, flame: r => flameOf(r, r.t, r), douse: (r, part) => douse(r, r.t, r, part),
    // 내 차의 불 (vehicle-wear.js fires, douse 가 묻는다)
    mine() { const c = car(); return c?.pos && !c.boat && c.pos.y > -1000 ? { x: c.pos.x, y: c.pos.y, z: c.pos.z, strength: flameOf(c, wreckT, clock), length: spec?.()?.length || 4.6, wrecked: !!c.wrecked, aloft: c.agl > 1 } : null; },
    tendMine(on) { clock.tended = on; },
    keepMine(on) { clock.kept = on; },
    douseMine: part => douse(car(), wreckT, clock, part),
    /** 탈것이 아닌 불: 건물 앞면(바깥쪽 nx, nz)의 1층 창에서 나오는 불길, 연기, 물이 닿으면 김. f { x, y, z, nx, nz, yaw, length, height, strength, wet 물이 닿고 있는가 } */
    blaze(f, dt) {
      const tx = sin(f.yaw || 0), tz = cos(f.yaw || 0), nx = f.nx || 0, nz = f.nz || 0, k = f.strength, lean = (low() ? 1.7 : 1) * fx.crowd(), H = f.height || 3, floor = f.y;
      const spot = () => { const a = (random() - .5) * f.length, o = .45 + random() * .4; return [f.x + tx * a + nx * o, f.y + H * (.35 + .35 * random()), f.z + tz * a + nz * o]; };
      f.fireT = (f.fireT || 0) - dt; f.emitT = (f.emitT || 0) - dt;
      if (k > 0) fx.flat(KIND.glow, f.x + nx * 2, f.y, f.z + nz * 2, 9, 0xff6a1c, 1.6, k * (.05 + .75 * night) * (.82 + .18 * random()));
      for (let i = 0; k > 0 && f.fireT <= 0 && i < 4; i++) {
        f.fireT += .036 * lean / max(.25, k);
        const [x, y, z] = spot(), h = (.8 + .7 * k) * (.7 + random() * .7);
        fx.emit(x, y + h * .4, z, nx * .5 + (random() - .5) * .4, 1.2, nz * .5 + (random() - .5) * .4, { kind: KIND.flame, s0: h * .85, s1: h * .65, tall: 1.4, life: .62, a: .9, heat: .75 + .4 * k, up: 2.2, drag: 1.6, floor });
      }
      for (let i = 0; k > 0 && f.emitT <= 0 && i < 3; i++) {
        f.emitT += .1 * lean / max(.4, k); const [x, , z] = spot(), pale = f.wet && random() < .5;
        fx.emit(x, f.y + H * .85, z, nx * 1.1 + (random() - .5) * .5, 1.8 + k, nz * 1.1 + (random() - .5) * .5, pale ? { c: 0xe6eaec, s0: .4, s1: 2.6, life: 2.6, a: .42, up: 1.6, drag: 1.2, floor } : { c: 0x24211f, s0: .7, s1: 3.6, life: 5.6, a: .6, pale: .7, up: 2.2, drag: .9, floor });
      }
      f.fireT = max(f.fireT, -.05); f.emitT = max(f.emitT, -.05);
    },
    blast: r => blast(r, r.boat, r.y, r.length), unseen, charring,
  };

  let onRepair = null;
  return {
    hit, update, reset, restore, others,
    set onRepair(fn) { onRepair = fn; },
    dispose() { fx.dispose(); restore(); soot?.dispose(); bare?.dispose(); },
  };
}
return { createCarDamage };
}
