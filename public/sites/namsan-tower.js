// A visit to N Seoul Tower: the ticket hall at its foot, the lift with its film on the ceiling, the ring observatory of T5 at its real
// height with the city of the game outside, telescopes, a slow postbox, and the evening light that tells how clean the air is.
import * as R from './namsan-tower-rules.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { sunTimes } from '../lib/sun-times.js';
import { isRestDay } from '../lib/kr-holidays.js';
import { FLOOR, CORE, RAIL, LIFT, SHOP, POST, at, sheet, room, roomSolids, desk, deskSolids, SLAB, film, wash } from './namsan-tower-build.js';
const { sin, cos, PI, hypot, min, max, abs, atan2, round, exp } = Math, D = PI / 180;

// The entrance: a point of the building's wall (metres from the landmark, x east, z south) and the way it looks. An estimate: the real way in is indoors.
const DOOR = { x: -21.55, z: -18.1, face: 285 }, NEAR = 420, EYE = 1.6;
const PLAYER_R = 6.75;

export function create(kit) {
  const { THREE: T, st, g } = kit, G = () => globalThis.__game, [ox, oz] = kit.xz(...R.TOWER), cx = ox + 2, cz = oz + .3; // the shaft stands 2 m east of the landmark's point
  const cues = (n, v = .5, o = {}) => globalThis.__koopSfx?.cue?.(n, v, undefined, undefined, { own: true, ...o });
  let base = null, F = 0, s = null, big = null, hall = null, cab = null, undo = [], building = null, gone = false;
  let up = false, saved = null, lift = null, scope = null, hud = null, fade = null, ticket = false, air = 0, pm = 15, airT = 0, gradeK = -1;
  const door = { x: 0, y: 0, z: 0, yaw: PI - DOOR.face * D };

  // light on the outside: kept for the whole city, everything else only near the tower
  const glow = wash(T); glow.visible = false; kit.scene.add(glow);
  const seat = () => { // the model sits on the ground of the landmark list and may be seated again when finer ground arrives
    const e = G()?.landmarks?.entries?.find?.(e => e.id === 'namsan-tower'), y = e?.y ?? kit.ground(ox, oz);
    if (base !== null && abs(y - base) < .02) return false; base = y; F = y + FLOOR; glow.position.set(cx, y, cz); glow.updateMatrix(); glow.updateMatrixWorld(true); return true;
  };
  function place() {
    if (!cab) return; for (const m of [big, cab.mesh]) { m.position.set(cx, F, cz); m.updateMatrix(); m.updateMatrixWorld(true); }
    const n = [sin(DOOR.face * D), -cos(DOOR.face * D)]; door.x = ox + DOOR.x; door.z = oz + DOOR.z; door.y = max(...[-2.6, 0, 2.6].flatMap(u => [1, 3].map(v => kit.ground(door.x + n[0] * v - n[1] * u, door.z + n[1] * v + n[0] * u)))) + .02;
    hall.position.set(door.x, door.y, door.z); hall.rotation.set(0, door.yaw, 0); hall.updateMatrix(); hall.updateMatrixWorld(true);
    undo.forEach(f => f()); undo = [kit.solid(roomSolids(cx, F, cz)), kit.solid(deskSolids(door.x, door.y, door.z, door.yaw)), kit.glow(s.mat, 1, .32)];
    const solids = solidsOf(g.coll); if (solids) { const b = solids.add(SLAB, 'site', 'namsan-tower-hall'); solids.move(b, door.x, door.y + .04, door.z, sin(door.yaw), cos(door.yaw)); undo.push(() => solids.remove(b)); } // the walk takes low plain solids for walls, this registry has floors and ramps
  }
  function* works() { s = yield* sheet(kit); yield; big = yield* room(s); big.visible = false; yield; hall = desk(s); yield; cab = film(T); cab.mesh.visible = false; kit.scene.add(big, hall, cab.mesh); }
  function build() { // one step a frame
    const it = building = works(), next = () => { if (gone || building !== it) return; if (it.next().done) { building = null; place(); } else requestAnimationFrame(next); }; next();
  }
  // the news pins of the city are drawn through walls: none of them while one is up here
  let pins = []; const hidePins = () => { pins = kit.scene.children.filter(o => o.name === 'news-marker'); for (const o of pins) o.layers.mask = 0; }, showPins = () => { for (const o of pins) o.layers.set(0); pins = []; };
  function strip() { building = null; undo.forEach(f => f()); undo = []; cab?.dispose(); for (const m of [big, hall]) { m?.removeFromParent(); m?.geometry.dispose(); } s?.dispose(); s = big = hall = cab = null; }

  const veil = on => { if (!fade) { fade = document.createElement('div'); fade.className = 'ci-fade'; fade.style.transitionDuration = '.35s'; document.body.append(fade); void fade.offsetWidth; } fade.classList.toggle('on', on); };
  const rest = () => { try { return isRestDay(); } catch { return false; } };
  const sky = () => { const w = G()?.weather; return { night: kit.night() > .45, km: R.seeKm(w?.mode, pm) }; };
  const book = () => kit.note('seen') || {}, cards = () => kit.note('cards') || [];

  // ---- up and down
  function enter() { if (up) return; up = true; saved = { dist: st.camDist, pitch: st.camPitch }; big.visible = cab.mesh.visible = true; glow.visible = false; hidePins(); }
  function leave() { if (!up) return; up = false; airT = 0; st.hallEye = false; showPins(); scope = null; show(null); st.camDist = max(4, saved.dist); st.camPitch = .2; if (big) big.visible = cab.mesh.visible = false; const p = g.getPerson?.(); if (p) p.visible = st.mode !== 'drive'; const c = G().camera; c.fov = 65; c.updateProjectionMatrix(); }
  function ride(way) {
    if (lift || !big) return; const a = LIFT, inside = at(a, 4.35), from = { ...st.pos }, long = way > 0 ? R.RIDE : 9; let on = way < 0, tick = -1;
    lift = { way }; if (way > 0) veil(true); else { cab.doors(1); }
    kit.sfx('lift');
    kit.ride({ eye: EYE, at(t) {
      if (way > 0) {
        if (t < .4) return { x: from.x, y: from.y, z: from.z };
        if (!on) { on = true; enter(); cab.doors(0); st.camYaw = -a * D; st.camPitch = -.42; veil(false); cues('wind', .22); }
        const k = t - .4, h = R.climb(k, long); cab.fly(-h * 9, min(1, h * 1.15));
        for (const [i, w, say] of [[0, .4, '전망대로 올라갑니다. 천장을 올려다보세요'], [1, .62 * long, '귀가 먹먹하죠? 침을 꿀꺽 삼켜 보세요']]) if (k > w && tick < i) { tick = i; kit.toast(say); if (i) cues('pond_splash', .12, { rate: .5 }); }
        const open = min(1, max(0, (k - long) / 1.1)), go = min(1, max(0, (k - long - .9) / 1.5)); if (open && tick < 2) { tick = 2; cues('lift_ding', .5); cues('door_open', .3, { delay: .3 }); st.camPitch = min(st.camPitch, .04); }
        cab.doors(open); if (go >= 1) return null;
        const p = at(a, 4.35 + (PLAYER_R - 4.35) * go * go * (3 - 2 * go)), shake = k < long ? .006 * sin(k * 31) * sin(PI * h) : 0; if (open) st.camPitch += (.04 - st.camPitch) * .06;
        return { x: cx + p[0], y: F + .01 + shake, z: cz + p[2], yaw: PI - a * D };
      }
      const go = min(1, t / 1.1), k = t - 2, h = R.climb(k, long); cab.doors(k > 0 ? 0 : 1 - max(0, (t - 1.2) / .8)); if (k > 0 && tick < 0) { tick = 0; kit.toast('안녕히 가세요. 땅으로 내려갑니다'); st.camPitch = -.4; } if (k > 0) cab.fly(h * 9 - 9, 1 - h);
      if (k > long && tick < 1) { tick = 1; veil(true); } if (k > long + .4) return null;
      const p = at(a, PLAYER_R + (4.35 - PLAYER_R) * go); return { x: cx + p[0], y: F + .01 + (k > 0 && k < long ? .006 * sin(k * 31) * sin(PI * h) : 0), z: cz + p[2], yaw: go < 1 ? -a * D : PI - a * D };
    }, done(ok) {
      lift = null; veil(false); cab?.doors(way > 0 ? 1 : 0); cab?.fly(0, 0);
      if (way > 0) { if (!ok) { if (st.mode !== 'walk') return leave(); stand(at(a, PLAYER_R)); if (!up) enter(); } cues('step_indoor', .3); kit.once('up', 40).then(first => { if (first) kit.toast('해발 약 {n} m, 서울이 한눈에 들어와요', { n: round(F) }); }); kit.act('look', '🗼'); }
      else { leave(); const n = [sin(DOOR.face * D), -cos(DOOR.face * D)]; st.pos.set(door.x + n[0] * 1.4 - n[1] * 1.6, door.y + .04, door.z + n[1] * 1.4 + n[0] * 1.6); st.camYaw = -DOOR.face * D; st.yaw = door.yaw; st.vy = 0; st.onGround = true; ticket = false; cues('lift_ding', .5); }
    } });
  }
  const stand = p => { st.pos.set(cx + p[0], F + .01, cz + p[2]); st.vy = 0; st.onGround = true; };

  function buy() {
    const now = R.gate(kit.hour(), rest()), q = sky(), grade = R.GRADES[R.airGrade(pm)], seen = Object.keys(book()).length, mail = R.arrived(cards(), Date.now()).filter(c => !c.read).length;
    const say = [now === 'early' ? '아직 문을 열지 않았어요. 오전 10시에 열어요' : now === 'closed' ? '오늘은 문을 닫았어요' : now === 'last' ? '오늘 마지막 입장이 끝났어요. 문 닫기 30분 전까지만 올라가요' : kit.fill('오늘 {h}까지 열어요. 지금 위에서는 {n} km 앞까지 보여요', { h: rest() ? '23:00' : '22:30', n: round(q.km) }),
      kit.fill('공기: {a}. 밤에 타워가 {c}으로 켜져요', { a: kit.tr(grade.air), c: kit.tr(grade.ko) })];
    const rows = []; if (now === 'open') rows.push(ticket ? ['엘리베이터 타기', '표 있음', () => { ride(1); }] : ['전망대 어른 표', R.ADULT, async () => { if (await kit.pay(R.ADULT, '표를 받았어요. 엘리베이터로 오세요')) { ticket = true; ride(1); } }]);
    if (now === 'open' && !ticket && kit.carry('tower')) rows.unshift(['초대권으로 올라가기', '1장', () => { kit.carry('tower', 0); ticket = true; ride(1); }]);
    rows.push([kit.fill('망원경으로 찾은 곳 {n} / {m}', { n: seen, m: R.SIGHTS.length }), null, () => { album(); return false; }]);
    if (mail) rows.push([kit.fill('느린 엽서가 {n}장 도착했어요', { n: mail }), '읽기', () => { read(); return false; }]);
    kit.menu('남산서울타워 전망대', say, rows);
  }
  const later = f => setTimeout(f, 0); // a panel opened from a row must wait until that row's panel is done
  function album() {
    const b = book(), q = sky(); later(() => kit.menu('서울 찾기 수첩', '망원경으로 찾은 곳이에요. 낮과 밤에 따로 도장을 찍어요', R.SIGHTS.map(p => { const v = b[p.id] || 0; return [v ? p.ko : p.clue, (p.when !== 'night' ? v & 1 ? '☀️' : '○' : '') + (p.when !== 'day' ? v & 2 ? '🌙' : '○' : ''), () => { if (!v) kit.toast(p.when === 'night' && !q.night ? '밤에만 찾을 수 있어요' : p.when === 'day' && q.night ? '낮에만 찾을 수 있어요' : R.canSee(p, q) ? '지금 찾을 수 있어요. {w} 망원경을 보세요' : '오늘은 멀리까지 안 보여요. 공기가 맑은 날 다시 와요', { w: kit.tr(R.wind(R.SCOPES.find(a => R.inSwing(p, a)))) }); return false; }]; })));
  }

  // ---- telescopes
  const sizeOf = p => ({ ...p, ...R.way(...p.at) });
  function look(a) {
    if (scope) { scope.not = scope.goal?.id; return next(); }
    const p = at(a + 4, RAIL - 1.12); scope = { az: a, fov: 14, hold: 0, yaw: -a * D, pitch: .03, not: null, goal: null, said: '' };
    st.camYaw = -a * D; st.camPitch = .03; cues('switch', .4); next();
    kit.ride({ eye: EYE, leave: true, at: () => scope && { x: cx + p[0], y: F + .01, z: cz + p[2], yaw: PI - a * D }, done() { scope = null; show(null); const c = G().camera; c.fov = 65; c.updateProjectionMatrix(); st.camPitch = .05; } });
  }
  function next() { const o = scope; o.goal = R.nextSight(o.az, sky(), book(), o.not); o.hold = 0; o.found = 0; if (o.goal) { o.goal = sizeOf(o.goal); const [x, z] = kit.xz(...o.goal.at); o.to = [x, kit.ground(x, z) + o.goal.h, z]; } show(o.goal ? kit.fill('찾아보세요: {clue}', { clue: kit.tr(o.goal.clue) }) : kit.tr('오늘은 여기서 더 찾을 것이 없어요')); }
  function show(line, sub) {
    if (!line) { hud?.remove(); hud = null; return; }
    if (!hud) { hud = document.createElement('div'); hud.style.cssText = 'position:fixed;inset:0;z-index:4;pointer-events:none;background:radial-gradient(circle at 50% 50%,transparent 0 41vmin,rgba(0,0,0,.55) 43vmin,#05070a 46vmin)'; hud.innerHTML = '<div style="position:absolute;left:50%;top:calc(50% - 40vmin);transform:translateX(-50%);max-width:62vmin;padding:7px 14px;border-radius:12px;background:rgba(8,14,20,.72);color:#fff;text-align:center;font-size:15px;line-height:1.4"><div></div><div style="opacity:.75;font-size:12.5px"></div></div><div style="position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px;border:1.5px solid rgba(255,255,255,.6);border-radius:50%"></div>'; document.body.append(hud); }
    const [a, b] = hud.firstChild.children; if (a.textContent !== line) a.textContent = line; if (sub !== undefined && b.textContent !== sub) b.textContent = sub;
  }
  function gaze(dt) {
    const o = scope, c = G().camera, k = min(1, o.fov / 40); // the sticks and the mouse turn a zoomed picture more gently
    o.yaw += ((st.camYaw - o.yaw + 3 * PI) % (2 * PI) - PI) * k; const lim = R.SWING * D, off = ((-o.yaw - o.az * D + 3 * PI) % (2 * PI)) - PI; o.yaw = -(o.az * D + min(lim, max(-lim, off))); st.camYaw = o.yaw;
    o.pitch = min(.5, max(-.2, o.pitch + (st.camPitch - o.pitch) * k)); st.camPitch = o.pitch;
    const a = -o.yaw, ex = cx + sin(a) * 15, ey = F + 1.55, ez = cz - cos(a) * 15; let want = 14;
    if (o.goal) {
      const dx = o.to[0] - ex, dz = o.to[2] - ez, r = hypot(dx, dz), da = atan2(sin(atan2(dx, -dz) - a), cos(atan2(dx, -dz) - a)) / D, de = (atan2(o.to[1] - ey, r) + o.pitch) / D, miss = hypot(da * cos(o.pitch), de), z = R.zoomFor(o.goal);
      if (miss < 5 || o.found) want = z + (14 - z) * min(1, max(0, (miss - 1.2) / 3.8)); if (miss < max(1, z * .3)) o.hold += dt; else o.hold = max(0, o.hold - dt);
      if (o.hold > .9 && !o.found) { o.found = 1; hit(o.goal); }
      if (!o.found && (o.t = (o.t || 0) - dt) <= 0) { o.t = .25; const deg = ((a / D) % 360 + 360) % 360; show(hud?.firstChild.firstChild.textContent || ' ', kit.fill('{w} {d}도', { w: kit.tr(R.wind(deg)), d: round(deg) }) + (miss < 5 ? ' ' + kit.tr('바로 그 근처예요') : miss < 14 ? ' ' + kit.tr('가까워지고 있어요') : '')); }
    }
    o.fov += (want - o.fov) * min(1, dt * 3.2);
    c.position.set(ex, ey, ez); c.lookAt(ex + sin(a) * cos(o.pitch), ey - sin(o.pitch), ez - cos(a) * cos(o.pitch)); c.fov = o.fov; c.near = 3; c.updateProjectionMatrix(); c.updateMatrixWorld();
  }
  function hit(p) {
    const b = book(), q = sky(), bit = q.night ? 2 : 1, was = b[p.id] || 0; b[p.id] = was | bit; kit.note('seen', b); cues('ripple_chime', .4);
    show(kit.fill('{name}, {n} km', { name: kit.tr(p.ko), n: p.km.toFixed(1) }), was & bit ? kit.tr('다시 만났어요') : was ? kit.tr(q.night ? '밤의 모습도 수첩에 적었어요' : '낮의 모습도 수첩에 적었어요') : p.snow && G().weather?.snowCover > .3 ? kit.tr(p.snow) : kit.tr('수첩에 도장을 찍었어요'));
    kit.once('see-' + p.id, 10); if (Object.keys(b).length === R.SIGHTS.length) kit.once('all', 60).then(first => { if (first) kit.toast('서울 찾기 수첩을 다 채웠어요!'); }); kit.act('look', '🔭');
  }

  // ---- the counter, the postbox, the names on the glass
  function shop() {
    const grade = R.airGrade(pm), i = R.GRADES[grade], got = R.GRADES.filter(x => kit.done('pin-' + x.id)).length, m = new Date(Date.now() + 9 * 36e5).getUTCMonth(), cold = m >= 10 || m < 3;
    // prices of the counter are estimates
    kit.menu('T5 기념품 가게', kit.fill('오늘의 빛 배지는 그날 공기에 따라 색이 달라요. 모은 배지 {n} / 4', { n: got }), [
      [kit.fill('오늘의 빛 배지: {c}', { c: kit.tr(i.ko) }), kit.done('pin-' + i.id) ? '있어요' : 5000, async () => { if (kit.done('pin-' + i.id)) { kit.toast('이미 있는 색이에요. 공기가 달라진 날 또 오세요'); return false; } if (await kit.pay(5000, '배지를 가방에 달았어요')) { await kit.once('pin-' + i.id, 15); kit.act('gift', '📍'); if (got === 3) kit.toast('네 가지 빛을 모두 모았어요. 서울의 하늘을 다 겪은 사람이에요'); } }],
      ['엽서와 우표', 2000, async () => { if (await kit.pay(2000, '엽서를 샀어요. 북쪽 창가의 빨간 우체통에 넣어요')) kit.note('blank', (kit.note('blank') || 0) + 1); }],
      cold ? ['따뜻한 코코아', 5500, async () => { if (await kit.pay(5500, '창가에 서서 마시는 코코아, 손부터 따뜻해져요')) kit.act('eat', '☕'); }] : ['구름 솜사탕', 6000, async () => { if (await kit.pay(6000, '하늘에서 떼어 온 것 같아요')) kit.act('eat', '🍭'); }]]);
  }
  function box() {
    const n = kit.note('blank') || 0, mail = R.arrived(cards(), Date.now()), wait = cards().length - mail.length;
    const send = (to, who) => [to, null, () => { if (!(kit.note('blank') > 0)) { kit.toast('엽서가 없어요. 기념품 가게에서 살 수 있어요'); return false; } kit.note('blank', kit.note('blank') - 1); const w = G().weather; kit.note('cards', [...cards(), { t: Date.now(), who, h: round(kit.hour()) % 24, m: w?.mode || 'clear', g: R.airGrade(pm), night: +sky().night }].slice(-12)); cues('switch', .5); kit.act('gift', '💌'); kit.once('card', 20); kit.toast('툭, 엽서가 우체통 바닥에 닿았어요. 잊을 때쯤 도착할 거예요'); }];
    kit.menu('서울에서 가장 높은 우체통', kit.fill('빈 엽서 {n}장, 가는 중인 엽서 {w}장. 내일이 되어야 도착해요', { n, w: wait }), [send('며칠 뒤의 나에게 쓰기', 'me'), send('멀리 사는 친구에게 쓰기', 'friend'), send('가족에게 쓰기', 'home'), ...(mail.length ? [[kit.fill('도착한 엽서 읽기 ({n}장)', { n: mail.length }), null, () => { read(); return false; }]] : [])]);
  }
  const MODE = { clear: '맑은 하늘', rain: '빗소리', snow: '흩날리는 눈', haze: '뿌연 하늘', wind: '거센 바람' };
  function read() {
    const all = cards(), i = all.reduce((k, c, j) => R.arrived([c], Date.now()).length && (k < 0 || !c.read && all[k].read) ? j : k, -1), c = all[i]; if (!c) return; const d = new Date(c.t + 9 * 36e5); c.read = 1; kit.note('cards', all);
    later(() => kit.menu(kit.fill('{m}월 {d}일의 엽서', { m: d.getUTCMonth() + 1, d: d.getUTCDate() }), [kit.tr({ me: '그날의 내가 오늘의 나에게', friend: '친구가 답장과 함께 보내 준 엽서', home: '가족이 냉장고에 붙여 두었던 엽서' }[c.who] || '그날의 내가 오늘의 나에게'), kit.fill('{h}시쯤 전망대에서 썼어요. 창밖은 {w}, 타워는 {c}이었어요.', { h: c.h, w: kit.tr(MODE[c.m] || MODE.clear), c: kit.tr(R.GRADES[c.g].ko) }), kit.tr(c.night ? '불빛 하나하나가 누군가의 저녁이라고 생각하니 마음이 따뜻했어요. 잘 지내죠?' : '저 아래 어딘가에 우리 집도 있어요. 오늘도 잘 지내고 있죠?')], [['소중히 간직하기', null, () => { all.splice(i, 1); kit.note('cards', all); kit.act('read', '💌'); kit.toast('엽서를 수첩 사이에 끼워 두었어요'); }]]));
  }
  function city(p) {
    const [ko, en, , , zone] = R.CITIES[p.i]; let time = ''; try { time = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: zone }).format(Date.now()); } catch {}
    kit.toast('{c}까지 {k} km. 그곳은 지금 {t}이에요', { c: globalThis.__i18n?.on ? en : ko, k: round(p.km).toLocaleString('en-US'), t: time });
    const b = kit.note('cities') || {}; if (!b[p.i]) { b[p.i] = 1; kit.note('cities', b); const n = Object.keys(b).length; if (n === 10) kit.once('cities', 30).then(f => { if (f) kit.toast('유리창에서 도시 열 곳을 읽었어요. 세계 여행 기분이에요'); }); }
  }
  const PANES = R.panes();

  return {
    keep: () => up || !!lift,
    near(x, z, out) {
      if (!cab || building || lift) return;
      if (!up) { const n = [sin(DOOR.face * D), -cos(DOOR.face * D)]; kit.point(out, x, z, { x: door.x + n[0] * 1.9, z: door.z + n[1] * 1.9, y: door.y, r: 3.4, icon: '🎫', label: '남산서울타워 전망대 표 사기', low: -1, run: buy }); return; }
      if (scope) { out.push({ kind: 'site', x, z, r: 9, d: 0, low: -1, icon: '🔭', label: scope.found ? '다음 곳 찾기' : '다른 곳 찾기 (걸으면 그만 보기)', run: () => look(scope.az) }); return; }
      const P = (a, r, p) => { const q = at(a, r); kit.point(out, x, z, { x: cx + q[0], z: cz + q[2], y: F, ...p }); };
      P(LIFT, CORE + .6, { r: 1.7, icon: '🛗', label: '엘리베이터로 내려가기', run: () => ride(-1) });
      for (const a of R.SCOPES) P(a + 4, RAIL - .9, { r: 1.35, low: -1, icon: '🔭', label: '망원경 보기', run: () => look(a) });
      for (const k of [-1, 0, 1]) P(SHOP + k * 14, CORE + 2.5, { r: 1.5, icon: '🎁', label: '기념품 가게', run: shop });
      P(POST, CORE + 1, { r: 1.7, icon: '📮', label: '느린 우체통', run: box });
      const dx = x - cx, dz = z - cz, r = hypot(dx, dz); if (r > 10.2) { const a = (atan2(dx, -dz) / D + 360) % 360, here = PANES.filter(p => abs(R.turn(a, p.pane * 11.25)) < 5.6), p = here.find(p => p.row === +(st.camPitch < .02)) || here[0]; if (p) out.push({ kind: 'site', x, z, r: 2, d: 1.2, low: 1, icon: '🌏', label: '유리창 글씨 읽기', run: () => city(p) }); }
    },
    step(dt, far) {
      if ((airT -= dt) <= 0) {
        airT = 1; seat() && place(); const w = G()?.weather, v = w?.liveData?.pm25; if (Number.isFinite(v)) pm = v; else if (!air) { air = 1; import('../app-ext/weather.js').then(m => { pm = m.climPm(Date.now(), R.TOWER[0], w?.mode === 'rain').pm25; }).catch(() => {}); }
        const h = kit.hour(), set = sunTimes(...R.TOWER).set, dark = G()?.env?.tod === 'night' || kit.night() > .3 && h >= 12, on = (R.litAt(h, set) || h === 12) && dark ? kit.night() : 0, k = R.airGrade(pm);
        const c = G()?.camera?.position, d = c ? hypot(c.x - cx, c.z - cz) : far; glow.visible = !up && on > .02 && (d < 1900 || c.y - kit.ground(c.x, c.z) > 12); /* from the streets further off the houses hide the shaft */ glow.material.color.setHex(R.GRADES[k].hex).multiplyScalar(on * .75 * (.35 + .65 * exp(-d / 6000))); gradeK = k;
        if (far < NEAR && base !== null) { if (!cab && !building) build(); } else if (far > NEAR * 1.35 && (s || building) && !up) strip();
      }
      if (!up) return;
      const p = st.pos, r = hypot(p.x - cx, p.z - cz); if (!lift && (st.mode !== 'walk' || r > 13.5 || abs(p.y - F) > 3)) { leave(); return; }
      if (!lift && !scope && r > RAIL - .3) { const k = (RAIL - .3) / r; p.x = cx + (p.x - cx) * k; p.z = cz + (p.z - cz) * k; }
      g.keys?.delete('Space'); st.camDist = .01; st.hallEye = true; // indoors: no place names, no rain, softer street noise. The walk clears it again before the next picture
      const who = g.getPerson?.(); if (who) who.visible = false;
      if (scope) return gaze(dt);
      const c = G().camera; c.position.set(p.x, p.y + EYE, p.z); const cp = cos(st.camPitch); c.lookAt(p.x - sin(st.camYaw) * cp, p.y + EYE - sin(st.camPitch), p.z - cos(st.camYaw) * cp); c.updateMatrixWorld();
    },
    dispose() { gone = true; if (up) leave(); strip(); glow.removeFromParent(); glow.geometry.dispose(); glow.material.dispose(); fade?.remove(); hud?.remove(); },
    debug: { ride, look, city, shop, box, buy, album, read, get up() { return up; }, get F() { return F; }, get scope() { return scope; }, get door() { return door; }, get ready() { return !!cab && !building; }, get tri() { return [big, hall, cab?.mesh, glow].map(m => m?.geometry.index.count / 3); }, axis: [cx, cz], glow },
  };
}
