// A round of screen golf on a screen over the room, opened by interact/city-interact.js when eighteen holes are bought at a screen golf
// room and fetched only then. Flight, clubs, course and count are those of golf-core.js; this file is the picture and the hands.
//   Each stroke is three presses, as on the swing meters of golf games: start the bar, stop it at the strength (the mark shows what the
//   distance asks for), then stop the moving needle in the middle for a straight ball. Before that: A and D turn the aim, Q and E change
//   the club (one is picked for the distance). Space or Enter presses, Esc stops. Touch: the buttons.
import * as C from './golf-core.js';

const KEY = 'seoulworld-rpg.ci.golf', LIE = { tee: '티', fairway: '페어웨이', rough: '러프', sand: '벙커', green: '그린' };
const tr = (s, v) => { let t = globalThis.__i18n?.tr?.(s) ?? s; if (v) for (const k in v) t = t.replaceAll(`{${k}}`, v[k]); return t; };
const par = n => (n === 0 ? 'E' : n > 0 ? '+' + n : String(n));

/** opens the game in `host`; o: { sound(name), tone(f, len, vol, type), done(strokes, finished, over, holes) }. Returns a handle */
export function openGolf(host, o = {}) {
  const D = host.ownerDocument, el = (tag, cls, text, to) => { const e = D.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; to.appendChild(e); return e; };
  const wrap = el('div', 'ci-game ci-bowl ci-pool ci-golf', null, host), cv = el('canvas', null, null, wrap), hud = el('div', 'ci-game-hud', '', wrap), bar = el('div', 'ci-bowl-bar', null, wrap), quit = el('button', 'ci-x', tr('닫기'), wrap);
  const left = el('button', null, '◀', bar), clubB = el('button', null, '', bar), go = el('button', 'ci-bowl-go', '', bar), right = el('button', null, '▶', bar);
  left.setAttribute('aria-label', tr('왼쪽으로 돌리기')); right.setAttribute('aria-label', tr('오른쪽으로 돌리기'));
  const x = cv.getContext('2d'), r = C.round(), best = +(() => { try { return localStorage.getItem(KEY); } catch { return 0; } })() || 0;
  let W = 0, H = 0, raf = 0, last = performance.now(), phase = 'aim', off = 0, club = 0, t = 0, power = 0, res = null, at = 0, ball = [0, 0, 0], note = '', noteT = 0, closed = false, timer = 0, tall = false, vw = null;
  const fit = () => { const w = cv.clientWidth, h = cv.clientHeight; if (w && h && (w !== W || h !== H)) { W = cv.width = w; H = cv.height = h; } tall = H > W; };
  const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(fit) : null; observer?.observe(cv); fit();
  const putt = () => club === C.PUTTER, swing = () => (putt() ? 3 : 9) / 57.2958;
  /** the strength the distance asks for with this club, 0..1 (over 1: the club is too short) */
  const want = () => (putt() ? Math.sqrt(2 * C.GREEN_SLOW * (r.left + 0.5)) / C.CLUBS[club][1] : r.left / C.reachOf(club));
  const sweep = () => { const u = (t / 1.25) % 2; return u < 1 ? u : 2 - u; }, needle = () => Math.sin(t * (putt() ? 3.2 : 4.6));
  function ready() { off = 0; club = C.pick(r.left, r.lie); ball = [r.x, r.y, 0]; phase = 'aim'; label(); }
  function label() {
    const h = r.hole; clubB.textContent = tr(C.CLUBS[club][0]); go.textContent = tr(phase === 'aim' ? '스윙' : phase === 'power' ? '세기 정하기' : phase === 'acc' ? '방향 맞추기' : '날아가는 중');
    go.disabled = phase === 'fly' || phase === 'end'; left.disabled = right.disabled = clubB.disabled = phase !== 'aim';
    if (phase !== 'end' && phase !== 'fly') hud.textContent = tr('{h}번 홀 파{p} {m}m  {n}타째  남은 거리 {d}m ({l})  합계 {o}', { h: r.i + 1, p: h.par, m: h.len, n: r.strokes + 1, d: r.left < 10 ? r.left.toFixed(1) : Math.round(r.left), l: tr(LIE[r.lie] || '러프'), o: par(r.over) });
  }
  function press() {
    if (phase === 'aim') { phase = 'power'; t = 0; }
    else if (phase === 'power') { power = Math.max(0.05, sweep()); phase = 'acc'; t = 0; }
    else if (phase === 'acc') { const dev = needle() * swing(); res = r.play(club, power, r.line + off + dev); at = 0; phase = 'fly'; o.tone?.(putt() ? 500 : 180, 0.05, 0.14, putt() ? 'sine' : 'square'); }
    label();
  }
  const turn = d => { if (phase === 'aim') off = Math.max(-0.6, Math.min(0.6, off + d * (putt() ? 0.4 : 1) / 57.2958)); };
  const swap = d => { if (phase !== 'aim') return; club = (club + d + C.CLUBS.length) % C.CLUBS.length; if (r.lie !== 'green' && club === C.PUTTER) club = d > 0 ? 0 : C.PUTTER - 1; label(); };
  left.onclick = () => turn(-1); right.onclick = () => turn(1); clubB.onclick = () => swap(1); go.onclick = press;
  const key = e => {
    e.stopPropagation(); const c = e.code;
    if (c === 'Escape') { e.preventDefault(); close(); } else if (c === 'Space' || c === 'Enter') { e.preventDefault(); if (!e.repeat) press(); }
    else if (c === 'KeyA' || c === 'ArrowLeft') { e.preventDefault(); turn(e.shiftKey ? -0.25 : -1); } else if (c === 'KeyD' || c === 'ArrowRight') { e.preventDefault(); turn(e.shiftKey ? 0.25 : 1); }
    else if (c === 'KeyQ' || c === 'ArrowUp') { e.preventDefault(); swap(-1); } else if (c === 'KeyE' || c === 'ArrowDown') { e.preventDefault(); swap(1); }
  };
  D.addEventListener('keydown', key, true); quit.onclick = () => close();

  function landed() {
    const w = res.what, far = Math.round(Math.hypot(res.x - res.path[0][0], res.y - res.path[0][1]));
    note = w === 'ob' ? tr('OB: 1벌타, 같은 자리에서 다시') : w === 'giveup' ? tr('더블 파: 다음 홀로') : w === 'concede' ? tr('컨시드: {s}', { s: tr(C.nameOf(res.strokes, res.par)) }) : w === 'hole' ? tr('들어갔어요: {s}', { s: tr(C.nameOf(res.strokes, res.par)) }) : tr('{d}m {l}', { d: far, l: tr(LIE[w] || '러프') });
    noteT = res.end ? 2 : 1.2; o.sound?.(w === 'hole' || w === 'concede' ? 'chime' : 'tap'); phase = 'note';
  }
  function next() {
    if (r.done) { phase = 'end'; label(); const tot = r.total; if (!best || tot < best) try { localStorage.setItem(KEY, tot); } catch {} hud.textContent = tr('18홀 끝: {n}타 ({o}), 이 기기 최고 {b}타', { n: tot, o: par(r.over), b: best ? Math.min(best, tot) : tot }); timer = setTimeout(() => close(true), 4000); return; }
    ready();
  }
  function close(finished) {
    if (closed) return; closed = true; clearTimeout(timer); cancelAnimationFrame(raf); observer?.disconnect(); D.removeEventListener('keydown', key, true); wrap.remove(); o.done?.(r.total, finished === true, r.over, r.card.length);
  }

  // the part of the hole in view: from behind the ball to past the green; on the green only the green
  function view() {
    const h = r.hole, on = phase !== 'fly' && phase !== 'note' ? r.lie === 'green' : vw?.on, top = tall ? 96 : 54, bottom = 70, m = 14, longPx = (tall ? H - top - bottom : W) - 2 * m, shortPx = (tall ? W : H - top - bottom) - 2 * m;
    const xa = on ? h.len - h.green - 4 : Math.min(r.x, ball[0]) - 14, xb = h.len + h.green + (on ? 4 : 14), half = on ? h.green + 4 : C.OB + 6, s = Math.max(0.2, Math.min(longPx / (xb - xa), shortPx / (2 * half)));
    vw = { on, xa, xb, half, s, top, bottom, mid: (xa + xb) / 2, cx: W / 2, cy: top + (H - top - bottom) / 2 };
  }
  const px = (hx, hy) => (tall ? [vw.cx + hy * vw.s, vw.cy - (hx - vw.mid) * vw.s] : [vw.cx + (hx - vw.mid) * vw.s, vw.cy + hy * vw.s]);
  const box = (x0, y0, x1, y1) => { const a = px(x0, y0), b = px(x1, y1); x.fillRect(Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])); };
  const disc = (hx, hy, rad, min = 0) => { const p = px(hx, hy); x.beginPath(); x.arc(p[0], p[1], Math.max(min, rad * vw.s), 0, 7); x.fill(); };
  function draw() {
    const h = r.hole, s = vw.s; x.fillStyle = '#14161c'; x.fillRect(0, 0, W, H);
    x.save(); x.beginPath(); x.rect(0, vw.top, W, H - vw.top - vw.bottom); x.clip();
    x.fillStyle = '#1d3a26'; box(vw.xa - 50, -vw.half - 50, vw.xb + 50, vw.half + 50); x.fillStyle = '#2f6b3a'; box(-15, -C.OB, h.len + 45, C.OB);
    x.fillStyle = '#4c9a4f'; box(-4, -h.wide / 2, h.len + h.green + 6, h.wide / 2); x.fillStyle = '#3f8a45'; box(-3, -3.5, 3, 3.5);
    x.fillStyle = '#e3d3a0'; disc(h.sand[0], h.sand[1], h.sand[2]); x.fillStyle = '#7cc76f'; disc(h.len, 0, h.green);
    x.fillStyle = '#111'; disc(h.len, 0, C.HOLE_R, 2.2); const pin = px(h.len, 0); x.strokeStyle = '#eee'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(pin[0], pin[1]); x.lineTo(pin[0], pin[1] - 22); x.stroke(); x.fillStyle = '#e23b3b'; x.beginPath(); x.moveTo(pin[0], pin[1] - 22); x.lineTo(pin[0] + 12, pin[1] - 17); x.lineTo(pin[0], pin[1] - 12); x.fill();
    if (vw.on) { x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 1; x.beginPath(); x.arc(pin[0], pin[1], C.CONCEDE * s, 0, 7); x.stroke(); }
    if (phase === 'aim' || phase === 'power' || phase === 'acc') {
      const dir = r.line + off, far = putt() ? Math.min(r.left + 2, h.green * 2) : Math.min(C.reachOf(club), r.left * 1.15 + 5), a = px(r.x, r.y), b = px(r.x + Math.cos(dir) * far, r.y + Math.sin(dir) * far);
      x.strokeStyle = 'rgba(255,255,255,.75)'; x.lineWidth = 1.5; x.setLineDash([6, 5]); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); x.setLineDash([]);
    }
    const g = px(ball[0], ball[1]), lift = ball[2] * Math.max(0.6, s) * 0.9, rad = Math.max(3, C.HOLE_R * 0.4 * s) * (1 + ball[2] / 30);
    x.fillStyle = 'rgba(0,0,0,.35)'; x.beginPath(); x.arc(g[0], g[1], rad, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(g[0], g[1] - lift, rad, 0, 7); x.fill();
    x.restore();
    if (phase === 'power' || phase === 'acc') {
      const bw = Math.min(280, W * 0.6), bx = (W - bw) / 2, by = H - vw.bottom - 22, v = phase === 'power' ? sweep() : power, w = Math.min(1, want());
      x.fillStyle = 'rgba(0,0,0,.6)'; x.fillRect(bx - 3, by - 3, bw + 6, 20); x.fillStyle = '#86efac'; x.fillRect(bx, by, bw * v, 14); x.fillStyle = '#fde047'; x.fillRect(bx + bw * w - 1.5, by - 3, 3, 20);
      if (phase === 'acc') { x.fillStyle = 'rgba(255,255,255,.25)'; x.fillRect(bx + bw / 2 - 6, by - 3, 12, 20); x.fillStyle = '#f87171'; x.fillRect(bx + bw / 2 + needle() * bw / 2 - 2, by - 5, 4, 24); }
    }
    if (noteT > 0 && note) { x.fillStyle = `rgba(253,224,71,${Math.min(1, noteT * 2)})`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `bold ${Math.round(Math.min(W, H) * 0.06)}px Pretendard Variable, sans-serif`; x.shadowColor = '#000'; x.shadowBlur = 6; x.fillText(note, W / 2, vw.cy); x.shadowBlur = 0; }
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; fit(); t += dt;
    if (phase === 'fly') { at += dt * 60 * 1.5; const p = res.path, k = Math.min(p.length - 1, Math.floor(at)); ball = p[k]; if (k >= p.length - 1) { if (res.what === 'ob') ball = [r.x, r.y, 0]; landed(); } }
    else if (phase === 'note') { noteT -= dt; if (noteT <= 0) { note = ''; next(); } }
    if (W && H) { view(); draw(); }
    if (!closed) raf = requestAnimationFrame(loop);
  }
  ready(); raf = requestAnimationFrame(loop);
  return { close: () => close(), press, turn, swap, round: r, get phase() { return phase; }, get club() { return club; }, get want() { return want(); } };
}
