// What every sight of this folder shares: it waits for the ground, builds its mesh in small steps, keeps the day and the prompts of the E key,
// and puts everything away again. A sight gives:
//   at: [x, z] of its middle, r: metres round it that must be loaded, seen: metres from which the mesh is built
//   build(S): generator that yields between small steps and calls S.mesh(...) at the end;  step(S, dt): each frame while it is built
//   phase(S), optional: when what it returns changes, the mesh is built anew (another feast, another season)
//   offers(S, offer): prompts for a walker;  leave(S): before the mesh goes
import { activityStarts, visitor } from '../../lib/visitor.js';
import { shapes, puppet } from '../rig.js';
import { createVisitDay } from '../visit-day.js';
import { hasDay, rememberDay } from '../day-sale.js';
import { openGround } from './crowd.js';

export function createSite(K, site) {
  const { THREE, G } = K, [ax, az] = site.at, day = createVisitDay(), night = { value: 0 }, nearby = [], solids = [], people = new Map();
  let job = null, T = null, phase = '', tick = 0, lastH = null, lastT = 0, lamp = null, dead = false, faulty = false;
  let owner = null;
  let guide, direct;
  const S = {
    // Only a deliberate activity jump gets the shortcut. The pass belongs
    // to the arriving character and expires on walking away or travelling.
    quick() {
      const trip = G().st.activityTrip;
      return !!(S.on && !dead && !S.ride && trip?.id === K.place.id && trip.close() && K.onFoot());
    },
    direct(fn) { direct = fn; },
    guide(fn) { guide = fn; },
    destination() {
      if (!S.on || S.busy || S.ride || !K.onFoot()) return null;
      if (guide) return guide();
      // A seasonal site can move its gate with the actual bank. Ask the
      // same offers that drive E, only while its trip is selected.
      let target, best = Infinity;
      site.offers(S, (x, z, r, icon, label, run, slots) => {
        const d = Math.hypot(S.P.x - x, S.P.z - z);
        if (d < best) { target = { x, z, r, label: K.L(label, slots) }; best = d; }
      });
      return target || null;
    },
    // slow: true in one frame every half second, for whatever need not be asked each time
    K, THREE, G, on: false, slow: true, R: null, busy: null, ride: null, t: 0, far: 1e9, day: null, wet: false, wind: false, night, crowd: null, extra: [],
    /** hours of the clock that pass in a real second: 1/90 when one plays alone, 1/3600 together with others */
    rate: 1 / 90,
    get P() { return G().st.pos; },
    get touch() { return document.body.classList.contains('mb-touch'); },
    ground: (x, z) => K.ground(x, z), free: openGround(G()),
    /** the finished shapes become the mesh of the sight. x, y, z: world place of its frame. options.shapes: others than those handed to build() */
    mesh(count, x, y, z, options) { const made = options?.shapes || T; S.R = puppet(THREE, made, count, { ...options, name: 'visit-' + K.place.id, x, y, z, night }); S.triangles = made.triangles; K.show(S.R.mesh); S.R.mesh.updateMatrixWorld(); },
    show(o) { S.extra.push(o); K.show(o); o.updateMatrixWorld(); return o; },
    /** level of the water at the nearest place that the map calls water: a bank that is lower or higher in the terrain does not count */
    water(x, z, reach = 60) { for (let i = 0; i < 400; i++) { const d = reach * Math.sqrt(i / 400), a = i * 2.39996, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (G().coverAt(px, pz) === 3) return G().heightAt(px, pz); } return G().heightAt(x, z); },
    /** the place nearest to (x, z) with r metres free all round: no wall, parked car, road or water. The place itself when there is none */
    clear(x, z, r, reach = 45) {
      for (let i = 0; i < 260; i++) {
        const d = reach * Math.sqrt(i / 260), a = i * 2.39996, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; let ok = S.free(px, pz);
        for (let k = 0; ok && k < 12; k++) ok = S.free(px + Math.cos(k * Math.PI / 6) * r, pz + Math.sin(k * Math.PI / 6) * r) && (k % 2 || S.free(px + Math.cos(k * Math.PI / 6) * r * .5, pz + Math.sin(k * Math.PI / 6) * r * .5)); if (ok) return [px, pz];
      }
      return [x, z];
    },
    /** a block nobody walks through: outline in world metres, top height */
    solid(pts, top) {
      const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), w = { pts: new Float32Array(pts.flat()), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top, walkableRoof: true, visit: 1 };
      solids.push(w); G().streamer.collider.extra.push(w); return w;
    },
    block(x, z, hw, hd, yaw, top) { const c = Math.cos(yaw), s = Math.sin(yaw); return S.solid([[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(([a, b]) => [x + a * c + b * s, z - a * s + b * c]), top); },
    /** A real body of the game for somebody close to the player. There is at most one at each sight. key names who it is */
    async host(key, look) {
      if (dead || people.has(key)) return;
      // A return visit can request the same key before the first body finishes loading.
      const slot = { actor: null };
      people.set(key, slot);
      let actor;
      try { actor = await K.person(look); } catch { /* allow another attempt */ }
      if (people.get(key) !== slot) { actor?.leave(); return; }
      if (actor) slot.actor = actor;
      else people.delete(key);
    },
    person: key => people.get(key)?.actor || null,
    dismiss(key) {
      const slot = people.get(key);
      people.delete(key);
      slot?.actor?.leave();
    },
    /** something that takes a while and that only one can do at a time */
    async act(run, stay) {
      if (dead || S.busy || !S.on) return;
      // A wallet can already own F before the first calendar tick.
      if (stay && !S.day) return;
      const current = visitor(K), day = S.day?.n;
      const valid = () => current() && (!stay || (K.onFoot() && S.day?.n === day && stay()));
      if (!valid()) return;
      const me = S.busy = { stay: stay && valid };
      try { await run(() => !dead && S.on && S.busy === me && valid()); }
      catch (e) { console.warn('[visit]', K.place.id, e); }
      finally { if (S.busy === me) S.busy = null; }
    },
    // Lock the whole counter (including alternative prices) until the
    // ticket is issued or the ride starts. K.pay rechecks before debit.
    board(counter, radius, won, available, start) {
      return S.buy(counter, radius, won, available, start, true);
    },
    buy(counter, radius, won, available, issue, boarding = false, pass) {
      // A walk-up sale has no app trip. A new destination still supersedes
      // it before search finishes and the visitor actually changes position.
      const st = G().st, choice = activityStarts.get(st);
      const trip = S.quick() && st.activityTrip;
      return S.act(async live => {
        const current = visitor(K), day = S.day.n, receipt = K.kept;
        const owns = () => live() && current() && activityStarts.get(st) === choice &&
          receipt === K.kept && S.day.n === day;
        const valid = () => owns() && K.onFoot() && counter &&
          (trip ? trip === G().st.activityTrip && S.quick() : Math.hypot(S.P.x - counter.x, S.P.z - counter.z) < radius) && available();
        if (!valid()) return;
        // Day passes can be used later. For immediate departures, a failed
        // dismount must leave both the fare and the existing pass intact.
        let blocked = false, gap;
        const ready = () => {
          if (!valid()) return false;
          if (boarding) blocked = !!S.ride || G().st.parkBike?.() === false;
          return !blocked && owns();
        };
        // Issue in the debit's own turn. A wallet returning only a boolean
        // can finish later, so recheck the offer before handing it over.
        let issued = false;
        const handOver = () => { issued = true; issue(); };
        if (await K.pay(won, ready, short => { gap = short; }, handOver, pass)) {
          if (!issued && valid()) handOver();
        } else if (!blocked && valid()) {
          if (gap > 0) K.say('💸 {gap}원이 더 필요해요. 휴대폰 생활 폴더에서 일을 찾아보세요.', { gap: gap.toLocaleString('en-US') });
          else K.say(gap === null ? '결제가 안 됐어요. 잠시 후 다시 시도해 주세요.' : '💸 돈이 모자랍니다');
        }
      });
    },
    /** what a sight shows of itself to tests and the console, live */
    expose: o => Object.defineProperties(S, Object.getOwnPropertyDescriptors(o)),
    wait: s => new Promise(r => setTimeout(r, s * 1000)),
    /** once a day for each thing: true and the reward the first time */
    once(what, xp) {
      // Use the same date as the admission, including the local midnight
      // rollover. Keep the date string in saves made by earlier clients.
      const k = K.kept, d = new Date(S.day.n * 864e5).toISOString().slice(0, 10);
      k.n = { ...k.n, [what]: (k.n?.[what] || 0) + 1 };
      const first = !k.day || !hasDay(k.day, what, d);
      if (first) { rememberDay(k.day ||= {}, what, d); K.reward(xp); }
      K.save(); K.fun?.();
      return first;
    },
  };
  const loaded = () => {
    const st = G().streamer, f = Math.floor, r = site.r; if (!st?.collider?.extra || !st.roadsOfChunk) return false;
    for (let a = f((ax - r) / 500); a <= f((ax + r) / 500); a++) for (let b = f((az - r) / 500); b <= f((az + r) / 500); b++) {
      if (st.roadsOfChunk(a, b, true) !== null) continue;
      // A lite client may never promote all four tiles at a corner.
      // Stations also build for a walker on the approach. This does
      // not enable a remote fare or the app's quick boarding prompt.
      if (!globalThis.__koopLean || !K.onFoot()) return false;
      const trip = G().st.activityTrip, { x, z } = S.P;
      const walkIn = site.walkIn && S.far <= r;
      if ((!walkIn && (trip?.id !== K.place.id || !trip.close())) ||
        st.roadsOfChunk(f(x / 500), f(z / 500), true) === null || !st.groundReady?.(x, z) ||
        !st.isChunkLoaded?.(a, b) || !st.groundReady?.(a * 500 + 250, b * 500 + 250)) return false;
    }
    return st.collider.warmAt?.(ax, az, 3) !== false && (site.ready?.(S) ?? true);
  };
  function takeDown() {
    owner = null;
    const active = S.on || job;
    if (active) { S.ride?.stop(); site.leave?.(S); }
    for (const k of [...people.keys()]) S.dismiss(k);
    if (!active) return;
    const ex = G().streamer?.collider?.extra; if (ex) for (const w of solids) { const i = ex.indexOf(w); if (i >= 0) ex.splice(i, 1); }
    solids.length = 0; for (const o of S.extra) K.drop(o); S.extra.length = 0; if (S.R) { K.drop(S.R.mesh); S.R.free(); S.R = null; }
    S.on = false; S.busy = null; S.crowd = null; job = T = null;
  }
  function slow() {
    const h = K.hour(), gone = lastH === null ? 0 : (h - lastH + 24) % 24, real = S.t - lastT;
    if (gone > 0 && real > 2) { const r = gone / real; if (r < .05) S.rate = Math.max(1 / 3600, r); lastH = null; }
    if (lastH === null) { lastH = h; lastT = S.t; }
    const w = G().weather, m = w?.mode; S.wet = m === 'rain' || m === 'snow' || m === 'storm'; S.wind = m === 'storm';
    lamp ||= K.scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null; if (lamp) night.value = lamp.value;
    if (S.on && !S.busy && !S.ride && site.phase && site.phase(S) !== phase) takeDown();
    if (!S.on && !job && !faulty && S.far < site.seen && loaded()) { T = shapes(THREE); phase = site.phase?.(S) ?? ''; job = site.build(S, T); }
    if (S.far > site.seen * 1.2) takeDown();
  }
  // A prompt can outlive a visit, a ride or the person who opened it.
  // Invalidate its callbacks on teardown, even for a return to the same pin.
  function protect(run) {
    if (!owner?.()) owner = visitor(K);
    const current = owner, ride = S.ride;
    return () => {
      if (owner === current && current() && S.on && ride === S.ride && (ride ? ride.active : K.onFoot())) return run();
    };
  }
  function collect(x, z, out) {
    if (direct && S.quick()) {
      const n = out.length, trip = G().st.activityTrip, day = S.day.n;
      direct((icon, label, run, slots) => {
        out.push({ kind: 'visit', x, z, d: 0, r: 1, low: -4, quick: true, icon, label: K.L(label, slots),
          run: protect(() => { if (trip === G().st.activityTrip && S.quick() && !S.busy && day === S.day.n) return run(); }) });
      });
      if (out.length > n) return;
    }
    site.offers(S, (px, pz, r, icon, label, run, slots, low = -2) => {
      const d = Math.hypot(px - x, pz - z);
      if (d < r) {
        const action = { kind: 'visit', x: px, z: pz, d, r, low, icon, label: K.L(label, slots), run: protect(run) };
        // A tap can span two scans. Follow only prompts anchored to this moving seat.
        if (S.ride && px === S.P.x && pz === S.P.z) action.s = S.ride;
        out.push(action);
        return action;
      }
    });
  }
  // E and tap share one prompt. Keep alternatives at one counter
  // selectable, preserving the price shown at the moment of selection.
  function choose(list) {
    const current = owner, day = S.day.n, trip = G().st.activityTrip;
    return G().interact.show(K.L(site.choice || '활동 선택'), '', list.map(item => [item.icon + ' ' + item.label, null, () => {
      if (owner !== current || !current() || !S.on || S.busy || S.ride || !K.onFoot() || day !== S.day.n || trip !== G().st.activityTrip) return;
      const fresh = [];
      collect(S.P.x, S.P.z, fresh);
      const same = fresh.find(a => a.icon === item.icon && a.label === item.label && a.quick === item.quick &&
        (a.quick || a.x === item.x && a.z === item.z));
      // Two identical cable fares can refer to different tickets or passengers.
      return same && (site.keepOffer ? item : same).run();
    }]));
  }
  return Object.assign(S, {
    near(x, z, out) {
      if (!S.on || !(S.ride ? S.ride.active : K.onFoot())) return;
      nearby.length = 0;
      collect(x, z, nearby);
      if (nearby.length > 1 && !S.ride && G().interact?.show) {
        for (let i = 0; i < nearby.length; i++) {
          const a = nearby[i];
          const list = nearby.filter(b => b.x === a.x && b.z === a.z);
          if (list.length < 2) continue;
          nearby[i] = { ...a, label: K.L(site.choice || '활동 선택'), run: protect(() => choose(list)) };
          for (let j = nearby.length - 1; j > i; --j) if (list.includes(nearby[j])) nearby.splice(j, 1);
        }
      }
      out.push(...nearby);
    },
    step(dt) {
      if (dead) return; const p = S.P; S.far = Math.hypot(p.x - ax, p.z - az); S.t += dt; S.day = day.step(K.hour(), Date.now());
      // A passenger transfer can replace the controller without ever
      // ticking it again. End the activity, leaving the new seat intact.
      if (S.ride && !S.ride.seated) S.ride.stop();
      S.slow = (tick -= dt) <= 0; if (S.slow) { tick = .5; slow(); }
      if (job) { const end = performance.now() + 2; let r; try { do r = job.next(); while (!r.done && performance.now() < end); } catch (e) { faulty = true; takeDown(); throw e; } if (r.done) { job = T = null; S.on = true; } }
      // Leaving a timed activity cancels it even if the walker comes back
      // before its timer fires. An earlier timer cannot release a new action.
      if (S.busy?.stay && !S.busy.stay()) S.busy = null;
      if (S.on) { site.step(S, dt); for (const slot of people.values()) slot.actor?.step(dt); S.R.flush(); }
    },
    dispose() { takeDown(); dead = true; K.clear(); },
  });
}
