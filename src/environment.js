// S-Map 영감 환경 컨트롤러: 시간대(아침·정오·노을·야경) · 건물 투명화(Cutaway) · 화질(저/중/고) · F3 성능 계측
import * as THREE from 'three';

const TOD_PRESETS = [
  {
    id: 'noon', label: '☀️ 정오 (맑은 서울)',
    phi: 50, theta: 195, exposure: 0.56,
    turbidity: 3.8, rayleigh: 1.35, mie: 0.004,
    fogColor: 0xb7c7d6, hemiSky: 0xcfe3ff, hemiGround: 0x5a5444, hemiInt: 1.3,
    sunColor: 0xfff3de, sunInt: 3.2,
    wallGlow: 0.0, glassGlow: 0.06, shopGlow: 0.05,
  },
  {
    id: 'sunset', label: '🌇 노을 (한강 골든아워)',
    phi: 82, theta: 255, exposure: 0.48,
    turbidity: 8.5, rayleigh: 2.8, mie: 0.012,
    fogColor: 0xd49c7a, hemiSky: 0xffb98a, hemiGround: 0x45353a, hemiInt: 0.95,
    sunColor: 0xff9248, sunInt: 2.6,
    wallGlow: 0.35, glassGlow: 0.25, shopGlow: 0.55,
  },
  {
    id: 'night', label: '🌃 야경 (서울의 밤)',
    phi: 98, theta: 280, exposure: 0.35,
    turbidity: 2.0, rayleigh: 0.4, mie: 0.002,
    fogColor: 0x0b1220, hemiSky: 0x263b5e, hemiGround: 0x10141c, hemiInt: 0.65,
    sunColor: 0x6b8cc7, sunInt: 0.55,
    wallGlow: 0.95, glassGlow: 0.72, shopGlow: 1.15,
  },
  {
    id: 'morning', label: '🌅 아침 (출근길 서울)',
    phi: 74, theta: 105, exposure: 0.52,
    turbidity: 5.0, rayleigh: 1.9, mie: 0.006,
    fogColor: 0xc7d2de, hemiSky: 0xffe4cc, hemiGround: 0x57544c, hemiInt: 1.15,
    sunColor: 0xffdfb8, sunInt: 2.8,
    wallGlow: 0.05, glassGlow: 0.1, shopGlow: 0.15,
  },
];

const QUALITY_ORDER = ['high', 'med', 'low'];
const QUALITY_LABEL = { high: '고화질', med: '중화질', low: '저화질' };

export function createEnvironment({ renderer, scene, sky, sun, sunDir, hemi, streamer, onToast }) {
  let todIndex = 0;
  let cutaway = false;
  let qualityIdx = 0;

  function applyTod(idx) {
    todIndex = ((idx % TOD_PRESETS.length) + TOD_PRESETS.length) % TOD_PRESETS.length;
    const p = TOD_PRESETS[todIndex];
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(p.phi), THREE.MathUtils.degToRad(p.theta));
    const su = sky.material.uniforms;
    su.sunPosition.value.copy(sunDir);
    su.turbidity.value = p.turbidity;
    su.rayleigh.value = p.rayleigh;
    su.mieCoefficient.value = p.mie;

    renderer.toneMappingExposure = p.exposure;
    scene.fog.color.setHex(p.fogColor);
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
    return p;
  }

  function cycleTod() {
    const p = applyTod(todIndex + 1);
    onToast?.(p.label);
    return p;
  }

  // S-Map 영감 건물 투명화 (Cutaway X-ray)
  function toggleCutaway(force) {
    cutaway = force != null ? !!force : !cutaway;
    const m = streamer?.mats;
    if (m) {
      for (const k of ['wall', 'glass', 'shop']) {
        m[k].transparent = cutaway;
        m[k].opacity = cutaway ? 0.34 : 1.0;
        m[k].depthWrite = !cutaway;
        m[k].needsUpdate = true;
      }
      if (streamer.hlod?.mat) {
        streamer.hlod.mat.transparent = cutaway;
        streamer.hlod.mat.opacity = cutaway ? 0.25 : 1.0;
        streamer.hlod.mat.needsUpdate = true;
      }
    }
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

  // ── F3 실시간 성능 HUD & 텔레메트리 ──────────────────────
  const frameTimes = new Float32Array(60);
  let ftIdx = 0, ftCount = 0;
  let hudEl = document.getElementById('perf');
  let perfVisible = false;
  let lastHudPaint = 0;
  let latestPerf = { fps: 0, p99ms: 0, calls: 0, tris: 0, heapMB: 0 };

  function togglePerf() {
    perfVisible = !perfVisible;
    if (hudEl) hudEl.style.display = perfVisible ? 'block' : 'none';
    return perfVisible;
  }

  function recordFrame(dtSec) {
    const ms = dtSec * 1000;
    frameTimes[ftIdx] = ms;
    ftIdx = (ftIdx + 1) % frameTimes.length;
    if (ftCount < frameTimes.length) ftCount++;

    const now = performance.now();
    if (now - lastHudPaint < 350) return;
    lastHudPaint = now;

    const sample = Array.from(frameTimes.subarray(0, ftCount)).sort((a, b) => a - b);
    const avgMs = sample.reduce((a, b) => a + b, 0) / Math.max(1, sample.length);
    const p99Ms = sample[Math.min(sample.length - 1, Math.floor(sample.length * 0.98))] || avgMs;
    const fps = avgMs > 0 ? Math.round(1000 / avgMs) : 0;
    const info = renderer.info.render;
    const heapMB = performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : 0;
    const cs = streamer ? streamer.stats() : null;

    latestPerf = {
      fps,
      avgMs: +avgMs.toFixed(1),
      p99ms: +p99Ms.toFixed(1),
      calls: info.calls,
      tris: info.triangles,
      heapMB,
      quality: QUALITY_ORDER[qualityIdx],
      tod: TOD_PRESETS[todIndex].id,
      cutaway,
      chunks: cs,
    };

    if (perfVisible && hudEl) {
      hudEl.innerHTML =
        `<b>⚡ PERF (F3)</b> · ${QUALITY_LABEL[latestPerf.quality]} · ${TOD_PRESETS[todIndex].id}<br>` +
        `FPS: <b>${fps}</b> (p99 ${latestPerf.p99ms} ms)<br>` +
        `Draw Calls: <b>${info.calls}</b> / 220 · Tris: ${(info.triangles / 1000).toFixed(0)}k<br>` +
        (cs ? `Chunks: N:${cs.near} M:${cs.mid} / ${cs.totalChunks} (Q:${cs.queued})<br>` +
              `Streamed: ${(cs.bytesFetched / 1024).toFixed(0)} KB · HLOD: ${cs.hlodBlocks}<br>` : '') +
        (heapMB ? `JS Heap: ${heapMB} MB` : '');
    }
  }

  applyTod(0);
  return {
    applyTod, cycleTod, toggleCutaway, setQuality, cycleQuality,
    togglePerf, recordFrame,
    get perf() { return latestPerf; },
    get cutaway() { return cutaway; },
  };
}
