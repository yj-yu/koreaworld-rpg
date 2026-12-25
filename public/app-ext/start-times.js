// How long each step of the start takes on this device, shown over the page. Only with ?times=1 in the address (index.html).
// For devices that cannot be measured here, such as a real iPhone: one screenshot tells which step is slow, also when the start hangs.
// `gap` is the longest time without a frame during a step: the page was frozen for that long.
const D = globalThis.document, now = () => performance.now(), sec = ms => (ms / 1000).toFixed(1);
const g = () => globalThis.__game, el = id => D.getElementById(id);
const stats = () => g()?.streamer?.stats?.();

// [name, done()] in the order they usually come. Some finish early, so every step keeps its own time.
export const steps = [
  ['시작 버튼', () => el('start')?.style.display === 'block'],
  ['시작 누름', () => el('loading')?.classList.contains('ld-go') || el('start')?.disabled],
  ['첫 화면', () => g()?.worldFrames > 0],
  ['주변 건물', () => { const s = g()?.worldFrames > 0 && stats(); return !!s && !(s.inFlight + s.queued + s.commitQueueLen); }],
  ['자동차', () => !!g()?.made?.('traffic')],
  ['옥상', () => !!g()?.made?.('rooftops')],
  ['지하철', () => !!g()?.made?.('subway')],
  ['거리의 사람', () => !!g()?.made?.('npc')],
  ['플레이 시작', () => el('loading')?.style.display === 'none'],
];

export function watch(list, clock = now) {
  const rows = list.map(([name, done]) => ({ name, done, at: 0, gap: 0 }));
  let last = clock(), gap = 0;
  return {
    rows,
    frame() { const t = clock(); gap = Math.max(gap, t - last); last = t; },
    look() {
      for (const r of rows) {
        if (r.at) continue;
        let ok = false;
        try { ok = r.done(); } catch {}
        if (ok) { r.at = clock(); r.gap = gap; gap = 0; }
      }
      return rows.every(r => r.at);
    },
  };
}

if (D) {
  const w = watch(steps), box = D.createElement('div');
  box.id = 'start-times';
  box.popover = 'manual'; // the citizen card after the start is a dialog above everything else
  box.style.cssText = 'position:fixed;left:8px;top:calc(8px + env(safe-area-inset-top));z-index:99999;padding:8px 10px;border-radius:8px;background:#000c;color:#fff;font:12px/1.5 monospace;pointer-events:none;white-space:pre;margin:0;border:0;right:auto;bottom:auto';
  const line = (name, value) => {
    const row = D.createElement('div'), a = D.createElement('span'), b = D.createElement('span');
    a.textContent = name; b.textContent = value; b.translate = false; b.style.marginLeft = '8px';
    row.append(a, b); box.append(row);
    return b;
  };
  const cells = w.rows.map(r => line(r.name, '...')), info = line('지금', '...');
  const tick = () => { w.frame(); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  let whole = false;
  const id = setInterval(() => {
    if (!box.isConnected) D.body?.append(box);
    if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } // the last one opened is on top
    if (whole) return void (now() - w.rows.at(-1).at > 60000 && clearInterval(id)); // stays above the citizen card, which opens later
    whole = w.look();
    w.rows.forEach((r, i) => { if (r.at) cells[i].textContent = `${sec(r.at)} s, gap ${sec(r.gap)}`; });
    const G = g(), r = G?.renderer;
    info.textContent = [sec(now()) + ' s', r?.isWebGPURenderer ? 'WebGPU' : 'WebGL', G?.env?.quality, r && 'x' + r.getPixelRatio().toFixed(2), (r?.info?.programs?.length ?? '?') + ' shaders'].filter(Boolean).join(', ');
  }, 100);
}
