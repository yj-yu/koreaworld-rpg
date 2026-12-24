// 이야기 속 동네 일 (encounters.js 의 tale 이 그 일이 있을 때만 받는다). 글은 encounter-text.js 의 t..., 이야기마다 다른 내용은 stories.json 의 x
//   photo 증명사진과 가게 사진, fetch 가게에서 사다 주기, quiz 연습 상대, beat 박자 맞추기, greet 지나가는 이웃에게 인사와 전단,
//   dress 겉옷 골라 주기, chase 날아간 종이 잡기, escort 마중 나가 짐 들어 주기, race 달리기 시합
// K: encounters.js 의 KIT. e: 오늘 일(god/day.js here), A: 그 사람
import { shoot } from './deeds.js';
import { grade } from '../god/story.js';
const { sin, cos, hypot, max, min, abs, round, random } = Math;
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = random() * (i + 1) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---- 사진: 딴짓하는 사람이 제대로 섰을 때(또는 웃을 때) 찍는다
const FIDGET = ['look', 'scratch', 'yawn', 'neck'];
async function photo(e, A, K) {
  const { T, L } = K, S = K.S(), smile = e.x?.smile; let t = 2, last = 1; 
  K.say(L(smile ? T.tSmile : T.tFace)); A.face = 1;
  S.each = dt => {
    const busy = !!A.d?.acts?.playing(A.pull); if (K.away(A) > 6) K.follow(A, 3, 1.4); else { K.stop(A); A.face = 1; }
    S.see = smile ? busy && A.pull === 'laugh' : !busy && t < 2.2;
    if (busy || (t -= dt) > 0) return; last = smile ? !last : 1; A.pull = last && smile ? 'laugh' : FIDGET[random() * FIDGET.length | 0]; K.act(A, A.pull); t = smile ? 1.2 : 2.2 + random() * 1.4;
  };
  return shoot(K, A, { up: 1.35, r: 3.4, near: 1.1, size: .3, label: T.tShot, hint: smile ? T.tLaugh : T.tStill, away: smile ? T.tNoLaugh : T.tMoved, out: T.tOut, got: T.tGot });
}

// ---- 심부름: 가까운 가게에서 사 와서 건넨다. 먼저 사 들고 왔으면 바로 건넨다
async function fetch(e, A, K, me) {
  const { T, L } = K, S = K.S(); let shop = null, t = 0;
  if (!e.got?.()) {
    S.reach = 900; S.shop = 1; shop = await window.__koopDay?.shop?.(e.fx, 700).catch(() => null); if (K.S() !== S) return false;
    if (!shop) { K.speak(A, L(T.tNoShop), 6); const h = K.spot(25, 45) || K.spot(10, 25); if (!h) return true; K.dest(h.x, h.z, T.sWalkD); S.each = () => K.follow(A, 1.5, 1.4); return K.until(() => K.away(h) < 6, 300); }
    K.dest(shop.x, shop.z, shop.name); K.say(K.fill(T.tShop, { p: shop.name })); let hi = 0;
    // 가게 앞까지 같이 걷고, 안에 들어가면 문밖에서 기다린다
    S.each = dt => { t += dt; if (K.G().interact?.inside) { K.stop(A); A.face = 0; return; } K.follow(A, 2.2, 1.5); if (!hi && K.away(shop) < 12) { hi = 1; K.speak(A, L(T.tWait), 5); } };
    if (!await K.until(() => e.got(), 900)) return false;
    K.undest();
    await K.until(() => !K.G().interact?.inside, 300);
  }
  K.say(K.fill(T.tBack, me)); K.speak(A, '🙋', 60); K.dest(A.x, A.z, me.n); S.each = () => { K.follow(A, 2, 1.6); if (S.mark) { S.mark.x = A.x; S.mark.z = A.z; } };
  if (!await K.press(A, '🛍️', T.tGive, 300, 2.6)) return false;
  K.undest(); S.each = null; K.stop(A); A.face = 1; K.G().hands?.react?.('give', { seconds: 1.1 }); await K.pause(.5); K.act(A, 'take'); await K.pause(1.1); if (e.fx.includes('boost')) K.act(A, 'sip'); else { K.keep(A, 'hug_bag'); A.bag = 1; } await K.pause(1.2);
  return true;
}

// ---- 연습 상대: 말을 듣고 골라 준다. x.q = [[하는 말, [고를 말...], [대답...]]...]. 첫 번째가 가장 좋은 답이고 화면에서는 섞인다. x.any 면 정답이 없다
async function quiz(e, A, K, me) {
  const { T, L } = K, S = K.S(), { q, any } = e.x, ask = e.pick?.j; S.each = () => { K.follow(A, 2.4, 1.4); }; let good = 0, idle = 0;
  for (let i = 0; i < q.length; i++) {
    const [say, opts, back] = q[i], order = shuffle(opts.map((_, j) => j)); K.act(A, i % 2 ? 'talk_hand' : 'think'); K.speak(A, K.fill(say, e.p), 20);
    const n = await K.ask(`${K.name(me.n)} ${i + 1}/${q.length}`, K.fill(say, e.p), order.map(j => K.fill(opts[j], e.p)), T.leave);
    if (n === -2) return false; if (n < 0) { if (++idle > 2) return false; i--; continue; }
    const j = order[n]; if (any && i === ask) S.pick = j; if (any || !j) good++; K.act(A, any || !j ? 'nod' : 'laugh'); K.speak(A, K.fill(back[j], e.p), 6); if (any || !j) K.cue('note', .3); await K.pause(3.2);
  }
  if (!any) { S.pick = grade(good, q.length); if (S.pick !== 1) K.say(L(S.pick ? T.tAll : T.tLow)); } return true;
}

// ---- 박자 맞추기: 고리가 작은 원에 닿을 때 누른다. x = { g 그 사람 몸짓, m 내 몸짓, s 한 박자(초), n 맞출 번수, say: [응원], hold 들고 있는 것, show 구경꾼 }
export const near = (t, s) => { const k = max(1, round(t / s)); return [k, abs(t - k * s)]; };
export const HIT = .3;
async function beat(e, A, K) {
  const { T, L } = K, S = K.S(), { g, m, s, n, hold, show, lines = [] } = e.x; let t = -1.2, got = 0, was = 0, tick = 0, run = 0, best = 0;
  if (show) { const p = K.spot(2, 3.5, 0, A), k = p && K.someone(k => k !== A.npc), B = k && await K.person(p, k); if (B) { B.face = A; K.act(B, 'nod'); } }
  if (hold) K.keep(A, hold);
  const el = S.frame = document.createElement('div'); el.className = 'sx-beat'; el.innerHTML = '<i></i><b></b>'; el.setAttribute('aria-hidden', 'true'); document.body.append(el); const ring = el.firstChild, dot = el.lastChild;
  K.say(K.fill(show ? T.tClap : T.tBeat, { m: n })); A.face = 1; K.follow(A, 3, 1.4);
  const p = { A, icon: '🎵', label: show ? T.tClapK : T.tBeatK, r: 6, run: () => {
    const [k, d] = near(t, s); if (t < s - HIT || k <= was) return; was = k; // 한 박자에 한 번
    const ok = d < HIT; el.classList.remove('ok', 'no'); void el.offsetWidth; el.classList.add(ok ? 'ok' : 'no'); if (!ok) { run = 0; return; }
    got++; best = max(best, ++run); dot.textContent = `${got}/${n}`; K.cue('note', .25 + min(.3, run * .04)); K.G().hands?.react?.(m || g, { seconds: min(2.4, s * .85) }); if (got % 3 === 0 && lines.length) K.speak(A, K.fill(lines[(got / 3 - 1) % lines.length], e.p), 2.6);
    for (const B of S.people.slice(1)) K.act(B, 'clap');
  } };
  dot.textContent = `0/${n}`; S.prompt = p;
  S.each = dt => {
    if (K.away(A) > 6) { el.hidden = true; K.follow(A, 3, 1.4); return; } K.stop(A); A.face = 1; if (el.hidden) el.hidden = false; t += dt;
    const k = max(1, Math.ceil(t / s)), left = k * s - t; ring.style.transform = `scale(${1 + min(1, left / min(s, 1.6)) * 1.5})`;
    if (k > tick) { tick = k; if (!hold) K.act(A, g); } // 그 사람이 먼저 보여 준다
  };
  const ok = await K.until(() => got >= n, 240); if (K.S() !== S) return false; S.prompt = null; S.each = null; el.remove(); S.frame = null; if (hold) { K.keep(A, null); K.act(A, 'bow'); } if (ok && best >= n) K.say(L(T.tPerfect)); return ok;
}

// ---- 지나가는 이웃: 앞에서 인사하거나 전단을 건넨다. 뒤에서 부르면 놀라서 세지 않는다. x = { n, item }
export const facing = (yaw, dx, dz) => (sin(yaw) * dx + cos(yaw) * dz) / (hypot(dx, dz) || 1) > .1;
async function greet(e, A, K) {
  const { T, L } = K, S = K.S(), { n, item } = e.x, met = new Set([A.npc.uuid]), mine = K.G().npc?.life?.n?.uuid; let got = 0, dry = 0, extra = 0, busy = 0, cur = null;
  K.say(K.fill(item ? T.tFlyer : T.tHello, { m: n }));
  const box = { height: 1.75, get x() { return cur ? cur.x : 0; }, get z() { return cur ? cur.z : 0; }, get y() { return cur ? cur._gy ?? cur.y ?? K.P().y : 0; } }; S.items.push(box);
  const all = () => [...(K.G().npc?.active || []), ...S.people.slice(1).map(B => Object.assign(B, { own: 1 }))].filter(a => a.npc && !met.has(a.npc.uuid) && a.npc.uuid !== mine && +a.npc.age >= 13 && !a.closed && !a.re && !a.sit);
  const reply = (a, name, line) => { if (a.own) K.act(a, name); else { a.act = { name }; a.wt = max(a.wt || 0, 2.2); } cur = a; K.speak(box, L(line), 3); };
  const p = { A: { get x() { return cur2?.x ?? 1e9; }, get z() { return cur2?.z ?? 1e9; } }, icon: item ? '📄' : '👋', label: item ? T.tFlyerK : T.tHelloK, r: 3.2, ok: () => !busy && !!cur2, run: () => {
    const a = cur2; if (!a || busy) return; busy = 1.6; met.add(a.npc.uuid); const q = K.P(); K.G().hands?.look?.(a); K.G().hands?.react?.(item ? 'give' : 'wave_small', { seconds: 1.1 });
    if (!facing(a.yaw || 0, q.x - a.x, q.z - a.z)) { reply(a, 'surprise', T.tBehind); return; }
    got++; K.cue('note', .25 + got * .05); const r = random() * 3 | 0; reply(a, item ? 'take' : r ? 'wave_small' : 'bow', (item ? T.tTake : T.tHi)[r]); K.speak(A, `${got}/${n}`, 2.5);
  } };
  let cur2 = null, look = 0; S.prompt = p;
  S.each = dt => {
    busy -= dt; if (busy < 0) busy = 0; K.follow(A, 2.6, 1.4);
    if ((look -= dt) < 0) { look = .15; cur2 = null; let bd = 3.1; for (const a of all()) { const d = K.away(a); if (d < bd) { bd = d; cur2 = a; } } dry = all().some(a => K.away(a) < 45) ? 0 : dry + .15; }
    // 거리가 비었으면 이웃을 하나씩 세운다 (많아야 셋)
    if (dry > 5 && extra < n) { dry = 0; extra++; const h = K.spot(12, 22), k = h && K.someone(k => !met.has(k.uuid)); if (k) K.person(h, k).then(B => { const q = K.P(); K.go(B, q.x, q.z, 1.1); }, () => {}); }
  };
  const ok = await K.until(() => got >= n, 420); if (K.S() !== S) return false; S.prompt = null; S.each = null; await K.pause(1.4); return ok;
}

// ---- 겉옷 골라 주기: 고른 대로 정말 갈아입는다. x.c = [[이름, 몸에 맞춘 색, 종류, 그 옷을 입었을 때 하는 말]...], x.best 는 그날 자리에 가장 어울리는 것
async function dress(e, A, K, me) {
  const { T, L } = K, S = K.S(), { c, best } = e.x; let on = -1, idle = 0; const seen = new Set(); S.each = () => { K.follow(A, 2.6, 1.4); };
  K.say(K.fill(T.tDress, me));
  for (;;) {
    const list = c.map((x, i) => i === on ? K.fill(T.tKeep, { c: x[0] }) : L(x[0])), n = await K.ask(K.name(me.n), L(on < 0 ? T.tDress0 : T.tDress1), list, T.leave);
    if (n === -2) return false; if (n < 0) { if (++idle > 2) return false; continue; }
    if (n === on) { S.pick = on; K.act(A, 'cheer'); K.speak(A, L(on === best ? T.tBest : T.tFine), 5); K.cue('note', .4); await K.pause(2.6); return true; }
    A.face = { x: A.x * 2 - K.P().x, z: A.z * 2 - K.P().z }; await K.pause(.9); K.act(A, 'sleeve'); if (!await K.wear(A, c[n][1], c[n][2])) return true; on = n; seen.add(n); await K.pause(.5); A.face = 1; await K.pause(.7); K.act(A, 'look'); K.speak(A, L(c[n][3]), 6); await K.pause(2.4);
  }
}

// ---- 날아간 종이: 바람이 불면 달아나고 잠잠해지면 눕는다. x = { n, what }
export function blow(f, dt, wind, wall) { // 종이 한 장. wind: [x, z] 빠르기(m/s), wall(x, z): 못 가는 곳
  f.vx += (wind[0] * f.k - f.vx) * min(1, dt * 2.4); f.vz += (wind[1] * f.k - f.vz) * min(1, dt * 2.4);
  const x = f.x + f.vx * dt, z = f.z + f.vz * dt; if (wall(x, z)) { f.vx *= -.4; f.vz *= -.4; return 0; }
  f.x = x; f.z = z; return hypot(f.vx, f.vz);
}
async function chase(e, A, K) {
  const { T, L } = K, S = K.S(), { n } = e.x, { InstancedMesh, PlaneGeometry, MeshStandardMaterial, Object3D, DoubleSide } = K.G().THREE;
  const m = new InstancedMesh(new PlaneGeometry(.21, .297).rotateX(-Math.PI / 2), new MeshStandardMaterial({ color: '#f3f1ea', roughness: .8, side: DoubleSide }), n), o = new Object3D(); m.frustumCulled = false; m.name = 'street-encounter-item'; K.G().scene.add(m); S.things.push(m);
  const F = Array.from({ length: n }, (_, i) => { const p = K.spot(3, 7, 0, A) || A; return { x: p.x, z: p.z, y: p.y, vx: 0, vz: 0, k: .75 + i * .12, s: 1, h: 0, a: random() * 6, dot: 1, height: .1 }; });
  for (const f of F) K.speak(f, '📄', 600); S.items = F; K.say(K.fill(T.tChase, { m: n })); let gust = 1, t = 0, dir = random() * 6.28, got = 0;
  const wall = (x, z) => K.road({ x, z }) === 1 || !K.clear(x, z, .15) || hypot(x - A.x, z - A.z) > 26, p = { A: F[0], icon: '📄', label: T.tCatch, r: 1.5, run: () => {
    const f = p.A; if (!f.s) return; f.s = 0; f.el?.remove(); f.el = null; got++; K.cue('note', .3); K.G().hands?.react?.('pick_up', { seconds: .9 }); K.speak(A, `${got}/${n}`, 2.5); } };
  S.prompt = p; A.face = 1;
  S.each = dt => {
    if ((t -= dt) < 0) { gust ^= 1; t = gust ? 1.7 + random() : 2.6 + random() * 1.4; if (gust) { dir += (random() - .5) * 2.4; if (got < n && !(A.sayT > 0)) K.speak(A, L(T.tGust), 2); } }
    const v = gust ? 3.1 : 0, w = [sin(dir) * v, cos(dir) * v]; let best = null, bd = 9;
    F.forEach((f, i) => {
      if (f.s) { const q = blow(f, dt, w, wall); f.a += q * dt * 2; f.h += ((q > .6 ? .16 + .12 * sin(f.a * 3) : .006) - f.h) * min(1, dt * 5); f.y = K.ground(f.x, f.z, f.y); const d = K.away(f); if (d < bd) { bd = d; best = f; } }
      o.position.set(f.x, f.y + f.h + .012, f.z); o.rotation.set(f.h > .03 ? sin(f.a * 2) * .7 : 0, f.a, f.h > .03 ? cos(f.a * 3) * .6 : 0); o.scale.setScalar(f.s || .0001); o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.instanceMatrix.needsUpdate = true; if (best) p.A = best; if (K.away(A) > 18) K.follow(A, 8, 1.6);
  };
  const ok = await K.until(() => got >= n, 300); if (K.S() !== S) return false; S.prompt = null; S.each = () => K.follow(A, 2, 2); await K.until(() => K.away(A) < 2.6, 12); return ok;
}

// ---- 마중: 저쪽에서 두리번거리는 분을 찾아 짐을 들고 함께 온다
async function escort(e, A, K, me) {
  const { T, L } = K, S = K.S(), h = K.spot(55, 85) || K.spot(30, 55) || K.spot(14, 30); if (!h) return true;
  const age = min(90, max(58, (+e.n.age || 40) + 27)), k = { uuid: 'mother-' + e.n.uuid, age, sex: 'f' }; // 늘 같은 어머니. 자식보다 스물일곱 살 위 (추정)
  const B = await K.person(h, k, { arch: 'kr-senior-f' }), at = { x: A.x, y: A.y, z: A.z }, near = K.spot(.7, 1.3, 0, B) || B, m = K.box(near, .4, .55, .26, '#6d2f3a'), lifts = K.G().loose, size = { w: .4, h: .55, d: .26 }; m.position.y = near.y + .285; K.dest(h.x, h.z, T.tMomD); K.say(L(T.tMom));
  let look = 0; S.each = dt => { A.face = 1; if ((look -= dt) < 0) { look = 4 + random() * 3; K.act(B, 'look'); } if (K.away(B) < 14) B.face = 1; };
  if (!await K.press(B, '👋', T.tMomK, 400, 3)) return false;
  K.undest(); K.act(B, 'nod'); K.speak(B, K.fill(T.tMomHi, me), 6); await K.pause(1.5);
  const C = { get x() { return m.position.x; }, get y() { return near.y; }, get z() { return m.position.z; }, height: .5 };
  if (!await K.press(C, '🧳', T.tBag, 200, 2.2)) return false;
  K.cue('note', .2); K.dest(at.x, at.z, me.n); const carry = () => { const y = K.G().st.yaw; m.position.set(K.P().x + sin(y) * .46, K.P().y + 1, K.P().z + cos(y) * .46); m.rotation.y = y; }; let q = 0, t = 6;
  S.each = dt => { if (!lifts) carry(); K.follow(B, 1.8, 1.05); if (K.away(B) > 12 && !(B.sayT > 0)) K.speak(B, L(T.tSlow), 3); else if ((t -= dt) < 0 && q < T.tMomQ.length) { t = 11; K.speak(B, L(T.tMomQ[q++]), 5); } A.face = B; };
  await lifts?.lift(m, size); if (K.S() !== S) return false;
  const D = K.spot(.9, 1.6, 0, A) || A; if (!await K.press(D, '🧳', T.tBagPut, 500, 2.6, () => K.away(B) < 9)) return false;
  K.undest(); await lifts?.put({ x: D.x, y: D.y, z: D.z }, 0); if (K.S() !== S) return false; m.position.set(D.x, D.y + .285, D.z); S.each = null; K.stop(B); K.go(B, A.x, A.z, 1.2); await K.until(() => hypot(A.x - B.x, A.z - B.z) < 1, 8); K.stop(B); A.face = B; B.face = A; K.act(A, 'hug'); K.act(B, 'hug'); K.cue('ripple_chime', .25); await K.pause(2.6); A.face = 1; return true;
}

// ---- 달리기 시합: 셋을 세고 결승점까지. 뒤처지면 기다려 주고 앞서면 힘을 낸다. 져도 괜찮다
export const pace = (ahead, t) => (t < 3 ? 4.7 : 4.35) + max(-.75, min(.55, ahead * -.09)); // ahead: 그 사람이 앞선 거리(m)
async function race(e, A, K) {
  const { T, L } = K, S = K.S(), h = K.spot(95, 135) || K.spot(60, 95) || K.spot(30, 60); if (!h) return true;
  K.dest(h.x, h.z, T.tGoal); K.say(L(T.tRace)); S.reach = 200; S.each = () => { K.follow(A, 1.8, 1.5); }; await K.pause(2.5); K.stop(A); A.face = h;
  for (const c of ['3', '2', '1']) { K.speak(A, c, 1); K.cue('note', .3); await K.pause(1); } K.speak(A, L(T.tGo), 2); K.cue('reward', .3);
  await K.go(A, h.x, h.z, 4.7); if (K.S() !== S) return false; let t = 0, won = 0, cheer = 0; const left = q => hypot(q.x - h.x, q.z - h.z);
  S.each = dt => { t += dt; const a = left(K.P()) - left(A); if (A.path) A.run = pace(a, t); if (!won) { if (left(K.P()) < 5) won = 1; else if (left(A) < 3 || !A.path && left(A) < 8) { won = 2; K.stop(A); A.face = 1; K.act(A, 'cheer'); } } if ((cheer -= dt) < 0) { cheer = 7; if (!won && !(A.sayT > 0)) K.speak(A, L(a > 4 ? T.tCome : T.tCatchUp), 2.5); } };
  const ok = await K.until(() => left(K.P()) < 5 && (won === 1 || K.away(A) < 9), 300); if (K.S() !== S) return false; const first = won === 1;
  S.each = null; await K.until(() => { K.follow(A, 2, 3.4); return K.away(A) < 3; }, 15); K.stop(A); A.face = 1; if (ok) { K.act(A, first ? 'lean_knees' : 'cheer'); K.speak(A, L(first ? T.tLost : T.tWon), 4); K.G().hands?.react?.(first ? 'cheer' : 'clap', { seconds: 1.8 }); await K.pause(3); } return ok;
}
export default { photo, fetch, quiz, beat, greet, dress, chase, escort, race };
