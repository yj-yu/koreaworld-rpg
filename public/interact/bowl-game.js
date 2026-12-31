// A game of ten-pin bowling on a screen over the room, opened by interact/city-interact.js when a game is bought at a bowling alley and
// fetched only then. The lane, the ball and the pins are those of bowl-core.js; this file is the picture, the hands and the sheet.
//   Three presses throw a ball: where to stand and which way the ball should curve, then the moving arrow (direction), then the moving
//   bar (speed). Keys: A and D or the arrow keys to stand, Q to change the curve, Space or Enter to press, Esc to stop. Touch: the buttons.
//   The view follows the ball down the lane, as the cameras over real lanes do on the monitor; the small triangle shows the pins left.

const KEY = 'seoulworld-rpg.ci.bowl', CAM = { back: 2.6, high: 1.5 }, SWING = 2.4 / 57.3, HOOKS = [0, -0.6, -1, 1, 0.6], HOOK_NAME = ['곧게', '왼쪽으로 조금 휘게', '왼쪽으로 크게 휘게', '오른쪽으로 크게 휘게', '오른쪽으로 조금 휘게'];
const tr = (s, v) => { let t = globalThis.__i18n?.tr?.(s) ?? s; if (v) for (const k in v) t = t.replaceAll(`{${k}}`, v[k]); return t; };

// Coordinates in the canvas, which sits between the instructions and controls.
// Small screens put the pin monitor below the ten frames, in the right gutter.
export function laneLayout(w, h) {
  const beside = w >= 480, shallow = h < 240;
  const top = shallow ? 50 : 64, sy = shallow ? 4 : 7;
  const cw = Math.min(64, (w - 14 - (beside ? 66 : 0)) / 10.5);
  const sx = Math.min((w - cw * 10.5) / 2, w - (beside ? 73 : 7) - cw * 10.5);
  const radius = shallow ? 4 : 5;
  const px = w - radius * 5 - 8, py = (beside ? top / 2 : top + 30) + radius * 3.3;
  const horizon = top + (h - top) * .10;
  const depth = Math.max(1, Math.min((h - top) * 1.07, (h - top - 32) * 1.27));
  return { top, sy, cw, sx, radius, px, py, horizon, depth, meter: h - 24 };
}

// Show the direction on the boards and a short estimate of the hook. Stop
// before the pins, so players still have to read the rack. Never move a real ball.
export function guide(B, stand, aim, speed, hook) {
  const sample = B.throwBall(stand, aim, speed, hook), empty = [], path = [];
  let target = .6;
  for (let i = 0; i < 90 && target <= 16; i++) {
    const x = sample.x, y = sample.y;
    B.step(sample, empty, 1 / 24);
    if (sample.gutter) {
      // Even a wide throw has an aiming arrow. End it at the gutter lip.
      path.push([Math.sign(sample.x) * B.WIDE / 2, y]);
      break;
    }
    if (sample.y >= target) {
      path.push([x + (sample.x - x) * (target - y) / (sample.y - y), target]);
      target = target < 1 ? 5 : target + 2;
    }
  }
  return path;
}

// Reserve a usable canvas before the wallet commits. No key listeners,
// visible controls or animation frames until the player has paid.
export function prepareBowling(D, rules) {
  const cv = D.createElement('canvas'), ctx = cv.getContext('2d');
  if (!ctx) throw new Error('Bowling needs a 2D canvas');
  return options => openBowling(D, cv, ctx, rules, options);
}

function openBowling(D, cv, x, B, o) {
  const el = (tag, cls, text, to) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; };
  const previous = D.activeElement;
  const wrap = el('div', 'ci-game ci-bowl', null, D.body);
  wrap.appendChild(cv);
  const hud = el('div', 'ci-game-hud', '', wrap), bar = el('div', 'ci-bowl-bar', null, wrap), quit = el('button', 'ci-x', tr('닫기'), wrap);
  wrap.setAttribute('role', 'dialog');
  wrap.setAttribute('aria-modal', 'true');
  wrap.setAttribute('aria-label', tr('볼링'));
  hud.setAttribute('aria-live','polite');
  const left = el('button', 'ci-bowl-step', null, bar), curve = el('button', 'ci-bowl-curve', '', bar), go = el('button', 'ci-bowl-go', '', bar), right = el('button', 'ci-bowl-step', null, bar);
  left.setAttribute('aria-label', tr('왼쪽으로 서기')); right.setAttribute('aria-label', tr('오른쪽으로 서기'));
  const rolls = [], said = new Set(), best = +(() => { try { return localStorage.getItem(KEY); } catch { return 0; } })() || 0;
  let W = 0, H = 0, raf = 0, last = performance.now(), phase = 'stand', stand = 0.2, hookI = 1, sweepT = 0, aim = 0, pins = B.rack(), ball = null, wait = 0, closed = false, note = '', noteT = 0, acc = 0, rumble = 0, timer = 0, camY = 0;
  const rack = B.rack();
  let lens, sheet, marks, frame, backing;
  const floor = D.createElement('canvas'), brush = floor.getContext('2d', { alpha:false });
  if (brush) {
    floor.setAttribute('aria-hidden', 'true');
    floor.className = 'ci-bowl-floor';
    wrap.appendChild(floor);
  }
  function wake() {
    if (!closed && !raf) {
      last = performance.now();
      raf = requestAnimationFrame(loop);
    }
  }
  function fit() {
    const w = cv.clientWidth, h = cv.clientHeight;
    if (w && h && (w !== W || h !== H)) {
      W = cv.width = w; H = cv.height = h;
      lens = laneLayout(W,H);
      if (brush) { floor.width = W; floor.height = H; }
      backing = null;
      wake();
    }
  }
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null;
  observer?.observe(cv);
  if (!observer) D.defaultView?.addEventListener('resize',fit);
  fit();
  const lim = B.WIDE / 2 - B.BALL.r;

  function label() {
    const t = B.turn(rolls); curve.textContent = tr(HOOK_NAME[hookI]); go.textContent = tr(phase === 'stand' ? '던지기' : phase === 'aim' ? '방향 정하기' : phase === 'power' ? '세기 정하기' : '굴러가는 중');
    for (const b of [left, right, curve]) b.disabled = phase !== 'stand'; go.disabled = phase === 'roll' || phase === 'end';
    sheet = B.score(rolls);
    marks = sheet.map((fr, i) => B.marks(fr, i === 9).join(' '));
    frame = t.over ? 10 : t.frame + 1;
    if (!t.over) {
      hud.textContent = '';
      el('strong', null, tr('{f}프레임 {b}구', { f: frame, b: t.ball + 1 }), hud);
      el('span', null, tr(phase === 'stand' ? '설 자리와 휘는 방향을 고르고 던지기를 누르세요' :
        phase === 'aim' ? '화살표가 원하는 쪽을 가리킬 때 누르세요' :
        phase === 'power' ? '막대가 원하는 세기일 때 누르세요' : ''), hud);
    }
    wake();
  }
  const strength = () => .5 - .5 * Math.cos(sweepT * 4.2);
  const speed = v => B.SPEED.min + (B.SPEED.max - B.SPEED.min) * v;
  function press() {
    if (phase === 'stand') { phase = 'aim'; sweepT = 0; }
    else if (phase === 'aim') { aim = Math.sin(sweepT * 3.6) * SWING; phase = 'power'; sweepT = 0; }
    else if (phase === 'power') {
      ball = B.throwBall(stand, aim, speed(strength()), HOOKS[hookI]);
      phase = 'roll'; wait = 0; acc = 0; said.clear(); o.sound?.('tap');
    }
    label();
  }
  const move = d => { if (phase === 'stand') { stand = Math.min(lim, Math.max(-lim, stand + d)); wake(); } };
  const turnCurve = () => { if (phase === 'stand') { hookI = (hookI + 1) % HOOKS.length; label(); } };
  left.onclick = () => move(-0.05); right.onclick = () => move(0.05); curve.onclick = turnCurve; go.onclick = press;
  const key = e => {
    e.stopPropagation(); const c = e.code;
    if (c === 'Tab') {
      e.preventDefault();
      const allowed = [left, curve, go, right, quit].filter(b => !b.disabled);
      const i = allowed.indexOf(D.activeElement);
      allowed[(i + (e.shiftKey ? -1 : 1) + allowed.length) % allowed.length].focus();
      return;
    }
    if ((c === 'Enter' || c === 'Space') && [left, curve, right, quit].includes(e.target)) return;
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
    timer = setTimeout(close, 3200);
  }
  function close() {
    if (closed) return; closed = true; clearTimeout(timer); cancelAnimationFrame(raf); observer?.disconnect(); D.defaultView?.removeEventListener('resize',fit); D.removeEventListener('keydown', key, true); wrap.remove();
    floor.width = cv.width = 0;
    const sofar = sheet.findLast(f => f.total != null)?.total ?? 0;
    o.done?.(sofar, phase === 'end');
    const target = previous?.isConnected ? previous : D.querySelector?.('.ci-prompt');
    target?.focus?.({ preventScroll:true });
  }

  // ---- the picture
  const P = (px, py, pz = 0) => { const d = Math.max(0.35, py - camY + CAM.back), f = lens.depth / d; return [W / 2 + px * f, lens.horizon + (CAM.high - pz) * f, f]; };
  const quad = (a, b, c, d, fill, ctx) => { ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.lineTo(c[0], c[1]); ctx.lineTo(d[0], d[1]); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); };
  // As the camera follows the ball, the projected boards are fixed. Reveal
  // the pit by moving the far cut, not by repainting the varnish every frame.
  function boards(ctx, hw, gw, y0, y1) {
    const { horizon } = lens;
    const rail = (l, r, color) => quad(P(l, y0), P(r, y0), P(r, y1), P(l, y1), color, ctx);
    const room = ctx.createLinearGradient(0, horizon, 0, H);
    room.addColorStop(0, '#142134'); room.addColorStop(1, '#34415a');
    // Two dim adjacent lanes, with edge lights in the troughs.
    for (const side of [-1,1]) {
      rail(side * (gw + .09), side * (gw + .09 + B.WIDE), room);
      rail(side * gw, side * (gw + .022), '#79b6d5');
      rail(side * (gw + .09 + B.WIDE), side * (gw + .12 + B.WIDE), '#65829b');
    }
    rail(-gw, gw, '#091322');
    const wood = ctx.createLinearGradient(0, horizon, 0, H);
    wood.addColorStop(0, '#aa7449'); wood.addColorStop(.23, '#f1c788');
    wood.addColorStop(.72, '#ce9456'); wood.addColorStop(1, '#f3c88b');
    rail(-hw, hw, wood);
    for (let i = -4; i < 5; i++) {
      const start = i * hw / 5;
      rail(start, start + hw / 10, i % 2 ? '#fff1ca20' : '#81442013');
    }
    ctx.strokeStyle = 'rgba(90,60,30,.35)'; ctx.lineWidth = 1; for (let i = -4; i <= 4; i++) { const a = P(i * hw / 5, y0), b = P(i * hw / 5, y1); ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); }
  }
  function scene(x, travelling) {
    const hw = B.WIDE / 2, gw = hw + B.GUTTER, y0 = Math.max(-1.2, camY - CAM.back + 0.4), y1 = B.DECK;
    const { horizon } = lens;
    x.fillStyle = '#141d2d';
    x.fillRect(0, lens.top, W, travelling ? Math.ceil(P(0, y1)[1]) - lens.top : H);
    const g = x.createLinearGradient(0, lens.top, 0, horizon + 18);
    g.addColorStop(0, '#111b2d'); g.addColorStop(.72, '#384f71'); g.addColorStop(1, '#0a1420');
    x.fillStyle = g; x.fillRect(0, lens.top, W, horizon + 18 - lens.top);
    if (!travelling) boards(x, hw, gw, y0, y1);
    quad(P(-hw, Math.max(y0, 0)), P(hw, Math.max(y0, 0)), P(hw, B.OIL), P(-hw, B.OIL), 'rgba(255,255,255,.07)', x);   // the sheen of the oil
    if (y0 < 0) { const a = P(-hw, 0), b = P(hw, 0); x.strokeStyle = '#1b1b1b'; x.lineWidth = 3; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
    x.fillStyle = '#5b3a1e'; for (let i = -3; i <= 3; i++) { const yy = 4.57 - Math.abs(i) * 0.15; if (yy < y0) continue; const a = P(i * hw / 4 * 0.75, yy), s = Math.max(2, a[2] * 0.03); x.beginPath(); x.moveTo(a[0], a[1] - s * 1.6); x.lineTo(a[0] - s * 0.5, a[1]); x.lineTo(a[0] + s * 0.5, a[1]); x.fill(); }
    quad(P(-gw, y1, 0.9), P(gw, y1, 0.9), P(gw, y1, 0), P(-gw, y1, 0), '#0b0c10', x);                          // the pit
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
    const { sy, sx, top, cw, radius: s, px, py } = lens;
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillStyle = '#0b1320'; x.fillRect(0, 0, W, top);
    for (let i = 0; i < 10; i++) {
      const w = cw * (i === 9 ? 1.5 : 1) - 2, left = sx + i * cw, mid = left + w / 2;
      const current = i + 1 === frame, fr = sheet[i];
      x.fillStyle = current ? '#2d4053' : '#152234';
      x.fillRect(left, sy, w, top - 2 * sy);
      if (current) { x.fillStyle = '#f5c542'; x.fillRect(left, sy, w, 2); }
      x.font = '600 12px system-ui, sans-serif'; x.fillStyle = current ? '#ffdf7d' : '#becfe1';
      x.fillText(String(i + 1), mid, sy + 9);
      if (!fr) continue;
      x.fillStyle = '#f8fafc'; x.fillText(marks[i], mid, top / 2 + 1, w - 2);
      if (fr.total != null) {
        x.fillStyle = '#ffdf7d';
        x.font = 'bold 14px system-ui, sans-serif';
        x.fillText(String(fr.total), mid, top - sy - 8, w - 2);
      }
    }
    x.fillStyle = '#0a1323da';
    x.fillRect(px - 5*s, py - 8.3*s, s * 10, s * 10);
    for (const q of rack) {
      x.beginPath();
      x.arc(px + q.x / B.PITCH * s * 2.2, py - (q.y - B.LANE) / B.ROW * s * 2.2, s * .78, 0, 7);
      x.fillStyle = pins.some(p => p.n === q.n && p.up) ? '#ecf7ff' : '#36445a';
      x.fill();
    }
  }
  function draw() {
    // While aiming, only the guide and meter change. During the roll the
    // boards still fill the same rays, but the deck and pins approach.
    if (brush) {
      x.clearRect(0, 0, W, H);
      if (phase === 'roll' || phase === 'end') {
        if (backing !== 'boards') {
          const hw = B.WIDE / 2;
          brush.fillStyle = '#141d2d';
          brush.fillRect(0, 0, W, H);
          boards(brush, hw, hw + B.GUTTER, camY - CAM.back + .4, camY + 10000);
          backing = 'boards';
        }
        scene(x, true);
      } else if (backing !== stand) {
        scene(brush, false);
        backing = stand;
      }
    } else scene(x, false);
    if (phase === 'stand' || phase === 'aim' || phase === 'power') {
      const ang = phase === 'aim' ? Math.sin(sweepT * 3.6) * SWING : phase === 'power' ? aim : 0;
      const v = phase === 'power' ? strength() : .5;
      const path = guide(B, stand, ang, speed(v), HOOKS[hookI]).map(([px, py]) => P(px,py));
      if (path.length >= 2) {
        const [a,b] = path;
        const outside = path.length < 3;
        x.save();
        x.translate(b[0],b[1]);
        x.rotate(Math.atan2(b[0] - a[0], a[1] - b[1]));
        const len = Math.hypot(a[0]-b[0],a[1]-b[1]);
        const size = Math.max(4,Math.min(8,len/7));
        x.fillStyle = outside ? '#ff9678' : '#ffe275'; x.strokeStyle = '#483216'; x.lineWidth = 1.4;
        x.beginPath(); x.moveTo(0,-size); x.lineTo(-size,size); x.lineTo(size,size); x.closePath();
        x.fill(); x.stroke();
        x.setLineDash([7,5]); x.beginPath(); x.moveTo(0,size); x.lineTo(0,len);
        x.lineWidth = 4; x.stroke();
        x.lineWidth = 2; x.strokeStyle = '#fff1b2'; x.stroke();
        x.restore();
        for (const p of path.slice(2)) {
          x.beginPath(); x.arc(p[0], p[1], 2.3, 0, 7); x.fillStyle = '#142039'; x.fill();
          x.beginPath(); x.arc(p[0], p[1], 1.3, 0, 7); x.fillStyle = '#ffed99'; x.fill();
        }
      }
      if (phase === 'power') {
        const w = Math.min(280, W * .65), start = (W - w) / 2, y = lens.meter;
        x.fillStyle = '#101929ed'; x.fillRect(start-4, y-3, w+8, 20);
        x.fillStyle = v > .8 ? '#ff846f' : v > .45 ? '#ffd25a' : '#7ceaca';
        x.fillRect(start, y, w*v, 14);
        x.fillStyle = '#fff';
        for (let i = 1; i < 10; i++) x.fillRect(start+w*i/10, y, 1, i===5 ? 7 : 3);
        x.fillRect(start+w*v-1, y-2, 2, 18);
      }
    }
    if (noteT > 0) {
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = 'bold ' + Math.min(38, Math.max(18, Math.round(H * .08))) + 'px system-ui, sans-serif';
      x.lineWidth = 5; x.strokeStyle = '#151b29'; x.fillStyle = '#ffdf7d';
      const cy = (H + lens.top) * .5;
      x.strokeText(note, W / 2, cy, W - 20); x.fillText(note, W / 2, cy, W - 20);
    }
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
    if (!closed && W && H) draw();
    // An idle player can line up a shot without a permanent canvas loop.
    raf = 0;
    if (!closed && (noteT > 0 || phase === 'aim' || phase === 'power' || phase === 'roll'))
      raf = requestAnimationFrame(loop);
  }
  label();
  go.focus?.({ preventScroll:true });
  return { close: () => close(), press, move, turnCurve, get rolls() { return rolls; }, get phase() { return phase; } };
}
