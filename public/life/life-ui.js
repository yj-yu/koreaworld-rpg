// 나의 생활 창 (public/life/life.js 가 처음 열 때 불러온다): 상태, 우리 집(아이소메트릭 방 꾸미기, 가구 사용, 집들이), 인생 목표, 능력, 일기
// 가구, 벽지, 바닥, 사용 효과: public/data/life-ui.json
import { shade } from './life.js';
import { monthOf } from '../god/body.js';
import { gameDay as kstDay } from '../lib/game-day.js';
import { creditNote } from '../lib/credit-paydays.js';
const D = document, U = p => new URL(p, D.baseURI).href, $ = id => D.getElementById(id);
const { max, min, round, floor, hypot, random } = Math;
const cl = (v, a = 0, b = 100) => max(a, min(b, v));
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const fill = (s, v) => String(s).replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '');

export async function mountUi(c) {
  const { G, sv, save, toast, has, addWon, home, contacts, homeD, atHome, log, addMl, mls, moodScore, moodOf, lvl, gainSk, addNeeds, metric, checkGoal, refreshGu, pill } = c;
  if (!$('life-css')) D.head.appendChild(Object.assign(D.createElement('link'), { id: 'life-css', rel: 'stylesheet', href: U('life/life.css') }));
  const J = Object.assign(Object.create(c.J), await fetch(new URL('data/life-ui.json', D.baseURI)).then(r => r.json()));
  const T = { ...c.T, ...J.t }, ITEM = Object.fromEntries(J.items.map(a => [a[0], a]));
  // 창 -----------------------------------------------------------------------------------------------------------
  const win = D.createElement('div'); win.id = 'life-win'; win.setAttribute('role', 'dialog'); win.setAttribute('aria-modal', 'true');
  win.setAttribute('aria-labelledby', 'lf-title'); win.inert = true; D.body.appendChild(win);
  let opener, reading;
  let open = false, tab = 'me', sel = null, placing = null, cv = null, raf = 0, me = { x: 3.5, y: 3.5, tx: 3.5, ty: 3.5, bub: '', bt: 0 };
  const A = {}; let aid = 0; const on = fn => { const k = 'a' + aid++; A[k] = fn; return k; };
  win.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (b && A[b.dataset.a]) { e.stopPropagation(); A[b.dataset.a](); } });
  function show(t) { if (!open) opener = D.activeElement; win.inert = false; open = true; if (t) tab = t; win.classList.add('on'); D.exitPointerLock?.(); refreshGu(); render(); win.querySelector("nav .on")?.focus({ preventScroll: true }); }
  function close() {
    if (reading) { reading.abort(); reading = null; win.querySelector('.lf-wish')?.remove(); }
    // Each page rebuild replaces translated rows. Drop their old source nodes
    // at close so a short diary does not wait for the next global sweep.
    if (open) globalThis.__i18n?.releaseDetached?.();
    open = false; placing = null; sel = null; win.classList.remove('on'); win.inert = true;
    opener?.focus?.({ preventScroll: true }); cancelAnimationFrame(raf); raf = 0;
  }
  const bar = (v, c) => `<span class=lf-bar><i style="width:${cl(v).toFixed(0)}%;background:${c}"></i></span>`;
  const won = n => fill(T.won, { n: round(n).toLocaleString() });

  function render() {
    reading?.abort(); reading = null;
    for (const k in A) delete A[k]; aid = 0; sv.dec = decor();
    const focused = win.contains?.(D.activeElement) ? D.activeElement : null;
    const oldBody = win.querySelector('.lf-bd');
    const same = oldBody?.dataset.tab === tab;
    const financeOpen = same && win.querySelector('.lf-finance')?.open;
    const scroll = same ? oldBody.scrollTop : 0;
    const tabs = T.tabs.map(([k, l]) => `<button aria-pressed="${k === tab}" class="${k === tab ? 'on' : ''}" data-a="${on(() => { tab = k; sel = null; placing = null; render(); })}">${l}</button>`).join('');
    win.innerHTML = `<div class=lf-hd><b id=lf-title>${T.title}</b><nav>${tabs}</nav><button class=lf-x aria-label="닫기" data-a="${on(close)}">✕</button></div><div class=lf-bd data-tab="${tab}">${body()}</div>`;
    reading = new AbortController();
    const { signal } = reading;
    G.screens?.life(win, (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n, signal);
    const notes = tab === 'diary' && win.querySelector('.lf-wish');
    if (notes) {
      addEventListener('koop:gameday', render, { once:true, signal });
      import('../god/after-wish.js').then(m => !signal.aborted && m.diary(notes, G, close, signal))
        .catch(() => { if (!signal.aborted) notes.remove(); });
    }
    if (financeOpen) win.querySelector('.lf-finance').open = true;
    win.querySelector('.lf-bd').scrollTop = scroll;
    if (focused) {
      const next = focused.matches('summary') ? 'summary' : same && focused.dataset.a ? `[data-a="${focused.dataset.a}"]` : 'nav .on';
      win.querySelector(next)?.focus({ preventScroll: true });
    }
    if (tab === 'home' && home()) mountRoom(); else { cancelAnimationFrame(raf); raf = 0; cv = null; }
  }
  /* 이 몸의 한 달 돈 흐름 (public/god/body.js monthOf, 모형 추정): 실수령, 생활비 몫, 저축, 배우자 벌이, 지역 물가와 계절 광열비 */
  function money(n) {
    const m = monthOf(n, Date.now()), w = v => fill(T.manWon, { n: (Math.round(v / 1e4) * 1e4).toLocaleString() });
    // 문장마다 따로 span 으로 둔다. 한 덩어리로 이으면 영어 사전(i18n)이 문장을 찾지 못해 낱말만 옮긴다.
    return [
      fill(m.save < 0 ? T.bodyMoneyDip : T.bodyMoney, { i: w(m.net), c: w(m.C), s: w(Math.abs(m.save)) }),
      m.stock && fill(m.si ? T.bodyStockInt : T.bodyStock, { v: w(+m.stock.toPrecision(2)), i: fill(T.manWon, { n: Math.max(100, +m.si.toPrecision(2)).toLocaleString() }) }),
      m.gross && fill(m.self === 'farm' ? T.bodyPayFarm : m.self ? T.bodyPaySelf : T.bodyPay, { g: w(m.gross), a: w(m.ins), t: w(m.tax) }),
      m.ye && fill(m.ye > 0 ? T.bodyYeUp : T.bodyYeDown, { v: w(Math.abs(m.ye)) }),
      m.hi && fill(m.hi > 0 ? T.bodyHiUp : T.bodyHiDown, { v: w(Math.abs(m.hi)) }),
      m.ei && fill(T['bodyEi' + creditNote(new Date(Date.now() + 9 * 36e5).getUTCMonth() + 1)], { v: w(m.ei) }),
      m.cc && fill(T.bodyCc, { v: w(m.cc) }),
      m.pt && fill(T.bodyPt, { v: w(-m.pt) }),
      m.rt && fill(T.bodyRt, { v: w(-m.rt) }),
      m.ct && fill(T.bodyCt, { v: w(-m.ct) }),
      m.jt && fill(T.bodyJt, { v: w(-m.jt) }),
      m.tf && fill(T.bodyTf, { v: w(-m.tf), a: w(m.tfAid) }),
      m.ic && fill(m.icBack ? T.bodyIcBack : T.bodyIc, { v: w(m.icFee), a: w(m.icBack) }),
      m.it && fill(m.itPre ? T.bodyItPre : T.bodyIt, { v: w(-m.it) }),
      m.li && fill(T.bodyLi, { d: w(+m.debt.toPrecision(2)), v: w(-m.li) }),
      m.ca && fill(T.bodyCa, { v: w(m.ca) }),
      m.pen && fill(T.bodyPen, { v: w(m.pen) }),
      m.hb && fill(m.hbKind === '설날' ? T.bodyHbSeol : T.bodyHbChu, { v: w(m.hb) }),
      m.sp && (m.sp.work ? fill(m.gross ? T.bodyDual : T.bodySpWork, { v: w(m.sp.net) }) : m.sp.net ? fill(T.bodySpOld, { v: w(m.sp.net) }) : T.bodySingle),
      m.util?.extraWon > 0 ? fill(T.bodyRegUtil, { r: m.region, u: m.util.label, v: w(m.util.extraWon) }) : m.region && m.region !== '전국' && fill(T.bodyReg, { r: m.region }),
    ].filter(Boolean).map(x => `<span>${x}</span>`).join(' ');
  }
  function body() {
    if (tab === 'me') {
      const s = moodScore(), m = moodOf(s), L = mls();
      // 지금 몸: 욕구, 능력, 지갑, 집, 관계는 이 몸의 것, 레벨과 권능은 신의 것 (public/god/body.js)
      const bn = (typeof G.npc === 'function' ? G.npc() : G.npc)?.life?.n;
      const who = bn ? fill(T.bodyNpc, { n: esc(bn.displayName), a: bn.age, j: esc(bn.occupation || '') }) : T.bodyMe;
      return `<div class=lf-mood><span>${m[1]}</span><div><small>${who}</small><b><span>${T.moodNow}</span> ${m[2]}</b></div><strong>${round(s)}<small> / 100</small></strong></div>`
        + `<h4>생활 상태</h4>` + J.needs.map(([k, , l]) => `<div class=lf-need><span>${l}</span>${bar(sv.n[k], sv.n[k] < 20 ? '#ff878b' : sv.n[k] < 45 ? '#f59e0b' : '#9ddaf9')}<em>${sv.n[k].toFixed(0)}</em></div>`).join('')
        + `<details class=lf-finance><summary>${bn ? '생활비와 저축' : '생활 정보'}</summary><p class=lf-note>${T.bodyNote}</p>${bn ? `<p class=lf-note>${money(bn)}</p>` : ''}</details>`
        + `<details><summary>${T.mlH}</summary><div class=lf-mls>` + (L.map(([k, t]) => { const x = J.moodlets[k]; return `<span class="${x[2] < 0 ? 'neg' : ''}">${x[0]} ${x[1]} <b>${x[2] > 0 ? '+' : ''}${x[2]}</b><small>${max(1, round((t - Date.now()) / 6e4))}분</small></span>`; }).join('') || `<small>${T.noMl}</small>`) + '</div></details>'
        + `<h4>${T.hpH} <b class=lf-hp>${round(sv.hp)} P</b></h4><p class=lf-note>${T.hpNote}</p>`
        + `<h4>${T.perksH}</h4><div class=lf-perks>` + J.perks.map(([id, i, n, d, c]) => `<div class="lf-perk${has(id) ? ' own' : ''}"><span>${i}</span><div><b>${n}</b><small>${d}</small></div>${has(id) ? `<em>${T.owned}</em>` : `<button ${sv.hp < c ? 'disabled' : ''} data-a="${on(() => { if (sv.hp < c) return; sv.hp -= c; sv.perk.push(id); log(`${i} 특성 ${n}`); save(); render(); })}">${c} P</button>`}</div>`).join('') + '</div>';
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
    if (tab === 'diary') {
      if (sv.day !== kstDay()) { sv.day = kstDay(); sv.log = []; }
      const notes = sv.miracle ? '<div class="lf-wish" translate="no"></div>' : '';
      return notes + `<h4>${T.diaryH} (${sv.day})</h4>` + (sv.log.slice().reverse().map(([t, x]) =>
        `<div class=lf-log><small>${t}</small>${esc(x)}</div>`).join('') || `<p class=lf-note>${T.diaryNone}</p>`);
    }
    // 우리 집
    const h = home();
    if (!h) return `<p class=lf-note>${T.noHome}</p><button class=lf-btn data-a="${on(() => { close(); G.phone?.().then(p => p.go?.('home')); })}">${T.openPhoneHome}</button>`;
    const d = homeD(), here = d <= J.homeR, s = sel != null ? sv.room.it[sel] : null, si = s && ITEM[s[0]], use = si && J.uses[si[9]];
    return `<div class=lf-home-hd><b>${esc(fill(T.homeName, { n: h.name }))}</b><span class=lf-decor>✨ ${fill(T.decor, { s: decor() })}</span></div>`
      + `<p class=lf-note>${placing ? T.place : here ? T.atHome : fill(T.farHome, { d: d < 1000 ? round(d) + 'm' : (d / 1000).toFixed(1) + 'km' })}${here ? '' : ` <button class=lf-mini data-a="${on(() => { close(); (G.safeTeleport || G.teleport)?.(h.x, h.z, h.name); })}">${T.goHome}</button>`}</p>`
      + `<div class=lf-row><button class="lf-btn party" data-a="${on(() => { close(); G.enterHome?.(); })}">${T.goIn3d}</button></div>`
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
    const room = sv.room;
    if (!atHome()) return toast(fill(T.farHome, { d: round(homeD()) + 'm' }));
    const [w, d] = dims(o[0], o[3]); me.tx = cl(o[1] + w + 0.4, 0.4, N - 0.4); me.ty = cl(o[2] + d / 2, 0.4, N - 0.4);
    if (o[1] + w >= N) { me.tx = cl(o[1] + w / 2, 0.4, N - 0.4); me.ty = cl(o[2] + d + 0.4, 0.4, N - 0.4); }
    setTimeout(async () => {
      if (room !== sv.room || !room.it.includes(o) || !atHome()) return;
      if (a[9] === 'cook') {
        const paid = await addWon(-J.cookCost, room);
        if (room !== sv.room) return;
        if (!paid) return toast(T.noMoney);
        toast(fill(T.cooked, { p: J.cookCost.toLocaleString() }));
      }
      const [verb, need, ml, sk, xp, emo] = u;
      addNeeds(need); if (ml) addMl(ml); gainSk(sk, xp);
      c.remember(a[9]);
      if (a[9] === 'sleep') { // 깃든 동안 하늘은 그 사람의 시계를 따른다. 밤이면 시계를 아침까지 넘기고 낮이나 함께하기에서는 그대로 둔다 (public/home/home.js 와 같은 규칙)
        const N = typeof G.npc === 'function' ? G.npc() : G.npc, h = N?.life ? N.simH : null;
        if (h == null) { G.env?.applyTod?.(3); toast(T.slept); }
        else if (G.online?.hour == null && (h >= 18 || h < 5)) { toast(T.slept); N.skipBand(7); }
      }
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

  sv.dec = decor();
  return {
    show, close, render, get isOpen() { return open; }, get tab() { return tab; },
    key(e) {
      if (e.code === 'Escape') { e.stopImmediatePropagation(); if (placing) { placing = null; render(); } else close(); }
      else if (placing && e.code === 'KeyR') { e.stopImmediatePropagation(); placing.r = (placing.r + 1) % 2; }
    },
  };
}
