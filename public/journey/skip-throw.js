import { course } from './skip-course.js';
// Local, optional presentation. The second press has already scored the throw. Only the
// real player's pose can release it, so slow frames never fire from a guessed hand position.
import { power, WIND_MAX_S } from './skip-core.js';

const RELEASE = .21, END = .56;
function ease(t) { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); }

// Let the ordinary stance solver take one short step during the windup. Unwind
// from the hips first: if the arm starts at the same time, it sweeps across
// the chest before release and the pebble turns a sharp corner in the air.
function sidearm(o, charge, t) {
  const load = .64 + .36 * charge, shift = ease(t / .29), sweep = ease((t - .12) / .26), relax = ease((t - .38) / .26);
  const angle = -.7 * load + (2.05 + .7 * load) * sweep, x = Math.cos(angle), z = Math.sin(angle);
  const twist = (-.62 * load + (.62 * load + .53) * shift) * (1 - .65 * relax);
  o.hips((-.045 * load + .095 * shift) * o.scale, (-.055 * load - .014 * shift) * (1 - .45 * relax) * o.scale, (.105 * shift + .018) * o.scale);
  const [fx, fy, fz] = o.joint('Foot.L');
  o.foot('L', [fx + .05 * o.scale, fy, fz + .22 * o.scale]);
  o.spine(.28 * load + .15 * shift - .20 * relax, twist, .17 * (1 - shift) - .06 * shift);
  o.head(-.12 * load - .10 * shift, -.74 * twist, -.1 * (1 - shift));
  o.shoulders(.025, .11 * shift);
  o.hand('L', { off: [.18 + .26 * shift, -.38 - .31 * shift, .78 - .95 * shift], palm: [-.35, -1, 0], fingers: [.16, -.32, 1], hand: 'loose', follow: .46 });
  o.hand('R', { k: 1.7, off: [.93 * x, -.48 - .12 * load + .13 * sweep - .16 * relax, .96 * z],
    palm: [-.12, -1, 0], fingers: [x, -.13, z], pole: [.78, -.63, -.46], hand: 'pinch', via: 'pinch', follow: .34 });
  if (t > RELEASE) o.fingers('R', 'loose', ease((t - RELEASE) / .075));
}

// One ballistic segment to the first known wet point, then n progressively shorter
// skips. Stop drawing at the far bank. Share one instanced mesh across all impacts.
function flight(G, a) {
  const T = G.THREE, { stone, ray, x, z, result } = a;
  const contacts = result.contacts ?? course(x, z, ray, result.pw, result.n,
    (u, v) => G.coverAt(u, v) === 3);
  const { x: wx, z: wz } = contacts[0];
  const y = G.swim?.waterAt?.(wx, wz)?.S ?? G.heightAt?.(wx, wz) ?? G.st.pos.y;
  if (!Number.isFinite(y)) return null;
  const p = [stone.position.clone()], times = [0];
  for (const hit of contacts) {
    p.push(new T.Vector3(hit.x, y + .035, hit.z));
    times.push(hit.time);
  }
  // The game already ships open cylinders. A 2 mm lip tapering inward
  // at the top gives an upward-facing ring, with no caps or extra draw.
  const ring = a.ring = new T.InstancedMesh(new T.CylinderGeometry(.88, 1, .002, 24, 1, true),
    new T.MeshBasicMaterial({ color: 0xe3f9ff, transparent: true, depthWrite: false }), p.length - 1);
  ring.name = 'journey-skip-ripples'; ring.count = 0; ring.frustumCulled = false; G.scene.add(ring);
  const m = new T.Matrix4();
  return t => {
    let i = 1;
    ring.count = 0;
    for (; i < p.length && t >= times[i]; i++) {
      const age = t - times[i];
      if (age >= .52) continue;
      const radius = .08 + .84 * age;
      ring.setMatrixAt(ring.count++, m.makeScale(radius, 1, radius).setPosition(p[i]));
    }
    if (i > 1 && a.pending) unlock(a);
    ring.instanceMatrix.needsUpdate = true;
    ring.material.opacity = .74 * (1 - ease((t - times.at(-1)) / .52));
    stone.visible = i < p.length;
    if (stone.visible) {
      const span = times[i] - times[i - 1], k = (t - times[i - 1]) / span;
      stone.position.lerpVectors(p[i - 1], p[i], k);
      stone.position.y += 4.905 * span * span * k * (1 - k);
      stone.rotation.y = t * 26;
    }
    return t < times.at(-1) + .52;
  };
}

// Keep the scored stone through the swing and first impact. Slow
// frames, a very short bank and a miss all use the actual flight.
function unlock(a) {
  a.pending = false;
  a.busy?.(false);
}

export function createSkipThrow(G, interrupted) {
  let a = null;
  function drop() { if (G.st.doing === a.job) G.st.doing = null; }
  function cancel(keepFlight = false) {
    if (!a || keepFlight && a.fly) return;
    if (!a.result) interrupted?.(a.start);
    drop(); globalThis.cancelAnimationFrame?.(a.frame);
    for (const obj of [a.stone, a.ring]) if (obj) {
      obj.removeFromParent(); obj.geometry.dispose(); obj.material.dispose(); obj.dispose?.();
    }
    if (a.pending) unlock(a);
    a = null;
  }
  function free(st) {
    return (st.mode === 'walk' || st.mode === 'run') && !st.seat && !st.bike && !st.inTalk && !st.hands?.length &&
      st.onGround !== false && !st.swimP && !G.traffic?.riding && Math.hypot(G.velVec?.x || 0, G.velVec?.z || 0) < .6;
  }
  function holding(st) {
    return st.doing === a.job && G.getPerson() === a.host && Math.hypot(st.pos.x - a.x, st.pos.z - a.z) < .4;
  }
  function ready() {
    const st = G?.st;
    if (!st || !free(st)) return false;
    // A second press belongs to the same hand, even between animation frames.
    return a && !a.result ? holding(st) : !st.doing || st.doing === a?.job;
  }
  function inHand() {
    a.index.getWorldPosition(a.stone.position).lerp(a.thumb.getWorldPosition(a.tmp), .35);
  }
  function frame() {
    if (!a) return;
    const now = Date.now(), st = G.st;
    const active = free(st) && holding(st);
    if (!a.fly) {
      if (!active || now > (a.result ? a.strike + 1000 : a.start + 1000 * WIND_MAX_S)) return cancel();
      inHand();
      if (a.ready) {
        a.released = now;
        a.fly = flight(G, a);
        if (!a.fly) return cancel();
      }
    } else {
      if (!active || now >= a.released + (END - RELEASE) * 1000) drop();
      if (!a.fly((now - a.released) / 1000)) return cancel();
    }
    a.frame = requestAnimationFrame(frame);
  }
  function press(ray, ev, now, busy) {
    if (a?.pending) return;
    if (!ev.wind) {
      if (a && !a.result) {
        a.result = ev; a.strike = Math.max(now, a.start + 145);
        a.pending = true; a.busy = busy; busy?.(true);
      }
      return;
    }
    cancel();
    const st = G.st, T = G.THREE;
    if (!T || !G.scene || !globalThis.requestAnimationFrame || st.doing || !free(st)) return;
    const host = G.getPerson?.(), index = host?.getObjectByName?.('Index4R'), thumb = host?.getObjectByName?.('Thumb3R');
    if (!index || !thumb) return;
    const stone = new T.Mesh(new T.SphereGeometry(1, 10, 6), new T.MeshLambertMaterial({ color: 0xb9aea0 }));
    stone.visible = false; stone.name = 'journey-skip-stone'; stone.scale.set(.043, .013, .034);
    const { x, z } = st.pos, d = Math.hypot(ray.dx, ray.dz);
    const cast = a = { host, index, thumb, stone, x, z, ray, start: now, tmp: new T.Vector3() };
    // This closure may still be fading out on the actor when the next throw starts.
    const poseRide = o => {
      const at = Date.now(), q = cast.result?.pw ?? power((at - now) / 1000);
      const t = cast.fly ? RELEASE + (at - cast.released) / 1000 : cast.result ? (at - cast.strike) / 1000 : 0;
      // At rest a hand can be inside a pocket. Show the pebble when the
      // fingers first come clear, not against the thigh on the first press.
      if (!cast.fly && o.w > .32) stone.visible = true;
      if (t >= RELEASE) cast.ready = true;
      sidearm(o, q, cast.fly ? t : Math.min(RELEASE, t));
    };
    st.doing = cast.job = { do: 'reach', side: 'R', over: true, fresh: true, arg: { poseRide } };
    G.hands?.look?.({ x: x + 3 * ray.dx / d, z: z + 3 * ray.dz / d });
    inHand(); G.scene.add(stone);
    cast.frame = requestAnimationFrame(frame);
  }
  return { press, cancel, ready, get pending() { return !!a?.pending; } };
}
