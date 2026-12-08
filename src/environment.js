// S-Map 영감 환경 컨트롤러: 시간대(아침·정오·노을·야경) · 건물 투명화(Cutaway) · 화질(저/중/고) · F3 Zero-GC 성능 계측
import * as THREE from './three-ns.js';

// R10 극사실 색감 최종 캘리브레이션 (ACES Filmic: three는 노출/0.6 배율 → exposure 0.6 = 기준 1.0)
// g = Sky mieDirectionalG(태양 주변 미 산란 헤일로), cloud = Sky 운량, vis = 원경 연무 시정 배율(main.js 고도 보정 거리 × vis),
// haze = 원경 연무(대기 원근) 목표색 — 남산(263m) 서북향 헤드리스 렌더에서 Sky 지평선 휘도와 원경 지형 휘도를 실측해 맞춤
//   (정오 247/229 · 노을 142,125,122 ↔ 147,119,109 · 야간 스카이글로 ↔ 연무, 스카이라인이 하늘과 띠 없이 녹아듦).
//   fogColor 원값은 zones.js 캠퍼스 야간 키·weather.js 미세먼지 lerp 기준이므로 렌더 직전 (haze−fogColor)만 더하고 직후 뺀다.
// glow = 야간 지평선 광공해 스카이글로(나트륨·LED 혼합 주황 회갈색, Sky 셰이더 선형 휘도 가산),
// moon = 야간 방향광(월광) 천정각/방위각 — 태양이 지평선 아래(phi 98°)일 때 지면 아래에서 비추던 역광 그림자 제거.
const TOD_PRESETS = [
  {
    id: 'noon', label: '☀️ 정오 (맑은 서울)',
    phi: 50, theta: 195, exposure: 0.60,
    turbidity: 4.2, rayleigh: 1.25, mie: 0.0045, g: 0.8, cloud: 0.32,
    fogColor: 0xb7c7d6, haze: 0xe0e8f0, vis: 1,
    hemiSky: 0xd4e6ff, hemiGround: 0x8a8478, hemiInt: 1.45,
    sunColor: 0xfff3de, sunInt: 3.25,
    wallGlow: 0.0, glassGlow: 0.06, shopGlow: 0.05,
  },
  {
    id: 'sunset', label: '🌇 노을 (한강 골든아워)',
    phi: 87, theta: 255, exposure: 0.52,
    turbidity: 10, rayleigh: 3.2, mie: 0.008, g: 0.9, cloud: 0.42,
    fogColor: 0xd49c7a, haze: 0xb28f80, vis: 0.82,
    hemiSky: 0xffb98a, hemiGround: 0x624d52, hemiInt: 1.1,
    sunColor: 0xff9248, sunInt: 2.45,
    wallGlow: 0.35, glassGlow: 0.25, shopGlow: 0.55,
  },
  {
    id: 'night', label: '🌃 야경 (서울의 밤)',
    phi: 98, theta: 280, exposure: 0.42, moon: [52, 150],
    turbidity: 2.2, rayleigh: 0.5, mie: 0.0025, g: 0.76, cloud: 0.25,
    fogColor: 0x0b1220, haze: 0x2a252c, vis: 1.25, glow: [0.18, 0.13, 0.12],
    hemiSky: 0x2b3550, hemiGround: 0x1c1814, hemiInt: 0.7,
    sunColor: 0x8fa8d8, sunInt: 0.35,
    wallGlow: 0.95, glassGlow: 0.72, shopGlow: 1.15,
  },
  {
    id: 'morning', label: '🌅 아침 (출근길 서울)',
    phi: 74, theta: 105, exposure: 0.56,
    turbidity: 5.5, rayleigh: 1.9, mie: 0.006, g: 0.82, cloud: 0.3,
    fogColor: 0xc7d2de, vis: 0.75,
    hemiSky: 0xffe4cc, hemiGround: 0x767066, hemiInt: 1.3,
    sunColor: 0xffdfb8, sunInt: 2.85,
    wallGlow: 0.05, glassGlow: 0.1, shopGlow: 0.15,
  },
];

const QUALITY_ORDER = ['high', 'med', 'low'];
const QUALITY_LABEL = { high: '고화질', med: '중화질', low: '저화질' };

export function createEnvironment({ renderer, scene, sky, sun, sunDir, hemi, streamer, landmarks = null, onToast }) {
  let todIndex = 0;
  let cutaway = false;
  let qualityIdx = 0;

  const hazeD = new THREE.Color(), fogBeforeRender = new THREE.Color();
  const glowU = { value: new THREE.Vector3() };
  function render(camera) {
    const color = scene.fog.color;
    fogBeforeRender.copy(color);
    color.add(hazeD);
    try {
      renderer.render(scene, camera);
    } finally {
      color.copy(fogBeforeRender);
    }
  }
  sky.material.onBeforeCompile = (s) => {
    s.uniforms.uGlow = glowU;
    s.fragmentShader = 'uniform vec3 uGlow;\n' + s.fragmentShader.replace('#include <tonemapping_fragment>',
      'gl_FragColor.rgb+=uGlow*exp(-9.*abs(direction.y));\n#include <tonemapping_fragment>');
  };
  sky.material.needsUpdate = true;

  function applyTod(idx) {
    todIndex = ((idx % TOD_PRESETS.length) + TOD_PRESETS.length) % TOD_PRESETS.length;
    const p = TOD_PRESETS[todIndex], rad = THREE.MathUtils.degToRad;
    sunDir.setFromSphericalCoords(1, rad(p.phi), rad(p.theta));
    const su = sky.material.uniforms;
    su.sunPosition.value.copy(sunDir);
    if (p.moon) sunDir.setFromSphericalCoords(1, rad(p.moon[0]), rad(p.moon[1]));
    su.turbidity.value = p.turbidity;
    su.rayleigh.value = p.rayleigh;
    su.mieCoefficient.value = p.mie;
    su.mieDirectionalG.value = p.g;
    su.cloudCoverage.value = p.cloud;
    glowU.value.fromArray(p.glow || [0, 0, 0]);

    renderer.toneMappingExposure = p.exposure;
    scene.fog.color.setHex(p.fogColor);
    hazeD.setHex(p.haze ?? p.fogColor).sub(scene.fog.color);
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemiInt;
    sun.color.setHex(p.sunColor);
    sun.intensity = p.sunInt;

    if (streamer?.mats) {
      streamer.mats.wall.emissiveIntensity = p.wallGlow;
      streamer.mats.glass.emissiveIntensity = p.glassGlow;
      streamer.mats.shop.emissiveIntensity = p.shopGlow;
      streamer.setSignGlow?.(p.shopGlow * 1.15);
    }
    landmarks?.setTod?.(p);
    return p;
  }

  function cycleTod() {
    const p = applyTod(todIndex + 1);
    onToast?.(p.label);
    return p;
  }

  // S-Map 영감 건물 투명화 (Cutaway X-ray): 부팅 시 반투명 셰이더 변형을 사전 예열해 needsUpdate 시 0-히치 반투명 전환
  function toggleCutaway(force) {
    cutaway = force != null ? !!force : !cutaway;
    const m = streamer?.mats;
    if (m) {
      for (const k of ['wall', 'glass', 'shop']) {
        const mat = m[k];
        if (!mat) continue;
        if (mat.transparent !== cutaway) {
          mat.transparent = cutaway;
          mat.needsUpdate = true;
        }
        mat.opacity = cutaway ? 0.34 : 1.0;
        mat.depthWrite = !cutaway;
      }
      if (streamer.hlod?.mat) {
        const hm = streamer.hlod.mat;
        if (hm.transparent !== cutaway) {
          hm.transparent = cutaway;
          hm.needsUpdate = true;
        }
        hm.opacity = cutaway ? 0.25 : 1.0;
        hm.depthWrite = !cutaway;
      }
    }
    landmarks?.setCutaway?.(cutaway);
    onToast?.(cutaway ? '🔍 S-Map 투명화 ON (도로·구조 투시)' : '🏢 S-Map 투명화 OFF');
    return cutaway;
  }

  // S-Map 3단계 화질 프리셋 + DPR 스케일링
  function setQuality(level) {
    const idx = QUALITY_ORDER.indexOf(level);
    qualityIdx = idx >= 0 ? idx : 0;
    const q = QUALITY_ORDER[qualityIdx];
    const dprCap = q === 'high' ? 1.5 : q === 'med' ? 1.15 : 0.85;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, dprCap));
    renderer.shadowMap.enabled = q !== 'low';
    sun.castShadow = q !== 'low';
    const sm = q === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.width !== sm) {
      sun.shadow.mapSize.set(sm, sm);
      sun.shadow.map?.dispose();
      sun.shadow.map = null;
    }
    streamer?.setQuality(q);
    return q;
  }

  function cycleQuality() {
    const q = setQuality(QUALITY_ORDER[(qualityIdx + 1) % QUALITY_ORDER.length]);
    onToast?.(`⚙️ 화질: ${QUALITY_LABEL[q]}`);
    return q;
  }

  // ── F3 실시간 Zero-GC 성능 HUD & p95/p99 텔레메트리 ─────────
  const BUF_LEN = 120;
  const frameTimes = new Float32Array(BUF_LEN);
  const sortScratch = new Float32Array(BUF_LEN);
  let ftIdx = 0, ftCount = 0;
  let hudEl = document.getElementById('perf');
  let perfVisible = false;
  let lastHudPaint = 0;
  const latestPerf = {
    fps: 0, frameMs: 0, avgMs: 0, p95: 0, p99: 0, p99ms: 0,
    calls: 0, tris: 0, triangles: 0, geometries: 0, textures: 0, heapMB: 0,
    quality: 'high', tod: 'noon', cutaway: false, chunks: null,
  };

  function togglePerf() {
    perfVisible = !perfVisible;
    if (hudEl) hudEl.style.display = perfVisible ? 'block' : 'none';
    return perfVisible;
  }

  function computePercentiles() {
    const n = ftCount;
    if (n === 0) return;
    let sum = 0;
    for (let i = 0; i < n; i++) {
      const v = frameTimes[i];
      sortScratch[i] = v;
      sum += v;
    }
    // Zero-GC 제자리 삽입 정렬 (n <= 120, < 0.01ms)
    for (let i = 1; i < n; i++) {
      const x = sortScratch[i];
      let j = i - 1;
      while (j >= 0 && sortScratch[j] > x) {
        sortScratch[j + 1] = sortScratch[j];
        j--;
      }
      sortScratch[j + 1] = x;
    }
    const avgMs = sum / n;
    const p95 = sortScratch[Math.min(n - 1, Math.floor(n * 0.95))];
    const p99 = sortScratch[Math.min(n - 1, Math.floor(n * 0.99))];
    latestPerf.fps = avgMs > 0 ? Math.round(1000 / avgMs) : 0;
    latestPerf.frameMs = +avgMs.toFixed(1);
    latestPerf.avgMs = +avgMs.toFixed(1);
    latestPerf.p95 = +p95.toFixed(1);
    latestPerf.p99 = +p99.toFixed(1);
    latestPerf.p99ms = +p99.toFixed(1);
  }

  function refreshLiveTelemetry() {
    const info = renderer.info.render;
    const mem = renderer.info.memory;
    latestPerf.calls = info.calls;
    latestPerf.tris = info.triangles;
    latestPerf.triangles = info.triangles;
    latestPerf.geometries = mem.geometries;
    latestPerf.textures = mem.textures;
    latestPerf.heapMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0;
    latestPerf.quality = QUALITY_ORDER[qualityIdx];
    latestPerf.tod = TOD_PRESETS[todIndex].id;
    latestPerf.cutaway = cutaway;
    latestPerf.chunks = streamer ? streamer.stats() : null;
    if (ftCount > 0) computePercentiles();
    return latestPerf;
  }

  function recordFrame(dtSec) {
    const ms = dtSec * 1000;
    frameTimes[ftIdx] = ms;
    ftIdx = (ftIdx + 1) % BUF_LEN;
    if (ftCount < BUF_LEN) ftCount++;

    const now = performance.now();
    if (now - lastHudPaint < 350) return;
    lastHudPaint = now;

    computePercentiles();
    refreshLiveTelemetry();

    if (perfVisible && hudEl) {
      const cs = latestPerf.chunks;
      const zh = cs?.zeroHitch;
      hudEl.innerHTML =
        `<b>⚡ PERF (F3)</b> · ${QUALITY_LABEL[latestPerf.quality]} · ${latestPerf.tod}<br>` +
        `FPS: <b>${latestPerf.fps}</b> (p95 ${latestPerf.p95} · p99 ${latestPerf.p99} ms)<br>` +
        `Draw Calls: <b>${latestPerf.calls}</b> / 220 (목표 ≤120) · Tris: ${(latestPerf.triangles / 1000).toFixed(0)}k<br>` +
        (cs ? `Chunks: N:${cs.near} M:${cs.mid} / ${cs.totalChunks} (Q:${cs.queued}, C:${cs.commitQueueLen ?? 0}${zh ? ` ${zh.lastCommitMs}ms` : ''})<br>` +
              `DEM: ${cs.terrainLoaded ?? 0}/${cs.terrainTotal ?? 0} · Streamed: ${(cs.bytesFetched / 1024).toFixed(0)} KB · HLOD: ${cs.hlodBlocks}<br>` : '') +
        `VRAM: geo=${latestPerf.geometries} tex=${latestPerf.textures}` +
        (latestPerf.heapMB ? ` · Heap: ${latestPerf.heapMB} MB` : '');
    }
  }

  applyTod(0);
  return {
    applyTod, cycleTod, toggleCutaway, setQuality, cycleQuality,
    togglePerf, recordFrame, render,
    syncLandmarks: () => {
      landmarks?.setTod?.(TOD_PRESETS[todIndex]);
      landmarks?.setCutaway?.(cutaway);
    },
    get tod() { return TOD_PRESETS[todIndex].id; },
    get visibilityScale() { return TOD_PRESETS[todIndex].vis; },
    get perf() { return refreshLiveTelemetry(); },
    get cutaway() { return cutaway; },
  };
}
