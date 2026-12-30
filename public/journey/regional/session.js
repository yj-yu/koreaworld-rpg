import { gameNow } from '../../lib/game-day.js';

// The handset presents a read-only KST wall clock. A local Date silently
// advances times skipped by the device's DST rules. Keep the requested
// minute for schedules and the existing local timestamp for stamp history.
class HandsetTime extends Date {
  #minute;
  constructor(day, minute) {
    super(day.getUTCFullYear(), day.getUTCMonth(), day.getUTCDate(), 0, minute);
    this.#minute = minute;
  }
  getHours() { return Math.floor(this.#minute / 60); }
  getMinutes() { return this.#minute % 60; }
}

// As on the phone's home screen, use the active character's date and clock.
export function handsetDate(hour, utc = gameNow()) {
  const date = new Date(utc + 9 * 3600000);
  if (!Number.isFinite(hour) || hour < 0) {
    return new HandsetTime(date, date.getUTCHours() * 60 + date.getUTCMinutes());
  }
  // Multiplication can put 246 / 60 just below minute 246, or round
  // a slightly earlier time up. Compare the boundary in the input units.
  const nearest = Math.round(hour * 60);
  return new HandsetTime(date, (hour < nearest / 60 ? nearest - 1 : nearest) % 1440);
}

export function travelMode(st) {
  if (st.metro || st.airRide || st.swimP?.on || st.busRide || st.boatRide) return 'other';
  if (st.mode === 'drive') return 'drive';
  if (st.mode !== 'walk') return 'other';
  return st.bike ? 'cycle' : 'foot';
}

function inWorld(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon)
    && lat >= 32 && lat <= 44 && lon >= 123 && lon <= 133;
}

export function journeySession({ G, setNav, toast, close, safeTeleport, actor, t, record, progress }) {
  const { origin } = G.manifest;
  let tracking, moving = false, generation = 0;
  function destination(lat, lon, name) {
    if (!inWorld(lat, lon) || !name) return null;
    const x = (lon - origin.lon) * origin.kx;
    const z = (origin.lat - lat) * origin.kz;
    return Number.isFinite(x + z) ? { x, z, name } : null;
  }
  function position() {
    const p = G.st.pos;
    if (!p) return null;
    const lat = origin.lat - p.z / origin.kz;
    const lon = origin.lon + p.x / origin.kx;
    return inWorld(lat, lon) ? { lat, lon } : null;
  }
  function tick() {
    if (!tracking || moving || globalThis.document?.hidden) return;
    const owner = tracking;
    try {
      owner.fn();
    } catch (error) {
      if (tracking === owner) endTracking();
      console.warn('Journey tracking paused', error);
      toast(t('경로 기록이 멈췄어요. 여행 코스를 다시 열어 주세요.'));
    }
  }
  function endTracking() {
    const watch = tracking;
    tracking = null;
    try { watch?.cancel?.(); }
    catch (error) { console.warn('Journey cleanup failed', error); }
  }
  function context(visible = () => true) {
    const token = generation;
    const valid = () => token === generation;
    return {
      game: G, position, t, active: actor, current: valid,
      progress: progress?.(),
      isNext: (kind, key) => valid() && !!progress?.().next(kind, key),
      arrived(kind, key) {
        if (!valid() || !progress) return false;
        const result = progress().arrive(kind, key);
        if (result === 'complete') toast(t('일정 완료'));
        if (result === 'failed') toast(t('일정 진행 상황을 저장하지 못했어요.'));
        return result === 'advanced' || result === 'complete';
      },
      now: () => handsetDate(G.clockH?.()),
      // A bus passenger keeps walk mode and onGround. busTrip is the
      // live boarding state and avoids building a route preview via riding.
      mode: () => moving || G.traffic?.busTrip ? 'other' : travelMode(G.st),
      notify: text => { if (valid()) toast(text); },
      close: () => { if (valid() && visible()) close(); },
      stamp: (kind, name, key) => valid() && record(actor(), kind, name, position(), key),
      track(fn, cancel) {
        if (!valid() || typeof fn !== 'function') return () => {};
        endTracking();
        const watch = tracking = { fn, cancel };
        return () => { if (tracking === watch) tracking = null; };
      },
      navigate(lat, lon, name) {
        const p = destination(lat, lon, name);
        if (!valid() || !visible() || !p) return false;
        setNav(p);
        close();
        return true;
      },
      async go(lat, lon, name) {
        const p = destination(lat, lon, name);
        if (!valid() || !visible() || !p || moving) return false;
        moving = true;
        try {
          const landed = await safeTeleport(p.x, p.z, name, lat, lon);
          if (!valid()) return false;
          if (landed !== false) {
            if (visible()) close();
            return true;
          }
        } catch (error) {
          console.warn('Regional travel interrupted', error);
        } finally {
          moving = false;
        }
        if (valid()) toast(t('이동하지 못했어요. 잠시 후 다시 시도해 주세요.'));
        return false;
      },
    };
  }
  return { context, tick, reset() { endTracking(); generation++; } };
}
