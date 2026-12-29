// This module ships only with Electron. Use the game's own tile queue
// and existing building detail ranges. Never write to a player record.
function desktopDetail(page, enabled, enoughMemory) {
  let current, extended, stable = 0, next = 0, wait = 30, fine = new Map();
  const info = { enabled, active:false, reason:'waiting', fps:0, samples:[] };
  // Put the upper end of a sunlit cheek or sleeve back in range
  // before tone mapping. Keep the RGB ratio and every value below the
  // knee. No copy of the scene, new draw, texture or depth change.
  let bank, light;
  const detach = [];
  function clearLight() {
    if (light) light.value = 0;
    for (const restore of detach) restore();
    detach.length = 0;
    bank = light = null;
  }
  function soften(m, kind, strength) {
    if (!m?.isMeshStandardMaterial || typeof m.onBeforeCompile !== 'function' ||
        typeof m.customProgramCacheKey !== 'function' || m.customProgramCacheKey() !== 'people-batch-' + kind) return;
    const build = m.onBeforeCompile, original = m.customProgramCacheKey;
    // Use the same fold mask as materials.js. A padded seam loses
    // its sheen sooner than the fabric either side of it.
    const amount = kind === 'cloth' ? 'mix(.44, .38, smoothstep(.72, 1., vColor.g))' : '.32';
    function prepare(sh, r) {
      build.call(this, sh, r);
      const out = '#include <opaque_fragment>';
      const source = sh.fragmentShader;
      if (!source.includes(out) || !source.includes('vec3 outgoingLight') ||
          !source.includes('float fineK =') || (kind === 'cloth' && !source.includes('vColor.g'))) return;
      sh.uniforms.uStreetSun = strength;
      sh.fragmentShader = 'uniform float uStreetSun;\n' + source.replace(out, `
        if (uStreetSun > 0.0 && fineK > 0.0) {
          float peak = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b));
          float shoulder = smoothstep(.55, 2.35, peak);
          outgoingLight *= 1.0 - uStreetSun * fineK * shoulder * ${amount};
        }
        ` + out);
    }
    function key() { return original.call(this) + '-sun'; }
    m.onBeforeCompile = prepare;
    m.customProgramCacheKey = key;
    detach.push(() => {
      if (m.onBeforeCompile === prepare) m.onBeforeCompile = build;
      if (m.customProgramCacheKey === key) m.customProgramCacheKey = original;
    });
  }
  // Use the batch's own staggered warm-up. Never set needsUpdate on
  // a live material. Changes of sun, weather or preset are one float.
  function daylight(g, sun) {
    if (!enoughMemory) return;
    const levels = g.npc?.nearAv?.levels, next = levels?.batches?.materials;
    if (bank && next !== bank) clearLight();
    if (!next) return;
    const q = g.env?.quality;
    const enabled = info.enabled && !page.__koopLean && !page.__koopLeaner && !page.__koopLite &&
      !g.mobile?.lowSpecActive && (q === 'high' || q === 'ultra' || q === 'cinematic');
    if (!bank) {
      if (!enabled) return;
      bank = next;
      light = { value:0 };
      soften(bank.skin, 'skin', light);
      soften(bank.cloth, 'cloth', light);
    }
    // Stable through a frame-rate dip. Leave night and indoor light alone.
    const sunlit = enabled && sun?.visible && levels.group?.parent === g.scene;
    const exposure = sunlit && sun.intensity * g.renderer.toneMappingExposure;
    light.value = exposure > 3 ? Math.min(1, (exposure - 3) / 5) : 0;
  }
  function release() {
    if (extended && current?.circle === extended) current.setReach(null);
    extended = null;
    for (const [part, {before, after}] of fine) {
      if (part.detailWithin !== after) continue;
      if (before === undefined) delete part.detailWithin; else part.detailWithin = before;
    }
    fine.clear(); current = null; stable = 0; info.active = false;
  }
  function toggle(e) {
    info.enabled = e.type === 'koop:detail-on';
    release();
    next = 0;
  }
  page.addEventListener('koop:detail-on', toggle);
  page.addEventListener('koop:detail-off', toggle);
  function update(g, fps, work) {
    const r = g.renderer, s = g.streamer, now = page.performance.now();
    info.fps = Math.round(fps || 0);
    if (now - info.sampleAt > 2500) info.samples.length = 0;
    info.sampleAt = now;
    if (info.samples.length >= 30) info.samples.shift();
    info.samples.push(info.fps);
    g.desktopView = info;
    const limited = !enoughMemory || page.__koopLean || page.__koopLeaner || page.__koopLite || g.mobile?.lowSpecActive;
    const state = !info.enabled ? 'off' : limited ? 'memory' : r.ownsPace ? 'webgpu' :
      !['high','ultra','cinematic'].includes(g.env?.quality) || g.st?.fpsCap ? 'preset' :
      !s?.circle || !s.setReach || !r.isWebGLRenderer ? 'waiting' : '';
    if (state) { info.reason = state; release(); return; }
    // A preset change can rebuild the base circle. Never undo another
    // renderer's setting or enlarge a circle twice.
    if (current && (s !== current || s.circle !== extended)) release();
    const full = (r.viewScale || 1) >= .99 && !g.frameGuard?.steps?.length;
    if (!fps || !full || fps < 45 || work > 11 || g.st?.mode === 'fly' || g.st?.metro) {
      if (info.active) { next = now + wait * 1000; wait = Math.min(480, wait * 2); }
      info.reason = 'pressure'; release(); return;
    }
    if (!info.active) {
      info.reason = 'waiting';
      stable = now >= next && !(now < info.stallUntil) && fps >= 54 && work < 8 && !s.pendingUploads ? stable + 1 : 0;
      if (stable < 10 || s.circle.base) return;
      const { nearR, midR, evictR, cap } = s.circle;
      if (![nearR, midR, evictR, cap].every(n => n > 0)) return;
      current = s;
      // Stay inside the far-city memory envelope. One extra ring of
      // uploads at most. Collision, simulation and the route are shared.
      s.setReach({ nearR:nearR + Math.min(150, nearR * .15),
        midR:Math.max(midR, Math.min(2900, midR + 300)),
        evictR:Math.max(evictR, Math.min(3500, evictR + 300)), cap:Math.max(cap, Math.min(230, cap + 30)) });
      extended = s.circle;
      info.active = true;
    }
    // Expose more of the already loaded, authored fine geometry. Only
    // the original renderer switches draw ranges, lighting and cutaways.
    info.reason = 'active';
    const visible = new Set();
    for (const e of g.landmarks?.entries || []) {
      if (!e.nearGroup?.visible || !e.nearLoaded || !e.detailParts) continue;
      for (const o of e.detailParts) {
        const u = o.userData;
        if (!u || !u.standardCount) continue;
        visible.add(u);
        if (!fine.has(u)) {
          const before = u.detailWithin, after = (before || 420) * 1.4;
          u.detailWithin = after;
          fine.set(u, {before, after});
        }
      }
    }
    for (const [u, values] of fine) if (!visible.has(u)) {
      if (u.detailWithin === values.after) {
        if (values.before === undefined) delete u.detailWithin; else u.detailWithin = values.before;
      }
      fine.delete(u);
    }
  }
  return { update, release, daylight, clearLight };
}
module.exports = { desktopDetail };
