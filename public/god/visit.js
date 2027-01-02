// 집으로 찾아가기: 마음 보기 지도나 소식(피드)에서 집에 있는 힘든 시민을 고르면, 그 집 앞까지 가서 초인종을 누를 수 있다.
//   문을 열어 주면 잠깐 이야기한다(외로운 시민은 그날 외로움이 풀리고, 금빛이 되고, 마음의 파문이 번진다 public/god/ripple.js).
//   열어 주지 않으면 인터폰으로 짧게 말하거나, 문 앞에 쪽지와 간식을 두고 갈 수 있다.
// 사실감: 한국 도시에서 모르는 사람에게 문을 여는 일은 드물다. 아는 사이(같은 일과표 관계, 몸의 식구, 전에 말벗이 된 사이)면 대부분 열고,
//   모르는 사람이면 대개 인터폰으로만 답한다. 아파트와 다세대는 공동현관 인터폰부터 거친다. 밤 21시 반부터 아침 8시까지는 초인종을 누르지 않는다.
//   열어 줄 확률은 모형 추정이다(조사 자료 없음, OPEN 표). 같은 사람에게는 하루 한 번만 해 볼 수 있다(결과가 날마다 같은 해시로 정해진다).
// 번들 밖 모듈. 찾아갈 사람이 정해졌을 때(arm) 또는 마음 보기가 켜졌을 때(watch)만 1초마다 집과의 거리를 잰다.
import { visitor } from '../lib/visitor.js';
import { logSpend } from '../lib/spend-log.js';
import { gameNow } from '../lib/game-day.js';
import { giftOf } from './levels.js';
import { nextStreak } from '../lib/streak.js';
const D = globalThis.document, U = p => new URL(p, D.baseURI).href;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} }, s0 = () => god().s;
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
import { kday as gday } from '../lib/streak.js';
export const kday = () => gday(); // 31차: 게임 날짜 (lib/game-day.js, 시계를 밤에서 아침으로 넘기면 다음 날)
export const NEAR = 28, NOTE_WON = 3000;
// 문을 열어 줄 확률 (모형 추정): 아는 사이, 말벗(전에 이야기 나눈 사이), 모르는 사람
export const OPEN = { knows: 0.9, met: 0.65, stranger: 0.2 };
const hs = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0) / 4294967296; };

/** 아파트, 연립, 다세대, 오피스텔은 공동현관 인터폰부터 */
export const shared = t => /아파트|연립|다세대|오피스텔|주택 이외/.test(t || ''); // 주택 이외의 거처: 오피스텔, 고시원 등
/** 초인종을 누르기에 늦은 시각 (KST 게임 시계) */
export const late = h => h >= 21.5 || h < 8;
/** 관계: 'knows' 같은 일과표 관계나 식구, 'met' 전에 말벗이 된 사이나 소원을 들어준 사이, 'stranger' */
export function tie(n, me, met) {
  if (me && ((n.rel || []).some(r => r[0] === me.uuid) || (me.rel || []).some(r => r[0] === n.uuid) || String(n.uuid).startsWith(me.uuid + ':'))) return 'knows';
  return met ? 'met' : 'stranger';
}
/** 오늘 이 사람이 문을 열어 줄지 (사람, 날짜마다 같은 결과). more: 신의 선물 '열리는 문'이 모르는 사람에게 더하는 확률 (놀이) */
export const opens = (uuid, day, k, more = 0) => hs(`${uuid}|${day}|door`) < (OPEN[k] ?? OPEN.stranger) + (k in OPEN && k !== 'stranger' ? 0 : more);

// 장면 글 (짧고 구체적인 일상 말투). 앞은 처지(psyche sit)별 문 연 뒤 이야기
// 문 앞에서 보낸 시간(분): 외롭거나 버거운 사람과는 길게, 바쁜 사람과는 짧게
export const MIN = { lonely: 40, low: 30, st_family: 25, st_money: 20, st_work: 20, st_health: 15, st_study: 15, busy: 5, x: 10 };
const TALK = {
  lonely: '{n} 씨가 문을 빼꼼 열어요. "어... 들어오실래요? 차라도 한 잔." 이야기가 길어졌어요.',
  low: '{n} 씨가 문을 열어요. 별말은 없었지만 현관에 같이 앉아 한참 있었어요. "와 줘서 고마워요."',
  st_work: '{n} 씨가 노트북을 덮고 나와요. "요즘 일이 너무 많아서요." 이야기를 들어 줬어요.',
  st_money: '{n} 씨가 문을 열어요. 관리비 고지서 얘기를 꺼내더니 웃어요. "말하니까 좀 낫네요."',
  st_family: '{n} 씨가 문을 열어요. 집 안이 조용해요. 가족 이야기를 조금 했어요.',
  st_health: '{n} 씨가 천천히 나와요. "병원 다녀와서 누워 있었어요." 필요한 게 없는지 물었어요.',
  st_study: '{n} 씨가 문제집을 들고 나와요. "잠깐 쉬려던 참이에요." 같이 편의점 커피를 마셨어요.',
  busy: '{n} 씨가 급하게 나와요. "5분만요!" 짧게 안부를 나눴어요.',
  x: '{n} 씨가 문을 열어요. 잠깐 안부를 나눴어요.',
};
const T = {
  kick: '🚪 {n} 씨 집 앞',
  late: '밤이 늦었어요. 초인종은 내일 낮에 누르는 게 좋겠어요.',
  apt: '공동현관 인터폰 앞이에요.',
  door: '현관문 앞이에요.',
  ring: '🔔 초인종 누르고 안부 묻기',
  note: '✉️ 쪽지와 귤 두고 가기 (3,000원)',
  leave: '그냥 돌아가기',
  intercom: '인터폰으로 "누구세요?" 모르는 사람이라 문은 안 열어 줬어요. "괜찮아요, 고마워요."',
  noted: '귤 몇 개와 쪽지를 문고리에 걸어 두었어요. "힘내요. 지나가던 이웃이." 나중에 보면 조금은 웃겠죠.',
  notedApt: '경비실에 귤 한 봉지와 쪽지를 맡겼어요. "{n} 씨께 전해 주세요." 경비원이 고개를 끄덕여요.',
  poor: '돈이 모자라요 (3,000원 필요)',
  tried: '오늘은 이미 찾아왔어요. 내일 다시 와 봐요.',
  met: '말벗',
  knows: '아는 사이',
  stranger: '모르는 사람',
  later: '내일 소식 피드에 이 사람의 그 뒤 이야기가 올라와요.',
  share: '이 순간 공유',
  shared: '{n} 씨 집에 찾아가 안부를 물었어요',
  close: '닫기',
};
export const TEXTS = { TALK, T };
const fill = (t, v) => t.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);
// 틀을 번역한 뒤 이름(영어 모드면 로마자)을 채운다 (en.json 키는 {0} 자리)
const tl = (t, n) => L(t.replace('{n}', '{0}')).replace('{0}', L(n));

let W = null; // { tm, armed: Map uuid->n, list: fn, shown: Set }
const NW = () => (W ||= { tm: 0, armed: new Map(), list: null, shown: new Set(), left: new Set() });
let cur = '';
function loop() {
  const w = NW(); if (w.tm) return;
  w.tm = setInterval(tick, 1000);
}
function stopIfIdle() { const w = NW(); if (!w.armed.size && !w.list) { w.here?.(); clearInterval(w.tm); w.tm = 0; } }
/** 이 사람 집으로 찾아간다 (도착하면 문 앞 카드). 하루 지나면 풀린다 */
export function arm(n) { if (!n?.uuid || !n.anchors?.home || +n.age < 13) return; const w = NW(); w.armed.set(n.uuid, { n, d: kday() }); w.shown.delete(n.uuid); loop(); }
/** 마음 보기가 켜져 있는 동안: 힘든 사람들의 집 앞을 지나면 카드 (list: () => 시민 배열) */
export function watch(list) { NW().list = list; if (list) loop(); else stopIfIdle(); }

const xz = (lat, lon) => { const O = G()?.manifest?.origin; return O && Number.isFinite(+lat) ? [(+lon - O.lon) * O.kx, -(+lat - O.lat) * O.kz] : null; };
const hourNow = g => +g.clockH?.() >= 0 ? +g.clockH() : (new Date(Date.now() + 9 * 36e5).getUTCHours() + new Date().getUTCMinutes() / 60);
function inside(g, n) {
  const npc = g.npc, seen = a => a.npc?.uuid === n.uuid;
  if (npc.active?.some(seen) || npc.crowd?.some(seen)) return false;
  if (g.interact?.shopWorkers?.()?.has(n.uuid)) return false;
  const w = npc.whereNow?.(n); return !w || !!w.home;
}

function onFoot(g) {
  const st = g.st;
  return st?.mode === 'walk' && st.onGround !== false && !st.seat && !st.bike && !st.metro && !st.stay &&
    !g.npc?.guestOnly && !g.home?.active && !g.interact?.inside && !g.traffic?.riding;
}

// The offer belongs to one walk, one visitor and one game day. A cached
// resident may already have left with a fresh copy of the same citizen ID.
function doorstep(g, n) {
  const current = visitor({ G }), day = kday();
  const w = NW(), controller = new AbortController();
  function here() {
    if (controller.signal.aborted) return false;
    const p = g.st?.pos, q = xz(n.anchors?.home?.lat, n.anchors?.home?.lon);
    if (w.here === here && (w.list || w.armed.has(n.uuid)) &&
        current() && day === kday() && onFoot(g) &&
        p && q && Math.hypot(p.x - q[0], p.z - q[1]) <= NEAR && inside(g, n)) return true;
    controller.abort();
    if (w.here === here) {
      w.here = null;
      if (!w.left.has(n.uuid) && s0().vt?.[n.uuid]?.[0] !== day) w.shown.delete(n.uuid);
    }
    return false;
  }
  here.signal = controller.signal;
  const previous = w.here;
  w.here = here;
  previous?.();
  return here;
}

function offer(here, html, choices, pick) {
  return card(html, choices, pick, undefined, '', here.signal);
}

function tick() {
  NW().here?.();
  const g = G(), P = g?.st?.pos, w = NW(), dy = kday();
  for (const [u, a] of w.armed) if (a.d !== dy) w.armed.delete(u);
  if (!w.armed.size && !w.list) return stopIfIdle();
  if (!P || !g.npc || D.hidden || !onFoot(g)) return;
  const cands = [...w.armed.values()].map(a => a.n);
  if (w.list) try { for (const n of w.list() || []) cands.push(n); } catch {}
  const me = g.npc.life?.n;
  for (const n of cands) {
    if (!n?.uuid || n.uuid === me?.uuid || +n.age < 13 || (me && String(n.uuid).startsWith(me.uuid + ':'))) continue; // 아이와 함께 사는 식구는 찾아갈 사람이 아니다
    const q = xz(n.anchors?.home?.lat, n.anchors?.home?.lon); if (!q) continue;
    const d = Math.hypot(q[0] - P.x, q[1] - P.z);
    if (d > 70) { w.shown.delete(n.uuid); w.left.delete(n.uuid); continue; } // 멀어지면 다음에 다시 올 때 카드
    if (!(d <= NEAR) || w.shown.has(n.uuid) || D.getElementById('god-vg') || D.querySelector('#ui-coach.open, body.map-open') || !inside(g, n)) continue; // 첫 안내나 큰 지도가 열려 있으면 카드가 가려지니 기다린다
    w.shown.add(n.uuid); cur = n.uuid; arrive(g, n); setTimeout(() => { if (!w.left.has(n.uuid) && s0().vt?.[n.uuid]?.[0] !== dy) w.shown.delete(n.uuid); }, 45000); return; // 고르지 않고 지나갔으면 45초 뒤 다시
  }
  if (!cands.length) stopIfIdle();
}

let PY = null, VG = null;
export { card as sideCard }; // 오른쪽 작은 카드 (하루 일기 god/night.js도 쓴다)
/** cls: 이야기 카드(story-card.js)의 모양. 이 카드는 읽는 동안(마우스를 움직이거나 손가락으로 밀거나 키보드로 고르는 동안) 닫히지 않고, data-x 단추로 닫는다 */
async function card(html, choices, onPick, skip = T.leave, cls = '', signal) {
  VG ||= await import(U('god/vignette.js')).catch(() => null);
  if (signal?.aborted) return;
  if (!D.getElementById('god-vg-css') && VG?.CSS) { const s = D.createElement('style'); s.id = 'god-vg-css'; s.textContent = VG.CSS; D.head.appendChild(s); }
  D.getElementById('god-vg')?.remove();
  const ms = choices ? 20000 : 16000, el = D.createElement('div'); el.id = 'god-vg'; el.className = 'vs' + (cls && ' ' + cls); el.setAttribute('role', choices ? 'dialog' : 'status'); el.style.setProperty('--d', ms + 'ms');
  el.innerHTML = html + (choices ? `<div class="c">${choices.map((c, i) => `<button type="button" data-i="${i}"${c.off ? ' disabled style="opacity:.45"' : ''}><kbd>${i + 1}</kbd><span translate="no">${esc(c.t)}</span></button>`).join('')}<button type="button" class="s" data-i="-1">${esc(L(skip))}</button></div>` : '') + '<i class="tb"></i>';
  D.body.appendChild(el); requestAnimationFrame(() => { if (open) el.classList.add('on'); });
  let open = true;
  const close = () => { if (!open) return; open = false; signal?.removeEventListener('abort', close); clearTimeout(auto); removeEventListener('keydown', kd, true); el.classList.remove('on'); setTimeout(() => el.remove(), 300); };
  const pick = i => { if (!open || (i >= 0 && choices[i]?.off)) return; close(); if (i >= 0) onPick?.(i); else NW().left.add(cur); };
  const kd = e => {
    if (!open || !el.isConnected || e.repeat || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '')) return;
    const i = /^Digit[1-3]$/.test(e.code) ? +e.code[5] - 1 : null; if (i == null || i >= choices.length) return;
    e.preventDefault(); e.stopImmediatePropagation(); pick(i);
  };
  if (choices) { addEventListener('keydown', kd, true); el.querySelector('.c').onclick = e => { const b = e.target.closest('[data-i]'); b && pick(+b.dataset.i); }; }
  else el.style.pointerEvents = 'auto';
  signal?.addEventListener('abort', close, { once: true });
  let auto = setTimeout(close, ms), left = ms, t0 = performance.now();
  if (cls) {
    const on = new Set(), stay = (k, v) => {
      const was = on.size; on[v ? 'add' : 'delete'](k); if (!open || !was === !on.size) return;
      el.classList.toggle('held', !!on.size); clearTimeout(auto);
      if (on.size) left -= performance.now() - t0; else { t0 = performance.now(); auto = setTimeout(close, Math.max(1500, left)); }
    };
    el.addEventListener('pointermove', () => stay('p', 1)); for (const k of ['pointerleave', 'pointercancel']) el.addEventListener(k, () => stay('p', 0));
    el.addEventListener('focusin', () => stay('f', el.matches(':has(:focus-visible)'))); el.addEventListener('focusout', () => stay('f', 0));
    el.querySelector('[data-x]')?.addEventListener('click', close);
  }
  return el;
}

async function arrive(g, n) {
  const here = doorstep(g, n);
  PY ||= await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
  if (!here()) return;
  const s = god().s, dy = kday(), done = s.vt?.[n.uuid]?.[0] === dy;
  let st = null; try { st = PY?.state(n); } catch {}
  const me = g.npc.life?.n, k = tie(n, me, !!(PY?.rel(n)?.visits || s.b?.[n.uuid]));
  const hr = hourNow(g);
  const head = `<div class="k">${esc(tl(T.kick, n.displayName))}</div><div class="m" translate="no">${esc(L(`${n.age}세`))}, ${esc(L(k === 'knows' ? T.knows : k === 'met' ? T.met : T.stranger))}</div>`;
  if (done) return card(head + `<p class="t">${esc(L(T.tried))}</p>`);
  const where = shared(n.housing_type) ? T.apt : T.door;
  if (late(hr)) return offer(here, head + `<p class="t">${esc(L(T.late))}</p>`, [{ t: L(T.note) }], i => i === 0 && note(g, n, head, here));
  offer(here, head + `<p class="t">${esc(L(where))}</p>`, [{ t: L(T.ring) }, { t: L(T.note) }], i => i === 0 ? ring(g, n, k, st, head, here) : note(g, n, head, here));
}

function mark(n, r) {
  const g = god(), s = g.s, day = kday();
  if (!globalThis.__god?.s) return false;
  const prior = { vt: s.vt, vs: s.vs, vn: s.vn, b: s.b };
  const v = { ...s.vt };
  delete v[n.uuid];
  // The night diary uses the visitor in slot three. Preserve previous rows.
  v[n.uuid] = [day, r, G()?.npc?.life?.n?.uuid || ''];
  if (r === 'note') v[n.uuid].push(gameNow());
  const ks = Object.keys(v);
  if (ks.length > 200) delete v[ks[0]];
  s.vt = v;
  if (r !== 'intercom') s.vs = { ...s.vs, [n.uuid]: day };
  let bond;
  if (r === 'open') {
    s.vn = (s.vn || 0) + 1;
    if (s.b?.[n.uuid]?.[1] !== day) {
      bond = (s.b?.[n.uuid]?.[0] || 0) + 1;
      s.b = { ...s.b };
      delete s.b[n.uuid];
      s.b[n.uuid] = [bond, day];
    }
  }
  if (g.sv() === false) {
    Object.assign(s, prior);
    return false;
  }
  if (bond === 3) bondUp(G(), n);
  return true;
}
const problem = (head, t = '저장할 수 없습니다.') => card(head + `<p class="t">${esc(L(t))}</p>`);
const xp = (g, v) => g.ensureQuests?.().then(q => q.addXp?.(v, 0), () => {});

async function ring(g, n, k, st, head, here) {
  if (!here() || late(hourNow(g)) || s0().vt?.[n.uuid]?.[0] === kday()) return;
  const dy = kday();
  if (!opens(n.uuid, dy, k, giftOf('door') / 100)) {
    if (!mark(n, 'intercom')) return problem(head);
    xp(g, 10); g.npc.advClock?.(2);
    const el = await offer(here, head + `<p class="r" translate="no">${esc(L(T.intercom))}</p>`, [{ t: L(T.note) }], i => i === 0 && note(g, n, head, here));
    return el;
  }
  if (!mark(n, 'open')) return problem(head);
  atDoor(g, n); countHelp(g, n.uuid);
  if (PY) PY.comfort(n);
  // 정을 나눈 일로 남는다: 나의 생활 사회 욕구, 그리고 나중에 길에서 마주치면 그 사람이 먼저 알아보고 고마워한다 (npc.js deed j)
  dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'jeong', u: n.uuid, n: n.displayName } }));
  xp(g, 40);
  const sit = st?.t?.sit, line = TALK[sit] || TALK.x;
  g.npc.advClock?.(MIN[sit] ?? MIN.x); // 이야기한 만큼 시간이 간다 (깃든 몸의 시계, 분, 추정)
  const el = await card(head + `<p class="r" translate="no">${esc(tl(line, n.displayName))}</p><div class="w">+40 XP</div><div class="m">${esc(L(T.later))}</div><div class="c"><button type="button" class="sh">📸 ${esc(L(T.share))}</button></div>`);
  // 나누고 싶은 순간: 그 집 앞 화면에 한 줄을 얹은 공유 카드 (public/share/share.js, 올리는 건 플레이어가 직접)
  el.querySelector('.sh')?.addEventListener('click', e => { e.stopPropagation(); const k = Object.keys(god().s.gl || {}).length; g.ensureUi?.().then(u => u.share?.(`${tl(T.shared, n.displayName)} 💗${k ? ` ${L('빛이 닿은 구 {0}/25').replace('{0}', k)}` : ''}`)); });
  // 마음의 파문: 소원을 들어준 것처럼 친구, 이웃, 식구에게 번지고 구에 빛이 닿는다
  import(U('god/ripple.js')).then(R => R.onWish(n).then(h => {
    if (!h || !el.isConnected) return;
    el.insertAdjacentHTML('beforeend', h); const b = el.querySelector('[data-hop]');
    b?.addEventListener('click', e => { e.stopPropagation(); b.disabled = true; R.hop(b.dataset.hop); });
  })).catch(() => {});
}

async function note(g, n, head, here) {
  if (!here()) return;
  const q = await g.ensureQuests?.().catch(() => null);
  const prior = s0().vt?.[n.uuid];
  if (!here() || prior?.[0] === kday() && prior[1] !== 'intercom') return;
  if (!q?.addWon || !globalThis.__god?.s) return problem(head, '결제 정보를 불러오지 못했습니다');
  if (!q.addWon(-NOTE_WON, { requireSave: true })) return problem(head, q.state?.won >= NOTE_WON ? undefined : T.poor);
  // The wallet and visit history are separate saves. Until both are
  // written this gift earns neither a receipt nor a response.
  if (!mark(n, 'note')) {
    q.addWon(NOTE_WON);
    return problem(head);
  }
  logSpend('🍊', '귤 한 봉지', NOTE_WON);
  countHelp(g, n.uuid);
  if (PY?.prof?.(n)?.lonely) PY.comfort(n); // 누군가 신경 써 준다는 것만으로도 (모형 추정)
  q.addXp?.(20, 0); g.npc.advClock?.(5);
  card(head + `<p class="r" translate="no">${esc(/아파트/.test(n.housing_type || '') ? tl(T.notedApt, n.displayName) : L(T.noted))}</p><div class="w">-${L('{0}원').replace('{0}', '3,000')} +20 XP</div>`);
}

// 문을 연 사람이 집 앞에 나와 플레이어를 보고 선다 (npc.js 손님 목록, public/npc 손님 규칙: 집 안이나 가게 안이면 그리지 않고, 남의 목록은 지우지 않는다).
//   자리는 집 쪽 건물 벽 앞 (실제 현관 자리는 자료에 없어 단순화, 벽을 못 찾으면 플레이어 앞 1.6 m). 20초 지나거나 플레이어가 12 m 넘게 떠나면 들어간다
function atDoor(g, n) {
  const N = g.npc, P = g.st?.pos; if (!N || !P || g.home?.room || N.guestOnly || N.guests?.length) return;
  const h = xz(n.anchors.home.lat, n.anchors.home.lon); let dx = h[0] - P.x, dz = h[1] - P.z, l = Math.hypot(dx, dz);
  if (l < 2) { const y = g.st.camYaw || 0; dx = -Math.sin(y); dz = -Math.cos(y); l = 1; }
  // 집 쪽으로 0.5 m씩 가며 건물 벽(지붕 높이가 땅보다 2 m 넘게 높은 곳)을 찾아 그 앞 0.7 m에 세운다. 벽이 12 m 안에 없으면 플레이어 앞 1.6 m
  let r = 1.6; for (let t = 1; t <= Math.min(12, l); t += 0.5) { const sx = P.x + dx / l * t, sz = P.z + dz / l * t; if ((g.surfaceAt?.(sx, sz) ?? 0) - (g.heightAt?.(sx, sz) ?? 0) > 2) { r = Math.max(1.2, t - 0.7); break; } }
  const x = P.x + dx / l * r, z = P.z + dz / l * r, q = { npc: n, id: n.uuid, x, z, y: g.heightAt?.(x, z) ?? P.y, yaw: Math.atan2(P.x - x, P.z - z), mode: 'stand', p: 0 };
  const list = [q]; N.guests = list;
  const t0 = performance.now(), tm = setInterval(() => {
    const p = g.st?.pos; if (N.guests !== list) return clearInterval(tm);
    if (!p || performance.now() - t0 > 20000 || Math.hypot(p.x - x, p.z - z) > 12) { clearInterval(tm); if (N.guests === list && !g.home?.room && !N.guestOnly) N.guests = []; }
  }, 500);
}

/** 어제까지 도운 사람 (최근 순, 5명까지) */
export function backList(s, day) { return Object.entries(s.b || {}).filter(([u, v]) => v?.[1] && v[1] < day && !u.includes(':')).sort((a, b) => (b[1][1] > a[1][1]) - (b[1][1] < a[1][1])).slice(0, 5).map(([u]) => u); }
/** 그 사람이 있는 곳으로 안내한다 (다시 온 날 카드 god/day.js) */
export async function seekAgain(g, npc, n) {
  const ph = await g.phone?.().catch(() => null), O = g.manifest?.origin; if (!ph || !O) return;
  const ag = npc.active?.find(a => a.npc?.uuid === n.uuid), w = npc.whereNow?.(n), at = (la, lo) => ({ name: n.displayName, x: (lo - O.lon) * O.kx, z: -(la - O.lat) * O.kz });
  if (ag) return ph.setNav({ live: 1, name: n.displayName, get x() { return ag.x; }, get z() { return ag.z; }, present: () => npc.active.includes(ag), near: () => npc.canMeet?.(ag) ?? true });
  if (w && !w.home) return ph.setNav(at(w.lat, w.lon));
  const hm = n.anchors?.home; if (!hm) return; ph.setNav(at(hm.lat, hm.lon)); arm(n);
}

// 하루 목표(wishes.json goal명): 집 찾아가기(문이 열렸거나 쪽지를 남김)도 소원처럼 '오늘 도운 사람'에 센다. 채우면 연속 일수 보너스 (wish.js와 같은 규칙)
let WJ = null;
export async function countHelp(g, uuid) {
  // Count on the day of the visit, even if the goals finish loading
  // after midnight. A wish and a visit can help the same person.
  const s = god().s, dy = kday();
  if (uuid && s.w?.[uuid] === dy) return;
  const wd = s.wd ||= {}, total = wd[dy] = (wd[dy] || 0) + 1;
  for (const k of Object.keys(wd)) if (k < dy) delete wd[k];
  globalThis.__koopOwn?.count('help');
  god().sv();
  WJ ||= await fetch(U('data/god/wishes.json')).then(r => r.json()).catch(() => null);
  if (!WJ || s !== god().s) return;
  if (total === WJ.goal && !(s.ws?.d >= dy)) {
    const ws = s.ws ||= { d: '', n: 0 };
    ws.n = nextStreak(ws.d, ws.n, dy); ws.d = dy; const gx = WJ.goalXp * Math.min(ws.n, 5);
    g.ensureQuests?.().then(q => q.addXp?.(gx, WJ.goalWon), () => {});
    setTimeout(() => g.toast?.(`🎉 ${L(WJ.ui.goal).replace('{s}', ws.n).replace('{x}', gx).replace('{w}', WJ.goalWon.toLocaleString())}`), 2500);
    god().sv();
  } else if (total < WJ.goal) setTimeout(() => {
    if (kday() === dy && wd[dy] === total)
      g.toast?.(`🙏 ${L('오늘 도운 사람 {0}/{1}명').replace('{0}', total).replace('{1}', WJ.goal)}`);
  }, 2500);
}

// 인연(같은 사람을 다른 날 세 번 도움)이 생긴 순간: 소원과 같은 문구로 알리고 공유를 권한다
async function bondUp(g, n) {
  WJ ||= await fetch(U('data/god/wishes.json')).then(r => r.json()).catch(() => null); if (!WJ?.ui?.bondUp) return;
  setTimeout(() => g.toast?.(`🤝 ${L(WJ.ui.bondUp.replace('{n}', '{0}')).replace('{0}', L(n.displayName))}`), 5000);
}
