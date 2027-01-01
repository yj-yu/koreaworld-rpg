// 주먹 싸움 (번들 밖 모듈, carjack/carjack.js가 부른다): 플레이어의 주먹과 막기, 맞았을 때, 누가 맞는가.
// 체력과 쓰러짐은 casualties.js, 맞은 사람이 어떻게 하는지는 저마다의 코드가 맡는다: 시민 npc/npc.js strike, 경찰관 traffic-ext/police-foot.js strike,
//   끌려 나온 운전자와 검문 경찰관 carjack.js. 여기에는 누구를 겨누고 언제 닿는지만 있다.
// 걸을 때 Q(휴대폰은 주먹 버튼, 커서를 잠갔으면 왼쪽 클릭, 게임패드 RB): 누르면 바로 친다. 잇달아 치면 왼손, 오른손, 크게 휘두르기. 누르고 있으면 막는다.
// 힘은 어른 체력 100에 견준 놀이용 추정이다. 실제 주먹 한 대의 결과는 사람마다 크게 다르다. 미성년자는 칠 수 없다.
import { LAND, LENGTH } from '../people/fight-moves.js';
import { witness } from './witness.js';
import { noWall, REACH } from './blow.js';

const { sin, cos, atan2, hypot, min, max, abs, exp } = Math;
const wrap = a => atan2(sin(a), cos(a));
export const COMBO = [['jab', 'L', 12], ['cross', 'R', 14], ['hook', 'L', 24]]; // 동작, 손, 힘
// aim: 이만큼 앞의 사람까지 겨누고 한 걸음에 달라붙는다(놀이용 추정). stand: 주먹이 다 뻗었을 때 몸에 닿는 사이(그려진 팔 길이 + .17 m), stop: 맞는 순간 멎는 초, keep: 겨눈 사람을 놓지 않는 초
export const FEEL = { aim: 3.2, inside: 2.3, cone: 1.25, reach: REACH.fist, stand: { jab: .93, cross: 1.0, hook: .84 }, lunge: 7, stop: .055, keep: 2.2, stick: .8, chain: 1.1, next: .74, hold: .26, block: .3, guard: .45, slow: .4, slowT: .5, push: 1.5 };
// 주먹 아이콘 (Lucide hand-fist, ISC)
const FIST = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="display:block;margin:auto;pointer-events:none"><path d="M12.035 17.012a3 3 0 0 0-3-3l-.311-.002a.72.72 0 0 1-.505-1.229l1.195-1.195A2 2 0 0 1 10.828 11H12a2 2 0 0 0 0-4H9.243a3 3 0 0 0-2.122.879l-2.707 2.707A4.83 4.83 0 0 0 3 14a8 8 0 0 0 8 8h2a8 8 0 0 0 8-8V7a2 2 0 1 0-4 0v2a2 2 0 1 0 4 0"/><path d="M13.888 9.662A2 2 0 0 0 17 8V5a2 2 0 1 0-4 0"/><path d="M9 5a2 2 0 1 0-4 0v5"/><path d="M9 7V4a2 2 0 1 1 4 0v3.268"/></svg>';
export const HELP = [['주먹 (잇달아 누르면 연속 공격, 누르고 있으면 막기)', 'Q']];

/** people(): 칠 수 있는 사람들 [{ x, y, z, kind: 'citizen' | 'driver' | 'officer', hit(harm, nx, nz) -> 'hit' | 'down' | false }]. free(): 지금 두 손을 쓸 수 있나 */
export function createFight({ st, velVec, coll, casualties, people, free = () => true, shake = () => {}, toast, G = () => globalThis.__game }) {
  const P = st.pos;
  let now = 0, blow = null, combo = 0, lastAt = -99, queued = false, pressed = -1, guarding = false, mine = null, slowT = 0, dash = { k: 0, feet: 1, dash: 0 }, hurtAt = -99, kx = 0, kz = 0, lock = null, serial = 0, scene = null, button = null, nearT = 0, seen = false;
  const pose = d => { if (st.doing && st.doing !== mine) return false; st.doing = mine = d; return true; };
  const drop = () => { if (mine && st.doing === mine) st.doing = null; mine = null; };
  const indoors = () => !!G()?.npc?.room?.fists?.(); // 버스, 지하철, 가게, 홀, 공항, 응급실, 집 안에서 제 발로 서 있다 (npc/room-reacts.js)
  const able = () => st.mode === 'walk' && (indoors() || !st.metro && !st.stay && (!st.seat || !!st.seat.walks?.())) && !st.bike && !st.airRide && !(st.swimP?.climb != null) && casualties()?.hp('player') > 0 && !casualties()?.of('player') && (!st.doing || st.doing === mine) && free();

  // ---- 겨누기: 보는 쪽 앞의 가장 가까운 사람. 바로 곁이면 옆이나 뒤에 있어도 돌아서서 친다 ----
  function target(range = indoors() ? FEEL.inside : FEEL.aim) {
    // 걷는 중이면 가려는 쪽, 아니면 보는 쪽. 싸우던 사람은 웬만하면 바꾸지 않는다
    let best = null, bs = Infinity; const v = hypot(velVec.x, velVec.z), look = v > .6 ? atan2(velVec.x, velVec.z) : st.yaw, held = lock && now - lastAt < FEEL.keep ? lock : null;
    for (const p of people()) {
      if (abs((p.y ?? P.y) - P.y) > 1.2) continue; const dx = p.x - P.x, dz = p.z - P.z, d = hypot(dx, dz); if (d > range) continue;
      const a = abs(wrap(atan2(dx, dz) - look)), same = p.ref === held; if (a > FEEL.cone && d > 1.3 && !(same && v < .6)) continue;
      const s = d + a * .6 - (same ? FEEL.stick : 0); if (s < bs && clear(p) && (d <= far(p) || open(p))) { bs = s; best = p; }
    }
    return best;
  }
  // 벽이나 유리창 너머는 닿지 않는다. 실내 사람은 방이 따로 가려 준다. 판매대(reach)는 정말로 사이에 있을 때만 더 멀리 닿는다
  const clear = p => indoors() || noWall(P, p, P.y, 1.25, coll);
  const far = p => p.reach > FEEL.reach && !noWall(P, p, P.y, .5, coll) ? p.reach : FEEL.reach;
  // 멀리 있는 사람은 걸어서 닿을 수 있을 때만 겨눈다: 허리 높이의 울타리, 판매대, 차 너머로는 끌려가지 않는다
  function open(p) {
    if (indoors()) return true; const ex = p.x - P.x, ez = p.z - P.z; if (!p.reach && !noWall(P, p, P.y, .5, coll)) return false;
    for (const a of G()?.traffic?.agents || []) { const m = a.motion; if (!a.active || abs(m[4] - P.x) > 12 || abs(m[6] - P.z) > 12) continue;
      for (let k = .2; k < 1; k += .2) { const x = P.x + ex * k - m[4], z = P.z + ez * k - m[6]; if (abs(x * m[7] + z * m[8]) < (a.len || 4.6) / 2 && abs(x * m[8] - z * m[7]) < (a.wid || 1.85) / 2) return false; } }
    return true;
  }
  function throwPunch() {
    if (now - lastAt > FEEL.chain) combo = 0;
    const [move, side, harm] = COMBO[combo % COMBO.length]; combo++;
    // 판매대가 막고 있으면 몸을 숙여 뻗는다. 그때 휘두르기는 닿지 않으니 곧게 친다
    const at = target(), lean = at && far(at) > FEEL.reach && hypot(at.x - P.x, at.z - P.z) > FEEL.reach, act = lean && move === 'hook' ? 'cross' : move;
    // 멀면 먼저 달라붙고, 주먹은 닿는 순간에 맞춰 나간다. arg.t: 동작의 시계를 여기서 돌려 맞는 순간 함께 멎는다
    const gap = at ? hypot(at.x - P.x, at.z - P.z) - FEEL.stand[act] : 0, wait = max(0, gap / FEEL.lunge - LAND[act]), arg = { t: 0, lean: lean ? 1 : 0, feet: 1 };
    const d = { do: act, side, over: true, still: true, fresh: true, arg }; if (!pose(wait > .02 ? { do: 'guard', side: 'R', over: true, still: true, arg: dash } : d)) return; dash.dash = 0;
    blow = { move: act, harm, t: -wait, landed: false, at, pose: d, arg, stop: 0, stuck: 0 }; lock = at?.ref || null; lastAt = now;
  }
  function press() {
    if (pressed >= 0) return; pressed = now;
    if (!able()) return; if (blow) queued = true; else throwPunch();
  }
  const release = () => { pressed = -1; if (guarding) { guarding = false; drop(); } };

  // ---- 신고와 수배: 경찰이 보고 있으면 바로, 아니면 본 시민이 112에 신고해야 오른다 ----
  function crime(p, down) {
    const W = G()?.traffic?.wanted; if (!W?.add || p.kind === 'officer') return; // 경찰관을 친 일은 police-foot.js가 센다
    const why = globalThis.__koopLib?.lifeText?.('rAssault') || '';
    if (!scene || now - scene.at > 40 || hypot(scene.x - P.x, scene.z - P.z) > 80) scene = { id: 'assault:' + ++serial, told: false, stars: 0 };
    Object.assign(scene, { at: now, x: P.x, y: P.y, z: P.z }); if (down) scene.down = true; if (p.grave) scene.grave = true; // 운행 중인 버스 기사 폭행은 더 무겁게 벌한다(특정범죄가중처벌법 제5조의10)
    const s = scene, count = () => { const n = (s.down ? 2 : 1) + (s.grave ? 1 : 0); if (n > s.stars && W.level < 3) W.add(n - s.stars, why); s.stars = max(s.stars, n); };
    if (s.told || W.level > 0 && G().traffic.dispatch?.custody?.pursuit?.sees || policeNear()) { s.told = true; count(); }
    else witness.call({ id: s.id, kind: 'assault', to: 112, x: P.x, y: P.y, z: P.z, see: 40, alone: 30, done: called => { if (called) { s.told = true; count(); } else if (scene === s) scene = null; } });
  }
  function policeNear() { for (const a of G()?.traffic?.agents || []) if (a.police && a.active && hypot(a.motion[4] - P.x, a.motion[6] - P.z) < 45) return true; return false; }

  function land() {
    const p = blow.at && still(blow.at) || target(FEEL.reach); if (!p) return;
    const dx = p.x - P.x, dz = p.z - P.z, d = hypot(dx, dz) || 1; if (d > far(p) || abs((p.y ?? P.y) - P.y) > 1.2 || abs(wrap(atan2(dx, dz) - st.yaw)) > 1.1 || !clear(p)) return;
    const r = p.hit(blow.harm, dx / d, dz / d); if (!r) return; blow.stop = FEEL.stop * (blow.harm > 20 ? 1.6 : 1); if (r === 'down') lock = null;
    globalThis.__koopSfx?.impact?.('person', blow.harm > 20 ? 5 : 3, p.x, p.z); shake(blow.harm > 20 ? .16 : .08); globalThis.navigator?.vibrate?.(blow.harm > 20 ? 40 : 20);
    if (!indoors()) globalThis.__koopStreetEvents?.post('shock', p.x, p.z, { y: P.y, who: 'fist-fight' }); crime(p, r === 'down');
  }
  /** 겨눈 사람이 아직 맞을 수 있나: 몸은 목록을 새로 읽어 확인한다 */
  const still = q => people().find(p => p.ref === q.ref) || null;

  // ---- 맞을 때. nx, nz: 밀리는 쪽. 막고 있고 상대를 보고 있으면 FEEL.block 배만 다친다. from 'police': 일반 경찰관(casualties.js). 다친 만큼을 돌려준다 ----
  function hurt(harm, nx = 0, nz = 0, { blunt = 1, from = '' } = {}) {
    const CA = casualties(); if (!CA || st.mode !== 'walk' || CA.of('player')) return 0;
    const facing = -(nx * sin(st.yaw) + nz * cos(st.yaw)) > .2, h = harm * (guarding && facing ? FEEL.block : 1);
    if (st.bike) st.dropBike?.(velVec.x, velVec.z, 2);
    CA.hurt('player', h, from); hurtAt = now; if (!guarding) slowT = FEEL.slowT; kx += nx * FEEL.push * blunt * (guarding ? .5 : 1); kz += nz * FEEL.push * blunt * (guarding ? .5 : 1);
    if (!guarding && !blow) { const s = sin(st.yaw), c = cos(st.yaw); if (pose({ do: 'bumped', over: true, still: false, fresh: true, arg: { x: nx * c - nz * s, z: nx * s + nz * c, hard: min(1, .35 + h / 30) } })) mine.until = now + .55; }
    globalThis.__koopSfx?.impact?.('person', 2 + h / 8, P.x, P.z); shake(.1 + h / 120); globalThis.navigator?.vibrate?.(50);
    return h;
  }

  // ---- 걷기가 끝난 뒤 매 프레임(carjack.js onWalk): 치는 동안은 발이 느려지고 상대에게 반걸음 들어간다 ----
  function brake(f, dt) { P.x -= velVec.x * dt * (1 - f); P.z -= velVec.z * dt * (1 - f); velVec.x *= f; velVec.z *= f; }
  function walked(dt, person) {
    if (!(dt > 0)) return; const x = P.x, z = P.z; let went = 0;
    if (blow && blow.t < LENGTH[blow.move] * .8) {
      brake(.25, dt); const p = blow.at && (still(blow.at) || blow.at);
      if (p && !blow.landed) {
        const dx = p.x - P.x, dz = p.z - P.z, d = hypot(dx, dz) || 1; st.yaw += wrap(atan2(dx, dz) - st.yaw) * min(1, dt * 22); if (person) person.rotation.y = st.yaw;
        const k = blow.stuck > .08 ? 0 : max(0, min(FEEL.lunge * dt, d - FEEL.stand[blow.move])); P.x += dx / d * k; P.z += dz / d * k; went = k;
      }
    } else if (lock && !blow && mine?.ready && hypot(velVec.x, velVec.z) < .4) { // 숨 고르는 동안에도 싸우던 사람을 마주 본다
      const p = still({ ref: lock }); if (p && hypot(p.x - P.x, p.z - P.z) < 4) { st.yaw += wrap(atan2(p.x - P.x, p.z - P.z) - st.yaw) * min(1, dt * 9); if (person) person.rotation.y = st.yaw; }
    } else if (guarding) brake(FEEL.guard, dt); else if (slowT > 0) brake(FEEL.slow, dt);
    if (kx || kz) { P.x += kx * dt; P.z += kz * dt; const k = exp(-dt / .14); kx *= k; kz *= k; if (hypot(kx, kz) < .04) kx = kz = 0; }
    if (P.x !== x || P.z !== z) { coll?.push?.(P, .35, P.y + .5); person?.position.copy(P); if (went > .02) blow.stuck = hypot(P.x - x, P.z - z) < went * .4 ? blow.stuck + dt : 0; } // 막혀 못 나아가면 그 자리에서 친다
  }

  function step(dt) {
    now += dt; if (slowT > 0) slowT -= dt;
    const ok = able(); if (!ok) { if (blow || guarding || mine) { blow = null; guarding = queued = false; drop(); } }
    else {
      if (blow) {
        const was = blow.t; if (blow.stop > 0) blow.stop -= dt; else blow.t = blow.stuck > .08 && blow.t < 0 ? 0 : blow.t + dt; blow.arg.t = max(0, blow.t); if (blow.t < 0) dash.dash = min(1, dash.dash + dt / .09);
        if (was < 0 && blow.t >= 0) pose(blow.pose);
        if (!blow.landed && blow.t >= LAND[blow.move]) { land(); blow.landed = true; }
        if (blow && blow.t >= LENGTH[blow.move] * (queued ? FEEL.next : 1)) { blow = null; if (queued) { queued = false; throwPunch(); } else drop(); }
      } else if (pressed >= 0 && now - pressed > FEEL.hold) { if (!guarding && pose({ do: 'guard', over: true, still: false, arg: { k: 1 } })) guarding = true; }
      else if (mine?.until && now > mine.until) drop();
      if (!blow && !guarding && !mine && !st.doing && now - lastAt < 2.2) pose({ do: 'guard', side: 'R', over: true, still: false, ready: true, arg: { k: 0 } }); // 싸우는 동안은 주먹을 들고 있다
      else if (mine?.ready && now - lastAt > 2.2) drop();
      if (mine?.ready) { const calm = hypot(velVec.x, velVec.z) < .25; mine.still = calm; mine.arg.feet = calm ? 1 : 0; } // 서 있으면 두 발을 벌려 딛고, 걸으면 걸음에 맡긴다
    }
    if ((nearT -= dt) <= 0) { nearT = .25; show(ok); }
  }

  // ---- 휴대폰 버튼: 걸을 때, 칠 사람이 곁에 있거나 싸우는 중이거나 경찰에 쫓길 때만 보인다. 누르는 동안에는 사라지지 않는다 ----
  let gone = 0;
  function show(ok) {
    const D = globalThis.document; if (!D?.body?.classList?.contains('mb-touch')) return;
    const want = ok && (now - max(lastAt, hurtAt) < 6 || G()?.traffic?.wanted?.level > 0 || people().some(p => hypot(p.x - P.x, p.z - P.z) < FEEL.aim + .2 && abs((p.y ?? P.y) - P.y) < 1.2)); gone = want ? 0 : gone + .25;
    const on = want || pressed >= 0 || seen && ok && gone < 2; if (on === seen) return; seen = on;
    if (!button) {
      if (!on) return; button = D.createElement('button'); button.type = 'button'; button.id = 'mb-btn-punch'; button.className = 'mb-ext'; button.innerHTML = FIST; button.setAttribute('aria-label', '주먹, 누르고 있으면 막기');
      button.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { button.setPointerCapture(e.pointerId); } catch {} button.classList.add('on'); press(); });
      for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) button.addEventListener(k, () => { button.classList.remove('on'); release(); });
      button.addEventListener('click', e => { e.stopPropagation(); if (!e.detail) { press(); release(); } }); button.addEventListener('contextmenu', e => e.preventDefault());
      D.body.append(button);
    }
    button.style.display = on ? '' : 'none';
  }

  // ---- 키: 걸을 때만. Shift+Q는 그래픽 화질 그대로 ----
  const typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(globalThis.document?.activeElement?.tagName || '');
  function down(e) {
    if (e.code !== 'KeyQ' || e.shiftKey || e.metaKey || e.ctrlKey || e.altKey || st.mode !== 'walk' || typing() || document.body.matches('.ui-modal') || (st.stay || document.body.matches('.held-in')) && !(st.stay?.free && indoors()) || document.body.matches('.hm-in,.ci-inside') && !indoors()) return;
    e.stopImmediatePropagation(); if (!e.repeat) press();
  }
  const up = e => { if (e.code === 'KeyQ') release(); };
  const click = e => { if (!e.button && st.mode === 'walk' && document.pointerLockElement && e.target === document.pointerLockElement) press(); }, unclick = e => { if (!e.button) release(); };
  if (globalThis.addEventListener && globalThis.document) { addEventListener('keydown', down, true); addEventListener('keyup', up, true); addEventListener('mousedown', click); addEventListener('mouseup', unclick); addEventListener('blur', release); }

  const api = globalThis.__koopFight = {
    step, walked, press, release, hurt, target,
    get guarding() { return guarding; }, get busy() { return !!blow || guarding; }, get move() { return blow?.move || ''; },
    /** 마지막으로 주먹을 낸 뒤 지난 시간(초): 경찰관은 이것으로 맞서는지 안다 */
    get since() { return now - lastAt; },
  };
  return api;
}
