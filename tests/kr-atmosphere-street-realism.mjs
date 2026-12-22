// 한국 전역 태양 고도,남중 시각, 계절,지역 기상 및 거리 입간판,아파트 동 번호 사실성 검증
// Run: node tests/kr-atmosphere-street-realism.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as THREE from 'three';
import { sunPosition, presetSun, solarNoonKst } from '../src/sun-pos.js';
import { treeSeason, seasonTint } from '../src/season.js';
import { normalTempC, createWeatherSystem, liveMode, dustBad } from '../src/weather.js';
import { pickRule, SEASON_RULES } from '../public/journey/season-core.js';
import { BOARD_TEXTS, placeBoards, createSidewalkBoards } from '../src/sidewalk-boards.js';
import { placeNumbers, createAptNumbers } from '../src/apt-numbers.js';
import { ChunkCollider } from '../src/streamer.js';

const mockCanvas = () => {
  const calls = [];
  const ctx = new Proxy({ createRadialGradient: () => ({ addColorStop() {} }) }, {
    get: (t, k) => k in t ? t[k] : (...a) => { calls.push([k, ...a]); },
    set: (t, k, v) => { t[k] = v; return true; },
  });
  return { width: 0, height: 0, calls, getContext: () => ctx };
};
globalThis.document ??= { createElement: () => mockCanvas() };

// 1. 한국 전역(제주 33.2N ~ 속초 38.2N, 126.2E ~ 129.5E) 태양 고도, 방위, KST 남중 시각
{
  const CITIES = {
    jeju: [33.25, 126.56],
    busan: [35.18, 129.08],
    seoul: [37.5665, 126.978],
    sokcho: [38.21, 128.59],
  };
  const winter = Date.parse('2026-12-21T03:30:00Z'); // 12:30 KST
  const summer = Date.parse('2026-06-21T03:30:00Z');
  const equinox = Date.parse('2026-03-20T03:30:00Z');

  // 남쪽일수록 정오 고도가 높다: 제주 > 부산 > 서울 > 속초
  const wAlt = Object.fromEntries(Object.entries(CITIES).map(([k, [la, lo]]) => [k, presetSun('noon', la, lo, winter).alt]));
  const sAlt = Object.fromEntries(Object.entries(CITIES).map(([k, [la, lo]]) => [k, presetSun('noon', la, lo, summer).alt]));
  assert.ok(wAlt.jeju > wAlt.busan && wAlt.busan > wAlt.seoul && wAlt.seoul > wAlt.sokcho, `winter alt order: ${JSON.stringify(wAlt)}`);
  assert.ok(sAlt.jeju > sAlt.busan && sAlt.busan > sAlt.seoul && sAlt.seoul > sAlt.sokcho, `summer alt order: ${JSON.stringify(sAlt)}`);
  assert.ok(wAlt.jeju > 32 && wAlt.sokcho > 27 && wAlt.sokcho < 30, `winter bounds: ${JSON.stringify(wAlt)}`);
  assert.ok(sAlt.jeju > 79 && sAlt.seoul > 75 && sAlt.seoul < 77, `summer bounds: ${JSON.stringify(sAlt)}`);

  // KST(135E 기준) 남중 시각: 부산이 서울보다 약 8.4분 빠름, 연평균 서울 ~12:32, 부산 ~12:24
  const meanNoon = lon => {
    let sum = 0;
    for (let m = 0; m < 12; m++) sum += solarNoonKst(lon, Date.UTC(2026, m, 15, 3));
    return sum / 12;
  };
  const seoulMean = meanNoon(CITIES.seoul[1]), busanMean = meanNoon(CITIES.busan[1]);
  assert.ok(Math.abs(seoulMean - 12.53) < 0.05, `Seoul mean solar noon ${seoulMean.toFixed(3)}h`);
  assert.ok(Math.abs(busanMean - 12.40) < 0.05, `Busan mean solar noon ${busanMean.toFixed(3)}h`);
  const diffMin = (solarNoonKst(CITIES.seoul[1], equinox) - solarNoonKst(CITIES.busan[1], equinox)) * 60;
  assert.ok(Math.abs(diffMin - (CITIES.busan[1] - CITIES.seoul[1]) * 4) < 0.2, `Seoul-Busan noon diff ${diffMin.toFixed(2)} min`);
  assert.equal(solarNoonKst(NaN), null);

  // 노을 방위 보간: 실제 해가 alt0(8도)을 지나는 시각의 방위와 0.2도 이내
  for (const [name, [la, lo]] of Object.entries(CITIES)) {
    for (const ts of [winter, summer]) {
      const p = presetSun('sunset', la, lo, ts, 8);
      assert.equal(p.alt, 8, `${name} sunset alt`);
      // 1분 간격 탐색으로 참값 확인
      const k = new Date(ts + 9 * 36e5), base = Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - 9 * 36e5;
      let best = { diff: 99, az: 0 };
      for (let m = 14 * 60; m < 22 * 60; m++) {
        const s = sunPosition(new Date(base + m * 60e3), la, lo);
        const diff = Math.abs(s.alt - 8);
        if (diff < best.diff) best = { diff, az: s.az };
      }
      const err = Math.abs(((p.az - best.az + 540) % 360) - 180);
      assert.ok(err < 0.25, `${name} sunset az error ${err.toFixed(3)} deg`);
    }
  }

  // environment.js sunCheck가 위도와 경도 모두 감지하는지 확인
  const envSrc = fs.readFileSync('src/environment.js', 'utf8');
  assert.match(envSrc, /lon: ll\?\.\[1\]/, 'sunAt tracks lon');
  assert.match(envSrc, /Math\.abs\(ll\[1\] - sunAt\.lon\) > \.3/, 'sunCheck updates on east-west travel');
}

// 2. 한국 지역 기후, 계절, 바람길 사실성
{
  const jan15 = Date.UTC(2026, 0, 15, 6); // 15:00 KST (최고 기온 무렵)
  const jul15 = Date.UTC(2026, 6, 15, 6);
  const tSeoulW = normalTempC(jan15, 15, 37.5665);
  const tBusanW = normalTempC(jan15, 15, 35.16);
  const tJejuW = normalTempC(jan15, 15, 33.5);
  const tSokchoW = normalTempC(jan15, 15, 38.21);
  assert.equal(tSeoulW, normalTempC(jan15, 15), 'default lat matches Seoul');
  assert.ok(tJejuW > tBusanW + 2 && tBusanW > tSeoulW + 3 && tSeoulW > tSokchoW, `winter regional temps: Jeju ${tJejuW}, Busan ${tBusanW}, Seoul ${tSeoulW}, Sokcho ${tSokchoW}`);
  // 여름에는 위도 차가 작음
  const tSeoulS = normalTempC(jul15, 15, 37.5665), tJejuS = normalTempC(jul15, 15, 33.5);
  assert.ok(Math.abs(tJejuS - tSeoulS) < 2, `summer temp diff small: Seoul ${tSeoulS}, Jeju ${tJejuS}`);

  // 한강 바람길은 서울 경도(126.98E) 근처에서만 작동하고 강릉(128.9E)에는 번지지 않음
  const O = { lat: 37.5665, lon: 126.978, kx: 88200, kz: 111000 };
  const W = createWeatherSystem({ scene: new THREE.Scene(), origin: O, autoFetch: false });
  const wHan = W.getWindVector(0, 10, (37.5665 - 37.532) * O.kz, { x: 0, y: 0, z: 0 });
  const wGangneung = W.getWindVector((128.9 - O.lon) * O.kx, 10, (37.5665 - 37.532) * O.kz, { x: 0, y: 0, z: 0 });
  const spdHan = Math.hypot(wHan.x, wHan.z), spdGn = Math.hypot(wGangneung.x, wGangneung.z);
  assert.ok(spdHan > spdGn + 3, `Han corridor boosts Seoul (${spdHan.toFixed(2)}) not Gangneung (${spdGn.toFixed(2)})`);
  W.dispose();

  // 위도별 수목 계절: 3월 28일 제주는 봄(spring), 서울,속초는 겨울(bare); 12월 5일 제주는 단풍(autumn), 서울은 겨울(bare)
  const mar28 = Date.UTC(2026, 2, 28, 3);
  assert.equal(treeSeason(mar28, 33.5).k, 'spring', 'Jeju buds in late March');
  assert.equal(treeSeason(mar28, 37.5665).k, 'bare', 'Seoul still bare in late March');
  assert.equal(treeSeason(mar28, 38.2).k, 'bare', 'Sokcho still bare in late March');
  const dec05 = Date.UTC(2026, 11, 5, 3);
  assert.equal(treeSeason(dec05, 33.5).k, 'autumn', 'Jeju retains autumn into early Dec');
  assert.equal(treeSeason(dec05, 37.5665).k, 'bare', 'Seoul bare in Dec');
  assert.equal(seasonTint({ k: 'summer', a: 0 })[0], 1);

  // 지역 계절 연출: 제주 겨울 바닷바람, 남부 장마 소나기, 강원 겨울 눈, 미세먼지 나쁨 판정
  assert.equal(pickRule('제주 제주시', 1, 'noon')?.id, 'jeju-wind');
  assert.equal(pickRule('제주 서귀포시', 12, 'morning')?.mode, 'wind');
  assert.equal(pickRule('광주', 7, 'sunset')?.id, 'jangma-rain');
  assert.equal(pickRule('전남 여수시', 6, 'sunset')?.mode, 'rain');
  assert.equal(pickRule('강원 속초시', 1, 'noon')?.mode, 'snow');
  assert.ok(SEASON_RULES.length >= 5);
  assert.equal(liveMode({ weather_code: 0 }, 0, 2, { pm25: 40, pm10: 50 }), 'haze');
  assert.equal(dustBad({ pm25: 36 }), true);
}

// 3. 한국 거리 A형 입간판 (문구, 배치, 모프, GPU 해제)
{
  assert.ok(BOARD_TEXTS.length >= 8, 'at least 8 authentic Korean board designs');
  for (const [l1, l2, bg, fg, acc] of BOARD_TEXTS) {
    assert.ok(/[가-힣]/.test(l1) && /[가-힣]/.test(l2), `Korean text: ${l1} / ${l2}`);
    assert.ok(!/[\u00b7\u2013\u2014]/.test(l1 + l2), 'no forbidden punctuation');
    assert.ok(bg.startsWith('#') && fg.startsWith('#') && acc.startsWith('#'));
  }
  // 합성 상가 면 30개 -> 일부 선택, 유효한 kind, 도로/건물/경사 회피
  const faces = Array.from({ length: 30 }, (_, i) => ({
    ax: i * 12, az: 10, bx: i * 12 + 8, bz: 10, nx: 0, nz: 1, col: [0.8, 0.7, 0.6],
  }));
  const placed = placeBoards({
    faces, rd: () => false, bAt: () => [], H: () => 5, ter: () => true, rm: [], tx: 0, tz: 0,
  });
  assert.ok(placed.length >= 3, `placed ${placed.length} boards`);
  for (const b of placed) {
    assert.ok(Number.isInteger(b.kind) && b.kind >= 0 && b.kind < BOARD_TEXTS.length, `valid kind ${b.kind}`);
    assert.equal(b.y, 5, 'grounded cleanly at sidewalk height');
  }
  // 급경사(>0.25m)나 차도 위에서는 배치 생략
  assert.equal(placeBoards({ faces, rd: () => true, bAt: () => [], H: () => 5, ter: () => true, rm: [], tx: 0, tz: 0 }).length, 0, 'skips carriageway');
  assert.equal(placeBoards({ faces, rd: () => false, bAt: () => [], H: x => x * 0.8, ter: () => true, rm: [], tx: 0, tz: 0 }).length, 0, 'skips steep slope');

  // 런타임 생성 및 GPU 해제(mesh, geometry, material, CanvasTexture)
  const scene = new THREE.Scene();
  const layer = createSidewalkBoards({
    scene,
    streamer: { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} },
    coll: new ChunkCollider(), isLowSpec: () => false, heightAt: () => 0,
  });
  assert.equal(layer.mesh.material.map.image.width, 192 * BOARD_TEXTS.length, 'one atlas cell per board design');
  assert.ok(layer.mesh.instanceColor && !layer.mesh.morphTexture, 'the instance colour picks the design');
  assert.ok(layer.mesh.material.map instanceof THREE.CanvasTexture, 'has canvas atlas texture');
  let disposed = 0;
  for (const r of [layer.mesh, layer.mesh.geometry, layer.mesh.material, layer.mesh.material.map]) {
    r.addEventListener('dispose', () => disposed++);
  }
  layer.dispose();
  layer.dispose();
  assert.equal(scene.children.length, 0);
  assert.equal(disposed, 4, 'disposes mesh, geometry, material, and atlas texture exactly once');
}

// 4. 한국 아파트 동 번호 (단지별 101~318동, 경사지 중심 높이, 근접 인접 건물 차폐, GPU 해제)
{
  const slab = (cx, cz, top, w = 60, d = 14) => ({
    k: 1, pts: [cx - w / 2, cz - d / 2, cx + w / 2, cz - d / 2, cx + w / 2, cz + d / 2, cx - w / 2, cz + d / 2],
    x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, top,
  });
  // 여러 단지에서 100/200/300번대 동 번호 생성 확인
  const dongs = new Set();
  for (let gx = 0; gx < 6; gx++) {
    const b = slab(gx * 300 + 100, 100, 45);
    const glyphs = placeNumbers({ coll: [b], bAt: () => [], H: () => 0, kr: false });
    assert.equal(glyphs.length, 8, '4 glyphs on each of 2 side walls');
    const face = glyphs.slice(0, 4);
    assert.equal(face[3].g, 10, 'ends with 동');
    const num = Number(face.slice(0, 3).map(x => x.g).join(''));
    assert.ok(num >= 101 && num <= 318 && (num % 100) >= 1 && (num % 100) <= 18, `authentic Korean dong number: ${num}동`);
    dongs.add(Math.floor(num / 100));
  }
  assert.ok(dongs.size >= 2, `multiple danji prefixes: ${[...dongs].join(',')}`);

  // 근접 인접 건물(측벽 앞 1m에 더 높은 건물)이 있으면 그 측벽 동 번호는 생략
  const mainB = slab(100, 100, 45);
  const blocker = slab(138, 100, 50, 14, 20); // x = 131..145 -> mainB 동쪽 측벽(x=130)에서 1m 앞
  const occluded = placeNumbers({ coll: [mainB], bAt: () => [blocker], H: () => 0, kr: false });
  assert.equal(occluded.length, 4, 'only unoccluded side wall gets dong number');

  // 경사지 중심 높이 판정: 모서리(x0)는 낮아도 중심 기준 30m 미만이면 서울 규칙(kr=false)에서 제외
  const sloped = slab(100, 100, 35);
  const Hslope = x => x < 80 ? 0 : 10; // 중심 x=100 지반 10m -> 실제 높이 25m
  assert.equal(placeNumbers({ coll: [sloped], bAt: () => [], H: Hslope, kr: false }).length, 0, 'uses centroid height on slopes');

  // 런타임 GPU 해제
  const scene = new THREE.Scene();
  const aptLayer = createAptNumbers({
    scene,
    streamer: { root: { children: [] }, mats: {}, committedCount: 1, hasTerrainAt: () => true, *roadWaysAround() {} },
    coll: new ChunkCollider(), isLowSpec: () => false, heightAt: () => 0,
  });
  let aptDisposed = 0;
  for (const r of [aptLayer.mesh, aptLayer.mesh.geometry, aptLayer.mesh.material, aptLayer.mesh.material.map]) {
    r.addEventListener('dispose', () => aptDisposed++);
  }
  aptLayer.dispose();
  assert.equal(aptDisposed, 4, 'apt numbers disposes mesh, geometry, material, and atlas texture');
}

console.log('[PASS] kr-atmosphere-street-realism: solar across Korea, regional climate/season, Korean A-frame boards, apartment dong numbers, GPU disposal');
process.exit(0);
