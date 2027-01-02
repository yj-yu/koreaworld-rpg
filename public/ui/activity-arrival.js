// Loaded by the activity list and named walking arrivals. Use the city's
// usual interaction scan and the existing HUD pin, including on touch.
import { visitor, samePlayer, activityStarts as starts } from '../lib/visitor.js';

const tr = s => globalThis.__i18n?.tr?.(s) ?? s;
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const valid = p => p && Number.isFinite(p.x) && Number.isFinite(p.z);
const failure = '순간이동에 실패했어요. 다시 시도해 주세요.';

export function requestActivity(g) {
  const { st } = g, key = {}, ctx = { G: () => g };
  const same = samePlayer(ctx), metro = st.metro, from = st.tpFrom;
  let here = visitor(ctx);
  const origin = st.mode === 'walk' && !metro && !st.seat && !g.traffic?.riding && valid(st.pos)
    ? { x: st.pos.x, z: st.pos.z } : null;
  starts.set(st, key);
  const latest = () => starts.get(st) === key && same();
  const ready = () => latest() && (metro ? st.metro === metro && st.tpFrom === from : here());
  return {
    latest, ready,
    // Each underground scan invalidates visits. Rebase only on the original
    // train, just before teleport releases it. From then on even a round
    // trip back to the same platform must invalidate the pending jump.
    beforeRelease() {
      if (!ready() || st.seat && !st.seat.jump) return false;
      if (metro) here = visitor(ctx);
      return true;
    },
    beforeMove: () => latest() && here() && (!st.seat || !!st.seat.jump) &&
      (!origin || distance(st.pos, origin) < 24),
  };
}

// A search result can be 40 m from the rack. Accept the matching map
// destination only here, never a similarly named beach in another town.
export function atLandmark(g, label, from, toXZ) {
  const { st } = g;
  if (st.mode !== 'walk' || st.tpFrom !== from || !valid(st.pos)) return;
  const name = label.replace(/\s/g, '');
  const p = /죽도(해변|해수욕장)/.test(name) ? ['surf', 37.9754, 128.7596]
    : /아리힐스|병방치/.test(name) ? ['zip', 37.362101, 128.635701]
    : /화천.*산천어/.test(name) ? ['icefish', 38.104986, 127.710461] : null;
  if (!p) return;
  const [x, z] = toXZ(p[1], p[2]);
  if (distance({ x, z }, st.pos) <= 145) return arrive(g, p[0], label, st.pos);
}

export function arrive(g, id, name, at, shop, board = false) {
  const { st } = g, origin = st.pos;
  if (!valid(origin) || !valid(at) || distance(origin, at) > 81) return;
  const context = { G: () => g }, same = samePlayer(context);
  // A second choice starts before search finishes loading. Its destination
  // may be the same building. The first invitation must still stand down.
  const selection = starts.get(st);
  let owner = visitor(context), moving, entering = false, left = false;
  const start = { x: origin.x, z: origin.z };
  const alive = () => st.activityTrip === trip && starts.get(st) === selection &&
    owner() && st.mode === 'walk' &&
    !st.home?.active && !g.interact?.inside && !g.traffic?.riding;
  function clear() {
    if (st.activityTrip === trip) st.activityTrip = null;
    moving?.abort();
  }
  // Ground can arrive several frames before a regional activity. An
  // early press explains the wait. It is never queued against a ticket.
  const sight = id === 'pedalo' || id === 'picnic' || id === 'seoulham' || id === 'neungdong-zoo';
  const temple = id?.startsWith('temple-');
  const entrance = !id || id === 'rides';
  let until = !shop && id !== 'swim' && id !== 'naro' ? performance.now() + 15000 : 0;
  let scanned = false;
  const canWait = () => until && trip.close() && performance.now() < until && distance(st.pos, start) <= 1;
  // The previous offer disappears as soon as it is accepted. Its action
  // still owns input while a payment or the local jump is in flight.
  function pending() {
    if (moving) {
      if (alive() && !st.seat) return true;
      clear();
      return false;
    }
    if (entering) return trip.close();
    // A return visit can be loaded before the city replaces the previous
    // street's actions. Reserve E and F without queuing a purchase.
    if (!scanned && canWait()) return true;
    if (entrance || shop || !trip.close()) return false;
    // Walk-in halls such as Gocheok live in the places registry.
    const site = g.visit?.get?.(id) ?? g.places?.live?.get?.(id)?.part;
    return !!(site?.busy || site?.settling);
  }
  function preparing() {
    if (pending()) return true;
    if (!canWait()) return false;
    if (entrance) return true;
    if (sight) return !g.scene?.userData?.sights?.destination?.(id);
    const site = g.visit?.get(id);
    return !site || site.on === false;
  }
  function waiting() {
    if (!preparing()) { until = 0; return; }
    return { kind: 'visit', quick: true, icon: '⌛', label: tr('현장 준비 중'), d: 0, r: 1, x: start.x, z: start.z,
      run() { if (preparing()) g.toast?.(tr('장소를 불러오고 있어요. 동작이 뜨면 다시 눌러 주세요.')); } };
  }
  const trip = st.activityTrip = {
    id, name, waypoint: null, preparing, pending,
    // Leaving the arrival area gives back the regular on-site controls.
    close: () => !moving && !left && alive() && !st.seat && distance(st.pos, start) < 24,
    select(out) {
      trip.waypoint = null;
      if (!alive() || moving && st.seat) return clear();
      if (moving || st.seat) return;
      scanned = true;
      const away = distance(st.pos, start);
      if (away >= 24) left = true;
      if (away > 650) return clear();
      if (id === 'naro') {
        if (left) return clear();
        if (typeof globalThis.__spaceGo !== 'function') return;
        return { kind: 'visit', quick: true, x: start.x, z: start.z, d: 0, r: 1,
          icon: '🚀', label: tr('나로호 타기'), async run() {
            if (entering || !trip.close()) return;
            entering = true;
            try {
              // Keep F and the retry button until the launch module takes over.
              // A successful launch has no return value.
              if (await globalThis.__spaceGo(trip.close) !== false) clear();
            } finally { entering = false; }
          } };
      }
      if (entrance) {
        // Only the selected park's actual boarding point or marked entrance.
        // Ignore unrelated gates and never activate anything at a distance.
        if (left) return clear();
        const door = out.find(o => o.d <= o.r && (board ? o.board?.name === name :
          id === 'rides' ? o.rideGate || o.kind === 'ride' : o.kind === 'visit'));
        if (!door) return waiting();
        until = 0;
        if (id || !door.run) return door;
        // Caves and museums have no visit ID. Their offer vanishes
        // between accepting admission and the room taking over input.
        return { ...door, async run(action) {
          if (entering || !trip.close() || board && distance(st.pos, door) > door.r) return;
          entering = true;
          try { return await door.run(action); }
          finally { entering = false; }
        } };
      }
      if (shop) {
        // A step away restores the ordinary stacked-floor and companion controls.
        if (away > .75) return clear();
        const door = out.find(shop.matches);
        if (door) return door;
      }
      const direct = !shop && out.find(o => o.quick && (!o.placeId || o.placeId === id) && o.d <= o.r);
      if (direct && trip.close()) { until = 0; return direct; }
      const dest = () => shop ? shop.entry() : id === 'swim' ? g.swim?.on ? null : { x: -3920, z: 4124, r: 2, label: tr('물가에서 수영 시작') }
        : temple ? g.scene?.userData?.temples?.visit?.acts?.destination?.(id)
        : sight ? g.scene?.userData?.sights?.destination?.(id)
        : g.visit?.get(id)?.destination?.() ?? g.places?.live?.get(id)?.part?.destination?.(start);
      const target = dest();
      const d = valid(target) ? distance(st.pos, target) : Infinity;
      // Keep the route for a player walking to the sign. Do not replace
      // their normal actions if they choose a different direction.
      // A picnic still needs a return route after looking for grass or
      // collecting food. Leaving the approach still disables shortcuts.
      if (left && !trip.picnicCounter && (!valid(target) || d > distance(start, target) + 12)) return clear();
      const local = out.find(o => o.placeId === id && o.d <= o.r && (!target || o.label === target.label));
      if (!local && !target) return waiting();
      until = 0;
      if (local) return local;
      if (!valid(target) || distance(start, target) > 650) return;
      if (target.walkOnly && d <= target.r) return clear();
      if (d <= target.r) return !shop && out.find(o => o.d <= o.r && (o.label === target.label || o.placeId === id));
      trip.waypoint = { x: target.x, z: target.z, kind: 'pin' };
      // A suggested next game keeps its pin. At another playable spot,
      // let the visitor play again until they step away.
      if (target.suggestion) {
        const ready = out.find(o => o.placeId === id && o.d <= o.r);
        if (ready) return ready;
      }
      if (target.walkOnly || !g.teleport || !target.label || d < 1) return;
      // A newly packed mat gets a shortcut back to its rack. Taking a
      // step leaves the marker and restores the normal spread action.
      const packed = trip.picnicCounter?.packedAt;
      const atMat = () => packed && packed === trip.picnicCounter?.packedAt && alive() && !st.seat && distance(st.pos, packed) < 1;
      const canJump = () => packed ? !moving && atMat() : trip.close();
      if (!canJump()) return;
      // A press moves to the actual entrance. Payment and play still
      // require the live action at the new location.
      const shown = { x: target.x, z: target.z, label: target.label, pauseBike: target.pauseBike };
      const park = target.pauseBike && st.bike ? st.parkBike : null;
      const label = packed ? tr('반납하러 가기') : park ? tr('자전거 세우고 정문으로') :
        target.via ? tr(target.via) : tr('{action} 위치로 이동').replace('{action}', shown.label);
      const sameAction = point => valid(point) && point.label === shown.label && point.pauseBike === shown.pauseBike;
      const matches = point => sameAction(point) && distance(point, shown) <= .5;
      return { kind: 'visit', icon: '📍', label, x: target.x, z: target.z, d: 0, r: 1, low: -3,
        async run() {
          if (!canJump()) return;
          const now = dest();
          if (!matches(now)) return;
          let retry = false;
          moving = new AbortController();
          try {
            // Only this jump may replace tpFrom. A later trip must release
            // the controls even while the old scenery is still loading.
            const ok = await g.teleport(now.x, now.z, false, {
              signal: moving.signal,
              beforeMove() {
                // Ground and landmarks may arrive between two scans. Keep the
                // original visitor, entrance and rental until the move commits.
                if (!alive() || st.seat || (packed ? !atMat() : left || distance(st.pos, start) >= 24)) return false;
                const next = dest();
                if (!matches(next)) {
                  // A sign can shift as the ground settles. Offer its new
                  // position on the next scan without reusing this press.
                  retry = sameAction(next) && distance(start, next) <= 650;
                  return false;
                }
                if (!now.pauseBike) return true;
                if (!park && !st.bike && !st.parkBike) return true;
                if (!park || !st.bike || st.parkBike !== park || !park() || st.bike) {
                  retry = true;
                  return false;
                }
                return true;
              },
              onMove() { if (same()) owner = visitor(context); },
            });
            if (ok === false && retry && alive()) return;
            if (ok === false && atMat()) { g.toast?.(tr(failure), true); return; }
            if (ok === false || !alive() || st.seat || distance(st.pos, now) > 12) return clear();
            if (id === 'swim') clear();
            else if (!packed) arrive(g, id, name, now, shop);
          } catch {
            if (alive() && !st.seat) g.toast?.(tr(failure), true);
            if (!atMat()) clear();
          } finally { moving = null; }
        },
      };
    },
  };
  return trip;
}
