import { samePlayer, visitor } from '../lib/visitor.js';

// Persistent admission is independent of the lifetime of a park mesh.
// If browser storage is unavailable, keep today's ticket for this game.
const passes = new WeakMap();
const day = () => new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 10);

export function createPass({ g, say, hour, people, signal, storage, fare }) {
  const game = g();
  let saved = passes.get(game);
  if (!saved) passes.set(game, saved = new Map());
  if (!saved.has(storage)) try { saved.set(storage, storage.read()); } catch {}
  const has = () => saved.get(storage) === day();
  const price = () => fare(+(people()?.life?.n?.age ?? 30), hour());
  // Capture the rider before input. The park may remain on screen while the
  // player changes bodies, or takes the metro and returns to the same spot.
  const rider = () => visitor({ G: g });
  function guard(run) {
    const current = rider();
    return () => { if (!signal?.aborted && current()) return run(current); };
  }
  async function buy(allowed = () => true) {
    const current = rider(), body = people()?.life?.n?.uuid;
    const valid = () => !signal?.aborted && g() === game && current() && people()?.life?.n?.uuid === body && allowed();
    if (!valid()) return false;
    if (has()) return true;
    // Do not charge yesterday's request or issue a pass for a different KST day.
    const pass = day(), n = price(), q = await game.ensureQuests?.().catch(() => null);
    if (!valid() || pass !== day()) return false;
    if (has()) return true;
    if (price() !== n) return false;
    // The no-money privilege requires a working wallet. A missing one
    // must not create a pass or claim that a charge went through.
    const balance = q?.stats?.()?.won;
    if (!q?.addWon || !Number.isFinite(balance)) {
      say('지갑을 열지 못했어요. 잠시 후 다시 결제해 주세요.');
      return false;
    }
    if (balance < n || q.addWon(-n) === false) say('지갑에 {n}원이 없어서, 오늘은 신의 권능으로 그냥 들어왔어요.', { n: n.toLocaleString() });
    else say('종합이용권을 {n}원에 샀어요. 오늘 하루 모든 놀이기구를 탈 수 있어요.', { n: n.toLocaleString() });
    saved.set(storage, pass);
    try { storage.write(pass); } catch {}
    return true;
  }
  // Keep the displayed amount with the action, including the absence
  // of a price. A countdown can explain the wait but can never buy a pass.
  function offer(tr, label, board, state, now) {
    const same = rider(), trip = game.st.activityTrip, date = day();
    const waiting = !!state?.on, closed = !!state?.shut;
    const due = waiting || saved.get(storage) === date ? null : price();
    const here = () => !signal?.aborted && same() && game.st.activityTrip === trip && date === day();
    const valid = () => here() && (saved.get(storage) === date || (due !== null && due === price())) &&
      (!now || !!now().shut === closed);
    // A ticket counter names the pass itself. Give it the very same quote as the gate.
    if (typeof label === 'function') label = label(due);
    else if (due !== null) label += ' (' + tr('종합이용권 {n}원', { n: due.toLocaleString() }) + ')';
    return { label, run() {
      if (waiting) {
        const s = here() && now();
        if (s?.on) say('운행 중이에요. {n}초 뒤에 탈 수 있어요.', { n: Math.ceil(s.left) });
      } else if (valid()) return board(valid);
    } };
  }
  return { has, price, buy, offer, rider, guard };
}

// The walk loop invokes the seat before the next park distance check.
export function atSeat(st, ride) {
  return st.seat === ride.ctl && st.airView === ride.view && st.mode === 'walk' &&
    ride.current() && st.pos.distanceToSquared(ride.p) < 4;
}

const MOVE = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
// A hidden tab may skip the whole run or reopen during a later one. Only the
// trip actually boarded owns the seat. Never award a run we did not see start.
export function finishRide(ride, state, keys, leave) {
  if (!state.shut && Date.now() < ride.ends) {
    if (state.on) { ride.went = true; return false; }
    if (!ride.went && !MOVE.some(k => keys.has(k))) return false;
  }
  leave(ride.went ? '도착했어요. 한 번 더 탈까요?' : null);
  if (ride.went) dispatchEvent(new CustomEvent('koop:act', { detail: { fx: 'fun', icon: '🎢' } }));
  return true;
}

// A teleport ends the visit but can leave the ride's chase distance
// on the same walking camera. Remember who actually chose that view.
export function nextSeatView(g, ride, outside) {
  const st = g().st;
  if (!atSeat(st, ride)) return;
  ride.ownsView ??= samePlayer({ G: g });
  ride.inside = !ride.inside;
  ride.view.inside = ride.inside || !!ride.close;
  st.camDist = ride.zoom = ride.inside ? ride.dist : Math.max(ride.dist, outside);
}

// Another seat or a teleport may have taken over during the last frame.
export function releaseSeat(game, ride, landing) {
  globalThis.removeEventListener?.('koop:body', ride.view.dispose);
  const st = game.st, seated = st.seat === ride.ctl, looking = st.airView === ride.view;
  if (!seated && !looking) return;
  const returning = atSeat(st, ride);
  if (seated) st.seat = null;
  if (looking) st.airView = null;
  if (st.seat || st.airView) return;
  const who = game.getPerson?.();
  if (who) who.visible = st.mode !== 'drive';
  if (st.mode !== 'walk') return;
  if (!ride.current()) {
    if (seated && looking && !st.metro && ride.ownsView?.() && st.camDist === ride.zoom) st.camDist = ride.dist;
    return;
  }
  st.camPitch = Math.max(-.6, Math.min(.5, st.camPitch));
  if (ride.dist) st.camDist = ride.dist;
  if (returning) {
    // The local terrain can have changed since the last park update.
    const [x,y,z] = ride.from, height = landing?.(x,z);
    st.pos.set(x, Number.isFinite(height) ? height : y, z); st.vy = 0; st.onGround = true; st.yaw = ride.back;
  }
}
