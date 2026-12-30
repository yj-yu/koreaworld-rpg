// Looking over the sights in the target practice of the reserve training centre: the picture from the eye, the rifle in front of it, mouse, keys and
// touch, and the few words on the screen. The rooms (range.js, screen.js) and the drone ground (drone.js) say what is there to aim at.
//   const A = createAim({ yaw, pitch, wide, high, own, laser, steady });   A.eye = { x, y, z } (world);   A.step(dt);   A.close()
//     yaw, pitch: where the look starts; wide, high: how far it may turn from there, radians. own: the room is drawn, so the picture may start close to the eye
//     A.dir() -> unit vector of the barrel;   A.fire = () => true when a round left;   A.tap = { reload, cover, step }   what the keys and buttons do
//     A.say(title, line, button, run)   the card with one button (E or Enter);   A.show({ left, right, note })   A.hit(text)   A.pulse()
import { kit } from '../../life/er-build.js';
import { lock } from '../../life/carried.js';

const { sin, cos, min, max, PI, exp, abs } = Math, G = () => globalThis.__game, tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const CSS = `#aim{position:fixed;inset:0;z-index:43;touch-action:none;cursor:none;color:#f6f9fd;font:600 15px/1.35 var(--task-font,"Pretendard Variable",system-ui,sans-serif);-webkit-user-select:none;user-select:none}
#aim [hidden]{display:none!important}#aim .box{position:absolute;padding:8px 14px;border-radius:12px;background:rgb(10 17 28/80%);font-variant-numeric:tabular-nums}
#aim .l{left:calc(20px + var(--mb-l,0px));bottom:calc(20px + var(--mb-b,0px))}#aim .r{right:calc(20px + var(--mb-r,0px));bottom:calc(20px + var(--mb-b,0px));text-align:right;font-size:22px}#aim .r small{display:block;font-size:13px;color:#cfdaea}
#aim .note{left:50%;top:calc(66px + var(--mb-t,0px));transform:translateX(-50%);max-width:calc(100vw - 40px);box-sizing:border-box;text-align:center}
#aim .told{position:absolute;left:50%;top:calc(50% + 54px);transform:translateX(-50%);color:#ffd34d;font-size:17px;text-shadow:0 1px 3px #000;white-space:nowrap}
#aim .dot{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff;box-shadow:0 0 2px #000}
#aim .edge{position:absolute;inset:0;pointer-events:none;box-shadow:inset 0 0 90px 12px rgb(255 120 50/60%);opacity:0;transition:opacity .5s}#aim .edge.on{opacity:1;transition:none}
#aim .card{left:50%;top:18%;transform:translateX(-50%);width:max-content;max-width:min(460px,calc(100vw - 32px));box-sizing:border-box;padding:16px 20px;background:rgb(10 17 28/92%);text-align:center;cursor:default}
#aim .card strong{display:block;font-size:20px}#aim .card p{margin:6px 0 0;font-size:14px;font-weight:500;color:#cfdaea;white-space:pre-line;text-wrap:balance}
#aim button{border:0;color:#fff;font:inherit;cursor:pointer;touch-action:none}#aim .card button{margin-top:12px;min-height:44px;padding:0 20px;border-radius:12px;background:#2f6fd0}#aim .card button:hover{background:#3d80e4}#aim .card button:active{background:#2559a8}#aim kbd{margin-left:8px;padding:2px 8px;border-radius:5px;background:#ffffff33;font:inherit;font-size:13px}
#aim .quit{position:absolute;right:calc(20px + var(--mb-r,0px));top:calc(66px + var(--mb-t,0px));min-height:44px;padding:0 14px;border-radius:12px;background:rgb(10 17 28/80%)}#aim .quit:hover{background:rgb(38 52 74/90%)}
#aim .pad{display:none}body.mb-touch #aim .pad{display:block}body.mb-touch #aim kbd{display:none}#aim .pad button{position:absolute;display:grid;place-items:center;border-radius:50%;background:rgb(16 27 45/72%);box-shadow:inset 0 0 0 1.5px rgb(255 255 255/38%)}#aim .pad button.on{background:rgb(64 110 190/85%)}#aim .pad svg{width:46%;height:46%;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#aim .go{right:calc(22px + var(--mb-r,0px));bottom:calc(100px + var(--mb-b,0px));width:78px;height:78px}#aim .near{right:calc(114px + var(--mb-r,0px));bottom:calc(90px + var(--mb-b,0px));width:58px;height:58px}#aim .hide{right:calc(110px + var(--mb-r,0px));bottom:calc(160px + var(--mb-b,0px));width:54px;height:54px}#aim .load{right:calc(34px + var(--mb-r,0px));bottom:calc(192px + var(--mb-b,0px));width:54px;height:54px}
#aim :is(.note,.card){word-break:keep-all}body.mb-touch:not(.mb-land) #aim .note{top:calc(120px + var(--mb-t,0px));width:max-content}body.mb-touch #aim .r{padding:5px 11px;font-size:17px}body.aim-on :is(#mb-stick,#mb-stickzone,#mb-actions,#explore-use){visibility:hidden}`;
const svg = d => `<svg viewBox="0 0 24 24"><path d="${d}"/></svg>`, HTML = `<div class="edge"></div><i class="dot"></i><div class="told"></div><div class="box note"></div><div class="box l"></div><div class="box r"><span></span><small></small></div><button type="button" class="quit"></button>
<div class="pad"><button type="button" class="go">${svg('M12 2v5M12 17v5M2 12h5M17 12h5M12 11v2')}</button><button type="button" class="near">${svg('M4 11a7 7 0 1 0 14 0a7 7 0 1 0-14 0M16 16l5 5')}</button><button type="button" class="hide">${svg('M12 3v11M7 10l5 5 5-5M5 20h14')}</button><button type="button" class="load">${svg('M20 11a8 8 0 1 0-2 6M20 5v6h-6')}</button></div><div class="box card" role="status"><strong></strong><p></p><button type="button"><span></span><kbd>E</kbd></button></div>`;

/** A plain practice rifle seen from its stock, the line of sight along -z through the origin. No maker's or unit's marks; sizes are estimates */
export function rifle(THREE, laser) {
  const b = kit(THREE), K = '#474b51', M = '#5c6067';
  b.soft(K, 0, -.066, -.16, .040, .062, .22, .008); b.soft(K, 0, -.080, .03, .036, .085, .18, .012); b.soft(K, 0, -.145, -.10, .032, .11, .042, .01, { rx: -.32 }); b.soft('#4d5254', 0, -.16, -.20, .026, .16, .062, .006, { rx: .14 });
  b.tube(K, [0, -.058, -.26], [0, -.058, -.52], .024, 14); for (let i = 0; i < 7; i++) b.tube('#33363b', [0, -.058, -.285 - i * .034], [0, -.058, -.293 - i * .034], .0255, 14);
  b.tube(M, [0, -.055, -.52], [0, -.055, -.78], .0085, 10); b.tube(M, [0, -.055, -.76], [0, -.055, -.80], .012, 10);
  // rear sight: a ring to look through on a low base. Front sight: a post between two ears
  b.box(K, 0, -.028, -.15, .012, .026, .05); for (let i = 0; i < 28; i++) { const a = i / 28 * 2 * PI, c = (i + 1.15) / 28 * 2 * PI, r = .0112; b.tube(K, [r * cos(a), r * sin(a), -.15], [r * cos(c), r * sin(c), -.15], .0016, 6); }
  b.box(K, 0, -.032, -.56, .012, .036, .02); b.box('#0d0e10', 0, -.0095, -.56, .0022, .019, .003); for (const s of [-1, 1]) b.box(K, s * .0125, -.008, -.56, .0024, .034, .012, { rz: -s * .22 });
  if (laser) { b.soft('#15161a', 0, -.092, -.66, .040, .036, .10, .006); b.box('#d8a21c', 0, -.092, -.635, .0415, .0375, .014); }
  const m = new THREE.Mesh(b.done(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .55, metalness: .15 })); m.name = 'reserve-rifle'; m.frustumCulled = false; m.castShadow = false; return m;
}

export function createAim({ scene, yaw = 0, pitch = 0, wide = .5, high = .3, own = true, laser = false, steady = () => [0, 0], fov = 58, close = 24 }) {
  const g = G(), { THREE, renderer: R, camera: cam } = g, D = document, life = new AbortController(), { signal } = life, touch = D.body.classList.contains('mb-touch');
  const css = D.createElement('style'), el = D.createElement('div'); css.textContent = CSS; el.id = 'aim'; el.innerHTML = HTML; D.head.append(css); D.body.append(el); D.body.classList.add('aim-on'); lock('aim', true);
  const q = s => el.querySelector(s), seen = new Map(), put = (s, t) => { if (seen.get(s) !== t) { seen.set(s, t); q(s).textContent = t; if (s !== '.r small') q(s).closest('.box')?.toggleAttribute('hidden', !t); } };
  const gun = rifle(THREE, laser), big = own ? 1 : 8; if (!own) gun.material.color.setScalar(.45); gun.scale.setScalar(big); scene.add(gun); gun.visible = false;       // out of doors it is drawn larger and farther off: the picture is the same
  const E = new THREE.Euler(0, 0, 0, 'YXZ'), Q = new THREE.Quaternion(), V = new THREE.Vector3(), H = new THREE.Vector3(), S = { y: 0, p: 0, k: 0, kick: 0, t: 0, told: 0, edge: 0, near: false, still: false, down: false, run: null, over: false };
  const A = { eye: { x: 0, y: 0, z: 0 }, fire: null, tap: {}, armed: false, get near() { return S.k > .5; }, get still() { return S.still; }, get held() { return S.down; }, gun, el,
    look: [0, 0], dir() { E.set(pitch + S.p + A.look[1], yaw + S.y + A.look[0], 0); return V.set(0, 0, -1).applyEuler(E); }, turn(a, b) { S.y = a; S.p = b; }, get turned() { return [S.y, S.p]; } };
  q('.card').hidden = true; put('.quit', tr('그만하기')); put('.told', ''); put('.note', ''); put('.l', ''); put('.r span', '');
  for (const [s, t] of [['.go', '총 쏘기'], ['.near', '조준경 보기'], ['.hide', '몸 숨기기'], ['.load', '탄창 갈기']]) q(s).setAttribute('aria-label', tr(t));

  // ---- hands
  const shoot = () => { if (!A.armed || S.over) return; if (A.fire?.()) { S.kick = 1; } }, turn = (dx, dy, k) => { const f = k * (.35 + .65 * cam.fov / fov) * (g.st.sens || 1) * (S.k > .5 ? .5 : 1); S.y = max(-wide, min(wide, S.y - dx * f)); S.p = max(-high, min(high, S.p - dy * f)); };
  const on = (t, k, f, o) => t.addEventListener(k, f, { signal, ...o }), typing = () => /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement?.tagName || '');
  let finger = null, quitting = false; const ask = () => { if (!quitting) { quitting = true; A.quit?.(); } };
  on(el, 'pointerdown', e => {
    e.stopPropagation(); if (e.target.closest('button')) return; e.preventDefault(); if (e.pointerType === 'touch') { finger ??= { id: e.pointerId, x: e.clientX, y: e.clientY }; return; }
    if (D.pointerLockElement !== el && !S.run) { try { el.requestPointerLock?.()?.catch?.(() => {}); } catch {} } if (e.button === 2) S.near = !S.near; else if (e.button === 0 && !S.run) { S.down = true; shoot(); } });
  on(globalThis, 'pointermove', e => { if (e.pointerType === 'touch') { if (finger?.id !== e.pointerId) return; turn(e.clientX - finger.x, e.clientY - finger.y, .0042); finger.x = e.clientX; finger.y = e.clientY; } else if (!S.run) turn(e.movementX || 0, e.movementY || 0, .0022); });
  for (const k of ['pointerup', 'pointercancel']) on(globalThis, k, e => { if (finger?.id === e.pointerId) finger = null; S.down = false; });
  for (const k of ['mousedown', 'mousemove', 'touchstart', 'touchmove', 'wheel', 'click', 'contextmenu']) on(el, k, e => { e.stopPropagation(); if (k === 'contextmenu' || k === 'wheel') e.preventDefault(); }, { passive: false });
  const KEYS = { Space: () => { S.down = true; shoot(); }, KeyF: () => { S.near = !S.near; }, KeyR: () => A.tap.reload?.(), KeyC: () => A.tap.cover?.(true), KeyE: () => S.run?.(), Enter: () => S.run?.() };
  const STEP = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] };
  on(globalThis, 'keydown', e => { if (typing() || e.metaKey || e.ctrlKey || e.altKey) return; if (/^Shift/.test(e.code)) { S.still = true; return; } if (e.code === 'Escape' && D.pointerLockElement !== el) { e.preventDefault(); e.stopImmediatePropagation(); return ask(); } const f = KEYS[e.code], s = STEP[e.code]; if (!f && !(s && A.tap.step)) return; e.preventDefault(); e.stopImmediatePropagation(); if (s) A.tap.step?.(...s); else if (!e.repeat) f(); }, { capture: true });
  on(globalThis, 'keyup', e => { if (/^Shift/.test(e.code)) S.still = false; if (e.code === 'Space') S.down = false; if (e.code === 'KeyC') A.tap.cover?.(false); }, { capture: true }); on(globalThis, 'blur', () => { S.down = S.still = false; A.tap.cover?.(false); });
  const hold = (s, down, up) => { const b = q(s); on(b, 'pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch {} b.classList.add('on'); down(); }); for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) on(b, k, () => { b.classList.remove('on'); up?.(); }); };
  hold('.go', () => { S.down = true; shoot(); }, () => { S.down = false; }); hold('.near', () => { S.near = !S.near; S.still = S.near; }); hold('.hide', () => A.tap.cover?.(true), () => A.tap.cover?.(false)); hold('.load', () => A.tap.reload?.());
  on(q('.quit'), 'click', ask); on(q('.card button'), 'click', () => S.run?.());

  // ---- the picture: the game's camera is moved to the eye only while it draws, and put back
  const before = R.render; function render(sc, c) {
    if (sc !== g.scene || c !== cam || S.over) return before.call(R, sc, c);
    const p = cam.position.clone(), r = cam.quaternion.clone(), f = cam.fov, n = cam.near, far = cam.far, me = g.getPerson?.(), vis = me?.visible;
    cam.position.set(A.eye.x, A.eye.y, A.eye.z); E.set(pitch + S.p + S.kick * .010, yaw + S.y, 0); cam.quaternion.setFromEuler(E); cam.fov = fov + (close - fov) * S.k; if (own) { cam.near = .05; cam.far = 600; } cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    // the rifle: before the shoulder, or up to the eye. It moves a little by itself, as hands do
    const k = S.k, a = (1 - k), bob = sin(S.t * 1.7) * .0016 * a; H.set(.085 * a, -.085 * a + bob, -.10 * a + .035 * S.kick).multiplyScalar(big).applyQuaternion(Q.copy(cam.quaternion)).add(cam.position); gun.position.copy(H);
    E.set(pitch + S.p + A.look[1] + S.kick * .018 + .02 * a, yaw + S.y + A.look[0] + .05 * a, 0); gun.quaternion.setFromEuler(E); gun.updateMatrixWorld(true); gun.visible = !!(A.armed || A.shown); if (me) me.visible = false;
    try { before.call(R, sc, c); } finally { gun.visible = false; if (me) me.visible = vis; cam.position.copy(p); cam.quaternion.copy(r); cam.fov = f; cam.near = n; cam.far = far; cam.updateProjectionMatrix(); cam.updateMatrixWorld(true); }
  }
  R.render = render;
  return Object.assign(A, {
    step(dt) {
      if (S.over) return; S.t += dt; S.k += ((S.near ? 1 : 0) - S.k) * min(1, dt * 11); S.kick *= exp(-dt * 13); A.look = steady(S.t, dt) || [0, 0]; q('.dot').toggleAttribute('hidden', S.k > .4 || !A.armed);
      g.st.camYaw = yaw + S.y; g.st.camPitch = max(-.6, -(pitch + S.p)); if ((S.told -= dt) <= 0) put('.told', ''); if ((S.edge -= dt) <= 0) q('.edge').classList.remove('on');
      for (const [s, k] of [['.hide', 'cover'], ['.load', 'reload']]) q(s).toggleAttribute('hidden', !A.tap[k]);
    },
    aim(yes) { S.near = yes; }, show({ left = '', right = '', small = '', note = '' }) { put('.l', left); put('.r span', String(right)); put('.r small', small); put('.note', note); },
    say(title, line = '', button = '', run = null) { const c = q('.card'); c.toggleAttribute('hidden', !title); S.run = title && button ? run : null; if (!title) return; if (S.run && D.pointerLockElement === el) D.exitPointerLock?.(); put('.card strong', title); put('.card p', line); put('.card span', button); q('.card button').toggleAttribute('hidden', !button); },
    hit(t, s = 1) { S.told = s; put('.told', t); }, pulse() { S.edge = .35; q('.edge').classList.add('on'); globalThis.navigator?.vibrate?.(120); }, touch,
    close() { if (S.over) return; S.over = true; life.abort(); if (D.pointerLockElement === el) D.exitPointerLock?.(); if (R.render === render) R.render = before; gun.removeFromParent(); gun.geometry.dispose(); gun.material.dispose(); el.remove(); css.remove(); D.body.classList.remove('aim-on'); lock('aim', false); },
  });
}
export const cue = (n, v = .4, o) => globalThis.__koopSfx?.cue?.(n, v, undefined, undefined, { own: true, ...o });
export const fill = (s, o) => { let t = tr(s); for (const k in o) t = t.replaceAll('{' + k + '}', o[k]); return t; };
