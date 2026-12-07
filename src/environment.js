// S-Map 영감 환경 컨트롤러: 시간대(아침·정오·노을·야경) · 건물 투명화(Cutaway) · 화질(저/중/고) · F3 Zero-GC 성능 계측
import * as THREE from './three-ns.js';
import { Sky } from 'three/addons/objects/Sky.js';

const TOD_PRESETS = [
  {
    id: 'noon', label: '☀️ 정오 (맑은 서울)',
    phi: 46, theta: 36, exposure: 0.46,
    turbidity: 3.0, rayleigh: 1.55, mie: 0.0038, mieG: 0.77,
    fogColor: 0xbdcbd6, fogNear: 430, fogFar: 6600,
    hemiSky: 0xd4e6ff, hemiGround: 0x726d66, hemiInt: 0.68,
    sunColor: 0xfff3df, sunInt: 2.20,
    envInt: 0.20, envGround: 0x4e4c48, nightFactor: 0.0,
    wallGlow: 0.0, glassGlow: 0.04, shopGlow: 0.04,
  },
  {
    id: 'sunset', label: '🌇 노을 (한강 골든아워)',
    phi: 82, theta: 255, exposure: 0.47,
    turbidity: 5.8, rayleigh: 2.2, mie: 0.0075, mieG: 0.82,
    fogColor: 0xc3a493, fogNear: 320, fogFar: 5100,
    hemiSky: 0xe2b69e, hemiGround: 0x594750, hemiInt: 0.76,
    sunColor: 0xffa56c, sunInt: 2.25,
    envInt: 0.36, envGround: 0x4a3a33, nightFactor: 0.48,
    wallGlow: 0.32, glassGlow: 0.22, shopGlow: 0.52,
  },
  {
    id: 'night', label: '🌃 야경 (서울의 밤)',
    phi: 98, theta: 280, exposure: 0.42,
    turbidity: 2.3, rayleigh: 0.5, mie: 0.0022,
    fogColor: 0x1b2637, fogNear: 210, fogFar: 3600,
    hemiSky: 0x657791, hemiGround: 0x353b48, hemiInt: 0.72,
    sunColor: 0x9baecc, sunInt: 0.65, lightPhi: 64, groundFill: 0x3a414d, vegetationFill: 0x11182b, facadeFill: 0.012,
    envInt: 0.38, envGround: 0x1a202c, nightFactor: 1.0,
    wallGlow: 0.92, glassGlow: 0.72, shopGlow: 1.15,
  },
  {
    id: 'morning', label: '🌅 아침 (출근길 서울)',
    phi: 73, theta: 105, exposure: 0.46,
    turbidity: 4.6, rayleigh: 1.85, mie: 0.0055,
    fogColor: 0xc4cfd9, fogNear: 220, fogFar: 4800,
    hemiSky: 0xf8dec8, hemiGround: 0x66625c, hemiInt: 0.62,
    sunColor: 0xffdcb4, sunInt: 2.05,
    envInt: 0.20, envGround: 0x4a4844, nightFactor: 0.15,
    wallGlow: 0.04, glassGlow: 0.08, shopGlow: 0.12,
  },
];

const QUALITY_ORDER = ['high', 'med', 'low'];
const QUALITY_LABEL = { high: '고화질', med: '중화질', low: '저화질' };

export function createEnvironment({ renderer, scene, sky, sun, sunDir, hemi, streamer, overviewMaterial, landmarks = null, onToast }) {
  let todIndex = 0;
  let cutaway = false;
  let qualityIdx = 0;

  // Add the city's night skyglow before ACES in the existing visible-sky pass.
  // Reflections keep their existing PMREM night dome and ground light floor.
  const skyglow = { value: 0 };
  sky.material.uniforms.uCitySkyglow = skyglow;
  sky.material.fragmentShader = 'uniform float uCitySkyglow;\n' + sky.material.fragmentShader.replace(
    '#include <tonemapping_fragment>',
    `float horizonGlow = exp(-5.0 * max(direction.y, 0.0));
    gl_FragColor.rgb += uCitySkyglow * mix(vec3(0.010, 0.016, 0.032), vec3(0.037, 0.044, 0.061), horizonGlow);
    #include <tonemapping_fragment>`,
  );
  sky.material.needsUpdate = true;
  const defaultMieG = sky.material.uniforms.mieDirectionalG.value;

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  const envSky = new Sky();
  envSky.scale.setScalar(10);
  envScene.add(envSky);

  const envGroundGeo = new THREE.PlaneGeometry(18, 18);
  envGroundGeo.rotateX(-Math.PI / 2);
  const envGroundMat = new THREE.MeshBasicMaterial({ color: 0x4e4c48, side: THREE.DoubleSide });
  const envGround = new THREE.Mesh(envGroundGeo, envGroundMat);
  envGround.position.y = -2;
  envScene.add(envGround);

  const envNightGeo = new THREE.SphereGeometry(4.2, 16, 12);
  const envNightMat = new THREE.MeshBasicMaterial({
    color: 0x1b2c4a, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false,
  });
  const envNightDome = new THREE.Mesh(envNightGeo, envNightMat);
  envNightDome.visible = false;
  envScene.add(envNightDome);

  let envRT = null;
  let disposed = false;

  function applyTod(idx) {
    if (disposed) return TOD_PRESETS[todIndex];
    todIndex = ((idx % TOD_PRESETS.length) + TOD_PRESETS.length) % TOD_PRESETS.length;
    const p = TOD_PRESETS[todIndex];
    sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(p.phi), THREE.MathUtils.degToRad(p.theta));
    const su = sky.material.uniforms;
    su.sunPosition.value.copy(sunDir);
    // The sky keeps its below-horizon sun at night. Reuse the scene light for moonlight.
    if (p.lightPhi !== undefined) sunDir.setFromSphericalCoords(1, THREE.MathUtils.degToRad(p.lightPhi), THREE.MathUtils.degToRad(p.theta));
    su.turbidity.value = p.turbidity;
    su.rayleigh.value = p.rayleigh;
    su.mieCoefficient.value = p.mie;
    su.mieDirectionalG.value = p.mieG ?? defaultMieG;
    skyglow.value = p.nightFactor === 1 ? 1 : 0;

    // Sync envSky from su.sunPosition.value (never sunDir, which holds moonlight at night) & rebake PMREM leak-free
    const esu = envSky.material.uniforms;
    esu.sunPosition.value.copy(su.sunPosition.value);
    esu.turbidity.value = p.turbidity;
    esu.rayleigh.value = p.rayleigh;
    esu.mieCoefficient.value = p.mie;
    esu.mieDirectionalG.value = su.mieDirectionalG.value;
    envGroundMat.color.setHex(p.envGround);
    envNightDome.visible = p.nightFactor > 0.5;
    envNightMat.opacity = envNightDome.visible ? 0.55 * p.nightFactor : 0;

    const nextRT = pmrem.fromScene(envScene, 0, 0.1, 100, { size: 128 });
    const prevRT = envRT;
    envRT = nextRT;
    scene.environment = envRT.texture;
    scene.environmentIntensity = p.envInt;
    if (prevRT) prevRT.dispose();

    renderer.toneMappingExposure = p.exposure;
    scene.fog.color.setHex(p.fogColor);
    scene.fog.near = p.fogNear;
    scene.fog.far = p.fogFar;
    hemi.color.setHex(p.hemiSky);
    hemi.groundColor.setHex(p.hemiGround);
    hemi.intensity = p.hemiInt;
    sun.color.setHex(p.sunColor);
    sun.intensity = p.sunInt;

    // A small shadow-independent floor for ground surfaces preserves their night silhouettes.
    const groundFill = p.groundFill ?? 0;
    streamer?.setGroundFill?.(groundFill);
    overviewMaterial?.emissive.setHex(groundFill);

    if (streamer?.mats) {
      // Preserve foliage and trunk detail in shadow without adding another light.
      const vegetationFill = p.vegetationFill ?? 0;
      streamer.mats.tree0.emissive.setHex(vegetationFill);
      streamer.mats.tree1.emissive.setHex(vegetationFill);
      streamer.mats.trunk.emissive.setHex(vegetationFill);
      streamer.mats.wall.emissiveIntensity = p.wallGlow;
      streamer.mats.glass.emissiveIntensity = p.glassGlow;
      streamer.mats.shop.emissiveIntensity = p.shopGlow;
      streamer.setSignGlow?.(p.shopGlow * 1.15);
    }
    streamer?.setTod?.(p);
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

  function dispose() {
    if (disposed) return;
    disposed = true;
    if (envRT) {
      if (scene.environment === envRT.texture) scene.environment = null;
      envRT.dispose();
      envRT = null;
    }
    pmrem.dispose();
    envSky.geometry?.dispose?.();
    envSky.material?.dispose?.();
    envGroundGeo.dispose();
    envGroundMat.dispose();
    envNightGeo.dispose();
    envNightMat.dispose();
  }

  applyTod(0);
  return {
    applyTod, cycleTod, toggleCutaway, setQuality, cycleQuality,
    togglePerf, recordFrame, dispose,
    syncLandmarks: () => {
      landmarks?.setTod?.(TOD_PRESETS[todIndex]);
      landmarks?.setCutaway?.(cutaway);
    },
    get tod() { return TOD_PRESETS[todIndex].id; },
    get fogNear() { return TOD_PRESETS[todIndex].fogNear; },
    get fogFar() { return TOD_PRESETS[todIndex].fogFar; },
    get perf() { return refreshLiveTelemetry(); },
    get cutaway() { return cutaway; },
  };
}
