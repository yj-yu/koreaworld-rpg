// 시작 화면 '오늘 누구에게 깃들까' (번들 밖, index.html이 첫 묶음과 함께 불러온다).
// 첫 시작은 원래 랜덤 시민 한 명에게 깃드는 것이다. 여기서는 그 고르기를 놀이로 만든다.
//   🎲 다시 뽑기: 전국 인구 표본에서 고르게 뽑은 시민 6명의 얼굴. 고른 사람은 아래에 짧은 소개가 나온다 (who-deck.js)
//   🕘 이전 인물: 전에 깃들었던 사람. 떠난 자리와 시각에서 이어서 산다
//   💭 마음 힘든 사람: 마음 모형(public/npc/psyche.js)이 오늘 외롭거나 지친 사람으로 보는 시민만
//   🔍 전국: 지역별로 이름, 직업, 취미, 나이를 검색한다.
//   🪞 나와 닮은 사람: 성격 추정(public/god/me.js stats)이 있을 때만, 성격 5요인이 가까운 시민
//   ✨ 내 이름으로: 새 시민을 이 기기에 등록하고 그 사람에게 깃든다
// 고르면 index.html의 bs 객체를 바꾼다. main.js가 그 객체를 npc-spawn.js에 넘기고, npc-spawn.js가 그 사람의 일과 자리로 옮긴다.
// 얼굴은 게임 속 그 시민과 같은 얼굴을 미리 찍은 사진이다 (scripts/build-who-deck.mjs). 기분은 모형 추정이다. 비 오는 날 보정은 시작 전이라 넣지 않는다.
import { cleanName, newId, RECORDS } from './named-citizen.js';
import { nextPack, moment, past, resume, faceUrl } from './who-deck.js';
const D = document, U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const AK = {
  commute_transit: '출퇴근길', work_focus: '일하는 중', lunch_local: '점심 먹으러', breakfast_local: '아침 먹으러', dinner_local: '저녁 먹으러', park_leisure: '동네 산책', social_chat: '이웃 만나러',
  errand_shop: '장보기, 볼일', cafe_break: '카페에서 쉬기', dog_walk: '반려견 산책', exercise_run: '운동하러', hike: '등산 가는 길', home_rest: '집에서 쉬는 중',
};
const HARD = { lonely: '외로움', busy: '시간에 쫓김', low: '지침' }, hardOf = s => HARD[s] || (/^st_/.test(s) ? '스트레스' : '');
const NK = 'seoulworld-rpg.who.v1'; // 지난번 고른 방법과 내 이름
const CSS = `#ld-who{width:100%;max-width:100%;display:flex;flex-direction:column;gap:8px;font-size:12px;color:var(--ink-2,#cbd5e1)}
#ld-who .wh-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}#ld-who .wh-hd b{color:#fff;font-size:13px;font-weight:800}
#ld-who button{all:unset;cursor:pointer;box-sizing:border-box}#ld-who .wh-t{display:flex;gap:6px;flex-wrap:wrap}
#ld-who .wh-t button,#ld-who .wh-hd button{padding:3px 9px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff22;font-size:11px;font-weight:700;color:#e2e8f0;white-space:nowrap}
#ld-who .wh-t button:hover,#ld-who .wh-hd button:hover{background:#ffffff2a;color:#fff}#ld-who .wh-t button.on{background:#f8fafc;color:#0b0f16}
#ld-who .wh-cs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;scroll-snap-type:x proximity;padding:1px}
#ld-who .wh-c{flex:0 0 calc((100% - 30px)/6);min-width:0;scroll-snap-align:start;border-radius:10px;overflow:hidden;background:#ffffff0d;border:1px solid #ffffff1c;text-align:center;transition:background .14s,border-color .14s}
#ld-who .wh-c:hover{background:#ffffff1a}#ld-who .wh-c.on{border-color:#f2c078;background:#f2c07826;box-shadow:0 0 0 1px #f2c078}
#ld-who .wh-f{position:relative;display:block;aspect-ratio:4/5;overflow:hidden;background:#b9c1c6 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 80 100' fill='%238796a3'%3E%3Ccircle cx='40' cy='40' r='18'/%3E%3Cpath d='M4 100Q6 65 40 65T76 100Z'/%3E%3C/svg%3E") center/cover}
#ld-who .wh-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}#ld-who .wh-f i{position:absolute;top:2px;right:3px;font-style:normal;font-size:13px;line-height:1.2;filter:drop-shadow(0 0 2px #0008)}
#ld-who .wh-c .n{display:block;padding:3px 3px 0;color:#fff;font-weight:700;font-size:11.5px;line-height:1.3;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ld-who:lang(en) .wh-c .n{white-space:normal;height:calc(2.6em + 3px);font-size:10.5px}
#ld-who .wh-c .s{display:block;padding:0 3px 4px;color:#a3acba;font-size:10.5px;line-height:1.25;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#ld-who .wh-p{display:flex;gap:11px;align-items:center;min-height:90px;padding:7px 10px 7px 7px;border-radius:12px;background:#ffffff0d;border:1px solid #ffffff1c}
#ld-who .wh-p .wh-f{flex:none;width:60px;border-radius:8px}#ld-who .wh-p>div{min-width:0;display:flex;flex-direction:column;gap:2px;line-height:1.35;overflow-wrap:anywhere}
#ld-who .wh-p b{color:#fff;font-size:15px;margin-right:6px}#ld-who .wh-p .o{color:#e2e8f0}#ld-who .wh-p .w{color:#a3acba}#ld-who .wh-p .h{color:#fca5a5;font-weight:700;margin-left:6px}
#ld-who .wh-me{border-color:#f2c078;background:#f2c07818;color:#fde68a}
#ld-who .wh-in{display:flex;gap:6px}#ld-who .wh-in input{flex:1;min-width:0;padding:6px 10px;border-radius:8px;border:1px solid #ffffff2a;background:#0b0f16cc;color:#fff;font:600 13px system-ui,sans-serif;outline:none}
#ld-who .wh-in input:focus{border-color:#f2c078}#ld-who .wh-in button{padding:6px 12px;border-radius:8px;background:#f8fafc;color:#0b0f16;font-weight:800;font-size:12px}
#ld-who .wh-e{padding:16px 4px;color:#94a3b8}#ld-who [hidden]{display:none!important}
@media (min-width:650px) and (max-height:570px){#ld-who{gap:5px}#ld-who .wh-c .wh-f{aspect-ratio:1/1}#ld-who .wh-c .s,#ld-who .wh-p .wh-f{display:none}#ld-who .wh-p{min-height:0;padding:5px 10px}#ld-who .wh-p>div{display:block}#ld-who .wh-p>div>span:not(:last-child)::after{content:' '}#ld-who:lang(en) .wh-c .n{white-space:nowrap;height:auto}}`;

const SHOW = 6, js = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const kstHour = () => ((Date.now() + 324e5) % 864e5) / 36e5, female = n => +/여/.test(n.sex);
const person = n => ({ u: n.uuid, nm: n.displayName, a: n.age, s: female(n), o: n.occupation, p: n.region || n.anchors?.home?.label || n.districtShort || '' });

// 이름과 나이를 적어 두기 전에 깃들었던 사람 (body.v1, cont.v1에 id만 있다). 자리를 모르면 집에서 지금 시각으로 돌아간다
async function forgotten(known) {
  const by = js('seoulworld-rpg.body.v1')?.by || {}, ids = [...new Set([...known.filter(p => p.a == null).map(p => p.u), ...Object.keys(by).filter(u => u !== 'me' && !known.some(p => p.u === u))])], out = [];
  if (!ids.length) return out;
  const roster = ids.some(u => !/^(census|national|kr):/.test(u)) ? (await fetch(U('data/npc/seoul-citizens.json')).then(r => r.json())).citizens : [];
  for (const u of ids) try {
    const row = known.find(p => p.u === u); let n;
    if (u.startsWith('census:')) n = row?.cell && await import('./census-return.js').then(m => m.restoreCensus(u, { u, cell: row.cell, h: row.h }));
    else if (u.startsWith('national:')) n = await import('./national-citizens.js').then(m => m.directory()).then(d => d.resolve(u));
    else if (u.startsWith('local:')) {
      const mine = js(RECORDS)?.find?.(r => r?.id === u), base = mine && roster.find(c => c.uuid === mine.pattern);
      n = base && { ...base, uuid: u, displayName: cleanName(mine.name), sex: mine.profile?.body === 'f' ? '여자' : mine.profile?.body === 'm' ? '남자' : base.sex };
    } else n = roster.find(c => c.uuid === u);
    if (!n) continue;
    const { lat, lon } = n.anchors.home, t = row?.t || by[u]?.t || 0;
    out.push({ deck: +!u.includes(':'), ...person(n), ...row, a: n.age, s: female(n), o: n.occupation, p: person(n).p, t, ...(row ? {} : { point: { u, nm: n.displayName, lat, lon, hd: 0, stn: '', h: kstHour(), d: 0, bi: 0, cont: 0, pl: '' } }) });
  } catch (e) { console.warn('[citizen]', e); }
  return out;
}

export function mount() {
  const api = window.__ldWho, info = D.querySelector('#loading .ld-info'), anchor = D.querySelector('#loading .ld-pick');
  if (!api || !info || !anchor || D.getElementById('ld-who') || D.getElementById('loading')?.style.display === 'none') return;
  let S = {}; try { S = JSON.parse(localStorage.getItem(NK) || '{}') || {}; } catch {}
  const sv = () => { try { localStorage.setItem(NK, JSON.stringify(S)); } catch {} };
  let before = past(), queue = (api.pack || []).slice(), shown = [], mode = 're', self = false, continuing = false, turn = 0, psyche = null;

  // 오늘 기분 (모형 추정): psyche.js와 psyche.json을 받아 게임 속과 같은 식으로 계산
  const moodP = Promise.all([import(U('npc/psyche.js')), fetch(U('data/npc/psyche.json')).then(r => r.json())])
    .then(([M, PJ]) => { psyche = { M, PJ, mt: M.mount(PJ), day: M.kday(), wk: M.isRestDay() }; }).catch(() => {}); // 토, 일, 공휴일 (KST)
  const feel = c => {
    if (!psyche || !c.d || c.b5) return c;
    const { M, PJ, mt, day, wk } = psyche, [fz, emp, inc, workH, commH, ties] = c.d, id = M.hashStr(c.u);
    const p = M.profile(PJ, { id, age: c.a, sx: c.s, emp: !!emp, fz, inc, workH, commH, ties }), t = M.today(PJ, p, id, { day, weekend: wk, ...mt.rel({ uuid: c.u }) });
    c.em = t.emoji; c.hard = hardOf(t.sit); c.b5 = M.bigFive(PJ, id, c.a, c.s); return c;
  };

  const s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s);
  const el = D.createElement('div'); el.id = 'ld-who';
  const b5n = (() => { const b = window.__god?.s?.b; return b ? Object.keys(b.it || {}).length + (b.sjt || []).length : 0; })();
  const lived = before.length || Object.keys(js('seoulworld-rpg.body.v1')?.by || {}).some(u => u !== 'me');
  el.innerHTML = `<div class="wh-hd"><b>오늘 누구에게 깃들까요?</b><button type="button" data-a="re">🎲 다시 뽑기</button></div>
<div class="wh-cs" role="listbox" aria-label="깃들 시민"></div><div class="wh-p" aria-live="polite"></div>
<div class="wh-in" hidden><input type="text" maxlength="20" autocomplete="off" spellcheck="false"><button type="button" data-a="ok" hidden>시작</button></div>
<div class="wh-t">${lived ? '<button type="button" data-a="past">🕘 이전 인물</button>' : ''}<button type="button" data-a="sad">💭 마음 힘든 사람</button>${b5n >= 4 ? '<button type="button" data-a="like">🪞 나와 닮은 사람</button>' : ''}<button type="button" data-a="national">🔍 <span>전국</span></button><button type="button" data-a="me">✨ 내 이름으로</button></div>`;
  info.insertBefore(el, anchor);
  const cs = el.querySelector('.wh-cs'), prof = el.querySelector('.wh-p'), inW = el.querySelector('.wh-in'), inp = inW.querySelector('input'), okB = inW.querySelector('button');

  // 영어 모드: 묶음에는 영어 직업과 동네가 들어 있다. 나머지는 사전과 로마자 (translate="no"라 화면 번역기가 손대지 않으니 여기서 바꾼다)
  const en = () => !!window.__i18n?.on, T = x => window.__i18n?.tr?.(x) ?? x, PL = x => window.__i18n?.place?.(x) ?? x;
  const current = c => api.bs.u === c.u && !self && !window.__spawnPick;
  const face = (c, mood = true) => { const src = c.img || (c.deck === 0 ? '' : faceUrl(c.u)); return `<span class="wh-f">${src ? `<img src="${esc(src)}" width="120" height="150" alt="" decoding="async">` : ''}${mood ? '<i></i>' : ''}</span>`; };
  const ago = t => { const m = Math.max(0, Date.now() - t) / 6e4; return m < 1 ? '방금 전' : m < 60 ? Math.floor(m) + '분 전' : m < 1440 ? Math.floor(m / 60) + '시간 전' : Math.floor(m / 1440) + '일 전'; };
  const tile = c => `<button type="button" class="wh-c${current(c) ? ' on' : ''}" role="option" aria-selected="${current(c)}" data-u="${esc(c.u)}">${face(c)}<span class="n" data-pn>${esc(c.nm)}</span><span class="s">${mode === 'past' && c.t ? ago(c.t) : c.a == null ? '' : c.a + '세'}</span></button>`;
  const about = c => {
    const m = current(c) ? api.bs : null, act = m?.act, h = m?.h, job = /^무직$|^$/.test(c.o || '') ? '' : en() && c.oe || T(c.o), home = en() && c.pe || PL(c.p || '');
    const doing = m?.cont ? '여기서 이어서 살아요' : AK[act === 'lunch_local' && h < 10 ? 'breakfast_local' : act === 'lunch_local' && h >= 16 ? 'dinner_local' : act] || '';
    return face(c, false) + '<div>'
      + `<span><b data-pn>${esc(c.nm)}</b>${c.a == null ? '' : `<span>${c.a}세</span> <span>${c.s ? '여성' : '남성'}</span>`}</span>`
      + (c.a == null ? '' : `<span class="o"${job ? ' translate="no"' : ''}>${job ? esc(job) : '동네 주민'}</span>`)
      + `<span class="w"><span translate="no">${esc(home)}</span>${c.f ? `, <span>${c.f === 1 ? '혼자 살아요' : c.f + '인 가구'}</span>` : ''}</span>`
      + `<span class="w">${h == null ? '' : `<span>${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}</span> <span>${esc(doing)}</span>`}${c.hard ? `<span class="h">💭 <span>${esc(c.hard)}</span></span>` : ''}</span></div>`;
  };
  // 얼굴 줄은 사람이 바뀔 때만 다시 만든다. 고를 때마다 사진이 깜박이지 않게 한다
  let drawn = '';
  const paint = () => {
    shown.forEach(feel);
    const key = JSON.stringify([mode === 'past', en(), shown.map(c => [c.u, c.a])]);
    if (key !== drawn) { drawn = key; const at = cs.scrollLeft; cs.innerHTML = shown.length ? shown.map(tile).join('') : '<div class="wh-e">찾는 시민이 없습니다</div>'; cs.scrollLeft = at; }
    for (const b of cs.querySelectorAll('.wh-c')) { const c = shown.find(p => p.u === b.dataset.u), on = !!c && current(c), i = b.querySelector('i'); i.textContent = c?.em || ''; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }
    cs.hidden = self;
    const c = shown.find(current);
    prof.classList.toggle('wh-me', self); prof.hidden = !self && !c;
    prof.innerHTML = self ? `<div><span><b>✨ <span translate="no">${esc(S.n)}</span></b></span><span>${continuing ? '저장한 시민으로 이어합니다.' : '새 시민으로 시작합니다. 이 기기에만 저장됩니다.'}</span></div>` : c ? about(c) : '';
    for (const b of el.querySelectorAll('.wh-t button')) b.classList.toggle('on', b.dataset.a === mode);
  };
  // 사진을 받지 못하면 빈 사람 그림이 보인다
  el.addEventListener('error', e => { if (e.target.tagName === 'IMG') e.target.remove(); }, true);

  const cancelName = () => { if (mode === 'me') { mode = 're'; input(false); } };
  const choose = (c, quiet) => {
    cancelName();
    self = false; S.self = 0; sv();
    if (!current(c)) api.pick({ ...(c.point || (c.t ? resume(c) : moment(c))), who: { a: c.a, s: c.s, o: c.o, p: c.p, ...(c.oe && { oe: c.oe, pe: c.pe }), ...(c.f && { f: c.f }), ...(c.img || c.deck === 0 ? {} : { deck: 1 }) } });
    paint();
    // 직접 고르면 공용 모델부터 준비한다. 실제 빙의는 시작 버튼에서만 한다.
    if (!quiet) window.__game?.ensureNpc?.()?.catch?.(e => console.warn('[citizen]', e));
  };
  const show = (list, first = list[0]) => { shown = list; self = false; if (first) choose(first, true); else paint(); cs.scrollLeft = 0; };
  const failed = e => { console.warn('[citizen]', e); drawn = ''; cs.hidden = false; cs.innerHTML = '<div class="wh-e">잠시 후 다시 시도해 주세요.</div>'; };
  // 묶음을 넘겨 가며 조건에 맞는 사람을 모은다
  const gather = async (want, most, fits) => { const out = []; for (let i = 0; i < most && out.length < want; i++) out.push(...(await nextPack()).filter(fits)); return out; };
  const go = async (m, work) => { mode = m; self = false; const my = ++turn; for (const b of el.querySelectorAll('.wh-t button')) b.classList.toggle('on', b.dataset.a === m); try { const list = await work(); if (my === turn && !D.getElementById('start')?.disabled) show(list); } catch (e) { if (my === turn) failed(e); } };
  const draw = () => go('re', async () => { if (queue.length < SHOW) queue.push(...await nextPack()); return queue.splice(0, SHOW); });
  // 26차 비평: '마음 힘든 사람' 후보에 웃는 얼굴(🙂, 😄)이 섞였다. 힘든 처지이면서 오늘 기분도 가라앉은 사람을 먼저, 모자라면 힘든 처지인 사람으로 채운다
  const sad = () => go('sad', async () => { await moodP; const low = c => feel(c).hard && /😞|😐/u.test(c.em || ''); const l = await gather(SHOW, 12, low); if (l.length < SHOW) l.push(...(await gather(SHOW, 4, c => feel(c).hard)).filter(c => !l.some(x => x.u === c.u))); return l.slice(0, SHOW); });
  const like = () => go('like', async () => {
    const mu = (await import(U('god/me.js')).then(m => m.stats()).catch(() => null))?.est?.mu; await moodP;
    const all = (await gather(96, 8, feel)), dist = c => c.b5.reduce((a, v, i) => a + (v - mu[i]) ** 2, 0);
    return (mu && all[0]?.b5 ? all.sort((a, b) => dist(a) - dist(b)) : all).slice(0, SHOW);
  });
  let recalled = null;
  const recall = () => (recalled ||= forgotten(before).then(old => { before = [...before.filter(p => !old.some(o => o.u === p.u)), ...old].sort((a, b) => b.t - a.t); }).catch(e => { recalled = null; console.warn('[citizen]', e); }));
  const lately = () => go('past', async () => { await recall(); return before; });
  api.draw = draw; // 둘째 단추 '새 사람 선택'
  const input = (on, ph, val, ok) => { inW.hidden = !on; inp.placeholder = ph || ''; inp.value = val || ''; okB.hidden = !ok; if (on) setTimeout(() => inp.focus(), 0); };

  el.addEventListener('click', e => {
    const c = e.target.closest('.wh-c'); if (c) { const x = shown.find(p => p.u === c.dataset.u); if (x) choose(x); return; }
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'ok') return setSelf();
    if (a !== 'me' && a !== 'national') input(false);
    if (a === 're') void draw();
    else if (a === 'sad') void sad();
    else if (a === 'like') void like();
    else if (a === 'past') void lately();
    else if (a === 'national') {
      import('./citizen-picker.js').then(m => m.pickCitizen((n, point) => {
        if (D.getElementById('start')?.disabled) return;
        input(false); turn++; mode = 'national';
        const known = queue.concat(shown).find(p => p.u === n.uuid && p.oe);
        show([known || { ...person(n), deck: 0, point }]);
      })).catch(() => { drawn = ''; cs.textContent = '선택한 시민의 일과를 불러오지 못했어요.'; });
    }
    else if (a === 'me') { turn++; mode = 'me'; input(true, '내 이름 (12자까지)', S.n || '', true); for (const b of el.querySelectorAll('.wh-t button')) b.classList.toggle('on', b.dataset.a === 'me'); }
  });
  const setSelf = (resume = false) => {
    const n = cleanName(inp.value); if (!n) return inp.focus();
    continuing = resume && !!S.id;
    if (!continuing) S.id = newId();
    S.n = n; S.self = 1; self = true; turn++; mode = 'me'; input(false); api.self();
    paint();
  };
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (!e.isComposing && e.key === 'Enter') { e.preventDefault(); mode === 'me' ? setSelf() : D.getElementById('start')?.click(); } });
  // 지도에서 다른 곳을 고르면 카드 선택만 풀어 보인다 (그곳에서 내 모습으로 시작)
  addEventListener('ld:pick', e => {
    if (e.detail.def) {
      cancelName();
      if (self) { self = false; S.self = 0; sv(); }
    }
    if (!self) paint();
  });
  D.getElementById('ld-last')?.addEventListener('click', () => { self = false; cancelName(); input(false); paint(); });
  // 영어와 한국어를 바꾸면 직업과 동네를 다시 쓴다
  new MutationObserver(paint).observe(D.documentElement, { attributes: true, attributeFilter: ['lang'] });
  // 시작 버튼을 바로 눌러도 main.js가 무작위 빙의를 결정하기 전에 선택을 확정한다.
  D.getElementById('start')?.addEventListener('click', async e => {
    if (mode === 'me' && !inW.hidden) {
      if (!cleanName(inp.value)) { e.stopImmediatePropagation(); inp.focus(); return; }
      setSelf();
    }
    const point = window.__spawnPick;
    if (!self || !point || window.__namedSpawn) return;
    let finish;
    const intent = window.__namedSpawn = { id: S.id, name: S.n, ready: new Promise(done => { finish = done; }) };
    sv();
    const g = window.__game;
    try {
      const [npc, avatar] = await Promise.all([g.ensureNpc(), g.ensureAvatar()]);
      await avatar.ensureReady();
      const { citizen, fresh, saved } = await npc.startNamed(intent, point, avatar.profile);
      if (npc.life?.n !== citizen) return;
      if (!saved) g.toast?.('시민을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
      // 옷장은 로딩 화면이 걷힌 뒤에 연다
      if (fresh) void window.__koopPlay?.then(() => { if (npc.life?.n === citizen && !avatar.wardrobeOpen) avatar.toggleWardrobe(true); });
    } catch (error) {
      console.warn('[named citizen]', error);
      g.toast?.('시민을 저장하지 못했어요. 이 기기의 저장 공간을 확인해 주세요.');
    } finally {
      finish();
      delete window.__namedSpawn;
    }
  }, { capture: true });

  if (api.bs.cont) {
    // 이어서 살 사람이 있으면 이전 인물부터 보인다. 새 묶음은 '다시 뽑기'를 누를 때 받는다
    mode = 'past'; shown = before.length ? before : [api.bs];
    paint();
    if (before.some(p => p.a == null)) void recall().then(() => { if (mode === 'past') { shown = before; paint(); } });
  } else {
    shown = queue.splice(0, SHOW);
    if (S.self && S.n) { inp.value = S.n; setSelf(true); } else paint();
    api.lbl();
  }
  moodP.then(() => psyche && paint());
}
