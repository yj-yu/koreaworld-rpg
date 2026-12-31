// 최저 화질 (?lite=1, 메뉴의 '최저'): 오래된 내장 그래픽과 메모리가 적은 컴퓨터에서도 놀 수 있게 하는 단계.
// 게임과 시뮬레이션은 같고 그림만 단순하다. '낮음' 위에 네 가지를 더한다: 그리는 픽셀 수 상한(이 파일), 길, 땅, 벽의 잔무늬를
// 뺀 셰이더(이 파일), 작은 도시 범위와 메모리(index.html의 __koopLean, src/shell-pool.js), 계단 현상 제거 끔(src/main.js).
// 켜고 끌 때는 페이지를 다시 연다. 셰이더와 그래픽 버퍼 크기가 시작할 때 정해지기 때문이다.
// Lowest preset for old integrated graphics and little memory. Same game and simulation, plainer picture.
import { chipName, softwareDesktop } from './weak-chip.js';

export const PIXELS = 520e3, LEAST = 230e3; // about 960 x 540 to begin with, 640 x 360 when even that is slow

/** Canvas pixels per CSS pixel that keep the picture within `pixels`. Never sharper than Low (.85). */
export const ratio = (w, h, dpr = 1, pixels = PIXELS) => Math.min(dpr, .85, Math.sqrt(pixels / Math.max(1, w * h)));

// Fine detail switched off for good. As constants the driver drops the code behind them, where a zero uniform would only skip it.
const OFF = ['uTrace', 'uStreetWear', 'uSnowAge', 'uStreetGrain', 'uTurf', 'uScans', 'uExterior', 'uCladding'];
// Smooth noise (stains, grain, patches) becomes its own mean. trH, the plain hash, stays: it picks colours and kinds of paving.
// Aged roads keep their mean tone (a zero uRoadAge would leave them as dark as fresh asphalt), without stains, cracks and seams.
const FLAT = [
  [/\bfloat (trN|trF)\s*\(\s*vec2 \w+\s*\)\s*\{/g, 'return .5;'],
  [/\bRoadAge roadAge\s*\([^)]*\)\s*\{/g, 'return RoadAge(1.,0.,0.,0.);'],
  [/\bfloat paintLoss\s*\([^)]*\)\s*\{/g, 'return 0.;'],
];

// Walls near the viewer (data/shaders/streamer-shaders/wall.*.glsl). A third of the shader is only seen from a few steps away.
const WALL = [
  // brick and tile without bumps
  [/\bvec3 r02Bp\s*\([^)]*\bvec3 N\)\s*\{/g, all => all + 'return N;'],
  // a lit room is its light, brightest below the lamp, without furniture
  [/\bvec3 nightRoom\s*\(vec2 p,\s*vec2 s,\s*float a,\s*float b,\s*float work,\s*float tv,\s*float aa,\s*vec4 cov\)\s*\{/g, all => all + 'vec2 lk=p-vec2(.5,.92);return mix(mix(vec3(.32,.316,.31),vec3(.21),tv),cov.rgb*(.10+1.75/(2.6+8.*dot(lk,lk)))*mix(.62,1.08,smoothstep(.2,.68,p.y)),cov.a*.95);'],
  // no chairs, screens and plants behind office glass
  [/\bif\s*\(wCl\.w==1&&free>\.01\)\s*\{/g, () => 'if(false){'],
  // uExterior also carries the colour of brick and tile: put the colour back without the relief
  [/\bfloat stMix=0\.,stRough=\.8,stRelief=0\.;/g, all => all + 'if(wD>.5)diffuseColor.rgb=mix(diffuseColor.rgb,wQb>.5?wBk*vec3(.92,.85,.82):wBk,(wQb>.5?.7:wQt>.5?.74:0.)*(1.-smoothstep(.012,.052,stFoot))*(1.-wWm)*(1.-wS)*(1.-wTrim));'],
  // open parking floors without their painted cars
  [/\bfor\s*\(int q=0;q<2;q\+\+\)\s*\{(?=\s*float stall=)/g, () => 'for(int q=0;q<0;q++){'],
];

/** Cracks are drawn where the noise is near its mean, abs(trN(..)-.5): with flat noise that would be everywhere, so far from it instead. */
function uncracked(text) {
  for (let from = 0, at; (at = text.indexOf('abs(trN(', from)) >= 0; from = at + 1) {
    let end = at + 8, depth = 1;
    while (depth && end < text.length) { const c = text[end++]; depth += c === '(' ? 1 : c === ')' ? -1 : 0; }
    if (text.startsWith('-.5)', end)) text = text.slice(0, at) + '.5' + text.slice(end + 4);
  }
  return text;
}

/** A shader's text without the fine detail. Text it does not know passes through unchanged. */
export function slim(text) {
  if (!/\btr[NF]\s*\(|\bu(Trace|StreetWear|SnowAge|StreetGrain|Turf|Scans|Exterior|Cladding)\b/.test(text)) return text;
  text = text.replace(/\buniform\s+((?:highp|mediump|lowp)\s+)?float\s+([\w\s,]+);/g, (all, precision, list) => {
    const names = list.split(',').map(n => n.trim()), off = names.filter(n => OFF.includes(n));
    if (!off.length) return all;
    const kept = names.filter(n => !OFF.includes(n));
    return (kept.length ? `uniform ${precision || ''}float ${kept.join(',')};` : '') + off.map(n => `const float ${n}=0.;`).join('');
  });
  text = uncracked(text);
  for (const [head, body] of FLAT) text = text.replace(head, all => all + body);
  for (const [old, now] of WALL) text = text.replace(old, now);
  return text;
}

/** Every shader of this page goes through `slim`, whichever module wrote it. */
export function slimShaders(gl) {
  const source = gl.shaderSource;
  gl.shaderSource = function (shader, text) { return source.call(this, shader, slim(text)); };
}

// Intel HD Graphics from 2010 to 2015 and the small Atom ones: too slow even for Low. HD 510 to 630 and UHD open on Low (weak-chip.js).
// Firefox hides the model: "Intel(R) HD Graphics 400, or similar" may be a new chip.
export const oldName = name => !/or similar/i.test(name) && /intel/i.test(name) && /\bHD Graphics(?! ?(5[1-9]\d|6\d\d|P\d+)\b)/i.test(name) && !/UHD|iris|arc/i.test(name);

const UI = 'seoulworld.ui.v1', BACK = 'seoulworld-rpg.back.v1', WISH = 'seoulworld-rpg.graphics.v1';

/** Remember the preset and open the page again at the same spot. Says false when this browser keeps nothing. */
export function reopen(quality, W = window) {
  const G = W.__game, p = G?.st?.pos, on = quality === 'lite';
  try {
    // The trial renderer has no lowest preset: its choice is put aside (wish) and comes back with the other presets.
    const L = W.localStorage, ui = { ...JSON.parse(L.getItem(UI) || '{}') };
    if (on && !('wish' in ui)) { ui.wish = L.getItem(WISH); L.setItem(WISH, '"old"'); }
    if (!on && 'wish' in ui) { ui.wish ? L.setItem(WISH, ui.wish) : L.removeItem(WISH); delete ui.wish; }
    // lited: opened once, so an old chip is not sent here again after its owner chose otherwise (src/main.js)
    L.setItem(UI, JSON.stringify({ ...ui, q: quality, ...on && { lited: ui.lited || 1 } }));
    const S = W.sessionStorage;
    if (G?.worldFrames > 0 && p && Number.isFinite(p.x + p.z))
      S.setItem(BACK, JSON.stringify({ x: p.x, z: p.z, yaw: G.st.yaw, camYaw: G.st.camYaw, camPitch: G.st.camPitch, at: Date.now(), why: on ? 'lite' : 'full' }));
    else { // before play: hand on the place this page was itself opened with
      if (W.__koopResume) S.setItem('koop.resume', JSON.stringify(W.__koopResume));
      if (W.__koopBack) S.setItem(BACK, JSON.stringify({ ...W.__koopBack, why: on ? 'lite' : 'full' }));
    }
  } catch { return false; }
  const q = new URLSearchParams(W.location.search);
  for (const k of on ? ['lite', 'gl', 'gpu', 'tier', 'time'] : ['lite']) q.delete(k);
  W.__koopGo?.(); // the player chose this, or play has not begun (index.html)
  W.location.assign((on && W.__koopRenderer ? W.__koopClassic || './' : W.location.pathname) + (q.size ? '?' + q : '') + W.location.hash);
  return true;
}

/** Called by src/main.js before the first shader. Never settles when the page opens again. */
export function begin(renderer, W = window) {
  if (W.__koopLite) {
    const cap = () => ratio(W.innerWidth, W.innerHeight, W.devicePixelRatio);
    let last = cap();
    // refit: a new window size keeps the steps the guard already took (public/ui/menu.js)
    W.__koopLite = { cap, refit() { const was = last; renderer.setPixelRatio(renderer.getPixelRatio() / was * (last = cap())); } };
    if (renderer.isWebGLRenderer) {
      slimShaders(renderer.getContext());
      // Skip images only after the shader hook is installed. A failed or stale module still needs Low's textures.
      W.__koopLite.plain = true;
    }
    renderer.setPixelRatio(last);
    return;
  }
  // Without an accelerator the first street can reset the graphics process
  // even on Low. Reuse the one-time switch used by older Intel chips.
  let ui; try { ui = JSON.parse(W.localStorage.getItem(UI) || '{}'); } catch {}
  if (!ui || ui.q || ui.lited || new URLSearchParams(W.location.search).has('lite')) return;
  const name = renderer.gpuName || chipName(renderer);
  if ((softwareDesktop(name, W) || !W.navigator.webdriver && oldName(name)) && reopen('lite', W)) return new Promise(() => {});
}
