import { createProgress } from './progress.js';

const active = new WeakMap();
// Sample turns before the chord between two fixes cuts across a switchback.
const POLL_MS = 250, LEAVE_M = 1500, NOTICE_MS = 30000;

// The large map supplies the projection and clipping region. Draw only
// this selected section. No canvases or per-frame point arrays.
function registerTrace(points, cycling, visible) {
  const layers = globalThis.__mapLayers ||= [];
  function draw(ctx, X, Z) {
    if (!visible()) return;
    ctx.save();
    try {
      ctx.beginPath();
      ctx.lineJoin = ctx.lineCap = 'round';
      let x = X(points[0][0]), z = Z(points[0][1]);
      ctx.moveTo(x, z);
      for (let i = 1; i < points.length; i++) {
        const u = X(points[i][0]), v = Z(points[i][1]);
        if (i + 1 < points.length && Math.abs(u - x) + Math.abs(v - z) < 1) continue;
        ctx.lineTo(u, v);
        x = u;
        z = v;
      }
      ctx.lineWidth = 6;
      ctx.strokeStyle = '#fff';
      ctx.stroke();
      ctx.lineWidth = 3;
      ctx.strokeStyle = cycling ? '#6d28d9' : '#047857';
      ctx.stroke();
    } finally {
      ctx.restore();
    }
  }
  layers.push(draw);
  return () => {
    const index = layers.indexOf(draw);
    if (index >= 0) layers.splice(index, 1);
  };
}

function position(st) {
  const p = st.mode === 'drive' ? st.car?.pos : st.pos;
  return Number.isFinite(p?.x) && Number.isFinite(p?.z) ? p : null;
}

// Goal ownership uses object identity, the same convention as taxi and
// phone destinations. No patching of street routing, GPS or mission markers.
export function launchGuidance({
  map, st, xz, points, reverse = false, cycling = false, label, id, toast, en = false, onFinish,
}) {
  const start = st && position(st);
  if (!map || !start) throw new TypeError('Missing player or map');
  const line = points.map(([lon, lat]) => xz(lat, lon));
  const progress = createProgress(line, { reverse, cycling });
  function sample(p, now) {
    return { ...progress.update(p.x, p.z, now), id, label, reverse, cycling, lengthM: progress.lengthM };
  }
  let snapshot = sample(start, performance.now());
  let lastX = start.x, lastZ = start.z;
  if (snapshot.offsetM > LEAVE_M) throw new RangeError('Player is too far from this section');
  active.get(map)?.stop();

  const old = map.dest, token = st.tpFrom;
  const wasPhoneGoal = old != null && old === map.phoneGoal;
  const pin = { x: snapshot.next[0], z: snapshot.next[1], label };
  let timer, closed = false, lastNotice = -Infinity;
  const owns = () => !closed && map.dest === pin && st.tpFrom === token;
  const detach = registerTrace(line, cycling, owns);
  const handle = { id, stop: () => finish('stop'), get snapshot() { return snapshot; } };
  function pageHidden() { finish('pagehide'); }
  function finish(reason) {
    if (closed) return;
    closed = true;
    clearInterval(timer);
    globalThis.removeEventListener?.('pagehide', pageHidden);
    detach();
    active.delete(map);
    // The phone may have canceled its destination while our pin was visible.
    if (map.dest === pin) map.dest = wasPhoneGoal && old !== map.phoneGoal ? null : old ?? null;
    if (map.bigOpen) map.drawBig?.(st, true);
    onFinish?.({ ...snapshot, reason, arrived: reason === 'arrival' });
  }

  function tick() {
    if (closed) return;
    if (map.dest !== pin) return finish('replaced');
    if (st.tpFrom !== token) return finish('teleport');
    const p = position(st);
    if (!p) return finish('unavailable');
    const now = performance.now();
    // Off-route fixes never anchor travel. While stopped we can keep the
    // same rejoin pin without projecting the entire section four times/s.
    const waiting = snapshot.offRoute && p.x === lastX && p.z === lastZ;
    if (waiting || progress.hold(p.x, p.z, now)) {
      [pin.x, pin.z] = snapshot.next;
      return;
    }
    const previous = snapshot;
    snapshot = sample(p, now);
    lastX = p.x;
    lastZ = p.z;
    if (snapshot.offsetM > LEAVE_M) return finish('departure');
    if (snapshot.arrived) {
      finish('arrival');
      toast?.(en ? 'Trail section complete' : '구간을 완주했습니다');
      return;
    }
    if (snapshot.reachedEnd) {
      finish('endpoint');
      toast?.(en ? 'Arrived at the endpoint. Directions finished.'
        : '{n}에 도착했습니다. 길안내를 마칩니다.'.replace('{n}', '도착 지점'));
      return;
    }
    [pin.x, pin.z] = snapshot.next;
    if (!previous.offRoute && snapshot.offRoute && now - lastNotice >= NOTICE_MS) {
      lastNotice = now;
      toast?.(en ? 'Off route. Follow the pin back to the trail.' : '경로를 벗어났습니다. 지도 표시를 따라 돌아가세요.');
    }
  }

  active.set(map, handle);
  map.dest = pin;
  globalThis.addEventListener?.('pagehide', pageHidden);
  timer = setInterval(tick, POLL_MS);
  if (map.bigOpen) map.drawBig?.(st, true);
  return handle;
}
