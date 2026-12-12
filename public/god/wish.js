// 오늘의 소원 (docs/STORY.md): 깃든 사람의 마음 상태(psyche.js 모형 추정)에 맞는 소원 하나를 정하고,
// 플레이어가 세상에서 직접 해 주면 이루어진다. 친구에게 가기, 쉬는 곳에 머무르기, 가게나 시민 대화(E 키), 알바로 벌기.
// 이루면: 외로운 사람은 오늘 외로움이 풀리고(psyche comfort, 상황판 집계에도 반영), 흔적 한 줄, 경험치, 신의 기록(소원을 들어준 사람 수).
// 번들 밖 모듈. vignette.js가 새로 깃들 때만 부른다. 소원이 있는 동안만 1초에 한 번 거리를 본다(그리기 코드 없음).
// 글: public/data/god/wishes.json (놀이용 글)
const D = document, U = p => new URL(p, D.baseURI).href;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);
const G = () => window.__game;
// 영어 화면: 틀 글을 먼저 사전(public/i18n/en.json)으로 바꾼 뒤 이름을 채운다 (채운 글은 사전 키와 맞지 않으므로)
const L = s => window.__i18n?.tr?.(s) ?? s;
const god = () => window.__god || { s: {}, sv() {} };
const CSS = `#god-wish{position:fixed;left:12px;bottom:206px;z-index:11;max-width:min(330px,70vw);padding:6px 12px 6px 10px;border-radius:14px;background:#1c1530e6;border:1px solid #fbbf2455;
color:#f1f5f9;font:600 12px/1.4 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;box-shadow:0 4px 14px #0005;pointer-events:none;transition:opacity .3s,border-color .3s}
#god-wish small{display:block;color:#fbbf24;font-size:10.5px;font-weight:800;letter-spacing:.04em}#god-wish em{font-style:normal;color:#c4b5fd;font-weight:700;margin-left:4px}
#god-wish.ok{border-color:#4ade80aa}#god-wish.ok small{color:#4ade80}body.photo-mode #god-wish{display:none}
body.mb-touch #god-wish{left:8px;bottom:calc(env(safe-area-inset-bottom,0px) + 274px);max-width:58vw;font-size:11.5px}
body.mb-touch.mb-land #god-wish{bottom:calc(env(safe-area-inset-bottom,0px) + 224px)}`;

let J = null, cur = null;

// 소원 대상 자리: 친구, 동료, 이웃은 그 사람이 있을 만한 곳, 나머지는 깃든 사람 자신의 장소
function spot(w, n, npc) {
  if (w.k !== 'meet' && w.k !== 'stay') return {};
  const rel = k => { const r = (n.rel || []).find(x => x[1] === k); return r && npc.who?.(r[0]); };
  const a = n.anchors || {};
  const at = w.to === 'f' ? (o => o && (o.anchors?.leisure || o.anchors?.home))(rel('f'))
    : w.to === 'c' ? (o => o && (o.anchors?.work || o.anchors?.home))(rel('c'))
    : w.to === 'nb' ? rel('n')?.anchors?.home
    : w.to === 'l' ? a.leisure || a.home : w.to === 'w' ? a.work : a.home;
  const O = G()?.manifest?.origin; if (!at || !O || !Number.isFinite(+at.lat)) return null;
  const x = (+at.lon - O.lon) * O.kx, z = -(+at.lat - O.lat) * O.kz;
  return { x, z, label: at.label || '' };
}

/** 깃든 순간 vignette.js가 부른다. 반환: 소원 한 줄(카드 머리에 넣을 글) 또는 null */
export async function start({ n, sit, v, npc, fill, onDone }) {
  stop();
  J ||= await fetch(U('data/god/wishes.json')).then(r => r.json());
  const s = god().s; s.w ||= {};
  if (s.w[n.uuid] === day()) return null; // 오늘 이 사람의 소원은 이미 들어줌
  const pool = J.w[sit] || J.w[sit === 'relief' ? 'fine' : 'ok'] || [];
  const h = (n.uuid.charCodeAt(2) || 0) + +day().slice(8);
  let w = null, at = null;
  for (let i = 0; i < pool.length && !w; i++) { const c = pool[(h + i) % pool.length], p = spot(c, n, npc); if (p) { w = c; at = p; } }
  if (!w) return null;
  const text = fill(L(w.t), v);
  if (!D.getElementById('god-wish-css')) { const st = D.createElement('style'); st.id = 'god-wish-css'; st.textContent = CSS; D.head.appendChild(st); }
  const el = D.createElement('div'); el.id = 'god-wish'; el.setAttribute('role', 'status'); D.body.appendChild(el);
  const me = { n, w, at, el, t: 0, won0: null, done: false };
  cur = me;
  G()?.ensureQuests?.().then(q => { me.won0 = q.state.won; }, () => {});
  const dirOf = (x, z, p) => L(J.ui.dirs[Math.round(((Math.atan2(x - p.x, p.z - z) * 57.3 + 360) % 360) / 45) & 7]);
  const show = sub => { el.innerHTML = `<small><span>${esc(fill(L(J.ui.k), v))}</span></small><span translate="no">${esc(text)}</span>${sub ? `<em>${sub}</em>` : ''}`; };
  show('');
  const finish = async () => {
    if (me.done) return; me.done = true;
    s.w[n.uuid] = day(); s.wn = (s.wn || 0) + 1; (s.wd ||= {})[day()] = (s.wd[day()] || 0) + 1;
    for (const k of Object.keys(s.wd)) if (k !== day()) delete s.wd[k];
    const k = Object.keys(s.w); if (k.length > 300) delete s.w[k[0]];
    // 인연: 같은 사람의 소원을 다른 날 들어줄수록 깊어진다 (s.b[uuid] = [횟수, 마지막 날]). 피드에 그 뒤 이야기가 이어지고 보너스가 커진다
    const B = s.b ||= {}, bn = (B[n.uuid]?.[0] || 0) + 1; delete B[n.uuid]; B[n.uuid] = [bn, day()]; // 맨 뒤로 옮겨 오래된 것부터 지운다
    const kb = Object.keys(B); if (kb.length > 200) delete B[kb[0]];
    const xp = J.xp + (J.bondXp || 0) * (Math.min(bn, 3) - 1);
    if (w.comfort || bn >= 2) await import(U('npc/psyche.js')).then(m => m.load(D.baseURI)).then(P => P.comfort(n)).catch(() => {});
    const e = fill(w.e, v), t = s.t ||= {}; t[n.uuid] = [day(), e];
    if (w.p) { const fp = s.fp ||= {}; fp[n.uuid] = [day(), fill(w.p, v)]; const k2 = Object.keys(fp); if (k2.length > 100) delete fp[k2[0]]; } // 피드에 그 사람이 쓰는 글(public/phone/feed.js)
    god().sv();
    // 하루 목표(J.goal명): 채운 날 연속 일수(s.ws = { d: 마지막 달성일, n })에 따라 보너스
    let gl = '';
    if (s.wd[day()] === J.goal) {
      const y = new Date(Date.now() + 9 * 36e5 - 864e5).toISOString().slice(0, 10), ws = s.ws ||= { d: '', n: 0 };
      ws.n = ws.d === y ? ws.n + 1 : 1; ws.d = day(); god().sv();
      const gx = J.goalXp * Math.min(ws.n, 5);
      G()?.ensureQuests?.().then(q => q.addXp?.(gx, J.goalWon), () => {});
      gl = fill(L(J.ui.goal), { s: ws.n, x: gx, w: J.goalWon.toLocaleString() });
    }
    G()?.ensureQuests?.().then(q => q.addXp?.(xp, 0), () => {});
    el.classList.add('ok'); el.innerHTML = `<small>${esc(fill(L(J.ui.done), v))}</small><span translate="no">${esc(fill(L(w.r), v))}</span><em>${esc(fill(L(J.ui.xp), { x: xp }))}</em>${bn > 1 ? `<small>🤝 ${esc(fill(L(bn === 3 ? J.ui.bondUp : J.ui.bondLv), { n: v.n, b: Math.min(bn, 3) }))}</small>` : ''}<small>${esc(fill(L(J.ui.today), { c: s.wd[day()], g: J.goal }))}</small>${gl ? `<small>🎉 ${esc(gl)}</small>` : ''}`;
    onDone?.(e);
    setTimeout(() => { if (cur === me) stop(); }, 12000);
  };
  // 가게와 시민 대화가 보내는 활동. 깃든 사람 자신의 장면 선택(u가 그 사람)은 세지 않는다
  const onAct = e => { const d = e.detail || {}; if (!me.done && w.k === 'act' && w.fx.includes(d.fx) && d.u !== n.uuid) finish(); };
  addEventListener('koop:act', onAct);
  const tm = setInterval(() => {
    const L = npc.life; if (!L || L.n !== n) return stop();
    if (me.done || D.hidden) return;
    const p = G()?.st?.pos; if (!p) return;
    if (w.k === 'earn') {
      G()?.ensureQuests?.().then(Q => { if (me.won0 == null) me.won0 = Q.state.won; const left = w.v - (Q.state.won - me.won0); left <= 0 ? finish() : show(esc(fill(L(J.ui.earn), { m: left.toLocaleString() }))); }, () => {});
      return;
    }
    if (w.k === 'act') return;
    const d = Math.hypot(at.x - p.x, at.z - p.z);
    if (w.k === 'meet') return d <= 35 ? finish() : show(`${Math.round(d)}m ${dirOf(at.x, at.z, p)}`);
    if (d <= 40) { me.t++; if (me.t >= w.s) return finish(); show(esc(fill(L(J.ui.stay), { s: w.s - me.t }))); }
    else show(`${Math.round(d)}m ${dirOf(at.x, at.z, p)}`);
  }, 1000);
  me.stop = () => { clearInterval(tm); removeEventListener('koop:act', onAct); el.remove(); };
  return text;
}

export function stop() { if (cur) { const c = cur; cur = null; c.stop?.(); } }
