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

// Which calls to the graphics card held the page during each long freeze. A call that waits for the card (a shader being built, a picture
// being sent) shows up by name, everything else is the page's own code.
export function calls(protos, clock = now) {
  const spent = new Map(), whole = new Map();
  for (const proto of [].concat(protos)) for (const k of Object.getOwnPropertyNames(proto)) {
    const d = Object.getOwnPropertyDescriptor(proto, k), f = d.value;
    if (typeof f !== 'function' || !d.writable || k === 'constructor') continue;
    proto[k] = function (...a) {
      const t = clock();
      try { return f.apply(this, a); }
      finally { const ms = clock() - t; if (ms > 0) { spent.set(k, (spent.get(k) || 0) + ms); whole.set(k, (whole.get(k) || 0) + ms); } }
    };
  }
  const top = (m, n) => [...m].sort((a, b) => b[1] - a[1]).slice(0, n);
  return { take(n) { const r = top(spent, n); spent.clear(); return r; }, whole: n => top(whole, n) };
}

// The WebGPU page builds its shaders beside the drawing, so no freeze shows them: how many, how long, how many are left or were refused.
export function builds(r) {
  const s = r?.shaders;
  if (!s) return '';
  const h = r.shelf?.stats;
  return `built ${s.made} of ${s.asked} in ${sec(s.busy)}, slowest ${sec(s.slowest)}, left ${r.unfinished}, refused ${s.failed}` + (h ? `, from last visit ${h.taken}` : '');
}

// How long the graphics driver takes for each shader: from the call that builds it until it can draw. With background building
// (KHR_parallel_shader_compile) several are under way at once, so the times overlap; the page polls without waiting. A page that
// is frozen polls late, so a time is at most this long. Without the extension the build holds the call, and that is the time.
// For a slow chip that cannot be measured here (Intel UHD on Windows took minutes at the start): the report names the slow ones.
export function shaderClock(proto, clock = now) {
  const text = new WeakMap(), parts = new WeakMap(), exts = new WeakMap(), rows = [], open = new Map();
  const { shaderSource, attachShader, linkProgram, getProgramParameter } = proto, later = new WeakMap();
  proto.shaderSource = function (s, t) { text.set(s, t); return shaderSource.call(this, s, t); };
  proto.attachShader = function (p, s) { (parts.get(p) || parts.set(p, []).get(p)).push(s); return attachShader.call(this, p, s); };
  proto.linkProgram = function (p) {
    const start = clock(), out = linkProgram.call(this, p), src = (parts.get(p) || []).map(s => text.get(s) || '');
    if (!exts.has(this)) exts.set(this, !!this.getExtension?.('KHR_parallel_shader_compile'));
    const row = { name: label(src), chars: src.reduce((n, t) => n + t.length, 0), start, ms: 0, done: false };
    rows.push(row);
    if (exts.get(this)) open.set(p, [row, this]); else { row.ms = clock() - start; later.set(p, row); }
    return out;
  };
  // Without background building many drivers build at the first question about the result, not in linkProgram: add that wait.
  proto.getProgramParameter = function (p, k) {
    const row = later.get(p);
    if (!row) return getProgramParameter.call(this, p, k);
    later.delete(p);
    const t = clock();
    try { return getProgramParameter.call(this, p, k); } finally { Object.assign(row, { ms: row.ms + clock() - t, done: true }); }
  };
  return {
    rows,
    poll() {
      const t = clock();
      for (const [p, [row, gl]] of open) {
        let ready = true;
        try { ready = gl.isContextLost() || !!gl.getProgramParameter(p, 0x91B1); } catch {} // COMPLETION_STATUS_KHR: does not wait
        if (ready) { Object.assign(row, { ms: t - row.start, done: true }); open.delete(p); }
      }
      return open.size;
    },
    stop() { Object.assign(proto, { shaderSource, attachShader, linkProgram, getProgramParameter }); open.clear(); },
  };
}
// Three writes the material name into the shader. Without one: the first custom uniforms, and which variant it is.
export function label([vertex = '', fragment = '']) {
  const name = (fragment.match(/#define SHADER_NAME (.+)/) || vertex.match(/#define SHADER_NAME (.+)/) || [])[1]?.trim();
  const own = [...new Set([...fragment.matchAll(/uniform\s+(?:\w+\s+)?\w+\s+(u[A-Z]\w*)/g)].map(m => m[1]))].slice(0, 3).join(' ');
  const kind = [/#define USE_SHADOWMAP\b/.test(fragment) && 'shadow', /#define USE_BATCHING\b/.test(vertex) && 'batch', /#define USE_INSTANCING\b/.test(vertex) && 'inst'].filter(Boolean).join(' ');
  return [name || own || '?', kind && `(${kind})`].filter(Boolean).join(' ');
}
export function shaderReport(rows, head = '') {
  const done = rows.filter(r => r.done), sum = done.reduce((n, r) => n + r.ms, 0);
  const list = rows.slice().sort((a, b) => b.ms - a.ms || b.chars - a.chars);
  return [head, `shaders ${rows.length}, ready ${done.length}, sum ${sec(sum)} s`,
    ...list.map(r => `${r.done ? (r.ms / 1000).toFixed(2) : '>' + sec(now() - r.start)} s  ${Math.round(r.chars / 1000)}k  ${r.name}`)].filter(Boolean).join('\n');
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
  const card = ['WebGL2RenderingContext', 'GPUDevice', 'GPUQueue', 'GPUBuffer', 'GPUTexture', 'GPUCanvasContext', 'GPUCommandEncoder', 'GPURenderPassEncoder', 'GPUComputePassEncoder'].map(k => globalThis[k]?.prototype).filter(Boolean),
    gl = card.length && calls(card), names = list => list.filter(x => x[1] >= 50).map(([k, ms]) => `${k} ${sec(ms)}`).join(', ');
  const clockS = globalThis.WebGL2RenderingContext && shaderClock(WebGL2RenderingContext.prototype);
  const shaderBox = D.createElement('div'); shaderBox.style.cssText = 'margin-top:6px;white-space:pre-wrap;font-size:10px;line-height:1.4;max-width:min(560px,calc(100vw - 36px))';
  const note = D.createElement('div'); note.textContent = '셰이더마다 준비 시간을 잽니다. 대부분 5분 안에 끝나고, 그동안 화면이 멈출 수 있습니다. 언제든 측정 멈춤을 누르거나, 주소에서 times=1을 지우고 다시 열면 멈춥니다. 게임은 평소처럼 저장됩니다.';
  const table = D.createElement('div'); table.translate = false;
  const bar = D.createElement('div'); bar.style.cssText = 'margin-top:4px;display:flex;gap:6px;pointer-events:auto';
  const button = (label, act) => { const b = D.createElement('button'); b.textContent = label; b.style.cssText = 'font:11px sans-serif;padding:3px 8px;border-radius:6px;border:0;background:#fff;color:#000;cursor:pointer'; b.onclick = () => act(b); bar.append(b); return b; };
  let stopped = false;
  const head = () => { const G = g(), r = G?.renderer, gl = r?.getContext?.(), e = gl?.getExtension?.('WEBGL_debug_renderer_info');
    return [gl && String(gl.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : gl.RENDERER)), G?.env?.quality, r && 'x' + r.getPixelRatio().toFixed(2), sec(now()) + ' s'].filter(Boolean).join(', '); };
  if (clockS) {
    button('측정 멈춤', b => { stopped = true; clockS.stop(); b.textContent = '멈췄습니다'; b.disabled = true; });
    button('보고서 복사', b => { const t = shaderReport(clockS.rows, head()); navigator.clipboard?.writeText(t).then(() => { b.textContent = '복사됨'; }, () => { table.textContent = t; b.textContent = '아래 글을 직접 복사하세요'; }); });
    shaderBox.append(note, bar, table);
    const show = setInterval(() => {
      const rows = clockS.rows, open = rows.filter(r => !r.done).length;
      table.textContent = shaderReport(rows).split('\n').slice(0, 16).join('\n') + (stopped ? '' : open ? `\n... ${open}` : '');
      if (stopped || now() > 15 * 60e3) clearInterval(show);
    }, 500);
  }
  const freezes = [], shaders = () => g()?.renderer?.info?.programs?.length || 0;
  let before = now(), had = 0, pace = 0; // pace: ms from one picture to the next, lately
  const longest = D.createElement('div'); longest.translate = false; longest.style.cssText = 'margin-top:6px;white-space:pre-wrap;font-size:10px;line-height:1.4';
  const tick = () => {
    w.frame(); clockS?.poll();
    const t = now(), ms = t - before, used = gl?.take(3) || [], n = shaders();
    if (ms > 400) {
      freezes.push([before, ms, names(used), n - had]);
      freezes.sort((a, b) => b[1] - a[1]).length = Math.min(freezes.length, 9);
    }
    pace += (ms - pace) * .1;
    before = t; had = n;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  box.append(longest, shaderBox); box.style.maxWidth = 'calc(100vw - 36px)';
  let whole = false;
  const id = setInterval(() => {
    if (!box.isConnected) D.body?.append(box);
    if (box.showPopover) { if (box.matches(':popover-open')) box.hidePopover(); box.showPopover(); } // the last one opened is on top
    const end = whole && now() - w.rows.at(-1).at > 60000;
    if (whole && !g()?.renderer?.shaders) return void (end && clearInterval(id));
    if (end) clearInterval(id); // stays above the citizen card, which opens later
    whole = w.look();
    w.rows.forEach((r, i) => { if (r.at) cells[i].textContent = `${sec(r.at)} s, gap ${sec(r.gap)}`; });
    const G = g(), r = G?.renderer;
    longest.textContent = freezes.slice().sort((a, b) => a[0] - b[0]).map(([at, ms, by, n]) => `${sec(at)} +${sec(ms)}: ${by || 'script'}${n > 0 ? `, ${n} new shaders` : ''}`).join('\n') + (gl ? '\nall: ' + names(gl.whole(6)) : '') + (r?.shaders ? '\n' + builds(r) : '');
    info.textContent = [sec(now()) + ' s', r?.isWebGPURenderer ? 'WebGPU' : 'WebGL', G?.env?.quality, r && 'x' + r.getPixelRatio().toFixed(2), !r?.shaders && (r?.info?.programs?.length ?? '?') + ' shaders', `${Math.round(pace)} ms a picture, ${Math.round(G?.workMs || 0)} of it script`].filter(Boolean).join(', ');
  }, 100);
}
