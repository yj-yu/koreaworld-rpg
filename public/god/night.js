// 하루 일기 (Vite 번들 밖 모듈): 깃든 사람의 시계가 밤 10시를 넘기면 그 사람 말투로 오늘 하루를 한 장에 적는다.
//   오늘 들어준 소원, 찾아간 집, 나의 생활 일기(life.js 기분 효과), 마음이 어떻게 바뀌었는지, 내일 첫 일정.
//   하루 한 번, 사람마다 (s.nd). 단추: 이 하루 공유(공유 카드에 첫 줄), 내일 도울 사람 찾기(마음 보기와 큰 지도), 닫기.
//   비평: 하루 고리(소원, 집 찾아가기)가 끝나는 자리가 없어서 밤이 와도 아무 일 없이 흘렀다. 끝맺는 한 장이 있어야 내일 다시 올 마음이 생긴다.
//   약점: 일기 문장은 사실(기록)을 이어 붙인 것이고, 마음 변화는 모형 추정(npc/psyche.js)이다.
const D = globalThis.document, U = p => new URL(p, D?.baseURI || 'http://x/').href;
const G = () => globalThis.__game, god = () => globalThis.__god || { s: {}, sv() {} };
const L = s => globalThis.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
import { kday as gday } from '../lib/streak.js';
export const kday = () => gday(); // 31차: 게임 날짜 (lib/game-day.js, 시계를 밤에서 아침으로 넘기면 다음 날)
/** 밤 일기를 쓸 시각: 22시부터 새벽 4시 전까지 (그 사람 시계) */
export const isNight = h => h >= 22 || h < 4;

export const T = {
  kick: '🌙 {0}의 일기',
  wish: '바라던 일 하나를 했다. {0}',
  open: '{0} 씨 집에 들러 이야기를 나눴다.',
  note: '{0} 씨 문 앞에 쪽지를 두고 왔다.',
  intercom: '{0} 씨한테 인터폰으로 안부만 물었다.',
  eased: '아침보다 마음이 조금 가볍다.',
  still: '마음은 아직 무겁다.',
  still2: '기분은 괜찮았는데, 마음 한쪽은 아직 무겁다.',
  tom: '내일은 {0}.',
  e1: '오늘은 좀 괜찮은 하루였다.',
  e2: '바라던 걸 하나는 했다. 그거면 됐다.',
  e3: '오늘도 버거웠다. 내일은 조금 나을까.',
  e4: '별일 없는 하루. 그래도 나쁘지 않았다.',
  e5: '누군가에게 조금은 힘이 됐으면 좋겠다.',
  e6: '내일은 마음도 좀 가벼웠으면.',
  share: '공유하기',
  next: '내일 도울 사람',
  bye: '잘 자요',
  book: '📔 일기장',
  last: '지난 일기, {0}:',
  older: '이전 일기',
  none: '아직 쓴 일기가 없어요. 깃든 사람의 밤 10시가 지나면 한 장씩 쌓여요.',
};

/** 일기 줄 만들기 (순수 함수, tests/night.mjs).
 *  c: { uuid, dy, s(god 상태), sit0, sit, need(Set), mood(나의 생활 기분 점수), log([[시각, 글]]), tom([시각, 일정 이름] 내일 첫 일정), name(u) } */
export function diary(c) {
  const s = c.s || {}, out = [];
  const wished = s.w?.[c.uuid] === c.dy, tr = s.t?.[c.uuid];
  if (wished && tr?.[0] === c.dy && tr[1]) out.push(['wish', tr[1]]);
  // 오늘 이 몸으로 찾아간 집 (s.vt[u] = [날짜, 결과, 그때 몸]). 다른 몸으로 간 집은 이 사람 일기에 없다
  for (const [u, v] of Object.entries(s.vt || {})) {
    if (v?.[0] !== c.dy || (v[2] && v[2] !== c.uuid) || out.length >= 3) continue;
    const nm = c.name?.(u); if (nm && T[v[1]]) out.push([v[1], nm]);
  }
  // 나의 생활 일기: 맨 앞의 깃듦 기록은 빼고 최근 것부터, 같은 글은 한 번
  const seen = new Set();
  for (const [, t] of [...(c.log || [])].reverse()) {
    if (out.length >= 4) break;
    if (!t || seen.has(t) || /깃들|possess/i.test(t)) continue; seen.add(t); out.push(['log', t]);
  }
  // 그날 기분(나의 생활 c.mood, 욕구로 정해지는 순간 기분)과 마음(psyche, 오래 가는 상태)은 엇갈릴 수 있다: 그대로 적는다
  const was = c.need?.has(c.sit0), now = c.need?.has(c.sit), fine = c.mood >= 60;
  const mind = was && !now ? 'eased' : now ? (fine ? 'still2' : 'still') : '';
  const helped = out.some(l => l[0] === 'open' || l[0] === 'note' || l[0] === 'intercom');
  const end = wished ? (now ? 'e2' : 'e1') : now ? (helped ? 'e5' : fine ? 'e6' : 'e3') : mind === 'eased' ? 'e1' : helped ? 'e5' : 'e4';
  return { lines: out, mind, end, tom: c.tom || null };
}

// 생활 일기 글은 '😋 맛있는 한 끼'처럼 그림 글자가 앞에 붙는다: 글만 번역
const lg = v => { const m = /^([^\s가-힣]+)\s(.+)$/u.exec(v); return m ? `${m[1]} ${L(m[2])}` : L(v); };
const line = ([k, v]) => k === 'log' ? lg(v) : k === 'wish' ? L(T.wish).replace('{0}', L(v)) : L(T[k]).replace('{0}', L(v));
let shownFor = '';
/** vignette.js가 15초마다 부른다. n: 깃든 시민, sit0: 깃들 때 마음, tomorrow: 내일 첫 일정 글 */
export async function check(n, sit0, tomorrow) {
  const g = G(), s = god().s, dy = kday(), h = g?.clockH?.();
  if (!n?.uuid || !(h >= 0) || !isNight(h) || s.nd?.[n.uuid] === dy || shownFor === n.uuid + dy) return;
  if (D.hidden || D.querySelector('#god-vg, #koop-bd, #koop-me.on, #god-dn, #ui-coach.open, #ui-menu.open, body.map-open, body.photo-mode, #ph.on') || D.body.classList.contains('ui-modal')) return;
  shownFor = n.uuid + dy;
  const [V, PY, H, npc] = await Promise.all([import(U('god/visit.js')), import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null), import(U('god/heart.js')), g.ensureNpc?.()]).catch(() => []);
  if (!V || g.npc?.life?.n !== n) { shownFor = ''; return; }
  let sit = ''; try { sit = PY?.state(n)?.t?.sit || ''; } catch {}
  const d = diary({ uuid: n.uuid, dy, s, sit0, sit, need: H.NEED, log: g.life?.state?.log, mood: g.life?.mood?.()?.score, tom: tomorrow, name: u => npc?.who?.(u)?.displayName });
  const nm = L(n.displayName);
  const li = d.lines.map(line);
  if (d.mind) li.push(L(T[d.mind]));
  let html = `<div class="k" translate="no">${esc(L(T.kick).replace('{0}', nm))}</div><div class="t" translate="no">${li.map(x => `<div>- ${esc(x)}</div>`).join('')}</div><p class="r" translate="no">${esc(L(T[d.end]))}</p>`;
  if (d.tom) html += `<div class="m" translate="no">${esc(L(T.tom).replace('{0}', `${d.tom[0]} ${L(d.tom[1])}`))}</div>`;
  const hk = globalThis.__koopDay?.hook?.(n.uuid); if (hk) html += `<div class="m" translate="no">📖 ${esc(hk)}</div>`; // 이어지는 이야기의 내일 (god/day.js)
  const ch = [
    { t: '📸 ' + L(T.share), go: () => g.ensureUi?.().then(u => u.share?.(`${L(T.kick).replace('{0}', nm)}: ${L(T[d.end])}`)) },
    { t: '💗 ' + L(T.next), go: () => { if (!H.state().on) globalThis.__heart?.(); setTimeout(() => g.map && !g.map.bigOpen && g.map.toggleBig(g.st), 2500); } },
  ];
  const el = await V.sideCard(html, ch, i => Promise.resolve(ch[i]?.go()).catch(e => console.warn('[night]', e)), T.bye);
  // 폰에서는 카드가 세 줄 높이로 접혀서 단추 셋이 잘렸다: 두 단추는 한 줄에, 닫기는 그 옆에
  if (el) { el.classList.add('nt'); if (!D.getElementById('god-nt-css')) { const st = D.createElement('style'); st.id = 'god-nt-css'; st.textContent = '#god-vg.nt .c{grid-template-columns:1fr 1fr auto}#god-vg.nt .c kbd{display:none}#god-vg.nt .t div{margin:1px 0}'; D.head.appendChild(st); } }
  // 정말 보였으면 오늘은 끝 (가려졌으면 다음 15초에 다시)
  await new Promise(r => setTimeout(r, 1500));
  if (el?.isConnected && el.getClientRects().length && !D.querySelector('#koop-bd, #ui-menu.open, body.map-open')) { const nd = s.nd ||= {}; nd[n.uuid] = dy; const dl = s.dl ||= []; dl.push([dy, n.displayName, d.end, d.lines.slice(0, 2)]); if (dl.length > 20) dl.shift(); for (const k of Object.keys(nd)) if (nd[k] !== dy) delete nd[k]; god().sv(); }
  else { el?.remove(); shownFor = ''; }
}

/** 일기장 (권능 메뉴 단추): 지금까지 깃든 사람들의 밤 일기, 4장씩 (폰 카드 높이). pg: 몇 번째 묶음 (0 = 최근) */
export async function book(pg = 0) {
  const s = god().s, all = s.dl || [], end = all.length - pg * 4, dl = all.slice(Math.max(0, end - 4), Math.max(0, end)).reverse(), V = await import(U('god/visit.js'));
  const html = `<div class="k">${esc(L(T.book))} ${all.length}</div>` + (dl.length ? dl.map(([dy, nm, e, ls]) => `<div class="t" translate="no"><b>${esc(dy.slice(5).replace('-', '/'))} ${esc(L(nm))}</b>${(ls || []).map(x => `<div>- ${esc(line(x))}</div>`).join('')}<div class="m">${esc(L(T[e] || ''))}</div></div>`).join('') : `<p class="t">${esc(L(T.none))}</p>`);
  const more = end - 4 > 0, ch = more ? [{ t: '◀ ' + L(T.older) }] : [];
  const el = await V.sideCard(html, ch, () => setTimeout(() => book(pg + 1), 350), '닫기'); el?.classList.add('nt');
}
