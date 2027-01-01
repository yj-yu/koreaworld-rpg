// What somebody in the street who is no citizen of the list says (drivers after a crash, shopkeepers): one line of text over the head.
// bubble(o, at): o.say is the line, at { x, y, z } the place in the world, null takes it away.
const { abs } = Math;
export function createBubble(G = () => globalThis.__game || {}) {
  const D = globalThis.document;
  return function bubble(o, at) {
    if (!at) { if (o.el) { o.el.remove(); o.el = null; } return; }
    const cam = G().camera; if (!D?.body || !cam) return;
    const v = cam.matrixWorldInverse.elements, p = cam.projectionMatrix.elements, X = v[0] * at.x + v[4] * at.y + v[8] * at.z + v[12], Y = v[1] * at.x + v[5] * at.y + v[9] * at.z + v[13], Z = v[2] * at.x + v[6] * at.y + v[10] * at.z + v[14];
    if (!o.el) {
      o.el = D.createElement('div'); o.el.className = 'street-say';
      o.el.style.cssText = 'position:fixed;left:0;z-index:45;pointer-events:none;padding:5px 10px;border-radius:11px;background:rgb(10 17 28/.8);color:#fff;font:600 13px/1.35 "Pretendard Variable",system-ui,sans-serif';
      D.body.append(o.el);
    }
    if (o.elT !== o.say) { o.elT = o.say; o.el.textContent = o.say; } // public/i18n translates it in place
    const x = p[0] * X / -Z, y = p[5] * Y / -Z, on = Z < -.5 && abs(x) < 1.1 && abs(y) < 1.2;
    o.el.style.display = on ? 'block' : 'none'; if (!on) return;
    o.el.style.transform = `translate(clamp(6px, calc(${((x + 1) * 50).toFixed(2)}vw - 50%), calc(100vw - 100% - 6px)), -100%)`;
    o.el.style.top = `clamp(min(var(--say-top, 150px), 40vh), ${((1 - y) * 50).toFixed(2)}%, max(48vh, 100vh - 208px))`;
  }
}

/** 말한 사람 곁에 잠깐 뜨는 말풍선 여럿. at: { x, y, z } 머리 위 또는 그것을 돌려주는 함수. key가 같으면(같은 사람) 앞말을 바꾼다.
 *  Lines that stay a few seconds over the speaker, who may be moving. sees(at): in front of the camera now, no farther than FAR metres */
const FAR = 60;
export function createSpeech(G = () => globalThis.__game || {}) {
  const bubble = createBubble(G), live = new Map(); let run = 0;
  const where = at => (typeof at === 'function' ? at() : at) || null;
  function step() {
    const t = performance.now();
    for (const [k, o] of live) { const p = t < o.till ? where(o.at) : null; bubble(o, p); if (!p) live.delete(k); }
    run = live.size ? requestAnimationFrame(step) : 0;
  }
  return {
    sees(at) {
      const p = where(at), cam = G().camera; if (!p || !cam) return false;
      const v = cam.matrixWorldInverse.elements, q = cam.projectionMatrix.elements, X = v[0] * p.x + v[4] * p.y + v[8] * p.z + v[12], Y = v[1] * p.x + v[5] * p.y + v[9] * p.z + v[13], Z = v[2] * p.x + v[6] * p.y + v[10] * p.z + v[14];
      return Z < -.5 && Z > -FAR && abs(q[0] * X / -Z) < 1 && abs(q[5] * Y / -Z) < 1.1;
    },
    say(text, at, key = at) {
      const o = live.get(key) || {}; o.say = text; o.at = at; o.till = performance.now() + Math.min(6000, Math.max(2600, 1200 + text.length * 110)); live.set(key, o);
      if (!run) run = requestAnimationFrame(step);
    },
  };
}

/** 자리를 따로 모르는 상대(가게 주인, 문 너머의 사람)는 플레이어 바로 앞에, 태운 손님은 차 지붕 위에 */
export const facing = () => { const g = globalThis.__game, p = g?.st?.pos, a = g?.st?.yaw || 0; return p ? { x: p.x + Math.sin(a) * 1.3, y: p.y + 1.75, z: p.z + Math.cos(a) * 1.3 } : null; };
export const aboard = () => { const st = globalThis.__game?.st, p = st?.mode === 'drive' ? st.car?.pos : st?.pos; return p ? { x: p.x, y: p.y + 1.9, z: p.z } : null; };

/** 사람이 한 말: 곁에 말풍선으로, 화면 밖이면 위쪽 한 줄로. 말 뒤에 붙은 사실은 한 줄로 따로 */
export function sayAt(msg, at, toast, tag, key) {
  if (!msg) return; const r = globalThis.__koopMsg?.speak?.(msg, at, tag, key);
  if (!r) toast?.(msg, tag); else if (r.rest) toast?.(r.rest, tag);
}
