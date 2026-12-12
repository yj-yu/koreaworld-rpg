// 시작 화면 '오늘 누구에게 깃들까' (번들 밖, index.html이 spawn-pool.json을 받은 뒤 불러온다).
// 첫 시작은 원래 랜덤 시민 한 명에게 깃드는 것이다. 여기서는 그 고르기를 놀이로 만든다.
//   🎲 운명 카드 3장: 지금 서울에서 하루를 사는 시민 3명 (이름, 나이, 직업, 동네, 그 시각에 하는 일, 오늘 기분)
//   💭 마음 힘든 사람: 마음 모형(public/npc/psyche.js)이 오늘 외롭거나 지친 사람으로 보는 시민만
//   🔍 찾기: 이름, 직업, 동네, 나이(35, 30대)
//   🪞 나와 닮은 사람: 성격 추정(public/god/me.js stats)이 있을 때만, 성격 5요인이 가장 가까운 시민
//   ✨ 내 이름으로: 빙의하지 않고 내 캐릭터로 시작, 들어가면 꾸미기 창이 열린다
// 카드를 고르면 index.html의 bs 객체를 바꾼다. main.js가 그 객체를 npc-spawn.js에 넘기고, npc-spawn.js가 그 사람의 역 출구 앞으로 옮긴다.
// 후보는 spawn-pool.json(검사한 역 출구 앞 보도 1.2 km 안에서 낮 일과가 있는 성인)이고, 카드 내용은 data/npc/who-pick.json(scripts/build-who-pick.mjs).
// 기분은 모형 추정이다. 비 오는 날 보정은 시작 전이라 넣지 않는다.
const D = document, U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const AK = {
  commute_transit: '출퇴근길', work_focus: '일하는 중', lunch_local: '점심 먹으러', breakfast_local: '아침 먹으러', dinner_local: '저녁 먹으러', park_leisure: '동네 산책', social_chat: '이웃 만나러',
  errand_shop: '장보기, 볼일', cafe_break: '카페에서 쉬기', dog_walk: '반려견 산책', exercise_run: '운동하러', hike: '등산 가는 길',
};
const HARD = { lonely: '외로움', busy: '시간에 쫓김', low: '지침' }, hardOf = s => HARD[s] || (/^st_/.test(s) ? '스트레스' : '');
const NK = 'seoulworld-rpg.who.v1'; // 지난번 고른 방법과 내 이름
const CSS = `#ld-who{width:100%;max-width:420px;display:flex;flex-direction:column;gap:7px;font-size:12px;color:var(--ink-2,#cbd5e1)}
#ld-who .wh-hd{display:flex;align-items:center;justify-content:space-between;gap:8px}#ld-who .wh-hd b{color:#fff;font-size:13px;font-weight:800}
#ld-who button{all:unset;cursor:pointer;box-sizing:border-box}#ld-who .wh-t{display:flex;gap:6px;flex-wrap:wrap}
#ld-who .wh-t button,#ld-who .wh-hd button{padding:3px 9px;border-radius:999px;background:#ffffff14;border:1px solid #ffffff22;font-size:11px;font-weight:700;color:#e2e8f0;white-space:nowrap}
#ld-who .wh-t button:hover,#ld-who .wh-hd button:hover{background:#ffffff2a;color:#fff}#ld-who .wh-t button.on{background:#f8fafc;color:#0b0f16}
#ld-who .wh-cs{display:flex;gap:6px;overflow-x:auto;scrollbar-width:thin;padding-bottom:2px;min-height:72px}
#ld-who .wh-c{flex:0 0 calc((100% - 12px)/3);min-width:112px;padding:7px 8px;border-radius:10px;background:#ffffff0d;border:1px solid #ffffff1c;display:flex;flex-direction:column;gap:1px;text-align:left;transition:background .14s,border-color .14s}
#ld-who .wh-c:hover{background:#ffffff1a}#ld-who .wh-c.on{border-color:#fbbf24;background:#fbbf2418;box-shadow:0 0 0 1px #fbbf24 inset}
#ld-who .wh-c .a{display:flex;align-items:center;gap:4px;color:#fff;font-weight:800;font-size:13px;min-width:0}#ld-who .wh-c .a i{font-style:normal;font-size:14px;flex:none}#ld-who .wh-c .a>span{font-size:13px}#ld-who .wh-c span{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;font-size:11px}
#ld-who .wh-c .o{color:#cbd5e1}#ld-who .wh-c .w{color:#94a3b8}#ld-who .wh-c .h{color:#fca5a5;font-weight:700}
#ld-who .wh-me{flex:1 1 100%;display:flex;flex-direction:column;justify-content:center;gap:3px;padding:8px 10px;border-radius:10px;border:1px solid #fbbf24;background:#fbbf2418;color:#fde68a;font-size:12px}#ld-who .wh-me b{color:#fff;font-size:14px}
#ld-who .wh-in{display:flex;gap:6px}#ld-who .wh-in input{flex:1;min-width:0;padding:6px 10px;border-radius:8px;border:1px solid #ffffff2a;background:#0b0f16cc;color:#fff;font:600 13px system-ui,sans-serif;outline:none}
#ld-who .wh-in input:focus{border-color:#fbbf24}#ld-who .wh-in button{padding:6px 12px;border-radius:8px;background:#f8fafc;color:#0b0f16;font-weight:800;font-size:12px}
#ld-who .wh-e{padding:16px 4px;color:#94a3b8}#ld-who [hidden]{display:none!important}
@media (max-width:760px){#ld-who{max-width:92vw}#ld-who .wh-hd{justify-content:center}#ld-who .wh-t{justify-content:center}#ld-who .wh-c{min-width:104px}}`;

export async function mount() {
  const api = window.__ldWho, P = window.__spawnPool, info = D.querySelector('#loading .ld-info'), anchor = D.querySelector('#loading .ld-pick');
  if (!api || !P || !info || !anchor || D.getElementById('ld-who')) return;
  const [J, C] = await Promise.all(['data/npc/who-pick.json', 'data/npc/seoul-citizens.json'].map(f => fetch(U(f)).then(r => r.json()))).catch(() => []);
  if (!J || !C || D.getElementById('loading')?.style.display === 'none') return;
  const pool = new Map(P.c.map(c => [c[0], c[1]])), cit = new Map(C.citizens.map(n => [n.uuid, n]));
  const all = J.c.filter(c => pool.has(c[0]) && cit.has(c[0])).map(c => { const n = cit.get(c[0]); return { u: c[0], nm: n.displayName, age: n.age, sx: /여/.test(n.sex) ? 1 : 0, occ: n.occupation, gu: n.districtShort, acts: c[1], d: c[2], bl: pool.get(c[0]) }; });
  if (all.length < 3) return;
  let S = {}; try { S = JSON.parse(localStorage.getItem(NK) || '{}') || {}; } catch {}
  const sv = () => { try { localStorage.setItem(NK, JSON.stringify(S)); } catch {} };

  // 지금 고른 순간: 그 사람의 한 일과 블록 안 한 시각
  const moment = (c, bi) => {
    bi ??= Math.floor(Math.random() * c.bl.length); const b = c.bl[bi], e = P.exits[b[2]];
    return { lat: e[0], lon: e[1], hd: e[2], stn: e[3], u: c.u, h: b[0] + Math.random() * (b[1] - b[0]), d: b[3], bi, nm: c.nm };
  };
  const by = new Map(all.map(c => [c.u, c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  // 오늘 기분 (모형 추정): psyche.js와 psyche.json을 받아 게임 속과 같은 식으로 계산
  let mood = null;
  const moodP = Promise.all([import(U('npc/psyche.js')), fetch(U('data/npc/psyche.json')).then(r => r.json())]).then(([M, PJ]) => {
    const mt = M.mount(PJ), day = M.kday(), wk = M.isRestDay(); // 토, 일, 공휴일 (KST)
    for (const c of all) {
      const [fz, emp, inc, workH, commH, ties] = c.d, id = M.hashStr(c.u), p = M.profile(PJ, { id, age: c.age, sx: c.sx, emp: !!emp, fz, inc, workH, commH, ties });
      const r = mt.rel({ uuid: c.u }), t = M.today(PJ, p, id, { day, weekend: wk, ...r });
      c.em = t.emoji; c.hard = hardOf(t.sit); c.b5 = M.bigFive(PJ, id, c.age, c.sx);
    }
    mood = 1;
  }).catch(() => {});

  const s = D.createElement('style'); s.textContent = CSS; D.head.appendChild(s);
  const el = D.createElement('div'); el.id = 'ld-who';
  const b5n = (() => { const b = window.__god?.s?.b; return b ? Object.keys(b.it || {}).length + (b.sjt || []).length : 0; })();
  el.innerHTML = `<div class="wh-hd"><b>오늘 누구에게 깃들까요?</b><button type="button" data-a="re">🎲 다시 뽑기</button></div>
<div class="wh-cs" role="listbox" aria-label="깃들 시민"></div>
<div class="wh-in" hidden><input type="text" maxlength="20" autocomplete="off" spellcheck="false"><button type="button" data-a="ok" hidden>시작</button></div>
<div class="wh-t"><button type="button" data-a="sad">💭 마음 힘든 사람</button>${b5n >= 4 ? '<button type="button" data-a="like">🪞 나와 닮은 사람</button>' : ''}<button type="button" data-a="find">🔍 찾기</button><button type="button" data-a="me">✨ 내 이름으로</button></div>`;
  info.insertBefore(el, anchor);
  const cs = el.querySelector('.wh-cs'), inW = el.querySelector('.wh-in'), inp = inW.querySelector('input'), okB = inW.querySelector('button');
  let shown = [], mode = 're', self = false;

  const card = c => {
    const cur = api.bs.u === c.u && !self && !window.__spawnPick, m = cur ? api.bs : null, bi = m ? m.bi ?? 0 : 0;
    const h = m ? m.h : c.bl[bi][0], hh = `${Math.floor(h)}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`, act = J.act[c.acts[bi]];
    return `<button type="button" class="wh-c${cur ? ' on' : ''}" role="option" aria-selected="${cur}" data-u="${c.u}">`
      + `<span class="a"><i>${c.em || ''}</i><span>${esc(c.nm)}</span></span>`
      + `<span class="o"><span>${c.age}세</span>, ${/^무직$|^$/.test(c.occ || '') ? '<span>동네 주민</span>' : `<span translate="no">${esc(c.occ)}</span>`}</span>`
      + `<span class="w"><span>${hh}</span> <span>${esc(AK[act === 'lunch_local' && h < 10 ? 'breakfast_local' : act === 'lunch_local' && h >= 16 ? 'dinner_local' : act] || '외출 중')}</span></span>`
      + (c.hard ? `<span class="h">💭 <span>${esc(c.hard)}</span></span>` : `<span class="w" translate="no">${esc(c.gu)}</span>`)
      + '</button>';
  };
  const paint = () => {
    if (self) { cs.innerHTML = `<div class="wh-me"><b>✨ <span translate="no">${esc(S.n)}</span></b><span>내 캐릭터로 시작합니다. 들어가면 꾸미기 창이 열립니다.</span></div>`; return; }
    cs.innerHTML = shown.length ? shown.map(card).join('') : '<div class="wh-e">찾는 시민이 없습니다</div>';
    for (const b of el.querySelectorAll('.wh-t button')) b.classList.toggle('on', b.dataset.a === mode);
  };
  const choose = (c, quiet) => {
    self = false; S.self = 0; sv();
    const m = api.bs.u === c.u && !window.__spawnPick ? {} : moment(c); m.nm = c.nm; api.pick(m);
    if (!quiet) paint();
  };
  // 첫 카드 줄: 부팅 때 고른 시민 + 무작위 2명
  const draw = (list, keepCur) => {
    const head = keepCur && by.get(api.bs.u), rest = shuffle(list.filter(c => c !== head));
    shown = (head ? [head, ...rest] : rest).slice(0, list === all ? 3 : 12);
    if (!keepCur && shown[0]) choose(shown[0], true);
    paint();
  };
  const sad = () => { const L = all.filter(c => c.hard); draw(L.length >= 3 ? L : all); };
  const like = async () => {
    const st = await import(U('god/me.js')).then(m => m.stats()).catch(() => null), mu = st?.est?.mu;
    await moodP;
    if (!mu || !all[0].b5) return draw(all);
    const dist = c => c.b5.reduce((a, v, i) => a + (v - mu[i]) ** 2, 0);
    shown = all.slice().sort((a, b) => dist(a) - dist(b)).slice(0, 3); choose(shown[0], true); paint();
  };
  const find = q => {
    q = q.trim().toLowerCase(); if (!q) { shown = shuffle(all).slice(0, 12); return paint(); }
    const dec = q.match(/^(\d)0\s*(?:대|s)$/), num = /^\d{2}$/.test(q) ? +q : null;
    shown = all.filter(c => dec ? Math.floor(c.age / 10) === +dec[1] : num != null ? c.age === num : (c.nm + ' ' + c.occ + ' ' + c.gu).toLowerCase().includes(q)
      || (window.__i18n?.on && String(window.__i18n.tr(c.nm) + ' ' + window.__i18n.tr(c.gu)).toLowerCase().includes(q))).slice(0, 12);
    paint();
  };
  const input = (on, ph, val, ok) => { inW.hidden = !on; inp.placeholder = ph || ''; inp.value = val || ''; okB.hidden = !ok; if (on) setTimeout(() => inp.focus(), 0); };

  el.addEventListener('click', e => {
    const c = e.target.closest('.wh-c'); if (c) { const x = by.get(c.dataset.u); if (x) choose(x); return; }
    const a = e.target.closest('button')?.dataset.a; if (!a) return;
    if (a === 'ok') return setSelf();
    if (a !== 'find' && a !== 'me') input(false);
    if (a === 're') { mode = 're'; self = false; draw(all); }
    else if (a === 'sad') { mode = 'sad'; self = false; moodP.then(sad); }
    else if (a === 'like') { mode = 'like'; self = false; void like(); }
    else if (a === 'find') { mode = 'find'; self = false; input(true, '이름, 직업, 동네, 나이 (예: 30대)'); find(''); }
    else if (a === 'me') { mode = 'me'; input(true, '내 이름 (12자까지)', S.n || '', true); for (const b of el.querySelectorAll('.wh-t button')) b.classList.toggle('on', b.dataset.a === 'me'); }
  });
  const setSelf = () => {
    const n = inp.value.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!n) return inp.focus();
    S.n = n; S.self = 1; sv(); self = true; input(false); api.self();
    // 멀티플레이와 허브가 쓰는 이름(univ.passport.v1)에도 넣는다
    try { const k = 'univ.passport.v1', p = JSON.parse(localStorage.getItem(k) || '{}') || {}; p.name = n; localStorage.setItem(k, JSON.stringify(p)); } catch {}
    paint();
  };
  inp.addEventListener('input', () => { if (mode === 'find') find(inp.value); });
  inp.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); mode === 'me' ? setSelf() : D.getElementById('start')?.click(); } });
  // 지도에서 다른 곳을 고르면 카드 선택만 풀어 보인다 (그곳에서 내 모습으로 시작)
  addEventListener('ld:pick', e => { if (!e.detail.def && !self) paint(); else if (e.detail.def && self) { self = false; S.self = 0; sv(); paint(); } });
  D.getElementById('start')?.addEventListener('click', () => {
    if (!self || !window.__spawnPick) return;
    // 내 이름으로 시작: 세상이 뜨면 인사와 꾸미기 창
    let k = 0; const t = setInterval(() => {
      const g = window.__game, a = g?.avatar; if (++k > 60) return clearInterval(t);
      if (!g?.st || !a || D.getElementById('loading')?.style.display !== 'none') return;
      clearInterval(t); const tt = D.getElementById('toast');
      if (tt) { tt.textContent = `✨ ${S.n}, 어서 오세요. 내 모습을 꾸며 보세요`; tt.style.opacity = 1; setTimeout(() => (tt.style.opacity = 0), 2600); }
      setTimeout(() => { try { if (!a.wardrobeOpen) a.toggleWardrobe(true); } catch {} }, 1600);
    }, 500);
  });

  if (by.get(api.bs.u)) { api.bs.nm = by.get(api.bs.u).nm; api.lbl(); }
  if (S.self && S.n) { inp.value = S.n; setSelf(); }
  draw(all, true);
  moodP.then(() => mood && paint());
}
