// One bridge while the player is near: it waits for the ground, is planned on it and built in steps of 2 ms, moves, opens and closes, and is put away.
import { makeKit } from '../visit/kit.js';
import { visitor } from '../lib/visitor.js';
import { sculpt } from '../nature/kit.js';
import { solidsOf } from '../traffic-ext/moving-solids.js';
import { buildCables, buildDeck } from './deck.js';
import { bridgeMesh } from './mesh.js';
import { createGuide } from './guide.js';
import { createSolids } from './solids.js';
import { createSway } from './sway.js';
import { crowdOf, createWalkers } from './walkers.js';
import { planBridge } from './plan.js';
import { buildTowers } from './towers.js';
import { BOARD_AT, buildWorks } from './works.js';

const { abs, cos, floor, hypot, max, sin } = Math;
const WATER = 3, SLICE = 2, PEOPLE = 260; // class of coverAt; ms a frame; metres from the bridge within which its visitors are drawn

export function* buildBridge(S, plan) {
  yield* buildDeck(S, plan);
  yield* buildCables(S, plan);
  yield* buildTowers(S, plan);
  yield* buildWorks(S, plan);
}

export function createBridge({ THREE, scene }, b) {
  const g = () => globalThis.__game, K = makeKit({ THREE, scene, place: { id: 'skywalk-' + b.id } });
  let job = null, plan = null, built = null, walkers = null, solids = null, guide = null, sway = null, glow = null, look = 0, onDeck = false;

  const ready = P => {
    const st = g().streamer, r = b.len / 2 + 60;
    if (!st?.collider?.extra || !st.roadsOfChunk) return false;
    // The far bank may already be at mid detail when the bridge loads.
    // It supplies ground, not road geometry. Keep full detail underfoot.
    let mixed = false;
    for (let i = floor((b.x - r) / 500); i <= floor((b.x + r) / 500); i++) for (let j = floor((b.z - r) / 500); j <= floor((b.z + r) / 500); j++) {
      if (st.roadsOfChunk(i, j, true) !== null) continue;
      if (!mixed && (st.isFastFlight?.() || hypot(P.x - b.x, P.z - b.z) > r)) return false;
      if (!st.isChunkLoaded?.(i, j) || !st.hasTerrainAt?.(i * 500 + 250, j * 500 + 250)) return false;
      mixed = true;
    }
    if (mixed && st.roadsOfChunk(floor(P.x / 500), floor(P.z / 500), true) === null) return false;
    return st.collider.warmAt?.(b.x, b.z, 3) !== false;
  };
  const ends = () => [-1, 1].map(e => plan.under(e * plan.half));
  // A covered search can finish street placement before the activity app
  // takes ownership. Only finish that same, stationary arrival at the board.
  let landing = null;
  function settle(st) {
    const { pos: p, tpFrom: from } = st;
    if (landing.current() && K.onFoot() && !st.bike && !st.vy &&
        p.x === from[4] && p.z === from[5] && p.y < landing.y) {
      if (!st.activityTrip?.close?.()) return;
      p.y = landing.y;
    }
    landing = null;
  }
  function* build() {
    const G = g();
    plan = planBridge(b, (x, z) => G.heightAt(x, z), (x, z) => G.coverAt(x, z) === WATER);
    plan.seen = ends();
    yield;
    const S = sculpt(), { x, z, yaw } = plan.line;
    S.at(x, 0, z, yaw);
    yield* buildBridge(S, plan);
    const shape = S.done(x, z);
    yield;
    built = bridgeMesh(THREE, shape, [sin(yaw), cos(yaw)], b.night === 'media');
    scene.add(built.mesh);
    solids = createSolids(solidsOf(), plan);
    sway = createSway(plan.main);
    guide = createGuide(K, b, plan.line, [-1, 1].map(e => [e * (plan.half + BOARD_AT), max(.9, b.w / 2 + .15) - .5, 2.6]));
    if (G.st.tpFrom?.[3] === 'search') {
      const [t, s] = guide.at(G.st.pos);
      if (abs(abs(t) - plan.half - BOARD_AT) < .15 && abs(s) < b.w / 2) {
        landing = { current: visitor(K), y: plan.stairs[t > 0 ? 1 : 0].y };
        settle(G.st);
      }
    }
  }
  function takeDown() {
    built?.dispose(); walkers?.dispose(); solids?.dispose();
    job = plan = built = walkers = solids = guide = sway = landing = null; onDeck = false;
  }
  /** twice a second: the ground may come in finer, people arrive and leave */
  function slow(P) {
    if (!onDeck && ends().some((h, i) => abs(h - plan.seen[i]) > .3)) return takeDown();
    glow ||= scene.getObjectByName('streetlight-pools')?.material?.uniforms?.uGlow || null;
    const near = hypot(P.x - b.x, P.z - b.z) < plan.half + PEOPLE;
    if (near && !walkers) { walkers = createWalkers(THREE, plan, guide.day.m > 10 || guide.day.m < 4); scene.add(walkers.mesh); walkers.mesh.updateMatrixWorld(); }
    if (!near && walkers) { walkers.dispose(); walkers = null; }
  }
  return {
    get state() { return { built, plan, guide, walkers, sway, onDeck }; },
    step(dt, P) {
      if (!built) {
        job ||= ready(P) ? build() : null;
        if (!job) return;
        const end = performance.now() + SLICE;
        let r;
        do r = job.next(); while (!r.done && performance.now() < end);
        return;
      }
      if (landing) settle(g().st);
      onDeck = guide.step(dt, plan.deck);
      if ((look -= dt) <= 0) { look = .5; slow(P); if (!built) return; }
      const crowd = crowdOf(b.len, guide.day, !guide.closed);
      sway.step(dt, crowd * .5 + (onDeck ? 1 : 0), guide.wind);
      const [t] = guide.at(P);
      solids.bar(guide.closed, abs(t) < plan.half + .3 && onDeck);
      solids.sway(t, sway);
      walkers?.step(dt, crowd, sway);
      const U = built.U;
      U.uSize.value.fromArray(sway.size); U.uTurn.value.fromArray(sway.turn);
      U.uGate.value = guide.closed ? 1 : 0;
      U.uNight.value = guide.lit ? max(.25, glow?.value ?? 1) : 0;
      U.uTime.value = (U.uTime.value + dt) % 2000;
    },
    near(x, z, out) { guide?.offers(x, z, out); },
    dispose() { takeDown(); K.clear(); },
  };
}
