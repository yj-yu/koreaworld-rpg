// The two hand games of the shoe yard: nailing a sole on the beat, and pulling a cloth over a toe cap. One panel, one key (F, E, Enter, Space) or a touch.
//   play(K, { kind: 'nail' | 'cloth', strike(q), move(k), panel(p), soft }) resolves to 0..1, or null when it was closed. panel.step(dt) is called by the place.
const D = document, NS = 'http://www.w3.org/2000/svg', { sin, PI, abs, max, min } = Math;
const CSS = '.ssp{position:fixed;left:50%;bottom:max(84px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:12;width:min(360px,92vw);padding:12px 14px 12px;border-radius:16px;background:rgba(24,20,17,.90);color:#f4ead8;font:600 14px/1.4 system-ui,sans-serif;text-align:center;box-shadow:0 8px 30px rgba(0,0,0,.4);touch-action:none;user-select:none;-webkit-user-select:none}.ssp svg{display:block;width:100%;height:auto;margin:4px 0}.ssp .hd{display:flex;justify-content:space-between;align-items:center;font-size:13px;opacity:.95}.ssp .hd button{all:unset;cursor:pointer;padding:6px 10px;margin:-6px -8px;opacity:.75}.ssp .go{display:block;width:100%;border:0;border-radius:11px;padding:12px;background:#b4522f;color:#fff;font:700 15px system-ui,sans-serif;cursor:pointer}.ssp .go.hit{background:#d9772f}.ssp .w{height:20px;font-size:15px;font-weight:800}';
const el = (n, a, p) => { const e = D.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); p.append(e); return e; };
const SOLE = 'M22 60C20 34 40 26 78 30C120 34 150 40 186 28C232 12 300 18 318 50C328 78 300 100 250 100C206 100 160 84 118 88C70 94 24 92 22 60Z';
const NAILS = [[44, 42], [82, 41], [120, 45], [158, 45], [196, 37], [238, 30], [280, 33], [306, 56], [284, 82], [240, 88], [196, 82], [152, 77], [108, 78], [66, 80]];
const GAPS = [1, 1, .5, .5, 1, 1, 1, .5, .5, 1, 1, .5, .5]; // beats between nails

export function play(K, { kind, strike, move, panel, soft }) {
  const T = K.tr, nail = kind === 'nail'; if (!D.getElementById('ssp-css')) { const s = D.createElement('style'); s.id = 'ssp-css'; s.textContent = CSS; D.head.append(s); }
  const box = D.createElement('div'); box.className = 'ssp'; box.translate = false; box.setAttribute('role', 'dialog');
  const hd = D.createElement('div'); hd.className = 'hd'; const ti = D.createElement('span'), x = D.createElement('button'); ti.textContent = T(nail ? '원이 못에 닿을 때 두드리세요' : '천이 끝에 닿을 때 당기세요'); x.textContent = '✕'; x.setAttribute('aria-label', T('그만하기')); hd.append(ti, x);
  const svg = D.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', '0 0 340 118'); const word = D.createElement('div'); word.className = 'w'; const go = D.createElement('button'); go.className = 'go'; go.type = 'button'; go.textContent = T(nail ? '두드리기' : '당기기') + '  (F)'; box.append(hd, svg, word, go);
  let ring, dots, cloth, gloss, bar; const beat = nail ? (soft ? .66 : .6) : .72, times = [];
  if (nail) {
    el('path', { d: SOLE, fill: soft ? '#3b3a3a' : '#b98350', stroke: '#2a1a10', 'stroke-width': 3 }, svg); el('path', { d: SOLE, fill: 'none', stroke: '#f0dcb8', 'stroke-width': 1.4, 'stroke-dasharray': '5 4', transform: 'translate(20 7) scale(.885)', opacity: .5 }, svg);
    dots = NAILS.map(([a, b]) => el('circle', { cx: a, cy: b, r: 4.2, fill: 'rgba(0,0,0,.35)' }, svg)); ring = el('circle', { r: 30, fill: 'none', stroke: '#ffd27a', 'stroke-width': 3 }, svg); let t = beat * 3; for (let i = 0; i < NAILS.length; i++) { times.push(t); t += beat * (GAPS[i] || 1); }
  } else {
    const df = el('defs', {}, svg), gr = el('radialGradient', { id: 'ssp-g', cx: .62, cy: .28, r: .5 }, df); el('stop', { offset: 0, 'stop-color': '#fff' }, gr); el('stop', { offset: 1, 'stop-color': '#fff', 'stop-opacity': 0 }, gr);
    const toe = 'M70 104L74 62C84 30 130 14 178 14C230 14 262 36 270 66L274 104Z'; el('path', { d: toe, fill: '#3a1b12' }, svg); gloss = el('path', { d: toe, fill: 'url(#ssp-g)', opacity: .05 }, svg); el('rect', { x: 60, y: 102, width: 224, height: 10, rx: 3, fill: '#1c120c' }, svg); for (const a of [42, 298]) el('rect', { x: a - 5, y: 22, width: 10, height: 64, rx: 5, fill: 'rgba(255,210,122,.35)' }, svg);
    cloth = el('rect', { x: 120, y: 40, width: 100, height: 30, rx: 5, fill: '#d8b35c', opacity: .92 }, svg); bar = el('circle', { cy: 55, r: 8, fill: '#fff3d6' }, svg); for (let i = 0; i < 14; i++) times.push(beat * (3 + i));
  }
  D.body.append(box); const N = times.length; let t = 0, i = 0, sum = 0, done = null, tick = 0, end = 0, shut = false; const out = new Promise(r => { done = r; });
  const close = v => { if (shut) return; shut = true; removeEventListener('keydown', key, true); box.remove(); done(v ?? null); };
  const say = (s, c) => { word.textContent = T(s); word.style.color = c; };
  function judge(q) { sum += q; if (nail) { dots[i].setAttribute('fill', q ? q === 2 ? '#ffe3a0' : '#cfd4d8' : '#a33a2a'); dots[i].setAttribute('r', q === 2 ? 5.5 : 4.6); } else gloss.setAttribute('opacity', min(.85, .05 + sum / (2 * N) * .85)); say(q === 2 ? '딱 맞았어요' : q ? '좋아요' : '아쉬워요', q === 2 ? '#ffd27a' : q ? '#dfe6ea' : '#f0927c'); i++; if (i >= N) end = .8; }
  function hit() { if (shut || i >= N) return; const d = abs(t - times[i]); if (t < times[i] - .30) return; go.classList.add('hit'); setTimeout(() => go.classList.remove('hit'), 90); const q = d < .095 ? 2 : d < .19 ? 1 : 0; strike(q); judge(q); }
  function key(e) { if (e.code === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); return close(); } if (!['KeyF', 'KeyE', 'Enter', 'Space'].includes(e.code)) return; e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) hit(); }
  addEventListener('keydown', key, true); box.addEventListener('pointerdown', e => { if (e.target === x) return; e.preventDefault(); hit(); }); x.onclick = () => close();
  panel({ close, hit, get next() { return times[i] - t; }, get t() { return t; }, step(dt) {
    t += dt; if (end && (end -= dt) <= 0) return close(sum / (2 * N)); if (t > (tick + 1) * beat) { tick++; if (i < N) K.cue('kiosk_tap', .09); } // the beat goes on quietly
    while (i < N && t > times[i] + .24) judge(0);
    if (nail) { if (i < N) { const u = max(0, times[i] - t); ring.setAttribute('cx', NAILS[i][0]); ring.setAttribute('cy', NAILS[i][1]); ring.setAttribute('r', 5 + 26 * min(1, u / (beat * 1.4))); } else ring.setAttribute('r', 0); }
    else { const k = sin((t / beat - .5) * PI), X = 170 + k * 128; move(k); cloth.setAttribute('x', X - 50 - k * 22); bar.setAttribute('cx', X); }
  } });
  return out;
}
