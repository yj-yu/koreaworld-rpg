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
} finally { Date.now = now; delete globalThis.__game; if (doc === undefined) delete globalThis.document; else globalThis.document = doc; }
process.exit(fail);
