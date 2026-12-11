// 나의 생활: 플레이어의 욕구, 기분, 인생 목표, 능력, 행복 포인트 특성, 집 꾸미기, 집들이, 일기 (Vite 번들 밖 모듈)
//   욕구 다섯 가지(배고픔, 에너지, 재미, 친구, 청결)는 실제 시간으로 천천히 줄고, 가게 이용(E), 시민 대화, 집 가구 사용으로 찬다.
//   기분 = 욕구 평균과 가장 낮은 욕구, 그리고 최근 있었던 일(기분 효과)의 합. 기분이 좋을수록 행복 포인트와 능력 경험치가 잘 쌓인다.
//   집: 폰 🏠 집 앱에서 계약한 집(phone 저장소 home)을 아이소메트릭 방으로 꾸민다. 가구를 사서 놓고 돌리고 옮기고, 집에 있을 때 눌러 쓴다.
//   다른 모듈과의 약속: window 'koop:act' 이벤트 { fx, icon, k, u } (city-interact effect, npc-ui 대화가 보낸다)
//   API: window.__game.life = { open(tab), close, toggle, state, act(fx, detail), mood() }
// 문구, 수치, 가구 목록: public/data/life.json (놀이용 설계값)
const D = document, U = p => new URL(p, D.baseURI).href, $ = id => D.getElementById(id);
const { max, min, round, floor, hypot, sqrt, random } = Math;
const cl = (v, a = 0, b = 100) => max(a, min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');
const KEY = 'seoulworld-rpg.life.v1', PKEY = 'seoulworld-rpg.phone.v1', UKEY = 'seoulworld.ui.v1';
const ldJ = (k, fb) => { try { return JSON.parse(localStorage.getItem(k)) ?? fb; } catch { return fb; } };
const kstDay = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const kstClock = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(11, 16);
const shade = (hex, f) => { const n = parseInt(hex.slice(1), 16), c = s => cl(round(((n >> s) & 255) * f), 0, 255); return `rgb(${c(16)},${c(8)},${c(0)})`; };

export async function createLife({ G = window.__game, toast = t => G?.toast?.(t) } = {}) {
  if (G.life) return G.life;
  if (!$('life-css')) D.head.appendChild(Object.assign(D.createElement('link'), { id: 'life-css', rel: 'stylesheet', href: U('life/life.css') }));
  const J = await fetch(new URL('data/life.json', D.baseURI)).then(r => r.json()), T = J.t, st = G.st;
  const NEED = J.needs.map(n => n[0]), ITEM = Object.fromEntries(J.items.map(a => [a[0], a]));
  const DEF = () => ({ n: Object.fromEntries(NEED.map(k => [k, 80])), ml: {}, sk: {}, asp: null, ast: 0, hp: 0, perk: [], cnt: { eatK: [], talkU: [] },
    room: { w: 0, f: 0, it: [['bed', 0, 5, 0], ['lamp', 0, 4, 0], ['plant', 7, 0, 0]] }, log: [], day: kstDay(), owned: { w: [0], f: [0] } });
  const sv = Object.assign(DEF(), ldJ(KEY, {}));
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(sv)); } catch {} };
  const has = p => sv.perk.includes(p);
  const Q = () => G.ensureQuests?.().catch(() => null);
  const addWon = async w => { const q = await Q(); return q?.addWon ? q.addWon(w) : true; };
  const wonNow = async () => (await Q())?.state?.won ?? 0;
  const home = () => ldJ(PKEY, {})?.home || null;
  const contacts = () => ldJ(PKEY, {})?.ct || [];
  const homeD = () => { const h = home(); return h && st?.pos ? hypot(h.x - st.pos.x, h.z - st.pos.z) : Infinity; };
  const atHome = () => homeD() <= J.homeR;
  let weather = null; G.ensureWeather?.().then(w => { weather = w; }, () => {});

  // 일기: 오늘 있었던 일 (KST 날짜가 바뀌면 새로 시작)
  const log = t => { if (sv.day !== kstDay()) { sv.day = kstDay(); sv.log = []; } sv.log.push([kstClock(), t]); if (sv.log.length > 40) sv.log.shift(); };

  // 기분 효과
  const addMl = id => { const m = J.moodlets[id]; if (!m) return; const dur = m[3] * (id === 'rested' && has('nap') ? 2 : 1); sv.ml[id] = Date.now() + dur * 1e3; };
  const mls = () => { const now = Date.now(); return Object.entries(sv.ml).filter(([k, t]) => { if (t <= now || !J.moodlets[k]) { delete sv.ml[k]; return false; } return true; }); };
  const moodScore = () => {
    const v = NEED.map(k => sv.n[k]), avg = v.reduce((a, b) => a + b, 0) / v.length;
    return round(cl(0.6 * avg + 0.4 * min(...v) + mls().reduce((a, [k]) => a + J.moodlets[k][2], 0) + (has('sunny') ? 10 : 0), -50, 120));
  };
  const moodOf = s => J.moods.find(m => s >= m[0]);

  // 능력: 레벨 = floor(sqrt(xp / 20)) + 1, 최대 10
  const lvl = k => min(10, floor(sqrt((sv.sk[k] || 0) / 20)) + 1);
  const skillSum = () => J.skills.reduce((a, [k]) => a + lvl(k), 0);
  const gainSk = (k, xp) => {
    if (!k || !xp) return; const before = lvl(k), mul = (has('learner') ? 1.5 : 1) * (0.5 + cl(moodScore(), 0, 100) / 100);
    sv.sk[k] = (sv.sk[k] || 0) + xp * mul; const after = lvl(k);
    if (after > before) { const s = J.skills.find(x => x[0] === k); toast(fill(T.skillUp, { i: s[1], n: s[2], l: after })); log(fill(T.skillUp, { i: s[1], n: s[2], l: after })); addMl('levelup'); }
  };
  const addNeeds = o => { for (const k in o) { let d = o[k]; if (k === 'soc' && d > 0 && has('party')) d *= 1.5; sv.n[k] = cl(sv.n[k] + d); } };

  // 인생 목표 진행 값
  let guN = 0;
  const metric = id => id === 'eatK' ? sv.cnt.eatK.length : id === 'talkU' ? sv.cnt.talkU.length : id === 'decor' ? decor() : id === 'gu' ? guN : id === 'skillSum' ? skillSum() : 0;
  const refreshGu = () => Q()?.then(q => { const s = q?.stats?.(); guN = (s?.visitedDistricts || 0) + (ldJ(UKEY, {})?.rg?.length || 0); }, () => {});
  const checkGoal = async () => {
    const a = J.asp.find(x => x[0] === sv.asp); if (!a || sv.ast >= a[5].length) return;
    if (metric(a[4]) < a[5][sv.ast]) return;
    sv.ast++; const w = J.aspWon * sv.ast, h = J.aspHp * sv.ast; sv.hp += h; await addWon(w);
    const t = fill(T.goalDone, { n: a[2], k: sv.ast, w: w.toLocaleString(), h }); toast(t); log(t); addMl('goal');
    if (sv.ast >= a[5].length) { const t2 = fill(T.goalAll, { n: a[2] }); setTimeout(() => toast(t2), 2500); log(t2); }
    save(); if (open) render();
  };

  // 활동 하나: 가게 효과, 대화, 집 가구가 모두 여기로 온다
  function act(fx, d = {}) {
    const a = J.acts[fx]; if (!a) return;
    const [need, ml, sk, xp] = a;
    addNeeds(need); if (ml) addMl(ml); gainSk(sk, xp);
    if (fx === 'eat' && d.k && !sv.cnt.eatK.includes(d.k)) sv.cnt.eatK.push(d.k);
    if (fx === 'talk' && d.u) { if (!sv.cnt.talkU.includes(d.u)) { sv.cnt.talkU.push(d.u); addMl('newfriend'); if (d.n) log(`🤝 ${d.n} 님과 처음 이야기했어요`); } }
    else if (ml && J.moodlets[ml]) log(`${J.moodlets[ml][0]} ${J.moodlets[ml][1]}`);
    save(); pill(); checkGoal(); if (open) render();
  }
  addEventListener('koop:act', e => act(e.detail?.fx, e.detail || {}));

  // 실제 시간 흐름: 1초마다 욕구 감소와 주변 상황
  const lastWarn = {}, P0 = { x: 0, z: 0 }; let hpT = 0, lastMood = null, moodT = 0, gT = 0, saveT = 0;
  const RATE = { hun: has => has('belly') ? 0.7 : 1, ene: has => has('iron') ? 0.6 : 1, hyg: has => has('clean') ? 0.6 : 1 };
  setInterval(() => {
    if (D.hidden || !st?.pos) return;
    const p = st.pos, mv = hypot(p.x - P0.x, p.z - P0.z); P0.x = p.x; P0.z = p.z;
    const moving = st.mode === 'walk' && mv > 0.5 && mv < 40, here = atHome();
    for (const [k, , , sec] of J.needs) sv.n[k] = cl(sv.n[k] - 100 / sec * (RATE[k]?.(has) ?? 1) * (moving && (k === 'ene' || k === 'hyg') ? 1.3 : 1));
    if (st.mode === 'fly') { sv.n.fun = cl(sv.n.fun + 0.15); if (!sv.ml.sky) addMl('sky'); }
    else if (st.mode === 'drive') { sv.n.fun = cl(sv.n.fun + 0.05); if (!sv.ml.drive) addMl('drive'); }
    if (typeof st.seat === 'function') sv.n.ene = cl(sv.n.ene + 0.3);
    if (here) { sv.n.ene = cl(sv.n.ene + 0.05); if (decor() >= 40) addMl('cozy'); }
    if (weather?.mode === 'rain' && st.mode === 'walk' && !here && !G.interact?.open) addMl('rain');
    for (const [k, i, , , tip] of J.needs) if (sv.n[k] < 20 && !(lastWarn[k] > performance.now() - 18e4)) { lastWarn[k] = performance.now(); toast(fill(T.lowWarn, { i, t: tip })); }
    const s = moodScore(), m = moodOf(s);
    if ((hpT += 1) >= 60) { hpT = 0; sv.hp += s >= 80 ? 3 : s >= 60 ? 2 : s >= 40 ? 1 : 0; }
    if (lastMood && m !== lastMood && performance.now() - moodT > 6e4) { moodT = performance.now(); toast(`${m[1]} ${fill(T.moodUp, { m: m[2] })}`); }
    lastMood = m;
    if ((gT -= 1) <= 0) { gT = 20; refreshGu(); checkGoal(); }
    if ((saveT -= 1) <= 0) { saveT = 10; save(); }
    pill(); if (open && tab === 'me' && hpT % 5 === 0) render();
  }, 1000);

  // 화면 왼쪽의 작은 기분 알약: 누르면 창이 열린다
  const pillEl = D.createElement('button'); pillEl.type = 'button'; pillEl.id = 'life-pill'; pillEl.title = `${T.pill} (Shift+J)`;
  pillEl.onclick = () => toggle(); D.body.appendChild(pillEl);
  let pillH = '';
  function pill() {
    const m = moodOf(moodScore());
    const h = `<span class=lp-m>${m[1]}</span>` + J.needs.map(([k, i]) => `<i title="${i}" style="--v:${sv.n[k].toFixed(0)}%;--c:${sv.n[k] < 20 ? '#ef4444' : sv.n[k] < 45 ? '#f59e0b' : '#22c55e'}"></i>`).join('');
    if (h !== pillH) pillEl.innerHTML = pillH = h; // 바뀔 때만 DOM을 건드린다
  }
  pill();

  // 창 -----------------------------------------------------------------------------------------------------------
  const win = D.createElement('div'); win.id = 'life-win'; D.body.appendChild(win);
  let open = false, tab = 'me', sel = null, placing = null, cv = null, raf = 0, me = { x: 3.5, y: 3.5, tx: 3.5, ty: 3.5, bub: '', bt: 0 };
  const A = {}; let aid = 0; const on = fn => { const k = 'a' + aid++; A[k] = fn; return k; };
  win.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) { e.stopPropagation(); A[b.dataset.a](); } });
  function show(t) { open = true; if (t) tab = t; win.classList.add('on'); D.exitPointerLock?.(); refreshGu(); render(); }
  function close() { open = false; placing = null; sel = null; win.classList.remove('on'); cancelAnimationFrame(raf); raf = 0; }
  function toggle(t) { open && (!t || t === tab) ? close() : show(t); }
  const bar = (v, c) => `<span class=lf-bar><i style="width:${cl(v).toFixed(0)}%;background:${c}"></i></span>`;
  const won = n => fill(T.won, { n: round(n).toLocaleString() });

  function render() {
    for (const k in A) delete A[k]; aid = 0;
    const tabs = T.tabs.map(([k, l]) => `<button class="${k === tab ? 'on' : ''}" data-a="${on(() => { tab = k; sel = null; placing = null; render(); })}">${l}</button>`).join('');
    win.innerHTML = `<div class=lf-hd><b>🙂 ${T.title}</b><nav>${tabs}</nav><button class=lf-x data-a="${on(close)}">✕</button></div><div class=lf-bd>${body()}</div>`;
    if (tab === 'home' && home()) mountRoom(); else { cancelAnimationFrame(raf); raf = 0; cv = null; }
  }
  function body() {
    if (tab === 'me') {
      const s = moodScore(), m = moodOf(s), L = mls();
      return `<div class=lf-mood style="--mc:${m[3]}"><span>${m[1]}</span><div><small>${T.moodNow}</small><b>${m[2]}</b>${bar(s, m[3])}</div></div>`
        + `<h4>${T.needsH}</h4>` + J.needs.map(([k, i, l]) => `<div class=lf-need><span>${i} ${l}</span>${bar(sv.n[k], sv.n[k] < 20 ? '#ef4444' : sv.n[k] < 45 ? '#f59e0b' : '#22c55e')}<em>${sv.n[k].toFixed(0)}</em></div>`).join('')
        + `<h4>${T.mlH}</h4><div class=lf-mls>` + (L.map(([k, t]) => { const x = J.moodlets[k]; return `<span class="${x[2] < 0 ? 'neg' : ''}">${x[0]} ${x[1]} <b>${x[2] > 0 ? '+' : ''}${x[2]}</b><small>${max(1, round((t - Date.now()) / 6e4))}분</small></span>`; }).join('') || `<small>${T.noMl}</small>`) + '</div>'
        + `<h4>${T.hpH} <b class=lf-hp>💖 ${round(sv.hp)}</b></h4><p class=lf-note>${T.hpNote}</p>`
        + `<h4>${T.perksH}</h4><div class=lf-perks>` + J.perks.map(([id, i, n, d, c]) => `<div class="lf-perk${has(id) ? ' own' : ''}"><span>${i}</span><div><b>${n}</b><small>${d}</small></div>${has(id) ? `<em>${T.owned}</em>` : `<button ${sv.hp < c ? 'disabled' : ''} data-a="${on(() => { if (sv.hp < c) return; sv.hp -= c; sv.perk.push(id); log(`${i} 특성 ${n}`); save(); render(); })}">💖 ${c}</button>`}</div>`).join('') + '</div>';
    }
    if (tab === 'goal') {
      const a = J.asp.find(x => x[0] === sv.asp);
      const pick = J.asp.map(([id, i, n, d]) => `<button class="lf-asp${id === sv.asp ? ' on' : ''}" data-a="${on(() => { if (sv.asp === id) return; sv.asp = id; sv.ast = 0; log(`${i} 인생 목표: ${n}`); save(); render(); checkGoal(); })}"><span>${i}</span><b>${n}</b><small>${d}</small></button>`).join('');
      if (!a) return `<p class=lf-note>${T.goalPick}</p><div class=lf-asps>${pick}</div>`;
      const cur = metric(a[4]);
      return `<div class=lf-goal><span>${a[1]}</span><div><b>${a[2]}</b><small>${a[3]}</small></div></div>`
        + a[5].map((g, i) => `<div class="lf-stage${i < sv.ast ? ' done' : i === sv.ast ? ' cur' : ''}"><b>${i < sv.ast ? '✅' : i === sv.ast ? '⭐' : '🔒'} ${fill(T.stage, { k: i + 1, c: min(cur, g), g })}</b><small>${a[6]}, ${won(J.aspWon * (i + 1))}, 💖 ${J.aspHp * (i + 1)}</small>${i === sv.ast ? bar(cur / g * 100, '#f59e0b') : ''}</div>`).join('')
        + `<h4>${T.goalChange}</h4><div class="lf-asps sm">${pick}</div>`;
    }
    if (tab === 'skill') return `<p class=lf-note>${T.skillNote}</p>` + J.skills.map(([k, i, n]) => { const l = lvl(k), x = sv.sk[k] || 0, a = 20 * (l - 1) ** 2, b = 20 * l ** 2; return `<div class=lf-need><span>${i} ${n}</span>${bar(l >= 10 ? 100 : (x - a) / (b - a) * 100, '#8b5cf6')}<em>${fill(T.lv, { l })}</em></div>`; }).join('');
    if (tab === 'diary') { if (sv.day !== kstDay()) { sv.day = kstDay(); sv.log = []; } return `<h4>📔 ${T.diaryH} (${sv.day})</h4>` + (sv.log.slice().reverse().map(([t, x]) => `<div class=lf-log><small>${t}</small>${esc(x)}</div>`).join('') || `<p class=lf-note>${T.diaryNone}</p>`); }
    // 우리 집
    const h = home();
    if (!h) return `<p class=lf-note>${T.noHome}</p><button class=lf-btn data-a="${on(() => { close(); G.phone?.().then(p => p.go?.('home')); })}">📱 ${T.openPhoneHome}</button>`;
    const d = homeD(), here = d <= J.homeR, s = sel != null ? sv.room.it[sel] : null, si = s && ITEM[s[0]], use = si && J.uses[si[9]];
    return `<div class=lf-home-hd><b>${esc(fill(T.homeName, { n: h.name }))}</b><span class=lf-decor>✨ ${fill(T.decor, { s: decor() })}</span></div>`
      + `<p class=lf-note>${placing ? T.place : here ? T.atHome : fill(T.farHome, { d: d < 1000 ? round(d) + 'm' : (d / 1000).toFixed(1) + 'km' })}${here ? '' : ` <button class=lf-mini data-a="${on(() => { close(); G.teleport?.(h.x, h.z); })}">${T.goHome}</button>`}</p>`
      + `<div class=lf-room><canvas id=lf-cv width=480 height=330></canvas></div>`
      + (s ? `<div class=lf-sel><b>${si[1]} ${si[2]}</b>${use ? `<button class=lf-mini ${here ? '' : 'disabled'} data-a="${on(() => useItem(sel))}">${use[5] === 'zzz' ? '😴' : use[5]} ${use[0]}</button>` : ''}<button class=lf-mini data-a="${on(() => { s[3] = (s[3] + 1) % 2; if (!fits(s[0], s[1], s[2], s[3], sel)) s[3] = (s[3] + 1) % 2; save(); render(); })}">🔄 ${T.rotate}</button><button class=lf-mini data-a="${on(() => { placing = { id: s[0], r: s[3], from: sel }; render(); })}">✋ ${T.move}</button><button class="lf-mini warn" data-a="${on(() => sellItem(sel))}">💸 ${T.sell}</button></div>` : '')
      + `<div class=lf-row><button class="lf-btn party" data-a="${on(party)}">${T.party}</button></div>`
      + `<h4>${T.shopH}</h4><div class=lf-shop>` + J.items.map(([id, i, n, p, , , , , dc]) => `<button class="${placing?.id === id && placing.from == null ? 'on' : ''}" data-a="${on(() => { placing = { id, r: 0 }; sel = null; render(); })}"><span>${i}</span><b>${n}</b><small>${won(price(p))}, ✨${dc}</small></button>`).join('') + '</div>'
      + `<h4>${T.wallH}</h4><div class=lf-sw>` + J.walls.map(([n, c1, , , p], i) => `<button class="${sv.room.w === i ? 'on' : ''}" title="${n}" style="background:${c1}" data-a="${on(() => style('w', i, p))}"><small>${n}${sv.owned.w.includes(i) || !p ? '' : `<br>${won(p)}`}</small></button>`).join('') + '</div>'
      + `<h4>${T.floorH}</h4><div class=lf-sw>` + J.floors.map(([n, c1, c2, p], i) => `<button class="${sv.room.f === i ? 'on' : ''}" title="${n}" style="background:linear-gradient(135deg,${c1} 50%,${c2} 50%)" data-a="${on(() => style('f', i, p))}"><small>${n}${sv.owned.f.includes(i) || !p ? '' : `<br>${won(p)}`}</small></button>`).join('') + '</div>'
      + `<p class=lf-note>${T.est}</p>`;
  }
  const price = p => round(p * (has('thrift') ? 0.8 : 1));
  async function style(k, i, p) {
    if (!sv.owned[k].includes(i)) { if (p && !(await addWon(-p))) return toast(T.noMoney); sv.owned[k].push(i); }
    sv.room[k] = i; save(); render(); checkGoal();
  }
  // 집 매력: 가구 점수 합 + 서로 다른 가구 종류마다 3점 + 벽지, 바닥 꾸밈
  function decor() { const it = sv.room.it; return it.reduce((a, [id]) => a + (ITEM[id]?.[8] || 0), 0) + new Set(it.map(x => x[0])).size * 3 + (sv.room.w ? 6 : 0) + (sv.room.f ? 6 : 0); }

  // 방 그리기: 8x8 아이소메트릭 격자 ---------------------------------------------------------------------------------
  const N = 8, TW = 48, TH = 24, WH = 112, OX = 240, OY = 132;
  const P = (x, y, h = 0) => [OX + (x - y) * TW / 2, OY + (x + y) * TH / 2 - h];
  const dims = (id, r) => { const a = ITEM[id]; return r ? [a[5], a[4]] : [a[4], a[5]]; };
  function fits(id, x, y, r, skip) {
    const [w, d] = dims(id, r); if (x < 0 || y < 0 || x + w > N || y + d > N) return false;
    const flat = ITEM[id][6] <= 2;
    return sv.room.it.every((o, i) => { if (i === skip) return true; const [ow, od] = dims(o[0], o[3]); if ((ITEM[o[0]][6] <= 2) !== flat) return true; return x >= o[1] + ow || o[1] >= x + w || y >= o[2] + od || o[2] >= y + d; });
  }
  const itemAt = (tx, ty) => { let best = -1; sv.room.it.forEach((o, i) => { const [w, d] = dims(o[0], o[3]); if (tx >= o[1] && tx < o[1] + w && ty >= o[2] && ty < o[2] + d && (best < 0 || ITEM[sv.room.it[best][0]][6] <= 2)) best = i; }); return best; };
  let hover = null;
  function mountRoom() {
    cv = $('lf-cv'); if (!cv) return; const x = cv.getContext('2d');
    const tileOf = e => { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) * cv.width / r.width - OX, sy = (e.clientY - r.top) * cv.height / r.height - OY, a = sx / (TW / 2), b = sy / (TH / 2); return [floor((a + b) / 2), floor((b - a) / 2)]; };
    cv.onmousemove = e => { hover = tileOf(e); };
    cv.onmouseleave = () => { hover = null; };
    cv.oncontextmenu = e => { e.preventDefault(); if (placing) placing.r = (placing.r + 1) % 2; };
    cv.onclick = async e => {
      const [tx, ty] = tileOf(e);
      if (placing) {
        const { id, r, from } = placing;
        if (!fits(id, tx, ty, r, from)) return toast(T.blocked);
        if (from != null) { Object.assign(sv.room.it[from], { 1: tx, 2: ty, 3: r }); placing = null; sel = from; }
        else { const a = ITEM[id], p = price(a[3]); if (!(await addWon(-p))) return toast(T.noMoney); sv.room.it.push([id, tx, ty, r]); toast(fill(T.bought, { i: a[1], n: a[2], p: p.toLocaleString() })); log(`${a[1]} ${a[2]} 들여놓음`); placing = null; sel = sv.room.it.length - 1; }
        save(); render(); checkGoal(); return;
      }
      const i = itemAt(tx, ty); sel = i >= 0 ? i : null;
      if (sel == null && tx >= 0 && ty >= 0 && tx < N && ty < N) { me.tx = tx + 0.5; me.ty = ty + 0.5; }
      render();
    };
    const draw = () => {
      if (!cv || !cv.isConnected || cv !== x.canvas) return;
      raf = requestAnimationFrame(draw);
      const t = performance.now() / 1000, W = J.walls[sv.room.w], F = J.floors[sv.room.f];
      x.clearRect(0, 0, cv.width, cv.height);
      // 벽 두 면
      const poly = (pts, c) => { x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(a, b) : x.moveTo(a, b)); x.closePath(); x.fillStyle = c; x.fill(); };
      poly([P(0, 0), P(0, N), P(0, N, WH), P(0, 0, WH)], shade(W[1], 0.9));
      poly([P(0, 0), P(N, 0), P(N, 0, WH), P(0, 0, WH)], W[1]);
      x.save(); x.globalAlpha = 0.5; x.fillStyle = W[2];
      for (let i = 0; i <= N * 2; i++) {
        const f = i / 2;
        if (W[3] === 1) { poly([P(f, 0), P(f + 0.25, 0), P(f + 0.25, 0, WH), P(f, 0, WH)], W[2]); poly([P(0, f), P(0, f + 0.25), P(0, f + 0.25, WH), P(0, f, WH)], W[2]); }
        if (W[3] >= 2) for (let j = 1; j < 6; j++) { const hh = j * WH / 6 + (i % 2) * 9; for (const [a, b] of [P(f + 0.25, 0, hh), P(0, f + 0.25, hh)]) { x.beginPath(); if (W[3] === 3) { x.fillStyle = '#fff6b0'; x.fillRect(a - 1, b - 1, 2, 2); } else x.arc(a, b, 3, 0, 7); x.fill(); x.fillStyle = W[2]; } }
      }
      x.restore();
      // 창문 (밤에는 어둡게)
      const tod = G.env?.tod, sky = tod === 'night' ? '#1e2a5a' : tod === 'sunset' ? '#f4a261' : tod === 'morning' ? '#ffd6a5' : '#9fd3f5';
      poly([P(3, 0, 44), P(5, 0, 44), P(5, 0, 92), P(3, 0, 92)], '#fff'); poly([P(3.12, 0, 48), P(4.88, 0, 48), P(4.88, 0, 88), P(3.12, 0, 88)], sky);
      x.strokeStyle = '#fff'; x.lineWidth = 2; x.beginPath(); x.moveTo(...P(4, 0, 48)); x.lineTo(...P(4, 0, 88)); x.stroke();
      // 바닥
      for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], (i + j) % 2 ? F[2] : F[1]);
      x.strokeStyle = '#0000000f'; x.lineWidth = 1;
      for (let i = 0; i <= N; i++) { x.beginPath(); x.moveTo(...P(i, 0)); x.lineTo(...P(i, N)); x.moveTo(...P(0, i)); x.lineTo(...P(N, i)); x.stroke(); }
      // 놓을 자리 미리보기
      if (placing && hover) { const [w, d] = dims(placing.id, placing.r), ok = fits(placing.id, hover[0], hover[1], placing.r, placing.from); poly([P(hover[0], hover[1]), P(hover[0] + w, hover[1]), P(hover[0] + w, hover[1] + d), P(hover[0], hover[1] + d)], ok ? '#22c55e88' : '#ef444488'); }
      // 가구와 나: 깊이 순서
      if (hypot(me.tx - me.x, me.ty - me.y) > 0.05) { const k = min(1, 0.06 / hypot(me.tx - me.x, me.ty - me.y)); me.x += (me.tx - me.x) * k; me.y += (me.ty - me.y) * k; me.mv = 1; } else me.mv = 0;
      const list = sv.room.it.map((o, i) => { const [w, d] = dims(o[0], o[3]); return { k: ITEM[o[0]][6] <= 2 ? -1 : o[1] + w + o[2] + d - 1, f: () => box(o, i) }; });
      list.push({ k: me.x + me.y + 0.5, f: chibi });
      list.sort((a, b) => a.k - b.k).forEach(o => o.f());
      if (placing && hover) { x.globalAlpha = 0.6; box([placing.id, hover[0], hover[1], placing.r], -1); x.globalAlpha = 1; }
      function box(o, i) {
        const a = ITEM[o[0]], [w, d] = dims(o[0], o[3]), h = a[6], c = a[7], X0 = o[1], Y0 = o[2];
        if (o[0] === 'rug') { const [cx, cy] = P(X0 + w / 2, Y0 + d / 2); x.beginPath(); x.ellipse(cx, cy, w * TW / 2.3, d * TH / 2.3, 0, 0, 7); x.fillStyle = c; x.fill(); x.lineWidth = 3; x.strokeStyle = shade(c, 1.2); x.stroke(); }
        else {
          x.beginPath(); x.ellipse(...P(X0 + w / 2 + 0.1, Y0 + d / 2 + 0.1), (w + d) * 12, (w + d) * 6, 0, 0, 7); x.fillStyle = '#0000001a'; x.fill();
          poly([P(X0, Y0 + d), P(X0 + w, Y0 + d), P(X0 + w, Y0 + d, h), P(X0, Y0 + d, h)], shade(c, 0.85));
          poly([P(X0 + w, Y0), P(X0 + w, Y0 + d), P(X0 + w, Y0 + d, h), P(X0 + w, Y0, h)], shade(c, 0.7));
          poly([P(X0, Y0, h), P(X0 + w, Y0, h), P(X0 + w, Y0 + d, h), P(X0, Y0 + d, h)], shade(c, 1.12));
          if (o[0] === 'bed' || o[0] === 'bed2') { const pw = o[3] ? [X0 + w - 0.45, Y0 + 0.1, 0.35, d - 0.2] : [X0 + 0.1, Y0 + 0.1, w - 0.2, 0.35]; poly([P(pw[0], pw[1], h + 5), P(pw[0] + pw[2], pw[1], h + 5), P(pw[0] + pw[2], pw[1] + pw[3], h + 5), P(pw[0], pw[1] + pw[3], h + 5)], '#fff'); }
          if (o[0] === 'lamp' && G.env?.tod === 'night') { const [lx, ly] = P(X0 + 0.5, Y0 + 0.5, h); const g = x.createRadialGradient(lx, ly, 2, lx, ly, 70); g.addColorStop(0, '#fff3b0aa'); g.addColorStop(1, '#fff3b000'); x.fillStyle = g; x.fillRect(lx - 70, ly - 70, 140, 140); }
        }
        const [ex, ey] = P(X0 + w / 2, Y0 + d / 2, h + 6 + (o[0] === 'cat' || o[0] === 'fish' ? Math.sin(t * 3) * 2 : 0));
        x.font = `${o[0] === 'rug' ? 16 : 22}px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
        if (o[0] !== 'rug') x.fillText(o[0] === 'cat' ? '🐈' : a[1], ex, ey);
        if (i === sel) { x.strokeStyle = '#f59e0b'; x.lineWidth = 2; x.beginPath(); [P(X0, Y0), P(X0 + w, Y0), P(X0 + w, Y0 + d), P(X0, Y0 + d)].forEach(([p, q], k) => k ? x.lineTo(p, q) : x.moveTo(p, q)); x.closePath(); x.stroke(); }
      }
      function chibi() {
        const [cx, cy] = P(me.x, me.y), bob = me.mv ? Math.abs(Math.sin(t * 10)) * 3 : Math.sin(t * 2) * 0.8;
        x.beginPath(); x.ellipse(cx, cy, 10, 5, 0, 0, 7); x.fillStyle = '#00000026'; x.fill();
        x.fillStyle = '#5b7cfa'; x.beginPath(); x.roundRect ? x.roundRect(cx - 7, cy - 22 - bob, 14, 18, 6) : x.rect(cx - 7, cy - 22 - bob, 14, 18); x.fill();
        x.fillStyle = '#ffd9b8'; x.beginPath(); x.arc(cx, cy - 31 - bob, 9, 0, 7); x.fill();
        x.fillStyle = '#3b2a20'; x.beginPath(); x.arc(cx, cy - 34 - bob, 9, Math.PI, 0); x.fill();
        x.fillStyle = '#222'; x.fillRect(cx - 4, cy - 31 - bob, 2, 2.5); x.fillRect(cx + 2, cy - 31 - bob, 2, 2.5);
        if (me.bub && me.bt > t) { x.font = '20px system-ui,"Apple Color Emoji","Segoe UI Emoji",sans-serif'; x.fillStyle = '#fff'; x.beginPath(); x.arc(cx + 16, cy - 52, 15, 0, 7); x.fill(); x.fillStyle = '#000'; x.fillText(me.bub === 'zzz' ? '💤' : me.bub, cx + 16, cy - 51); }
      }
    };
    cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); // 다시 그린 창의 새 캔버스로 이어 그린다
  }

  // 가구 사용: 그 앞까지 걸어가서 효과
  function useItem(i) {
    const o = sv.room.it[i], a = o && ITEM[o[0]], u = a && J.uses[a[9]]; if (!u) return;
    if (!atHome()) return toast(fill(T.farHome, { d: round(homeD()) + 'm' }));
    const [w, d] = dims(o[0], o[3]); me.tx = cl(o[1] + w + 0.4, 0.4, N - 0.4); me.ty = cl(o[2] + d / 2, 0.4, N - 0.4);
    if (o[1] + w >= N) { me.tx = cl(o[1] + w / 2, 0.4, N - 0.4); me.ty = cl(o[2] + d + 0.4, 0.4, N - 0.4); }
    setTimeout(async () => {
      if (a[9] === 'cook') { if (!(await addWon(-J.cookCost))) return toast(T.noMoney); toast(fill(T.cooked, { p: J.cookCost.toLocaleString() })); }
      const [verb, need, ml, sk, xp, emo] = u;
      addNeeds(need); if (ml) addMl(ml); gainSk(sk, xp);
      if (a[9] === 'sleep') { G.env?.applyTod?.(3); toast(T.slept); }
      me.bub = emo; me.bt = performance.now() / 1000 + 2.2;
      log(`${a[1]} ${verb}`); save(); pill(); checkGoal(); if (open && tab === 'home') render();
    }, 700);
  }
  async function sellItem(i) {
    const o = sv.room.it[i]; if (!o) return; const a = ITEM[o[0]], p = round(a[3] / 2);
    sv.room.it.splice(i, 1); sel = null; await addWon(p); toast(fill(T.sold, { n: a[2], p: p.toLocaleString() })); save(); render();
  }
  async function party() {
    const c = contacts(), seat = sv.room.it.some(o => o[0] === 'sofa' || o[0] === 'table');
    if (!c.length || !seat) return toast(T.partyNeed);
    if (!atHome()) return toast(fill(T.farHome, { d: round(homeD()) + 'm' }));
    if (!(await addWon(-J.partyCost))) return toast(T.noMoney);
    const g = c.slice().sort(() => random() - 0.5).slice(0, 4).map(x => x.n);
    addNeeds({ soc: 50, fun: 25, hun: 20 }); addMl('party'); gainSk('charm', 20);
    const t = fill(T.partyDone, { n: g.join(', '), p: J.partyCost.toLocaleString() }); toast(t); log(t);
    me.bub = '🎉'; me.bt = performance.now() / 1000 + 3; save(); pill(); render();
  }

  // 입력: Shift+J, Esc, 방에서 R 회전
  addEventListener('keydown', e => {
    if (D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName)) return;
    if (e.code === 'KeyJ' && e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) toggle(); }
    else if (open && e.code === 'Escape') { e.stopImmediatePropagation(); if (placing) { placing = null; render(); } else close(); }
    else if (open && placing && e.code === 'KeyR') { e.stopImmediatePropagation(); placing.r = (placing.r + 1) % 2; }
  }, true);
  G.ensureUi?.().then(u => { u.addBusy?.(() => open); u.addHelp?.(T.helpT, T.help); }, () => {});
  // 폰 앱
  const app = { id: 'life', e: '🙂', l: '생활', c: '#db2777', render: ui => {
    const s = moodScore(), m = moodOf(s), a = J.asp.find(x => x[0] === sv.asp), op = t => () => { ui.close?.(); show(t); };
    return ui.card(`${m[1]} ${m[2]}`, ui.m(J.needs.map(([k, i, l]) => `${i} ${l} ${sv.n[k].toFixed(0)}`).join(', ')))
      + (a ? ui.card(`${a[1]} ${a[2]}`, ui.m(fill(T.stage, { k: min(sv.ast + 1, a[5].length), c: metric(a[4]), g: a[5][min(sv.ast, a[5].length - 1)] }))) : '')
      + ui.btn('🙂 나의 생활 열기', op('me'), 'g') + ui.btn('🏡 우리 집 꾸미기', op('home'), 'k') + ui.btn('🌟 인생 목표', op('goal'), 'k') + ui.note(`💖 ${round(sv.hp)}. 컴퓨터에서는 Shift+J 로도 엽니다.`);
  } };
  (G.phoneApps ||= []).push(app);
  if (D.querySelector('.ph-hb')) G.phone?.().then(p => p.addApp?.(app), () => {});

  return (G.life = { open: show, close, toggle, act, state: sv, mood: () => ({ score: moodScore(), label: moodOf(moodScore())[2] }), get isOpen() { return open; } });
}
