// S-Map 환경 컨트롤러: 시간대, 건물 투명화, 화질, F3 Zero-GC 성능 계측
import * as THREE from './three-ns.js';
import { registerCutaway } from './zero-hitch.js';
import { SkyProbe } from './sky-probe.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { presetSun, nightMoon, daySun } from './sun-pos.js';
import { createMoonDisc } from './moon-disc.js';
import { cloudSky, sunCloud } from './sky-clouds.js';

let TOD_PRESETS = [], SKY_FRAG = '';
export const setTodPresets = l => (TOD_PRESETS = Array.isArray(l) ? l : []);
export const setSkyFrag = s => { if (s) SKY_FRAG = s; };

// Label, pixel ratio cap, shadow size and sky probe face size.
const QUALITY = {
  high: ['고화질', 1.5, 2048, 128],
  med: ['중화질', 1.15, 1024, 128],
  low: ['저화질', .85, 1024, 128],
  ultra: ['최고화질', 2, 4096, 256],
  cinematic: ['시네마틱', 2, 4096, 512],
};
const QO = Object.keys(QUALITY);
const DAY_GAIN = 2.9, CLOUD_GAIN = 2.6;
// A camera opens up on a grey street until the sky turns pale. The whole sky lights
// the ground, so shade is soft but asphalt still shows. Estimates from photographs.
const GREY_FILL = 1.2, GREY_PROBE = .9, GREY_EXPOSURE = .22;
// Clear noon only: sunlight, sky fill and probe. The probe alone made every
// shaded wall blue. Light bounced between buildings is closer to neutral, so
// part of the fill moves to the hemisphere light. Matched by eye, not measured.
const CLEAR_SUN = 2.2, CLEAR_FILL = 1.06, CLEAR_PROBE = .56;
// That bounced light belongs between the buildings. Seen from above, roofs and
// open blocks only have the sky, so sun and shade separate. Matched by eye.
const HIGH_FILL = .87, HIGH_PROBE = .94;
// A low sun leaves whole streets in shade. The eye opens up for them, so their
// light is raised against the sky. Estimates, like the noon values above.
const LOW_GAIN = { morning: 2.8, sunset: 1.8 };
// The street is in shade by then, and what the evening sun still reaches (upper
// floors, gaps between blocks) stands out by several times. Estimate.
const EVENING_SUN = 2;
const G = {
  noon: [0, 2.46, 0xb8d9ff, 0, .64, .28, 0xa9bfd6, 0, 0, .08],
  sunset: [0xffb476, 2.65, 0xc3cce0, 0x8f7862, .9, .44, 0xb88989, .56, .004, .26],
  night: [0, .4, 0, 0, .62, .48],
};

// 2초마다 한 번. 프레임별 통계 정렬이나 추가 렌더 없이 부하가 계속될 때만 화질 단계를 낮춘다.
export function adaptiveDpr(renderer) {
  let slow = 0, fast = 0, base = 0;
  return {
    set(ratio, automatic) {
      slow = fast = 0; renderer.viewScale = 1;
      // An automatic downgrade can follow a separate device cap. Never
      // enlarge it or restore more than our own earlier reduction.
      const cap = automatic ? renderer.getPixelRatio() : Infinity;
      base = ratio > cap ? Math.min(base, ratio) : 0;
      if (ratio < cap) renderer.setPixelRatio(ratio);
    },
    sample(fps) {
      // The WebGPU renderer keeps the pace itself, by resolution (webgpu/light/tiers.js).
      if (renderer.ownsPace) return false;
      slow = fps > 0 && fps < 26 ? slow + 1 : 0;
      fast = fps >= 42 ? fast + 1 : 0;
      if (base && fast >= 5) { renderer.setPixelRatio(base); base = 0; }
      if (slow < 2) return false;
      slow = 0;
      const r = renderer.getPixelRatio();
      // Main-thread bound frames do not get faster with fewer pixels: keep the
      // resolution and let the caller lower the costlier settings instead.
      if (base || r <= .85 || globalThis.__game?.pacer?.cpuBound) return true;
      base = r;
      renderer.setPixelRatio(Math.max(.85, r * .85));
      return false;
    },
  };
}

// 하늘만 고정한다. 시민의 일과와 실제 날씨는 계속 진행하고, 해제하면 가장 최근 자동 요청을 반영한다.
export function skyLock(presets, current, apply, offline) {
  let resume = -1;
  return {
    get pinnedTod() { return resume < 0 ? '' : presets[current()].id; },
    pinTod(id) {
      const i = presets.findIndex(p => p.id === id);
      if (i >= 0 && offline()) {
        if (resume < 0) resume = current();
        if (current() !== i) apply(i);
      } else if (resume >= 0) {
        const prev = resume; resume = -1;
        if (current() !== prev) apply(prev);
      }
    },
    applyTod(i, automatic = false) {
      if (resume < 0) return apply(i);
      if (automatic && presets[i]) resume = i;
      return presets[current()];
    },
  };
}

export function createEnvironment({ renderer, scene, camera, sky, sun, sunDir, hemi, streamer, overviewMaterial, landmarks = null, onToast, here = null }) {
  const surfaces = streamer?.mats;
  registerCutaway([surfaces?.wall, surfaces?.glass, surfaces?.shop]);
  registerCutaway([streamer?.hlod?.mat], .25);
  let qTok = 0, todIndex = 0, cutaway = false, quality = 'high', envRT = null, disposed = false;
  const skyglow = { value: 0 }, hAmt = { value: .08 }, ovc = { value: 0 }, airK = { value: 0 }, airC = { value: scene.fog?.color }; // colour of rain, snow or fog air, and the layer height over its length
  const su = sky.material.uniforms;
  Object.assign(su, { uCitySkyglow: skyglow, uHa: hAmt, uOvc: ovc, uAir: airC, uAirK: airK });
  // Vite already folded the four cloud layers into the shared sky source.
  if (SKY_FRAG) {
    const src = sky.material.fragmentShader;
    const packed = typeof __PACKED_SKY__ !== 'undefined' && __PACKED_SKY__;
    sky.material.fragmentShader = (packed ? src : cloudSky(src))
      .replace('#include <tonemapping_fragment>', SKY_FRAG)
      // The sky fades into the air of rain, snow or fog, most at the horizon. Fog is mixed after tone mapping, so this is too.
      .replace('#include <colorspace_fragment>', m => m + '\nif(uAirK>0.)gl_FragColor.rgb=mix(gl_FragColor.rgb,linearToOutputTexel(vec4(uAir,1.)).rgb,1.-exp(-uAirK/max(direction.y,.02)));');
  }
  sky.material.needsUpdate = true;
  const defMieG = su.mieDirectionalG.value;
  const clearDensity = su.cloudDensity?.value ?? 0;

  const envScene = new THREE.Scene(), envSky = new Sky();
  envSky.scale.setScalar(10);
  // The reflection and visible sky sample the same moving sun and clouds.
  // Only the solar disc and the glow on the horizon differ in the probe.
  const esu = envSky.material.uniforms;
  Object.assign(esu, su, { showSunDisc: esu.showSunDisc, uCitySkyglow: { value: 0 } });
  if (SKY_FRAG) envSky.material.fragmentShader = sky.material.fragmentShader;
  const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x4e4c48, side: THREE.DoubleSide });
  const envGround = new THREE.Mesh(new THREE.PlaneGeometry(18, 18).rotateX(-Math.PI / 2), envGroundMat);
  envGround.position.y = -2;
  const envNightOp = { value: 0 };
  const envNightMat = new THREE.ShaderMaterial({
    uniforms: { uOp: envNightOp },
    vertexShader: 'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: 'uniform float uOp;varying vec3 vD;void main(){vec3 d=normalize(vD);float h=exp(-5.5*abs(d.y)),az=atan(d.z,d.x),w=pow(.5+.5*sin(az*5.+1.1)*cos(az*3.-.7),4.),c=pow(.5+.5*cos(az*7.-.4)*sin(az*2.+.9),5.);vec3 s=mix(vec3(.07,.12,.25),vec3(.24,.20,.26),h)+vec3(1.15,.68,.32)*w*h*.95+vec3(.38,.62,1.)*c*h*.55+vec3(.95,.78,.58)*pow(max(0.,1.-abs(d.y-.28)*4.5),3.)*(.35+.65*w)*.45;gl_FragColor=vec4(s,uOp);}',
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
  });
  const envNightDome = new THREE.Mesh(new THREE.SphereGeometry(4.2, 16, 12), envNightMat);
  envNightDome.visible = false;
  envScene.add(envSky, envGround, envNightDome);
  const moon = createMoonDisc(camera); scene.add(moon.mesh); // 밤하늘 달 원반(src/moon-disc.js)
  // 밤하늘 별(public/lib/star-sky.js, 처음 밤이 될 때 불러옴): 게임 시각과 위치의 실제 별자리, 도시 빛, 달빛, 구름 따라 보이는 별만
  let stars = null, starsP = null, starMod = null;
  // 밤 하늘 지평선 도시 빛(uCitySkyglow): 서울, 광역시 도심 1, 먼 산골 0 쪽으로(star-sky cityGlow, 자연 하늘 대비 100배면 1, 추정). 불러오기 전엔 1
  const glowAt = () => starMod && Number.isFinite(sunAt?.lat) ? Math.min(1, Math.max(0, Math.log10(1 + starMod.cityGlow(sunAt.lat, sunAt.lon)) / 2)) : 1;
  const starK = () => (1 - ocv) ** 2 * (1 - .7 * dsv);
  const starSet = (m = sunAt?.moon) => stars?.set(curP?.id === 'night' && m && Number.isFinite(sunAt?.lat) ? { at: m.at, lat: sunAt.lat, lon: sunAt.lon, moon: m, sunAlt: m.sunAlt, k: starK() } : null);
  function starLoad() {
    if (starsP || typeof document === 'undefined') return;
    starsP = Promise.all([import(/* @vite-ignore */ new URL('lib/star-sky.js', document.baseURI).href), fetch(new URL('data/stars-bsc5.json', document.baseURI)).then(r => r.json())])
      .then(([m, d]) => { if (disposed) return; starMod = m; if (skyglow.value === 1) skyglow.value = glowAt(); stars = m.createStarSky(THREE, d); scene.add(stars.points); starSet(); }).catch(() => {});
  }
  const probeSize = () => QUALITY[quality][3];
  const gl = renderer.isWebGLRenderer && renderer.getContext?.(), initialSky = scene.environment;
  let daylight, pmrem, restoring, resume, probeError;
  // A lost device can make createShader return null before the canvas event
  // arrives. Never use that cube, even if the driver returned a target.
  function releaseProbe() {
    if (!envRT) return;
    if (scene.environment === envRT.texture) scene.environment = initialSky;
    envRT.dispose(); envRT = null;
  }
  function loseProbe() {
    if (disposed || restoring) return;
    restoring = new Promise(resolve => { resume = resolve; });
    releaseProbe();
    pmrem?.dispose(); pmrem = null;
  }
  async function waitForSky() {
    if (gl && gl.isContextLost()) loseProbe();
    while (restoring) await restoring;
    if (probeError) throw probeError;
  }
  function refreshProbe() {
    if (disposed || restoring) return;
    if (gl && gl.isContextLost()) return loseProbe();
    daylight?.update(TOD_PRESETS[todIndex].id, ocv, dsv);
    releaseProbe(); // One reflection target at a time, including high quality.
    const source = pmrem ||= new SkyProbe(renderer);
    const { autoClear, autoClearColor, autoClearDepth, autoClearStencil } = renderer;
    const xr = renderer.xr?.enabled, background = envScene.background;
    let target;
    try {
      target = source.fromScene(envScene, 0, .1, 100, { size: probeSize() });
    } catch (e) {
      // Three can leave the renderer pointing at a cube face if a draw throws.
      Object.assign(renderer, { autoClear, autoClearColor, autoClearDepth, autoClearStencil });
      if (renderer.xr) renderer.xr.enabled = xr;
      envScene.background = background;
      if (source !== pmrem) return;
      if (gl && gl.isContextLost()) return loseProbe();
      throw e;
    }
    if (source !== pmrem || gl && gl.isContextLost()) {
      target.dispose();
      if (source === pmrem) loseProbe();
      return;
    }
    probeError = null; envRT = target;
    scene.environment = envRT.texture;
  }

  // Three registered its own restore listener first. Rebuild once with the
  // current weather and quality, even when the first bake never finished.
  function probeAgain() {
    if (!restoring || disposed || gl && gl.isContextLost()) return;
    const done = resume;
    restoring = resume = null;
    try {
      renderer.resetState?.();
      if (renderer.shadowMap) renderer.shadowMap.never = quality === 'low';
      refreshProbe();
    } catch (e) {
      // The tile workers may finish after the restore event. Surface the
      // error at the next boot barrier even if nobody was waiting yet.
      probeError = e;
      console.warn('Sky reflection recovery failed', e);
    } finally { done(); }
  }
  renderer.domElement?.addEventListener?.('webglcontextlost', loseProbe);
  renderer.domElement?.addEventListener?.('webglcontextrestored', probeAgain);

  const _fg = new THREE.Color(), _f2 = new THREE.Color();
  let lab;
  // After sunset the light runs on into the night preset, before sunrise out of
  // it. One at 8.6 degrees below the horizon, in the middle of nautical twilight:
  // until the end of civil twilight the sky outshines a lamp-lit road.
  let late = 0;
  const lateAt = alt => THREE.MathUtils.smoothstep(-alt, 1.5, 8.6);
  const balanced = p => p.id === 'noon' && !(import.meta.env?.DEV && lab?.before);
  const d2r = THREE.MathUtils.degToRad;
  // Afternoon into evening. The sunset preset takes over 1.2 hours before sunset (public/lib/sun-times.js sunPhase),
  // with the sun still 10 to 14 degrees up, and its light, haze and sky differ from the day by about a third: that
  // showed as a step (Seoul, 21 December, 16:05). It now starts out as the day (mate) and turns into itself while the
  // real sun goes down from 10 to 4 degrees; lit windows and shop glass follow later, from 6 degrees to the horizon,
  // because they only show once the daylight on the wall has dropped. Golden hour is commonly put below 6 degrees
  // (https://en.wikipedia.org/wiki/Golden_hour_(photography)); both ranges are estimates (추정). Picked by hand
  // with the sun above 15 degrees the preset is itself at once.
  let mate = null, soon = false, bk = [];
  const CC = { noon: .32, sunset: .42, night: .25, morning: .3 }, lerp = (a, b, k) => a + (b - a) * k;
  const fall = (alt, a, b) => THREE.MathUtils.smoothstep(-alt, -a, -b), hex = (a, b, k) => _fg.setHex(a).lerp(_f2.setHex(b), k).getHex();
  const lit = () => ({ sunCol: sun.color.clone(), hemiCol: hemi.color.clone(), gnd: hemi.groundColor.clone(), fog: scene.fog.color.clone(), sun: sun.intensity, hemi: hemi.intensity, env: scene.environmentIntensity, exp: renderer.toneMappingExposure });
  // Light of one preset under the real sun. The sky and fog numbers stay on p for applyTod.
  function tune(p0, ll, gh0) {
    const g = G[p0.id] || [];
    // 밤에는 오늘 20:12의 달(src/sun-pos.js nightMoon): 떠 있으면 달빛이 그 방향에서, 밝기는 달의 밝은 비율 따라(그믐 0.4, 보름 1)
    const rs = ll && (realSun(p0, ll[0], ll[1], gh0) || presetSun(p0.id, ll[0], ll[1], Date.now(), 90 - p0.phi)), mn = ll && p0.id === 'night' ? nightMoon(ll[0], ll[1], Date.now(), globalThis.__game?.clockH?.()) : null;
    const p = { ...p0, ...(rs ? { phi: rs.phi, theta: rs.theta, alt: rs.alt } : mn ? { ...skySun(mn), lightPhi: mn.lightPhi ?? p0.lightPhi, lightTheta: mn.theta ?? p0.theta, moonK: mn.k } : 0) };
    sunAt = { lat: ll?.[0], lon: ll?.[1], day: Math.floor((Date.now() + 9 * 36e5) / 864e5), real: !!(rs || mn), alt: rs?.alt, az: rs?.az, moon: mn };
    late = lowSun(p) && rs ? lateAt(rs.alt) : 0;
    const dark = late && TOD_PRESETS.find(q => q.nightFactor === 1), toDark = k => p[k] = (p[k] || 0) + (dark[k] - (p[k] || 0)) * late;
    // The sky numbers go along. Below the horizon the sky shader paints its own dome, so they change no picture, but the night begins where the dusk ends.
    if (dark) ['nightFactor', 'wallGlow', 'glassGlow', 'shopGlow', 'fogNear', 'fogFar', 'turbidity', 'rayleigh'].forEach(toDark);
    p.dark = late;
    const eve = dark ? late : +(p.nightFactor === 1);
    sunDir.setFromSphericalCoords(1, d2r(p.phi), d2r(p.theta));
    su.sunPosition.value.copy(sunDir);
    if (lowSun(p)) sunDir.setFromSphericalCoords(1, d2r(Math.min(88, p.phi)), d2r(p.theta));
    if (p.lightPhi !== undefined) sunDir.setFromSphericalCoords(1, d2r(p.lightPhi), d2r(p.lightTheta ?? p.theta));
    // The 0.5 degree solar disc jumps between texels in the 128 px probe.
    // Keep it on screen and let the directional light supply its reflection.
    // Preserve the night dome and the development panel's original noon view.
    if (esu.showSunDisc) esu.showSunDisc.value = +(p.id === 'night' || (p.id === 'noon' && !balanced(p0)));
    // Clouds thin out with the dusk, so the night does not begin with a different sky.
    p.cc = lerp(CC[p.id] ?? .4, CC.night, late); p.mie = dark ? lerp(g[8] || p.mie, dark.mie, late) : g[8] || p.mie;
    // Sunrise shares the warm horizon and blue vault of the evening.
    p.ha = (g[9] || (p.id === 'morning' ? G.sunset[9] : 0)) * (1 - late);
    skyglow.value = eve && eve * glowAt();
    envNightDome.visible = eve > 0;
    envNightOp.value = eve * .88;

    scene.environmentIntensity = g[5] || p.envInt;
    renderer.toneMappingExposure = g[7] || p.exposure;
    scene.fog.color.setHex(g[6] || p.fogColor);
    hemi.color.setHex(g[2] || p.hemiSky);
    hemi.groundColor.setHex(g[3] || p.hemiGround);
    hemi.intensity = g[4] || p.hemiInt;
    sun.color.setHex(g[0] || p.sunColor);
    sun.intensity = g[1] || p.sunInt;
    // Moonlight comes up after the dusk: the night preset takes over 45 minutes after sunset, with the sun 8 to 10
    // degrees below the horizon, and a full moon popped in at once there. From 10 degrees, full at 14 (range 추정).
    if (p.moonK) sun.intensity *= p.moonK;
    if (mn) sun.intensity *= THREE.MathUtils.smoothstep(-mn.sunAlt, 10, 14);
    // A low winter noon is warmer than a high summer one.
    if (p.id === 'noon') sun.color.setHex(0xffe6c6).lerp(_fg.setHex(p.sunColor), Math.min(1, Math.max(0, (60 - p.phi) / 45)));
    // 낮 그림자 대비: 하늘광,환경광이 햇빛의 절반 가까이라 건물 그림자가 거의 안 보였다(그늘/양지 선형 휘도 약 0.65).
    // 해가 높을 때(고도 15~40도 이상)만 주변광을 줄이고 햇빛,노출을 올려 맑은 날 서울처럼 그늘이 또렷하게(약 0.35).
    // 아침,노을은 해가 낮아 길 전체가 그늘이라 그대로 둔다(줄이면 거리가 검게 가라앉음).
    const dk = dkOf(p); dkNow = dk;
    const nf = p0.nightFactor || 0, lk = nf < .3 ? 1 + .6 * (1 - dk) : nf < .6 ? 1.35 : 1;
    hemi.intensity *= (1 - .45 * dk) * lk; scene.environmentIntensity *= (1 - .45 * dk) * lk;
    // Estimated diffuse sky fill for streets shaded by tall buildings. Fade
    // the morning lift as the sun rises, without amplifying glossy surfaces.
    if (p.id === 'morning') {
      hemi.color.setHex(0xf3f5ff);
      hemi.intensity *= 1 + .85 * (1 - dk);
    } else if (p.id === 'sunset') {
      hemi.intensity *= 1.38;
      // Sky light falls about tenfold over the last hour of sun. The eye follows most of it.
      const low = rs ? .6 + .4 * THREE.MathUtils.smoothstep(rs.alt, -1, 7) : 1;
      hemi.intensity *= low; scene.environmentIntensity *= low;
    }
    sun.intensity *= 1 + .1 * dk; renderer.toneMappingExposure *= 1 + .15 * dk;
    // Evening sun: cream at 9 degrees, orange at 1.
    if (p.id === 'sunset' && rs) sun.color.setHex(0xff8a48).lerp(_fg.setHex(0xffcf9c), THREE.MathUtils.smoothstep(rs.alt, 1, 9));
    // The sun itself is gone at the horizon, what follows is sky light.
    if (p.id === 'morning' && rs) sun.color.lerp(_fg.setHex(G.sunset[0]), 1 - THREE.MathUtils.smoothstep(rs.alt, 1, 8));
    if (lowSun(p) && rs) sun.intensity *= THREE.MathUtils.smoothstep(rs.alt, -.8, 2);
    if (dark) {
      const n = G.night, mix = (a, b) => a + (b - a) * late, tint = (c, hex) => c.lerp(_fg.setHex(hex), late);
      hemi.intensity = mix(hemi.intensity, n[4]); scene.environmentIntensity = mix(scene.environmentIntensity, n[5]);
      renderer.toneMappingExposure = mix(renderer.toneMappingExposure, dark.exposure);
      tint(hemi.color, dark.hemiSky); tint(hemi.groundColor, dark.hemiGround); tint(scene.fog.color, dark.fogColor);
      for (const k of ['groundFill', 'vegetationFill']) p[k] = _fg.setHex(dark[k]).multiplyScalar(late).getHex();
      p.facadeFill = dark.facadeFill * late;
    }
    return p;
  }
  function applyTod(idx, soft) {
    if (disposed) return TOD_PRESETS[todIndex];
    todIndex = ((idx % TOD_PRESETS.length) + TOD_PRESETS.length) % TOD_PRESETS.length;
    const p0 = TOD_PRESETS[todIndex], gh0 = globalThis.__game?.clockH?.();
    // 오늘 날짜와 플레이어 위치의 실제 해 방향 (src/sun-pos.js). 위치를 모르면 프리셋 값
    let ll = null; try { ll = here?.(); } catch { /* 아직 위치 없음 */ }
    const day = p0.id === 'sunset' && ll && gh0 > 12 && TOD_PRESETS.find(q => q.id === 'noon'), a = day && daySun(ll[0], ll[1], Date.now(), gh0, -90)?.alt;
    mate = a > 0 && a < 15 ? { p: tune(day, ll, gh0), B: lit(), k: fall(a, 10, 4), g: fall(a, 6, 0) } : null;
    const p = tune(p0, ll, gh0), mn = sunAt.moon;
    B = lit();
    if (mate) {
      const q = mate.p, k = p.eve = mate.k; p.lit = mate.g;
      for (const n of ['turbidity', 'rayleigh', 'mie', 'mieG', 'cc', 'ha', 'fogNear', 'fogFar']) p[n] = lerp(q[n], p[n], k);
      for (const n of ['nightFactor', 'wallGlow', 'glassGlow', 'shopGlow']) p[n] = lerp(q[n], p[n], mate.g);
      for (const n of ['fogColor', 'sunColor', 'envGround']) p[n] = hex(q[n], p[n], k);
      B.fog.copy(mate.B.fog).lerp(scene.fog.color, k);
    }
    soon = lowSun(p) && sunAt.alt < 10;
    if (!soft) bk = [sunAt.alt, late];
    if (su.cloudCoverage) su.cloudCoverage.value = p.cc;
    for (const [k, v] of [['turbidity', p.turbidity], ['rayleigh', p.rayleigh], ['mieCoefficient', p.mie], ['mieDirectionalG', p.mieG ?? defMieG]]) su[k].value = v;
    hAmt.value = p.ha;
    envGroundMat.color.setHex(p.envGround);
    scene.fog.near = p.fogNear; scene.fog.far = p.fogFar;
    // Night groundFill (world-static.json) stands for sky glow and stray city light on ground no lamp reaches. It is a
    // neutral dark grey, not moonlight blue: on night photographs of Seoul streets unlit asphalt has no blue cast.
    // Colour and level are estimates (추정) by eye; tests/night-street-light.mjs holds them.
    const gf = p.groundFill ?? 0;
    streamer?.setGroundFill?.(gf);
    overviewMaterial?.emissive.setHex(gf);
    const m = streamer?.mats;
    if (m) {
      const vf = p.vegetationFill ?? 0;
      for (const k of ['tree0', 'tree1', 'trunk']) m[k].emissive.setHex(vf);
      m.wall.emissiveIntensity = p.wallGlow; m.glass.emissiveIntensity = p.glassGlow; m.shop.emissiveIntensity = p.shopGlow;
      streamer.setSignGlow?.(p.shopGlow * 1.15);
    }
    curP = p; streamer?.setTod?.(p); landmarks?.setTod?.(p);
    moon.set(p0.id === 'night' ? mn : null, 1 - ocv);
    if (mn) starLoad(); starSet();
    Object.assign(B, { cc: su.cloudCoverage?.value ?? 0, tb: su.turbidity.value, rl: su.rayleigh.value });
    // 시간대가 바뀌면 날씨까지 반영한 하늘로 한 번만 굽는다. Between bakes (soft) only the numbers move.
    setOvercast(ocv, soft ? 1 : true);
    return p0;
  }
  // 날이 바뀌거나 위도, 경도가 0.3도(약 30 km) 넘게 바뀌면 해 방향을 다시 잡는다 (30초마다 확인)
  let sunAt = null, sunT = 0, curP = null;
  function sunCheck() {
    let ll; try { ll = here?.(); } catch { return; }
    if (!ll || !sunAt || !Number.isFinite(ll[0]) || !Number.isFinite(ll[1])) return;
    if (Math.floor((Date.now() + 9 * 36e5) / 864e5) !== sunAt.day || !Number.isFinite(sunAt.lat) || !Number.isFinite(sunAt.lon) || Math.abs(ll[0] - sunAt.lat) > .3 || Math.abs(ll[1] - sunAt.lon) > .3) applyTod(todIndex);
  }

  // 낮(정오 프리셋) 동안 3초마다 게임 시각의 실제 해로 방향만 옮김(src/sun-pos.js daySun): 오전엔 남동, 오후엔 남서에서 비추고 그림자가 돈다.
  //   0.3도 넘게 바뀔 때만 고치고, 빛 세기와 반사(환경맵)는 프리셋 값 그대로(다시 굽지 않음)
  let driftT = 0, dkNow = 0;
  // 해를 옮기는 프리셋과 고도 묶음. 낮은 10도까지: 노을로 넘어갈 때 실제 해는 사철 10.7~14.3도
  const driftRange = p => ({ noon: [10, 90], morning: [8, 35], sunset: [2, 90 - (p?.phi ?? 82)] })[p?.id];
  const lowSun = p => p?.id === 'sunset' || p?.id === 'morning';
  // Its own morning or evening follows the real sun.
  function realSun(p, lat, lon, h) {
    const R = driftRange(p); if (!R || !(h >= 0)) return null;
    const own = lowSun(p) && (p.id === 'sunset') === (h > 12), s = daySun(lat, lon, Date.now(), h, own ? -90 : R[0], own ? 35 : R[1]);
    return s && s.alt < -11 ? null : s;
  }
  // The sky keeps the real sun below the horizon, so dusk fades and dawn grows.
  const skySun = m => ({ phi: 90 - Math.min(-4, Math.max(-18, m.sunAlt)), theta: 180 - m.sunAz });
  const skyAt = q => { su.sunPosition.value.setFromSphericalCoords(1, d2r(q.phi), d2r(q.theta)); };
  // 그림자 대비(해 고도 15~40도에서 0~1, 밤 0)
  const dkOf = p => (1 - (p.nightFactor || 0)) * Math.min(1, Math.max(0, (90 - (p.lightPhi ?? p.phi) - 15) / 25));
  function sunDrift(dt, faced) {
    if ((driftT += dt) < (soon ? 1 : 3)) return; driftT = 0; // dusk and dawn change fast: every second, a tenth of a degree
    // 밤: 게임 시각의 달(nightMoon h). 뜨고 지는 때만 프리셋을 다시 깔고(밝기가 바뀜), 떠 있는 동안은 달빛 방향만 옮김
    if (!disposed && curP?.id === 'night' && sunAt?.moon && Number.isFinite(sunAt.lat)) {
      const gh = globalThis.__game?.clockH?.(); if (!(gh >= 0)) return;
      const m = nightMoon(sunAt.lat, sunAt.lon, Date.now(), gh); if (!m) return; starSet(m); skyAt(skySun(m)); // 별은 3초마다 게임 시각으로 돎
      if (m.up !== sunAt.moon.up) { applyTod(todIndex); return; }
      if (m.sunAlt > -14.3 && Math.abs(m.sunAlt - sunAt.moon.sunAlt) > .3) { applyTod(todIndex, 1); return; }
      if (m.up && (Math.abs(m.lightPhi - (sunAt.moon.lightPhi ?? 0)) >= .3 || Math.abs(m.theta - (sunAt.moon.theta ?? 0)) >= .3)) { sunAt.moon = m; sunDir.setFromSphericalCoords(1, d2r(m.lightPhi), d2r(m.theta)); moon.set(m, 1 - ocv); }
      return;
    }
    const dp = TOD_PRESETS[todIndex]?.id === curP?.id ? TOD_PRESETS[todIndex] : null;
    if (disposed || !driftRange(dp) || !sunAt?.real || curP.lightPhi !== undefined) return;
    const gh = globalThis.__game?.clockH?.(); if (!(gh >= 0)) return;
    const s = realSun(dp, sunAt.lat, sunAt.lon, gh); if (!s || (Math.abs(s.alt - (sunAt.alt ?? 0)) < (soon ? .1 : .3) && Math.abs((((s.az - (sunAt.az ?? 0)) % 360) + 540) % 360 - 180) < .3)) return;
    // The sky light is rebuilt in one go (a cube of the sky and its blur, about 50 draws). Not in a frame that also drew a reflection face.
    const anew = (Math.abs(dkOf({ ...curP, phi: s.phi }) - dkNow) > .1 || (lowSun(curP) && (Math.abs(lateAt(s.alt) - bk[1]) > .08 || s.alt < 8 && s.alt > -1 && Math.abs(s.alt - (bk[0] ?? 9)) > (s.alt < 2.2 ? .5 : 1.5))));
    if (anew && faced) { driftT = 3; return; }
    sunAt.alt = s.alt; sunAt.az = s.az; sunAt.h = gh; soon = lowSun(curP) && s.alt < 10;
    // 해 고도가 바뀌어 그림자 대비가 0.1 넘게 달라지면(겨울 오후 해가 낮아짐) 프리셋을 그 시각 해로 다시 깔아 빛 세기도 맞춤(가끔, 환경맵도 다시 구움)
    if (anew) { applyTod(todIndex); return; }
    // The reflection probe is baked on the steps above. In between, the light follows the sun without a bake.
    if (soon) { applyTod(todIndex, 1); return; }
    sunDir.setFromSphericalCoords(1, d2r(Math.min(88, s.phi)), d2r(s.theta)); skyAt(s);
  }
  let B = null, ocv = 0, envO = 0, dsv = 0, dsy = false, envD = 0;
  // The sky probe already contributes blue light. Use a slightly warm fill for
  // light returned by sunlit walls, and warm pavement bounce at noon. Clouds soften the remaining direct
  // shadow. Tints and strength are visual estimates, not measured irradiance.
  let direct = 0, fill = 0, shade = 0, high = 0;
  function light(o, d) {
    // Interpolate the estimated light gain before applying weather. The visible sky
    // and the exposure used by interiors stay on their original scale.
    const noon = balanced(curP);
    const gain = noon ? DAY_GAIN + (CLOUD_GAIN - DAY_GAIN) * o : 1 + ((LOW_GAIN[curP.id] || 1) - 1) * (1 - late);
    const clear = noon ? 1 - o : 0, above = high * clear;
    // The HDR street pass returns light from nearby walls. Leave room for
    // that local bounce in the sky fill. It fades with cloud and altitude.
    const local = quality === 'cinematic' ? clear * (1 - high) : 0;
    sun.intensity = B.sun * (1 - .8 * o) * (1 - .35 * d) * gain * (1 + (CLEAR_SUN - 1) * clear) * (curP.id === 'sunset' ? EVENING_SUN : 1);
    hemi.intensity = B.hemi * (1 + (noon ? GREY_FILL : .5) * o) * gain * (1 + (CLEAR_FILL - 1) * (clear - local)) * (1 + (HIGH_FILL - 1) * above);
    scene.environmentIntensity = B.env * (1 + (noon ? GREY_PROBE : .6) * o) * gain * (1 + (CLEAR_PROBE - 1) * clear) * (1 + (HIGH_PROBE - 1) * above); renderer.toneMappingExposure = B.exp * (1 + (noon ? GREY_EXPOSURE : -.12) * o);
    if (noon) {
      // Low sun: the street lies in shade, so its fill is the blue sky (estimate).
      hemi.color.setHex(0xfff1df).lerp(_fg.setHex(G.noon[2]), .6 * (1 - dkNow)).lerp(_fg.setHex(0xf4f5f6), o);
      if (local) hemi.color.lerp(_fg.setHex(0xc7deff), local * .68);
      hemi.groundColor.setHex(0xad9e8d);
      sun.color.copy(B.sunCol).lerp(_fg.setHex(0xf2f5fa), .85 * o); // cloud light has no warm sun in it
    }
    sun.shadow.intensity = noon ? .94 - .58 * o * o : 1;
    if (import.meta.env?.DEV) lab?.apply(sun, hemi, scene, renderer, G[curP.id]?.[0] || curP.sunColor);
    if (!noon && !mate) shade = 0;
  }
  function applyLighting(o, d) {
    const m = mate;
    if (m) {
      // The day's light first, then the evening's, mixed by the height of the sun.
      const P = curP, b = B, k = m.k; curP = m.p; B = m.B; light(o, d);
      const a = lit(), s = sun.shadow.intensity; curP = P; B = b; light(o, d);
      sun.color.copy(a.sunCol).lerp(b.sunCol, k); hemi.color.copy(a.hemiCol).lerp(b.hemiCol, k); hemi.groundColor.copy(a.gnd).lerp(b.gnd, k);
      sun.intensity = lerp(a.sun, sun.intensity, k); hemi.intensity = lerp(a.hemi, hemi.intensity, k); sun.shadow.intensity = lerp(s, sun.shadow.intensity, k);
      scene.environmentIntensity = lerp(a.env, scene.environmentIntensity, k); renderer.toneMappingExposure = lerp(a.exp, renderer.toneMappingExposure, k);
    } else light(o, d);
    direct = sun.intensity; fill = hemi.intensity;
    cloudShade();
  }
  // A moving cloud takes the direct sun and gives part of it back as diffuse light from the whole sky. Uniform overcast
  // already accounts for this in applyLighting. Everything that sets the light anew ends here: a climb through
  // 30 to 180 m does so many times a second, and each of those frames flashed in full sun.
  // Shadows fade because the sun is weak against the sky, not because they let sunlight through: opened to .7 they
  // put a fifth of the sun into building shade, and a street wholly in shade read as sunlit with no cast shadow.
  // Under a cumulus the direct beam nearly goes and the cloud scatters part of it down as diffuse light: open ground
  // keeps a third to a half of its light and shade gets a little brighter. Both factors are estimates (추정).
  function cloudShade() {
    sun.intensity = direct * (1 - .9 * shade);
    hemi.intensity = fill + .18 * shade * direct * sunDir.y;
  }

  // Height of the camera above the ground, every frame.
  function setAltitude(h) {
    const k = THREE.MathUtils.smoothstep(h, 30, 180);
    if (!B || disposed || k === high || (Math.abs(k - high) < .01 && k > 0 && k < 1)) return;
    high = k;
    if (balanced(curP) || mate) applyLighting(ocv, dsv);
  }

  // 비,눈 오는 날 흐린 하늘: 구름 덮개,탁도를 올리고 햇빛을 줄이고 하늘 채움광을 늘려 그림자를 지우고, 안개를 같은 밝기의 회색으로.
  // 반사(환경맵)도 회색 하늘로 다시 굽는다(젖은 도로가 맑은 하늘을 비추지 않게). 값은 applyTod가 잡은 기준(B)에서만 계산해 누적되지 않는다.
  // 먼지 하늘(d 0~1, weather.dust; y 황사면 참): 하늘 탁도를 올리고 햇빛을 줄이고 안개를 회갈색(황사는 누런 흙빛)으로 (추정: 색은 사진 어림)
  function setOvercast(o, force = false, d = dsv, y = dsy, air = airK.value) {
    airK.value = air || 0;
    o = Math.min(1, Math.max(0, +o || 0)); d = Math.min(1, Math.max(0, +d || 0)); y = !!y;
    const same = (a, b) => Math.abs(a - b) < 2e-3 && (a !== 0 || b === 0);
    if (!B || disposed || (!force && same(o, ocv) && same(d, dsv) && y === dsy)) return;
    ocv = o; ovc.value = o; dsv = d; dsy = y; if (moon.on) moon.set(sunAt?.moon, 1 - o); stars?.setK(starK()); /* 구름이 덮으면 달도 흐려짐 */
    const mx = (a, b) => a + (b - a) * o;
    if (su.cloudCoverage) su.cloudCoverage.value = mx(B.cc, .93);
    if (su.cloudDensity) su.cloudDensity.value = mx(clearDensity, .9);
    su.turbidity.value = Math.min(20, mx(B.tb, 12) + 8 * d); su.rayleigh.value = mx(B.rl, .6) * (1 - .5 * d);
    applyLighting(o, d);
    streamer?.setSkyCover?.(o); // 유리와 물이 비추는 하늘색도 흐린 하늘을 따라가게
    const l = B.fog.r * .3 + B.fog.g * .59 + B.fog.b * .11;
    scene.fog.color.copy(B.fog).lerp(_fg.setRGB(l * .965, l * .992, l * 1.045), (air ? .92 : .75) * o);
    if (d > 0) scene.fog.color.lerp(y ? _fg.setRGB(l * 1.2, l * 1.02, l * .68) : _fg.setRGB(l * 1.05, l, l * .9), .6 * d);
    if (force === true || Math.abs(o - envO) > .2 || ((o === 0 || o === 1) && o !== envO) || Math.abs(d - envD) > .2 || (d === 0 && envD !== 0)) {
      envO = o; envD = d; refreshProbe();
    }
  }

  function cycleTod() { const p = applyTod(todIndex + 1); onToast?.(p.label); return p; }

  function toggleCutaway(force) {
    cutaway = force != null ? !!force : !cutaway;
    const m = streamer?.mats;
    if (m) for (const [mat, op] of [[m.wall, .34], [m.glass, .34], [m.shop, .34], [streamer.hlod?.mat, .25]]) {
      if (!mat) continue;
      if (mat.transparent !== cutaway) { mat.transparent = cutaway; mat.needsUpdate = true; }
      mat.opacity = cutaway ? op : 1; mat.depthWrite = !cutaway;
    }
    streamer?.setWallCutaway?.(cutaway);
    landmarks?.setCutaway?.(cutaway);
    onToast?.(cutaway ? '🔍 S-Map 투명화 ON (도로,구조 투시)' : '🏢 S-Map 투명화 OFF');
    return cutaway;
  }

  const dpr = adaptiveDpr(renderer);
  // now: nothing has been drawn yet (src/main.js while loading). Then the new lights apply at once: preparing them first kept the old
  // ones on while the new shaders were made, and everything else made in that time was built for the old ones too, never to be drawn.
  function setQuality(level, automatic = false, now = false) {
    const previous = quality;
    const q = quality = QO.includes(level) ? level : 'high';
    if (B && !disposed && (previous === 'cinematic') !== (q === 'cinematic') && balanced(curP)) applyLighting(ocv, dsv);
    const [, cap, sm] = QUALITY[q];
    dpr.set(Math.min(window.devicePixelRatio || 1, globalThis.__koopLite?.cap?.() || cap), automatic);
    // 그림자를 켜고 끄면 모든 재질의 셰이더가 바뀐다. 바뀐 셰이더를 먼저 비동기로 컴파일한 뒤 적용해 한 프레임에 수십 개를 컴파일하는 멈춤을 막는다.
    renderer.shadowMap.never = q === 'low'; // src/zero-hitch.js warms one shadow variant only
    const sh = q !== 'low', tok = ++qTok, sw = v => { renderer.shadowMap.enabled = sun.castShadow = v; }, go = () => {
      if (tok !== qTok) return; sw(sh);
      if (sun.shadow.mapSize.width !== sm) { sun.shadow.mapSize.set(sm, sm); sun.shadow.map?.dispose(); sun.shadow.map = null; }
      if (envRT && !disposed && envRT.width !== probeSize()) refreshProbe();
      streamer?.setQuality(q === 'cinematic' ? 'ultra' : q);
    };
    if (camera && !now && sh !== renderer.shadowMap.enabled) { let p; sw(sh); try { p = renderer.compileAsync(scene, camera); } catch (e) {} sw(!sh); Promise.resolve(p).catch(() => {}).then(go); } else go();
    return q;
  }
  const cycleQuality = (levels = QO) => { const q = setQuality(levels[(levels.indexOf(quality) + 1) % levels.length]); onToast?.(`⚙️ 화질: ${QUALITY[q][0]}`); return q; };

  const BUF = 120, fts = new Float32Array(BUF), srt = new Float32Array(BUF), hudEl = document.getElementById('perf');
  let ftIdx = 0, ftCount = 0, perfVis = false, lastHud = 0;
  const P = { fps: 0, frameMs: 0, avgMs: 0, p95: 0, p99: 0, p99ms: 0, calls: 0, tris: 0, triangles: 0, geometries: 0, textures: 0, heapMB: 0, quality: 'high', tod: 'noon', cutaway: false, chunks: null };

  const togglePerf = () => ((perfVis = !perfVis), hudEl && (hudEl.style.display = perfVis ? 'block' : 'none'), perfVis);

  function computePct() {
    const n = ftCount; if (!n) return;
    let sum = 0; for (let i = 0; i < n; i++) sum += (srt[i] = fts[i]);
    srt.subarray(0, n).sort();
    const r = v => +v.toFixed(1), avg = sum / n, a = r(avg), p95 = r(srt[Math.min(n - 1, n * .95 | 0)]), p99 = r(srt[Math.min(n - 1, n * .99 | 0)]);
    Object.assign(P, { fps: avg > 0 ? Math.round(1e3 / avg) : 0, frameMs: a, avgMs: a, p95, p99, p99ms: p99 });
  }

  function refreshPerf() {
    const info = renderer.info.render, mem = renderer.info.memory;
    Object.assign(P, {
      calls: info.drawCalls ?? info.calls, tris: info.triangles, triangles: info.triangles, geometries: mem.geometries, textures: mem.textures,
      heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0,
      quality, tod: TOD_PRESETS[todIndex].id, cutaway, chunks: streamer ? streamer.stats() : null,
    });
    if (ftCount > 0) computePct();
    return P;
  }

  function recordFrame(dt) {
    // 구름은 천천히 흘려 보내고 반사맵은 다음 날씨 변화 때만 같은 시각으로 굽는다.
    su.time.value += .15 * Math.min(dt, .16);
    if (curP && (balanced(curP) || mate)) {
      const cover = sunCloud(su) * (1 - ocv) * (mate ? 1 - mate.k : 1);
      shade += (cover - shade) * Math.min(.16, dt * 1.6); // after a stall it carries on, it does not jump
      cloudShade();
    }
    fts[ftIdx] = dt * 1e3; ftIdx = (ftIdx + 1) % BUF; if (ftCount < BUF) ftCount++;
    if ((sunT += dt) > (sunAt && sunAt.lat == null ? 2 : 30)) { sunT = 0; sunCheck(); } const faced = globalThis.__koopFaced; globalThis.__koopFaced = false; sunDrift(dt, faced); moon.frame(camera); stars?.frame(camera, (renderer.getPixelRatio?.() || 1) * (renderer.viewScale || 1)); // 시작 때 위치가 아직 없으면 2초마다
    const now = performance.now(); if (now - lastHud < 350) return;
    lastHud = now;
    if (perfVis && hudEl) {
      refreshPerf();
      const cs = P.chunks, zh = cs?.zeroHitch;
      hudEl.innerHTML = `<b>⚡ PERF (F3)</b>, ${QUALITY[P.quality][0]}, ${P.tod}<br>FPS: <b>${P.fps}</b> (p95 ${P.p95}, p99 ${P.p99} ms)<br>Draw Calls: <b>${P.calls}</b> / 220 (목표 ≤120), Tris: ${(P.triangles / 1e3).toFixed(0)}k<br>`
        + (cs ? `Chunks: N:${cs.near} M:${cs.mid} / ${cs.totalChunks} (Q:${cs.queued}, C:${cs.commitQueueLen ?? 0}${zh ? ` ${zh.lastCommitMs}ms` : ''})<br>DEM: ${cs.terrainLoaded ?? 0}/${cs.terrainTotal ?? 0}, Streamed: ${(cs.bytesFetched / 1024).toFixed(0)} KB, HLOD: ${cs.hlodBlocks}<br>` : '')
        + `VRAM: geo=${P.geometries} tex=${P.textures}` + (P.heapMB ? `, Heap: ${P.heapMB} MB` : '');
    }
  }

  function dispose() {
    if (disposed) return; disposed = true;
    if (import.meta.env?.DEV) lab?.dispose();
    if (envRT) { if (scene.environment === envRT.texture) scene.environment = null; envRT.dispose(); envRT = null; }
    renderer.domElement?.removeEventListener?.('webglcontextlost', loseProbe);
    renderer.domElement?.removeEventListener?.('webglcontextrestored', probeAgain);
    resume?.(); restoring = resume = probeError = null;
    pmrem?.dispose(); scene.remove(moon.mesh); moon.dispose(); if (stars) { scene.remove(stars.points); stars.dispose(); }
    envScene.traverse(o => { o.geometry?.dispose?.(); o.material?.dispose?.(); });
  }

  applyTod(0);
  const lock = skyLock(TOD_PRESETS, () => todIndex, applyTod, () => globalThis.__game?.online?.status().state === 'offline');
  if (import.meta.env?.DEV && new URLSearchParams(location.search).get('lighting') === '1') {
    import('./dev/lighting-panel.js').then(({ lightingPanel }) => {
      if (disposed) return;
      lab = lightingPanel(lock, sun.shadow.radius, rebake => {
        // Preserve the clock, camera and the current sun direction across A/B.
        if (rebake && curP.id === 'noon') {
          envSky.material.uniforms.showSunDisc.value = +lab.before;
          if (lab.before) {
            hemi.color.setHex(G.noon[2]);
            hemi.groundColor.setHex(curP.hemiGround);
          }
          refreshProbe();
        }
        applyLighting(ocv, dsv);
      });
    });
  }
  return {
    waitForSky,
    syncTime(id) { return applyTod(TOD_PRESETS.findIndex(p => p.id === id)); },
    applyTod: (...args) => globalThis.__game?.online?.hour == null ? lock.applyTod(...args) : TOD_PRESETS[todIndex],
    pinTod: lock.pinTod, get pinnedTod() { return lock.pinnedTod; },
    cycleTod() {
      if (globalThis.__game?.online?.hour == null) return cycleTod();
      onToast?.('함께하기에서는 한국 시간과 같은 속도로 흘러요');
      return TOD_PRESETS[todIndex];
    },
    get dark() { return late; },
    setOvercast, setAltitude, toggleCutaway, setQuality, cycleQuality, togglePerf, recordFrame, dispose,
    get sunShade() { return shade; }, get sunAt() { return sunAt; },
    setDaylight(dome) {
      if (disposed) return;
      if (daylight) envScene.remove(daylight.mesh);
      daylight = dome;
      if (dome) envScene.add(dome.mesh);
      refreshProbe();
    },
    sampleFps: dpr.sample, get quality() { return quality; },
    syncLandmarks: () => { landmarks?.setTod?.(curP || TOD_PRESETS[todIndex]); landmarks?.setCutaway?.(cutaway); },
    get tod() { return TOD_PRESETS[todIndex].id; },
    get sun() { return sunAt; }, get stars() { return stars?.info ?? null; }, get skyglow() { return skyglow.value; },
    get fogNear() { return TOD_PRESETS[todIndex].fogNear; },
    get fogFar() {
      const far = TOD_PRESETS[todIndex].fogFar;
      return import.meta.env?.DEV && lab ? far * lab.distance : far;
    },
    get perf() { return refreshPerf(); },
    get cutaway() { return cutaway; },
  };
}
