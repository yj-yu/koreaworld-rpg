// The eye opens up in building shade by day.
//
// The day exposure is held for sunlit ground. That is right in the open, but a Seoul street that lies wholly in the
// shade of its buildings (most of them at midday in winter) then reads as dusk: asphalt near black, dark coats crushed.
// A person standing there sees it brighter, because the eye and every camera meter on what is in front of them.
//
// Each frame a few points on the ground round the viewer are tested against the building outlines of the collision
// grid (the same test as the Low quality building shade, block-shade.js). The share of them in shade sets a bounded
// lift of the renderer exposure, eased over about two seconds. Nothing is drawn, no shader changes: exposure is one
// renderer number. Open sun is left as it was. Off at night, at dawn and dusk (those presets are already balanced
// for a street in shade), under cloud, indoors, high above the roofs and in the cinematic preset (it meters itself).
//
// A cloud passing over the sun does the same to an open avenue: the ground keeps a third to a half of its light
// (cloudShade in src/environment.js), and without a lift Gangnam-daero at noon read as evening for as long as it lasted.
//
// Sources and estimates:
// - Photographic rule: open sun is EV 15 at ISO 100 ("sunny 16"), open shade under a clear sky about EV 12, so a
//   camera opens three stops. https://en.wikipedia.org/wiki/Sunny_16_rule , https://en.wikipedia.org/wiki/Exposure_value
// - The eye follows only part of that, and here the sunlit sky and far fronts stay in view. MAX_STOPS .85 is an
//   estimate (추정) chosen from snapshots of Gangnam-daero in winter shade, not a measured value.
// - CLOUD: share of the full lift under a cloud, .72 stops of the 1.2 or so the open ground loses, so a passing cloud still shows. Estimate (추정).
// - Speed: opening up takes longer than closing down (light adaptation is the faster one,
//   https://en.wikipedia.org/wiki/Adaptation_(eye) ). The time constants are estimates (추정) for the fast pupil and
//   cone part only, a couple of seconds, set slow enough that a walk past gaps between buildings does not pump; the slow part of dark adaptation is left out.
// - Trees, bridges, landmarks and anything that moves cast no shade here (as in block-shade.js): a simplification.

import { edgesOf, shadeAt } from './block-shade.js';

export const MAX_STOPS = .85, CLOUD = .85, UP_S = 2, DOWN_S = 1.2;
const REACH = 62, MOVE = 12, JUMP = 30, CHEST = 1, LONGEST = 700, PER_FRAME = 2, SLACK = .12;
// World aligned offsets round the viewer (they do not turn with the camera, so looking about changes nothing here):
// the spot itself, a ring at 5 m and a ring at 12 m. Then three points along the view, weighted less.
const RING = [[0, 0, 2]];
for (let i = 0; i < 6; i++) RING.push([5 * Math.cos(i * Math.PI / 3), 5 * Math.sin(i * Math.PI / 3), 1.5]);
for (let i = 0; i < 6; i++) RING.push([12 * Math.cos(i * Math.PI / 3 + .5), 12 * Math.sin(i * Math.PI / 3 + .5), 1]);
const AHEAD = [[16, 1.3], [30, 1.2], [48, 1]];
export const POINTS = RING.length + AHEAD.length;

const clamp01 = v => Math.min(1, Math.max(0, v)), smooth = (v, a, b) => { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); };

// Where sample i lies for a viewer at (x, z) looking along (fx, fz), and its weight.
export function pointAt(i, x, z, fx, fz) {
  if (i < RING.length) return [x + RING[i][0], z + RING[i][1], RING[i][2]];
  const [d, w] = AHEAD[i - RING.length];
  return [x + fx * d, z + fz * d, w];
}

// Buildings whose shade can reach the samples, as wall edges for shadeAt. away: unit vector on the ground away from
// the sun, slope: metres the edge of the shade drops per metre along it.
export function edgesNear(lists, quadsOf, x, y, z, away, slope) {
  const keep = [];
  for (const list of lists) for (const b of list) {
    const up = b.top - y;
    if (!(up > CHEST)) continue;
    const run = Math.min(LONGEST, up / slope), sx = away[0] * run, sz = away[1] * run;
    if (x < Math.min(b.x0, b.x0 + sx) - REACH || x > Math.max(b.x1, b.x1 + sx) + REACH || z < Math.min(b.z0, b.z0 + sz) - REACH || z > Math.max(b.z1, b.z1 + sz) + REACH) continue;
    keep.push(b);
  }
  return edgesOf(keep, quadsOf);
}

// Share of the samples in shade to the part of the full lift: a street with a few sun patches is still a shaded
// street, a plaza with one shadow across it is still open.
export const liftOf = share => smooth(share, .3, .75);

// The easing alone, in stops. Deterministic: the same steps give the same numbers.
export function createEye() {
  let stops = 0;
  return {
    get stops() { return stops; },
    set(v) { stops = v; },
    // slow: 1 on foot. Above that the eye takes longer, see look().
    step(dt, want, slow = 1) {
      dt = Math.min(Math.max(dt, 0), .25); // after a stall it carries on, it does not jump
      stops += (want - stops) * (1 - Math.exp(-dt / ((want > stops ? UP_S : DOWN_S) * slow)));
      if (Math.abs(want - stops) < 1e-3) stops = want; // a thousandth of a stop: nobody sees it, and a standing viewer gets a fixed number
      return stops;
    },
  };
}

// Day gate, 0 to 1. alt: sun height in degrees, over: overcast 0 to 1, height: camera above the ground in metres.
// The noon preset ends 1.2 hours before sunset, at about 10 to 13 degrees: the lift is gone before that step.
export const gateOf = (alt, over, height) => smooth(alt, 12, 22) * (1 - clamp01(over)) * (1 - smooth(height, 20, 60));

export function start(game, doc = globalThis.document) {
  const { renderer, camera, scene, env } = game, eye = createEye();
  const sun = scene.children.find(o => o.isDirectionalLight);
  if (!sun || !env?.recordFrame || game.shadeEye) return null;
  const seen = new Float32Array(POINTS), away = [0, 0];
  let edges = [], ex = 1e9, ez = 1e9, ey = 0, sx = 0, sy = -2, sz = 0, mark = -1, slope = 1, next = 0, fresh = false;
  let px = 1e9, pz = 1e9, base = renderer.toneMappingExposure, wrote = NaN, gateT = 0, gate = 0, share = 0, held = 0, want = 0, speed = 0;
  const api = { on: true, at: null, get stops() { return eye.stops; }, get share() { return share; }, get gate() { return gate; }, get base() { return base; }, get edges() { return edges.length / 5; }, max: MAX_STOPS };

  function put() {
    const cur = renderer.toneMappingExposure;
    if (cur !== wrote) base = cur; // the time of day or the weather has set a new one
    const s = eye.stops;
    wrote = renderer.toneMappingExposure = s > 1e-3 ? base * 2 ** s : base;
  }
  function one(i, x, z, fx, fz) {
    const p = pointAt(i, x, z, fx, fz), roof = game.streamer.collider.roofAt?.(p[0], p[1], Infinity);
    // A point under a roof says nothing about the street: left out.
    seen[i] = roof > ey + CHEST ? -1 : shadeAt(edges, p[0], p[1], away, slope) > ey + CHEST ? 1 : 0;
  }
  function look(dt) {
    const at = api.at, e = camera.matrixWorld.elements;
    let fx = at ? at.fx : -e[8], fz = at ? at.fz : -e[10];
    const fl = Math.hypot(fx, fz); if (fl > 1e-3) { fx /= fl; fz /= fl; } else { fx = 0; fz = -1; }
    // Third person: the camera stands a few metres behind the person. Four metres along the view is about their place.
    const x = at ? at.x : e[12] + fx * 4, z = at ? at.z : e[14] + fz * 4, cy = at ? at.y ?? 0 : e[13];
    // A jump to another place is a cut, not a walk: everything is looked at again, and there is no fade across it.
    const moved = Math.hypot(x - px, z - pz), cut = moved > JUMP; px = x; pz = z;
    // From a car, shade and sun change every second or so. The eye then settles on their mean and does not pump:
    // the faster the ground goes by, the longer it takes (estimate, 추정).
    if (dt > 1e-4 && !cut) speed += (Math.min(moved / dt, 60) - speed) * Math.min(1, dt * 2);
    // Slow things, a few times a second.
    if ((gateT -= dt) <= 0 || cut) {
      gateT = .3;
      const dx = sun.position.x - sun.target.position.x, dy = sun.position.y - sun.target.position.y, dz = sun.position.z - sun.target.position.z, h = Math.hypot(dx, dz), l = Math.hypot(h, dy) || 1;
      const ground = at ? at.y ?? 0 : game.heightAt?.(x, z) ?? 0, w = game.weather || 0;
      const shown = sun.castShadow || !!game.streetlights?.mapped; // without any drawn shade there is nothing to open up for
      gate = api.on && shown && env.tod === 'noon' && env.quality !== 'cinematic' && !env.cutaway && dy > 0 && h > 1e-6 && !doc?.body?.matches?.('.hm-in,.ci-inside,.metro-inside')
        ? gateOf(Math.asin(dy / l) * 180 / Math.PI, Math.max(w.wet || 0, (w.snow || 0) * .95, w.cloudO || 0), cy - ground) : 0;
      const lists = game.streamer?.collider?.byChunk;
      let n = 0; if (gate && lists) for (const list of lists.values()) n += list.length + 1;
      const turned = (dx * sx + dy * sy + dz * sz) / l < .9999;
      if (gate && lists && (Math.hypot(x - ex, z - ez) > MOVE || Math.abs(ground - ey) > 3 || turned || n !== mark)) {
        ex = x; ez = z; ey = ground; mark = n; sx = dx / l; sy = dy / l; sz = dz / l;
        away[0] = -dx / h; away[1] = -dz / h; slope = Math.max(.03, dy / h);
        edges = edgesNear(lists.values(), game.streamer.collider.quads, x, ground, z, away, slope);
        fresh = true;
      }
    }
    if (gate) {
      // A few samples a frame, all of them after a cut or when the outlines changed.
      const all = cut || fresh; fresh = false;
      for (let k = all ? POINTS : PER_FRAME; k--;) { one(next, x, z, fx, fz); next = (next + 1) % POINTS; }
      let sum = 0, tot = 0;
      for (let i = 0; i < POINTS; i++) if (seen[i] >= 0) { const w = pointAt(i, 0, 0, 0, 0)[2]; sum += seen[i] * w; tot += w; }
      share = tot ? sum / tot : 0;
    } else share = 0;
    // Slack, as in a loose gear: the share has to move by more than a sample or two before the eye follows, so
    // single points passing a shadow edge (or the view sweeping over one) do not show.
    if (cut) held = share; else if (share > held + SLACK) held = share - SLACK; else if (share < held - SLACK) held = share + SLACK;
    want = MAX_STOPS * Math.max(liftOf(held), CLOUD * (env.sunShade || 0)) * gate;
    if (cut) eye.set(want); else eye.step(dt, want, 1 + Math.max(0, speed - 2) / 3);
  }

  const frame = env.recordFrame, cloud = env.setOvercast;
  // After the picture: look, ease, and set the exposure of the next one.
  env.recordFrame = dt => { const r = frame.call(env, dt); try { look(dt); put(); } catch (e) { api.on = false; api.error = e; } return r; };
  // Before the picture: the weather may just have written its own exposure, the lift goes back on top.
  env.setOvercast = (...a) => { const r = cloud.apply(env, a); put(); return r; };
  api.stop = () => { env.recordFrame = frame; env.setOvercast = cloud; eye.set(0); put(); delete game.shadeEye; };
  return game.shadeEye = api;
}

// In the game: wait for the world, then begin. ?eye=0 leaves the exposure alone.
if (globalThis.document && globalThis.location && !/[?&]eye=0/.test(location.search)) {
  const wait = setInterval(() => {
    const g = globalThis.__game;
    if (!g?.env || !g.streamer || !g.renderer) return;
    clearInterval(wait);
    try { start(g); } catch (e) { console.warn('Shade eye', e); }
  }, 500);
  // The Node streamer can load a regional tile without ever opening a renderer.
  wait.unref?.();
}
