// 깃든 하루 (docs/STORY.md): 시민에게 새로 깃드는 순간, 그 사람의 마음 상태(public/npc/psyche.js 모형 추정)와
// 일과(routines.json)로 짧은 장면 하나와 선택지를 보여 준다. 고른 것은 그 사람의 하루에 남는다:
//   나의 생활 활동(koop:act), 외로운 시민의 오늘 외로움 풀기(psyche comfort, 상황판 집계에도 반영), 지갑, 그리고 흔적 한 줄.
//   흔적은 다음에 같은 사람에게 깃들면 보이고, 일과가 바뀌면 그날 뒤에 이어지는 한 줄(f)과 두 번째 장면이 나온다.
// 번들 밖 모듈. 시민으로 살아보기로 새로 깃들 때만 불러온다(게임 시작 카드에서는 부르지 않는다). 깃든 동안만 15초에 한 번 npc.life를 읽는다.
// 글: public/data/god/vignettes.json (놀이용 글, 실제 사람이나 통계가 아님)
const D = document, U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
// 받침에 맞춘 조사: {f}를, {c}가, {f}와, {w}로 처럼 쓰면 이름 끝 글자에 맞게 바꾼다
const JO = { '를': ['를', '을'], '을': ['를', '을'], '가': ['가', '이'], '이': ['가', '이'], '와': ['와', '과'], '과': ['와', '과'], '는': ['는', '은'], '은': ['는', '은'], '로': ['로', '으로'] };
const fill = (s, v) => String(s).replace(/\{(\w+)\}(를|을|가|이|와|과|는|은|로)?/g, (_, k, j) => {
  const x = String(v[k] ?? ''); if (!j) return x;
  const q = x.charCodeAt(x.length - 1) - 0xAC00, bat = q >= 0 && q < 11172 ? q % 28 : 0;
  return x + JO[j][bat && !(j === '로' && bat === 8) ? 1 : 0];
});
const CSS = `#god-vg{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom,0px) + 118px);transform:translate(-50%,8px);z-index:45;width:min(440px,92vw);padding:15px 17px 13px;border-radius:18px;
background:linear-gradient(165deg,#221a35f5,#0e131cf7);color:#e5e7eb;box-shadow:0 18px 50px #0009;border:1px solid #c4b5fd33;font:500 13px/1.55 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;opacity:0;transition:opacity .25s,transform .25s}
#god-vg.on{opacity:1;transform:translate(-50%,0)}#god-vg .k{font-size:11px;font-weight:800;letter-spacing:.06em;color:#c4b5fd}#god-vg .m{font-size:11.5px;color:#94a3b8;margin-top:1px}
#god-vg .bk{margin:8px 0 0;padding:7px 10px;border-radius:10px;background:#ffffff0d;color:#fde68a;font-size:12px}#god-vg .t{margin:9px 0 0;color:#f1f5f9;font-size:13.5px}
#god-vg .r{margin:9px 0 0;color:#e9d5ff}#god-vg .w{font-size:11.5px;color:#fbbf24;margin-top:4px}
#god-vg .c{display:grid;gap:6px;margin-top:11px}#god-vg button{all:unset;cursor:pointer;padding:8px 11px;border-radius:10px;background:#ffffff12;color:#f8fafc;font-weight:700;font-size:13px;display:flex;gap:9px;align-items:center}
#god-vg button:hover{background:#ffffff24}#god-vg button kbd{font:800 11px system-ui;color:#0b0f16;background:#e9d5ff;border-radius:5px;padding:1px 6px}#god-vg button.s{background:none;color:#94a3b8;font-weight:600;font-size:12px;padding:4px 11px}
#god-vg .h{font-size:11px;color:#64748b;margin-top:6px}body.mb-touch #god-vg .h{display:none}body.photo-mode #god-vg{display:none}
/* 폰: 아래쪽 이동 스틱, 버튼 묶음, 기분 표시줄과 캐릭터를 덮지 않게 위치판 바로 아래, 오른쪽 버튼 줄 왼쪽에 */
body.mb-touch #god-vg{left:calc(10px + var(--mb-l,0px));right:calc(64px + var(--mb-r,0px));width:auto;bottom:auto;top:calc(92px + var(--mb-t,0px));transform:translateY(-8px);padding:11px 13px 10px;max-height:calc(100vh - 400px);max-height:calc(100dvh - 400px);min-height:0;overflow:auto;font-size:12.5px}
body.mb-touch #god-vg.on{transform:none}body.mb-touch #god-vg .t{font-size:13px;margin-top:6px}body.mb-touch #god-vg .r{margin-top:6px}body.mb-touch #god-vg .c{gap:5px;margin-top:8px}
body.mb-land #god-vg{top:calc(10px + var(--mb-t,0px));left:calc(230px + var(--mb-l,0px));right:calc(224px + var(--mb-r,0px));width:auto;max-height:calc(100vh - 185px);max-height:calc(100dvh - 185px)}`;

let J = null, PY = null, run = null;
const god = () => window.__god || { s: {}, sv() {} };
const trace = () => (god().s.t ||= {});

function card(html, choices, onPick) {
  D.getElementById('god-vg')?.remove();
  if (!D.getElementById('god-vg-css')) { const s = D.createElement('style'); s.id = 'god-vg-css'; s.textContent = CSS; D.head.appendChild(s); }
  const el = D.createElement('div'); el.id = 'god-vg'; el.setAttribute('role', 'dialog');
  el.innerHTML = html + (choices ? `<div class="c">${choices.map((c, i) => `<button type="button" data-i="${i}"><kbd>${i + 1}</kbd><span translate="no">${esc(c)}</span></button>`).join('')}<button type="button" class="s" data-i="-1">${esc(J.ui.skip)}</button></div><div class="h">${esc(J.ui.hint)}</div>` : '');
  D.body.appendChild(el); requestAnimationFrame(() => el.classList.add('on'));
  let open = true;
  const close = () => { if (!open) return; open = false; clearTimeout(auto); removeEventListener('keydown', kd, true); el.classList.remove('on'); setTimeout(() => el.remove(), 300); };
  const kd = e => {
    if (!choices) return;
    const i = e.code === 'Escape' ? -1 : /^Digit[1-3]$/.test(e.code) ? +e.code[5] - 1 : null;
    if (i == null || i >= choices.length) return; e.preventDefault(); e.stopImmediatePropagation(); pick(i);
  };
  const pick = i => { close(); onPick?.(i); };
  // 게임을 멈추지 않는다: 마우스 잠금을 풀지 않고, 고르지 않으면 20초 뒤 그냥 지켜보기로 닫힌다
  if (choices) { addEventListener('keydown', kd, true); el.querySelector('.c').onclick = e => { const b = e.target.closest('[data-i]'); b && pick(+b.dataset.i); }; }
  else el.style.pointerEvents = 'none';
  const auto = setTimeout(close, choices ? 20000 : 7000);
  return close;
}
const G = () => window.__game;

// 이 사람의 하루를 채울 낱말: 이름, 나이, 직업, 동네, 집, 일터, 쉬는 곳, 친구, 동료, 이웃, 다음 일정
function vars(n, npc, h) {
  const rel = k => { const r = (n.rel || []).find(x => x[1] === k); return r && npc.who?.(r[0])?.displayName; };
  const a = n.anchors || {}, nx = n.plan?.find(r => r[0] > h && r[2] !== 'home_rest');
  const c = rel('c'), nb = rel('n');
  return {
    n: n.displayName, a: n.age, o: n.occupation, g: n.districtShort || '', h: a.home?.label || '집', w: a.work?.label || a.home?.label || '일터', l: a.leisure?.label || '동네 공원',
    f: rel('f') || '오랜 친구', c: c ? c + ' 씨' : '옆자리 동료', nb: nb ? nb + ' 씨' : '옆집 이웃',
    nx: nx ? `${Math.floor(nx[0])}:${String(Math.round(nx[0] % 1 * 60)).padStart(2, '0')} ${J.ak[nx[2]] || ''}` : J.ak.home_rest,
    tr: J.tr[(n.uuid.charCodeAt(0) || 0) % J.tr.length],
  };
}
const pickOne = (a, n, salt) => a?.[((n.uuid.charCodeAt(1) || 0) + salt) % a.length];

// 선택 하나의 결과: 생활 활동, 외로움 풀기, 지갑, 흔적
async function apply(n, ch, v) {
  const fx = ch.fx || {};
  if (fx.act) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: fx.act, u: n.uuid, n: n.displayName } }));
  if (fx.comfort && PY) PY.comfort(n);
  let paid = 0;
  if (fx.won) paid = await G()?.ensureQuests?.().then(q => q.addWon(fx.won) ? fx.won : 0, () => 0) || 0;
  if (ch.e) { const t = trace(); t[n.uuid] = [day(), fill(ch.e, v)]; const k = Object.keys(t); if (k.length > 300) delete t[k[0]]; god().sv(); }
  return paid;
}
function result(kick, ch, v, paid) {
  card(`<div class="k">${esc(kick)}</div><p class="r" translate="no">${esc(fill(ch.r, v))}</p>${paid ? `<div class="w">${esc(fill(J.ui.won, { m: paid.toLocaleString() }))}</div>` : ''}`);
}

/** 새로 깃든 순간. n: 시민 객체. h: 그 사람 시계(시) */
export async function start(n, h) {
  if (!n || !n.plan || n.age < 19) return;
  J ||= await fetch(U('data/god/vignettes.json')).then(r => r.json());
  PY ||= await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).catch(() => null);
  const npc = await G()?.ensureNpc?.(); if (!npc || npc.life?.n !== n) return;
  run?.stop();
  const k0 = npc.life?.k || '', hr = h ?? (parseFloat(k0) || 12), v = vars(n, npc, hr);
  const st = PY ? PY.state(n) : null, sit = st ? (st.r.relief && st.p.lonely ? 'relief' : st.t.sit) : 'ok';
  const prev = trace()[n.uuid], today = prev?.[0] === day();
  const me = { n, k: k0, t0: Date.now(), beats: 0, f: null, e: null, stop: null };
  run = me;
  // 오늘의 소원(wish.js): 마음 상태에 맞는 소원 하나. 플레이어가 세상에서 직접 해 주면 이루어지고, 떠난 뒤 한 줄에도 남는다
  const ws = await import(U('god/wish.js')).then(W => W.start({ n, sit, v, npc, fill, onDone: e => { me.e = e; } })).catch(() => null);
  if (run !== me) return;
  const head = `<div class="k">${esc(J.ui.k0)}</div><div class="m"><span>${esc(J.ui.mind)}</span>: <span translate="no">${esc(J.mind[sit] || J.mind.ok)}</span>${st ? `, <span>삶의 만족</span> ${st.p.ls}/10` : ''}</div>`
    + (prev ? `<div class="bk" translate="no">${esc(fill(J.ui.back, { ...v, e: prev[1] }))}</div>` : '')
    + (ws ? `<div class="w"><span>${esc(J.ui.wish)}</span>: <span translate="no">${esc(ws)}</span></div>` : '');
  // 오늘 이미 이 사람의 아침 장면을 골랐으면 다시 묻지 않는다
  const sc = !today && pickOne(J.open[sit] || J.open[sit === 'relief' ? 'fine' : 'ok'], n, 0);
  if (sc) card(head + `<p class="t" translate="no">${esc(fill(sc.t, v))}</p>`, sc.c.map(c => fill(c.l, v)), async i => {
    const ch = sc.c[i]; if (!ch) return;
    me.f = ch.f; me.e = fill(ch.e, v); result(J.ui.k0, ch, v, await apply(n, ch, v));
  });
  else if (prev || ws) card(head);
  // 깃든 동안: 15초에 한 번 일과가 바뀌었는지만 본다. 떠나면 에필로그 한 줄.
  const tm = setInterval(() => {
    const L = npc.life;
    if (!L || L.n !== n) { me.stop(); if (!L || !L.n) card(`<div class="k">${esc(J.ui.k2)}</div><p class="r" translate="no">${esc(fill(J.ui.left, { ...v, e: me.e || J.ui.none }))}</p>`); return; }
    if (!me.k) { me.k = L.k; return; }
    if (D.hidden || D.getElementById('god-vg') || me.beats >= 2 || L.k === me.k || Date.now() - me.t0 < (me.beats ? 18e4 : 9e4)) return;
    me.k = L.k;
    const hh = parseFloat(L.k) || 12, ak = String(L.k).replace(/^[\d.]+/, ''), key = /exercise|hike|dog/.test(ak) ? 'outdoor' : ak === 'home_rest' && hh < 19 ? '' : ak;
    const b = key && pickOne(J.beat[key], n, me.beats + 1); if (!b) return;
    me.beats++; me.t0 = Date.now();
    const v2 = vars(n, npc, hh), when = `${Math.floor(hh)}:${String(Math.round(hh % 1 * 60)).padStart(2, '0')}`, kick = fill(J.ui.k1, { t: when, n: n.displayName });
    const fol = me.f ? `<div class="bk" translate="no">${esc(fill(me.f, v2))}</div>` : ''; me.f = null;
    card(`<div class="k" translate="no">${esc(kick)}</div>${fol}<p class="t" translate="no">${esc(fill(b.t, v2))}</p>`, b.c.map(c => fill(c.l, v2)), async i => {
      const ch = b.c[i]; if (!ch) return;
      me.e = fill(ch.e, v2); result(kick, ch, v2, await apply(n, ch, v2));
    });
  }, 15e3);
  me.stop = () => { clearInterval(tm); if (run === me) run = null; };
}
