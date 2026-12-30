// 길에서 만나는 일 (번들 밖 모듈). 걷다 보면 하루 몇 번 몸으로 풀 일이 생긴다: 떨어진 지갑, 길 묻는 사람, 굴러가는 귤,
//   사진 부탁, 길 잃은 아이, 가방 도둑, 도와준 사람과 다시 만나기, 폐를 끼친 사람이 따지기. 규칙은 encounter-rules.js, 글은 encounter-text.js.
// 새 타이머 없음: 평소에는 E 키 둘러보기(interact.register)가 부르는 near()에서 시간과 걸은 거리만 센다. 일이 있는 동안만 프레임을 쓴다.
// 부담 주지 않기: 모른 척하고 지나가면 조용히 끝난다. 거리의 사람은 한 번에 많아야 둘을 새로 세운다.
import { loadPerson, loadCitizen, releaseCitizen, keepDoing } from '../npc/citizen-double.js';
import { pickCitizenArchetype } from '../npc/core.js';
import { fill } from '../lib/josa-fill.js';
import { current } from '../god/body.js';
import { T } from './encounter-text.js';
import * as R from './encounter-rules.js';
import { record } from '../god/moments.js';
import { casualties as CA } from '../life/casualties.js';
import { reachable, stagger, ADULT } from '../life/blow.js';
import { RUN } from '../npc/street-reacts.js';

const D = document, U = p => new URL(p, D.baseURI).href, { sin, cos, atan2, hypot, min, max, PI, random } = Math;
const G = () => window.__game, god = () => window.__god || { s: {}, sv() {} }, en = () => god().s.en ||= {};
const L = s => window.__i18n?.tr?.(s) ?? s, esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const kday = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10), won = v => v.toLocaleString();
const say = s => G().toast?.(s), cue = (n, g = .4, x, z) => window.__koopSfx?.cue?.(n, g, x, z);
const QUIET = '#god-q, #city-quiz, #koop-bd, #koop-me.on, #god-dn, #god-wake, #ui-coach.open, #god-vg, #ui-menu.open, #ph.on, body.map-open, body.photo-mode, body.ui-modal';
const END = Symbol('end');
let V = null, S = null, gap = R.gapOf(random()), sec = 0, walked = 0, last = null, t0 = 0, retry = 0, noTale = 0, going = new Set(), raf = 0, tf = 0;

// ---- 자리와 사람 ----
const P = () => G().st.pos, coll = () => G().streamer?.collider, onFoot = () => { const st = G().st; return st.mode === 'walk' && (!st.seat || arms()?.busy || G().hands?.busy) && !st.home?.active && !G().traffic?.riding && !G().interact?.inside; };
const ground = (x, z, y) => G().surfaceAt(x, z, y + .6, 1.2);
const away = (a, b = P()) => hypot(a.x - b.x, a.z - b.z);
const road = p => coll()?.kindAt?.(p.x, p.z, true); // 2 보도, 1 차도
const clear = (x, z, r = .45) => !coll()?.hits?.({ x, z }, r);
/** 사이에 차도가 있는가 (길 건너편 사람은 부르지 않는다) */
const across = (a, x, z) => { for (const k of [.2, .35, .5, .65, .8]) if (coll()?.kindAt?.(a.x + (x - a.x) * k, a.z + (z - a.z) * k, true) === 1) return true; return false; };
/** 빈 자리: 보도 먼저, 없으면 차도도 건물도 아닌 곳. ahead 1: 보이는 앞쪽, -1: 보이지 않는 뒤쪽, 0: 아무 데나 */
function spot(from, to, ahead = 0, at = P()) {
  const yaw = G().st.camYaw, c = coll(); let best = null, bs = ahead ? -.6 : -9;
  for (let i = 0; i < 160; i++) {
    const a = random() * 2 * PI, d = from + random() * (to - from), x = at.x + sin(a) * d, z = at.z + cos(a) * d, f = ahead * -(sin(yaw) * sin(a) + cos(yaw) * cos(a));
    if (ahead && f < .25) continue;
    const k = c?.kindAt?.(x, z, true); let s = f + random() * .3 - (k === 2 ? 0 : 1); if (k === 1 || s <= bs) continue;
    if (from < 30 && across(at, x, z)) s -= 1; if (s <= bs || !clear(x, z, k === 2 ? .45 : 1.3)) continue;
    const y = ground(x, z, at.y + 1.5); if (Math.abs(y - at.y) > 3) continue;
    bs = s; best = { x, y, z };
  }
  return best;
}
/** 새로 세울 시민: 이 도시 사람 중 지금 거리에 없는 어른 */
function someone(ok = () => true) {
  const N = G().npc, list = N?.citizens || [], out = new Set([...(N?.active || []).map(a => a.npc?.uuid), N?.life?.n?.uuid]);
  for (let i = 0; i < 80 && list.length; i++) { const n = list[random() * list.length | 0]; if (+n?.age >= 20 && n.displayName && !out.has(n.uuid) && !String(n.uuid).includes(':') && ok(n)) return n; }
  return null;
}
async function person(p, n, o = {}) {
  const me = S, g = G(), A = { o: new g.THREE.Group(), own: true, pose: { gesture: 'none', yaw: 0 }, npc: n, ...p, yaw: random() * 6, v: 0, path: null, i: 0, run: 0 };
  A.o.name = 'street-encounter';
  if (o.driver) await loadCitizen(A, n.uuid, null, g); else await loadPerson(A, look => {
    const arch = o.arch || pickCitizenArchetype(n), profile = look.archAvatar(n, arch, o.extra || {});
    return { profile, opts: { id: n.uuid, age: +n.age, job: arch.split('-')[1] } };
  }, g);
  if (!A.d || S !== me) { releaseCitizen(A); throw END; } // 부르는 사이에 다른 일로 바뀌었다
  A.o.position.set(A.x, A.y, A.z); g.scene.add(A.o); S.people.push(A);
  return A;
}
let NAV = null;
async function go(A, x, z, speed = 1.35) {
  const n = A.goN = (A.goN || 0) + 1; A.want = [x, z]; NAV ||= await import('../nav/nav.js');
  const r = await NAV.plan(G(), A.x, A.z, x, z).catch(() => null); if (A.goN !== n || A.closed) return false;
  if (!r?.pts?.length) { A.path = null; return false; }
  A.path = r.pts.map(p => Array.isArray(p) ? p : [p.x, p.z]); A.i = 0; A.run = speed; return true;
}
const stop = A => { A.goN = (A.goN || 0) + 1; A.path = null; };
const act = (A, name, o) => A.d?.acts?.start(name, { side: 'R', ...o });
/** 플레이어에게 다가온다 (움직이면 길을 다시 잡는다) */
function follow(A, near, speed = 1.4) {
  const d = away(A), now = performance.now(); if (d < near) { stop(A); A.face = 1; return true; }
  A.run = min(4.6, max(speed, speed + (d - near - 1.5) * .45)); // 멀어지면 종종걸음, 더 멀면 뛴다
  if (!A.path || hypot(A.want[0] - P().x, A.want[1] - P().z) > 3 && now > (A.re || 0)) if (now > (A.re || 0)) { A.re = now + 1500; go(A, P().x, P().z, A.run); }
  return false;
}
// 플레이어의 주먹(life/fight.js): 하던 일은 그것으로 끝나고, 비틀거리다 달아난다. 체력이 바닥나면 쓰러져 구급차를 기다린다
function punched(A, harm, nx, nz) {
  const key = A.npc?.uuid || (A.key ||= 'meet-' + random()); if (A.ca || !A.d) return false; const left = CA.hurt(key, harm);
  if (S?.people.includes(A)) { if (S.card) S.card.remove(); finish(); }
  A.t = 0; A.gone = true; stop(A);
  if (left <= 0) { A.v = 0; A.ca = CA.collapse({ who: 'citizen', key, name: A.npc?.name || '', pos: A, onUp: () => { A.ca = null; keepDoing(A, null); A.gone = false; }, onAway: () => { A.ca = null; A.taken = true; } }); return 'down'; }
  stagger(A.d.acts, A.yaw, harm, nx, nz); A.v = 0; speak(A, L(RUN[random() * RUN.length | 0]), 2.4);
  for (const [a, d] of [[0, 24], [.7, 22], [-.7, 22], [1.4, 18], [-1.4, 18]]) { const w = atan2(nx, nz) + a, x = A.x + sin(w) * d, z = A.z + cos(w) * d; if (clear(x, z) && road({ x, z }) !== 1) { go(A, x, z, 3.8); break; } }
  return 'hit';
}
reachable((add, at) => { for (const A of [...(S?.people || []), ...going]) if (A.d && !A.in && !A.ca && !A.closed && !(+A.npc?.age < ADULT) && away(A, at) < 4) add({ ref: A, kind: 'citizen', x: A.x, y: A.y, z: A.z, hit: (h, x, z) => punched(A, h, x, z) }); });
function stepPerson(A, dt) {
  if (A.ca) { const bed = A.ca.bed; if (bed) Object.assign(A, { x: bed.x, y: bed.y, z: bed.z, yaw: bed.yaw }); keepDoing(A, bed ? 'on_stretcher' : 'knocked_down'); A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.pose.yaw = A.yaw; A.d.step(dt, 0, undefined, A.pose); return; }
  let v = 0, yaw = A.yaw; const q = A.path?.[A.i];
  if (q) {
    const dx = q[0] - A.x, dz = q[1] - A.z, d = hypot(dx, dz);
    if (d < max(.35, A.v * dt)) { if (++A.i >= A.path.length) A.path = null; } else yaw = atan2(dx, dz);
    v = A.run;
  } else if (A.face) { const f = A.face === 1 ? P() : A.face; yaw = atan2(f.x - A.x, f.z - A.z); }
  const w = atan2(sin(yaw - A.yaw), cos(yaw - A.yaw)); A.yaw += w * min(1, dt * 8);
  A.v += max(-10 * dt, min(6 * dt, v - A.v)); if (!q && A.v < .05) A.v = 0;
  if (A.v) { // 가는 쪽으로 곧장 움직인다 (몸은 조금 늦게 돈다)
    const s = q ? yaw : A.yaw; A.x += sin(s) * A.v * dt; A.z += cos(s) * A.v * dt;
    if (away(A) < .55) { const d = away(A) || 1; A.x = P().x + (A.x - P().x) / d * .55; A.z = P().z + (A.z - P().z) / d * .55; }
  }
  arms()?.block?.(A); const y = ground(A.x, A.z, A.y); A.y += (y - A.y) * min(1, dt * 12);
  A.o.position.set(A.x, A.y, A.z); A.o.rotation.y = A.yaw; A.pose.yaw = A.yaw; if (A.in) return;
  A.d.step(dt, A.v, undefined, A.pose);
}
// 물건: 지갑, 가방 상자와 귤
function box(p, w, h, d, color) {
  const { Mesh, BoxGeometry, MeshStandardMaterial } = G().THREE, m = new Mesh(new BoxGeometry(w, h, d), new MeshStandardMaterial({ color, roughness: .7 }));
  m.position.set(p.x, p.y + h / 2 + .01, p.z); m.rotation.y = random() * 6; m.name = 'street-encounter-item'; G().scene.add(m); S.things.push(m); return m;
}
const arms = () => G().loose, BOX = { w: .5, h: .36, d: .38 }, BAG = { w: .3, h: .24, d: .13, bag: 1 };          // 두 팔과 손이 정말 든다 (interact/loose.js)
const drop = m => { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); m.dispose?.(); };

// ---- 말풍선 (사람 머리 위, 많아야 둘) ----
const CSS = '.sx-say{position:fixed;left:0;top:0;z-index:4;max-width:220px;padding:6px 10px;border-radius:12px;background:rgba(255,255,255,.94);color:#16202c;font:600 13px/1.4 system-ui,sans-serif;pointer-events:none;box-shadow:0 2px 8px rgba(0,0,0,.25);will-change:transform;word-break:keep-all;text-align:center}.sx-say[hidden]{display:none}.sx-dot{padding:0;background:none;box-shadow:none;font-size:17px;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}.sx-vf{position:fixed;left:50%;top:50%;z-index:3;height:80vh;max-width:96vw;aspect-ratio:4/3;transform:translate(-50%,-50%);border:2px solid rgba(255,255,255,.85);border-radius:6px;box-shadow:0 0 0 100vmax rgba(0,0,0,.35);pointer-events:none}.sx-pic{position:fixed;left:50%;top:46%;z-index:6;max-width:min(300px,60vw);max-height:52vh;border:9px solid #fff;border-bottom-width:30px;border-radius:3px;box-shadow:0 8px 28px rgba(0,0,0,.45);pointer-events:none;transform:translate(-50%,-50%) rotate(-3deg);animation:sxp 4.5s both}@keyframes sxp{0%{opacity:0;transform:translate(-50%,-30%) rotate(4deg)}8%,88%{opacity:1;transform:translate(-50%,-50%) rotate(-3deg)}100%{opacity:0}}.sx-fl{position:fixed;inset:0;z-index:5;background:#fff;pointer-events:none;animation:sxf .25s forwards}@keyframes sxf{from{opacity:.55}to{opacity:0}}.sx-beat{position:fixed;left:50%;bottom:30vh;z-index:4;width:76px;height:76px;margin-left:-38px;pointer-events:none;border-radius:50%;background:rgba(10,18,30,.45)}.sx-beat[hidden]{display:none}.sx-beat i{position:absolute;inset:0;border:4px solid #ffdc8e;border-radius:50%;will-change:transform}.sx-beat b{position:absolute;inset:6px;display:grid;place-items:center;border:3px solid #fff;border-radius:50%;color:#fff;font:700 17px system-ui,sans-serif}.sx-beat.ok b{animation:sxo .35s}.sx-beat.no b{animation:sxn .35s}@keyframes sxo{from{background:#4ade80;transform:scale(1.2)}}@keyframes sxn{from{background:#f87171;transform:scale(.85)}}';
export function speak(A, text, s = 5) {
  if (!A) return; if (!D.getElementById('sx-css')) { const c = D.createElement('style'); c.id = 'sx-css'; c.textContent = CSS; D.head.append(c); }
  if (!A.el) { A.el = D.createElement('div'); A.el.className = A.dot ? 'sx-say sx-dot' : 'sx-say'; A.el.setAttribute('role', 'status'); A.el.translate = false; A.el.hidden = true; D.body.append(A.el); }
  A.el.textContent = text; A.sayT = s;
}
let vec = null;
export function bubble(A, dt) {
  if (!A.el) return; A.sayT -= dt;
  if (A.sayT <= 0) { A.el.remove(); A.el = null; return; }
  const cam = G().camera; vec ||= new (cam.position.constructor)(); vec.set(A.x, A.y + (A.height || .1) + (A.dot ? .12 : .3), A.z); const d = vec.distanceTo(cam.position); vec.project(cam);
  const on = vec.z < 1 && Math.abs(vec.x) < 1 && Math.abs(vec.y) < 1 && d < 45 && !D.body.classList.contains('map-open'); A.el.hidden = !on; if (!on) return;
  const w = A.el.offsetWidth, W = innerWidth, x = max(6, min(W - w - 6, (vec.x + 1) / 2 * W - w / 2)), y = max(D.getElementById('toast')?.style.opacity === '1' ? 132 : 70, (1 - vec.y) / 2 * innerHeight - A.el.offsetHeight);
  A.el.style.transform = `translate(${x | 0}px,${y | 0}px)`;
}

// 사진 틀: 가운데 4:3. 찍힌 화면은 그린 직후에 옮겨 담아 잠깐 보여 준다 (저장하지 않는다)
const FH = .8, FW = () => min(.96, FH * innerHeight * 4 / 3 / innerWidth);
const print = () => new Promise(done => setTimeout(() => requestAnimationFrame(() => { try {
    const src = G().renderer.domElement, c = D.createElement('canvas'), w = src.width * FW(), h = src.height * FH, k = 360 / max(w, h); c.width = w * k | 0; c.height = h * k | 0; const x = c.getContext('2d');
    x.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, c.width, c.height); const px = x.getImageData(0, 0, c.width, c.height).data; let lit = 0; for (let i = 0; i < px.length; i += 4004) lit = max(lit, px[i]);
    if (lit < 8) return; c.className = 'sx-pic'; c.setAttribute('aria-hidden', 'true'); D.body.append(c); setTimeout(() => c.remove(), 4500);
  } catch {} finally { done(); } })));

// ---- 진행: 장면은 async 함수 하나. until()이 프레임마다 조건을 본다. 떠나거나 몸이 바뀌면 END로 끝난다 ----
const until = (ok, s = 60) => new Promise((yes, no) => S ? S.wait.push({ ok, t: s, yes, no }) : no(END));
const pause = s => until(() => false, s);
/** 사람이나 물건 앞에서 E: 눌렀으면 true, 시간이 지나면 false */
function press(A, icon, label, s = 60, r = 2.6, ok = null) {
  let hit = false; const p = S.prompt = { A, icon, label, r, ok, run: () => { hit = true; } };
  const off = v => { if (S?.prompt === p) S.prompt = null; return v; };
  return until(() => hit, s).then(off, e => { off(); throw e; });
}
/** 옆 카드에서 고르기. 고르지 않으면 -1, 건너뛰기를 누르면 -2. m: [상황 이름, 고른 번호마다 moments.js 번호, 건너뛰기 단추의 번호]. 직접 누른 답만 성격 추정에 남긴다 */
async function ask(k, t, list, skip, m) {
  let pick = null; const t1 = performance.now(), keep = i => { if (m && i != null) record(m[0], i, Math.round(performance.now() - t1)); }; const el = await V.sideCard(`<div class="k" translate="no">${esc(k)}</div><p class="t" translate="no">${esc(t)}</p>`, list.map(t => ({ t: L(t) })), i => { pick = i; keep(m?.[1][i]); }, skip || T.leave); if (S) S.card = el; el.querySelector('[data-i="-1"]')?.addEventListener('click', () => { pick = -2; keep(m?.[2]); }, { once: true });
  await until(() => pick != null || !el.isConnected, 24).catch(e => { el.remove(); throw e; });
  return pick ?? -1;
}
function dest(x, z, label) { const m = G().map; if (!m) return; if (S.dest === undefined) S.dest = m.dest || null; m.dest = S.mark = { x, z, label: L(label) }; }
function undest() { const m = G()?.map; if (m && S?.mark && m.dest === S.mark) { if (S.dest) m.dest = S.dest; else m.clearDest(); } if (S) S.mark = null; }
/** 끝: 보상과 알림. n이 있으면 그 시민과의 인연도 쌓인다 */
function done(text, xp, w = 0, n = null) {
  undest(); G().ensureQuests?.().then(q => q.addXp?.(xp, w), () => {}); cue('reward');
  say(`${text} ${fill(w ? T.payW : T.pay, { x: xp, w: won(w) })}`);
  const s = god().s; if (n) {
    const day = kday(), b = (s.b ||= {})[n.uuid]; if (b?.[1] !== day) s.b[n.uuid] = [(b?.[0] || 0) + 1, day];
    R.remember(en(), n.uuid, S.k, current(), Date.now());
    dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'jeong', u: n.uuid, n: n.displayName } }));
  }
  if (!S.own) V.countHelp(G()); god().sv();
}
const name = n => L(n.displayName);
/** 일이 끝난 사람은 제 갈 길을 간다 */
function leave(A) { A.gone = 1; A.face = 0; if (!A.bag) keepDoing(A, null); const p = spot(35, 60, 0, A) || spot(12, 30, 0, A); if (p) go(A, p.x, p.z); }

// ---- 여덟 가지 일 ----
const SCENES = {
  async wallet() {
    const p = spot(7, 14, 1); if (!p) return false; const n = someone(); if (!n) return false;
    const item = { ...p, height: .1 }, m = box(p, .11, .022, .09, '#5a3a24'); S.items.push(item); started();
    speak(item, '👛', 90); if (!await press(item, '👛', T.wGet, 90, 2)) return true;
    drop(m); S.things = []; S.items = []; item.el?.remove(); S.hold = 1; cue('note', .3);
    const cash = R.cashOf(random()), i = await ask(L(T.wK), fill(T.wT, { n: n.displayName, w: won(cash) }), [T.w1, T.w3], T.w2, ['wallet', [0, 1], 2]);
    if (i === 1) return keepCash(n, cash);
    if (i !== 0) { done(L(T.wPol), 25); return true; }
    const q = spot(55, 95) || spot(30, 60); if (!q) { done(L(T.wPol), 25); return true; }
    const A = await person(q, n), far = spot(4, 12, 0, A) || q; say(L(T.wGo)); dest(far.x, far.z, T.wDest);
    S.each = () => { if (!A.path && !A.met && (A.roam = (A.roam || 0) + 1) % 200 === 0) { const s = spot(3, 9, 0, A); if (s) go(A, s.x, s.z, .8); act(A, 'look'); } if (!A.met && away(A) < 16 && !(A.sayT > 0)) speak(A, L(T.wLook), 6); };
    if (!await press(A, '👛', T.wGive, 240)) { done(L(T.wLate), 25); leave(A); return true; }
    A.met = 1; S.each = null; stop(A); A.face = 1; keepDoing(A, null); act(A, 'take'); await pause(1.2); act(A, 'bow'); speak(A, L(T.wThx));
    await pause(1.8); const f = R.finder(cash), r = await ask(name(n), fill(T.wOff, { w: won(f) }), [T.wOk], T.wNoT, ['reward', [0], 1]);
    if (r !== -2) done(fill(T.wR, { n: n.displayName, w: won(f) }), 70, f, n); else { act(A, 'bow'); done(fill(T.wR0, { n: n.displayName }), 90, 0, n); } await pause(3); leave(A); return true;
  },
  async way() {
    const g = G(), near = g.subway?.getNearestStation?.(P().x, P().z, 450), st = near?.station; if (!st || near.dist < 90) return false;
    const p = spot(14, 26, -1); if (!p) return false;
    const s = fill('{n}역', { n: st.labelName ?? st.name }), tx = st.exitX || st.x, tz = st.exitZ || st.z;
    const n = { uuid: 'visitor-' + (random() * 1e6 | 0), age: 22 + (random() * 40 | 0), sex: random() < .5 ? 'f' : 'm' };
    const A = await person(p, n, { arch: n.age < 34 ? 'kr-youth-' + n.sex : 'kr-office-' + n.sex }); started();
    if (!await until(() => follow(A, 2.4, 1.7), 30)) { leave(A); return true; }
    speak(A, L(T.yHey), 8); act(A, 'wave_small');
    if (!await press(A, '🧭', T.yTalk, 20, 4)) { leave(A); return true; }
    S.hold = 1;
    for (let k = 0; k < 2; k++) {
      const i = await ask(L(T.yK), fill(T.yT, { s }), [T.y1, T.y2], T.later, ['way', [0, 1], 2]);
      if (i < 0) break;
      if (i === 1) {
        speak(A, L(T.yFol)); dest(tx, tz, s); let q = 0, t = performance.now() + 15e3; S.reach = 500;
        const eat = async () => { const i = await ask(L(T.yK), `"${L(T.yQ[1])}"`, [T.yE1, T.yE2], T.yE0, ['food', [0, 1]]); if (i >= 0) { act(A, 'nod'); speak(A, L(i ? T.yEr2 : T.yEr1), 5); } };
        S.each = () => { follow(A, 2.2, 1.4); const now = performance.now(); if (away(A) > 14 && !(A.sayT > 0)) speak(A, L(T.yWait), 3); else if (now > t && q < T.yQ.length && away(A) < 5) { speak(A, L(T.yQ[q]), 6); if (q++ === 1) eat().catch(() => {}); t = now + 25e3; } };
        const ok = await until(() => hypot(P().x - tx, P().z - tz) < 28, 600); S.each = null; stop(A);
        if (ok) { speak(A, L(T.yHere)); act(A, 'bow'); done(fill(T.yHereR, { s }), 90); }
        break;
      }
      act(A, 'nod');
      if (R.points(g.st.camYaw, tx - P().x, tz - P().z)) { act(A, 'bow'); speak(A, L(T.yOk)); done(L(T.yOkR), 40); await pause(2); A.face = 0; await go(A, tx, tz); return true; }
      act(A, 'text'); speak(A, L(T.yBad)); if (!k) { say(L(T.yBadR)); if (!await press(A, '🧭', T.yTalk, 40, 5)) break; }
    }
    await pause(2); leave(A); return true;
  },
  async fruit() {
    const p = spot(20, 34, 1); if (!p) return false; const n = someone(n => +n.age >= 65) || someone(n => +n.age >= 55); if (!n) return false;
    const A = await person(p, n); started(); go(A, P().x, P().z, .85); S.each = () => { if (!A.path) go(A, P().x, P().z, .85); };
    if (!await until(() => away(A) < 7 && road(A) !== 1, 90)) { leave(A); return true; }
    S.each = null; stop(A); A.face = 1; S.hold = 1; act(A, 'surprise'); speak(A, L(T.fOh)); say(L(T.fHint));
    const { InstancedMesh, SphereGeometry, MeshStandardMaterial, Object3D } = G().THREE, N = 6, m = new InstancedMesh(new SphereGeometry(.037, 10, 7), new MeshStandardMaterial({ color: '#f08a1c', roughness: .55 }), N), O = new Object3D();
    m.frustumCulled = false; m.name = 'street-encounter-item'; const a0 = atan2(P().x - A.x, P().z - A.z), F = Array.from({ length: N }, (_, i) => { const a = a0 + (i - 2.5) * .85, v = 1 + random() * 1.4; return { x: A.x + sin(a) * .5, z: A.z + cos(a) * .5, y: A.y, vx: sin(a) * v, vz: cos(a) * v, h: .7, s: 1, height: .07, dot: 1 }; });
    let got = 0; const put = (f, i) => { O.position.set(f.x, f.y + .037 + f.h, f.z); O.rotation.set(f.z * 27, 0, -f.x * 27); O.scale.setScalar(f.s); O.updateMatrix(); m.setMatrixAt(i, O.matrix); };
    F.forEach(put); for (const f of F) speak(f, '🍊', 60); S.items = F; G().scene.add(m); S.things.push(m); keepDoing(A, 'lean_knees');
    S.each = dt => { let ch = 0; F.forEach((f, i) => {
      if (!f.s) return; const e = .4, y = ground(f.x, f.z, f.y);
      if (f.h > 0) f.h = max(0, f.h - 2.6 * dt);
      const x = f.x, z = f.z; if (R.roll(f, dt, [(ground(x - e, z, y) - ground(x + e, z, y)) / (2 * e), (ground(x, z - e, y) - ground(x, z + e, y)) / (2 * e)])) { if (road(f) === 1 || !clear(f.x, f.z, .06)) { f.x = x; f.z = z; f.vx *= -.3; f.vz *= -.3; } ch = 1; }
      f.y = ground(f.x, f.z, f.y);
      if (f.h < .2 && hypot(f.x - P().x, f.z - P().z) < .95) { f.s = 0; f.sayT = 0; got++; ch = 1; cue('note', .25); }
      put(f, i);
    }); if (ch) m.instanceMatrix.needsUpdate = true; };
    await until(() => got >= N, 45); for (const f of F) f.sayT = 0; keepDoing(A, null);
    if (!got) { S.each = null; leave(A); return true; }
    if (await press(A, '🍊', fill(T.fGive, { 0: got }), 60, 2.8)) { S.each = null; act(A, 'take'); await pause(1); act(A, got === N ? 'laugh' : 'nod'); speak(A, L(got === N ? T.fAll : T.fSome)); done(fill(T.fR, { 0: got }), got === N ? 60 : 8 * got, 0, n); if (got === N) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'boost' } })); await pause(3); }
    S.each = null; leave(A); return true;
  },
  async photo() {
    const p = spot(12, 24, 1); if (!p) return false; const n = someone(n => +n.age < 45), n2 = n && someone(k => k !== n && Math.abs(k.age - n.age) < 9); if (!n2) return false;
    const a = atan2(P().x - p.x, P().z - p.z), A = await person(p, n), B = await person({ x: p.x + cos(a) * .6, z: p.z - sin(a) * .6, y: p.y }, n2); started(); A.face = B.face = 1;
    S.each = () => { if (away(A) < 14 && !A.hi) { A.hi = 1; speak(A, L(T.pHey), 9); act(A, 'wave'); } };
    for (let k = 0; k < 3; k++) {
      if (!await press(A, '📷', T.pTake, k ? 40 : 75, 8, () => away(A) > 1.6)) { if (k) speak(A, L(T.pBye)); break; }
      if (!S.hold) { // 눈높이로 화면을 바꾸고 사진 틀을 띄운다
        S.hold = 1; say(L(T.pHint)); let t = 0; S.each = dt => { if ((t -= dt) < 0) { t = 2.5; act(A, 'v_sign'); act(B, 'v_sign'); } };
        const cj = G().cj; if (cj?.setFp && !cj.fp) { cj.setFp(true, true); S.off1 = () => cj.fp && cj.setFp(false, true); }
        G().st.camYaw = atan2(P().x - (A.x + B.x) / 2, P().z - (A.z + B.z) / 2); G().st.camPitch = .05;
        const f = S.frame = D.createElement('div'); f.className = 'sx-vf'; D.body.append(f);
        if (!await press(A, '📷', T.pTake, 60, 9, () => away(A) > 1.6)) break;
      }
      cue('shutter', .6); const f = D.createElement('div'); f.className = 'sx-fl'; D.body.append(f); setTimeout(() => f.remove(), 300);
      const cam = G().camera, ndc = (Q, h) => (vec ||= new (cam.position.constructor)()).set(Q.x, Q.y + h, Q.z).project(cam).clone(), g = R.framing([A, B].map(Q => { const t = ndc(Q, Q.height || 1.7), b = ndc(Q, 0); return { x: t.x / FW(), top: t.y / FH, foot: b.y / FH, z: t.z }; }));
      if (g) { await print(); if (!S) throw END; }
      speak(A, L(T['p' + g])); if (g || k === 2) { S.each = null; S.frame?.remove(); S.off1?.(); }
      if (g || k === 2) { act(A, g > 1 ? 'cheer' : 'bow'); act(B, g > 1 ? 'laugh' : 'nod'); if (g > 1) await together(A, B); if (g) { done(L(g > 1 ? T.pR2 : T.pR1), g > 1 ? 50 : 25, 0, n); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'flash' } })); } await pause(3); break; }
    }
    S.each = null; leave(A); leave(B); return true;
  },
  async child() {
    const p = spot(12, 24, 1), n = someone(n => +n.age >= 32 && +n.age <= 46 && /^(f|여)/.test(String(n.sex || ''))); if (!p || !n) return false;
    const i = random() * 4 | 0, girl = i % 2, c = L(T.cNames[i]), k = { uuid: 'child-' + n.uuid, age: 6 + (random() * 3 | 0), sex: girl ? 'f' : 'm' };
    const C = await person(p, k, { arch: girl ? 'kr-child-girl' : 'kr-child-boy', extra: { heightM: 1.12 + (k.age - 6) * .06 } }); started(); C.face = 1;
    S.each = () => { if (away(C) < 18 && !(C.sayT > 0)) speak(C, L(T.cCry), 5); };
    if (!await press(C, '🧒', T.cTalk, 100, 3)) { leave(C); return true; }
    S.hold = 1; S.each = null; const ch = await ask(L(T.cK), fill(T.cT, { a: k.age }), [T.c1, T.c2], T.leave, ['child', [0, 1], 2]); if (ch < 0) { leave(C); return true; }
    const q = spot(60, 110) || spot(35, 60); if (!q) return true; const M = await person(q, n), call = () => { if (!(M.sayT > 0) && away(M) < 45) speak(M, fill(T.cCall, { c }), 4); };
    if (!ch) {
      speak(C, L(T.cGo)); const h = spot(5, 16, 0, M) || q; dest(h.x, h.z, T.cDest); S.reach = 260;
      S.each = () => { follow(C, 1.3, 1.5); call(); };
      if (!await until(() => hypot(C.x - M.x, C.z - M.z) < 13, 300)) return true;
    } else {
      say(L(T.cStay)); await pause(6); go(M, C.x, C.z, 3); S.each = () => { call(); C.face = away(M, C) < 25 ? M : 1; if (!M.path) go(M, C.x, C.z, 3); };
      if (!await until(() => away(C) < 14 ? hypot(C.x - M.x, C.z - M.z) < 9 : false, 120)) return true;
    }
    S.each = null; stop(M); speak(C, L(T.cMom)); M.face = C; go(C, M.x, M.z, 3.2); await until(() => hypot(C.x - M.x, C.z - M.z) < .9, 12);
    stop(C); C.face = M; keepDoing(M, 'lean_knees'); await pause(2); keepDoing(M, null); M.face = C.face = 1; speak(M, L(T.cThx)); act(M, 'bow_deep'); act(C, 'wave_small');
    done(L(ch ? T.cR2 : T.cR), ch ? 60 : 100, 0, n); await pause(4); leave(M); if (M.want) go(C, M.want[0], M.want[1], 1.45); return true;
  },
  async thief() {
    const p = spot(14, 24, 1), n = someone(); if (!p || !n) return false;
    const k = { uuid: 'thief-' + (random() * 1e6 | 0), age: 24 + (random() * 14 | 0), sex: 'm' }, A = await person(p, n), H = await person({ x: p.x + .7, y: p.y, z: p.z + .4 }, k, { arch: 'kr-youth-m' }); started(); en().th = 1;
    const flee = () => { const a = atan2(H.x - P().x, H.z - P().z); let b = null; for (let i = 0; i < 5 && !b; i++) { const c = spot(50, 120, 0, H); if (c && cos(atan2(c.x - H.x, c.z - H.z) - a) > .2) b = c; } b ||= spot(40, 110, 0, H); if (b) return go(H, b.x, b.z, H.run || 4.9); };
    if (!await until(() => away(A) < 15, 60)) { leave(A); leave(H); return true; }
    const bag = box(H, .3, .24, .13, '#7a2f35'); bag.rotation.y = 0; keepDoing(H, 'carry_bag', { side: 'L' }); S.hold = 1; S.reach = 400; await flee(); speak(A, L(T.tHelp), 6); act(A, 'surprise'); say(L(T.tHint)); H.dot = 1; speak(H, '👜', 80); cue('hit_person_1', .3, A.x, A.z);
    let t = 0, asked = 0; const carry = Q => { bag.position.set(Q.x + sin(Q.yaw + 1.3) * .3, Q.y + .95, Q.z + cos(Q.yaw + 1.3) * .3); bag.rotation.y = Q.yaw; };
    S.each = dt => { t += dt; H.run = R.thiefSpeed(t); carry(H); if ((!H.path || H.path.length - H.i < 3) && t > asked) { asked = t + 1.5; flee(); } if (!A.path && t > 2) go(A, P().x, P().z, 2.6); };
    let caught = false; await until(() => (caught = away(H) < 1.4 && Math.abs(H.y - P().y) < 1.6) || away(H) > 85, 75);
    if (!caught) { say(L(T.tLost)); H.sayT = 0; S.each = null; drop(bag); S.things = []; leave(H); H.run = 4; stop(A); leave(A); return true; }
    H.el?.remove(); H.el = null; H.dot = 0; speak(H, L(T.tGot), 3); cue('hit_person_2', .3, H.x, H.z); keepDoing(H, null); S.each = null; if (arms()) void arms().lift(bag, BAG, true); else S.each = () => bag.position.set(P().x + .35, P().y + .75, P().z); await flee(); H.run = 4.4; say(L(T.tGotR)); dest(A.x, A.z, T.tDest);
    S.each = () => { if (!arms()) bag.position.set(P().x + cos(G().st.yaw) * .35, P().y + .75, P().z - sin(G().st.yaw) * .35); if (S.mark) { S.mark.x = A.x; S.mark.z = A.z; } if (!A.met) { follow(A, 2.2, 2.4); if (away(A) < 30 && !(A.sayT > 0)) speak(A, L(T.tCome), 4); } };
    if (!await press(A, '👜', T.tGive, 180, 3)) return true;
    A.met = 1; S.each = null; stop(A); A.face = 1; arms()?.letGo(); drop(bag); S.things = []; act(A, 'take'); await pause(1.2); act(A, 'bow_deep'); speak(A, L(T.tThx)); done(L(T.tR), 150, 0, n); await pause(3.5);
    speak(A, L(T.tOk), 8); const r = await ask(name(n), L(T.tOk), [T.tN1, T.tN0], T.tBye, ['shaken', [0, 1]]); if (r >= 0) { act(A, r ? 'cheer' : 'nod'); speak(A, L(r ? T.tNr0 : T.tNr1)); } await pause(3); leave(A); return true;
  },
  sorry: confront,
  async again() {
    const c = R.thankful(en(), current(), Date.now())[0], n = c && G().npc?.who?.(c.u), p = n && spot(14, 26, -1); if (!p || (G().npc.active || []).some(a => a.npc === n)) return false;
    const A = await person(p, n); started(); en().p[c.u][3] = 1;
    if (!await until(() => follow(A, 2.2, 1.7), 30)) { leave(A); return true; }
    speak(A, L(T.aHey[c.k] || T.aHey.fruit), 12); act(A, 'wave');
    if (await press(A, '☕', T.aTalk, 25, 4)) { S.hold = S.own = 1; act(A, 'give'); speak(A, L(T.aGive)); done(fill(T.aR, { n: n.displayName }), 30); dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'boost' } })); await pause(4); }
    leave(A); return true;
  },
  // 이어지는 이야기(god/story.js)의 그 사람이 그 자리에 정말 와 있다. 하루 횟수에는 넣지 않는다
  async tale(e) {
    const g = G(), n = e.n; if ((g.npc.active || []).some(a => a.npc === n)) return false;
    const q = e.q && { ...e.q, y: g.heightAt(e.q.x, e.q.z) }, p = q && away(q) > 14 && spot(1, 14, 0, q) || spot(12, 24, e.end ? -1 : 0); if (!p) return false;
    S.tale = e.u; const A = await person(p, n), me = { n: n.displayName }; S.on = S.hold = S.own = 1; S.reach = 110; let hey = 0; if (!e.end) { say(fill(T.sHere, me)); dest(A.x, A.z, n.displayName); }
    const box1 = () => { const m = box(spot(1, 2.5, 0, A) || A, .5, .36, .38, '#b08a5a'); arms()?.solid?.(m, BOX); return m; }, pile = e.w === 'carry' ? [box1(), box1()] : e.w === 'bring' ? [box1()] : [], me0 = S;
    S.each = () => { if (away(A) < 16 && !hey) { hey = 1; act(A, 'wave'); } if (e.end) follow(A, 2.2, 1.6); else A.face = away(A) < 16 ? 1 : 0; };
    if (!await press(A, e.end ? '👋' : '💬', fill(T.sTalk, me), 150, 3)) { leave(A); return true; }
    S.each = null; undest(); stop(A); A.face = 1; act(A, 'nod'); speak(A, e.s1, 7);
    if (e.end) { e.did(); if (e.end > 1) act(A, 'bow'); done(fill(T.sEnd, me), 30); await pause(6); leave(A); return true; }
    await pause(e.w === 'talk' ? 4 : 2);
    if (e.w === 'stay') { say(fill(T.sStay, { s: e.s })); let t = 0; S.each = dt => { if (away(A) < 5) t += dt; }; if (!await until(() => t >= e.s, 240)) return true; }
    if (e.w === 'walk' || e.w === 'friend') {
      const h = spot(35, 60) || spot(18, 35), f = e.w === 'friend' && g.npc.who?.((n.rel || []).find(r => r[1] === 'f')?.[0]); let B = null, w = 0, o = { ...P() };
      if (h) { if (f && !(g.npc.active || []).some(a => a.npc === f)) B = await person(h, f); dest(h.x, h.z, B ? T.sMeetD : T.sWalkD); }
      say(fill(T.sWalk, me)); S.each = () => { follow(A, 1.5, 1.4); const d = away(o); if (d > 1) { if (d < 8 && away(A) < 9) w += d; o = { ...P() }; } if (B) B.face = A; };
      if (!await until(() => B ? away(B) < 3.5 && away(A) < 6 : h ? away(h) < 6 : w > 40, 400)) return true;
      if (B) { S.each = null; stop(A); go(A, B.x, B.z, 1.3); await until(() => hypot(A.x - B.x, A.z - B.z) < 1.2, 8); stop(A); A.face = B; act(B, 'wave_small'); }
    }
    if (e.w === 'run') { // 쉬지 않고 함께 뛴다. 멈추면 응원하고, 끝까지 오면 된다
      const h = spot(75, 115) || spot(40, 75) || spot(18, 40); if (h) dest(h.x, h.z, T.sRunD); say(fill(T.sRun, me)); let o = { ...P() }, still = 0;
      S.each = dt => { follow(A, 1.8, 3.4); still = away(o) > .02 ? 0 : still + dt; o = { ...P() }; if (still > 3 && !(A.sayT > 0)) speak(A, L(T.sGo), 3); };
      if (!await until(() => !h || away(h) < 6 && away(A) < 14, 300)) return true;
    }
    if (e.w === 'find') { // 날아간 편지: 가까워지는지 멀어지는지 말해 준다
      const p = spot(14, 32, 0, A) || spot(6, 16, 0, A) || A, it = { x: p.x, y: p.y, z: p.z, height: .1 }, m = box(it, .21, .006, .15, '#efe6d2'); S.items.push(it); say(L(T.sFind));
      let d0 = away(it), t = 0; S.each = dt => {
        follow(A, 4.5, 1.4); const d = away(it); if (d < 7 && !it.el) speak(it, '✉️', 200); else if (d > 9 && it.el) { it.el.remove(); it.el = null; }
        if ((t += dt) > 4) { if (Math.abs(d - d0) > 2.5) speak(A, L(d < d0 ? T.sWarm : T.sCold), 3); d0 = d; t = 0; }
      };
      if (!await press(it, '✉️', T.sPick, 240, 2)) return true;
      it.el?.remove(); it.el = null; S.items = []; drop(m); S.things = []; cue('note', .3); S.each = () => follow(A, 1.8, 2.2); await until(() => away(A) < 2.6, 12);
    }
    const deed = DEEDS.includes(e.w) ? (await import('./deeds.js')).default[e.w] : TOWN.includes(e.w) && (await import('./deeds-town.js')).default[e.w]; if (S !== me0) throw END;
    const did = !deed || await deed(e, A, KIT, me); if (S !== me0) throw END; if (!did) return true;
    if (e.w === 'bring') { // 이웃에게 나눠 주기: 상자를 들고 가면 이웃이 받는다
      const h = spot(30, 55, 0, A) || spot(16, 30, 0, A), k = h && someone(k => k !== n), B = k && await person(h, k); if (B) { S.door = spot(.9, 1.6, 0, B) || B; S.who = B; }
    }
    for (const [i, m] of pile.entries()) {
      const C = { get x() { return m.position.x; }, get y() { return m.position.y - .18; }, get z() { return m.position.z; }, height: .4 }; if (!i) { S.door ||= spot(9, 18, 0, A) || spot(5, 12, 0, A) || A; say(S.who ? L(T.sBringH) : fill(T.sBoxH, { m: pile.length })); }
      if (!await press(C, '📦', T.sBox, 200, 2.2)) return true; cue('note', .2); dest(S.door.x, S.door.z, S.who ? T.sBringD : T.sDoor); const lifts = arms(); S.each = () => follow(A, 2.4, 1.4); await lifts?.lift(m, BOX); if (S !== me0) throw END;
      if (!lifts) S.each = () => { const y = g.st.yaw; m.position.set(P().x + sin(y) * .46, P().y + 1, P().z + cos(y) * .46); m.rotation.y = y; follow(A, 2.4, 1.4); };
      if (!await press(S.door, '📦', T.sPut, 200, 2.2)) return true;
      S.each = null; stop(A); A.face = 1; undest(); await lifts?.put({ x: S.door.x + i * .56, y: S.door.y, z: S.door.z }, .1 * i); if (S !== me0) throw END; m.position.set(S.door.x + i * .56, S.door.y + .19, S.door.z); m.rotation.y = .1 * i; cue('hit_person_2', .12, S.door.x, S.door.z);
    }
    if (S.who) { S.who.face = 1; act(S.who, 'bow'); speak(S.who, L(T.sBringR), 5); await pause(1.5); }
    if (e.pick?.o) { // 결말에 남는 선택: 헤어지기 전에 하나 묻는다
      S.each = () => { follow(A, 2.4, 1.4); }; undest(); act(A, 'think'); const t = fill(e.pick.q, e.p); speak(A, t, 20);
      const i = await ask(name(n), `"${t}"`, e.pick.o, T.sFree); if (i >= 0) { S.pick = i; act(A, 'nod'); speak(A, fill(e.pick.b[i], e.p), 6); say(L(T.sKeep)); await pause(3.4); }
    } else if (e.pick && !e.pick.low && S.pick != null) say(L(T.sKeep));
    S.each = null; undest(); stop(A); if (!S.people[1]) A.face = 1; act(A, e.w === 'talk' ? 'give' : 'bow'); speak(A, e.pick?.low && S.pick === 0 ? L(T.sHmm) : e.s2, 6); cue('reward'); e.did(S.pick ?? null); await pause(6); for (const x of S.people) leave(x); return true;
  },
};
// 직접 하는 일 (deeds.js, 그 일이 있을 때만 받는다)
const DEEDS = ['feed', 'pet', 'snap', 'ball', 'tidy', 'ride'], TOWN = ['photo', 'fetch', 'quiz', 'beat', 'greet', 'dress', 'chase', 'escort', 'race'];
const KIT = { G, P, S: () => S, T, L, fill, say, speak, act, cue, until, pause, press, away, spot, road, clear, ground, go, stop, follow, dest, undest, box, drop, FW, FH, print: () => print(), person, someone, ask, leave, wear, name: s => L(s), keep: keepDoing };
/** 다른 겉옷으로 갈아입는다: 같은 얼굴에 색과 종류만 바꾼 몸을 새로 받아 바꿔 끼운다 */
async function wear(A, top, outer) {
  const me = S, N = { o: new (G().THREE.Group)(), own: true };
  await loadPerson(N, look => { const arch = pickCitizenArchetype(A.npc), p = look.archAvatar(A.npc, arch, { outer }); delete p.trim; p.colors.top = top; return { profile: p, opts: { id: A.npc.uuid, age: +A.npc.age, job: arch.split('-')[1] } }; }, G());
  if (S !== me || A.closed) { releaseCitizen(N); throw END; } if (!N.d) return false;
  keepDoing(A, null); A.d.dispose(); A.d = N.d; A.foot = N.foot; A.height = N.height; A.head = N.head; A.o.add(N.d.obj); return true;
}
/** 잘 나온 사진 뒤: 같이 한 장 찍자고 한다 */
async function together(A, B) {
  await pause(1.6); speak(A, L(T.pUs), 8); const i = await ask(L(T.pUsK), `"${L(T.pUs)}"`, [T.pUs1], T.pUs0, ['photo', [0], 1]); if (i !== 0) return;
  const y = G().st.yaw, s = { x: cos(y), z: -sin(y) }; go(A, P().x + s.x * .75, P().z + s.z * .75, 1.3); go(B, P().x - s.x * .75, P().z - s.z * .75, 1.3);
  await until(() => !A.path && !B.path, 6); for (const Q of [A, B]) { Q.face = { x: P().x + sin(y) * 40, z: P().z + cos(y) * 40 }; act(Q, 'v_sign'); }
  await pause(1.4); cue('shutter', .6); const f = D.createElement('div'); f.className = 'sx-fl'; D.body.append(f); setTimeout(() => f.remove(), 300); speak(A, L(T.pUsR)); await pause(1.2);
}
/** 내가 차를 빼앗거나 차로 친 사람이 알아보고 따진다. 사과하고 물어 주거나, 잡아떼거나. 그냥 가 버리면 답으로 세지 않는다 */
async function confront() {
  const w = R.wronged(en(), current(), Date.now())[0], car = w?.k === 'car', n = w && (car ? { uuid: w.u, age: 40, displayName: '' } : G().npc?.who?.(w.u)), p = n && spot(14, 26, -1);
  if (w && !n) w.d = 1; // 다른 도시로 옮겨 그 사람이 없다
  if (!p || (G().npc.active || []).some(a => a.npc === n)) return false;
  const A = await person(p, n, car ? { driver: 1 } : {}); started(); w.d = 1; god().sv(); // 한 사람은 한 번만 찾아온다
  if (!await until(() => follow(A, 2.4, 2), 35)) { leave(A); return true; }
  S.hold = 1; const t = L(car ? T.oCar : T.oHit); speak(A, t, 9); act(A, 'surprise'); await pause(1.2);
  const cost = R.PAY[w.k], q = await G().ensureQuests?.().catch(() => null), has = q?.stats?.().won ?? 0, pay = min(cost, has);
  const i = await ask(L(car ? T.oCarK : T.oHitK), `"${t}"`, [fill(T.o1, { w: won(pay) }), L(T.o2), L(T.o3)], T.o0, ['sorry', [0, 1, 2]]);
  if (i === 0) { if (pay) q?.addWon?.(-pay); S.own = 1; act(A, 'nod'); speak(A, L(T.oR1)); done(L(T.oD1), 30); }
  else if (i === 1) { act(A, 'look'); speak(A, L(T.oR2)); say(L(T.oD2)); }
  else if (i === 2) { act(A, 'text'); speak(A, L(T.oR3)); await pause(2.5); G().traffic?.wanted?.add?.(1, L(T.oRep)); }
  else speak(A, L(T.oR0));
  await pause(3.5); leave(A); return true;
}
/** 현금을 가졌다: 주인이 찾아와 묻는다. 끝까지 숨기면 나중에 들킬 수 있다 */
async function keepCash(n, cash) {
  const pay = w => G().ensureQuests?.().then(q => q.addWon?.(w), () => {}); pay(cash); say(`+${fill('{0}원', { 0: won(cash) })}`);
  await pause(18); const p = spot(16, 28, -1); if (!p) return true;
  const A = await person(p, n); if (!await until(() => follow(A, 2.4, 1.8), 40)) { leave(A); return true; }
  speak(A, L(T.wAsk), 8); act(A, 'look'); const i = await ask(name(n), L(T.wAsk), [T.wA1], T.wA2, ['hide', [0], 1]);
  if (i === 0) { S.own = 1; pay(-cash); act(A, 'bow'); speak(A, L(T.wBack)); done(L(T.wBackR), 30, 0, n); }
  else { act(A, 'nod'); speak(A, L(T.wNo)); if (random() < .6) { (en().owe ||= []).push([Date.now() + 8 * 60e3, cash + R.FINE, current()]); god().sv(); } }
  await pause(3); leave(A); return true;
}
function settle(now) {
  const o = en().owe, i = o?.findIndex(x => now >= x[0] && x[2] === current()) ?? -1; if (i < 0) return;
  const [, w] = o.splice(i, 1)[0]; god().sv();
  G().ensureQuests?.().then(q => { const v = min(w, q.stats?.().won ?? w); if (q.addWon?.(-v)) say('🚓 ' + fill(T.wCctv, { w: won(v) })); }, () => {});
}

// ---- 시작과 끝 ----
function started() { const e = en(); S.on = 1; e.n = (e.n || 0) + 1; e.l = S.k; god().sv(); }
async function begin(k, arg) {
  S = { k, people: [], things: [], items: [], wait: [], at: { ...P() }, body: current(), prompt: null, hold: 0, reach: 0 }; tf = performance.now(); raf ||= requestAnimationFrame(frame);
  const me = S; let ok = false; try { V ||= await import(U('god/visit.js')); ok = await SCENES[k](arg); } catch (e) { if (e !== END && S === me) console.warn('[street]', e); ok = me.on; }
  if (S === me) finish(); if (!ok && k === 'tale') noTale = performance.now() + 60e3; if (!ok) retry = performance.now() + 25e3; else { sec = walked = 0; gap = R.gapOf(random()); }
}
function finish() {
  if (!S) return; undest(); arms()?.letGo(); S.frame?.remove(); S.off1?.(); for (const m of S.things) if (m.parent) drop(m);
  for (const A of S.people) { A.t = 0; going.add(A); } for (const q of S.items) q.el?.remove();
  const w = S.wait; S = null; for (const x of w) x.no(END);
}
function frame(now) {
  raf = 0; const dt = min(.1, (now - tf) / 1e3); tf = now; tick(dt);
  if (S || going.size) raf = requestAnimationFrame(frame);
}
function tick(dt) {
  if (S && !D.hidden) {
    // 차를 타거나, 순간이동하거나, 몸을 바꾸거나, 모른 척 지나가면 끝
    const inShop = S.shop && !!G().interact?.inside; if (S.ride && G().st.mode === 'drive' || inShop || S.inShop) last = { ...P() }; S.inShop = inShop; // 태워 주는 중에는 멀리 가도 된다
    const far = S.people[0] || S.items[0], jump = last && away(last) > 60, off = S.body !== current() || jump || (S.off = onFoot() || inShop || S.ride && G().st.mode === 'drive' ? 0 : (S.off || 0) + dt) > 4;
    if (off || far && (S.hold ? S.reach && !S.people.some(A => away(A) < S.reach) : S.on && away(far) > 60)) { if (S.card) S.card.remove(); if (S.hold && S.body === current()) say(L(T.off)); finish(); }
    else {
      if (S.each) S.each(dt);
      for (const w of [...S.wait]) { const ok = w.ok(); if (ok || (w.t -= dt) <= 0) { S.wait.splice(S.wait.indexOf(w), 1); w.yes(!!ok); } }
      if (S) { for (const A of S.people) if (A.d) { stepPerson(A, dt); bubble(A, dt); } for (const q of S.items) bubble(q, dt); }
    }
  }
  for (const A of going) {
    if (!A.path && !A.gone) leave(A); stepPerson(A, dt); bubble(A, dt);
    if (A.ca && away(A) < 200) continue;
    A.t += dt; if (A.taken || away(A) > 45 || A.t > 25 && hidden(A) || A.t > 60) { A.el?.remove(); if (A.ca) CA.drop(A.ca.key); releaseCitizen(A); going.delete(A); }
  }
}
const hidden = A => { const y = G().st.camYaw; return -(sin(y) * (A.x - P().x) + cos(y) * (A.z - P().z)) < -2; };
function near(x, z, out) {
  const now = performance.now(), dt = min(1, (now - t0) / 1e3); t0 = now;
  if (S?.prompt) { const p = S.prompt, d = away(p.A); if (d < p.r && (!p.ok || p.ok())) out.push({ kind: 'meet', low: -1, s: p, x: p.A.x, z: p.A.z, d: d * .3, r: p.r, icon: p.icon, label: L(p.label), run: p.run }); }
  const s = last ? hypot(x - last.x, z - last.z) : 0; if (s < 8) walked += s; last = { x, z };
  if (S || going.size || D.hidden) return; sec += dt;
  if (now < retry) return; if (en().owe?.length) settle(Date.now());
  const h = G().clockH?.() ?? 12, e = now > noTale && window.__koopDay?.here?.(x, z), tale = e && (!e.end || walked > 40 && sec > 60 && R.inHours('again', h)) ? e : null; // 이야기의 그 사람이 먼저
  if (!tale && !R.due(R.today(en(), kday()), walked, sec, gap)) return; retry = now + 3000;
  if (!onFoot() || road(P()) === 1 || G().traffic?.wanted?.level || G().zeroHitch?.busy || !G().npc?.citizens?.length || D.querySelector(QUIET)) return;
  // 곁에 다른 시민이 없으면 그리기가 6번쯤 는다: 그리기 예산에 자리가 있을 때만 시작한다
  if (!R.room(G().renderer?.info?.render?.calls, D.body.classList.contains('mb-touch'), tale && R.MORE[tale.w])) return;
  if (tale) return void begin('tale', tale);
  const can = Object.keys(R.WEIGHT).filter(k => R.inHours(k, h) && (k !== 'again' || R.thankful(en(), current(), Date.now()).length) && (k !== 'sorry' || R.wronged(en(), current(), Date.now()).length)), k = R.choose(en(), can, random());
  if (k) begin(k);
}
export function start() {
  const g = G(), it = g?.interact; if (!it?.register) return false;
  addEventListener('koop:body', () => { if (S) finish(); });
  // 빼앗긴 차의 운전자(carjack.js)와 차에 치인 시민(npc.js)을 기억한다
  addEventListener('koop:log', e => { const { k, u } = e.detail || {}; if (u && (k === 'jack' || k === 'hit')) { R.wrong(en(), u, k === 'jack' ? 'car' : 'hit', current(), Date.now()); god().sv(); } }); it.register({ near });
  g.street = { begin: (k, arg) => { if (!S) begin(k, arg); }, get now() { return S; }, get going() { return going; }, tick }; return true; // 시험용
}
