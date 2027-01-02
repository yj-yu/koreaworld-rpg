// One place of places.js while the player is near: its exhibits as one mesh, decks and hulls for walkers, tickets at the gangways, boards to read, visitors.
// A visit of public/visit: create(K) -> { near, step, dispose }.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { sculpt } from '../nature/kit.js';
import { createWalkers, crowdOf } from '../skywalks/walkers.js';
import { createDay } from '../visit/east/when.js';
import { pause } from '../visit/pause.js';
import { hasPass, issuePass } from '../visit/day-sale.js';
import { follow, guest } from './boarding.js';
import { picture, stand } from './board.js';
import { buildRamp, chainSolid, frameOf, gangway, rampSolids, world, yawOf } from './frame.js';
import { kindsOf } from './kinds.js';
import { siteMaterial, siteMesh } from './mesh.js';
import { SITES } from './places.js';
import { hoursOn, stateOf } from './rules.js';
import { boardLines, gateLines, shutLine } from './text.js';

const { PI, abs, cos, hypot, sin } = Math;
const LOOK = .5, READ = 2600, NEAR = 170; // seconds between two looks, ms a line stays, metres within which people are drawn
const STEEL = [.55, .58, .60], PLANK = [.50, .40, .30], STILL = { drift: () => 0, lift: () => 0 };

export const open = id => ({ create: K => createExhibit(K, SITES[id]) });

export function createExhibit(K, site) {
  const { G, THREE, scene } = K, [x0, z0] = K.xz(site.lat, site.lon), clock = createDay();
  const H = (x, z) => G().heightAt(x, z), wet = (x, z) => G().coverAt(x, z) === 3;
  const map = picture(THREE, site.show), material = siteMaterial(THREE, map);
  let kinds = null, job = null, stage = null, wait = 0, day = null, state = 'early', people = null, busy = false, reading = null, dead = false;
  kindsOf(site.show).then(k => { if (!dead) kinds = k; }, e => console.warn('[exhibits]', site.ko, e));

  let guide, reached;
  const pass = K.place?.id || 'exhibit-' + site.ko;
  const paid = () => !site.fee || K.kept.paid === day.n || hasPass(K, pass, day.n);
  const passes = () => state === 'open' && paid();
  /** Where everything stands on the ground as it is now */
  function layout() {
    return site.show.map(e => {
      const kind = kinds[e.kind], f = frameOf(e, x0, z0, H), gates = e.gate ? [[e.gate.z, e.gate.side]] : [], ramp = e.gate ? gangway(e, f, kind.edge(e, e.gate.z), H, wet) : null;
      let b = e.board && { x: x0 + e.board[0], z: z0 + e.board[1], yaw: f.yaw + PI / 2 };
      if (ramp) { const [x, z] = world(ramp, 2.1, -.6); b = { x, z, yaw: ramp.yaw + PI }; }
      if (!b && e.gate) b = { x: x0 + site.walk.at[0], z: z0 + site.walk.at[1], yaw: yawOf(site.walk.heading) + PI / 2 }; // no way on board from this shore
      if (!b) { const [a, c, turn] = kind.beside(e), [x, z] = world(f, a, c); b = { x, z, yaw: f.yaw + turn }; }
      const s = kind.steps?.(e);
      const path = ramp ? [world(ramp, 0, -1.8), world(ramp, 0, ramp.long + .1), world(ramp, 0, ramp.long + 1.6)]
        : s && [world(f, s.x, s.z - .5), world(f, s.x, s.door), world(f, 0, s.door), world(f, 0, s.door + 1.5)];
      return { e: { ...e, gates }, kind, f, ramp, board: { ...b, y: H(b.x, b.z) }, path, floor: ramp ? ramp.y + ramp.top : s && f.y + s.floor };
    });
  }
  function* build(all) {
    const S = sculpt(), faces = [], solids = [];
    for (const [i, p] of all.entries()) {
      S.at(p.f.x, p.f.y, p.f.z, p.f.yaw);
      yield* p.kind.build(S, p.e);
      if (p.ramp) { S.at(p.ramp.x, p.ramp.y, p.ramp.z, p.ramp.yaw); buildRamp(S, p.ramp, STEEL, PLANK, site.works); }
      S.at(p.board.x, p.board.y, p.board.z, p.board.yaw);
      stand(S, i, all.length, faces);
      yield;
      if (p.kind.solids) solids.push([p.kind.solids(p.e), p.f]);
      if (p.ramp) solids.push([rampSolids(p.ramp), p.ramp]);
    }
    const o = S.done(x0, z0);
    yield;
    return { all, solids, mesh: siteMesh(THREE, o, faces, material, 'exhibits', x0, z0), on: [], chains: null };
  }
  const place = ([parts, f]) => { const list = solidsOf(), b = list.add(parts); list.move(b, f.x, f.y, f.z, sin(f.yaw), cos(f.yaw)); return b; };
  const lift = b => solidsOf()?.remove(b);
  function strike() {
    if (!stage) return;
    guide?.stop();
    stage.mesh.removeFromParent(); stage.mesh.geometry.dispose();
    [...stage.on, ...stage.chains || []].forEach(lift);
    stage = null;
  }
  function raise(next) {
    strike();
    stage = next;
    scene.add(stage.mesh); stage.mesh.updateMatrixWorld();
    stage.on = stage.solids.map(place);
  }
  /** Nobody who is on board is locked in: the chain waits until the deck is empty */
  function chain() {
    const want = !passes(), { st } = G();
    if (want === !!stage.chains) return;
    if (!want) { stage.chains.forEach(lift); stage.chains = null; return; }
    // Check our own decks, even if another solid is underfoot or a
    // visitor is mid-stride above a low part of a gangway at closing.
    const { x, y, z } = st.pos, ground = solidsOf();
    if (stage.on.some(b => ground.topOf(b, x, z, y + .3) >= y - 1.5)) return;
    stage.chains = stage.all.flatMap(p => { const bar = p.ramp ? chainSolid() : p.kind.chain?.(p.e); return bar ? [place([bar, p.ramp || p.f])] : []; });
  }
  /** The ground comes in finer while one walks up: then everything is laid out again */
  const moved = () => stage.all.some(p => (p.ramp && abs(H(p.ramp.x, p.ramp.z) - p.ramp.y) > .2) || (p.e.on !== 'sea' && abs(frameOf(p.e, x0, z0, H).y - p.f.y) > .2) || (p.e.gate && !p.ramp && gangway(p.e, p.f, p.kind.edge(p.e, p.e.gate.z), H, wet)));
  function crowd() {
    const { st, mobile, env } = G(), w = site.walk, far = hypot(st.pos.x - x0 - w.at[0], st.pos.z - z0 - w.at[1]);
    if (far > NEAR + w.half) { people?.dispose(); people = null; return; }
    if (people) return;
    const line = { x: x0 + w.at[0], z: z0 + w.at[1], yaw: yawOf(w.heading) }, tops = Array.from({ length: 21 }, (_, i) => { const t = (i / 10 - 1) * w.half; return H(line.x + sin(line.yaw) * t, line.z + cos(line.yaw) * t); });
    const deck = t => { const k = Math.max(0, Math.min(19.999, (t / w.half + 1) * 10)), i = Math.floor(k); return tops[i] + (tops[i + 1] - tops[i]) * (k - i) + .03; };
    people = createWalkers(THREE, { b: { w: w.wide }, line, deck, half: w.half, swing: () => 0 }, day.m > 10 || day.m < 4);
    people.low = !!mobile?.lowSpecActive || env?.quality === 'low';
    scene.add(people.mesh);
  }
  function look() {
    if (!G().streamer?.collider || !kinds) return;
    day = clock.step(K.hour(), Date.now()); state = stateOf(site, day);
    if (!stage && !job || stage && !job && moved()) job = build(layout());
    if (stage && solidsOf()) chain();
    crowd();
  }
  async function read(lines) {
    const mine = reading = {};
    const here = guest(K);
    for (const [text, slots] of lines) {
      if (!here() || dead || reading !== mine) return;
      K.say(text, slots, 'read');
      await pause(K.signal, READ);
    }
  }
  async function buy(ramp, date) {
    if (busy || paid()) return;
    const here = guest(K), receipt = K.kept, ticket = issuePass(K, pass, date);
    const ready = () => {
      const { pos } = G().st;
      return here() && !dead && receipt === K.kept && K.onFoot() && state === 'open' && date === day.n &&
        (!paid() || ticket.paid) && stage?.all.some(p => p.ramp === ramp) && hypot(pos.x - ramp.x, pos.z - ramp.z) < 3.2;
    };
    if (!ready()) return;
    busy = true;
    try {
      if (!await K.pay(site.fee, ready, null, ticket, ticket)) {
        if (ready()) K.say('🎫 돈이 모자랍니다');
        return;
      }
      if (!here() || dead || !paid()) return;
      chain();
      K.say('🎫 {name} 관람권을 샀습니다. 오늘 하루 배에 오를 수 있습니다', { name: K.L(site.ko) });
      return true;
    } finally { busy = false; }
  }
  function aboard(p, pos) {
    if (abs(pos.y - p.floor) > .6) return false;
    if (p.ramp) {
      const [x, z] = p.path.at(-1);
      return hypot(pos.x - x, pos.z - z) < 2;
    }
    const a = pos.x - p.f.x, b = pos.z - p.f.z;
    return abs(a * cos(p.f.yaw) - b * sin(p.f.yaw)) < 1.22 && hypot(a, b) < p.e.length / 2;
  }
  function atEntry(p) {
    const { pos } = G().st, [x, z] = p.path[0];
    return hypot(pos.x - x, pos.z - z) < 1.4 && !aboard(p, pos);
  }
  async function tour(p, date, out = false) {
    if (dead || !K.onFoot() || guide || busy || !stage?.all.includes(p)) return;
    if (out) {
      if (!aboard(p, G().st.pos)) return;
    } else {
      if (!atEntry(p) || state !== 'open' || day.n !== date) return;
      if (!paid() && (!p.ramp || !await buy(p.ramp, date))) return;
      if (!stage?.all.includes(p) || !atEntry(p) || !passes() || date !== day.n) return;
    }
    reading = null;
    guide = follow(K, out ? p.path.slice(0, -1).reverse() : p.path, () => { guide = null; });
  }
  function study(e) {
    read([...boardLines(e, K.L), ...(e.gate || !site.hours ? [] : gateLines(site, hoursOn(site, day), K.L))]);
    const seen = K.kept.seen ||= {};
    if (!seen[e.ko]) { seen[e.ko] = 1; K.save(); K.reward(5); }
  }
  return {
    get state() { return { stage, day, open: state, people, passes }; }, site,
    get on() { return !!(stage && day); },
    get busy() { return busy || !!guide; },
    // The final shore mesh may move a gangway away from the phone pin.
    // Only offer the approach while this arrival has not found an action.
    destination() {
      const { activityTrip, pos } = G().st;
      if (!stage || !day || guide || busy || !activityTrip || reached === activityTrip) return;
      let best, gap = Infinity;
      for (const p of stage.all) {
        const enter = p.path && (p.ramp || !p.e.gate);
        const [x, z] = enter ? p.path[0] : world(p.board, 0, 1.3);
        const d = hypot(pos.x - x, pos.z - z);
        if (d >= gap) continue;
        gap = d;
        best = { x, z, r: 1, label: K.L(p.e.ko), via: enter ? '탑승 위치로 이동' : '안내판 앞으로 이동', pauseBike: true };
      }
      return best;
    },
    near(px, pz, out) {
      if (!stage || !day || !K.onFoot() || guide || busy) return;
      const { pos, activityTrip } = G().st, date = day.n;
      const add = (x, z, r, icon, label, run, slots, k = 0, first = false) => {
        const d = hypot(px - x, pz - z) + k;
        if (d >= r) return;
        if (activityTrip?.id === pass) reached = activityTrip;
        out.push({ kind: 'visit', x, z, d, r, low: -3, icon, label: K.L(label, slots), run,
          quick: first && activityTrip?.id === pass });
      };
      for (const p of stage.all) {
        const { e, board, ramp, path } = p;
        if (path && aboard(p, pos)) {
          add(px, pz, 1, ramp ? '⚓' : '🛬', ramp ? '{name} 하선' : 'C-54에서 내리기', () => tour(p, date, true), { name: K.L(e.ko) }, 0, true);
          continue;
        }
        const name = { name: K.L(site.ko) };
        const info = () => read(state === 'open' ? gateLines(site, hoursOn(site, day), K.L)
          : [shutLine(state, hoursOn(site, day)), ...gateLines(site, hoursOn(site, day), K.L).slice(site.works ? 2 : 0)]);
        if (path && !ramp) {
          const [x, z] = path[0];
          if (passes()) add(x, z, 1.4, '🛫', 'C-54 기내로 걸어가기', () => tour(p, date), null, 0, true);
          else add(x, z, 2, '🪧', '{name} 관람 안내 보기', info, name);
        }
        if (ramp && atEntry(p) && state === 'open') {
          const fare = !paid();
          add(...path[0], 1.4, fare ? '🎫' : '⚓', fare ? '{name} 승선 ({won}원)' : '{name} 승선', () => tour(p, date),
            { name: K.L(e.ko), won: fare ? site.fee.toLocaleString('ko-KR') : '' }, 0, true);
        } else if (ramp && (pos.y <= ramp.y + 1.2 || ramp.top <= 1.5)) {
          if (state === 'open' && !paid()) add(ramp.x, ramp.z, 3.2, '🎫', '{name} 관람권 사기 ({won}원)', () => buy(ramp, date), { ...name, won: site.fee.toLocaleString('ko-KR') }, 0, true);
          else add(ramp.x, ramp.z, 3.2, '🎫', '{name} 관람 안내 보기', info, name, .2);
        }
        add(board.x, board.z, 2.6, '🪧', '{name} 안내판 읽기', () => study(e), { name: K.L(e.ko) });
      }
    },
    step(dt) {
      if (guide && !guide.active()) guide.stop();
      if ((wait -= dt) <= 0) { wait = LOOK; look(); }
      if (job) { const r = job.next(); if (r.done) { job = null; raise(r.value); } }
      if (people) people.step(dt, people.low ? Math.ceil(crowdOf(site.walk.half * 2, day, day.h > 7 && day.h < 21) / 2) : crowdOf(site.walk.half * 2, day, day.h > 7 && day.h < 21), STILL);
    },
    dispose() { dead = true; strike(); people?.dispose(); material.dispose(); map.dispose(); },
  };
}
