// A game of ten-pin bowling on a screen over the room, opened by interact/city-interact.js when a game is bought at a bowling alley and
// fetched only then. The lane, the ball and the pins are those of bowl-core.js; this file is the picture, the hands and the sheet.
//   Three presses throw a ball: where to stand and which way the ball should curve, then the moving arrow (direction), then the moving
//   bar (speed). Keys: A and D or the arrow keys to stand, Q to change the curve, Space or Enter to press, Esc to stop. Touch: the buttons.
//   The view follows the ball down the lane, as the cameras over real lanes do on the monitor; the small triangle shows the pins left.
import * as B from './bowl-core.js';

const KEY = 'seoulworld-rpg.ci.bowl', CAM = { back: 2.6, high: 1.5 }, SWING = 2.4 / 57.3, HOOKS = [0, -0.6, -1, 1, 0.6], HOOK_NAME = ['곧게', '왼쪽으로 조금 휘게', '왼쪽으로 크게 휘게', '오른쪽으로 크게 휘게', '오른쪽으로 조금 휘게'];
const tr = (s, v) => { let t = globalThis.__i18n?.tr?.(s) ?? s; if (v) for (const k in v) t = t.replaceAll(`{${k}}`, v[k]); return t; };

/** opens the game in `host` (the body); o: { sound(name), tone(f, len, vol), done(total, finished) }. Returns close() */
export function openBowling(host, o = {}) {
  const D = host.ownerDocument, el = (tag, cls, text, to) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; };
  const wrap = el('div', 'ci-game ci-bowl', null, host), cv = el('canvas', null, null, wrap), hud = el('div', 'ci-game-hud', '', wrap), bar = el('div', 'ci-bowl-bar', null, wrap), quit = el('button', 'ci-x', tr('닫기'), wrap);
  const left = el('button', null, '◀', bar), curve = el('button', 'ci-bowl-curve', '', bar), go = el('button', 'ci-bowl-go', '', bar), right = el('button', null, '▶', bar);
  left.setAttribute('aria-label', tr('왼쪽으로 서기')); right.setAttribute('aria-label', tr('오른쪽으로 서기'));
  const x = cv.getContext('2d'), rolls = [], said = new Set(), best = +(() => { try { return localStorage.getItem(KEY); } catch { return 0; } })() || 0;
  let W = 0, H = 0, raf = 0, last = performance.now(), phase = 'stand', stand = 0.2, hookI = 1, sweepT = 0, aim = 0, power = 0, pins = B.rack(), ball = null, wait = 0, closed = false, note = '', noteT = 0, acc = 0, rumble = 0, timer = 0, camY = 0;
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; } };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; observer?.observe(cv); fit();
  const lim = B.WIDE / 2 - B.BALL.r;

  function label() {
    const t = B.turn(rolls); curve.textContent = tr(HOOK_NAME[hookI]); go.textContent = tr(phase === 'stand' ? '던지기' : phase === 'aim' ? '방향 정하기' : phase === 'power' ? '세기 정하기' : '굴러가는 중');
    for (const b of [left, right, curve]) b.disabled = phase !== 'stand'; go.disabled = phase === 'roll' || phase === 'end';
    if (!t.over) hud.textContent = tr('{f}프레임 {b}구', { f: t.frame + 1, b: t.ball + 1 }) + '  ' + tr(phase === 'stand' ? '설 자리와 휘는 방향을 고르고 던지기를 누르세요' : phase === 'aim' ? '화살표가 원하는 쪽을 가리킬 때 누르세요' : phase === 'power' ? '막대가 원하는 세기일 때 누르세요' : '');
  }
  function press() {
    if (phase === 'stand') { phase = 'aim'; sweepT = 0; }
    else if (phase === 'aim') { aim = Math.sin(sweepT * 3.6) * SWING; phase = 'power'; sweepT = 0; }
    else if (phase === 'power') {
      power = 0.5 - 0.5 * Math.cos(sweepT * 4.2); ball = B.throwBall(stand, aim, B.SPEED.min + (B.SPEED.max - B.SPEED.min) * power, HOOKS[hookI]);
      phase = 'roll'; wait = 0; acc = 0; said.clear(); o.sound?.('tap');
    }
    label();
  }
  const move = d => { if (phase === 'stand') stand = Math.min(lim, Math.max(-lim, stand + d)); };
  const turnCurve = () => { if (phase === 'stand') { hookI = (hookI + 1) % HOOKS.length; label(); } };
  left.onclick = () => move(-0.05); right.onclick = () => move(0.05); curve.onclick = turnCurve; go.onclick = press;
  const key = e => {
    e.stopPropagation(); const c = e.code;
    if (c === 'Escape') { e.preventDefault(); close(); } else if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (!e.repeat) press(); }
    else if (c === 'KeyA' || c === 'ArrowLeft') { e.preventDefault(); move(-0.025); } else if (c === 'KeyD' || c === 'ArrowRight') { e.preventDefault(); move(0.025); } else if (c === 'KeyQ' && !e.repeat) turnCurve();
  };
  D.addEventListener('keydown', key, true); quit.onclick = () => close();

  function settle() {
    const t = B.turn(rolls), n = pins.filter(p => !p.up).length; rolls.push(n); const next = B.turn(rolls);          // the pins that fell in this roll
    note = ball.gutter && !n ? tr('거터') : n === 10 && t.fresh ? tr('스트라이크!') : pins.every(p => !p.up) ? tr('스페어!') : tr('{n}핀', { n }); noteT = 1.6;
    o.sound?.(n === 10 && t.fresh ? 'chime' : 'pay');
    if (next.over) return finish(next.total);
    pins = next.fresh ? B.rack() : B.sweep(pins); ball = null; phase = 'stand'; camY = 0; label();
  }
  function finish(total) {
    phase = 'end'; label(); if (total > best) try { localStorage.setItem(KEY, total); } catch {}
    hud.textContent = tr('게임 끝: {n}점 (이 기기 최고 {b}점)', { n: total, b: Math.max(best, total) });
    timer = setTimeout(() => close(total), 3200);
  }
  function close(total) {
    if (closed) return; closed = true; clearTimeout(timer); cancelAnimationFrame(raf); observer?.disconnect(); D.removeEventListener('keydown', key, true); wrap.remove();
    const sheet = B.score(rolls), sofar = [...sheet].reverse().find(f => f.total != null)?.total ?? 0; o.done?.(total ?? sofar, total != null);
  }

  // ---- the picture
  const P = (px, py, pz = 0) => { const d = Math.max(0.35, py - camY + CAM.back), f = H * 0.9 / d; return [W / 2 + px * f, H * 0.2 + (CAM.high - pz) * f, f]; };
  const quad = (a, b, c, d, fill) => { x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(c[0], c[1]); x.lineTo(d[0], d[1]); x.closePath(); x.fillStyle = fill; x.fill(); };
  function draw(now) {
    const hw = B.WIDE / 2, gw = hw + B.GUTTER, y0 = Math.max(-1.2, camY - CAM.back + 0.4), y1 = B.DECK;
    x.fillStyle = '#14161c'; x.fillRect(0, 0, W, H);
    const g = x.createLinearGradient(0, 0, 0, H * 0.24); g.addColorStop(0, '#0d0f14'); g.addColorStop(1, '#2a2f3c'); x.fillStyle = g; x.fillRect(0, 0, W, H * 0.24);
    quad(P(-gw - 2.2, y0), P(gw + 2.2, y0), P(gw + 2.2, y1), P(-gw - 2.2, y1), '#23262e');                // the neighbouring lanes, dark
    quad(P(-gw, y0), P(gw, y0), P(gw, y1), P(-gw, y1), '#3b3f48');                                          // gutters
    quad(P(-hw, y0), P(hw, y0), P(hw, y1), P(-hw, y1), '#d9b27a');                                          // maple and pine
    quad(P(-hw, Math.max(y0, 0)), P(hw, Math.max(y0, 0)), P(hw, B.OIL), P(-hw, B.OIL), 'rgba(255,255,255,.07)');   // the sheen of the oil
    x.strokeStyle = 'rgba(90,60,30,.35)'; x.lineWidth = 1; for (let i = -4; i <= 4; i++) { const a = P(i * hw / 5, y0), b = P(i * hw / 5, y1); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    if (y0 < 0) { const a = P(-hw, 0), b = P(hw, 0); x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    x.fillStyle = '#5b3a1e'; for (let i = -3; i <= 3; i++) { const yy = 4.57 - Math.abs(i) * 0.15; if (yy < y0) continue; const a = P(i * hw / 4 * 0.75, yy), s = Math.max(2, a[2] * 0.03); x.beginPath(); x.moveTo(a[0], a[1] - s * 1.6); x.lineTo(a[0] - s * 0.5, a[1]); x.lineTo(a[0] + s * 0.5, a[1]); x.fill(); }
    quad(P(-gw, y1, 0.9), P(gw, y1, 0.9), P(gw, y1, 0), P(-gw, y1, 0), '#0b0c10');                          // the pit
    // pins, far ones first
    for (const p of [...pins].filter(p => p.in).sort((a, b) => b.y - a.y)) {
      const a = P(p.x, p.y), r = a[2] * B.PIN.r;
      if (p.up) {
        x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(a[0], a[1], r * 1.2, r * 0.4, 0, 0, 7); x.fill();
        const h = a[2] * 0.381; x.fillStyle = '#f4f1ea'; x.beginPath(); x.ellipse(a[0], a[1] - h * 0.3, r, h * 0.32, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(a[0], a[1] - h * 0.82, r * 0.5, h * 0.2, 0, 0, 7); x.fill();
        x.fillRect(a[0] - r * 0.42, a[1] - h * 0.75, r * 0.84, h * 0.3); x.fillStyle = '#c62f2f'; x.fillRect(a[0] - r * 0.44, a[1] - h * 0.72, r * 0.88, h * 0.035); x.fillRect(a[0] - r * 0.44, a[1] - h * 0.65, r * 0.88, h * 0.035);
      } else { const ang = Math.atan2(p.vx || p.x - 0.01, p.vy || 1), L = a[2] * 0.19; x.strokeStyle = '#e4e0d6'; x.lineWidth = Math.max(2, r * 1.5); x.lineCap = 'round'; x.beginPath(); x.moveTo(a[0] - Math.sin(ang) * L, a[1] - Math.cos(ang) * L * 0.3); x.lineTo(a[0] + Math.sin(ang) * L, a[1] + Math.cos(ang) * L * 0.3); x.stroke(); }
    }
    // the ball, or where it will be let go
    const bx = ball ? ball.x : stand, by = ball ? ball.y : 0;
    if (!ball || !ball.gone) { const a = P(bx, by, B.BALL.r), r = a[2] * B.BALL.r, s = P(bx, by); x.fillStyle = 'rgba(0,0,0,.3)'; x.beginPath(); x.ellipse(s[0], s[1], r * 1.1, r * 0.35, 0, 0, 7); x.fill();
      const gr = x.createRadialGradient(a[0] - r * 0.35, a[1] - r * 0.4, r * 0.1, a[0], a[1], r); gr.addColorStop(0, '#7f8cff'); gr.addColorStop(1, '#1b1f6b'); x.fillStyle = gr; x.beginPath(); x.arc(a[0], a[1], r, 0, 7); x.fill(); }
    if (phase === 'stand' || phase === 'aim' || phase === 'power') {
      const ang = phase === 'aim' ? Math.sin(sweepT * 3.6) * SWING : phase === 'power' ? aim : 0, a = P(stand, 0.3), b = P(stand + Math.sin(ang) * 5, 0.3 + Math.cos(ang) * 5);
      x.strokeStyle = phase === 'stand' ? 'rgba(255,255,255,.35)' : '#fde047'; x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.setLineDash([]);
    }
    if (phase === 'power') { const v = 0.5 - 0.5 * Math.cos(sweepT * 4.2), bw = Math.min(260, W * 0.5), bx0 = (W - bw) / 2, byy = H * 0.86; x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(bx0 - 3, byy - 3, bw + 6, 20); x.fillStyle = v > 0.8 ? '#f87171' : v > 0.45 ? '#fde047' : '#86efac'; x.fillRect(bx0, byy, bw * v, 14); }
    // the pins left, as on the monitor over the lane
    { const s = Math.max(5, Math.min(W, H) * 0.014), ox = W - s * 7, oy = H * 0.16 + s * 5.5; x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(ox - s * 5, oy - s * 8.4, s * 10, s * 10);
      const set = B.rack(), up = new Set(pins.filter(p => p.up).map(p => p.n)); for (const q of set) { x.beginPath(); x.arc(ox + q.x / B.PITCH * s * 2.2, oy - (q.y - B.LANE) / B.ROW * s * 2.2, s * 0.8, 0, 7); x.fillStyle = up.has(q.n) ? '#f8fafc' : 'rgba(255,255,255,.16)'; x.fill(); } }
    // the sheet
    const sheet = B.score(rolls), cw = Math.min(64, (W - 16) / 10.6), sy = Math.max(34, H * 0.075), sx = (W - cw * 10.5) / 2; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (let f = 0; f < 10; f++) { const w = f === 9 ? cw * 1.5 : cw, cx = sx + f * cw; x.fillStyle = 'rgba(8,10,16,.72)'; x.fillRect(cx, sy, w - 2, 44); const fr = sheet[f];
      x.fillStyle = '#9aa7bd'; x.font = '10px Pretendard Variable, sans-serif'; x.fillText(String(f + 1), cx + 8, sy + 8);
      if (fr) { x.fillStyle = '#fff'; x.font = 'bold 13px Pretendard Variable, sans-serif'; x.fillText(B.marks(fr, f === 9).join(' '), cx + w / 2 + 4, sy + 13); if (fr.total != null) { x.fillStyle = '#fde047'; x.font = 'bold 15px Pretendard Variable, sans-serif'; x.fillText(String(fr.total), cx + w / 2, sy + 32); } } }
    if (noteT > 0) { x.fillStyle = `rgba(253,224,71,${Math.min(1, noteT)})`; x.font = `bold ${Math.round(H * 0.09)}px Pretendard Variable, sans-serif`; x.fillText(note, W / 2, H * 0.48); }
    void now;
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; fit(); sweepT += dt; noteT -= dt;
    if (phase === 'roll') {
      let moving = true; acc += dt; while (acc > 0 && moving) { moving = B.step(ball, pins, 1 / 240, said); acc -= 1 / 240; }
      if (said.has('pin')) { said.delete('pin'); o.tone?.(180 + Math.random() * 60, 0.09, 0.1, 'square'); }
      if (said.has('gutter')) { said.delete('gutter'); o.tone?.(70, 0.5, 0.08, 'sawtooth'); }
      if (!ball.gone && (rumble -= dt) < 0) { rumble = 0.22; o.tone?.(58, 0.2, 0.03, 'sine'); }
      camY = Math.min(B.LANE - 2.4, Math.max(camY, ball.gone ? camY : ball.y));
      if (!moving) { wait += dt; if (wait > 0.9) settle(); }
    }
    if (W && H) draw(now);
    if (!closed) raf = requestAnimationFrame(loop);
  }
  label(); raf = requestAnimationFrame(loop);
  return { close: () => close(), press, move, turnCurve, get rolls() { return rolls; }, get phase() { return phase; } };
}
