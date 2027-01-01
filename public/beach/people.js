// The people of the beaches near the player: bodies of the street crowd for those close by, one merged mesh of small figures for the rest.
//   guests.js says who is where. A body takes the place of a figure as soon as it is dressed, and gives it back when it goes.
import { siteMaterial } from '../props-ext/site-kit.js';
import { canDraw } from '../people/switch.js';
import { loadPerson, releaseCitizen, keepDoing, citizenWear } from '../npc/citizen-double.js';
import { guests, move, crowd } from './guests.js';
import { figure } from './figures.js';
import { heap } from './furniture.js';
import { createTide } from './tide.js';
import './moves.js';

export const BODIES = [28, 14];           // full bodies at once: a desktop, a phone. The street's own limit for close people holds as well (people/levels.js)
export const FIGURES = [[64, 130], [26, 90]]; // figures of both grades
const NEAR = 130, CLOSE = 55, KEEP = 12, SIGHT = 330, AHEAD = 42, STEP = 14; // metres
const RINGS = ['#f2c437', '#e2572b', '#3f9fd0', '#ef8fae', '#f4f1ea'], WET = new Set(['ring', 'swim', 'tread', 'surf', 'sup']);
const BOARDS = ['#f3f1ea', '#cfe3ea', '#f0d9a0', '#e9b3a2'], TOYS = new Set(['ring', 'surf', 'sup']), REST = new Set(['lie', 'lounge', 'sit']);
const pick = (a, k) => a[Math.abs(k) % a.length];

// Clothes for the sand: rash guards, shorts and light shirts, which most people here wear in the water as well (estimate)
export function beachWear(g, month) {
  return look => {
    const h = look.hashOf(g.id), f = !!(h & 256), k = h >>> 10, water = WET.has(g.kind) || g.kind === 'wade', age = g.kid ? 7 + h % 5 : 19 + h % (g.kind === 'surf' ? 24 : 44), profile = look.archAvatar({ uuid: g.id, age }, g.kid ? `kr-child-${f ? 'girl' : 'boy'}` : `kr-${age > 34 ? 'office' : 'youth'}-${f ? 'f' : 'm'}`);
    delete profile.trim; delete profile.outer; const top = pick(['#23262d', '#e9e6df', '#2d5f8a', '#c6503f', '#3f8f83', '#e3b44a', '#6d4b78', '#8fb4c9'], k), low = pick(['#22262e', '#33526e', '#8a3f3a', '#5b6470', '#2e6b62'], k >> 3), q = (k >> 6) % 10, props = [];
    let wear, shoes = `slides ${pick(['#26282c', '#d9d3c6', '#5d7f95'], k >> 4)}`;
    if (g.kind === 'guard') { wear = ['shorts #c23a26', 'tee #e0b32c']; props.push('cap #c23a26'); }
    else if (g.kind === 'surf' && (month < 7 || month > 9)) { wear = ['leggings #1b1d21', `${f ? 'knit-fit' : 'track-top'} #1b1d21`]; shoes = 'ankle-boots #17181b'; }
    else if (g.kid) wear = [`shorts ${low}`, `tee ${top}`];
    else if (f) wear = g.kind === 'lounge' && g.seed % 3 && q > 6 ? [`dress-summer ${top}`] : q < 5 ? [q % 2 ? 'leggings #1f2228' : `shorts ${low}`, `knit-fit ${top}`] : [`shorts ${low}`, `${q < 7 ? 'top-strap' : 'tank'} ${top}`];
    else wear = [`shorts ${low}`, !water && q < 2 ? 'shirt-beach' : `${q < 7 ? 'tee' : 'tank'} ${top}`];
    if (!water && g.kind !== 'guard' && !(k % 4)) props.push(k & 16 ? 'straw #cdb27a' : 'cap #e6e1d6'); if (!water && !g.kid && k % 5 === 1) props.push('sunglasses #1a1b1e');
    return { profile, opts: { id: g.id, age, gear: { outfit: { wear, shoes, props } } } };
  };
}
// Movements a second that a body needs to look alive, and how many bodies move in one frame at most: whoever has waited longest for their turn comes first
export const PER_FRAME = 2;
const rate = (n, d) => !n.d.body?.seen ? 1.5 : REST.has(n.g.kind) ? d < 6 ? 30 : d < 14 ? 12 : 3 : d < 10 ? 60 : d < 20 ? 24 : d < 40 ? 14 : 6;
const pose = (g, n, deep) => {
  const s = g.seed, turn = ((s % 13) / 13 - .5) * 1.1;
  switch (g.kind) {
    case 'lounge': return ['beach_lounge', { knee: s % 3 === 0, nap: s % 5 < 2, turn: turn * .5 }];
    case 'lie': return ['beach_lie', { turn: turn * .6 }];
    case 'sit': return ['beach_sit', { way: s % 3, turn }];
    case 'ring': return [drifts(g) ? 'beach_drift' : 'beach_ring', {}];
    case 'wade': return ['beach_wade', { deep, at: s % 9 }];
    case 'swim': return [g.crawl ? 'crawl_swim' : 'breaststroke_swim', { y: .30 }];
    case 'tread': return ['tread', {}];
    case 'surf': return ['beach_astride', {}];
    case 'sup': return ['beach_paddle', {}];
  } return null;
};
const drifts = g => !g.kid && g.seed % 3 === 0;
// how far the feet are above the ground or the water, for a body so tall. Without its joints (far) a body only stands, so in the water it goes in to the shoulders
const sink = (g, tall, far) => far && WET.has(g.kind) && g.kind !== 'sup' && g.kind !== 'surf' ? -tall * .8 : g.kind === 'ring' ? (drifts(g) ? -.13 : -tall * .72) : g.kind === 'tread' ? -tall * .82 : g.kind === 'swim' ? -.42 : g.kind === 'surf' ? .06 : g.kind === 'sup' ? .07 : g.lift;

// The joints of a body are sixty empty groups. The crowd draws the body and stage.js asks for its place, so the renderer need not walk through them in every frame
const still = () => {};
const light = n => { n.o.updateMatrixWorld = still; const root = n.d.obj.getObjectByName?.('Root'); if (root) root.visible = false; };

export function createBeachPeople(scene) {
  const G = () => globalThis.__game, beaches = new Map(); let dead = false, stage = null, raf = 0, last = 0, loading = 0, cost = 0, T = null;
  import('../people/player-moves.js').catch(() => {}); // the two strokes
  const phone = () => { const m = G()?.mobile; return !!(m?.lowSpecActive || m?.active || m?.on) || innerWidth < 900 && 'ontouchstart' in globalThis; };
  const drop = (b, id) => { const n = b.bodies.get(id); if (!n) return; b.bodies.delete(id); releaseCitizen(n); show(b, id, true); };

  // ---- figures: every one has its own stretch of the index list, which is emptied while a body stands in for it
  function show(b, id, on) { const r = b.ranges?.get(id), at = b.mesh?.geometry.index; if (!r || !at || r.on === on) return; r.on = on; at.array.fill(r.v, r.i, r.i + r.keep.length); if (on) at.array.set(r.keep, r.i); at.addUpdateRange?.(r.i, r.keep.length); at.needsUpdate = true; }
  function* paint(b, x, z, job) {
    const g = G(), pool = b.pool ||= heap(), [n0, n1] = FIGURES[+phone()], ranges = new Map(); pool.clear();
    const seen = b.list.filter(u => u.kind !== 'walk' && !u.bare).map(u => [Math.hypot(u.x - x, u.z - z), u]).filter(e => e[0] < SIGHT).sort((p, q) => p[0] - q[0]).slice(0, n0 + n1); yield;
    for (let i = 0; i < seen.length; i++) {
      if (i % 20 === 19) yield; if (job !== b.job) return; const [d, u] = seen[i]; u.drawn = u.d; const h = g.heightAt(u.x, u.z); if (!Number.isFinite(h)) continue;
      const m = figure(u.kind, i < n0 && d < AHEAD ? 0 : 1, u.seed), i0 = pool.tris * 3, tall = 1; pool.put(m, u.x - b.ox, h + (u.kind === 'surf' || u.kind === 'sup' ? .06 : WET.has(u.kind) ? 0 : u.lift), u.z - b.oz, u.yaw, 0, 0, tall);
      ranges.set(u.id, { i: i0, n: m.I.length, on: true });
    }
    yield; if (job !== b.job) return; b.stats.figures = ranges.size; b.stats.tris = pool.tris;
    if (!pool.tris) { b.mesh?.removeFromParent(); b.mesh?.geometry.dispose(); b.mesh = null; b.ranges = null; return; }
    const geo = pool.geometry(g.THREE); for (const r of ranges.values()) { r.keep = geo.index.array.slice(r.i, r.i + r.n); r.v = r.keep[0]; }
    if (b.mesh) { b.mesh.geometry.dispose(); b.mesh.geometry = geo; } else { b.mesh = new g.THREE.Mesh(geo, siteMaterial(g.THREE)); b.mesh.name = 'beach-people-' + b.id; b.mesh.position.set(b.ox, 0, b.oz); b.mesh.receiveShadow = true; scene.add(b.mesh); }
    b.ranges = ranges; for (const [id, n] of b.bodies) if (n.d) show(b, id, false);
  }
  function repaint(b, x, z) {
    b.px = x; b.pz = z; const job = ++b.job, run = paint(b, x, z, job), step = () => { if (dead || b.gone || job !== b.job) return; const t = performance.now(); let r; try { do r = run.next(); while (!r.done && performance.now() - t < 1.2); } catch (e) { console.warn('[beach people]', e); return; } b.stats.maxMs = Math.max(b.stats.maxMs, performance.now() - t); if (!r.done) setTimeout(step, 6); }; step();
  }

  // ---- bodies
  // the nearest first, those ahead before those behind, and those on their feet, whose small figure shows its simple shape most
  function choose(b, x, z, share) {
    const c = G().camera, e = c?.matrixWorld?.elements, fx = e ? -e[8] : 0, fz = e ? -e[10] : 0, all = [];
    for (const u of b.list) { if (u.bare) continue; const dx = u.x - x, dz = u.z - z, d = Math.hypot(dx, dz); if (d < (u.kind === 'walk' ? NEAR : CLOSE) + (b.bodies.has(u.id) ? KEEP : 0)) all.push([(dx * fx + dz * fz < -4 ? d * 3 + 16 : d) * (u.kind === 'guard' ? .5 : u.kind === 'wade' ? .75 : 1) * (b.bodies.has(u.id) ? .8 : 1), u]); }
    all.sort((p, q) => p[0] - q[0]); const want = new Set(all.slice(0, share).map(a => a[1].id)); for (const id of [...b.bodies.keys()]) if (!want.has(id) && !b.bodies.get(id).d?.hold) drop(b, id); // whoever reels or lies there stays (npc/anybody.js)
    // a small figure is not for eye to eye: right in front of the camera nobody is there until the body is
    if (b.ranges) for (const u of b.list) if (b.ranges.has(u.id) && !b.bodies.get(u.id)?.d) show(b, u.id, Math.hypot(u.x - x, u.z - z) > 14);
    for (const [, u] of all.slice(0, share)) {
      if (loading >= 5) break; const was = b.bodies.get(u.id); if (was) { if (was.off < b.clock) drop(b, u.id); continue; } // could not be dressed: the figure stays, and in a while another try
      const n = { o: new (G().THREE.Group)(), g: u, t: u.seed % 50, closed: false, own: WET.has(u.kind), duty: u.kind === 'guard' }; n.o.visible = false; b.bodies.set(u.id, n); scene.add(n.o); loading++;
      loadPerson(n, u.kind === 'walk' && !b.warm ? citizenWear(u.id) : beachWear(u, b.month)).finally(() => { loading--; if (n.closed) return; if (!n.d) { n.o.removeFromParent(); n.off = b.clock + 20; return; } if (/^(sit|lounge|lie|surf)$/.test(u.kind)) n.d.away = { clip: 'sit', hips: .16 }; light(n); n.d.seldom = true; n.o.visible = true; put(b, n, 0); show(b, u.id, false); });
    }
  }
  function put(b, n, dt) {
    const g = n.g, G0 = G(), h = G0.heightAt; if (g.v) move(g, b.shore, Date.now() / 1000);
    const wet = WET.has(g.kind), swell = wet || g.kind === 'wade' && g.lift < -.5 ? .035 * Math.sin(b.clock * 1.4 + g.x * .23 + g.z * .31) : 0, size = n.d.look?.scale || 1, tall = (n.height || 1.7);
    if (n.y0 === undefined || g.v && wet === false || !((n.puts = (n.puts || 0) + 1) % 30)) n.y0 = h(g.x, g.z) || 0; const y = n.y0 + (wet ? swell : 0) + sink(g, tall, n.d.body?.row < 0);
    let yaw = g.yaw; if (g.kind === 'ring') yaw = g.turn + .25 * Math.sin(b.clock * .21 + g.seed); if (g.kind === 'surf') yaw += .12 * Math.sin(b.clock * .3 + g.seed);
    n.o.position.set(g.x, y, g.z); n.o.rotation.set(0, yaw, 0);
    if (n.act === undefined) { n.act = pose(g, n, -g.lift); if (n.act) keepDoing(n, n.act[0], n.act[1]); } n.d.step(dt, g.kind === 'walk' ? Math.abs(g.v) : 0);
    if (TOYS.has(g.kind)) {
      const M = n.toy ||= new G0.THREE.Matrix4(), k = g.kind === 'ring' ? (g.kid ? .8 : 1) : g.kind === 'sup' ? 1.3 : 1; T ||= new G0.THREE.Vector3();
      M.makeRotationY(yaw); M.scale(T.set(k, k, k)); M.setPosition(g.x, n.y0 + swell + (g.kind !== 'ring' ? .06 : drifts(g) ? .02 : .03), g.z);
    }
  }
  const toy = n => { if (stage && n.toy) stage.far.put(n.g.kind === 'ring' ? 'swim-ring' : 'surfboard', n.toy, pick(n.g.kind === 'ring' ? RINGS : BOARDS, n.g.seed)); }; // asked for in every frame
  function frame() {
    raf = 0; if (dead) return; const now = performance.now(), dt = Math.min(.1, (now - last) / 1000 || 0), c = G().camera?.position; last = now; let any = false;
    for (const b of beaches.values()) {
      b.clock += dt; const first = [];
      for (const n of b.bodies.values()) {
        any = true; if (!n.d) continue; n.due = (n.due || 0) + dt; if (n.d.hold) { put(b, n, n.due); n.due = 0; } // led by a blow: every frame
        else { const d = c ? Math.hypot(n.o.position.x - c.x, n.o.position.z - c.z) : 0, late = n.due * rate(n, d); if (late >= 1) { let k = first.length; while (k && first[k - 1][0] < late) k--; if (k < PER_FRAME) { first.splice(k, 0, [late, n]); first.length = Math.min(first.length, PER_FRAME); } } }
        if (n.toy) toy(n);
      }
      for (const [, n] of first) { put(b, n, n.due); n.due = 0; }
    }
    cost += (performance.now() - now - cost) * .05; if (any) raf = requestAnimationFrame(frame);
  }
  const api = {
    get ms() { return cost; }, // of one frame, smoothed
    get stats() { return [...beaches.values()].map(b => ({ id: b.id, guests: b.list.length, bodies: [...b.bodies.values()].filter(n => n.d).length, wanted: b.bodies.size, ...b.stats })); }, beaches,
    /** Called twice a second for every live beach: index.js */
    update({ site, shore }, now) {
      if (dead) return; const g = G(), c = g.camera?.position || g.st?.pos; if (!c) return; let b = beaches.get(site.id);
      if (!b || b.shore !== shore) { if (b) api.leave(site.id); const [ox, , ] = shore.at(shore.length / 2), oz = shore.at(shore.length / 2)[1]; beaches.set(site.id, b = { id: site.id, shore, ox, oz, list: [], bodies: new Map(), job: 0, clock: 0, px: 1e9, pz: 1e9, key: '', stats: { figures: 0, tris: 0, maxMs: 0 } }); }
      const day = new Date(now.now + 9 * 36e5), all = { ...now, weekend: day.getUTCDay() % 6 === 0 }, f = crowd(site, all), key = [f.bath, f.walk, f.sit].map(v => Math.round(v * 20)).join() + now.month + now.duty + now.open + (now.hour > 7 && now.hour < 18.5) + now.wild; b.month = now.month; b.warm = now.open || now.month > 5 && now.month < 10;
      let fresh = false; if (key !== b.key) { b.key = key; const was = new Map(b.list.map(u => [u.id, u])); b.list = guests(site, shore, all).map(u => was.get(u.id) || u); const has = new Set(b.list.map(u => u.id)); for (const id of [...b.bodies.keys()]) if (!has.has(id)) drop(b, id); fresh = true; b.bareAt = 0; }
      const left = shore.taken?.size || 0; if (left !== b.left) { b.left = left; b.bareAt = 0; }
      // at low tide the bathers of a flat beach go out after the water
      const at = g.mudflat?.at; if (at) { b.tide ||= createTide(shore); b.tide.look(at, 2); b.turn = (b.turn + 1 || 0) % 4; let far = 0, i = 0; for (const u of b.list) if (u.d > 0) { const d = u.d, near = b.bodies.has(u.id); if (i++ % 4 !== b.turn && !near && u.d0 !== undefined) continue; const here = b.tide.place(u, at, u.d0 === undefined ? 0 : .3); if (here === !!u.bare) { u.bare = !here; fresh = true; } if (near && u.d !== d) { const n = b.bodies.get(u.id); n.y0 = undefined; } if (b.ranges?.has(u.id)) far = Math.max(far, Math.abs(u.d - u.drawn)); } if (far > 4) fresh = true; }
      if (now.now - (b.bareAt || 0) > 2e4) { b.bareAt = now.now; for (const u of b.list) { if (u.d > 0) continue; const dry = !!shore.taken?.has(u.unit); if (dry !== !!u.bare) { u.bare = dry; fresh = true; } } }
      if (!stage && canDraw()) import('../people/stage.js').then(m => canDraw() ? m.getStage() : null).then(s => { stage = s; }, () => {});
      if (fresh || Math.hypot(c.x - b.px, c.z - b.pz) > STEP) repaint(b, c.x, c.z);
      choose(b, c.x, c.z, Math.max(4, Math.round(BODIES[+phone()] / beaches.size))); if (!raf && b.bodies.size) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    leave(id) { const b = beaches.get(id); if (!b) return; b.gone = true; b.job++; for (const k of [...b.bodies.keys()]) drop(b, k); b.mesh?.removeFromParent(); b.mesh?.geometry.dispose(); beaches.delete(id); },
    dispose() { dead = true; if (raf) cancelAnimationFrame(raf); for (const id of [...beaches.keys()]) api.leave(id); },
  };
  return api;
}
