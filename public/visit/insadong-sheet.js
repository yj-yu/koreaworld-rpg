// The two tables of Insadong seen from above: the sheet of paper with the brush, and the stone with the knife. Opened only by the
// player (insadong.js), fetched at that moment. The pointer is the hand: mouse, finger or pen. Rules in insadong-core.js.
import * as C from './insadong-core.js';

const D = document, INK = [24, 21, 20], RED = '#b3271b';
export const SHEET = [360, 540];          // the paper, 2 to 3
const h1 = n => { const s = Math.sin(n * 91.37) * 43758.55; return s - Math.floor(s); };

/** One step of the brush: many hairs side by side, each dries out on its own */
export function hairsOf(g, a, b, H, seed) {
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy), w = (a.w + b.w) / 2 * H, share = C.hairs(b.wet); g.lineCap = 'round';
  if (share <= .97 && len < .0004) return; if (share > .97) { g.fillStyle = `rgb(${INK})`; const m = Math.min(40, Math.max(1, Math.ceil(len * H / Math.max(1, w * .07)))); g.beginPath(); for (let i = 1; i <= m; i++) { const k = i / m, r = Math.max(.5, (a.w + (b.w - a.w) * k) * H / 2), x = (a.x + dx * k) * H, y = (a.y + dy * k) * H; g.moveTo(x + r, y); g.ellipse(x, y, r, r * .86, -.7, 0, 7); } g.fill(); return; }
  const n = 15, nx = -dy / len, ny = dx / len; g.lineCap = 'butt'; g.lineWidth = Math.max(.8, w / n * 1.7);
  for (let i = 0; i < n; i++) {
    const q = (i + .5) / n * 2 - 1, live = h1(seed * 31 + i) * .8 + h1(Math.floor((a.x + a.y) * 34) + i * 7.7) * .35; if (live > share) continue;
    const o = q * w * .46; g.strokeStyle = `rgba(${INK},${(.45 + .45 * share).toFixed(2)})`; g.beginPath(); g.moveTo(a.x * H + nx * o, a.y * H + ny * o); g.lineTo(b.x * H + nx * o, b.y * H + ny * o); g.stroke();
  }
}
/** A kept sheet on any canvas: x, y, width in its pixels */
export function drawSheet(g, x, y, w, keep, paper = '#f2ead8') {
  const h = w * 1.5; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); if (paper) { g.fillStyle = paper; g.fillRect(0, 0, w, h); }
  C.unpack(keep?.ink).forEach((q, k) => { if (q.length === 1) q.push(q[0]); for (let i = 1; i < q.length; i++) hairsOf(g, q[i - 1], q[i], h, k + 1); });
  const s = keep?.at && C.unpackSeal(keep.seal); if (s) print(g, s, keep.at[0] * h, keep.at[1] * h, h * SEAL, keep.at[2], keep.at[3]); g.restore();
}
export const SEAL = .105;
/** The red print of a carved stone: what was cut away stays white */
export function print(g, cells, x, y, size, cover = 1, blur = 0) {
  const n = C.GRID, p = size / n; g.save(); g.fillStyle = RED; g.globalAlpha = .55 + .4 * cover;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const e = Math.min(i, j, n - 1 - i, n - 1 - j); if (cells[j * n + i] && h1(i * 3 + j * 57) > blur * .8 || h1(i + j * 131) > cover + (e > 2 ? .04 : -.05) || e < 1 && h1(i * 7 + j) > .6) continue; const X = Math.round(x - size / 2 + i * p), Y = Math.round(y - size / 2 + j * p), more = Math.round(blur * 1.6); g.fillRect(X, Y, Math.round(x - size / 2 + (i + 1) * p) - X + more, Math.round(y - size / 2 + (j + 1) * p) - Y + more); }
  g.restore();
}
export function wantOf(name) {
  const cv = D.createElement('canvas'), n = C.GRID, s = 4; cv.width = cv.height = n * s; const g = cv.getContext('2d', { willReadFrequently: true }), t = C.letters(name), k = n * s, big = t.length === 1;
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `700 ${big ? k * .74 : k * .43}px "Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif`;
  t.forEach((c, i) => { const col = i >> 1, row = i & 1; g.fillText(c, big ? k / 2 : k * (col ? .275 : .725), big ? k * .52 : t.length === 2 ? k * (row ? .74 : .29) : k * (row ? .735 : .285)); });
  const px = g.getImageData(0, 0, k, k).data, out = C.face(); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { let v = 0; for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) v += px[((j * s + y) * k + i * s + x) * 4 + 3]; out[j * n + i] = v > 255 * s * s * .42 ? 1 : 0; } return out;
}

const CSS = `.insa{position:fixed;inset:0;z-index:9000;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:max(10px,env(safe-area-inset-top)) 12px max(12px,env(safe-area-inset-bottom));box-sizing:border-box;color:#f4ecdc;font:500 15px/1.5 system-ui,sans-serif;background:radial-gradient(circle at 50% 40%,#5b2f27,#33170f 75%);touch-action:none;user-select:none;-webkit-user-select:none;word-break:keep-all}
.insa .say{min-height:3em;max-width:560px;text-align:center;display:flex;align-items:center}.insa .row{display:flex;gap:16px;align-items:center;justify-content:center;min-height:0}
.insa canvas{display:block;touch-action:none;cursor:crosshair;box-shadow:0 8px 26px #0008}.insa .stone{width:92px;height:128px;border:0;border-radius:14px;background:linear-gradient(150deg,#4a4b50,#26272b);box-shadow:0 6px 16px #0009,inset 0 2px 0 #ffffff22;position:relative;cursor:pointer;color:#cfd3da;font:600 13px system-ui;padding:92px 4px 0}
.insa .stone i{position:absolute;left:14px;right:14px;top:14px;height:72px;border-radius:50%;background:radial-gradient(ellipse at 40% 30%,#3b3e48,#08080a 60%)}.insa .stone.dry{animation:insa-dry 1s infinite alternate}@keyframes insa-dry{to{box-shadow:0 0 0 4px #e9c46a,0 6px 16px #0009}}
.insa .bar{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}.insa .bar button{min-height:44px;padding:8px 16px;border:1px solid #ffffff3a;border-radius:12px;background:#0004;color:inherit;font:600 15px system-ui;cursor:pointer}.insa .bar button.main{background:#e9dcc0;color:#33170f;border-color:#e9dcc0}.insa .bar button:disabled{opacity:.4}.insa .bar button:active,.insa .stone:active{transform:scale(.96)}
@media(orientation:portrait) and (max-width:700px){.insa .row{flex-direction:column;gap:10px}.insa .stone{width:210px;height:58px;padding:0 14px 0 104px;text-align:left;font-size:15px}.insa .stone i{left:12px;right:auto;width:78px;top:9px;height:40px}}
@media(max-height:480px){.insa{display:grid;grid-template:"r s" 1fr "r b" auto/auto minmax(0,300px);gap:8px 18px;justify-content:center;align-items:center}.insa .row{grid-area:r}.insa .say{grid-area:s;text-align:left}.insa .bar{grid-area:b;justify-content:flex-start}}`;

function table(close, signal) {
  if (!D.getElementById('insa-css')) { const s = D.createElement('style'); s.id = 'insa-css'; s.textContent = CSS; D.head.append(s); }
  const el = D.createElement('div'); el.className = 'insa'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.innerHTML = '<div class="say" role="status"></div><div class="row"></div><div class="bar"></div>'; D.body.append(el);
  // the street does not hear the keys while the hands are at the table
  const key = e => { if (e.key === 'Escape' && e.type === 'keydown') { e.preventDefault(); close(); } if (e.key !== 'Tab' && !(e.target?.closest?.('.insa') && /^(Enter| )$/.test(e.key))) e.stopImmediatePropagation(); else e.stopPropagation(); };
  for (const t of ['keydown', 'keyup']) addEventListener(t, key, true); for (const t of ['pointerdown', 'pointermove', 'pointerup', 'mousedown', 'mousemove', 'mouseup', 'touchstart', 'touchmove', 'touchend', 'wheel', 'click']) el.addEventListener(t, e => e.stopPropagation()); D.exitPointerLock?.();
  signal?.addEventListener('abort', close, { once:true });
  const [say, row, bar] = el.children;
  return { el, row, say: t => { say.textContent = t; }, buttons(list) { bar.replaceChildren(...list.map(([t, run, main]) => { const b = D.createElement('button'); b.type = 'button'; b.textContent = t; b.className = main ? 'main' : ''; b.onclick = run; return b; })); return [...bar.children]; }, gone() { signal?.removeEventListener('abort', close); for (const t of ['keydown', 'keyup']) removeEventListener(t, key, true); el.remove(); } };
}
const cue = (n, g, o) => globalThis.__koopSfx?.cue?.(n, g, undefined, undefined, o);
const fit = (cv, w, h, room) => { const low = innerHeight <= 480, tall = innerWidth <= 700 && innerHeight > innerWidth, k = Math.min(room, (innerWidth - (low ? 450 : tall ? 24 : 160)) / w, (innerHeight - (low ? 24 : tall && h > w ? 270 : 190)) / h), r = Math.min(2, devicePixelRatio || 1); cv.style.width = w * k + 'px'; cv.style.height = h * k + 'px'; cv.width = w * k * r; cv.height = h * k * r; };
function pointer(cv, on) { // x, y in shares of the canvas height
  let id = null; const at = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.height, (e.clientY - r.top) / r.height, performance.now() / 1e3, e.pointerType === 'pen' && e.pressure ? e.pressure : null]; };
  cv.addEventListener('pointerdown', e => { if (id != null) return; id = e.pointerId; cv.setPointerCapture?.(id); e.preventDefault(); on.down(...at(e)); });
  cv.addEventListener('pointermove', e => { if (e.pointerId !== id) return; const L = e.getCoalescedEvents?.() || []; const t = at(e); if (L.length > 1) L.forEach((q, i) => { const p = at(q); p[2] = on.t + (t[2] - on.t) * (i + 1) / L.length; on.move(...p); }); else on.move(...t); on.t = t[2]; });
  for (const n of ['pointerup', 'pointercancel']) cv.addEventListener(n, e => { if (e.pointerId === id) { id = null; on.up(...at(e)); } });
}

/** Writing. seal: the player's own seal or null. Resolves the kept sheet { ink, seal, at } or null */
export function write(L, seal, signal) {
  return new Promise(done => {
    let raf = 0, over = false; const end = v => { if (over) return; over = true; cancelAnimationFrame(raf); T.gone(); done(v); }, T = table(() => end(null), signal);
    const cv = D.createElement('canvas'); fit(cv, ...SHEET, 1.25); const g = cv.getContext('2d'), H = cv.height, B = C.createBrush(), stone = D.createElement('button'); stone.type = 'button'; stone.className = 'stone'; stone.innerHTML = '<i></i>'; stone.append(L('먹 찍기'));
    T.row.append(cv, stone); const WORDS = ['복', '꿈', '봄', '벗', '']; let word = 0, strokes = [], cur = null, stage = 'write', at = null, t0 = 0, hint = 0;
    const paper = () => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, cv.width, H); g.strokeStyle = 'rgba(150,125,85,.13)'; g.lineWidth = 1; for (let i = 0; i < 70; i++) { const x = h1(i) * cv.width, y = h1(i + .5) * H, a = h1(i + 9) * 6.3; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + Math.cos(a) * 14, y + Math.sin(a) * 9, x + Math.cos(a) * 34, y + Math.sin(a + .5) * 30); g.stroke(); } if (WORDS[word] && !strokes.length) { g.fillStyle = 'rgba(178,60,40,.11)'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `400 ${H * .5}px "Nanum Myeongjo","Batang",serif`; g.fillText(WORDS[word], cv.width / 2, H * .5); } };
    const redraw = () => { paper(); if (strokes.length) strokes.forEach((q, k) => { for (let i = 1; i < q.length; i++) hairsOf(g, q[i - 1], q[i], H, k + 1); }); };
    let speed = 0; const put = p => { if (!p) return; const a = cur.at(-1); cur.push(p); hairsOf(g, a, p, H, strokes.length + 1); };
    const wet = () => stone.classList.toggle('dry', B.ink < .12);
    const tick = () => { raf = requestAnimationFrame(tick); const now = performance.now() / 1e3; if (stage === 'write' && cur && now - on.t > .05) { const p = cur.at(-1); put(B.move(p.x, p.y, now)); on.t = now; speed = 0; wet(); } if (stage === 'press' && at) { redraw(); const q = C.press(now - t0), s = H * SEAL * (1.16 - .1 * q.cover); g.fillStyle = 'rgba(40,20,10,.25)'; g.fillRect(at[0] * H - s / 2 + 4, at[1] * H - s / 2 + 6, s, s); g.fillStyle = q.blur > .25 ? '#6d7f78' : '#8fa39a'; g.fillRect(at[0] * H - s / 2, at[1] * H - s / 2, s, s); g.fillStyle = '#b7c8bf'; g.fillRect(at[0] * H - s / 2 + s * .12, at[1] * H - s / 2 + s * .12, s * .76, s * .76); } };
    const on = { t: 0,
      down(x, y, t) { on.t = t; if (stage === 'press') { at = [x, y]; t0 = t; return; } if (stage !== 'write') return; if (B.ink < .02) { T.say(L('붓이 말랐어요. 벼루에서 먹을 찍으세요.')); cue('switch', .1); } if (!strokes.length) { strokes = [[]]; paper(); strokes = []; } speed = 0; cur = [B.start(x, y, t)]; put({ ...cur[0], x: cur[0].x + .0005 }); cue('wind', .05, { dur: .3, rate: 2.4, lp: 2600 }); },
      move(x, y, t, p) { if (stage === 'press') { if (at) at = [x, y]; return; } if (!cur) return; const q = cur.at(-1); speed += (Math.hypot(x - q.x, y - q.y) / Math.max(.004, t - on.t) - speed) * .4; put(B.move(x, y, t, p)); wet(); if (!hint && B.ink < .3) { hint = 1; T.say(L('먹이 줄면 붓 자국 사이로 종이가 비칩니다. 그대로 써도 멋이고, 벼루에서 더 찍어도 됩니다.')); } },
      up(x, y, t) { if (stage === 'press' && at) { const q = C.press(t - t0); at = [x, y, +q.cover.toFixed(2), +q.blur.toFixed(2)]; stage = 'done'; redraw(); print(g, seal, x * H, y * H, H * SEAL, q.cover, q.blur); cue('switch', .3, { rate: .6 }); T.say(L({ faint: '살짝 눌러 옅게 찍혔어요. 이것도 하나뿐인 자국입니다.', blurred: '너무 오래 눌러 인주가 번졌어요. 그래도 내 도장입니다.', clean: '또렷하게 찍혔습니다. 작품이 됐네요!' }[q.word])); last(); return; } if (cur) { const n = cur.length, a = cur[Math.max(0, n - 4)], b = cur[n - 1], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy); const long = b.w * Math.min(1.6, speed * 1.4); if (d > .004 && speed > .3) for (let k = 1; k <= 7; k++) put({ x: b.x + dx / d * long * k / 7, y: b.y + dy / d * long * k / 7, w: b.w * (1 - (k / 7) ** 1.5 * .94), wet: b.wet }); strokes.push(cur); cur = null; B.end(); bar(); } } };
    const keep = () => ({ ink: C.pack(strokes), ...(at && { seal: C.packSeal(seal), at: at.map(v => +v.toFixed(3)) }) });
    const last = () => T.buttons([[L('줄에 널어 말리기'), () => end(keep()), 1]]);
    const finish = () => { const r = C.remark(strokes); if (r === 'empty') { T.say(L('아직 종이가 하얗네요. 한 획만 그어 보세요.')); return; } const word = L({ dry: '마른 붓의 거친 맛이 있네요.', thin: '손이 빠르군요. 다음엔 천천히 눌러 굵은 획도 그어 보세요.', even: '획이 고릅니다. 멈출 때 누르고 뺄 때 빠르게 들면 더 살아나요.', flying: '획 끝에 흰 줄이 날리네요. 이걸 비백이라고 합니다.', good: '굵고 가는 획이 잘 어울립니다. 좋은 글씨예요.' }[r]); if (!seal) { T.say(word); last(); return; } stage = 'press'; T.say(word + ' ' + L('이제 이름 도장을 찍을 자리를 누르고 있다가 떼세요.')); T.buttons([[L('도장 없이 끝내기'), () => end(keep())]]); };
    const bar = () => T.buttons([...(strokes.length ? [[L('새 종이'), () => { strokes = []; cur = null; redraw(); bar(); cue('note', .12); }]] : [[L('밑글씨 바꾸기'), () => { word = (word + 1) % WORDS.length; redraw(); }]]), [L('그만두기'), () => end(null)], [L('다 썼어요'), finish, 1]]);
    stone.onclick = () => { if (cur) return; B.dip(); wet(); cue('puddle', .12); T.say(L('붓끝을 벼루에 고르며 먹을 머금게 했습니다.')); };
    pointer(cv, on); redraw(); bar(); T.say(L('천천히 그으면 굵게, 빠르게 그으면 가늘게 나옵니다. 멈추면 먹이 번져요.')); tick(); T.el.table = { B, on, stone, finish, end, get strokes() { return strokes; }, get stage() { return stage; } };
  });
}

/** Carving. Resolves the cells of the finished seal or null */
export function carve(L, name, signal) {
  return new Promise(done => {
    let raf = 0, over = false; const end = v => { if (over) return; over = true; cancelAnimationFrame(raf); T.gone(); done(v); }, T = table(() => end(null), signal), n = C.GRID;
    const cv = D.createElement('canvas'); fit(cv, 380, 380, 1.15); const g = cv.getContext('2d'), S = cv.height, want = wantOf(name); T.row.append(cv); let cells = C.face(), stage = 'cut', from = null, t0 = 0, dust = [], ready = false, sound = 0;
    const small = D.createElement('canvas'); small.width = small.height = n; const sg = small.getContext('2d'), im = sg.createImageData(n, n);
    const all = () => { // the face of the stone, wrong way round: letters still to cut are red, what is cut away is dark
      for (let k = 0; k < n * n; k++) { const m = C.mirror(k), v = h1(k * 1.7) * 7 + h1((k / n >> 2) + 40) * 9, o = k * 4, up = cells[m] && k >= n && !cells[m - n]; let c = cells[m] ? up ? [34, 38, 36] : [58 + v, 64 + v, 60 + v] : want[m] ? [182 + v, 84 + v, 66 + v] : [150 + v, 170 + v, 158 + v]; im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255; }
      sg.putImageData(im, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(small, 0, 0, S, S);
    };
    const go = (x, y) => { const d = Math.hypot(x - from[0], y - from[1]), m = Math.max(1, Math.ceil(d / .012)); let fresh = 0; for (let i = 1; i <= m; i++) fresh += C.cut(cells, from[0] + (x - from[0]) * i / m, from[1] + (y - from[1]) * i / m); from = [x, y]; if (!fresh) return; all(); for (let i = 0; i < Math.min(4, fresh); i++) dust.push([x, y, Math.random() * .5 - .25, -Math.random() * .3, 1]); const now = performance.now(); if (now - sound > 130) { sound = now; cue('switch', .07, { rate: 1.7 + Math.random() * .5 }); } const r = C.carved(cells, want); if (r.done > C.READY && !ready) { ready = true; T.say(L('글자가 다 드러났어요. 더 다듬거나, 이제 찍어 보세요.')); bar(); } };
    const on = { t: 0, down(x, y, t) { if (stage === 'press') { t0 = t; from = [x, y]; } else if (stage === 'cut') { from = [x, y]; go(x + .001, y); } }, move(x, y) { if (stage === 'cut' && from) go(x, y); }, up(x, y, t) { if (stage === 'cut') { from = null; return; } if (stage === 'press' && from) { const q = C.press(t - t0); stage = 'done'; blank(); print(g, cells, S / 2, S / 2, S * .62, q.cover, q.blur); cue('switch', .35, { rate: .55 }); T.say(L({ faint: '살짝 눌러 옅게 나왔네요. 다음엔 조금 더 꾹 눌러 보세요.', blurred: '오래 눌러 번졌네요. 다음엔 꾹, 하고 바로 떼세요.', clean: '돌에서는 뒤집혀 있던 이름이 종이 위에서 바로 섰습니다!' }[q.word])); T.buttons([[L('한 번 더 찍기'), press], [L('도장 간직하기'), () => end(cells), 1]]); } } };
    const blank = () => { g.fillStyle = '#f2ead8'; g.fillRect(0, 0, S, S); };
    const press = () => { stage = 'press'; from = null; blank(); g.strokeStyle = 'rgba(179,39,27,.3)'; g.setLineDash([S * .02, S * .02]); g.strokeRect(S * .19, S * .19, S * .62, S * .62); g.setLineDash([]); T.say(L('인주를 묻혔습니다. 종이를 꾹 누르고 있다가 떼세요.')); T.buttons([]); cue('puddle', .06); };
    const bar = () => { const [, , b] = T.buttons([[L('그만두기'), () => end(null)], [L('새 돌'), () => { cells = C.face(); ready = false; all(); bar(); }], [L('찍어 보기'), press, 1]]); b.disabled = !ready; };
    const tick = () => { raf = requestAnimationFrame(tick); if (stage === 'press' && from) { const q = C.press(performance.now() / 1e3 - t0), s = S * (.72 - .08 * q.cover); blank(); g.fillStyle = 'rgba(40,20,10,.3)'; g.fillRect(S / 2 - s / 2 + 8, S / 2 - s / 2 + 12, s, s); g.fillStyle = q.blur > .25 ? '#7b8f86' : '#9db3a8'; g.fillRect(S / 2 - s / 2, S / 2 - s / 2, s, s); return; } if (!dust.length || stage !== 'cut') { dust.length = 0; return; } all(); g.fillStyle = '#e4ebe6'; dust = dust.filter(d => (d[0] += d[2] * .016, d[1] += d[3] * .016, d[3] += .03, d[4] -= .04) > 0); for (const d of dust) g.fillRect(d[0] * S, d[1] * S, S * .008, S * .008); };
    pointer(cv, on); all(); bar(); T.say(L('붉은 글자를 따라 칼로 긁어내세요. 찍으면 바로 서도록 글자는 뒤집혀 있습니다.')); tick(); T.el.table = { on, press, end, get cells() { return cells; }, want, get ready() { return ready; } };
  });
}
