// Afternoon into night without a step (src/environment.js mate, tune, sunDrift).
// The sunset preset takes over 1.2 hours before sunset with the sun still 10 to 14 degrees up. Until 2026-12-24 its
// light, haze, sky and lit windows replaced the day's at that moment: sunlit walls lost a third, the haze went from
// pale blue to pink and half of all windows lit up, at 16:05 on a December afternoon in Seoul. Now the preset starts
// out as the day and turns into itself while the real sun goes down from 10 to 4 degrees, windows follow from 6
// degrees to the horizon, and street lamps wait until a quarter of an hour after sunset.
// Run: node tests/dusk-blend.mjs
import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SkyProbe } from '../src/sky-probe.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';
import { sunTimes, sunPhase } from '../public/lib/sun-times.js';
import { sunPosition } from '../src/sun-pos.js';
import { lampLevel } from '../public/app-ext/street-glow.js';
import { glowStep } from '../src/props/prop-kit.js';

const rd = f => readFileSync(f, 'utf8');
const presets = JSON.parse(rd('public/data/world-static.json')).todPresets;
setTodPresets(presets); setSkyFrag(JSON.parse(rd('public/data/streamer-shaders.json')).skyFrag);
let bakes = 0; SkyProbe.prototype.fromScene = () => (bakes++, { texture: {}, dispose() {} });
const doc = globalThis.document, now = Date.now;
globalThis.document = { getElementById: () => null, baseURI: new URL('../public/', import.meta.url).href };
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail = 1; };
const LL = [37.5004, 127.026], lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b;
try {
  let hour = 12, base = 0, tod = {};
  Date.now = () => base + hour * 36e5; globalThis.__game = { clockH: () => hour };
  const sky = new Sky(), scene = new Scene(), sunDir = new Vector3(), hemi = new HemisphereLight(), sun = new DirectionalLight(), renderer = {};
  scene.fog = new Fog();
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer, sunDir, hemi, sun, here: () => LL, streamer: { setTod: p => { tod = p; } } });
  const u = sky.material.uniforms;
  // What a camera shows of a white card: in the open, in shade, and on a wall facing the sun. Then the numbers behind the haze, the sky and the windows.
  // A passing cloud dims the sun for a while (cloudShade): taken out here, this is about the time of day.
  const read = () => { const e = renderer.toneMappingExposure, y = Math.max(0, sunDir.y), cs = env.sunShade, direct = sun.intensity / (1 - .9 * cs);
    const s = direct * lum(sun.color), h = (hemi.intensity - .18 * cs * direct * sunDir.y) * lum(hemi.color);
    return { open: e * (s * y + h), shade: e * h, wall: e * (s * Math.sqrt(1 - y * y) + h / 2), exp: e, env: scene.environmentIntensity, fog: lum(scene.fog.color), fogR: scene.fog.color.r - scene.fog.color.b, fogFar: scene.fog.far / 1e4,
      turb: u.turbidity.value / 10, ray: u.rayleigh.value / 3, mie: u.mieCoefficient.value * 100, ha: u.uHa.value, cc: u.cloudCoverage?.value ?? 0, glow: u.uCitySkyglow.value,
      windows: tod.nightFactor || 0, shop: tod.shopGlow || 0, glass: tod.glassGlow || 0, wallGlow: tod.wallGlow || 0, moon: tod.id === 'night' ? direct : 0 }; };
  const LIGHT = ['open', 'shade', 'wall', 'exp'], REST = ['env', 'fog', 'fogR', 'fogFar', 'turb', 'ray', 'mie', 'ha', 'cc', 'glow', 'windows', 'shop', 'glass', 'wallGlow', 'moon'];
  const at = h => { hour = h; env.syncTime(sunPhase(h, LL[0], LL[1], Date.now())); return read(); };
  const alt = h => sunPosition(new Date(base + h * 36e5), LL[0], LL[1]).alt;
  // Largest change between two readings: brightness as a ratio, the other numbers on their own scale (all about 0 to 1).
  const jump = (a, b) => { let worst = 0, name = ''; const see = (v, k) => { if (v > worst) { worst = v; name = k; } };
    for (const k of LIGHT) see(Math.abs(Math.log(Math.max(b[k], 1e-3) / Math.max(a[k], 1e-3))), k);
    for (const k of REST) see(Math.abs(b[k] - a[k]), k); return [worst, name]; };

  for (const day of ['2026-12-21', '2026-03-21', '2026-06-21']) {
    base = Date.parse(day + 'T00:00:00+09:00');
    const { set } = sunTimes(LL[0], LL[1], base + 12 * 36e5), sw = set - 1.2, dark = set + .75;
    // 1. Where the presets meet, nothing moves.
    const a = at(sw - 1e-4), b = at(sw + 1e-4), [j, what] = jump(a, b);
    ok(env.tod === 'sunset' && alt(sw) > 10 && alt(sw) < 15 && j < 2e-3, `${day}: day to evening preset at ${sw.toFixed(2)} h (sun ${alt(sw).toFixed(1)} deg) without a step (largest ${what} ${j.toExponential(1)}; was a third of the wall light)`);
    const n0 = at(dark - 1e-4), n1 = at(dark + 1e-4), [jn, whatN] = jump(n0, n1);
    ok(env.tod === 'night' && jn < .06, `${day}: evening to night preset at ${dark.toFixed(2)} h (sun ${alt(dark).toFixed(1)} deg) meets within ${jn.toFixed(3)} (${whatN}); moonlight came in at once before (${n1.moon.toFixed(3)} now)`);
    // 2. Every two minutes from 13:00 until an hour and a half after sunset: no reading runs ahead of the sun.
    //    Twilight is the fastest real change (sky light falls about tenfold per 6 degrees), here at most a quarter in two minutes.
    let prev = at(13), up = [0, ''], low = [0, ''];
    for (let h = 13 + 1 / 30; h < set + 1.5; h += 1 / 30) { const r = at(h), [v, k] = jump(prev, r), w = alt(h) > 3 ? up : low; if (v > w[0]) { w[0] = v; w[1] = `${k} at ${h.toFixed(2)} h, sun ${alt(h).toFixed(1)} deg`; } prev = r; }
    ok(up[0] < .12, `${day}: with the sun above 3 degrees the largest change in two minutes is ${up[0].toFixed(3)} (${up[1]}); the preset switch alone was .43`);
    // The last direct sunlight leaves a wall that faces it within a quarter of an hour: that is the sun setting, not a preset.
    ok(low[0] < .6 && /^wall/.test(low[1]), `${day}: from there to the night at most ${low[0].toFixed(3)} (${low[1]})`);
    // 3. The day, the evening below the horizon and the night keep their own values.
    const noon = at(12.5), below = at(set + .01), night = at(set + 3);
    ok(noon.turb === .3 && noon.ha === .08 && noon.windows === 0 && Math.abs(noon.fog - .506) < .002 && below.turb === .58 && below.ha === .26 && below.windows === .48 && Math.abs(below.exp - .56) < 1e-9 && tod.eve === undefined, `${day}: noon and the evening after sunset are the presets themselves`);
    ok(Math.abs(night.exp - .42) < 1e-9 && Math.abs(hemi.intensity - .62) < 1e-9 && Math.abs(night.env - .48) < 1e-9 && night.windows === 1, `${day}: the night as it was (exposure ${night.exp}, fill ${hemi.intensity.toFixed(2)})`);
    // 4. The way down: day until 10 degrees, half way at 7, the evening's own light from 4, windows from 6 to the horizon.
    const hOf = deg => { let lo = 12.5, hi = set + .2; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (alt(m) > deg) lo = m; else hi = m; } return lo; };
    const d10 = at(hOf(10.05)), d7 = at(hOf(7)), d4 = at(hOf(3.95)), d6 = at(hOf(6.05)), d3 = at(hOf(3));
    ok(env.tod === 'sunset' && Math.abs(d10.turb - .3) < .002 && Math.abs(d7.turb - .44) < .005 && Math.abs(d4.turb - .58) < .002 && d7.fog < d10.fog && d7.fog > d4.fog && d6.windows < .002 && d3.windows > .2 && d3.windows < .3,
      `${day}: haze ${[d10, d7, d4].map(r => (r.turb * 10).toFixed(1))} at 10, 7 and 4 degrees, windows ${d6.windows.toFixed(3)} at 6 and ${d3.windows.toFixed(2)} at 3`);
  }

  // 5. In the game the clock runs 40 times as fast (an hour in 90 seconds) and the frame loop follows the sun: every
  //    second at dusk, without baking the reflection probe each time.
  base = Date.parse('2026-12-21T00:00:00+09:00');
  { const { set } = sunTimes(LL[0], LL[1], base + 12 * 36e5); at(set - 1.25); at(set - 1.19); bakes = 0;
    let prev = read(), n = 0; const up = [0, ''], low = [0, ''];
    for (let t = 0; hour < set + .74; t += .25) { hour = set - 1.19 + t / 90; env.recordFrame(.25); if (++n % 4) continue; const r = read(), [v, k] = jump(prev, r), w = alt(hour) > 3 ? up : low; if (v > w[0]) { w[0] = v; w[1] = `${k} at ${hour.toFixed(2)} h`; } prev = r; }
    ok(up[0] < .03 && low[0] < .2, `frame loop: from one second to the next at most ${up[0].toFixed(3)} with the sun above 3 degrees (${up[1]}) and ${low[0].toFixed(3)} after (${low[1]})`);
    ok(bakes > 8 && bakes < 40, `frame loop: ${bakes} probe bakes for ${n} frames of dusk`);
    // Picked by hand in mid afternoon the sunset preset is itself at once, and at 11:00 too.
    hour = 15; env.syncTime('sunset'); const hand = read(); hour = 11; env.syncTime('sunset'); const early = read();
    ok(alt(15) > 15 && hand.turb === .58 && hand.windows === .48 && early.turb === .58 && early.windows === .48 && tod.eve === undefined, 'the sunset preset picked by hand at 15:00 or 11:00 is the whole preset'); }

  // 6. Street lamps: off while the sun is up, on a quarter of an hour after sunset, off again before sunrise.
  { const { set, rise } = sunTimes(LL[0], LL[1], base + 12 * 36e5), L = h => lampLevel('sunset', h, set, rise), M = h => lampLevel('morning', h, set, rise);
    ok(L(set - 1.19) === 0 && L(set) === 0 && L(set + .2) === 0 && L(set + .25) > .4 && L(set + .25) < .6 && L(set + .3001) === 1 && L(set + .7) === 1, `lamps off until 12 minutes after sunset, half at 15 (${L(set + .25).toFixed(2)}), full at 18; they glowed from 72 minutes before`);
    ok(M(rise - .5) === 1 && M(rise - .3001) === 1 && M(rise - .2) < 1e-9 && M(rise + .5) === 0 && lampLevel('night', 22, set, rise) === 1 && lampLevel('noon', 12, set, rise) === 0 && lampLevel('sunset', 12, set, rise) === .6, 'lamps burn until 18 minutes before sunrise and are off at 12; night, day and a sunset picked by hand as before');
    // Park, pavement and bike dock lamps wait for the street lamps in the evening preset.
    const g = globalThis.__game; g.env = { dark: 0 }; g.streetlights = { glow: 0 };
    const off = glowStep({ value: 0 }, 'sunset', 30); g.streetlights.glow = 1; const on = glowStep({ value: 0 }, 'sunset', 30); delete g.streetlights; const alone = glowStep({ value: 0 }, 'sunset', 30); g.env.dark = .8; const dusk = glowStep({ value: 0 }, 'sunset', 30); g.env.dark = 0;
    ok(off === 0 && on === 1 && alone === .6 && dusk === .8 && glowStep({ value: 0 }, 'night', 30) === 1 && glowStep({ value: 1 }, 'noon', 30) === 0, 'small lamps follow the street lamps in the evening preset'); }

  // 7. The same weight reaches the sky shader, the sky in the glass and the floodlit landmarks.
  ok(/smoothstep\(\.08,\.26,uHa\)/.test(rd('data/shaders/streamer-shaders/skyFrag.glsl')) && !/step\(\.15,uHa\)/.test(rd('data/shaders/streamer-shaders/skyFrag.glsl').replace(/smoothstep/g, '')), 'the horizon colour of the sky turns with the haze amount, it does not flip at .15');
  ok(/const e = tod === skyTod \? skyEve : 1/.test(rd('src/streamer.js')) && /if \(e < 1\) out\.lerp\(_skyG\.setHex\(0x7bb2e2\), 1 - e\)/.test(rd('src/streamer.js')) && /skyEve = p\?\.eve \?\? 1/.test(rd('src/streamer.js')), 'glass mirrors the day sky until the evening has come');
  ok(/lastTodId === 'sunset' \? day \+ \(sunset - day\) \* eve : day/.test(rd('src/landmarks/index.js')) && /eve = preset\.lit \?\? 1/.test(rd('src/landmarks/index.js')), 'landmark floodlight comes up with the windows');
} finally { Date.now = now; delete globalThis.__game; if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
process.exit(fail);
