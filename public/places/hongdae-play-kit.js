// Shared by the things to do at hongdae-play: keys taken over while playing, a drawing board at the lower edge, buttons, and the people who gather.
const D = document, { sin, cos, atan2, hypot, min, max, random, PI } = Math;
export const lerp = (a, b, t) => a + (b - a) * t, clamp = (x, a, b) => min(b, max(a, x));
/** Keys the game would use for walking go to fn(code, down) instead while something is played. fn answers true for the keys it wants */
export function grabKeys(fn) {
  const dn = e => { if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA)$/.test(D.activeElement?.tagName)) return; if (fn(e.code, true, e.repeat)) { e.preventDefault(); e.stopImmediatePropagation(); } }, up = e => { if (fn(e.code, false)) e.preventDefault(); };
  addEventListener('keydown', dn, true); addEventListener('keyup', up, true); return () => { removeEventListener('keydown', dn, true); removeEventListener('keyup', up, true); };
}
function css() { if (D.getElementById('hp-css')) return; const c = D.createElement('style'); c.id = 'hp-css'; c.textContent = `
.hp-b{position:fixed;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);z-index:36;touch-action:none;user-select:none;-webkit-user-select:none;font:700 14px/1.3 system-ui,sans-serif;color:#fff}
.hp-b canvas{display:block;touch-action:none}.hp-x{position:absolute;right:4px;top:-2px}
.hp-b button,.hp-x{min-width:44px;min-height:40px;padding:6px 13px;border:1px solid rgba(255,255,255,.28);border-radius:12px;background:rgba(16,18,26,.78);color:#fff;font:700 14px system-ui,sans-serif;cursor:pointer;touch-action:none}
.hp-b button:hover{background:rgba(48,54,74,.9)}.hp-b button:active,.hp-b button.on{background:#e7a43a;color:#1a1410;transform:translateY(1px)}
.hp-p{display:flex;flex-direction:column;gap:8px;align-items:center;padding:10px 12px;border-radius:16px;background:rgba(12,14,20,.62)}.hp-r{display:flex;gap:7px;align-items:center;justify-content:center;flex-wrap:wrap}.hp-t{max-width:min(520px,90vw);text-align:center;text-shadow:0 1px 3px #000}
.hp-c{width:34px;height:34px;min-width:34px!important;min-height:34px!important;border-radius:50%!important;padding:0!important;border:3px solid rgba(255,255,255,.5)!important}.hp-c.on{border-color:#fff!important;transform:scale(1.18)!important}
.hp-paint{position:fixed;inset:0;z-index:35;cursor:crosshair;touch-action:none}.hp-flash{position:fixed;inset:0;z-index:37;background:#fff;pointer-events:none;animation:hpf .4s forwards}@keyframes hpf{to{opacity:0}}
.hp-strip{position:fixed;left:50%;top:48%;transform:translate(-50%,-50%) rotate(-2deg);z-index:37;max-height:76vh;width:auto;border-radius:3px;box-shadow:0 14px 50px rgba(0,0,0,.6);animation:hps .7s cubic-bezier(.2,.9,.3,1.1)}@keyframes hps{from{transform:translate(-50%,-160%) rotate(3deg)}}
@media (prefers-reduced-motion:reduce){.hp-strip,.hp-flash{animation-duration:.01s}}`; D.head.append(c); }
/** Panel at the lower edge. rows: arrays of [label, code or function, class]; text() changes its line of words */
export function panel(words, rows, onCode) {
  css(); const el = D.createElement('div'); el.className = 'hp-b'; el.translate = false; const p = D.createElement('div'); p.className = 'hp-p'; const t = D.createElement('div'); t.className = 'hp-t'; t.setAttribute('role', 'status'); t.textContent = words; p.append(t);
  for (const row of rows) { const r = D.createElement('div'); r.className = 'hp-r'; for (const [label, code, cls, colour] of row) { const b = D.createElement('button'); b.type = 'button'; b.textContent = label; if (cls) b.className = cls; if (colour) { b.style.background = colour; b.setAttribute('aria-label', colour); } b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); if (typeof code === 'function') code(b); else { b.setPointerCapture?.(e.pointerId); onCode(code, true); } }; if (typeof code !== 'function') b.onpointerup = b.onpointercancel = () => onCode(code, false); r.append(b); } p.append(r); }
  el.append(p); D.body.append(el); return { el, text(s) { if (t.textContent !== s) t.textContent = s; }, close() { el.remove(); } };
}
/** Drawing board: draw(g, w, h) each frame, onTap(x, y) in its own pixels, stop: words of the button that ends it */
export function board(w0, h0, onTap, stop, onStop) {
  css(); const el = D.createElement('div'); el.className = 'hp-b'; el.translate = false; const c = D.createElement('canvas'), w = min(w0, innerWidth - 12), h = min(h0, innerHeight * .5) | 0, q = min(2, devicePixelRatio || 1); c.width = w * q; c.height = h * q; c.style.width = w + 'px'; c.style.height = h + 'px'; const g = c.getContext('2d'); g?.scale(q, q);
  const b = D.createElement('button'); b.type = 'button'; b.className = 'hp-x'; b.textContent = stop; b.tabIndex = -1; b.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); onStop(); };
  c.onpointerdown = e => { e.preventDefault(); e.stopPropagation(); const r = c.getBoundingClientRect(); onTap(e.clientX - r.left, e.clientY - r.top); }; el.append(c, b); D.body.append(el); return { el, g, w, h, close() { el.remove(); } };
}
export const flash = () => { css(); const f = D.createElement('div'); f.className = 'hp-flash'; D.body.append(f); setTimeout(() => f.remove(), 450); };
export const strip = c => { css(); c.className = 'hp-strip'; D.body.append(c); return () => c.remove(); };
/** Looks out of one's own eyes for a while. Returns the way back */
export function ownEyes(g, yaw, pitch) {
  const cj = g.cj, st = g.st, was = [st.camYaw, st.camPitch, st.camDist]; let on = 0; if (cj?.setFp && !cj.fp) { cj.setFp(true, true); on = 1; } else if (!cj?.setFp) st.camDist = .6;
  st.camYaw = yaw + PI; st.camPitch = pitch; return () => { if (on && g.cj?.fp) g.cj.setFp(false, true); [st.camYaw, st.camPitch, st.camDist] = was; };
}

/** People who come, stand and go. They are guests of the street crowd (collider.outdoorVisitors), so they cost no draw call of their own. Used only while no other place has set its own */
export function createCrowd(K) {
  const list = []; let n = 0, checkT = 0; const cap = K.low ? 14 : 24;
  const C = {
    list, cap, get mine() { return K.coll()?.outdoorVisitors === list; },
    add(o) { if (list.length >= cap) return null; const r = random(), q = { id: 'hongdae-play-' + n, uid: 'hongdae-play-' + n++, age: o.age || 18 + (r * r * 26 | 0), sex: o.sex || (random() < .55 ? '여자' : '남자'), x: o.x, z: o.z, y: K.ground(o.x, o.z), yaw: o.yaw || 0, mode: 'stand', p: random(), smile: .35, h: 0, gy: 0, tx: o.x, tz: o.z, face: o.yaw || 0, v: 1.15 + random() * .35, t: random() * 2, gest: 'none', gestT: 0, next: null, ...o.more }; q.gy = q.y; list.push(q); return q; },
    /** walks straight to a spot, then turns to face; then(q) is called there */
    go(q, x, z, face, then = null) { q.tx = x; q.tz = z; if (face != null) q.face = face; q.mode = 'walk'; q.next = then; q.gest = 'none'; },
    drop(q) { const i = list.indexOf(q); if (i >= 0) list.splice(i, 1); q.dead = 1; },
    /** one gesture of the street people: clap, cheer, laugh, nod, wave, dance, surprise, photo, v_sign, big_heart */
    act(q, name) { if (q.mode === 'stand') { q.gest = name; q.gestT = .35; } },
    clear(ok = () => true) { for (let i = list.length; i--;) if (ok(list[i])) { list[i].dead = 1; list.splice(i, 1); } },
    tick(dt) {
      if ((checkT -= dt) < 0) { checkT = .5; const c = K.coll(); if (c) { if (list.length && !c.outdoorVisitors) c.outdoorVisitors = list; else if (!list.length && c.outdoorVisitors === list) delete c.outdoorVisitors; } }
      for (let i = list.length; i--;) {
        const q = list[i]; if (q.gestT > 0 && (q.gestT -= dt) <= 0) q.gest = 'none';
        if (q.lk && !q.own) { q.own = 1; try { Object.defineProperty(q.lk, 'gesture', { get: () => q.gest, set() {}, configurable: true }); } catch {} }
        let to = q.face;
        if (q.mode === 'walk') {
          const dx = q.tx - q.x, dz = q.tz - q.z, d = hypot(dx, dz), s = q.v * dt; if (d <= s + .02) { q.x = q.tx; q.z = q.tz; q.mode = 'stand'; const f = q.next; q.next = null; f?.(q); if (q.dead) continue; } else { q.x += dx / d * s; q.z += dz / d * s; to = atan2(dx, dz); }
          if ((q.t -= dt) < 0) { q.t = .16; q.gy = K.ground(q.x, q.z, q.y); }
        }
        q.y += (q.gy - q.y) * min(1, dt * 9); const w = atan2(sin(to - q.yaw), cos(to - q.yaw)); q.yaw += w * min(1, dt * 6);
      }
    },
    dispose() { list.length = 0; const c = K.coll(); if (c?.outdoorVisitors === list) delete c.outdoorVisitors; },
  };
  return C;
}
