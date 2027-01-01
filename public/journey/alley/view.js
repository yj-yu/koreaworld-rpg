import { compactRenderer } from './batch.js';
import { lit } from './escort.js';
import { buildScene, crossing } from './scene.js';

// Use one context for all outings in the open dialog. If the device
// refuses a second context, retain the same hit targets on a street map.
export function view(T, mount, choose, label, announce) {
  const canvas = document.createElement('canvas');
  mount.append(canvas);
  let renderer, packed, scene, block, game, last, cancel, disposed = false;
  let markers = [];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const stop = () => {
    cancel?.();
    cancel = null;
    mount.classList.remove('in-air');
  };
  function fallback() {
    stop();
    scene?.dispose();
    scene = null;
    packed?.dispose();
    packed = null;
    renderer?.dispose();
    renderer = null;
    mount.classList.add('map-only');
    canvas.hidden = true;
    announce();
  }
  function lost(event) {
    event.preventDefault();
    if (!disposed) {
      fallback();
      layout();
    }
  }
  canvas.addEventListener('webglcontextlost', lost);
  function start() {
    try {
      renderer = new T.WebGLRenderer({ canvas, antialias: false, alpha: false });
    } catch { fallback(); }
  }
  function layout() {
    const width = mount.clientWidth, height = mount.clientHeight;
    if (!game || !width || !height || disposed) return;
    if (scene) {
      try {
        scene.resize(width, height);
        scene.draw(game.state);
      } catch { fallback(); }
    }
    const pins = [];
    markers.forEach((b, i) => {
      const pad = block.pads[i];
      const [px, py] = scene ? scene.project(pad) : [50 + pad.x * 9, 50 + pad.z * 13];
      const r = b.offsetWidth / 2 + 1;
      const clamp = (v, max) => Math.max(r, Math.min(max - r, v));
      const baseX = (px / 100) * width, baseY = (py / 100) * height;
      let x = clamp(baseX, width), y = clamp(baseY, height);
      // Search close to the projected centre when two roof levels align.
      for (let j = 0; j < 128 && pins.some(([a, c]) => Math.hypot(a - x, c - y) < r * 2); j++) {
        const a = j * 2.39996, d = 5 * Math.sqrt(j + 1);
        x = clamp(baseX + d * Math.cos(a), width);
        y = clamp(baseY + d * Math.sin(a), height);
      }
      pins.push([x, y]);
      b.style.left = x + 'px';
      b.style.top = y + 'px';
    });
  }
  const observer = new ResizeObserver(layout);
  observer.observe(mount);
  function connect(session) {
    stop();
    scene?.dispose();
    scene = null;
    for (const b of markers) b.remove();
    game = session;
    last = null;
    block = game.block;
    markers = block.pads.map((pad, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'ac-pin';
      b.dataset.cat = 'pin-' + pad.id;
      b.textContent = String(i + 1);
      b.setAttribute('aria-label', label(pad));
      b.title = label(pad);
      b.addEventListener('click', () => choose(pad.id));
      mount.append(b);
      return b;
    });
    if (!renderer && !canvas.hidden) start();
    if (renderer) {
      try {
        packed ??= compactRenderer(T, renderer);
        scene = buildScene(T, packed, block);
      }
      catch { fallback(); }
    }
    layout();
  }
  return {
    connect,
    update(status, path, compare) {
      stop();
      markers.forEach((b, i) => {
        const s = status(block.pads[i]);
        b.dataset.state = s.kind;
        b.classList.toggle('ac-danger', !!s.danger);
        b.textContent = s.icon || String(i + 1);
        b.classList.toggle('ac-kit', s.kitten);
        const pad = block.pads[i];
        if (pad.lamp) b.dataset.lamp = lit(pad, game.state.turn + 1) ? 'on' : 'off';
        const mine = compare?.mine === pad.id;
        const other = compare?.other === pad.id;
        b.classList.toggle('ac-mine', mine);
        b.classList.toggle('ac-other', other);
        b.title = [s.text, mine && compare.me, other && compare.guest].filter(Boolean).join(' / ');
        b.setAttribute('aria-label', b.title);
      });
      const prior = last;
      last = game.state;
      if (!scene) return;
      if (!path || reduced.matches || !prior) {
        scene.draw(last);
        return;
      }
      mount.classList.add('in-air');
      cancel = crossing(path, (p, dt) => scene.draw(prior, p, dt), () => {
        mount.classList.remove('in-air');
        cancel = null;
        scene.draw(last);
      });
    },
    rotate(delta) {
      stop();
      scene?.rotate(delta);
      layout();
    },
    detach() {
      stop();
      game = null;
      last = null;
      scene?.dispose();
      scene = null;
      // Keep a single context for the dialog, but release the packed
      // street and its backing store while choosing another chapter.
      packed?.dispose();
      packed = null;
      renderer?.setSize(1, 1, false);
      for (const b of markers) b.remove();
      markers = [];
    },
    dispose() {
      disposed = true;
      observer.disconnect();
      this.detach();
      canvas.removeEventListener('webglcontextlost', lost);
      renderer?.dispose();
      renderer?.forceContextLoss();
    },
  };
}
