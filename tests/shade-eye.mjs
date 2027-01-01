// The eye opens up in building shade by day (public/app-ext/shade-eye.js): bounded, eased, steady, and only by day.
// Run: node tests/shade-eye.mjs
import fs from 'node:fs';
import { start, createEye, liftOf, gateOf, edgesNear, pointAt, POINTS, MAX_STOPS, CLOUD, UP_S, DOWN_S } from '../public/app-ext/shade-eye.js';
import { shadeAt } from '../public/app-ext/block-shade.js';

let bad = 0;
const ok = (c, name) => { console.log((c ? '[PASS] ' : '[FAIL] ') + name); if (!c) bad++; };
const rd = p => fs.readFileSync(new URL('../' + p, import.meta.url), 'utf8');
const D = Math.PI / 180, BASE = .498, ALT = 28.7; // Seoul, 23 December, 13 h

// A street running east to west. Blocks 40 m high stand along its south side, the sun is in the south.
const box = (x0, z0, x1, z1, top) => ({ x0, z0, x1, z1, top, pts: [x0, z0, x1, z0, x1, z1, x0, z1] });
const row = gap => { const a = []; for (let x = -400; x < 400; x += 20) if (!gap(x)) a.push(box(x, 15, x + 20, 35, 40)); return a; };
function world(list, alt = ALT) {
  const sun = { isDirectionalLight: true, castShadow: true, position: { x: 0, y: Math.sin(alt * D) * 100, z: Math.cos(alt * D) * 100 }, target: { position: { x: 0, y: 0, z: 0 } } };
  const env = { tod: 'noon', quality: 'high', cutaway: false, frames: 0, recordFrame() { this.frames++; }, setOvercast() {} };
  const renderer = { toneMappingExposure: BASE }, body = { inside: false, matches() { return this.inside; } };
  const collider = { byChunk: new Map([['0,0', list]]), quads: b => [b], roofAt: (x, z) => { let t = -Infinity; for (const b of collider.byChunk.get('0,0')) if (x >= b.x0 && x <= b.x1 && z >= b.z0 && z <= b.z1) t = Math.max(t, b.top); return t; } };
  const game = { renderer, scene: { children: [{}, sun] }, camera: { matrixWorld: { elements: new Float32Array(16) } }, env, heightAt: () => 0, weather: {}, streamer: { collider } };
  const eye = start(game, { body });
  eye.at = { x: 0, y: 0, z: 0, fx: 1, fz: 0 };
  return { game, eye, env, renderer, sun, body, run(sec, dt = 1 / 60) { const log = []; for (let t = 0; t < sec - 1e-9; t += dt) { env.setOvercast(); env.recordFrame(dt); log.push(renderer.toneMappingExposure); } return log; } };
}
const stopsOf = e => Math.log2(e / BASE);

// 1. Parts
ok(POINTS >= 12 && pointAt(0, 3, 4, 1, 0)[0] === 3 && pointAt(1, 0, 0, 1, 0)[0] === pointAt(1, 0, 0, 0, 1)[0], 'the ring round the viewer does not turn with the camera');
ok(liftOf(0) === 0 && liftOf(.3) === 0 && liftOf(1) === 1 && liftOf(.75) === 1 && liftOf(.5) > .2 && liftOf(.5) < .5, 'a few shadows on a plaza give no lift, a few sun patches in a street take none away');
ok(gateOf(ALT, 0, 1.6) === 1 && gateOf(10, 0, 1.6) === 0 && gateOf(ALT, 1, 1.6) === 0 && gateOf(ALT, 0, 80) === 0 && Math.abs(gateOf(ALT, .5, 1.6) - .5) < 1e-9, 'gate: full at winter midday, gone before the evening preset, under full cloud and above the roofs');
ok(MAX_STOPS >= .5 && MAX_STOPS <= 1 && UP_S > DOWN_S && UP_S <= 2.5 && DOWN_S >= 1, `bounded lift ${MAX_STOPS} stops (estimate, under the 3 stops of a camera), opening slower than closing`);
{ const e = edgesNear([row(() => false)], b => [b], 0, 0, 0, [0, -1], Math.tan(ALT * D));
  ok(e.length > 0 && e.length < 40 * 4 * 5 && shadeAt(e, 0, 0, [0, -1], Math.tan(ALT * D)) > 30 && shadeAt(e, 0, -80, [0, -1], Math.tan(ALT * D)) < 0, 'only the blocks whose shade can reach are kept, 40 m of wall shades 73 m of street'); }
{ const a = createEye(), b = createEye(); let same = true; for (let i = 0; i < 200; i++) same &&= a.step(1 / 60, .85) === b.step(1 / 60, .85);
  const c = createEye(); c.step(5, .85);
  ok(same && Math.abs(a.stops - .85 * (1 - Math.exp(-200 / 60 / UP_S))) < 1e-3 && c.stops < .21 * .85, 'easing is deterministic and a stalled frame does not jump'); }

// 2. A street wholly in shade
{ const w = world(row(() => false)); w.eye.on = false; w.run(1); w.eye.on = true; w.run(.3); const log = w.run(18);
  const at = s => stopsOf(log[Math.round(s * 60) - 1]);
  ok(at(UP_S) > .5 * MAX_STOPS && at(UP_S) < .75 * MAX_STOPS && at(1) < .45 * MAX_STOPS && at(8) > .95 * MAX_STOPS, `lift eases in: ${at(1).toFixed(2)} stops after 1 s, ${at(UP_S).toFixed(2)} after ${UP_S} s, ${at(8).toFixed(2)} after 8 s`);
  ok(log.every((e, i) => !i || e >= log[i - 1]) && Math.max(...log) <= BASE * 2 ** MAX_STOPS + 1e-12, 'it only rises and never passes the bound');
  ok(Math.abs(log.at(-1) / BASE - 2 ** MAX_STOPS) < 1e-3 && w.eye.share === 1, `asphalt in shade is shown ${(log.at(-1) / BASE).toFixed(2)} times brighter (exposure ${BASE} to ${log.at(-1).toFixed(3)})`);
  w.run(4); const still = w.run(3); ok(still.every(e => e === still[0]), 'standing still, the exposure holds exactly');
  w.eye.at = { ...w.eye.at, fx: 0, fz: -1 }; const turn = w.run(3); ok(turn.every(e => e === still[0]), 'looking round in a shaded street changes nothing');
  // The weather writes its own exposure: the lift goes back on top before the picture is drawn.
  w.renderer.toneMappingExposure = .4; w.env.setOvercast();
  ok(Math.abs(w.renderer.toneMappingExposure - .4 * 2 ** MAX_STOPS) < 1e-3 && w.eye.base === .4, 'a new exposure from the weather or the hour is taken as the base, lifted the same');
  w.renderer.toneMappingExposure = BASE; w.env.setOvercast();
  // Gates
  const gone = (name, set, unset) => { set(); const l = w.run(10); ok(l.at(-1) === BASE && l.slice(24).every((e, i, t) => !i || e <= t[i - 1]), name + ': eases back to the plain exposure'); unset(); w.run(16); };
  gone('night', () => w.env.tod = 'night', () => w.env.tod = 'noon');
  gone('evening preset', () => w.env.tod = 'sunset', () => w.env.tod = 'noon');
  gone('cinematic (meters itself)', () => w.env.quality = 'cinematic', () => w.env.quality = 'high');
  gone('rain or snow cloud', () => w.game.weather = { wet: 1 }, () => w.game.weather = {});
  gone('indoors', () => w.body.inside = true, () => w.body.inside = false);
  gone('no drawn shade', () => w.sun.castShadow = false, () => w.sun.castShadow = true);
  gone('switched off', () => w.eye.on = false, () => w.eye.on = true);
  w.sun.castShadow = false; w.game.streetlights = { mapped: true }; ok(stopsOf(w.run(16).at(-1)) > .95 * MAX_STOPS, 'Low quality and phones (building shade through the lamp map) get it too'); w.sun.castShadow = true;
  w.game.weather = { cloudO: .5 }; const half = stopsOf(w.run(16).at(-1)); ok(Math.abs(half - .5 * MAX_STOPS) < .01, `half cloud, half lift (${half.toFixed(2)} stops)`); w.game.weather = {};
  w.eye.stop(); ok(w.renderer.toneMappingExposure === BASE && !w.game.shadeEye, 'stopping gives the exposure back');
}

// 3. Open sun: untouched
{ const w = world(row(() => false)); w.eye.at = { x: 0, y: 0, z: -300, fx: 1, fz: 0 };
  const log = w.run(5); ok(log.every(e => e === BASE) && w.eye.share === 0 && w.env.frames === 300, 'in the open the exposure is exactly the one the day set, and the frame record still runs'); }
// A cloud over the sun: the open street gets most of the lift, building shade no more than it had
{ const w = world(row(() => false)); w.eye.at = { x: 0, y: 0, z: -300, fx: 1, fz: 0 }; w.env.sunShade = 1; w.run(1);
  const s = stopsOf(w.run(15).at(-1)); ok(Math.abs(s - CLOUD * MAX_STOPS) < .01, `a cloud over open ground: ${s.toFixed(2)} stops`);
  w.env.sunShade = 0; ok(Math.abs(stopsOf(w.run(16).at(-1))) < .01, 'the cloud has passed: the exposure is back');
  w.eye.at.z = 0; w.env.sunShade = 1; ok(stopsOf(w.run(16).at(-1)) <= MAX_STOPS + 1e-9, 'cloud and building shade do not add up'); }
// Low sun of the noon preset's last minutes: nothing
{ const w = world(row(() => false), 11); ok(w.run(5).every(e => e === BASE), 'sun at 11 degrees: no lift, so the step to the evening preset finds none to drop'); }

// 4. Walking: from the open into the shade, then along a street with sun patches
{ const w = world(row(() => false)); w.eye.at = { x: 0, y: 0, z: -120, fx: 0, fz: 1 };
  w.run(2); const log = [];
  for (let z = -120; z < 0; z += 1.4 / 60) { w.eye.at.z = z; w.env.setOvercast(); w.env.recordFrame(1 / 60); log.push(w.renderer.toneMappingExposure); }
  const step = Math.max(...log.map((e, i) => i ? Math.abs(Math.log2(e / log[i - 1])) : 0));
  ok(log[0] === BASE && log.every((e, i) => !i || e >= log[i - 1] - 1e-12) && stopsOf(log.at(-1)) > .9 * MAX_STOPS && step < .02, `walking from sun into shade: one smooth rise, at most ${step.toFixed(4)} stops a frame`);
}
{ // 3 m gaps between the blocks: slivers of sun across a shaded street
  const w = world(row(() => false).map(b => ({ ...b, x1: b.x1 - 3, pts: [b.x0, b.z0, b.x1 - 3, b.z0, b.x1 - 3, b.z1, b.x0, b.z1] }))); w.run(16); const log = [];
  for (let x = -150; x < 150; x += 1.4 / 60) { w.eye.at.x = x; w.env.setOvercast(); w.env.recordFrame(1 / 60); log.push(stopsOf(w.renderer.toneMappingExposure)); }
  const lo = Math.min(...log), hi = Math.max(...log);
  ok(lo > .9 * MAX_STOPS && hi - lo < .05, `walking across slivers of sun: no flicker (${lo.toFixed(3)} to ${hi.toFixed(3)} stops over ${(log.length / 60).toFixed(0)} s)`);
}
{ // every third block is missing: 20 m of sun (14 s on foot), 40 m of shade. The eye follows, smoothly.
  const w = world(row(x => ((x + 400) / 20) % 3 === 0)); w.run(6); const log = [];
  for (let x = -150; x < 150; x += 1.4 / 60) { w.eye.at.x = x; w.env.setOvercast(); w.env.recordFrame(1 / 60); log.push(stopsOf(w.renderer.toneMappingExposure)); }
  const step = Math.max(...log.map((s, i) => i ? Math.abs(s - log[i - 1]) : 0));
  // reversals of more than a fiftieth of a stop
  let turns = 0, dir = 0, ref = log[0]; for (const s of log) { if (dir >= 0 && s < ref - .02) { if (dir) turns++; dir = -1; ref = s; } else if (dir <= 0 && s > ref + .02) { if (dir) turns++; dir = 1; ref = s; } else if (dir > 0 ? s > ref : dir < 0 ? s < ref : false) ref = s; }
  ok(step < .012 && turns <= 2 * 300 / 60 + 1, `wide sun gaps on foot: ${turns} slow swings in ${(log.length / 60).toFixed(0)} s (one down and up per 60 m), at most ${step.toFixed(4)} stops a frame`);
  // A drive at 30 m/s through the same street: 0.7 s of sun, 1.3 s of shade
  const fast = []; for (let lap = 0; lap < 2; lap++) for (let x = -390; x < 390; x += 30 / 60) { w.eye.at.x = lap ? -x : x; w.env.recordFrame(1 / 60); fast.push(stopsOf(w.renderer.toneMappingExposure)); }
  const fs2 = Math.max(...fast.map((s, i) => i ? Math.abs(s - fast[i - 1]) : 0)), tail = fast.slice(1560);
  ok(fs2 < .004 && Math.max(...tail) - Math.min(...tail) < .12, `driving through it at 30 m/s: at most ${fs2.toFixed(4)} stops a frame, between ${Math.min(...tail).toFixed(2)} and ${Math.max(...tail).toFixed(2)} stops`);
}
// 5. A jump to another place is a cut
{ const w = world(row(() => false)); w.eye.at = { x: 0, y: 0, z: -300, fx: 1, fz: 0 }; w.run(1);
  w.eye.at.z = 0; w.env.recordFrame(1 / 60);
  ok(Math.abs(stopsOf(w.renderer.toneMappingExposure) - MAX_STOPS) < 1e-9, 'a teleport or a photo spot gets its exposure at once');
  const a = world(row(() => false)).run(3), b = world(row(() => false)).run(3); ok(a.every((e, i) => e === b[i]), 'two runs give the same numbers'); }

// 6. Where it lives: outside the bundle, started from the public light module, off in the tests of the day light
ok(/import\(new URL\('\.\/shade-eye\.js', import\.meta\.url\)\.href\)/.test(rd('public/app-ext/street-glow.js')), 'street-glow.js (loaded at every quality) starts it');
ok(!/shade-eye/.test(rd('src/main.js') + rd('src/environment.js')) && !/^import [^']*'(?!\.\/block-shade\.js)/m.test(rd('public/app-ext/shade-eye.js')), 'no bundled byte, and it imports only block-shade.js');
ok(/추정/.test(rd('public/app-ext/shade-eye.js')) && /Sunny_16_rule/.test(rd('public/app-ext/shade-eye.js')), 'the stop range is flagged as an estimate, the camera rule is sourced');

if (bad) { console.log(`shade eye: ${bad} failed`); process.exit(1); }
console.log('[PASS] shade eye');
