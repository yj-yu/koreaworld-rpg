// 겨울 낮 그늘의 빛: 해가 낮으면 길이 통째로 그늘이라 채움빛이 하늘빛(푸른 쪽)으로, 한여름 한낮은 햇빛 받은 벽과 바닥에서 되비친 따뜻한 빛 그대로.
//   해는 따뜻하고 그늘은 차가운 겨울 오후(src/environment.js applyLighting). 색은 추정, 방향만 확인한다.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Scene, Fog, Vector3, PerspectiveCamera, HemisphereLight, DirectionalLight } from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { SkyProbe } from '../src/sky-probe.js';
import { createEnvironment, setTodPresets, setSkyFrag } from '../src/environment.js';

const presets = JSON.parse(readFileSync('public/data/world-static.json')).todPresets;
setTodPresets(presets); setSkyFrag(JSON.parse(readFileSync('public/data/streamer-shaders.json')).skyFrag);
const sky = new Sky(), scene = new Scene(); scene.fog = new Fog();
const doc = globalThis.document, now = Date.now; globalThis.document = { getElementById: () => null };
SkyProbe.prototype.fromScene = () => ({ texture: {}, dispose() {} });
let fail = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail = 1; };
try {
  const hemi = new HemisphereLight(), sun = new DirectionalLight(), sunDir = new Vector3(), renderer = {};
  const env = createEnvironment({ scene, sky, camera: new PerspectiveCamera(), renderer, sunDir, hemi, sun, here: () => [37.5004, 127.026] });
  const at = (iso, h) => { Date.now = () => Date.parse(iso); globalThis.__game = { clockH: () => h }; env.applyTod(presets.findIndex(p => p.id === 'noon')); env.setOvercast(0, true);
    return { r: hemi.color.r, b: hemi.color.b, alt: Math.asin(sunDir.y) * 180 / Math.PI, sunR: sun.color.r, sunB: sun.color.b, fill: hemi.intensity, sun: sun.intensity }; };
  const w15 = at('2026-12-23T15:00:00+09:00', 15), w12 = at('2026-12-23T12:30:00+09:00', 12.5), s12 = at('2026-06-21T12:30:00+09:00', 12.5);
  ok(Math.abs(w15.alt - 19.7) < .5 && Math.abs(w12.alt - 29.1) < .5 && s12.alt > 74, `sun height: winter 15:00 ${w15.alt.toFixed(1)}, winter noon ${w12.alt.toFixed(1)}, summer noon ${s12.alt.toFixed(1)}`);
  ok(w15.b > w15.r * 1.1, `winter afternoon shade is lit by blue sky (fill r ${w15.r.toFixed(3)} b ${w15.b.toFixed(3)})`);
  ok(w15.b / w15.r > w12.b / w12.r && w12.b / w12.r > s12.b / s12.r, 'the lower the sun, the cooler the shade');
  ok(s12.r > s12.b * 1.2, `summer noon keeps the warm bounce (fill r ${s12.r.toFixed(3)} b ${s12.b.toFixed(3)})`);
  ok(w15.sunR > w15.sunB * 1.3, 'winter sunlight itself stays warm');
  env.setOvercast(1, true); ok(Math.abs(hemi.color.b - hemi.color.r) < .02, 'a grey day has neutral fill'); env.setOvercast(0, true);
  // 16:00 (해 높이 약 11.7도): 낮 프리셋이 15도에서 멈추지 않고 실제 높이를 따름
  const w16 = at('2026-12-23T16:00:00+09:00', 16); ok(Math.abs(w16.alt - 11.7) < .4, `16:00 sun at its real height ${w16.alt.toFixed(1)} (was held at 15)`);
  // 노을 프리셋도 제 저녁에는 8도에서 멈추지 않음 (16:10 실제 약 10.2도)
  Date.now = () => Date.parse('2026-12-23T16:10:00+09:00'); globalThis.__game = { clockH: () => 16 + 1 / 6 }; env.applyTod(presets.findIndex(p => p.id === 'sunset'));
  const e = Math.asin(sunDir.y) * 180 / Math.PI; ok(Math.abs(e - 10.2) < .5, `16:10 evening sun at its real height ${e.toFixed(1)} (was capped at 8)`);
  // 노을 프리셋을 한낮에 고르면 전처럼 낮은 해(8도)
  globalThis.__game = { clockH: () => 11 }; env.applyTod(presets.findIndex(p => p.id === 'sunset'));
  ok(Math.abs(Math.asin(sunDir.y) * 180 / Math.PI - 8) < .1, 'the sunset preset picked at 11:00 keeps its low sun');
  // 해를 가린 구름 (cloudShade): 직사광은 거의 사라지고 그 일부가 하늘빛으로 돌아온다. 그림자는 열리지 않는다:
  //   건물 그늘에 새는 햇빛이 하늘빛의 5%를 넘지 않고(전에는 하늘빛보다 많아 그늘진 길이 볕 든 길처럼 보였다),
  //   트인 바닥은 맑을 때의 3분의 1에서 3분의 2, 그늘은 맑을 때보다 밝고(2배 안), 드리운 그림자는 옆 바닥보다 30% 안으로만 어둡다(맑을 때 80% 안팎). 계수는 추정.
  const u = sky.material.uniforms, cover = c => { u.cloudCoverage.value = c; for (let i = 0; i < 160; i++) env.recordFrame(1 / 30); };
  for (const [iso, h, name] of [['2026-12-23T13:00:00+09:00', 13, 'winter 13:00'], ['2026-12-23T15:30:00+09:00', 15.5, 'winter 15:30'], ['2026-06-21T12:30:00+09:00', 12.5, 'summer noon']]) {
    at(iso, h); cover(0); const flat = sunDir.y, leak = () => sun.intensity * (1 - sun.shadow.intensity) * flat;
    const c = { sun: sun.intensity, fill: hemi.intensity, shade: hemi.intensity + leak(), open: hemi.intensity + sun.intensity * flat, k: sun.shadow.intensity, exp: renderer.toneMappingExposure };
    cover(1); const shade = hemi.intensity + leak(), open = hemi.intensity + sun.intensity * flat;
    ok(env.sunShade > .9 && sun.intensity < .25 * c.sun && sun.shadow.intensity === c.k && renderer.toneMappingExposure === c.exp, `${name}: a cloud takes the direct sun (${(sun.intensity / c.sun).toFixed(2)}), shadows stay closed, same exposure`);
    ok(leak() < .05 * hemi.intensity, `${name}: building shade under a cloud is lit by the sky (leaked sun ${(leak() / hemi.intensity).toFixed(3)} of the fill)`);
    ok(open / c.open > .3 && open / c.open < .67, `${name}: open ground under a cloud keeps ${(open / c.open).toFixed(2)} of its light`);
    ok(shade / c.shade > 1 && shade / c.shade < 2.1, `${name}: shade under a cloud is ${(shade / c.shade).toFixed(2)} times clear shade`);
    ok((open - shade) / open < .3, `${name}: a cast shadow under a cloud is faint (${((open - shade) / open).toFixed(2)} darker than the ground beside it)`);
    cover(0); ok(Math.abs(sun.intensity / c.sun - 1) < .01 && Math.abs(hemi.intensity / c.fill - 1) < .01, `${name}: the light comes back when the cloud has passed`);
  }
} finally { Date.now = now; delete globalThis.__game; if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
process.exit(fail);
