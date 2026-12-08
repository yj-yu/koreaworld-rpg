// S-Map 실시간 서울 기상 · 미세먼지 · 강우/강설 & 한강·산악 바람길 시각화 시스템 (T19)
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

const M_FLOWS = [[37.445, 126.964, .048, 4.6], [37.6585, 126.978, .062, 5.2], [37.5512, 126.9882, .026, 3.4]];
const N = 850, _sw = { x: 0, y: 0, z: 0 }, _cw = { x: 0, y: 0, z: 0 }, _fc = new THREE.Color();
const wrap = (v, s) => v > s ? v - s * 2 : v < -s ? v + s * 2 : v;

function makeSnowTex() {
  const c = document.createElement('canvas'); c.width = c.height = 64;
  const g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(.45, 'rgba(235,246,255,.82)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function createWeatherSystem({ scene, origin = SEOUL_ORIGIN, streamer = null, onToast = null, autoFetch = false }) {
  let curOrigin = origin || SEOUL_ORIGIN, modeIdx = 0, mode = WEATHER_MODES[0], elapsed = 0;
  const liveData = { source: 'seoul-default', tempC: 15.2, windSpeedMs: 3.6, windDirDeg: 285, weatherCode: 0, updatedAt: 0 };
  const root = new THREE.Group(); root.name = 'seoul-weather-system'; scene.add(root);

  const lPos = new Float32Array(N * 6), lCol = new Float32Array(N * 6), pts = new Float32Array(N * 4);
  const sPos = new Float32Array(N * 3), sSeed = new Float32Array(N);
  for (let i = 0; i < N; i++) {
    const o = i * 4, k = i * 3;
    pts[o] = (Math.random() - .5) * 220; pts[o + 1] = Math.random() * 90; pts[o + 2] = (Math.random() - .5) * 220; pts[o + 3] = Math.random();
    sPos[k] = (Math.random() - .5) * 180; sPos[k + 1] = Math.random() * 75; sPos[k + 2] = (Math.random() - .5) * 180; sSeed[i] = Math.random() * 6.2832;
  }
  const mkAttr = (arr, n) => new THREE.BufferAttribute(arr, n).setUsage(THREE.DynamicDrawUsage);
  const lPA = mkAttr(lPos, 3), lCA = mkAttr(lCol, 3), sPA = mkAttr(sPos, 3);
  const lineGeo = new THREE.BufferGeometry(); lineGeo.setAttribute('position', lPA); lineGeo.setAttribute('color', lCA);
  const lineMat = new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: .72, depthWrite: false });
  const lineMesh = new THREE.LineSegments(lineGeo, lineMat);
  const snowGeo = new THREE.BufferGeometry(); snowGeo.setAttribute('position', sPA);
  const snowTex = makeSnowTex();
  const snowMat = new THREE.PointsMaterial({ map: snowTex, color: 0xf8fafc, size: .72, sizeAttenuation: true, transparent: true, opacity: .88, depthWrite: false });
  const snowMesh = new THREE.Points(snowGeo, snowMat);
  [lineMesh, snowMesh].forEach(m => { m.frustumCulled = m.visible = false; m.renderOrder = 4; root.add(m); });

  function getWindVector(x, y, z, out = _sw) {
    const lon = curOrigin.lon + x / curOrigin.kx, lat = curOrigin.lat - z / curOrigin.kz;
    const rad = liveData.windDirDeg * .0174533, spd = liveData.windSpeedMs * (1 + Math.min(2, Math.max(0, y - 20) * .0045));
    let wx = -Math.sin(rad) * spd, wy = 0, wz = Math.cos(rad) * spd;
    const dR = (lat - (37.532 + .022 * Math.sin((lon - 126.95) * 13.5))) / .024;
    if (Math.abs(dR) < 2.5) {
      const e = Math.exp(-dR * dR), wR = e * 5.6;
      wx += wR * .96; wz -= wR * .18 * Math.cos((lon - 126.95) * 13.5); wy += .25 * e;
    }
    for (const m of M_FLOWS) {
      const dLa = lat - m[0], dLo = lon - m[1], r2 = (dLa * dLa + dLo * dLo) / (m[2] * m[2]);
      if (r2 > 1e-4 && r2 < 4) {
        const k = m[3] * Math.exp(-r2 * .65), s = k / (Math.sqrt(r2) * m[2]);
        wx += dLo * s; wz -= dLa * s; wy -= k * .12;
      }
    }
    out.x = wx; out.y = wy; out.z = wz; return out;
  }

  function setWeather(nextMode, silent = false) {
    const idx = WEATHER_MODES.indexOf(nextMode);
    if (idx < 0) return mode;
    modeIdx = idx; mode = WEATHER_MODES[idx];
    lineMesh.visible = mode === 'rain' || mode === 'wind';
    snowMesh.visible = mode === 'snow';
    if (mode === 'rain' || mode === 'wind') lineMat.opacity = mode === 'rain' ? .62 : .85;
    const rm = streamer?.mats?.road;
    if (rm) {
      rm.roughness = mode === 'rain' ? .3 : mode === 'snow' ? .82 : .95;
      rm.metalness = mode === 'rain' ? .22 : mode === 'snow' ? .04 : 0;
      rm.needsUpdate = true;
    }
    if (!silent) onToast?.(WEATHER_LABELS[mode]);
    return mode;
  }

  async function syncLiveWeather(fetchFn = globalThis.fetch) {
    if (typeof navigator !== 'undefined' && navigator.onLine === false) { liveData.source = 'seoul-offline-fallback'; return liveData; }
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const tmr = ctrl ? setTimeout(() => ctrl.abort(), 3200) : null;
    try {
      const res = await fetchFn('https://api.open-meteo.com/v1/forecast?latitude=37.5665&longitude=126.9780&current=temperature_2m,rain,snowfall,weather_code,wind_speed_10m,wind_direction_10m&wind_speed_unit=ms', ctrl ? { signal: ctrl.signal } : undefined);
      if (!res?.ok) throw 0;
      const cur = (await res.json())?.current;
      if (!cur || typeof cur !== 'object') throw 0;
      liveData.source = 'open-meteo-seoul';
      if (typeof cur.temperature_2m === 'number') liveData.tempC = cur.temperature_2m;
      if (typeof cur.wind_speed_10m === 'number') liveData.windSpeedMs = Math.max(.8, cur.wind_speed_10m);
      if (typeof cur.wind_direction_10m === 'number') liveData.windDirDeg = cur.wind_direction_10m;
      if (typeof cur.weather_code === 'number') liveData.weatherCode = cur.weather_code;
      liveData.updatedAt = Date.now();
      const c = liveData.weatherCode;
      setWeather((cur.snowfall || 0) > 0 || (c >= 71 && c <= 77) || c === 85 || c === 86 ? 'snow'
        : (cur.rain || 0) > 0 || (c >= 51 && c <= 67) || (c >= 80 && c <= 82) || c >= 95 ? 'rain'
        : c === 45 || c === 48 ? 'haze' : liveData.windSpeedMs >= 8.5 ? 'wind' : 'clear', true);
    } catch { liveData.source = 'seoul-offline-fallback'; }
    finally { if (tmr) clearTimeout(tmr); }
    return liveData;
  }

  if (autoFetch && typeof navigator !== 'undefined' && !navigator.webdriver) syncLiveWeather();

  function update(dt, focusPos, todId = 'noon') {
    elapsed += dt;
    const cx = focusPos ? focusPos.x : 0, cy = focusPos ? focusPos.y : 20, cz = focusPos ? focusPos.z : 0;
    const fog = scene.fog;
    if (fog) {
      const f = mode === 'haze' ? [240, 2400] : mode === 'rain' ? [360, 3400] : mode === 'snow' ? [300, 2900] : null;
      if (f) {
        fog.near = Math.min(fog.near, f[0]); fog.far = Math.min(fog.far, f[1]);
        if (mode === 'haze' && todId !== 'night') fog.color.lerp(_fc.setHex(0xc8c2b4), Math.min(1, dt * 2.5));
      }
    }
    if (mode === 'rain' || mode === 'wind') {
      const rain = mode === 'rain', span = rain ? 85 : 190;
      if (rain) getWindVector(cx, cy + 20, cz, _cw);
      for (let i = 0; i < N; i++) {
        const p = i * 4, v = i * 6;
        let ox = pts[p], oy = pts[p + 1], oz = pts[p + 2];
        if (rain) {
          const vx = _cw.x * 1.4, vy = -30, vz = _cw.z * 1.4;
          ox += vx * dt; oy += vy * dt; oz += vz * dt;
          if (oy < -8) { oy += 72; ox = (Math.random() - .5) * span * 2; oz = (Math.random() - .5) * span * 2; }
          ox = wrap(ox, span); oz = wrap(oz, span);
          const x0 = cx + ox, y0 = cy + oy, z0 = cz + oz;
          lPos[v] = x0; lPos[v + 1] = y0; lPos[v + 2] = z0;
          lPos[v + 3] = x0 - vx * .055; lPos[v + 4] = y0 - vy * .055; lPos[v + 5] = z0 - vz * .055;
          lCol[v] = .68; lCol[v + 1] = .8; lCol[v + 2] = .96; lCol[v + 3] = .42; lCol[v + 4] = .56; lCol[v + 5] = .78;
        } else {
          getWindVector(cx + ox, Math.max(4, cy + oy - 12), cz + oz, _cw);
          const spd = Math.hypot(_cw.x, _cw.z) || 1, ts = 1.65 + Math.min(2.2, spd * .22), k = Math.min(1, spd / 9.5);
          ox = wrap(ox + _cw.x * 2.8 * dt, span); oz = wrap(oz + _cw.z * 2.8 * dt, span);
          oy += (_cw.y + Math.sin(elapsed * 1.6 + pts[p + 3] * 6.28) * .35) * dt;
          if (oy > 105) oy = 6; else if (oy < 4) oy = 100;
          const x0 = cx + ox, y0 = Math.max(3, cy + oy - 12), z0 = cz + oz;
          lPos[v] = x0; lPos[v + 1] = y0; lPos[v + 2] = z0;
          lPos[v + 3] = x0 - _cw.x * ts; lPos[v + 4] = y0 - _cw.y * ts; lPos[v + 5] = z0 - _cw.z * ts;
          lCol[v] = .2 + (1 - k) * .25; lCol[v + 1] = .85 + k * .15; lCol[v + 2] = .98; lCol[v + 3] = .08; lCol[v + 4] = .45 + k * .3; lCol[v + 5] = .75;
        }
        pts[p] = ox; pts[p + 1] = oy; pts[p + 2] = oz;
      }
      lPA.needsUpdate = lCA.needsUpdate = true;
    } else if (mode === 'snow') {
      getWindVector(cx, cy + 15, cz, _cw);
      for (let i = 0; i < N; i++) {
        const o = i * 3, s = sSeed[i];
        let sx = sPos[o] - cx, sy = sPos[o + 1] - cy, sz = sPos[o + 2] - cz;
        if (Math.abs(sx) > 160 || Math.abs(sz) > 160 || Math.abs(sy) > 120) {
          sx = (Math.random() - .5) * 160; sy = Math.random() * 65; sz = (Math.random() - .5) * 160;
        }
        sx = wrap(sx + (_cw.x * .45 + Math.sin(elapsed * 1.8 + s) * 1.1) * dt, 80);
        sy -= (3.4 + (s % 1.2)) * dt; if (sy < -6) sy += 68;
        sz = wrap(sz + (_cw.z * .45 + Math.cos(elapsed * 1.5 + s) * 1.1) * dt, 80);
        sPos[o] = cx + sx; sPos[o + 1] = cy + sy; sPos[o + 2] = cz + sz;
      }
      sPA.needsUpdate = true;
    }
  }

  return {
    root, modes: WEATHER_MODES, labels: WEATHER_LABELS,
    get mode() { return mode; }, get label() { return WEATHER_LABELS[mode]; }, get liveData() { return liveData; },
    setOrigin(o) { curOrigin = o || SEOUL_ORIGIN; }, setWeather,
    cycleWeather(silent = false) { return setWeather(WEATHER_MODES[(modeIdx + 1) % WEATHER_MODES.length], silent); },
    getWindVector, syncLiveWeather, update,
    dispose() { scene.remove(root); lineGeo.dispose(); lineMat.dispose(); snowGeo.dispose(); snowTex.dispose(); snowMat.dispose(); },
  };
}
