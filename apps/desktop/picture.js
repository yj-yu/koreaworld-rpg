const { existsSync } = require('node:fs');
const { join } = require('node:path');

// Older installed packs have the lowest preset but only choose it on
// certain Intel chips. Use the same detector as newer games. Do not
// create a probe context or take over the canvas before Three owns it.
function startScript(webgl) {
  if (!/^(disabled|unavailable)|software/.test(webgl)) return '';
  const bundled = join(__dirname, 'world', 'weak-chip.js');
  const { softwareDesktop, chipName } = require(existsSync(bundled) ? bundled : '../../public/lib/weak-chip.js');
  return '(' + desktopStart + ')(window,' + softwareDesktop + ',' + chipName + ');';
}

function desktopStart(page, software, chip, load = href => import(href)) {
  const { document, location } = page, canvas = document.getElementById('c');
  const cover = document.getElementById('loading'), start = document.getElementById('start');
  const params = new URLSearchParams(location.search);
  let observer, cancelled = false;
  function cancel() { cancelled = true; observer?.disconnect(); }
  function eligible() {
    if (cancelled || !canvas || !cover || !start || cover.style.display === 'none' ||
        cover.classList.contains('ld-go') || page.__game?.worldFrames || page.__koopLite ||
        page.__koopRenderer || page.__koopApp !== 'desktop' || page.__koopResume || page.__koopBack ||
        ['lite','lean','gl','gpu','time','tier'].some(k => params.has(k))) return false;
    try {
      const ui = JSON.parse(page.localStorage.getItem('seoulworld.ui.v1') || '{}');
      const wish = page.localStorage.getItem('seoulworld-rpg.graphics.v1');
      return ui && typeof ui === 'object' && !Array.isArray(ui) && !ui.q && !ui.lited && (!wish || wish === '"old"');
    } catch { return false; }
  }
  async function check() {
    try {
      if (!canvas.getAttribute('data-engine')?.startsWith('three.js')) return;
      observer?.disconnect();
      if (!eligible()) return;
      const name = page.__game?.renderer?.gpuName || chip(null, canvas.getContext('webgl2'));
      if (!software(name, page)) return;
      const { reopen } = await load(new URL('lib/lite.js', location.href).href);
      // The game itself, or the player, may have acted during the import.
      if (eligible() && typeof reopen === 'function') reopen('lite', page);
    } catch { /* Keep older, offline and incomplete copies playable. */ }
  }
  if (!eligible()) return;
  start.addEventListener('click', cancel, { once:true, capture:true });
  page.addEventListener('pagehide', cancel, { once:true });
  observer = new page.MutationObserver(check);
  observer.observe(canvas, { attributes:true, attributeFilter:['data-engine'] });
  return check();
}

// Runs in the game's main world with no Electron or Node capabilities.
// Use the same frame guard as the current game, including its CPU test,
// frame cap, 30 Hz detection and backoff after an unsuccessful recovery.
function desktopPicture(frameGuard, page, detail, street) {
  const { document } = page;
  let renderer, guard, previous, unbind, cache, busy = 0;
  const cover = document.getElementById('loading');
  // A fast average can hide clusters of long frames. Chromium delivers
  // only actual stalls here. No second animation loop or frame polling.
  let observer, lastStall = -Infinity, lastNotice = -Infinity;
  if (page.PerformanceObserver?.supportedEntryTypes?.includes('long-animation-frame')) {
    observer = new page.PerformanceObserver(list => {
      const g = page.__game, info = g?.desktopView;
      if (!info || document.hidden || !previous || page.__loopHook || g.worldFrames < 30 ||
          cover && cover.style.display !== 'none') return;
      const now = page.performance.now();
      for (const frame of list.getEntries()) {
        const end = frame.startTime + frame.duration;
        if (now - end > 1500 || end <= lastStall) continue;
        const clustered = end - lastStall < 1500;
        lastStall = end;
        if (!clustered && frame.duration < 150) continue;
        info.stallUntil = now + 3500;
        if (now - lastNotice < 4000) continue;
        lastNotice = now;
        page.dispatchEvent(new page.Event('koop:stall'));
      }
    });
    observer.observe({ type:'long-animation-frame' });
  }

  // The distant shadow already snaps in light space (far-shadow.js).
  // Rounding the near target along X, Y and Z leaves a fractional texel
  // in each actual map axis. Align before still-shadow.js keeps the pose
  // so its cached buildings and the live people use the identical grid.
  function steadySun(g) {
    const still = page.__koopStill;
    const sun = g.scene?.children.find(o => o.isDirectionalLight && o.name !== 'far-shadow' && o.shadow?.camera?.isOrthographicCamera);
    if (!sun || typeof still?.update !== 'function' || !g.THREE?.Vector3) return;
    const { Vector3 } = g.THREE, dir = new Vector3(), right = new Vector3(), up = new Vector3(), Y = new Vector3(0, 1, 0);
    const { position, target, shadow } = sun, saved = still.update, radius = shadow.radius;
    // Limit the spread of the rotating PCF taps at a boundary, keeping
    // hardware filtering, map size, contact bias and all five samples.
    const filteredRadius = Math.min(radius, .9);
    shadow.radius = filteredRadius;
    // Earlier cached game builds held WebGL handles across a context
    // reset. Keep all casters visible with their full draw on those builds.
    const canvas = g.renderer.domElement, originalStore = g.renderer.properties;
    const restored = () => {
      if (!still.restoredMaps && originalStore !== g.renderer.properties) still.enabled = false;
    };
    canvas?.addEventListener?.('webglcontextrestored', restored);
    function aligned(tiles, now) {
      if (g.renderer.ownsPace) return saved.call(this, tiles, now);
      detail?.daylight?.(g, sun);
      if (sun.castShadow) {
        const c = shadow.camera, at = target.position;
        const dx = (c.right - c.left) / shadow.mapSize.x, dy = (c.top - c.bottom) / shadow.mapSize.y;
        // The normal walking camera aims half a box ahead. Orbiting
        // in place would rotate that offset through half a city block,
        // repeatedly invalidating the static depth map. Follow the feet
        // while walking. Keep the original anchors on flights and photos.
        const p = g.st?.pos, half = (c.right - c.left) / 2;
        if (p && g.st.mode === 'walk' && !g.st.hallEye && !g.st.metro &&
            Math.abs(Math.hypot(at.x - p.x, at.z - p.z) - half / 2) <= 2 * dx) {
          position.x += p.x - at.x; position.z += p.z - at.z;
          at.x = p.x; at.z = p.z;
        }
        dir.subVectors(position, at).normalize();
        right.crossVectors(Y, dir).normalize();
        up.crossVectors(dir, right);
        if (dx > 0 && dy > 0 && right.lengthSq() > .99) {
          const x = at.dot(right), y = at.dot(up);
          const a = Math.round(x / dx) * dx - x, b = Math.round(y / dy) * dy - y;
          at.addScaledVector(right, a).addScaledVector(up, b);
          position.addScaledVector(right, a).addScaledVector(up, b);
        }
      }
      return saved.call(this, tiles, now);
    }
    still.update = aligned;
    return () => {
      canvas?.removeEventListener?.('webglcontextrestored', restored);
      if (still.update === aligned) still.update = saved;
      if (shadow.radius === filteredRadius) shadow.radius = radius;
    };
  }

  function reset() {
    if (guard) while (guard.steps.length) guard.steps.pop()[1]();
    guard = null;
    busy = 0;
  }
  function govern(r) {
    return frameGuard({ aim:45, slowFor:2, settle:4, upAfter:15, deep:true, actions:{
      dpr(factor) {
        // Only shrink the world targets. Resizing the canvas stalls the
        // graphics process and blurs the menus. Never change a preset.
        const was = r.viewScale || 1;
        const floor = Math.max(.5, .62 / (r.getPixelRatio() || 1));
        const next = Math.max(floor, was * factor);
        if (!(next < was - .01)) return null;
        r.viewScale = next;
        return () => { if (r.viewScale === next) r.viewScale = was; };
      },
      reflect() {
        const was = page.__koopReflectSlow;
        if (was > 1) return null;
        page.__koopReflectSlow = 2;
        return () => { if (page.__koopReflectSlow === 2) page.__koopReflectSlow = was; };
      },
    } });
  }

  function sample() {
    const g = page.__game, r = g?.renderer;
    if (renderer !== r) {
      reset();
      previous = null;
      detail?.release();
      street?.pause();
      unbind?.();
      detail?.clearLight?.();
      cache = unbind = null;
      renderer = r;
    }
    if (!r) return;
    // The shadow cache can arrive after the renderer or be replaced
    // on a change of quality. Keep just one grid and daylight hook.
    const still = page.__koopStill;
    if (r.isWebGLRenderer && !r.ownsPace && (cache !== still || (still && !unbind))) {
      unbind?.();
      cache = still;
      unbind = still ? steadySun(g) : null;
      if (!unbind) detail?.daylight?.(g, null);
    }
    if (!g.worldFrames && street && !document.hidden && !page.__loopHook) void street.prepare?.(g);
    const cinematic = !r.ownsPace && !page.__koopLite && g.env?.quality === 'cinematic' && r.worldPass;
    if (!cinematic && guard) reset();
    if (document.hidden || page.__loopHook || !g.worldFrames || cover && cover.style.display !== 'none') {
      previous = null;
      detail?.release();
      street?.pause();
      guard?.sample(0, 0);
      busy = 0;
      return;
    }
    const last = previous, now = page.performance.now();
    previous = { time:now, frames:g.worldFrames };
    if (!last) return;
    const elapsed = now - last.time;
    const fps = elapsed > 0 && elapsed < 2500 ? (g.worldFrames - last.frames) * 1000 / elapsed : 0;
    const cap = g.st?.fpsCap || 0;
    if (cinematic) {
      guard ||= govern(r);
      guard.sample(fps, g.workMs || 0, cap);
    }
    detail?.update(g, fps, g.workMs || 0);
    street?.update(g);
    // During sustained pressure let only one pack request through.
    // Real requests for the current street never wait on this signal.
    const held = fps >= 28.5 && fps <= 31.5 && (g.workMs || 0) < 16;
    busy = !held && fps > 0 && fps < Math.min(38, cap ? cap * .9 : Infinity) ? busy + 1 : 0;
    if (busy >= 2 && busy % 2 === 0) page.dispatchEvent(new page.Event('koop:busy'));
  }
  const timer = page.setInterval(sample, 1000);
  page.addEventListener('pagehide', () => {
    page.clearInterval(timer);
    observer?.disconnect();
    reset();
    detail?.release();
    detail?.clearLight?.();
    unbind?.();
  }, { once:true });
}

module.exports = { desktopPicture, desktopStart, startScript };
