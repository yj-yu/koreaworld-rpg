// What every sight of this folder shares: it waits for the ground, builds its mesh in small steps, keeps the day and the prompts of the E key,
// and puts everything away again. A sight gives:
//   at: [x, z] of its middle, r: metres round it that must be loaded, seen: metres from which the mesh is built
//   build(S): generator that yields between small steps and calls S.mesh(...) at the end;  step(S, dt): each frame while it is built
//   phase(S), optional: when what it returns changes, the mesh is built anew (another feast, another season)
//   offers(S, offer): prompts for a walker;  leave(S): before the mesh goes
import { visitor } from '../../lib/visitor.js';
import { shapes, puppet } from '../rig.js';
import { createVisitDay } from '../visit-day.js';
import { openGround } from './crowd.js';

export function createSite(K, site) {
  const { THREE, G } = K, [ax, az] = site.at, day = createVisitDay(), night = { value: 0 }, solids = [], people = new Map();
  let job = null, T = null, phase = '', tick = 0, lastH = null, lastT = 0, lamp = null, dead = false, faulty = false;
  let owner = null;
  const S = {
    // slow: true in one frame every half second, for whatever need not be asked each time
    K, THREE, G, on: false, slow: true, R: null, busy: null, ride: null, t: 0, far: 1e9, day: null, wet: false, wind: false, night, crowd: null, extra: [],
    /** hours of the clock that pass in a real second: 1/90 when one plays alone, 1/3600 together with others */
    rate: 1 / 90,
    get P() { return G().st.pos; },
    get touch() { return document.body.classList.contains('mb-touch'); },
    ground: (x, z) => K.ground(x, z), free: openGround(G()),
    /** the finished shapes become the mesh of the sight. at: world place of its frame */
    mesh(count, x, y, z, options) { S.R = puppet(THREE, T, count, { ...options, name: 'visit-' + K.place.id, x, y, z, night }); S.triangles = T.triangles; K.show(S.R.mesh); S.R.mesh.updateMatrixWorld(); },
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
      const xs = pts.map(p => p[0]), zs = pts.map(p => p[1]), w = { pts: new Float32Array(pts.flat()), x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), top, visit: 1 };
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
    async act(run) { if (S.busy || !S.on) return; const me = S.busy = {}; try { await run(() => !dead && S.on && S.busy === me); } catch (e) { console.warn('[visit]', K.place.id, e); } finally { if (S.busy === me) S.busy = null; } },
    // Lock the whole counter (including alternative prices) until the
    // ticket is issued or the ride starts. K.pay rechecks before debit.
    buy(counter, radius, won, available, issue) {
      return S.act(async live => {
        const current = visitor(K), day = S.day.n;
        const valid = () => live() && current() && K.onFoot() && S.day.n === day && counter &&
          Math.hypot(S.P.x - counter.x, S.P.z - counter.z) < radius && available();
        if (!valid()) return;
        if (await K.pay(won, valid)) issue();
        else if (valid()) K.say('💸 돈이 모자랍니다');
      });
    },
    /** what a sight shows of itself to tests and the console, live */
    expose: o => Object.defineProperties(S, Object.getOwnPropertyDescriptors(o)),
    wait: s => new Promise(r => setTimeout(r, s * 1000)),
    /** once a day for each thing: true and the reward the first time */
    once(what, xp) { const k = K.kept, d = K.kst().toISOString().slice(0, 10); k.n = { ...k.n, [what]: (k.n?.[what] || 0) + 1 }; const first = k.day?.[what] !== d; if (first) { k.day = { ...k.day, [what]: d }; K.reward(xp); } K.save(); return first; },
  };
  const loaded = () => {
    const st = G().streamer, f = Math.floor, r = site.r; if (!st?.collider?.extra || !st.roadsOfChunk) return false;
    for (let a = f((ax - r) / 500); a <= f((ax + r) / 500); a++) for (let b = f((az - r) / 500); b <= f((az + r) / 500); b++) if (st.roadsOfChunk(a, b, true) === null) return false;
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
  return Object.assign(S, {
    near(x, z, out) {
      if (!S.on || !(K.onFoot() || S.ride)) return;
      const ride = S.ride;
      let current;
      site.offers(S, (px, pz, r, icon, label, run, slots) => {
        const d = Math.hypot(px - x, pz - z);
        if (!(d < r)) return;
        if (!current) {
          if (!owner?.()) owner = visitor(K);
          current = owner;
        }
        // The interaction menu can keep an action past a rebuild or another ride.
        out.push({ kind: 'visit', x: px, z: pz, d, r, low: -2, icon, label: K.L(label, slots),
          run: () => {
            if (current !== owner || !current() || S.ride !== ride || !S.on || !(ride || K.onFoot())) return;
            return run();
          },
        });
      });
    },
    step(dt) {
      if (dead) return; const p = S.P; S.far = Math.hypot(p.x - ax, p.z - az); S.t += dt; S.day = day.step(K.hour(), Date.now());
      S.slow = (tick -= dt) <= 0; if (S.slow) { tick = .5; slow(); }
      if (job) { const end = performance.now() + 2; let r; try { do r = job.next(); while (!r.done && performance.now() < end); } catch (e) { faulty = true; takeDown(); throw e; } if (r.done) { job = T = null; S.on = true; } }
      if (S.on) { site.step(S, dt); for (const slot of people.values()) slot.actor?.step(dt); S.R.flush(); }
    },
    dispose() { takeDown(); dead = true; K.clear(); },
  });
}
