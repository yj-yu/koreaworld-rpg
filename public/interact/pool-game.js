// A round of four-ball carom on a screen over the room, opened by interact/city-interact.js when table time is bought at a pool hall and
// fetched only then. The table and the balls are those of pool-core.js; this file is the picture, the hands and the count.
//   Aim by moving the pointer or dragging on the table (the line shows what the cue ball meets first), or with A and D; the button, Space
//   or Enter starts the moving bar and the second press strikes with that strength. Esc stops. SHOTS strokes make the round (an estimate
//   of what one plays alone in the paid time; a real hour holds more).
import * as P from './pool-core.js';

export const SHOTS = 15;
const KEY = 'seoulworld-rpg.ci.pool', COL = ['#f7f4ea', '#f2c531', '#c9302c', '#c9302c'];
const tr = (s, v) => { let t = globalThis.__i18n?.tr?.(s) ?? s; if (v) for (const k in v) t = t.replaceAll(`{${k}}`, v[k]); return t; };

/** opens the game in `host`; o: { sound(name), tone(f, len, vol, type), done(points, finished, shots) }. Returns a handle (close, aim, press) */
export function openPool(host, o = {}) {
  const D = host.ownerDocument, el = (tag, cls, text, to) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; };
  const wrap = el('div', 'ci-game ci-bowl ci-pool', null, host), cv = el('canvas', null, null, wrap), hud = el('div', 'ci-game-hud', '', wrap), bar = el('div', 'ci-bowl-bar', null, wrap), quit = el('button', 'ci-x', tr('닫기'), wrap);
  const left = el('button', null, '↺', bar), go = el('button', 'ci-bowl-go', '', bar), right = el('button', null, '↻', bar);
  left.setAttribute('aria-label', tr('왼쪽으로 돌리기')); right.setAttribute('aria-label', tr('오른쪽으로 돌리기'));
  const x = cv.getContext('2d'), balls = P.setUp(), seen = new Set(), best = +(() => { try { return localStorage.getItem(KEY); } catch { return 0; } })() || 0;
  let W = 0, H = 0, raf = 0, last = performance.now(), phase = 'aim', ang = Math.PI, sweepT = 0, shots = 0, pts = 0, acc = 0, wait = 0, note = '', noteT = 0, closed = false, timer = 0, tall = false, s = 1, ox = 0, oy = 0;
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; } tall = H > W; const top = tall ? 82 : 46, bottom = 64, m = 22, L = tall ? H - top - bottom - 2 * m : W - 2 * m, S = tall ? W - 2 * m : H - top - bottom - 2 * m; s = Math.max(1, Math.min(L / P.LONG, S / P.SHORT)); ox = (W - (tall ? P.SHORT : P.LONG) * s) / 2; oy = top + (H - top - bottom - (tall ? P.LONG : P.SHORT) * s) / 2; };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; observer?.observe(cv); fit();
  // table metres <-> canvas pixels; on a tall screen the long side stands upright
  const px = (tx, ty) => (tall ? [ox + ty * s, oy + (P.LONG - tx) * s] : [ox + tx * s, oy + ty * s]);
  const tb = (cx, cy) => (tall ? [P.LONG - (cy - oy) / s, (cx - ox) / s] : [(cx - ox) / s, (cy - oy) / s]);

  function label() {
    go.textContent = tr(phase === 'aim' ? '치기' : phase === 'power' ? '세기 정하기' : '굴러가는 중'); go.disabled = phase === 'roll' || phase === 'end'; left.disabled = right.disabled = phase !== 'aim';
    if (phase !== 'end') hud.textContent = tr('{s}/{t}번째  {n}점', { s: Math.min(SHOTS, shots + 1), t: SHOTS, n: pts }) + '  ' + tr(phase === 'aim' ? '흰 공으로 빨간 공 두 개를 모두 맞히세요. 노란 공은 피하세요' : phase === 'power' ? '막대가 원하는 세기일 때 누르세요' : '');
  }
  function press() {
    if (phase === 'aim') { phase = 'power'; sweepT = 0; }
    else if (phase === 'power') { const power = 0.5 - 0.5 * Math.cos(sweepT * 3.6); P.strike(balls, P.WHITE, ang, power); phase = 'roll'; seen.clear(); acc = 0; wait = 0; o.tone?.(900, 0.03, 0.12, 'square'); }
    label();
  }
  const turn = d => { if (phase === 'aim') ang += d; };
  const point = e => { if (phase !== 'aim') return; const r = cv.getBoundingClientRect(), [tx, ty] = tb(e.clientX - r.left, e.clientY - r.top), c = balls[P.WHITE]; if (Math.hypot(tx - c.x, ty - c.y) > P.R) ang = Math.atan2(ty - c.y, tx - c.x); };
  cv.onpointermove = e => { if (e.pointerType === 'mouse' || e.buttons) point(e); }; cv.onpointerdown = point;
  left.onclick = () => turn(-0.035); right.onclick = () => turn(0.035); go.onclick = press;
  const key = e => {
    e.stopPropagation(); const c = e.code, fine = e.shiftKey ? 0.004 : 0.017;
    if (c === 'Escape') { e.preventDefault(); close(); } else if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (!e.repeat) press(); }
    else if (c === 'KeyA' || c === 'ArrowLeft') { e.preventDefault(); turn(-fine); } else if (c === 'KeyD' || c === 'ArrowRight') { e.preventDefault(); turn(fine); }
  };
  D.addEventListener('keydown', key, true); quit.onclick = () => close();

  function settle() {
    const j = P.judge(seen, P.WHITE); shots++; pts = Math.max(0, pts + j.pts);
    note = tr(j.why === 'point' ? '득점!' : j.why === 'foul' ? '파울: 노란 공을 맞혔어요' : j.why === 'one' ? '빨간 공 하나만 맞았어요' : '빗나갔어요'); noteT = 1.5; o.sound?.(j.why === 'point' ? 'chime' : 'tap');
    if (shots >= SHOTS) { phase = 'end'; label(); if (pts > best) try { localStorage.setItem(KEY, pts); } catch {} hud.textContent = tr('끝: {s}번 쳐서 {n}점 (이 기기 최고 {b}점)', { s: shots, n: pts, b: Math.max(best, pts) }); timer = setTimeout(() => close(true), 3000); return; }
    phase = 'aim'; label();
  }
  function close(finished) {
    if (closed) return; closed = true; clearTimeout(timer); cancelAnimationFrame(raf); observer?.disconnect(); D.removeEventListener('keydown', key, true); wrap.remove(); o.done?.(pts, finished === true, shots);
  }

  function draw() {
    x.fillStyle = '#15171d'; x.fillRect(0, 0, W, H);
    const [x0, y0] = px(tall ? P.LONG : 0, 0), tw = (tall ? P.SHORT : P.LONG) * s, th = (tall ? P.LONG : P.SHORT) * s, rim = Math.max(8, s * 0.07);
    x.fillStyle = '#5a3a22'; x.fillRect(x0 - rim, y0 - rim, tw + 2 * rim, th + 2 * rim); x.fillStyle = '#1f6f54'; x.fillRect(x0 - rim * 0.35, y0 - rim * 0.35, tw + rim * 0.7, th + rim * 0.7); x.fillStyle = '#2b8a68'; x.fillRect(x0, y0, tw, th);
    x.fillStyle = '#e9dcc0'; for (let i = 1; i < 8; i++) for (const yy of [-0.045, P.SHORT + 0.045]) { const p = px(P.LONG * i / 8, yy); x.beginPath(); x.arc(p[0], p[1], 2, 0, 7); x.fill(); }
    for (let i = 1; i < 4; i++) for (const xx of [-0.045, P.LONG + 0.045]) { const p = px(xx, P.SHORT * i / 4); x.beginPath(); x.arc(p[0], p[1], 2, 0, 7); x.fill(); }
    if (phase === 'aim' || phase === 'power') {
      const c = balls[P.WHITE], t = P.sight(balls, P.WHITE, ang), a = px(c.x, c.y), b = px(t.x, t.y); x.strokeStyle = 'rgba(255,255,255,.6)'; x.lineWidth = 1.5; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.setLineDash([]);
      x.beginPath(); x.arc(b[0], b[1], P.R * s, 0, 7); x.strokeStyle = 'rgba(255,255,255,.7)'; x.stroke();
      const back = px(c.x - Math.cos(ang) * (0.06 + (phase === 'power' ? 0.1 * (0.5 - 0.5 * Math.cos(sweepT * 3.6)) : 0)), c.y - Math.sin(ang) * (0.06 + (phase === 'power' ? 0.1 * (0.5 - 0.5 * Math.cos(sweepT * 3.6)) : 0))), end = px(c.x - Math.cos(ang) * 0.75, c.y - Math.sin(ang) * 0.75);
      x.strokeStyle = '#d8b98a'; x.lineWidth = Math.max(3, s * 0.012); x.lineCap = 'round'; x.beginPath(); x.moveTo(back[0], back[1]); x.lineTo(end[0], end[1]); x.stroke();
    }
    balls.forEach((b, i) => { const p = px(b.x, b.y), r = P.R * s; x.fillStyle = 'rgba(0,0,0,.28)'; x.beginPath(); x.arc(p[0] + r * 0.18, p[1] + r * 0.22, r, 0, 7); x.fill(); const g = x.createRadialGradient(p[0] - r * 0.35, p[1] - r * 0.35, r * 0.1, p[0], p[1], r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, COL[i]); g.addColorStop(1, COL[i]); x.fillStyle = g; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); });
    if (phase === 'power') { const v = 0.5 - 0.5 * Math.cos(sweepT * 3.6), bw = Math.min(240, W * 0.5), bx = (W - bw) / 2, by = H - 84; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(bx - 3, by - 3, bw + 6, 18); x.fillStyle = v > 0.8 ? '#f87171' : v > 0.45 ? '#fde047' : '#86efac'; x.fillRect(bx, by, bw * v, 12); }
    if (noteT > 0) { x.fillStyle = `rgba(253,224,71,${Math.min(1, noteT)})`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${Math.round(Math.min(W, H) * 0.07)}px Pretendard Variable, sans-serif`; x.fillText(note, W / 2, H / 2); }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; fit(); sweepT += dt; noteT -= dt;
    if (phase === 'roll') {
      let moving = true; acc += dt; while (acc > 0 && moving) { moving = P.step(balls, 1 / 240, P.WHITE, seen); acc -= 1 / 240; }
      if (seen.delete('kiss!')) o.tone?.(1400, 0.03, 0.09, 'triangle'); if (seen.delete('rail!')) o.tone?.(160, 0.05, 0.05, 'sine');
      if (!moving) { wait += dt; if (wait > 0.5) settle(); }
    }
    if (W && H) draw();
    if (!closed) raf = requestAnimationFrame(loop);
  }
  label(); raf = requestAnimationFrame(loop);
  return { close: () => close(), press, turn, aim: a => { if (phase === 'aim') ang = a; }, balls, get phase() { return phase; }, get shots() { return shots; }, get points() { return pts; } };
}
