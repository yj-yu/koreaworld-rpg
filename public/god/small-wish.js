// 작은 소원 (docs/STORY.md): 지금 깃든 몸의 상태(생활 욕구 life.js, 한국 시각, 지갑, 집까지 거리)에서
// 저절로 생기는 작은 바람 몇 개. 하지 않아도 아무 일 없고(선택), 해 주면 작은 경험치가 붙는다.
// 판정은 실제 놀이로만: 가게, 시민 대화가 보내는 koop:act 활동, 지갑이 늘어난 만큼, 집에서 마친 활동, 걸은 거리.
// 20초에 한 번 목록을 다시 보고, 1초 점검은 소원 상자(wish.js)의 것을 같이 쓴다. 그리기 코드 없음.
import { noWork } from '../lib/kr-occupation.js';
import { wishXp, giftOf } from './levels.js';
export { noWork };
const D = document;
const G = () => window.__game;
const L = s => window.__i18n?.tr?.(s) ?? s;
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
// 화면 시계(미니맵 옆)와 같은 시각: __game.clockH, 없으면 깃든 시민의 일과 시계, 그것도 없으면 실제 한국 시각
const hourKST = () => { const c = G()?.clockH?.(), s = G()?.npc?.simH; return c >= 0 ? c : Number.isFinite(s) ? s % 24 : (new Date().getUTCHours() + 9) % 24; }; // 하나의 게임 시계 (ui/menu.js clockH)
const seen = new Map(); // `${uuid}:${id}` -> 이룬 시각 (30분 동안 같은 소원은 다시 내지 않는다)

/** box: 붙일 자리(div), J: wishes.json, n: 깃든 시민. 반환 { tick(p, steps), stop(), count() } */
export function mount(box, J, n, onChange) {
  const S = J.sm || [], nw = noWork(n);
  const max = () => 3 + giftOf('small'), won1 = () => wishXp(J.smXp || 15); // 선물: 작은 소원 하나 더, 소원의 기쁨
  let list = [], won = null, home = null, tN = 0;
  const O = G()?.manifest?.origin, a = n.anchors?.home;
  if (O && a && Number.isFinite(+a.lat)) home = { x: (+a.lon - O.lon) * O.kx, z: -(+a.lat - O.lat) * O.kz };
  const need = () => G()?.life?.state?.n || null;
  const inH = (r, h) => r[0] <= r[1] ? h >= r[0] && h < r[1] : h >= r[0] || h < r[1];
  const ok = (c, N, h, w, p, loose) => {
    if (c.w && nw) return false;
    if (c.h && !(c.h[0] <= c.h[1] ? h >= c.h[0] && h < c.h[1] : h >= c.h[0] || h < c.h[1])) return false;
    if (!loose && c.need && (!N || !(N[c.need[0]] < c.need[1]))) return false;
    // 날씨 소원: tc = 지금 기온 [이상, 미만] (실황, 없으면 평년 추정), wx = 지금 날씨 모드 (rain, snow 등)
    if (c.tc) { const t = G()?.weather?.liveData?.tempC; if (!(t >= c.tc[0] && t < c.tc[1])) return false; }
    if (c.wx && G()?.weather?.mode !== c.wx) return false;
    if (c.nwx?.includes(G()?.weather?.mode)) return false; // nwx = 이 날씨에는 안 생김 (비 오는데 바람 쐬러 한 바퀴)
    if (c.won != null && !(w != null && w < c.won)) return false;
    if (c.k === 'home' && G()?.life?.home) home = G().life.home();
    if (c.k === 'home' && (!home || !p || Math.hypot(home.x - p.x, home.z - p.z) < 60)) return false;
    return !(Date.now() - (seen.get(n.uuid + ':' + c.id) || 0) < 18e5);
  };
  const urg = (c, N) => (c.need && N ? N[c.need[0]] : 60) - (c.h ? 10 : 0) - (c.tc || c.wx ? 25 : 0); // 날씨 소원은 지금만 생기므로 앞에
  const pick = () => {
    const N = need(), h = hourKST(), p = G()?.st?.pos, keep = list.filter(x => x.ok ? Date.now() - x.ok < 8000 : !x.c.h || inH(x.c.h, h)); // 시각이 지난 소원은 내린다 (아침 소원이 저녁까지 남지 않게)
    const ids = new Set(keep.map(x => x.c.id)), seenG = new Set();
    const cand = S.filter(c => !ids.has(c.id) && ok(c, N, h, won, p)).sort((x, y) => urg(x, N) - urg(y, N));
    for (const c of cand) { if (keep.length >= max()) break; if (c.g && (seenG.has(c.g) || keep.some(x => x.c.g === c.g))) continue; if (c.g) seenG.add(c.g); keep.push({ c, d: 0 }); }
    // 선물 '작은 소원 하나 더': 급한 바람이 모자라도 그 수만큼은 꼭 더 뜬다 (아직 급하지 않은 바람에서, 급한 순)
    const room = Math.min(max(), keep.filter(x => !x.more).length + giftOf('small'));
    if (keep.length < room) for (const c of S.filter(c => ok(c, N, h, won, p, 1)).sort((x, y) => urg(x, N) - urg(y, N))) { if (keep.length >= room) break; if (!keep.some(x => x.c.id === c.id || c.g && x.c.g === c.g)) keep.push({ c, d: 0, more: 1 }); }
    if (!keep.length && S.length) { const f = S.find(c => c.k === 'walk'); if (f && ok(f, N, h, won, p)) keep.push({ c: f, d: 0 }); }
    list = keep; draw();
  };
  const done = x => {
    if (x.ok) return; x.ok = Date.now(); seen.set(n.uuid + ':' + x.c.id, x.ok);
    const xp = x.xp = won1(); G()?.ensureQuests?.().then(q => q.addXp?.(xp, 0), () => {});
    draw();
  };
  const sub = x => x.ok ? `+${x.xp} XP` : x.c.k === 'walk' ? `${Math.round(x.d)}/${x.c.m}m` : x.c.k === 'earn' && won != null && x.w0 != null ? `${Math.max(0, x.c.v - (won - x.w0)).toLocaleString()}` : '';
  const draw = () => {
    box.innerHTML = list.length ? `<small>${esc(L(J.ui.small))}</small>` + list.map(x => `<div class="sw${x.ok ? ' ok' : ''}"><b>${x.ok ? '✓' : x.c.i}</b><span translate="no">${esc(L(x.c.t))}</span>${sub(x) ? `<em>${esc(sub(x))}</em>` : ''}</div>`).join('') : '';
    onChange?.();
  };
  const onAct = e => {
    const d = e.detail || {};
    if (d.fx === 'talk' && d.slot && d.work && !d.u) return;
    if (d.u && d.u === n.uuid) return;
    for (const x of list) if (!x.ok && x.c.k === 'act' && x.c.fx.includes(d.fx)) { done(x); break; }
  };
  addEventListener('koop:act', onAct);
  G()?.ensureQuests?.().then(q => { won = q.state.won; pick(); }, () => pick());
  pick();
  return {
    tick(p, steps) { // 1초마다 (wish.js)
      if (!p) return;
      if (++tN >= 20) { tN = 0; pick(); }
      let ch = 0;
      for (const x of list) {
        if (x.ok) continue;
        if (x.c.k === 'walk' && steps > .3) {
          x.d += steps; ch = 1;
          if (x.d >= x.c.m) done(x);
        }
      }
      const q = G()?.quests; const w = q && typeof q === 'object' ? q.state?.won : null;
      if (w != null) { if (won == null) won = w; for (const x of list) if (x.c.k === 'earn' && !x.ok) { if (x.w0 == null) x.w0 = w; if (w - x.w0 >= x.c.v) done(x); else ch = 1; } won = w; }
      if (ch) draw();
    },
    home(activity) {
      const h = hourKST();
      const x = list.find(x => !x.ok && x.c.home?.includes(activity) && (!x.c.h || inH(x.c.h, h)));
      if (x) done(x);
    },
    count: () => list.filter(x => !x.ok).length,
    stop() { removeEventListener('koop:act', onAct); box.innerHTML = ''; },
  };
}
