// S-Map 실시간 서울 기상 · 미세먼지 · 강우/강설 & 한강·산악 바람길 시각화 시스템 (T19)
// 극한 최적화: 사전 할당 Float32Array 인플레이스 갱신(GC 0) · 활성 파티클 최대 1 Draw Call (총 <= 2 Draw Calls)
import * as THREE from './three-ns.js';
import { SEOUL_ORIGIN } from './districts.js';

export const WEATHER_MODES = ['clear', 'haze', 'rain', 'snow', 'wind'];

export const WEATHER_LABELS = {
  clear: '☀️ 맑음 (서울 쾌청)',
  haze: '🌫️ 박무·미세먼지 (시정 감쇠)',
  rain: '🌧️ 서울 소나기 (강우 · 젖은 노면)',
  snow: '❄️ 서울 첫눈 (강설)',
  wind: '🌬️ S-Map 바람길 (한강 기류 · 산악 사면풍)',
};

// 서울 3대 산악 사면풍 발원지 (관악산 · 북한산 · 남산, [lat, lon, radiusDeg, strengthMs])
const MOUNTAIN_FLOWS = [
  [37.4450, 126.9640, 0.048, 4.6], // 관악산 → 관악·동작·금천 계곡풍
  [37.6585, 126.9780, 0.062, 5.2], // 북한산 → 은평·종로·성북·강북 사면풍
  [37.5512, 126.9882, 0.026, 3.4], // 남산 → 중구·용산 도심 냉기류
];

const LINE_COUNT = 850;
const SNOW_COUNT = 850;

const _sharedWind = { x: 0, y: 0, z: 0 };
const _calcWind = { x: 0, y: 0, z: 0 };
const _fogTmp = new THREE.Color();

function createSnowflakeTexture() {
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d');
  const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.45, 'rgba(235,246,255,0.82)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createWeatherSystem({
  scene,
  origin = SEOUL_ORIGIN,
  streamer = null,
  onToast = null,
  autoFetch = false,
}) {
  let curOrigin = origin || SEOUL_ORIGIN;
  let modeIdx = 0;
  let mode = WEATHER_MODES[0];
  let elapsed = 0;

  // 서울 실시간 기상 상태 (오프라인 폴백 기본값: 서북서풍 3.6m/s)
  const liveData = {
    source: 'seoul-default',
    tempC: 15.2,
    windSpeedMs: 3.6,
    windDirDeg: 285,
    weatherCode: 0,
    updatedAt: 0,
  };

  const root = new THREE.Group();
  root.name = 'seoul-weather-system';
  scene.add(root);

  // 1) 빗줄기(rain) & S-Map 바람길 유선(wind) 공용 LineSegments (단 1 Draw Call)
  const linePositions = new Float32Array(LINE_COUNT * 6);
  const lineColors = new Float32Array(LINE_COUNT * 6);
  const particles = new Float32Array(LINE_COUNT * 4); // x, y, z, seed

  for (let i = 0; i < LINE_COUNT; i++) {
    const o = i * 4;
    particles[o] = (Math.random() - 0.5) * 220;
    particles[o + 1] = Math.random() * 90;
    particles[o + 2] = (Math.random() - 0.5) * 220;
    particles[o + 3] = Math.random();
  }

  const lineGeo = new THREE.BufferGeometry();
  const linePosAttr = new THREE.BufferAttribute(linePositions, 3);
  linePosAttr.setUsage(THREE.DynamicDrawUsage);
  const lineColAttr = new THREE.BufferAttribute(lineColors, 3);
  lineColAttr.setUsage(THREE.DynamicDrawUsage);
  lineGeo.setAttribute('position', linePosAttr);
  lineGeo.setAttribute('color', lineColAttr);

  const lineMat = new THREE.LineBasicMaterial({
    vertexColors: true,
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
  });
  const lineMesh = new THREE.LineSegments(lineGeo, lineMat);
  lineMesh.frustumCulled = false;
  lineMesh.visible = false;
  lineMesh.renderOrder = 4;
  root.add(lineMesh);

  // 2) 첫눈(snow) Points 버퍼 (단 1 Draw Call)
  const snowPositions = new Float32Array(SNOW_COUNT * 3);
  const snowSeeds = new Float32Array(SNOW_COUNT);
  for (let i = 0; i < SNOW_COUNT; i++) {
    snowPositions[i * 3] = (Math.random() - 0.5) * 180;
    snowPositions[i * 3 + 1] = Math.random() * 75;
    snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 180;
    snowSeeds[i] = Math.random() * Math.PI * 2;
  }
  const snowGeo = new THREE.BufferGeometry();
  const snowPosAttr = new THREE.BufferAttribute(snowPositions, 3);
  snowPosAttr.setUsage(THREE.DynamicDrawUsage);
  snowGeo.setAttribute('position', snowPosAttr);

  const snowTex = createSnowflakeTexture();
  const snowMat = new THREE.PointsMaterial({
    map: snowTex,
    color: 0xf8fafc,
    size: 0.72,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const snowMesh = new THREE.Points(snowGeo, snowMat);
  snowMesh.frustumCulled = false;
  snowMesh.visible = false;
  snowMesh.renderOrder = 4;
  root.add(snowMesh);

  // 고도·지형·한강·산악 반영 3D 서울 바람장 계산 (할당 0)
  function getWindVector(x, y, z, out = _sharedWind) {
    const lon = curOrigin.lon + x / curOrigin.kx;
    const lat = curOrigin.lat - z / curOrigin.kz;

    // 기상청/Open-Meteo 종관풍 (고도 전단 반영)
    const dirRad = (liveData.windDirDeg * Math.PI) / 180;
    const altShear = 1.0 + Math.min(2.0, Math.max(0, y - 20) * 0.0045);
    const baseSpd = liveData.windSpeedMs * altShear;
    let wx = -Math.sin(dirRad) * baseSpd;
    let wy = 0;
    let wz = Math.cos(dirRad) * baseSpd;

    // 1) 한강 동서 주풍 통로 (한강 수계 중심선을 따라 부는 강바람 코리더)
    const riverLat = 37.532 + 0.022 * Math.sin((lon - 126.95) * 13.5);
    const dRiver = (lat - riverLat) / 0.024;
    if (Math.abs(dRiver) < 2.5) {
      const wRiver = Math.exp(-dRiver * dRiver) * 5.6;
      wx += wRiver * 0.96;
      wz -= wRiver * 0.18 * Math.cos((lon - 126.95) * 13.5);
      wy += 0.25 * Math.exp(-dRiver * dRiver);
    }

    // 2) 관악산 · 북한산 · 남산 사면풍 (산 정상에서 주변 도심 분지로 흐르는 냉기류)
    for (let i = 0; i < MOUNTAIN_FLOWS.length; i++) {
      const m = MOUNTAIN_FLOWS[i];
      const dLat = lat - m[0];
      const dLon = lon - m[1];
      const r2 = (dLat * dLat + dLon * dLon) / (m[2] * m[2]);
      if (r2 > 0.0001 && r2 < 4.0) {
        const dist = Math.sqrt(r2);
        const mag = m[3] * Math.exp(-r2 * 0.65);
        wx += (dLon / (dist * m[2])) * mag;
        wz += -(dLat / (dist * m[2])) * mag;
        wy -= mag * 0.12;
      }
    }

    out.x = wx;
    out.y = wy;
    out.z = wz;
    return out;
  }

  function applySurfaceAndVisibility() {
    lineMesh.visible = mode === 'rain' || mode === 'wind';
    snowMesh.visible = mode === 'snow';

    if (mode === 'rain') {
      lineMat.opacity = 0.62;
    } else if (mode === 'wind') {
      lineMat.opacity = 0.85;
    }

    const roadMat = streamer?.mats?.road;
    if (roadMat) {
      if (mode === 'rain') {
        roadMat.roughness = 0.30;
        roadMat.metalness = 0.22;
      } else if (mode === 'snow') {
        roadMat.roughness = 0.82;
        roadMat.metalness = 0.04;
      } else {
        roadMat.roughness = 0.95;
        roadMat.metalness = 0.0;
      }
      roadMat.needsUpdate = true;
    }
  }

  function setWeather(nextMode, silent = false) {
    const idx = WEATHER_MODES.indexOf(nextMode);
    if (idx < 0) return mode;
    modeIdx = idx;
    mode = WEATHER_MODES[modeIdx];
    applySurfaceAndVisibility();
    if (!silent) onToast?.(WEATHER_LABELS[mode]);
    return mode;
  }

  function cycleWeather(silent = false) {
    const next = WEATHER_MODES[(modeIdx + 1) % WEATHER_MODES.length];
    return setWeather(next, silent);
  }

  // Open-Meteo 서울 실시간 기상 동기화 (오프라인/차단 시 무에러 폴백)
  async function syncLiveWeather(fetchFn = globalThis.fetch) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) {
      liveData.source = 'seoul-offline-fallback';
      return liveData;
    }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 3200) : null;
    try {
      const url = 'https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms';
      const res = await fetchFn(url, ctrl ? { signal: ctrl.signal } : undefined);
      if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0));
      const json = await res.json();
      const cur = json?.current;
      if (!cur || typeof cur !== 'object') throw new Error('Malformed weather payload');
      liveData.source = 'open-meteo-seoul';
      if (typeof cur.temperature_2m === 'number') liveData.tempC = cur.temperature_2m;
      if (typeof cur.wind_speed_10m === 'number') liveData.windSpeedMs = Math.max(0.8, cur.wind_speed_10m);
      if (typeof cur.wind_direction_10m === 'number') liveData.windDirDeg = cur.wind_direction_10m;
      if (typeof cur.weather_code === 'number') liveData.weatherCode = cur.weather_code;
      liveData.updatedAt = Date.now();

      const code = liveData.weatherCode;
      if ((cur.snowfall || 0) > 0 || (code >= 71 && code <= 77) || code === 85 || code === 86) {
        setWeather('snow', true);
      } else if ((cur.rain || 0) > 0 || (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95) {
        setWeather('rain', true);
      } else if (code === 45 || code === 48) {
        setWeather('haze', true);
      } else if (liveData.windSpeedMs >= 8.5) {
        setWeather('wind', true);
      } else {
        setWeather('clear', true);
      }
    } catch {
      // 오프라인·방화벽 환경에서는 무오류 폴백 유지
      liveData.source = 'seoul-offline-fallback';
    } finally {
      if (timer) clearTimeout(timer);
    }
    return liveData;
  }

  if (autoFetch && typeof navigator !== 'undefined' && !navigator.webdriver) {
    syncLiveWeather();
  }

  function update(dt, focusPos, todId = 'noon') {
    elapsed += dt;
    const cx = focusPos ? focusPos.x : 0;
    const cy = focusPos ? focusPos.y : 20;
    const cz = focusPos ? focusPos.z : 0;

    // 안개 거리 보정 (main.js의 updateCamera 이후 호출 시 시정 감쇠 자연 반영)
    if (scene.fog) {
      if (mode === 'haze') {
        scene.fog.near = Math.min(scene.fog.near, 240);
        scene.fog.far = Math.min(scene.fog.far, 2400);
        if (todId !== 'night') {
          _fogTmp.setHex(0xc8c2b4);
          scene.fog.color.lerp(_fogTmp, Math.min(1, dt * 2.5));
        }
      } else if (mode === 'rain') {
        scene.fog.near = Math.min(scene.fog.near, 360);
        scene.fog.far = Math.min(scene.fog.far, 3400);
      } else if (mode === 'snow') {
        scene.fog.near = Math.min(scene.fog.near, 300);
        scene.fog.far = Math.min(scene.fog.far, 2900);
      }
    }

    if (mode === 'rain') {
      getWindVector(cx, cy + 20, cz, _calcWind);
      const span = 85;
      const vx = _calcWind.x * 1.4;
      const vy = -30.0;
      const vz = _calcWind.z * 1.4;
      const streakDt = 0.055;

      for (let i = 0; i < LINE_COUNT; i++) {
        const p = i * 4;
        let px = particles[p] + vx * dt;
        let py = particles[p + 1] + vy * dt;
        let pz = particles[p + 2] + vz * dt;

        if (py < -8) {
          py += 72;
          px = (Math.random() - 0.5) * span * 2;
          pz = (Math.random() - 0.5) * span * 2;
        }
        if (px > span) px -= span * 2; else if (px < -span) px += span * 2;
        if (pz > span) pz -= span * 2; else if (pz < -span) pz += span * 2;

        particles[p] = px; particles[p + 1] = py; particles[p + 2] = pz;

        const v = i * 6;
        const wx0 = cx + px, wy0 = cy + py, wz0 = cz + pz;
        linePositions[v] = wx0;
        linePositions[v + 1] = wy0;
        linePositions[v + 2] = wz0;
        linePositions[v + 3] = wx0 - vx * streakDt;
        linePositions[v + 4] = wy0 - vy * streakDt;
        linePositions[v + 5] = wz0 - vz * streakDt;

        lineColors[v] = 0.68; lineColors[v + 1] = 0.80; lineColors[v + 2] = 0.96;
        lineColors[v + 3] = 0.42; lineColors[v + 4] = 0.56; lineColors[v + 5] = 0.78;
      }
      linePosAttr.needsUpdate = true;
      lineColAttr.needsUpdate = true;
    } else if (mode === 'wind') {
      // S-Map 바람길 유선 시각화: 주변 380m×380m 공간의 실제 지점별 기류 벡터를 따라 유선 이동
      const span = 190;
      for (let i = 0; i < LINE_COUNT; i++) {
        const p = i * 4;
        let ox = particles[p];
        let oy = particles[p + 1];
        let oz = particles[p + 2];
        const seed = particles[p + 3];

        const wxWorld = cx + ox;
        const wyWorld = Math.max(4, cy + oy - 12);
        const wzWorld = cz + oz;
        getWindVector(wxWorld, wyWorld, wzWorld, _calcWind);

        const spd = Math.hypot(_calcWind.x, _calcWind.z) || 1;
        ox += _calcWind.x * 2.8 * dt;
        oy += (_calcWind.y + Math.sin(elapsed * 1.6 + seed * 6.28) * 0.35) * dt;
        oz += _calcWind.z * 2.8 * dt;

        if (ox > span) ox -= span * 2; else if (ox < -span) ox += span * 2;
        if (oz > span) oz -= span * 2; else if (oz < -span) oz += span * 2;
        if (oy > 105) oy = 6; else if (oy < 4) oy = 100;

        particles[p] = ox; particles[p + 1] = oy; particles[p + 2] = oz;

        const tailScale = 1.65 + Math.min(2.2, spd * 0.22);
        const v = i * 6;
        const x0 = cx + ox, y0 = Math.max(3, cy + oy - 12), z0 = cz + oz;
        linePositions[v] = x0;
        linePositions[v + 1] = y0;
        linePositions[v + 2] = z0;
        linePositions[v + 3] = x0 - _calcWind.x * tailScale;
        linePositions[v + 4] = y0 - _calcWind.y * tailScale;
        linePositions[v + 5] = z0 - _calcWind.z * tailScale;

        // 풍속에 따라 스카이블루 → 에메랄드 시안 그라데이션 (S-Map 바람길 컬러맵)
        const k = Math.min(1, spd / 9.5);
        lineColors[v] = 0.20 + (1 - k) * 0.25;
        lineColors[v + 1] = 0.85 + k * 0.15;
        lineColors[v + 2] = 0.98;
        lineColors[v + 3] = 0.08;
        lineColors[v + 4] = 0.45 + k * 0.30;
        lineColors[v + 5] = 0.75;
      }
      linePosAttr.needsUpdate = true;
      lineColAttr.needsUpdate = true;
    } else if (mode === 'snow') {
      getWindVector(cx, cy + 15, cz, _calcWind);
      const span = 80;
      for (let i = 0; i < SNOW_COUNT; i++) {
        const o = i * 3;
        const s = snowSeeds[i];
        let sx = snowPositions[o] - cx;
        let sy = snowPositions[o + 1] - cy;
        let sz = snowPositions[o + 2] - cz;

        // 포커스 급이동(텔레포트 등) 시 범위 재정렬
        if (Math.abs(sx) > span * 2 || Math.abs(sz) > span * 2 || Math.abs(sy) > 120) {
          sx = (Math.random() - 0.5) * span * 2;
          sy = Math.random() * 65;
          sz = (Math.random() - 0.5) * span * 2;
        }

        sx += (_calcWind.x * 0.45 + Math.sin(elapsed * 1.8 + s) * 1.1) * dt;
        sy -= (3.4 + (s % 1.2)) * dt;
        sz += (_calcWind.z * 0.45 + Math.cos(elapsed * 1.5 + s) * 1.1) * dt;

        if (sy < -6) sy += 68;
        if (sx > span) sx -= span * 2; else if (sx < -span) sx += span * 2;
        if (sz > span) sz -= span * 2; else if (sz < -span) sz += span * 2;

        snowPositions[o] = cx + sx;
        snowPositions[o + 1] = cy + sy;
        snowPositions[o + 2] = cz + sz;
      }
      snowPosAttr.needsUpdate = true;
    }
  }

  function dispose() {
    scene.remove(root);
    lineGeo.dispose();
    lineMat.dispose();
    snowGeo.dispose();
    snowTex.dispose();
    snowMat.dispose();
  }

  return {
    root,
    modes: WEATHER_MODES,
    labels: WEATHER_LABELS,
    get mode() { return mode; },
    get label() { return WEATHER_LABELS[mode]; },
    get liveData() { return liveData; },
    setOrigin(newOrigin) { curOrigin = newOrigin || SEOUL_ORIGIN; },
    setWeather,
    cycleWeather,
    getWindVector,
    syncLiveWeather,
    update,
    dispose,
  };
}
