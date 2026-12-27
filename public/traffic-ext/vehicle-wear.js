// 내가 몰지 않는 탈것의 내구도: 거리의 차, 버스, 경찰차, 세워 둔 차, 매어 둔 배와 다니는 배, 공항에 선 여객기, 경찰 헬기.
// 단계는 내가 모는 탈것(app-ext/fleet-damage.js)과 같다: 60 % 아래 흰 연기, 35 % 아래 검은 연기, 30 % 아래 느려짐, 15 % 아래 불이 붙어
//   저절로 닳고, 0 이면 터진다(배는 물이 차 가라앉는다). 연기와 불도 같은 점 묶음에 그려 그리기 횟수가 늘지 않는다.
// 거리 차의 값은 ag.condition 에 있고 충돌 계산은 impacts.js 가 한다. 배와 항공기는 이름표(id)로 여기에 적는다.
// 단순화: 덩치가 다른 탈것끼리는 내 피해에 질량 비의 제곱근을 곱해 나눈다. 배와 기체의 질량, 치우는 시간은 추정이다.
const { min, max, sqrt, hypot, atan2, round } = Math;
export const WEAK = 30, FIRE = 15, DRAIN = 4.5, SLOW = 200; // SLOW: 엔진에서 난 불을 아무도 끄지 않을 때 차 전체로 번지기까지(초, 추정)
const TOW = 90, CLEAR = 240, SEE = 300, SMOKING = 6; // 길을 막은 차를 치우는 시간, 나머지를 치우는 시간(초), 연기를 그리는 거리(m)와 수
// 질량 t, 크기 m, sink: 가라앉는 깊이 m, smoke: 연기가 나는 자리 [옆, 높이, 앞]
export const CRAFT = {
  fishingBoat: { n: '어선', mass: 7, length: 11.4, width: 3.56, height: 3.1, boat: true, sink: 6, smoke: [0, 1.4, -2.4] },
  coastalFerry: { n: '여객선', mass: 160, length: 45, width: 11, height: 12, boat: true, sink: 15, smoke: [0, 8.4, -4] },
  carFerry: { n: '카페리', mass: 220, length: 47, width: 11, height: 8, boat: true, sink: 14, smoke: [3.9, 8, 0] },
  riverBus: { n: '수상버스', mass: 90, length: 33.6, width: 9.8, height: 6, boat: true, sink: 9, smoke: [0, 4.5, -8] },
  riverCruiser: { n: '유람선', mass: 300, length: 48, width: 13.6, height: 9.5, boat: true, sink: 12, smoke: [0, 7.5, -8] },
  cruiseShip: { n: '크루즈선', mass: 80000, length: 347, width: 41.4, height: 62, boat: true, sink: 64, smoke: [0, 59, -60] },
  airliner: { n: '여객기', mass: 50, length: 44.5, width: 35.8, height: 11.8, smoke: [5.75, 1.8, 5] },
  policeHeli: { n: '경찰 헬기', mass: 2.4, length: 10.2, width: 2.4, height: 3.4, smoke: [0, 2.8, -1] },
};
const FREIGHT = new Set(['dump', 'container', 'mixer', 'crane', 'excav', 'garbage', 'tow', 'truck', 'kcar_box']);
const NAME = { police: '경찰차', swat: '경찰특공대 장갑차', bus: '버스', ambulance: '구급차', firetruck: '소방차', moto: '오토바이', truck: '화물차', parked: '세워 둔 차', car: '시민 차' };
const CHAR = [-1, -1, -1]; // 불탄 거리 차의 표시: 차 셰이더(data/shaders/traffic-meta/veh.3.glsl)가 온몸을 그을린 색으로 칠한다

export function createWear() {
  const recs = new Map();
  let fx = null, tag = null, shown = null, shownT = 0;
  const game = () => globalThis.__game;

  // ---- 거리의 차: 칸(im, slot)의 색을 그을린 색으로 바꾼다. 주차 칸은 다시 묶이면 번호가 바뀌므로 칸을 따라가며 칠하고 돌려놓는다
  function unpaint(r) {
    const p = r.paint; if (!p) return; r.paint = null;
    const C = p.im.instanceColor?.array, o = p.slot * 3;
    if (C && C[o] < 0) { C.set(p.was, o); p.im.instanceColor.needsUpdate = true; }
  }
  function paint(r) {
    const { im, slot } = r.ag, C = im?.instanceColor?.array; if (!C || !(slot >= 0)) return;
    if (r.paint && (r.paint.im !== im || r.paint.slot !== slot)) unpaint(r);
    if (C[slot * 3] < 0) return;
    r.paint = { im, slot, was: Array.from(C.subarray(slot * 3, slot * 3 + 3)) };
    C.set(CHAR, slot * 3); im.instanceColor.needsUpdate = true;
  }
  function drop(ref) {
    const r = recs.get(ref); if (!r) return;
    unpaint(r); recs.delete(ref); if (shown === r) shown = null;
  }
  const fresh = o => ({ hp: 100, wrecked: false, t: 0, sunk: 0, emitT: 0, fireT: 0, cap: Infinity, x: 0, y: 0, z: 0, yaw: 0, ...o });

  /** impacts.js: 부딪혀 상한 거리 차를 지켜본다. spec 차 사양, mine 내가 받은 것인가, burst 터질 때 미끄러지게 하는 함수 */
  function traffic(ag, spec, mine, burst) {
    let r = recs.get(ag);
    if (!r) {
      const k = ag.kind === 'swat' ? 'swat' : ag.police ? 'police' : ag.isBus || ag.kind === 'coach' ? 'bus' : NAME[ag.kind] ? ag.kind : spec?.kind === 'moto' ? 'moto' : FREIGHT.has(ag.kind) ? 'truck' : ag.parked ? 'parked' : 'car';
      recs.set(ag, r = fresh({ ag, n: NAME[k], length: ag.len, width: ag.wid, height: ag.isBus ? 3.1 : spec?.height || 1.5, kind: spec?.kind, burst }));
    }
    r.hp = ag.condition;
    if (mine) show(r);
  }
  /** 내 탈것이 b(moving-solids.js 선체 또는 공항에 선 여객기)를 들이받아 percent 를 잃었을 때 상대가 잃는 만큼 */
  function collide(b, percent, mass = 1.5) {
    const C = CRAFT[b?.craft]; if (!C || !(percent > 0)) return 0;
    let r = recs.get(b.id); if (!r) recs.set(b.id, r = fresh({ ...C, id: b.id }));
    r.at = b;
    if (r.wrecked) return 0;
    const lost = percent * min(1, sqrt(mass / C.mass));
    r.hp = max(0, r.hp - lost); show(r);
    return lost;
  }

  function place(r) {
    if (r.ag) { const m = r.ag.motion; r.x = m[4]; r.y = m[5]; r.z = m[6]; r.yaw = m[9] + Math.PI; }
    else if (r.at) { r.x = r.at.x; r.y = r.at.y; r.z = r.at.z; r.yaw = atan2(-r.at.fx, -r.at.fz); }
  }
  function burst(r) {
    r.wrecked = true; r.hp = 0; r.t = 0; r.wet = 0;
    if (r.ag) { r.ag.condition = 0; r.burst?.(r.ag); }
    fx?.blast(r);
    globalThis.__koopSfx?.blast?.(r.x, r.z, r.boat);
    if (!r.boat) globalThis.__koopStreetEvents?.post('blast', r.x, r.z, { y: r.y, who: r }); // public/npc/street-events.js
    if (!r.boat) globalThis.__koopCasualties?.blast(r.x, r.y, r.z);
  }
  // 저절로 난 엔진 불(slow): 터지지 않는다. 끄거나 다 번지면 그을린 차로 남아 견인된다
  function smoulder(r, dt) {
    r.outT2 = r.wet >= 1 ? (r.outT2 || 0) + dt : 0; if (!r.tended && !r.wet) r.burnT = (r.burnT || 0) + dt;
    if (r.outT2 > 5 || r.burnT > SLOW) { r.clean = r.outT2 > 5; // 제때 끈 차는 엔진룸만 탔다
      r.wrecked = true; r.hp = r.t = 0; if (r.ag) r.ag.condition = 0; }
  }
  function tick(dt) {
    if (!recs.size && !shown) return;
    const cam = game()?.camera, e = cam?.matrixWorld.elements, P = e ? { x: e[12], z: e[14] } : game()?.st?.pos;
    const near = [];
    for (const [ref, r] of recs) {
      const { ag } = r;
      if (ag) {
        if (!ag.parked && (!ag.active || ag.respawn === 3)) { drop(ref); continue; } // 치워졌거나 내가 빼앗은 차
        r.hp = ag.condition ?? 100;
      }
      place(r);
      fx?.cooling(r, r, dt);
      if (!r.wrecked) {
        if (r.slow && r.hp > 0 && r.hp < FIRE) smoulder(r, dt); else if (r.hp > 0 && r.hp < FIRE) { r.hp = max(0, r.hp - DRAIN * (1 - (r.wet || 0)) * dt); if (ag) ag.condition = r.hp; }
        if (r.hp <= 0) { if (!r.wrecked) burst(r); }
        else if (ag && !ag.parked && !ag.skid && r.hp < WEAK) { // 느려지고, 불이 붙으면 길에 세운다
          const m = ag.motion, top = (ag.maxSpeed || 14) * .62;
          r.cap = r.hp < FIRE ? max(0, min(r.cap, m[1]) - 6 * dt) : top;
          m[1] = min(m[1], r.cap); if (!r.cap) m[2] = max(m[2], .5);
        }
      }
      if (r.wrecked) {
        r.t = fx ? fx.burnt(r.t + dt, r) : r.t + dt;
        if (r.boat) r.sunk = min(r.sink, r.sunk + .45 * dt);
        if (ag) { if (!r.clean) paint(r); if (r.t > TOW && !ag.parked && !r.kept) ag.respawn ||= 1; }
        else if (r.boat && r.t > CLEAR && (!fx || fx.unseen(r))) { recs.delete(ref); continue; } // 다른 배가 온다
      }
      const d = P ? hypot(r.x - P.x, r.z - P.z) : 0;
      if (fx && d < SEE && r.y > -1000 && (r.boat ? r.hp < 35 && !r.wrecked : r.hp < 60)) near.push([d, r]);
    }
    if (near.length > SMOKING) near.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < near.length && i < SMOKING; i++) fx.fume(near[i][1], dt);
    label(dt, cam);
  }

  // ---- 부딪힌 탈것 위에 3초 동안 이름과 내구도
  function show(r) { shown = r; shownT = 3; }
  function label(dt, cam) {
    if (!shown || (shownT -= dt) <= 0 || !cam || typeof document === 'undefined' || !document.body) { shown = null; if (tag) tag.style.display = 'none'; return; }
    const r = shown, y = r.y - r.sunk + (r.boat ? min(r.height, 4) : r.height) + .7, v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements;
    const X = v[0] * r.x + v[4] * y + v[8] * r.z + v[12], Y = v[1] * r.x + v[5] * y + v[9] * r.z + v[13], Z = v[2] * r.x + v[6] * y + v[10] * r.z + v[14];
    if (!tag) {
      tag = document.createElement('div'); tag.id = 'wear-tag'; tag.setAttribute('role', 'status');
      tag.style.cssText = 'position:fixed;left:0;top:0;z-index:30;pointer-events:none;padding:4px 9px 6px;border-radius:9px;background:rgba(18,20,26,.8);color:#fff;font:600 12px/1.3 system-ui,sans-serif;white-space:nowrap;font-variant-numeric:tabular-nums';
      tag.append(document.createElement('span'), document.createElement('i'));
      tag.lastChild.style.cssText = 'display:block;height:3px;margin-top:3px;border-radius:2px';
      document.body.append(tag);
    }
    const on = Z < -1, hp = round(r.hp), tr = s => globalThis.__i18n?.tr?.(s) ?? s;
    tag.style.display = on ? 'block' : 'none'; if (!on) return;
    const sx = min(.94, max(.06, .5 + .5 * p[0] * X / -Z)) * innerWidth, sy = min(.8, max(.14, .5 - .5 * p[5] * Y / -Z)) * innerHeight;
    tag.style.transform = `translate(${round(sx)}px,${round(sy)}px) translate(-50%,-100%)`;
    const text = tr(r.n) + ' ' + hp + '%';
    if (tag.firstChild.textContent !== text) {
      tag.firstChild.textContent = text; tag.setAttribute('aria-label', tr(r.n) + ' ' + tr('내구도') + ' ' + hp + '%');
      tag.lastChild.style.background = `linear-gradient(90deg,${hp < 35 ? '#ff6b57' : hp < 60 ? '#ffc247' : '#6fdc8c'} ${hp}%,rgba(255,255,255,.22) 0)`;
    }
  }

  return {
    recs, traffic, collide, tick, drop,
    of: ref => recs.get(ref),
    /** 지금 타고 있는 탈것: { id, x, y, z(바닥 가운데), strength 0..1, length m, wrecked 터졌는가, aloft 하늘인가 }. id 'me' 는 내가 몰던 차 */
    fires() {
      const out = [], me = fx?.mine(); if (me?.strength > 0) out.push({ id: 'me', ...me });
      if (fx) for (const [id, r] of recs) { const strength = r.boat ? 0 : fx.flame(r); if (strength > 0) out.push({ id, x: r.x, y: r.y, z: r.z, strength, length: r.length, wrecked: r.wrecked, aloft: id === 'police-heli' && !r.wrecked }); }
      return out;
    },
    /** 불에 물을 뿌린다. part: 이번 화면에 끈 몫(합이 1 이면 꺼짐, 예: dt / 18). 남은 세기를 돌려주고 0 이면 꺼졌다. 김과 옅어지는 연기는 저절로 나온다 */
    douse(id, part) { const r = recs.get(id); return !fx ? 0 : id === 'me' ? fx.douseMine(part) : r ? fx.douse(r, part) : 0; },
    /** 소방차가 가는 중(true)이면 끌 때까지 불이 스스로 꺼지지 않고, 길을 치우는 시간도 멈춘다. 못 가게 되면 false */
    tend(id, on = true) { const r = recs.get(id); if (id === 'me') fx?.tendMine(on); else if (r) r.tended = on; },
    /** 견인차가 실어 갈 차(true)는 저절로 치우지 않는다. 못 가게 되면 false (wrecks.js) */
    keep(id, on = true) { const r = recs.get(id); if (id === 'me') fx?.keepMine?.(on); else if (r) { r.kept = on; if (on && r.ag?.respawn === 1) r.ag.respawn = 0; } },
    /** 배가 물에 잠긴 깊이 m 과, 배가 제 길을 가는 빠르기 0..1 */
    sunk: ref => recs.get(ref)?.sunk || 0,
    pace: ref => { const r = recs.get(ref); return !r ? 1 : r.wrecked ? 0 : r.hp < WEAK ? .62 : 1; },
    /** 터진 거리 차를 치우는 일을 여기서 맡는가 */
    holds: ag => !!fx && recs.has(ag),
    set fx(v) { fx = v; if (!v) { for (const k of [...recs.keys()]) drop(k); tag?.remove(); tag = null; } }, get fx() { return fx; },
  };
}
/** 게임에 하나 */
export const wear = () => (globalThis.__koopWear ||= createWear());
