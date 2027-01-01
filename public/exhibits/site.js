// One place of places.js while the player is near: its exhibits as one mesh, decks and hulls for walkers, tickets at the gangways, boards to read, visitors.
// A visit of public/visit: create(K) -> { near, step, dispose }.
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { sculpt } from '../nature/kit.js';
import { createWalkers, crowdOf } from '../skywalks/walkers.js';
import { createDay } from '../visit/east/when.js';
import { pause } from '../visit/pause.js';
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

  const paid = () => !site.fee || K.kept.paid === day.n;
  const passes = () => state === 'open' && paid();
  /** Where everything stands on the ground as it is now */
  function layout() {
    return site.show.map(e => {
      const kind = kinds[e.kind], f = frameOf(e, x0, z0, H), gates = e.gate ? [[e.gate.z, e.gate.side]] : [], ramp = e.gate ? gangway(e, f, kind.edge(e, e.gate.z), H, wet) : null;
      let b = e.board && { x: x0 + e.board[0], z: z0 + e.board[1], yaw: f.yaw + PI / 2 };
      if (ramp) { const [x, z] = world(ramp, 2.1, -.6); b = { x, z, yaw: ramp.yaw + PI }; }
      if (!b && e.gate) b = { x: x0 + site.walk.at[0], z: z0 + site.walk.at[1], yaw: yawOf(site.walk.heading) + PI / 2 }; // no way on board from this shore
      if (!b) { const [a, c, turn] = kind.beside(e), [x, z] = world(f, a, c); b = { x, z, yaw: f.yaw + turn }; }
      return { e: { ...e, gates }, kind, f, ramp, board: { ...b, y: H(b.x, b.z) } };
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
    const on = solidsOf().under(st.pos);
    if (stage.on.includes(on)) return;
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
    for (const [text, slots] of lines) { if (K.signal.aborted || reading !== mine) return; K.say(text, slots); await pause(K.signal, READ); }
  }
  async function buy() {
    if (busy) return;
    busy = true;
    try {
      const n = day.n;
      if (!await K.pay(site.fee, () => state === 'open' && !paid())) { K.say('🎫 돈이 모자랍니다'); return; }
      K.kept.paid = n; K.save(); wait = 0;
      K.say('🎫 {name} 관람권을 샀습니다. 오늘 하루 배에 오를 수 있습니다', { name: K.L(site.ko) });
    } finally { busy = false; }
  }
  function study(e) {
    read([...boardLines(e, K.L), ...(e.gate || !site.hours ? [] : gateLines(site, hoursOn(site, day), K.L))]);
    const seen = K.kept.seen ||= {};
    if (!seen[e.ko]) { seen[e.ko] = 1; K.save(); K.reward(5); }
  }
  return {
    get state() { return { stage, day, open: state, people, passes }; }, site,
    near(px, pz, out) {
      if (!stage || !day || !K.onFoot()) return;
      const add = (x, z, r, icon, label, run, slots, k = 0) => { const d = hypot(px - x, pz - z) + k; if (d < r) out.push({ kind: 'visit', x, z, d, r, low: -3, icon, label: K.L(label, slots), run }); };
      for (const { e, board, ramp } of stage.all) {
        add(board.x, board.z, 2.6, '🪧', '{name} 안내판 읽기', () => study(e), { name: K.L(e.ko) });
        if (!ramp || G().st.pos.y > ramp.y + 1.2 && ramp.top > 1.5) continue;
        const name = { name: K.L(site.ko) };
        if (state === 'open' && !paid()) add(ramp.x, ramp.z, 3.2, '🎫', '{name} 관람권 사기 ({won}원)', buy, { ...name, won: site.fee.toLocaleString('ko-KR') });
        else add(ramp.x, ramp.z, 3.2, '🎫', '{name} 관람 안내 보기', () => read(state === 'open' ? gateLines(site, hoursOn(site, day), K.L) : [shutLine(state, hoursOn(site, day)), ...gateLines(site, hoursOn(site, day), K.L).slice(site.works ? 2 : 0)]), name, .2);
      }
    },
    step(dt) {
      if ((wait -= dt) <= 0) { wait = LOOK; look(); }
      if (job) { const r = job.next(); if (r.done) { job = null; raise(r.value); } }
      if (people) people.step(dt, people.low ? Math.ceil(crowdOf(site.walk.half * 2, day, day.h > 7 && day.h < 21) / 2) : crowdOf(site.walk.half * 2, day, day.h > 7 && day.h < 21), STILL);
    },
    dispose() { dead = true; strike(); people?.dispose(); material.dispose(); map.dispose(); },
  };
}
