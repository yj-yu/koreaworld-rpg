// 오늘과 내일 (번들 밖 모듈): 다시 온 사람에게 작은 소식 한 장, 이어지는 이야기(story.js), 메뉴 홈의 '오늘 할 일' 한 장.
//   index.html 권능 스크립트가 세상이 뜬 뒤 한 번 boot를 부른다. 새 타이머 없음: 메뉴의 2초 점검(ui/menu.js)이 tick을 부른다. 그리기 코드 없음.
//   첫날에는 카드를 띄우지 않는다. 이야기 예고만 메뉴 한 줄과 소원을 이룬 뒤 알림 한 번으로 보인다.
import { kday, gap, alive, nextStreak, streakWon, GO, WARP, STEP, TOP } from '../lib/streak.js';
import { cityRules } from '../lib/city-rules.js';
import { fill } from '../lib/josa-fill.js';
import * as S from './story.js';
import * as A from './lately.js';
import * as C from './story-card.js';
const D = document, U = p => new URL(p, D.baseURI).href;
const G = () => window.__game, god = () => window.__god || { s: {}, sv() {} }, s0 = () => god().s;
const L = s => window.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const won = v => L('{0}원').replace('{0}', v.toLocaleString());
export const T = {
  step: '{n} 씨: {k} {i}/{m}', end: '{n} 씨: {k}, 마지막 날', wait: '{n} 씨: {k}, 내일부터', see: '오늘 할 일 보기', close: '닫기',
  head: '오늘 할 일', streak: '{0}일 연속', all: '다 하면 +{x} XP, {w}원', allOk: '오늘 할 일 끝! +{x} XP, {w}원 받았어요',
  help: '힘든 사람 3명 돕기', helpR: '+{x} XP, {w}원', dest: '오늘의 목적지', destR: '직접 가면 {a}원, 순간이동은 {b}원', destB: '연속 보너스 +{c}원 포함', destN: '내일도 가면 +{c}원. 하루는 빠져도 이어져요', destOk: '다녀왔어요',
  week: '이번 주 지역 도전', weekR: '하나에 +50 XP, 500원', quest: '퀘스트, 도감', questR: '동네 임무와 모은 기록 보기',
  hide: '목표 숨기기', show: '홈에 표시', talk: '가까운 사람에게 안내할게요. 다가가 말을 걸어 보세요', none: '가까이에 맞는 가게가 없어요. 큰길 쪽으로 조금 걸어 보세요', near: '바로 옆 {p}에서 할 수 있어요. 문 앞으로 가 보세요', stay: '여기서 잠깐 쉬어요. {0}초', walk: '근처를 조금 걸으면 돼요',
  who: '가까이 사는 이웃이에요. 도와주면 사흘 동안 이야기가 이어져요.',
  keep: '이 답이 결말에 남아요', free: '편한 대로 하세요',
  tease: '내일 이어져요. {0}', gift: '고맙다며 {w}원을 보냈어요. +{x} XP',
};
let J = null, WJ = null, PY = null, H = null, V = null, on = 0, day0 = '', news = [], pend = 0, seen = 0, Q = [], busy = 0, wlT = 0, tpRef = null, plan0 = '';
const who = u => G()?.npc?.who?.(u);
const sitOf = n => { try { return PY?.state(n)?.t?.sit || ''; } catch { return ''; } };
const mine = u => G()?.npc?.life?.n?.uuid === u;
const names = p => ({ n: p.n, f: p.f || '친구', l: C.near(p.l?.[2]) || '동네 공원' });
const xz = q => { const O = G()?.manifest?.origin; return q && O ? { x: (q[1] - O.lon) * O.kx, z: -(q[0] - O.lat) * O.kz } : null; };
const place = (x, c) => xz(x.p[c.to] || x.p.h || x.p.l || x.p.w), FAR = 3000;
/** 만나서 할 일이지만 만날 수 없다: 지금 그 사람으로 살거나, 자리가 없거나, 너무 멀다. 이때는 am 대로 혼자 해도 된다 */
const solo = (u, x, c) => { if (!c?.w || !(c.fx || c.v)) return false; if (mine(u)) return true; const q = place(x, c), P = G().st.pos; return !q || Math.hypot(q.x - P.x, q.z - P.z) > FAR; };
const as = (u, x) => mine(u) || solo(u, x, !x.end && J.k[x.k]?.s[x.i]);
const quiet = () => !D.hidden && !D.querySelector('#koop-bd, #koop-me.on, #god-dn, #god-wake, #ui-coach.open, #god-vg, #ui-menu.open, #ph.on, body.map-open, body.photo-mode, body.ui-modal');

export async function boot() {
  if (on) return; on = 1;
  seen = window.__god?.seen || 0;
  try {
    [J, WJ, V, H] = await Promise.all([fetch(U('data/god/stories.json')).then(r => r.json()), fetch(U('data/god/wishes.json')).then(r => r.json()), import(U('god/visit.js')), import(U('god/heart.js'))]);
  } catch { on = 0; return; }
  const away = Date.now() - seen;
  pend = !seen ? 0 : kday(seen) < kday(Date.now()) ? 2 : /* 31차: 다시 온 날은 실제 날짜로 (게임 날짜는 시계 넘기기로 바뀐다) */ away >= A.AWAY_H * 36e5 ? 1 : 0; // 2 새날, 1 같은 날 몇 시간 만에
  addEventListener('koop:act', onAct);
  const leave = () => { if (!pend && D.hidden) stamp(1); };
  D.addEventListener('visibilitychange', leave); addEventListener('pagehide', () => { if (!pend) stamp(1); });
  D.addEventListener('click', onRow);
  window.__koopDay = { tick, html, arrive, hook, here, shop };
  if (!pend) stamp(1);
}
function stamp(f) { const t = Date.now(); if (f || t - wlT > 6e4) { wlT = t; s0().wl = t; god().sv(); } }

// 이야기를 이어 갈 만한 사람: 지금 깃든 사람, 최근에 도운 사람, 없으면 (다시 온 날에만) 곁에 있는 이웃
function people(back) {
  const s = s0(), npc = G().npc, out = [], add = n => { if (n?.uuid && n.anchors && !String(n.uuid).includes(':fam:') && !out.some(o => o.n === n)) out.push({ n, p: S.snap(n, friend(n)), sit: sitOf(n) }); };
  add(npc.life?.n);
  for (const [u] of Object.entries(s.b || {}).filter(([, v]) => typeof v?.[0] === 'number').sort((a, b) => (b[1][1] > a[1][1]) - (b[1][1] < a[1][1])).slice(0, 6)) add(who(u));
  if (!out.length && back) { const P = G().st.pos; for (const a of (npc.active || []).filter(a => a.npc && !a.isCrowd && +a.npc.age >= 19).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z)).slice(0, 5)) add(a.npc); }
  // 이야기를 막 끝낸 사람보다 다른 사람을 먼저
  const last = u => (s.std || []).findLast?.(r => r[0] === u)?.[2] || '';
  return out.sort((a, b) => (last(a.n.uuid) > last(b.n.uuid)) - (last(a.n.uuid) < last(b.n.uuid)));
}
const friend = n => { const r = (n.rel || []).find(x => x[1] === 'f'); return r && who(r[0])?.displayName || ''; };

/** 날이 바뀌었거나 처음 볼 때: 이야기를 하루 넘기고, 자리가 있으면 새 이야기를 고른다 */
async function sync() {
  const s = s0(), dy = kday(), g = G();
  if (!g?.npc?.active || busy) return false;
  busy = 1;
  try {
    PY ||= await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
    const ch = S.roll(s, dy, J); if (ch.length) news = ch;
    for (const c of ch) { const x = s.st[c.u]; if (x.end) finish(c.u, x, dy); }
    const live = Object.values(s.st || {}).some(x => !x.end && x.i >= 0), x = S.cast(s, people(pend === 2), dy);
    // 다시 온 날인데 오늘 할 이야기가 없으면 예고 없이 바로 첫날부터
    if (x && pend === 2 && !live) x.i = 0;
    if (ch.length || x) god().sv();
    day0 = dy; return true;
  } finally { busy = 0; }
}
function finish(u, x, dy) {
  const s = s0(), v = S.view(x, J), w = names(x.p), put = (o, val, m) => { delete o[u]; o[u] = [dy, val]; const k = Object.keys(o); if (k.length > m) delete o[k[0]]; };
  pay(...v.gift);
  put(s.t ||= {}, fill(v.e, w), 300); put(s.fp ||= {}, fill(v.p, w), 100); // 다시 깃들 때 한 줄, 그 사람이 피드에 쓰는 글
  if (x.end > 1) { const n = who(u); if (n) try { PY?.comfort(n); } catch {} }
}
const pay = (xp, w = 0) => G().ensureQuests?.().then(q => q.addXp?.(xp, w), () => {});

// 이야기 카드 (story-card.js): 머리, 보상, 갈 곳과 거리
const show = (html, ch, pick, skip, kind = '') => { C.css(); return V.sideCard(html, ch, pick, skip, 'dayc ' + kind); };
const top = (x, v, w, o) => C.head({ i: x.k, name: fill('{n} 씨', w), sub: L(v.title), at: v.end ? x.g.length : v.at, of: v.end ? x.g.length : v.of, g: x.g, ok: v.end ? x.g.at(-1) : v.done, label: fill(v.end ? T.end : T.step, { ...w, k: v.title, i: v.at, m: v.of }), ...o });
const rew = () => fill(T.helpR, { x: J.xp, w: J.won.toLocaleString() });
const way = (u, x, act) => { const c = J.k[x.k].s[x.i], q = !solo(u, x, c) && !c.v && (c.k === 'stay' || c.w || !c.fx) && place(x, c), P = G().st.pos; if (!q) return ''; const l = L(C.near((x.p[c.to] || x.p.h || x.p.l || x.p.w)?.[2])), d = C.dist(Math.hypot(q.x - P.x, q.z - P.z)); return !l || act.includes(l) ? d : `${l}, ${d}`; };
const news1 = (v, w) => [v.t, v.echo].filter(Boolean).map(t => fill(t, w)).join(' '); // 결말과 고른 것이 남긴 한 줄

/** 메뉴의 2초 점검이 부른다 */
function tick() {
  const g = G(), P = g?.st?.pos; if (!P || D.hidden || D.getElementById('koop-me')) return; // 누구로 살지 고르는 동안은 기다린다
  if (day0 !== kday()) { if (g.npc?.life?.n || pend || Object.keys(s0().st || {}).length || Object.keys(s0().b || {}).length) sync(); }
  else if (!pend && !s0().stc && g.npc?.life?.n && tried !== g.npc.life.n.uuid) { tried = g.npc.life.n.uuid; sync(); } // 첫 접속: 누구에게든 깃든 뒤에 고른다
  // sync may still be loading the next day. Do not credit a walk to
  // yesterday while the story is changing.
  const s = s0(), today = kday(), me = !g.traffic?.riding && g.st.mode === 'walk';
  for (const [u, x] of Object.entries(s.st || {})) {
    if (x.d !== today) continue;
    const c = x.i >= 0 && !x.end && !x.ok && J.k[x.k]?.s[x.i]; if (!c) continue;
    const alone = solo(u, x, c); if (c.v && (c.k === 'earn' || alone)) { const w = g.quests?.state?.won ?? g.quests?.stats?.()?.won; if (w == null) continue; if (x.w0 == null || w < x.w0) x.w0 = w; else if (w - x.w0 >= c.v) did(u); continue; }
    if (c.k === 'act' || alone || c.w === 'fetch') continue; // 사다 주는 일은 근처를 걷는 것으로 끝나지 않는다
    if (g.street?.now?.tale === u) { x.lp = 0; continue; } // 그 사람을 직접 만나는 중 (street/encounters.js)
    const q = place(x, c); if (!q) continue;
    const d = Math.hypot(q.x - P.x, q.z - P.z);
    if (d > 90) { x.far = 1; x.lp = 0; continue; } // 원래 그 자리에 있던 사람은 조금 걸어야 한다
    if (d > 45 || !me) { x.lp = 0; continue; }
    if (x.lp) x.t = (x.t || 0) + (c.k === 'stay' ? 2 : Math.min(12, Math.hypot(P.x - x.lp[0], P.z - x.lp[1])));
    else g.toast?.(c.k === 'stay' ? L(T.stay).replace('{0}', c.s) : L(T.walk));
    x.lp = [P.x, P.z];
    if ((x.t || 0) >= (c.k === 'stay' ? c.s : x.far ? d < 22 ? 0 : 4 : 40)) did(u);
  }
  if (tpRef !== g.st.tpFrom) { tpRef = g.st.tpFrom; land = [P.x, P.z]; }
  allDone(); tease();
  if (pend && !busy && day0 === kday()) welcome();
  else if (!pend) { stamp(); if (Q.length && quiet()) { const f = Q.shift(); f(); } }
}
/** 이야기의 그 사람이 지금 이 근처에 서 있을 이유가 있는가 (street/encounters.js): 오늘 일의 자리이거나, 결말 날 소식을 들려주러 */
function here(px, pz) {
  if (day0 !== kday()) return null;
  for (const [u, x] of Object.entries(s0().st || {})) {
    if (mine(u) || x.i < 0 || x.ok) continue; const K = J.k[x.k], n = who(u), w = names(x.p); if (!K || !n) continue;
    if (x.end) { if (!x.m) return { u, n, end: x.end, s1: [K.m[x.end - 1], S.echo(x, J, 'm')].filter(Boolean).map(t => fill(t, w)).join(' '), did() { x.m = 1; god().sv(); } }; continue; }
    const c = K.s[x.i], q = c.w && !solo(u, x, c) && place(x, c); if (!q || Math.hypot(q.x - px, q.z - pz) > 55) continue;
    // A meeting can finish after midnight or after a different save is
    // loaded. roll advances the same object, so identity alone is not enough.
    const step = x.i, day = day0;
    const current = () => s0().st?.[u] === x && x.i === step && !x.end && day === kday();
    return {
      u, n, q, w: c.w, s: c.s, x: c.x, fx: c.fx, p: w,
      got: () => current() && x.got === step + 1,
      s1: fill(c.s1, w), s2: fill(c.s2, w), pick: K.pick?.i === step ? K.pick : null,
      did(answer) { if (current()) did(u, answer); },
    };
  }
  return null;
}
let land = null, tried = '';
/** 오늘의 목적지에 왔다 (menu.js): 내린 자리가 목적지 300 m 안이면 순간이동, 아니면 직접 온 것 */
function arrive(x, z) { return land && Math.hypot(land[0] - x, land[1] - z) < 300 && (G().st.tpFrom?.[3] !== 'spawn') ? WARP : GO; }

const onAct = e => {
  const f = e.detail?.fx; if (!f || e.detail.slot || e.detail.received) return; // slot: 깃든 몸이 일과로 저절로 한 일은 세지 않는다
  const today = kday();
  for (const [u, x] of Object.entries(s0().st || {})) {
    if (x.d !== today || x.i < 0 || x.end || x.ok) continue;
    const c = J.k[x.k]?.s[x.i];
    if (!c?.fx?.includes(f)) continue;
    if (c.k === 'act' || solo(u, x, c)) { did(u); break; }
    if (c.w === 'fetch') { x.got = x.i + 1; god().sv(); break; }
  }
};
function did(u, c) {
  css();
  const x = s0().st[u]; if (!S.hit(x, kday(), c)) return;
  delete x.lp; pay(J.xp, J.won); globalThis.__koopOwn?.count('help'); god().sv();
  const v = S.view(x, J), w = names(x.p), more = allDone(true);
  const k = x1 => top(x, v, w, { ok: 1, x: x1 }), gain = C.meta('', rew());
  const end = C.soft(fill(v.hook, w)) + (more ? C.meta('', more, 'done') : '');
  // 직접 만났으면 그 자리에서 골랐다(고르지 않았으면 null). 혼자 한 날에는 이 카드에서 고른다. 고르지 않아도 이야기는 이어진다
  const q = c === undefined && S.choice(x, J), i = x.i; if (!q) return void Q.push(() => show(k(1) + C.main(fill(v.r, w)) + gain + end));
  const order = q.o.map((_, j) => j); for (let a = order.length - 1; a > 0; a--) { const b = Math.random() * (a + 1) | 0; [order[a], order[b]] = [order[b], order[a]]; }
  Q.push(() => show(k() + gain + C.main(fill(q.q, w)), order.map(j => ({ t: fill(q.o[j], w) })), n => {
    if (s0().st[u] !== x || x.i !== i || x.end) return; const j = order[n]; x.c = q.at(j); god().sv();
    setTimeout(() => show(k(1) + C.main(fill(q.b[j], w)) + C.soft(fill(v.r, w)) + C.soft(L(T.keep)) + end), 350);
  }, T.free, 'ask'));
}
// 첫 예고: 오늘 누군가를 도왔다면 알림 한 번 (하루 한 번)
function tease() {
  const s = s0(), dy = kday(); if (s.sth === dy || !s.wd?.[dy]) return;
  const x = Object.values(s.st || {}).find(x => x.i < 0); if (!x || !quiet()) return;
  s.sth = dy; god().sv(); const v = S.view(x, J);
  setTimeout(() => G().toast?.(`${L(T.tease).replace('{0}', fill(v.hook, names(x.p)))}`, 'tip'), 7000);
}
/** 내일 예고 한 줄 (밤 일기 god/night.js): u의 이야기가 먼저, 없으면 다른 사람 것 */
export function hook(u) {
  const st = s0().st || {}, x = st[u] && !st[u].end ? st[u] : Object.values(st).find(x => !x.end); if (!x || !J) return '';
  return fill(S.view(x, J).hook, names(x.p));
}

// 오늘 할 일: 이야기, 돕기, 목적지. 다 하면 보너스 한 번 (이번 주 도전과 퀘스트는 세지 않는다)
const helpN = () => s0().wd?.[kday()] || 0;
const helpX = () => { const w = s0().ws, dy = kday(); return WJ.goalXp * Math.min(5, helpN() >= WJ.goal ? w?.n || 1 : nextStreak(w?.d, w?.n, dy)); };
function items() {
  const out = Object.entries(s0().st || {}).filter(([, x]) => x.i >= 0 && !x.end).map(([, x]) => !!x.ok), d = G().ui?.daily?.();
  out.push(helpN() >= WJ.goal); if (d && !d.hidden) out.push(d.done);
  return out;
}
function allDone(quietly) {
  const s = s0(), dy = kday(); if (s.al === dy || day0 !== dy) return '';
  const it = items(); if (it.length < 2 || !it.every(Boolean)) return '';
  css(); s.al = dy; god().sv(); pay(...J.all);
  const msg = fill(T.allOk, { x: J.all[0], w: J.all[1].toLocaleString() }); if (quietly) return msg;
  const h = hook(G().npc?.life?.n?.uuid);
  Q.push(() => show(C.head({ i: 'done', name: L(T.head), at: it.length, of: it.length, g: it, ok: 1, x: 1 }) + C.main(msg) + (h ? C.soft(h) : '')));
  return msg;
}

let W = null;
import('../journey/challenge-core.js').then(m => { W = m; }, () => {});
// 이번 주 도전: 여정 모듈(370 KB)을 받지 않고 저장된 기록만 읽는다. 이번 주 기록이 없으면 퀘스트 줄만
function week() {
  try { const c = JSON.parse(localStorage.getItem('koreaCityStamps') || 'null'); if (!W || c?.week?.key !== W.isoWeek().key) return null; const w = W.createWeekly({ week: c.week }); w.sync(); const t = w.tasks(); return t.length && [t.filter(x => x.done).length, t.length]; } catch { return null; }
}
const row = (at, icon, name, sub, right, ok) => `<button type="button" class="dt-row${ok ? ' ok' : ''}" ${at}><i aria-hidden="true">${C.ic(icon)}</i><span><b translate="no">${esc(name)}</b><small translate="no">${sub}</small></span><em translate="no">${ok ? '✓' : right}</em></button>`;
/** 메뉴 홈 카드 (ui/menu.js showGoal). d: 오늘의 목적지, set: 메뉴 설정(s.dd, s.ds) */
function html(d, set) {
  css();
  if (day0 !== kday()) sync();
  const dy = kday(), rows = [], it = items(), n = it.filter(Boolean).length;
  for (const [u, x] of Object.entries(s0().st || {})) {
    const v = S.view(x, J, as(u, x)), w = names(x.p); if (!v) continue;
    if (v.wait) rows.push(`<p class="dt-next" translate="no">${C.ic(x.k)} <b>${esc(fill(T.wait, { ...w, k: v.title }))}</b> ${esc(fill(v.t, w))}</p>`);
    else if (v.end) rows.push(`<p class="dt-next" translate="no">${C.ic(x.k)} <b>${esc(fill(T.end, { ...w, k: v.title }))}</b> ${esc(news1(v, w))}</p>`);
    else rows.push(row(`data-day="${esc(u)}"${v.done ? ' disabled' : ''}`, x.k, v.done ? fill(v.r, w) : fill(v.a, w), v.done ? esc(fill(v.hook, w)) : `${esc(fill(T.step, { ...w, k: v.title, i: v.at, m: v.of }))}<br>${esc(fill(v.t, w))}<br><u>+${J.xp} XP, ${esc(won(J.won))}</u>`, '›', v.done));
  }
  const hn = Math.min(helpN(), WJ.goal), hs = alive(s0().ws?.d, s0().ws?.n, dy);
  rows.push(row('data-day="help"', 'heart', L(T.help), `<u>${esc(fill(T.helpR, { x: helpX(), w: WJ.goalWon.toLocaleString() }))}</u>${hs > 1 ? ` ${C.ic('flame')} ${esc(L(T.streak).replace('{0}', hs))}` : ''}`, `${hn}/${WJ.goal}`, hn >= WJ.goal));
  if (d) {
    const now = d.done ? set.ds || 1 : nextStreak(set.dd, set.ds, dy), b = streakWon(now), place = window.__i18n?.place?.(d.label.replace(/,(?=\S)/g, ', ')) ?? d.label;
    rows.push(row(d.done ? 'disabled' : 'data-a="mark"', 'pin', place, d.done ? `${esc(L(T.destOk))}<br>${esc(fill(T.destN, { c: streakWon(now + 1).toLocaleString() }))}`
      : `${esc(L(T.dest))}, ${d.distance}<br><u>${esc(fill(T.destR, { a: (GO + b).toLocaleString(), b: (WARP + b).toLocaleString() }))}</u>${b ? `<br>${C.ic('flame')} ${esc(L(T.streak).replace('{0}', now))}, ${esc(fill(T.destB, { c: b.toLocaleString() }))}` : ''}`, '›', d.done));
  }
  const wk = week(); rows.push(row('data-k="KeyJ"', wk ? 'week' : 'quest', L(wk ? T.week : T.quest), esc(L(wk ? T.weekR : T.questR)), wk ? `${wk[0]}/${wk[1]}` : '›', wk && wk[0] >= wk[1]));
  const st = alive(set.dd, set.ds, dy), al = s0().al === dy;
  return `<div class="dt"><div class="dt-hd"><b>${esc(L(T.head))} <span>${n}/${it.length}</span></b>${st > 1 ? `<span translate="no">${C.ic('flame')} ${esc(L(T.streak).replace('{0}', st))}</span>` : ''}<button type="button" class="dt-hide" data-a="goal">${esc(L(d?.hidden ? T.show : T.hide))}</button></div>${rows.join('')}<p class="dt-all${al ? ' ok' : ''}" translate="no">${C.ic('gift')} ${esc(fill(al ? T.allOk : T.all, { x: J.all[0], w: J.all[1].toLocaleString() }))}</p></div>`;
}
function css() {
  if (D.getElementById('god-day-css')) return; const e = D.createElement('style'); e.id = 'god-day-css';
  e.textContent = `#ui-menu #ui-today:has(.dt){display:block;padding:10px 12px}#ui-menu #ui-today .dt{display:grid;gap:6px}
#ui-menu #ui-today .dt-hd{display:flex;align-items:center;gap:10px;min-height:32px}#ui-menu #ui-today .dt-hd b{font-size:15px;color:#fff}#ui-menu #ui-today .dt-hd b span{color:#ffdc8e;margin-left:4px}#ui-menu #ui-today .dt-hd>span{font-size:12px;font-weight:700;color:#fdba74;white-space:nowrap}
#ui-menu #ui-today button.dt-hide{all:unset;margin-left:auto;cursor:pointer;font-size:12px;color:#cbd5e1;padding:8px 4px;white-space:nowrap}body.mb-touch #ui-menu #ui-today button.dt-hide{display:inline-flex;align-items:center;min-height:44px;padding:0 8px}
#ui-menu #ui-today button.dt-row{all:unset;box-sizing:border-box;display:grid;grid-template-columns:26px minmax(0,1fr) auto;gap:8px;align-items:center;width:100%;min-height:48px;padding:7px 10px;border-radius:10px;background:#ffffff0c;cursor:pointer}
#ui-menu #ui-today button.dt-row:hover:not(:disabled){background:#ffffff1c}#ui-menu #ui-today .dt :is(button):focus-visible{outline:2px solid #ffdc8e;outline-offset:1px}#ui-menu #ui-today button.dt-row:active:not(:disabled){background:#ffdc8e2e}#ui-menu #ui-today button.dt-row:disabled{cursor:default}
#ui-menu #ui-today .dt svg{width:15px;height:15px;vertical-align:-2.5px}#ui-menu #ui-today .dt-row i{display:grid;place-items:center;color:#fff}#ui-menu #ui-today .dt-row i svg{width:21px;height:21px}#ui-menu #ui-today .dt-row b{display:block;font-size:13.5px;line-height:1.35;color:#fff;word-break:keep-all;overflow-wrap:anywhere}
#ui-menu #ui-today .dt-row small{display:block;font-size:12px;line-height:1.45;font-weight:500;color:#cbd5e1;word-break:keep-all;overflow-wrap:anywhere}#ui-menu #ui-today .dt-row u{text-decoration:none;color:#ffdc8e;font-weight:650}
#ui-menu #ui-today .dt-row em{font-style:normal;font-weight:800;font-size:14px;color:#ffdc8e;min-width:18px;text-align:right}#ui-menu #ui-today .dt-row.ok em{color:#86efac}#ui-menu #ui-today .dt-row.ok{background:#4ade8012}
#ui-menu #ui-today .dt-next{margin:0;padding:6px 10px;font-size:12px;line-height:1.5;color:#cbd5e1;word-break:keep-all}#ui-menu #ui-today .dt-next b{font-size:12px;color:#a8deff}
#ui-menu #ui-today .dt-all{margin:0;font-size:12.5px;font-weight:700;color:#ffdc8e}#ui-menu #ui-today .dt-all.ok{color:#86efac}`;
  D.head.appendChild(e);
}
function onRow(e) {
  const b = e.target.closest?.('#ui-today [data-day]'); if (!b || b.disabled) return;
  G().ui?.close?.(); const k = b.dataset.day;
  if (k !== 'help') return go(k);
  // 힘든 사람은 마음 보기와 큰 지도에서 찾는다 (밤 일기의 '내일 도울 사람'과 같은 길)
  if (!H.state().on) window.__heart?.(); setTimeout(() => { const g = G(); g.map && !g.map.bigOpen && g.map.toggleBig(g.st); }, 1500);
}

/** 이야기의 오늘 일을 하러 간다: 자리면 길 안내, 가게면 가까운 맞는 가게, 대화면 가까운 사람, 사진이면 사진 모드, 돈이면 알바 앱 */
async function go(u) {
  const g = G(), x = s0().st?.[u], c = x && x.i >= 0 && !x.end && J.k[x.k].s[x.i], P = g.st.pos; if (!c) return;
  const ph = await g.phone?.().catch(() => null), nav = (name, x, z) => Math.hypot(x - P.x, z - P.z) > 3000 && g.ui?.preview ? g.ui.preview({ x, z, label: name }, () => {}) : ph?.setNav({ name, x, z, route: true });
  if ((c.k === 'meet' || c.k === 'stay') && !solo(u, x, c)) { const q = place(x, c); return q && nav((x.p[c.to] || x.p.h || x.p.l || x.p.w)[2] || x.p.n, q.x, q.z); }
  if (c.v) { if (ph && !ph.open) ph.toggle(); return ph?.go('job'); }
  if (c.fx.includes('flash')) return g.ui?.photo?.(1);
  if (c.fx.includes('talk')) {
    const a = (g.npc.active || []).filter(a => a.npc && a.npc.uuid !== g.npc.life?.n?.uuid && Math.hypot(a.x - P.x, a.z - P.z) < 600).sort((a, b) => Math.hypot(a.x - P.x, a.z - P.z) - Math.hypot(b.x - P.x, b.z - P.z))[0];
    if (!a) return g.toast?.(L(T.none)); g.toast?.(L(T.talk));
    return ph?.setNav({ live: 1, quiet: 1, name: a.npc.displayName, get x() { return a.x; }, get z() { return a.z; }, present: () => g.npc.active.includes(a), near: () => g.npc.canMeet?.(a) ?? true });
  }
  const q = await shop(c.fx.slice(0, 1), 700) || await shop(c.fx); if (q) return Math.hypot(q.x - P.x, q.z - P.z) < 40 ? g.toast?.(fill(T.near, { p: q.name })) : nav(q.name, q.x, q.z);
  // 가까이에 간판이 없으면 그 사람이 다니는 동네(쉬는 곳)로
  g.toast?.(L(T.none)); const l = xz(x.p.l || x.p.h); if (l && Math.hypot(l.x - P.x, l.z - P.z) > 150) nav(x.p.l?.[2] || x.p.n, l.x, l.z);
}
let CI = null;
// 가까운 맞는 가게: 실제 간판(signInfo) 이름을 가게 종류로 나누고 그 종류 메뉴에 맞는 활동이 있는지 본다 (god/wish.js pickT와 같은 규칙)
async function shop(fx, far = 1500) {
  const g = G(), P = g.st.pos;
  CI ||= await cityRules().then(j => ({ m: j.menu, re: j.shop.map(([k, r]) => [k, r && new RegExp(r, 'i')]) })).catch(() => null); if (!CI) return null;
  const ok = new Set(Object.entries(CI.m).filter(([, m]) => Array.isArray(m) && m.some(r => fx.includes(r[2]))).map(([k]) => k)); let best = null, bd = far;
  for (const grp of g.streamer.root?.children || []) for (const o of grp.children) for (const sg of o.userData.signInfo || []) {
    const d = Math.hypot(sg[0] - P.x, sg[1] - P.z); if (d >= bd || sg[2] - (g.heightAt?.(sg[0], sg[1]) ?? P.y) > 7) continue;
    const m = CI.re.find(([, re]) => !re || re.test(sg[3])), k = m && (m[1] || sg[4] === 0 ? m[0] : ''); // 간판 분류 0 = 음식점
    if (ok.has(k) || sg[4] === 0 && fx.includes('eat')) { bd = d; best = { x: sg[0], z: sg[1], name: sg[3] }; }
  }
  return best;
}

// 다시 온 날의 작은 카드 한 장: 이야기의 오늘 몫이 있으면 그것, 없으면 마지막에 산 사람의 어젯밤. 그 아래 도운 사람 소식 한 줄
let told = 0;
async function welcome() {
  if (told || !quiet() || !G()?.npc) return; told = 1; css();
  const s = s0(), dy = kday(), g = G(), npc = g.npc, h = [], ch = []; let foot = '';
  const task = (u, x, v, w) => { const a = fill(v.a, w); foot = C.meta(way(u, x, a), rew()); ch.push({ t: a, go: () => go(u), main: 1 }); };
  const lastU = localStorage['seoulworld-rpg.body.v1'] ? (() => { try { return JSON.parse(localStorage['seoulworld-rpg.body.v1']).cur; } catch {} })() : '';
  const n = npc.life?.n || (lastU && lastU !== 'me' && await npc.resolveCitizen?.(lastU).catch(() => null)) || who(Object.keys(s.t || {}).at(-1));
  const st = Object.entries(s.st || {}), act = st.find(([u, x]) => x.end && news.some(c => c.u === u)) || st.find(([, x]) => x.i >= 0 && !x.end && !x.ok);
  let gift = null, thx = '';
  if (pend === 2 && act) {
    const [u, x] = act, v = S.view(x, J, as(u, x)), w = names(x.p);
    h.push(top(x, v, w));
    if (v.end) { h.push(C.main(news1(v, w))); foot = C.meta('', v.gift[1] ? fill(T.gift, { w: v.gift[1].toLocaleString(), x: v.gift[0] }) : `+${v.gift[0]} XP`); }
    else { h.push(C.main([v.was && fill(v.was, w), fill(v.t, w)].filter(Boolean).join(' '))); if (!x.i && !mine(u) && !s.b?.[u]) h.push(C.soft(L(T.who))); task(u, x, v, w); }
  } else if (n) {
    const f = friend(n), v = { n: n.displayName, f, l: n.anchors?.leisure?.label || '' };
    const q = pend === 2 ? A.night(n, { sit: sitOf(n), f }) : A.since(n, (new Date(Date.now() + 9 * 36e5).getUTCHours() + new Date().getUTCMinutes() / 60));
    h.push(C.line(fill(pend === 2 ? A.T.night : A.T.since, v), pend === 2 ? 'sleep' : 'cup'), C.main(fill(A.T[q.k], { ...v, ...q.v, l: C.near(q.v.l) }) + (q.bed ? ' ' + L(A.BED[q.bed]) : '')));
    if (act) { const [u, x] = act, v = S.view(x, J, as(u, x)), w = names(x.p); h.push(C.soft(fill(v.t, w), x.k)); task(u, x, v, w); }
  } else {
    h.push(C.line(L(A.T.me), 'retire')); const at = window.__god?.at; if (at) h.push(C.main(fill(A.T.place, { p: at })));
  }
  const us = V.backList(s, dy).filter(u => !act || u !== act[0]);
  const tk = u => u + s.b[u][1]; // 도운 날마다 한 번
  const e = A.helped(us, { day: dy, need: H.NEED, rp: s.rp, told: u => (s.tk || []).includes(tk(u)), sit: u => { const c = who(u); return c ? sitOf(c) : ''; } }), en = e && who(e.u);
  if (e && en && pend === 2) {
    if (e.k === 'thanks') { gift = e.g[1]; thx = tk(e.u); h.push(C.soft(fill(e.g[0], { n: en.displayName }), 'letter')); }
    else if (e.k === 'bad') { h.push(C.soft(fill(A.T.bad, { n: en.displayName, y: PY.why?.(en)?.[0] || '마음이 버거움' }))); if (!ch.length) ch.push({ t: C.bare(L('💙 {0} 씨 다시 찾아가기')).replace('{0}', L(en.displayName)), go: () => V.seekAgain(g, npc, en), main: 1 }); }
    else h.push(C.soft(fill(A.T[e.k], e.k === 'rp' ? { n: e.n, v: en.displayName } : { n: en.displayName })));
  }
  // 도운 사람 소식이 없으면 이야기의 그 사람이 어젯밤 어땠는지
  if (pend === 2 && act && n?.uuid === act[0] && !(e && en)) { const q = A.night(n, { sit: sitOf(n), f: friend(n) }); h.push(C.soft(fill(A.T[q.k], { ...names(act[1].p), ...q.v, l: C.near(q.v.l) }) + ' ' + L(A.BED[q.bed]), 'sleep')); }
  if (!ch.length && !h[1]) { const d = g.ui?.daily?.(); if (d) h.push(C.main(`${L(T.dest)}: ${window.__i18n?.place?.(d.label) ?? d.label}, ${d.distance}`)); }
  ch.push({ t: L(T.see), go: () => g.ui?.open?.('quick') });
  const el = await show(h.join('') + foot, ch, i => Promise.resolve(ch[i]?.go()).catch(e => console.warn('[day]', e)), T.close, ch[0].main ? 'go' : '');
  // 정말 보였을 때만 본 것으로 친다. 다른 화면에 가려졌으면 다음 점검에 다시
  await new Promise(r => setTimeout(r, 1500));
  const hid = D.querySelector('#koop-bd, #koop-me.on, #god-dn, #ui-coach.open, body.map-open, body.photo-mode');
  if (el && !hid && (!el.isConnected || el.getClientRects().length || G().ui?.isOpen)) {
    pend = 0; s.wb = dy; if (thx) s.tk = [...(s.tk || []), thx].slice(-20); if (gift) { const w = gift; G().ensureQuests?.().then(q => q.addWon?.(w), () => {}); } stamp(1);
  } else { el?.remove(); told = 0; }
}
