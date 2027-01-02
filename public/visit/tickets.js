// Visiting a palace properly. A ticket is bought with the hand at a window of the booths that palaces/frontages.js draws (Jongmyo gets a
// small booth here), and shown to the attendant at the gate. Nobody is locked out: without a ticket the attendant calls after the
// player and walks a few steps along. A stamp desk stands at each palace, at Jongmyo and at nine other sights: ink, press, and the
// page of the booklet unfolds for a few seconds in a free part of the screen. Hours, prices and pages: tickets-core.js.
// Estimates: which window sells what, where the desks stand, the desk itself, the drawings on the stamps (made here), the Jongmyo booth.
// Cost: one mesh for the nearest desk (508 triangles), one for its stamp within 14 m (284), the Jongmyo booth (1,106), one attendant within 32 m.
import * as C from './tickets-core.js';
import { visitor as checkVisitor } from '../lib/visitor.js';
import { drawStamp, drawPage, drawTicket, drawSign } from './tickets-art.js';
import { palaceSites } from '../palaces/sites.js';
import entrances from '../palaces/entrances.js';
import { speak, bubble } from '../street/encounters.js';

export const ticketState = (now, palace) => C.ticketState(now, palace);

const { sin, cos, hypot, atan2, min, max, random, PI, floor, abs } = Math, D = document;
const SHOW = 130, BUILD = 95, NEAR = 14, STAFF = 32;
// gate: the middle of the passage, `in` the bearing of the way in (radians, 0 = south, as a yaw), w half its width, post: metres
// beside the passage where the attendant stands. desk: where the stamp desk would like to stand, yaw: what its front looks at.
const GATES = {
  gyeongbokgung: { x: -94, z: -1204, in: PI, w: 9, post: 5.4 },
  changdeokgung: { x: 1052.5, z: -1258, in: PI - .06, w: 9, post: 5.2 },
  changgyeonggung: { x: 1622, z: -1371, in: -1.48, w: 7, post: 4.6 },
  deoksugung: { x: -120, z: 164.5, in: -1.36, w: 7, post: 4.4 },
  jongmyo: { x: 1467, z: -622, in: PI - .22, w: 7, post: 4.4 },
};
// Picked on the game's own map of walls, paving and lanes: off the carriageway and the paths, back to a wall where there is one.
const DESKS = {
  gyeongbokgung: [-57, -1103, -PI / 2], changdeokgung: [1031, -1250, 0], changgyeonggung: [1625.8, -1389.5, PI / 2], deoksugung: [-109, 148.3, PI / 2], jongmyo: [1478, -609, 0],
  bukchon: [530.6, -1790.4, PI], insadong: [644, -809, -PI / 2], ikseon: [1033.4, -796.7, PI], unhyeongung: [800, -1012.7, 0], jogyesa: [395, -834, PI / 2],
  tongin: [-625.3, -1594.2, 0], gwangjang: [1879.8, -367, PI / 2], namsangol: [1429.5, 754.5, 0], naksan: [2592.1, -1844.3, 1.26],
};
export const NAMES = {
  gyeongbokgung: '경복궁', changdeokgung: '창덕궁', changgyeonggung: '창경궁', deoksugung: '덕수궁', jongmyo: '종묘', bukchon: '북촌한옥마을', insadong: '인사동', ikseon: '익선동',
  unhyeongung: '운현궁', jogyesa: '조계사', tongin: '통인시장', gwangjang: '광장시장', namsangol: '남산골한옥마을', naksan: '낙산 한양도성',
};
// the booth of Jongmyo: x, z, yaw of the windows, width, depth, windows. Same measures as palaces/entrances.js
const BOOTH = { x: 1449, z: -606, a: -.22, w: 4.2, d: 2.4, n: 2 };
const WHY = { culture: '오늘은 문화가 있는 날이라 모두 무료예요.', festival: '명절 연휴에는 모두 무료예요.', hanbok: '한복을 입으셨으니 무료예요. 참 고우시네요!', young: '스물네 살까지는 무료예요.', old: '예순다섯 살부터는 무료예요. 천천히 둘러보세요.' };
const WEEK = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];

const CSS = `#vt-page{position:fixed;z-index:4;pointer-events:none;perspective:900px;filter:drop-shadow(0 6px 16px rgba(0,0,0,.45))}#vt-page canvas{display:block;width:100%;height:100%;position:absolute;inset:0;border-radius:5px}
#vt-page .p{position:absolute;inset:0;transform-origin:0 50%;animation:vt-open .42s cubic-bezier(.2,.8,.3,1) both}#vt-page.off .p{animation:vt-fold .34s ease-in both}
#vt-page.torn .b{animation:vt-torn .7s .55s ease-in both}@keyframes vt-open{from{transform:rotateY(-88deg);opacity:.2}}@keyframes vt-fold{to{transform:rotateY(-88deg);opacity:0}}@keyframes vt-torn{to{transform:translate(26px,34px) rotate(14deg);opacity:0}}
body.map-open #vt-page,body.photo-mode #vt-page,body.ui-modal #vt-page{display:none}@media(prefers-reduced-motion:reduce){#vt-page .p,#vt-page.off .p,#vt-page.torn .b{animation-duration:.01s}}`;

/** A free place for a small card: the first of a few spots that touches nothing fixed on the screen, else the one that covers least */
export function freeSpot(w, h, boxes, W = innerWidth, H = innerHeight) {
  const X = [12, W - w - 12, (W - w) / 2], Y = [.42, .36, .3, .24, .48, .54, .6, .18, .12, .66, .72].map(k => (H - h) * k); let best = null, least = Infinity;
  for (const y of Y) for (const x of X) {
    let c = 0; for (const b of boxes) c += max(0, min(x + w, b.right) - max(x, b.left) + 8) * max(0, min(y + h, b.bottom) - max(y, b.top) + 8);
    if (c < least) { least = c; best = [x, y]; } if (!c) return best;
  }
  return best;
}
export function fixedBoxes() {
  const out = [], words = e => { for (const n of e.childNodes) if (n.nodeType === 3 && n.data.trim()) return true; return false; };
  // a frame without a paint or words of its own counts by what is in it
  const look = (e, deep) => {
    if (e.id === 'vt-page' || e.tagName === 'CANVAS' && e.id === 'c' || /^(SCRIPT|STYLE|LINK)$/.test(e.tagName)) return;
    const s = getComputedStyle(e); if (s.display === 'none' || +s.opacity < .05) return;
    if (deep < 7 && e.children.length && (s.display === 'contents' || s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none' && !words(e) && e.tagName !== 'BUTTON')) { for (const q of e.children) look(q, deep + 1); return; }
    // an empty area only takes touches: nothing there to cover
    if (!e.children.length && s.backgroundColor === 'rgba(0, 0, 0, 0)' && s.backgroundImage === 'none' && !words(e) && !/^(IMG|CANVAS|SVG|INPUT|BUTTON|VIDEO)$/i.test(e.tagName)) return;
    const r = e.getBoundingClientRect(); if (s.visibility !== 'hidden' && r.width > 4 && r.height > 4 && r.width * r.height < innerWidth * innerHeight * .6) out.push(r);
  };
  for (const e of D.body.children) look(e, 0);
  return out;
}

export function create(K) {
  const { THREE, G } = K, routes = palaceSites({ lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 }).routes, cue = (n, g = .4, x, z, o) => globalThis.__koopSfx?.cue?.(n, g, x, z, o);
  const palaces = Object.keys(C.PALACES).map(id => ({ id, ...GATES[id], person: null, side: null })), desks = Object.entries(DESKS).map(([id, [x, z, yaw]]) => ({ id, x, z, yaw, kind: 'desk', page: C.pageOf(id) }));
  let dead = false, busy = false, clockT = 0, close = null, desk = null, booth = null, jongmyoMesh = null, card = null, cardT = 0, last = null, saidT = -1e9, glow = { value: 0 };
  const P = () => G().st.pos, coll = () => G().streamer?.collider, today = () => C.dayKey(Date.now());

  // ---- who is asking
  function visitor() { const n = G().npc?.life?.n, a = +n?.age; return { age: n && a > 0 ? a : null, hanbok: (globalThis.__god?.s?.visit?.hanbok?.on || 0) > Date.now() }; }
  const state = id => C.ticketState(C.gameNow(), id), fare = s => C.fareOf(s, visitor());
  /** in words: when it opens again */
  function nextWords(s) {
    const k = new Date(s.next + 9 * 36e5), days = Math.round((Date.parse(k.toISOString().slice(0, 10)) - Date.parse(s.day)) / 864e5);
    return days === 0 ? K.L('오늘 9시에 문을 열어요.') : days === 1 ? K.L('내일 9시에 문을 열어요.') : K.L('{w} 9시에 문을 열어요.', { w: K.L(WEEK[k.getUTCDay()]) });
  }
  function shutWords(s) {
    const why = s.phase === 'shut' ? K.L(s.shut === 'moved' ? '공휴일에 문을 열어서 오늘 대신 쉬어요.' : '오늘은 쉬는 날이에요.') : s.phase === 'before' ? K.L('아직 문을 열기 전이에요.') : s.phase === 'last' ? K.L('오늘 입장은 {t}에 끝났어요.', { t: C.clock(s.last) }) : K.L('오늘 관람은 {t}에 끝났어요.', { t: C.clock(s.close) });
    return why + ' ' + nextWords(s);
  }

  // ---- the card: a page of the booklet or a ticket, for a few seconds
  // The receipt is feedback. The next step of this same visit can be
  // offered immediately, while a stamp book still keeps the hand free.
  let receipt;
  const reviewing = () => card && !(receipt && close?.id === receipt.id &&
    G().st.activityTrip?.id === 'tickets' && G().st.activityTrip.name === NAMES[receipt.id]);
  function showCard(w, h, draw, { torn = false, label = '', s = 5, palace } = {}) {
    if (dead) return; if (!D.getElementById('vt-css')) { const c = D.createElement('style'); c.id = 'vt-css'; c.textContent = CSS; D.head.append(c); }
    receipt = palace && {id:palace, x:P().x, z:P().z};
    card?.remove(); const k = min(1, (innerWidth - 24) / w, innerHeight * .46 / h), W = w * k, H = h * k, [x, y] = freeSpot(W, H, fixedBoxes()), r = min(2, devicePixelRatio || 1);
    card = D.createElement('div'); card.id = 'vt-page'; card.setAttribute('role', 'status'); card.setAttribute('aria-label', label); card.style.cssText = `left:${x | 0}px;top:${y | 0}px;width:${W | 0}px;height:${H | 0}px`;
    const page = D.createElement('div'); page.className = 'p'; card.append(page);
    for (const part of torn ? ['a', 'b'] : ['a']) {
      const c = D.createElement('canvas'); c.width = W * r | 0; c.height = H * r | 0; const ctx = c.getContext('2d'); ctx.scale(c.width / w, c.height / h); draw(ctx); c.className = part;
      if (torn) c.style.clipPath = part === 'a' ? 'inset(0 26% 0 0)' : 'inset(0 0 0 74%)'; page.append(c);
    }
    if (torn) card.classList.add('torn'); D.body.append(card); cardT = s; cue('step_land', .06);
  }
  const words = p => ({ title: K.L(C.PAGES[p].name), names: C.PAGES[p].of.map(id => K.L(NAMES[id])), done: K.L('완성'), of: K.L('도장 수첩') });
  const showPage = (p, s) => showCard(330, 262, ctx => drawPage(ctx, C.PAGES[p], K.kept.stamps || {}, K.kept.full?.[C.PAGES[p].id], words(p)), { s, label: K.L('도장 수첩') + ', ' + K.L(C.PAGES[p].name) });
  const showTicket = (id, o) => { const st = state(id), f = fare(st), how = o.how || C.holds(K.kept, id, today()); showCard(300, 128, ctx => drawTicket(ctx, id, { name: K.L(NAMES[id]), won: how === 'combi' ? K.L('통합관람권') : how === 'pass' ? K.L('한 달 관람권') : f.won ? K.L('{w}원', { w: st.won.toLocaleString() }) : K.L('무료'), day: today(), kind: K.L('입장권') }), { ...o, palace: id, label: K.L('입장권') + ', ' + K.L(NAMES[id]) }); };

  // ---- booths: two windows of each, in the frame that frontages.js uses
  function windowsOf(p) {
    if (p.windows) return p.windows; const e = p.id === 'jongmyo' ? null : entrances[p.id].office, o = e ? routes[p.id][0] : null, B = e ? { x: o[0] + e[0], z: o[1] + e[1], a: e[2], w: e[3], d: e[4], n: e[5] } : booth; if (!B) return [];
    const v = B.d / 2, S = sin(B.a), A = cos(B.a), one = floor(B.n / 2), y = K.G().heightAt(B.x + (v + .6) * S, B.z + (v + .6) * A); if (!Number.isFinite(y)) return [];
    const put = (k, combi) => { const u = ((k + .5) / B.n - .5) * (B.w - .18), W = (q, h) => ({ x: B.x + u * A + q * S, y: y + h, z: B.z - u * S + q * A }); return { p, combi, ...W(v + .95, 0), hand: W(v + .27, 1.17), stand: W(v + .86, 0), voice: { ...W(v + .1, 1.25), height: .55 } }; };
    return p.windows = [put(one, false), put(one - 1, true)];
  }
  function clerk(w, text, s = 6) { for (const q of palaces) for (const o of q.windows || []) if (o !== w && o.voice.el) { o.voice.el.remove(); o.voice.el = null; } speak(w.voice, text, s); }
  const reach = (w, o) => { const h = G().hands; return h?.do ? h.do('use_at', w.hand, { stand: { x: w.stand.x, z: w.stand.z }, facing: { x: w.hand.x, z: w.hand.z }, hand: 'pinch', palm: [-.4, -.8, .1], hold: .5, ...o }) : Promise.resolve(o.touch?.()).then(() => true); };
  const one = f => async () => { if (busy || dead) return; busy = true; try { await f(); } catch (e) { console.warn('[tickets]', e); } busy = false; };
  const buy = (w, offer, current = checkVisitor(K)) => one(async () => {
    if (!current() || windowLabel(w) !== offer || !K.onFoot() || hypot(P().x - w.x, P().z - w.z) > 1.5) return;
    const id = w.p.id, s = state(id), f = fare(s), k = K.kept, day = today();
    if (!w.combi && !s.canEnter) { if (await reach(w, { sound: 'kiosk_tap', gain: .2 })) clerk(w, shutWords(s), 7); return; }
    if (s.phase === 'after' || s.phase === 'before') { clerk(w, nextWords(s)); return; }
    // The hand can be interrupted between touching the reader and withdrawing.
    // Confirm a paid admission even when there is no longer a window to show it at.
    const valid = () => current() && today() === day && k === K.kept;
    // The hand reaches the card reader after the tap. Honour only this window and the fare shown.
    const offered = () => valid() && windowLabel(w) === offer && hypot(P().x - w.x, P().z - w.z) <= 1.5;
    let paid;
    const reached = await reach(w, { touch() {
      if (paid || !offered()) return;
      paid = K.pay(w.combi ? C.COMBINED.won : f.won, offered).then(ok => {
        if (!ok) return false;
        if (w.combi) C.buyCombi(k, day); else C.buyDay(k, id, day);
        K.save();
        if (valid()) cue(f.won || w.combi ? 'card_pay' : 'note', .4);
        return true;
      });
    } });
    const ok = await paid;
    if (!reached || !paid || dead || !valid() || !ok && !offered()) return;
    if (!ok) { clerk(w, K.L('돈이 조금 모자라요.') + ' ' + K.L('한복을 입으면 무료예요.')); return; }
    clerk(w, w.combi ? K.L('네 궁궐과 종묘를 여섯 달 안에 한 번씩 볼 수 있어요.') : f.why ? K.L(WHY[f.why]) : K.L('문에서 표를 보여 주세요. {t}까지 볼 수 있어요.', { t: C.clock(s.close) }), 7); showTicket(id, { s: 3.2, how: w.combi ? 'combi' : f.won ? 'day' : '' });
  });
  function windowLabel(w, paper = true) {
    const s = state(w.p.id), f = fare(s), k = K.kept, day = today(), shown = k.shown?.[w.p.id] === day;
    if (w.combi) return !C.combiLeft(k, day).length && s.phase !== 'shut' && s.phase !== 'after' && s.phase !== 'before' ? K.L('통합관람권 사기 {w}원', { w: C.COMBINED.won.toLocaleString() }) : '';
    if (!s.canEnter) return K.L('매표소에 물어보기'); if (shown || C.holds(k, w.p.id, day)) return '';
    return f.won ? K.L('입장권 사기 {w}원', { w: f.won.toLocaleString() }) : paper ? K.L('무료 입장권 받기') : '';
  }

  // ---- the gate
  const into = p => [sin(p.in), cos(p.in)], postOf = p => { const [a, b] = into(p); return { x: p.x - a * 1.2 + b * p.post, z: p.z - b * 1.2 - a * p.post }; };
  const staffDelays = [2, 6]; // seconds on foot near this gate, no background timers
  function releaseStaff(p) {
    const me = p.person;
    if (!me) return;
    p.person = null;
    me.A?.el?.remove();
    if (me.A) me.A.leave(); else me.leave?.(); // the kit can cancel a pending body
  }
  async function loadStaff(me) {
    me.wait = Infinity;
    const { p, home } = me, m = new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1, cold = m > 10 || m < 4, f = p.id.length % 2;
    let A;
    try {
      A = await K.person({ id: 'palace-gate-' + p.id, age: 34 + p.id.length, body: f ? 'f' : 'm', outfit: { wear: ['slacks #23262c', cold ? 'puffer #27364a' : 'shirt #dfe6ea'], shoes: 'sneakers #1d1e21' }, x: home.x, z: home.z, yaw: p.in + PI }, me);
    } catch { me.leave?.(); }
    if (dead || p.person !== me) {
      if (A && A.leave !== me.leave) A.leave();
      return;
    }
    if (!A) {
      me.leave = null;
      me.wait = staffDelays[me.retries++] ?? Infinity;
      return;
    }
    me.A = A;
    home.yaw = A.yaw;
  }
  function staffStep(p, d, dt) {
    if (p && d < STAFF && !p.person?.A && K.onFoot()) {
      const me = p.person ||= { p, home: postOf(p), A: null, goT: 0, wait: 0, retries: 0 };
      if ((me.wait -= dt) <= 0) loadStaff(me);
    }
    for (const q of palaces) { const me = q.person; if (!me) continue; if (q !== p || d > STAFF * 1.35) releaseStaff(q); else if (me.A) walk(me, dt); }
  }
  function walk(me, dt) {          // stands at the post, or takes a few steps after somebody and goes back
    const A = me.A, at = P(), to = me.goT > 0 ? at : me.home, dx = to.x - A.x, dz = to.z - A.z, d = hypot(dx, dz), far = hypot(A.x - me.home.x, A.z - me.home.z); me.goT -= dt;
    let v = 0, yaw = A.yaw; if (me.goT > 0) { yaw = atan2(dx, dz); if (d > 1.9 && far < 5) v = 1.5; } else if (d > .15) { yaw = atan2(dx, dz); v = min(1.1, d * 2); } else { const e = hypot(at.x - A.x, at.z - A.z); yaw = e < 4.5 ? atan2(at.x - A.x, at.z - A.z) : me.home.yaw; }
    const w = atan2(sin(yaw - A.yaw), cos(yaw - A.yaw)); A.yaw += w * min(1, dt * 6); if (v) { A.x += sin(yaw) * v * dt; A.z += cos(yaw) * v * dt; A.y = K.ground(A.x, A.z, A.y); } A.step(dt, v); bubble(A, dt);
  }
  const can = p => {
    const s = state(p.id), f = fare(s);
    // A free visit leaves this palace available on the combined ticket.
    return { s, f, how: f.won ? C.holds(K.kept, p.id, today()) : 'free' };
  };
  function gateLabel(p) {
    const { s, f, how } = can(p); if (K.kept.shown?.[p.id] === today() && s.canEnter) return ''; if (!s.canEnter) return K.L('오늘 여는지 묻기');
    return how === 'free' ? K.L(f.why === 'hanbok' ? '한복 입고 들어가기' : f.why === 'young' || f.why === 'old' ? '신분증 보여 주기' : '무료로 들어가기') : how ? K.L('표 보여 주기') : K.L('입장하는 법 묻기');
  }
  function gate(me, offer) {
    const { p } = me, current = checkVisitor(K), day = today(), k = K.kept;
    const here = () => {
      const point = me.A || me.home;
      return current() && p.person === me && today() === day && k === K.kept &&
        hypot(P().x - point.x, P().z - point.z) <= 2.9;
    };
    return one(async () => {
      if (!here() || !K.onFoot() || gateLabel(p) !== offer) return;
      // The post accepts the same ticket while its attendant is loading.
      const A = me.A, { s, f, how } = can(p);
      const tell = (text, seconds) => A ? speak(A, text, seconds) : K.say(text);
      A?.d?.acts?.start('nod', { side: 'R' });
      if (!s.canEnter) return tell(shutWords(s), 7);
      if (!how) return tell(K.L('어른은 {w}원이에요. 매표소에서 표를 끊어 오세요.', { w: s.won.toLocaleString() }) + ' ' + K.L('한복을 입으면 무료예요.'), 7);
      const h = G().hands;
      if (A && h?.do) {
        let hit = false;
        const front = () => ({ x: A.x + sin(A.yaw) * .42, y: A.y + 1.12, z: A.z + cos(A.yaw) * .42 });
        await h.do('use_at', front, { away: .55, facing: { x: A.x, z: A.z }, hand: 'pinch', palm: [-.5, -.7, .2], hold: .6,
          touch() { hit = true; A.d?.acts?.start('take', { side: 'R' }); cue('note', .35); } });
        if (!hit) return;
      } else cue('note', .35);
      if (dead || !here() || !state(p.id).canEnter || how !== can(p).how) return;
      const got = C.show(k, p.id, day, how === 'free'); if (!got || got === 'again') return;
      K.save(); if (got !== 'free') showTicket(p.id, { torn: true, s: 2.6, how: got }); K.reward(15);
      tell((got === 'free' ? K.L(WHY[f.why]) : K.L('확인했습니다. 즐거운 관람 되세요!')) + (s.guided ? ' ' + K.L('오늘은 안내원과 함께 걷는 날이에요.') : ' ' + K.L('{t}까지 보실 수 있어요.', { t: C.clock(s.close) })), 6);
    });
  }
  /** walked in without showing anything: a call, a few steps, and a word on how it really is */
  function crossed(p) {
    const now = performance.now(); if (now - saidT < 60000) return; const { s, how } = can(p); if (s.canEnter && K.kept.shown?.[p.id] === today()) return; saidT = now;
    const me = p.person, A = me?.A, text = !s.canEnter ? K.L('저기요!') + ' ' + shutWords(s) : how ? K.L('저기요, 표를 보여 주세요!') : K.L('저기요, 표를 안 끊으셨어요!');
    if (A) { me.goT = 6; A.d?.acts?.start('wave_small', { side: 'R' }); speak(A, text, 6); }
    const k = K.kept, day = today(); if (k.told !== day) { k.told = day; K.save(); K.say(s.canEnter ? '실제로는 표가 있어야 들어갑니다. 여기서는 그냥 둘러봐도 괜찮아요.' : '실제로는 지금 들어갈 수 없습니다. 여기서는 그냥 둘러봐도 괜찮아요.'); }
  }

  // ---- desks
  const wood = 0x6d4a30, dark = 0x3a2a1f, stone = 0xa9a49a;
  const spotFree = (x, z, r) => { const c = coll(); if (!c) return false; try { if (c.hits({ x, z }, r)) return false; } catch { return false; /* a list is just being replaced: later */ } for (const [a, b] of [[0, 0], [1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]]) if (c.kindAt?.(x + a, z + b, true) === 1) return false; return true; };
  const corners = (x, z) => [[.6, .3], [-.6, .3], [.6, -.3], [-.6, -.3], [0, 0]].map(([a, b]) => K.ground(x + a, z + b)), flat = (x, z) => { const h = corners(x, z); return max(...h) - min(...h) < .24; };
  const inGate = (x, z) => palaces.some(p => { const [a, b] = into(p), dx = x - p.x, dz = z - p.z; return abs(dx * b - dz * a) < p.post + 1.4 && abs(dx * a + dz * b) < 16; });
  function settle(s) {          // the wished place, or the nearest free one round it
    const c = coll(), tx = floor(s.x / 500), tz = floor(s.z / 500); if (c.hasRoad && !c.hasRoad(tx, tz) || c.byChunk?.size === 0 || c.roadReady?.(s.x, s.z) === false) return null;          // the town round it is not there yet
    for (let r = 0; r < 16; r += 1) for (let i = 0, n = r ? 6 * r : 1; i < n; i++) {
      const a = i / n * 2 * PI, x = s.x + sin(a) * r, z = s.z + cos(a) * r; if (inGate(x, z) || !spotFree(x, z, .85) || !flat(x, z)) continue;
      for (const t of [0, PI / 2, -PI / 2, PI]) { const yaw = s.yaw + t; if (spotFree(x + sin(yaw) * 1.1, z + cos(yaw) * 1.1, .45)) return { x, z, yaw }; }
    }
    return null;
  }
  const local = (s, x, y, z) => ({ x: s.X + cos(s.Y) * x + sin(s.Y) * z, y: s.H + y, z: s.Z - sin(s.Y) * x + cos(s.Y) * z });
  function build(s) {
    const f = settle(s); if (!f) { s.retry = performance.now() + 2500; return; } s.X = f.x; s.Z = f.z; s.Y = f.yaw; s.H = max(...corners(f.x, f.z));
    const c = D.createElement('canvas'); c.width = c.height = 512; const ctx = c.getContext('2d'); s.ctx = ctx; drawSign(ctx, s.id, NAMES[s.id]); paper(s); const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; s.tex = tex;
    const B = K.shapes().at(s.X, s.H, s.Z, s.Y), box = (...a) => B.box(...a), plane = (w, h) => new THREE.PlaneGeometry(w, h);
    // a low chest of dark wood with brass corners, as in a hanok, and the board behind it under a little tiled roof
    box(stone, 0, -.45, -.02, 1.24, .5, .62); box(wood, 0, .05, 0, 1.08, .72, .46); box(dark, 0, .77, 0, 1.22, .045, .58);
    for (const q of [-1, 1]) { box(dark, q * .27, .12, .232, .47, .56, .012); box(wood, q * .27, .15, .239, .41, .50, .008); box(0xb08a45, q * .06, .37, .245, .035, .07, .012); for (const y of [.06, .69]) box(0xb08a45, q * .505, y, .215, .075, .075, .04); box(dark, q * .52, .815, -.22, .055, 1.33, .055); }
    box(dark, 0, 1.09, -.22, 1.0, .92, .03); B.add(plane(.62, .90), 0xffffff, 0, 1.55, -.203, { uv: [0, 0, .6875, 1] });
    for (const q of [-1, 1]) B.box(0x2d3338, 0, 2.10, -.22 + q * .13, 1.36, .04, .32, { rx: q * .5 }); box(0x23282c, 0, 2.17, -.22, 1.38, .07, .09); for (let i = 0; i < 9; i++) for (const q of [-1, 1]) B.box(0x3b4248, (i - 4) * .155, 2.125, -.22 + q * .135, .045, .035, .33, { rx: q * .5 });
    // ink pad, open booklet with room for the print
    box(0x2a2d31, -.30, .815, .06, .17, .022, .13); box(0x9a2f28, -.30, .837, .06, .135, .004, .095); box(0x31456f, .18, .815, .06, .47, .008, .30); box(0xf2ead8, .18, .823, .06, .44, .008, .27);
    B.add(plane(.21, .21), 0xffffff, .29, .8325, .06, { rx: -PI / 2, uv: [.6875, .6875, 1, 1] }); box(0xc9bfa9, .18, .8315, .06, .004, .001, .27);
    const m = B.mesh('visit-stamp-desk', { map: tex, side: THREE.DoubleSide }), first = m.material.onBeforeCompile;
    m.material.onBeforeCompile = q => { first(q); q.uniforms.uGlow = glow; q.fragmentShader = 'uniform float uGlow;\n' + q.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vec3(1.,.9,.74)*uGlow*(vMapUv.x>=-.5?1.:0.);'); }; m.material.customProgramCacheKey = () => 'visit-desk';
    s.mesh = K.show(m); const e = [[-.62, -.32], [.62, -.32], [.62, .30], [-.62, .30]].map(([x, z]) => { const q = local(s, x, 0, z); return [q.x, q.z]; }), xs = e.map(q => q[0]), zs = e.map(q => q[1]);
    s.box = { pts: new Float32Array(e.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: s.H + 1.3 }; coll()?.addExtra?.([s.box]);
  }
  function paper(s) { const c = s.ctx; if (!c) return; const S = K.kept.stamps?.[s.id]; c.fillStyle = '#f2ead8'; c.fillRect(352, 0, 160, 160); if (S) { c.save(); c.translate(432, 80); c.scale(1.45, 1.45); drawStamp(c, s.id, S); c.restore(); } if (s.tex) s.tex.needsUpdate = true; }
  function unbuild(s) { if (!s.mesh) return; coll()?.removeExtra?.([s.box]); K.drop(s.mesh); s.mesh = s.box = s.tex = s.ctx = null; }

  // the stamp itself: a turned handle, one for whichever desk is near
  let tool = null, toolAt = null; const INK = [-.30, .841, .06], PRINT = [.29, .833, .06];
  function makeTool() { const B = K.shapes().at(0, 0, 0); B.post(0x5b2f1e, 0, 0, 0, .042, .042, .022, 14); B.post(0x8a5232, 0, .022, 0, .034, .017, .03, 12); B.post(0x8a5232, 0, .052, 0, .015, .013, .045, 10); B.add(new THREE.SphereGeometry(.024, 10, 8), 0x9c6340, 0, .112, 0); const m = B.mesh('visit-stamp', { roughness: .45 }); m.userData.off = m.position.clone(); K.show(m); return m; }
  function putTool(s, x, y, z) { tool ||= makeTool(); const q = local(s, x, y, z), o = tool.userData.off; tool.position.set(q.x + o.x, q.y + o.y, q.z + o.z); tool.visible = true; }
  // A prompt can outlive the visitor, the loaded desk or even the stamp it offers.
  function deskAction(s, q, has) {
    const current = checkVisitor(K), mesh = s.mesh, kept = K.kept;
    const valid = () => !dead && current() && desk === s && s.mesh === mesh && K.kept === kept &&
      hypot(P().x - q.x, P().z - q.z) < 1.5 && abs(P().y - s.H) < 1.2;
    return one(async () => {
      if (!valid() || !K.onFoot() || card || kept.stamps?.[s.id] !== has) return;
      if (has) return look(s);
      await stampIt(s, valid);
    });
  }
  async function stampIt(s, valid) {
    const h = G().hands, y = .118, from = local(s, INK[0], INK[1] + y, INK[2]), to = local(s, PRINT[0], PRINT[1] + y, PRINT[2]), stand = local(s, 0, 0, .78), look = local(s, 0, 0, 0), hold = { stand, valid, mustFinish: true, facing: { x: look.x, z: look.z }, hand: 'cup', palm: [-.15, -1, .05] };
    if (h?.do) {
      if (!await h.do('use_at', from, { ...hold, push: .012, times: 2, hold: .7, back: .06, touch: () => cue('switch', .16, undefined, undefined, { rate: .7 }) }) || !valid()) return;
      const p = { x: from.x, y: from.y, z: from.z }, fly = k => { const e = k * k * (3 - 2 * k), up = sin(PI * e) * .13; p.x = from.x + (to.x - from.x) * e; p.y = from.y + (to.y - from.y) * e + up; p.z = from.z + (to.z - from.z) * e; putTool(s, INK[0] + (PRINT[0] - INK[0]) * e, INK[1] + (PRINT[1] - INK[1]) * e + up, INK[2]); };
      let down = false;
      toolAt = s;
      try {
        await h.do('use_at', () => p, { ...hold, reach: .1, hold: 1.25, move: (_, phase) => {
          if (!valid()) return;
          fly(min(1, phase / .55));
          if (phase > .62 && !down) { down = true; print(s, valid); }
        } });
      } finally {
        toolAt = null;
        if (!dead && tool && s.mesh && desk === s) putTool(s, ...INK);
      }
    } else print(s, valid);
  }
  function print(s, valid) {
    const r = C.press(K.kept, s.id, today(), { tilt: (random() - .5) * .42, ink: .72 + random() * .28 });
    if (!r.first) return;
    const P = C.PAGES[r.page];
    paper(s); K.save(); K.fun();
    globalThis.__koopSfx?.thump?.(.35);
    setTimeout(() => { if (valid()) showPage(r.page, r.full ? 7 : 5); }, 420);
    s.turn = r.page; s.lookT = performance.now(); if (!r.full) K.reward(25);
    if (r.full) { K.reward(P.xp + (r.all ? 300 : 0), P.won); setTimeout(() => { if (!valid()) return; K.say(P.id === 'palace' ? '궁궐 쪽을 다 채웠어요! 한 달 동안 네 궁궐과 종묘에 그냥 들어갑니다.' : P.id === 'town' ? '시장과 성곽 쪽을 다 채웠어요! 전통시장 상품권 {w}원을 받았습니다.' : '골목과 절 쪽을 다 채웠어요! 찻값 {w}원을 받았습니다.', { w: P.won.toLocaleString() }); if (r.all) setTimeout(() => valid() && K.say('도장 열네 개를 모두 모았어요! 옛 서울을 다 걸었습니다.'), 5200); }, 1600); }
  }
  const look = s => { const now = performance.now(); s.turn = now - (s.lookT ?? -1e9) < 14000 ? (s.turn + 1) % C.PAGES.length : s.page; s.lookT = now;          // again soon after: the next page
    G().hands?.react?.('take', { seconds: .5 }); showPage(s.turn, 5); };

  function jongmyoBooth(d) {
    if (d > 150 || jongmyoMesh || booth?.wait > performance.now()) return; const q = BOOTH; let x = q.x, z = q.z, ok = false;
    for (let r = 0; r < 12 && !ok; r++) for (let i = 0, n = r ? 6 * r : 1; i < n && !ok; i++) { const a = i / n * 2 * PI; x = q.x + sin(a) * r; z = q.z + cos(a) * r; ok = !inGate(x, z) && spotFree(x, z, 2.5) && spotFree(x + sin(q.a) * 3, z + cos(q.a) * 3, .6); }
    if (!ok) { booth = null; return; }
    const S = sin(q.a), A = cos(q.a), v = q.d / 2, y = K.G().heightAt(x + (v + .6) * S, z + (v + .6) * A); booth = { ...q, x, z };
    const B = K.shapes().at(x, y, z, q.a), W = q.w, dp = q.d, box = (...a) => B.box(...a), red = 0x7d392f, tile = 0x39424b;
    box(0xb5ada1, 0, -.5, 0, W + .3, .72, dp + .3); box(0xe3d8c0, 0, .22, 0, W, 2.3, dp); box(red, 0, .22, v + .02, W + .06, .16, .06); box(0x766250, 0, .96, v + .12, W, .1, .42); box(red, 0, 2.42, 0, W + .16, .2, dp + .16); box(0x27574e, 0, 2.62, 0, W + .4, .12, dp + .4);
    for (const u of [-1, 0, 1]) for (const f of [-1, 1]) box(red, u * (W / 2 - .06), .22, f * (v + .01), .14, 2.3, .12);
    for (const u of [-1, 1]) { const m = u * (W / 4 - .02); box(0x2c4148, m, 1.1, v + .012, W / 2 - .34, 1.06, .05); box(0x0f151b, m, 1.1, v + .045, .36, .16, .02); for (let i = -2; i < 3; i++) box(0xa88754, m + i * .28, 1.9, v + .05, .03, .24, .03); box(0x49322a, m, 1.86, v + .05, W / 2 - .34, .05, .04); for (let i = -3; i < 4; i++) box(0xa3866c, m + i * .23, .4, v + .03, .025, .5, .04); }
    for (const f of [-1, 1]) { B.box(tile, 0, 3.0, f * (v + .55) / 2, W + 1.0, .1, v + .72, { rx: f * .42 }); for (let i = 0; i < 22; i++) B.box(0x505661, (i / 21 - .5) * (W + .9), 3.06, f * (v + .55) / 2, .08, .09, v + .74, { rx: f * .42 }); box(0x95634a, 0, 2.68, f * (v + .42), W + .7, .08, .1); }
    box(tile, 0, 3.3, 0, W + 1.1, .22, .24); const g3 = v + .2, end = W / 2, tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, 1].flatMap(q => [q * end, 2.66, q * g3, q * end, 2.66, -q * g3, q * end, 3.26, 0])), 3)); tri.computeVertexNormals(); B.add(tri, 0xe3d8c0);
    const c = D.createElement('canvas'); c.width = 512; c.height = 256; const g = c.getContext('2d'); g.fillStyle = '#153d39'; g.fillRect(0, 0, 512, 96); g.strokeStyle = '#dcbb7c'; g.lineWidth = 4; g.strokeRect(5, 5, 502, 86); g.fillStyle = '#fff4cd'; g.textAlign = 'center'; g.font = 'bold 50px sans-serif'; g.fillText('매 표 소   Tickets', 256, 66, 480);
    // the window: sky in the glass and, behind it, the clerk at the counter
    const sky = g.createLinearGradient(0, 96, 0, 256); for (const [t, k] of [[0, '#22394a'], [.3, '#4b6170'], [.62, '#6d8289'], [1, '#2b434c']]) sky.addColorStop(t, k); g.fillStyle = sky; g.fillRect(0, 96, 512, 160);
    g.globalAlpha = .62; g.fillStyle = '#1b2a35'; g.beginPath(); g.ellipse(340, 262, 62, 62, 0, 0, 2 * PI); g.fill(); g.fillStyle = '#7d695c'; g.beginPath(); g.ellipse(340, 176, 19, 25, 0, 0, 2 * PI); g.fill(); g.fillStyle = '#15191e'; g.beginPath(); g.ellipse(340, 163, 22, 18, 0, PI, 2 * PI); g.fill(); g.fillRect(318, 160, 6, 22); g.fillRect(356, 160, 6, 22); g.fillStyle = '#0f161c'; g.fillRect(130, 176, 92, 60); g.fillRect(168, 236, 16, 20); g.globalAlpha = 1;
    g.fillStyle = '#ede7d72a'; for (const i of [96, 132, 420]) { g.beginPath(); g.moveTo(i, 96); g.lineTo(i + 26, 96); g.lineTo(i - 34, 256); g.lineTo(i - 60, 256); g.fill(); }
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace;
    B.add(new THREE.PlaneGeometry(2.4, .42), 0xffffff, 0, 2.45, v + .15, { uv: [0, .63, 1, 1] }); for (const u of [-1, 1]) B.add(new THREE.PlaneGeometry(W / 2 - .36, 1.04), 0xffffff, u * (W / 4 - .02), 1.62, v + .041, { uv: [0, .003, 1, .62] }); jongmyoMesh = K.show(B.mesh('visit-jongmyo-booth', { map }));
    const e = [[-W / 2, -v], [W / 2, -v], [W / 2, v + .3], [-W / 2, v + .3]].map(([u, f]) => [x + u * A + f * S, z - u * S + f * A]), xs = e.map(q => q[0]), zs = e.map(q => q[1]); booth.box = { pts: new Float32Array(e.flat()), x0: min(...xs), x1: max(...xs), z0: min(...zs), z1: max(...zs), top: y + 3.3 }; coll()?.addExtra?.([booth.box]);
  }

  // The activity button follows the same one-day ticket, attendant and stamp desk as a walk-in.
  // Travelling only changes position. The player's next press operates the nearby object.
  function destination() {
    const trip = G().st.activityTrip, p = close;
    if (dead || busy || reviewing() || !p || trip?.id !== 'tickets' || trip.name !== NAMES[p.id] || !K.onFoot()) return null;
    const point = (x, z, r, action, place) => ({ x, z, r, label: hypot(P().x - x, P().z - z) <= r ? action : place });
    const w = windowsOf(p)[0];
    if (!w) return null;
    // The gate can verify free entry directly. Keep paper tickets for
    // walk-ups, and the window's closing advice for everyone.
    const label = windowLabel(w, !G().teleport);
    if (label) return point(w.x, w.z, 1.35, label, K.L('매표소'));
    const gateAction = gateLabel(p);
    if (gateAction) {
      const a = p.person?.A || postOf(p);
      return point(a.x - sin(p.in), a.z - cos(p.in), 1.8, gateAction, K.L('검표원'));
    }
    // At Gyeongbokgung the desk can unload while we're at the gate.
    const s = desks.find(s => s.id === p.id), yaw = s.Y ?? s.yaw;
    return point((s.X ?? s.x) + sin(yaw) * 1.1, (s.Z ?? s.z) + cos(yaw) * 1.1, 1,
      K.L(K.kept.stamps?.[p.id] ? '도장 수첩 보기' : '기념 도장 찍기'), K.L('기념 도장대'));
  }

  // ---- E key and frame
  function near(x, z, out) {
    if (dead) return;
    // Continuing the guided visit puts the last ticket away. A stamp
    // book or a walk-in ticket still blocks new actions while open.
    if (card && !reviewing() && hypot(x - receipt.x, z - receipt.z) > 1.5) {
      card.remove();
      card = null;
    }
    if (busy || card || !K.onFoot()) return; const y = P().y;          // no offer under an open page
    if (desk?.mesh) { const s = desk, q = local(s, 0, 0, .6), d = hypot(x - q.x, z - q.z); if (d < 1.5 && abs(y - s.H) < 1.2) { const has = K.kept.stamps?.[s.id]; out.push({ kind: 'visit', s, x: q.x, z: q.z, d, r: 1.4, low: -1, icon: has ? '📖' : '🔖', label: K.L(has ? '도장 수첩 보기' : '기념 도장 찍기'), run: deskAction(s, q, has) }); } }
    const p = close; if (!p) return;
    for (const w of windowsOf(p)) { const d = hypot(x - w.x, z - w.z); if (d > 1.5 || abs(y - w.y) > 1.6) continue; const label = windowLabel(w); if (label) out.push({ kind: 'visit', s: w, x: w.x, z: w.z, d, r: 1.35, low: -1, icon: w.combi ? '🎫' : '🎟️', label, run: buy(w, label) }); }
    const me = p.person, point = me?.A || me?.home;
    if (point) {
      const d = hypot(x - point.x, z - point.z), label = d < 3 && gateLabel(p);
      if (label) out.push({ kind: 'visit', s: me, x: point.x, z: point.z, d, r: 2.9, low: -1, icon: '🎟️', label, run: gate(me, label) });
    }
  }
  function step(dt) {
    if (dead) return;
    const at = P(); if (cardT > 0 && (cardT -= dt) <= 0 && card) { const c = card; c.classList.add('off'); setTimeout(() => { c.remove(); if (card === c) card = null; }, 360); }
    if ((clockT -= dt) <= 0) {
      clockT = .3; let bd = 1e9, pd = 1e9, b = null; close = null; for (const s of desks) { const d = hypot((s.X ?? s.x) - at.x, (s.Z ?? s.z) - at.z); if (d < bd) { bd = d; b = s; } if (s.mesh) { s.mesh.visible = d < 60; s.mesh.castShadow = d < 12; } }          // a chest of 1.4 m: beyond that a few pixels
      for (const p of palaces) { const d = hypot(p.x - at.x, p.z - at.z); if (p.id === 'jongmyo') { jongmyoBooth(d); if (jongmyoMesh) jongmyoMesh.visible = d < 240; } if (d < pd) { pd = d; if (d < 170) close = p; } }
      if (desk && desk !== b || desk && bd > SHOW) { unbuild(desk); if (tool) tool.visible = false; desk = null; }
      if (b && bd < BUILD && coll()) { desk = b; if (!b.mesh && !(b.retry > performance.now())) build(b); }
      const h = K.hour(); glow.value = h > 18 || h < 6.5 ? .55 : 0; if (desk?.mesh && toolAt !== desk) { if (bd < NEAR) putTool(desk, ...INK); else if (tool) tool.visible = false; }
    }
    const p = close; if (p) {
      const [a, b] = into(p), dx = at.x - p.x, dz = at.z - p.z, s = dx * a + dz * b, side = dx * b - dz * a, d = hypot(dx, dz);
      if (last?.p === p && last.s < 0 && s >= 0 && s - last.s < 4 && abs(side) < p.w && K.onFoot()) crossed(p); last = { p, s }; staffStep(p, d, dt); for (const w of p.windows || []) bubble(w.voice, dt);
    } else if (last) { last = null; staffStep(null, 1e9, dt); }
  }
  return {
    get busy() { return !dead && (busy || !!reviewing()); },
    near, step, destination, desks, palaces, state, showPage, showTicket, show: { get card() { return card; } }, get booth() { return booth; },          // the rest is for tests and pictures
    dispose() { dead = true; card?.remove(); if (desk) unbuild(desk); for (const p of palaces) { releaseStaff(p); for (const w of p.windows || []) w.voice.el?.remove(); } if (booth?.box) coll()?.removeExtra?.([booth.box]); K.clear(); D.getElementById('vt-css')?.remove(); },
  };
}
