// Nationwide Korean navigation, search and road romanization unit tests
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  },
});

import { romanizeKo, romanizeRoadName } from '../src/road-name-roman.js';
const {
  matchKorean,
  toChoseong,
  rankSearchMatch,
  buildNaverMapUrl,
  buildKakaoMapUrl,
  createSearchManager,
} = await import('../src/search/index.js');

// 1) Revised Romanization of Korean phonology & nationwide road suffixes
{
  const koCases = [
    ['종로', 'jongno'],
    ['광화문', 'gwanghwamun'],
    ['신림', 'sillim'],
    ['한남', 'hannam'],
    ['선릉', 'seolleung'],
    ['별내', 'byeollae'],
    ['월내', 'wollae'],
    ['설날', 'seollal'],
    ['왕십리', 'wangsimni'],
    ['독립문', 'dongnimmun'],
    ['해돋이', 'haedoji'],
    ['같이', 'gachi'],
    ['좋고', 'joko'],
    ['놓다', 'nota'],
    ['북한산', 'bukhansan'],
    ['황령', 'hwangnyeong'],
  ];
  for (const [ko, expected] of koCases) {
    assert.equal(romanizeKo(ko), expected, `romanizeKo(${ko})`);
  }

  const roadCases = [
    ['세종대로', 'Sejong-daero'],
    ['종로', 'Jong-ro'],
    ['신림로', 'Sillim-ro'],
    ['선릉로', 'Seolleung-ro'],
    ['관악로14길', 'Gwanak-ro 14-gil'],
    ['세종대로9가길', 'Sejong-daero 9ga-gil'],
    ['해운대로570번길', 'Haeundae-ro 570beon-gil'],
    ['서면로68번길', 'Seomyeon-ro 68beon-gil'],
    ['중앙대로691번길', 'Jungang-daero 691beon-gil'],
    ['수영1번길', 'Suyeong 1beon-gil'],
    ['중앙1길', 'Jungang 1-gil'],
    ['남부순환로', 'Nambusunhwan-ro'],
    ['제주해안로', 'Jejuhaean-ro'],
    ['중앙로', 'Jungang-ro'],
    ['산업로', 'Saneop-ro'],
    ['별내로', 'Byeollae-ro'],
    ['광안대교', 'Gwangan Bridge'],
    ['한남대교', 'Hannam Bridge'],
    ['수영교', 'Suyeong Bridge'],
    ['잠수교', 'Jamsu Bridge'],
    ['황령터널', 'Hwangnyeong Tunnel'],
    ['아현고가차도', 'Ahyeon Overpass'],
    ['부산역지하차도', 'Busanyeok Underpass'],
    ['서면로터리', 'Seomyeon Rotary'],
    ['공업탑로터리', 'Gongeoptap Rotary'],
    ['광화문사거리', 'Gwanghwamun Intersection'],
    ['신촌오거리', 'Sinchon Five-way Intersection'],
    ['삼각지삼거리', 'Samgakji Junction'],
    ['청주육거리', 'Cheongju Six-way Intersection'],
    ['판교교차로', 'Pangyo Intersection'],
    ['판교나들목', 'Pangyo IC'],
    ['서부산IC', 'Seobusan IC'],
    ['신갈분기점', 'Singal JC'],
    ['회덕JC', 'Hoedeok JC'],
    ['경부고속도로', 'Gyeongbu Expressway'],
    ['부산도시고속도로', 'Busan Urban Expressway'],
    ['서울대학교', 'Seouldaehakgyo'],
  ];
  for (const [ko, expected] of roadCases) {
    assert.equal(romanizeRoadName(ko), expected, `romanizeRoadName(${ko})`);
  }
  console.log('[PASS] Nationwide Korean road romanization & Revised Romanization phonology');
}

// 2) Nationwide navigation: no Seoul-only fetch outside Seoul, realistic ETA & turn-by-turn
{
  let fetchCount = 0;
  const origDoc = globalThis.document;
  const origFetch = globalThis.fetch;
  const origRaf = globalThis.requestAnimationFrame;
  globalThis.document = { baseURI: 'http://example.invalid/' };
  globalThis.fetch = async () => { fetchCount++; return { ok: false }; };
  globalThis.requestAnimationFrame = f => setTimeout(f, 0);

  try {
    const {
      plan,
      cellOf,
      SPEED_KMH,
      estimateEta,
      buildTurnByTurn,
      routeSummary,
      formatDistance,
      formatDuration,
    } = await import('../public/nav/nav.js');

    // Busan coordinates in world meters (~190000, ~265000): outside Seoul bounds
    const bx = 190000, bz = 265000;
    const pos = [], det = [], tri = [];
    const quad = (x0, z0, x1, z1, d) => {
      const b = pos.length / 3;
      pos.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1);
      det.push(d, d, d, d);
      tri.push(b, b + 1, b + 2, b, b + 2, b + 3);
    };
    quad(bx, bz + 40, bx + 200, bz + 60, 0);
    quad(bx, bz + 36, bx + 200, bz + 40, 1);
    quad(bx, bz + 60, bx + 200, bz + 64, 1);
    quad(bx + 120, bz + 40, bx + 124, bz + 60, 2); // Drawn crosswalk in Busan
    const norm = new Float32Array(pos.length);
    for (let i = 1; i < norm.length; i += 3) norm[i] = 1;
    const pk = { pos: new Float32Array(pos), norm, idx: new Uint32Array(tri), detail: new Float32Array(det) };
    const tx = Math.floor(bx / 500), tz = Math.floor(bz / 500);
    const collider = { byChunk: new Map(), extra: [], _p: new Map([[tx * 65536 + tz, pk]]) };
    const G = { streamer: { collider }, heightAt: () => 0, coverAt: () => 0, keys: new Set(), st: { mode: 'walk', pos: { x: bx + 110, z: bz + 30 }, camYaw: 0 } };

    const r = await plan(G, bx + 110, bz + 30, bx + 130, bz + 70, { cache: false });
    assert.equal(r.ok, true, 'Busan route found');
    assert.equal(fetchCount, 0, 'Must not fetch Seoul-only crossing/intersection files in Busan');
    let onXw = 0;
    for (let i = 1; i < r.pts.length; i++) {
      const [ax, az] = r.pts[i - 1], [cx, cz] = r.pts[i], L = Math.hypot(cx - ax, cz - az);
      for (let s = 0; s < L; s += 0.5) {
        const id = cellOf(r.grid, ax + (cx - ax) * s / L, az + (cz - az) * s / L);
        if (id >= 0 && r.grid.kind[id] === 3) onXw++;
      }
    }
    assert.ok(onXw > 20, `Busan drawn crosswalk used (onXw=${onXw})`);

    // Realistic ETA speeds & signal delay allowance
    assert.equal(SPEED_KMH.walk, 4.5);
    assert.ok(SPEED_KMH.urban >= 25 && SPEED_KMH.urban <= 40);
    assert.ok(SPEED_KMH.expressway >= 85 && SPEED_KMH.expressway <= 110);

    const walkEta = estimateEta(900, { mode: 'walk' });
    assert.equal(walkEta.estimated, true);
    assert.equal(walkEta.speedKmh, 4.5);
    assert.ok(walkEta.signalDelaySec > 0, 'Urban walk includes signal delay');
    assert.ok(walkEta.minutes >= 12 && walkEta.minutes <= 16, `900m walk ETA ${walkEta.minutes}m`);
    assert.ok(walkEta.ko.includes('분') && walkEta.en.includes('min'));

    const urbanEta = estimateEta(10000, { mode: 'urban' });
    const expEta = estimateEta(10000, { mode: 'expressway' });
    assert.ok(urbanEta.signalDelaySec > 0, 'Urban driving includes signal delay');
    assert.equal(expEta.signalDelaySec, 0, 'Expressway has zero traffic signal delay');
    assert.ok(expEta.totalSec < urbanEta.totalSec, 'Expressway faster than urban driving');
    assert.ok(urbanEta.totalSec < estimateEta(10000, { mode: 'walk' }).totalSec, 'Driving faster than walking');

    assert.deepEqual(formatDistance(247), { ko: '250m', en: '250 m' });
    assert.deepEqual(formatDistance(1450), { ko: '1.5km', en: '1.5 km' });
    assert.deepEqual(formatDuration(30), { ko: '1분 미만', en: 'under 1 min' });
    assert.deepEqual(formatDuration(4500), { ko: '약 1시간 15분', en: 'about 1 hr 15 min' });

    // Turn-by-turn Korean/English readability (+x East, -z North)
    const poly = [
      [0, 0],
      [0, -100],     // North 100m
      [0, -250],     // Continue North 150m (should merge into 250m depart)
      [200, -250],   // Turn right (East) 200m
      [200, -450],   // Turn left (North) 200m
      [200, -350],   // U-turn (South) 100m
    ];
    const steps = buildTurnByTurn(poly, {
      roadNames: ['해운대로', '해운대로', '광안해변로', '수영로', '수영로'],
      roadNamesEn: ['Haeundae-ro', 'Haeundae-ro', 'Gwanganhaebyeon-ro', 'Suyeong-ro', 'Suyeong-ro'],
      destination: '해운대해수욕장',
      destinationEn: 'Haeundae Beach',
    });
    assert.equal(steps[0].action, 'depart');
    assert.equal(steps[0].distanceM, 250, 'Consecutive straight legs on same road merged');
    assert.equal(steps[1].action, 'right');
    assert.ok(steps[1].ko.includes('우회전') && steps[1].en.includes('Turn right'));
    assert.equal(steps[2].action, 'left');
    assert.ok(steps[2].ko.includes('좌회전') && steps[2].en.includes('Turn left'));
    assert.equal(steps[3].action, 'uturn');
    assert.ok(steps[3].ko.includes('유턴') && steps[3].en.includes('U-turn'));
    assert.equal(steps.at(-1).action, 'arrive');
    assert.equal(steps.at(-1).ko, '해운대해수욕장 도착');
    assert.equal(steps.at(-1).en, 'Arrive at Haeundae Beach');
    for (const st of steps) {
      assert.ok(!/[\u2013\u2014\u00B7]/.test(st.ko + st.en), 'No forbidden punctuation in guidance');
    }

    const sum = routeSummary(poly, { mode: 'walk', destination: '해운대해수욕장', destinationEn: 'Haeundae Beach' });
    assert.equal(sum.distanceM, 750);
    assert.equal(sum.estimated, true);
    assert.equal(sum.steps.length, 5);
    console.log('[PASS] Nationwide nav: Busan routing without Seoul fetch, ETA & bilingual turn-by-turn');
  } finally {
    globalThis.document = origDoc;
    globalThis.fetch = origFetch;
    globalThis.requestAnimationFrame = origRaf;
  }
}

// 3) Nationwide search: mixed choseong, multi-token, romanized English & ranking
{
  assert.equal(toChoseong('부산역'), 'ㅂㅅㅇ');
  assert.equal(matchKorean('강남역', 'ㄱㄴㅇ'), true);
  assert.equal(matchKorean('강남역', '강남ㅇ'), true, 'Mixed syllable + choseong');
  assert.equal(matchKorean('해운대해수욕장', '해운ㄷ'), true, 'Mixed syllable + choseong');
  assert.equal(matchKorean('부산역', '부산ㅇ'), true, 'Mixed syllable + choseong');
  assert.equal(matchKorean('강남역', '강남 역'), true, 'Spacing insensitive');
  assert.equal(matchKorean('롯데월드타워', '롯데 타워'), true, 'Multi-token match');
  assert.equal(matchKorean('부산 해운대해수욕장', '부산 해수욕장'), true, 'Multi-token city + place');
  assert.equal(matchKorean('대전역 경부선 KTX', '대전 ktx'), true, 'Korean + Latin multi-token');
  assert.equal(matchKorean('강남역', '홍대'), false);

  // Nationwide ranking: exact/prefix match in Busan or Jeju beats closer Seoul subtitle match
  const busanCity = ['부산', '광역시', 'l', 190000, 265000];
  const busanTower = ['부산타워', '부산 명소', 'l', 190500, 265200];
  const busanSta = ['부산역', '경부선 KTX', 's', 190100, 265100];
  const seoulSub = ['남대문국밥', '부산 돼지국밥', 'l', 500, 500];

  assert.ok(rankSearchMatch(busanCity, '부산', 325) < rankSearchMatch(busanTower, '부산', 325));
  const palace = ['광화문, 경복궁', '종로구', 'l'];
  assert.ok(rankSearchMatch(palace, '광화문', 16) < rankSearchMatch(['광화문 교보빌딩'], '광화문', 15));
  assert.ok(rankSearchMatch(palace, '광화문', 16) < rankSearchMatch(['광화문,을지로 도심 나이트 서킷'], '광화문', 14));
  assert.ok(rankSearchMatch(['경복궁'], '경복궁', 17) < rankSearchMatch(palace, '경복궁', 16));
  assert.ok(rankSearchMatch(busanTower, '부산', 325) < rankSearchMatch(busanSta, '부산', 325));
  assert.ok(rankSearchMatch(busanSta, '부산', 325) < rankSearchMatch(seoulSub, '부산', 0.7));

  // Romanized English ranking from Seoul without window.__i18n
  assert.ok(rankSearchMatch(busanCity, 'busan', 325) < rankSearchMatch(busanTower, 'busan', 325));
  assert.ok(rankSearchMatch(busanTower, 'busan', 325) < rankSearchMatch(busanSta, 'busan', 325));
  assert.ok(rankSearchMatch(busanSta, 'busan', 325) < rankSearchMatch(seoulSub, 'busan', 0.7));

  // End-to-end createSearchManager test for romanized nationwide search without window.__i18n
  const byId = new Map();
  const makeEl = (tag, id = '') => {
    const el = {
      tagName: tag.toUpperCase(), id, className: '', dataset: {}, textContent: '', value: '', href: '',
      _html: '', get innerHTML() { return this._html; }, set innerHTML(v) { this._html = v; },
      focus() {}, select() {}, closest: () => null,
    };
    if (id) byId.set(id, el);
    return el;
  };
  const rt = makeEl('div', 'sw-srch');
  rt.dataset = { k: 'sw_test_nw', oob: '범위 밖', nom: 'https://example.invalid/?q=', f: '' };
  const inp = makeEl('input', 'sw-inp');
  const t0 = makeEl('button', 'sw-t0'); t0.dataset.t = 'a';
  const ls = makeEl('div', 'sw-list');
  makeEl('div', 'sw-cur'); makeEl('a', 'sw-nv'); makeEl('a', 'sw-kk');
  const wh = makeEl('div', 'where'); wh.textContent = '서울특별시 중구';

  const origDoc = globalThis.document, origLS = globalThis.localStorage, origFetch = globalThis.fetch, origWin = globalThis.window;
  const store = {};
  globalThis.localStorage = new Proxy(store, { get: (t, k) => t[k], set: (t, k, v) => ((t[k] = String(v)), true) });
  globalThis.fetch = async () => ({ json: async () => [] });
  globalThis.document = { body: makeEl('body'), getElementById: id => byId.get(id) || null, exitPointerLock: () => {} };
  delete globalThis.window;

  try {
    const manifest = { origin: { lat: 37.5665, lon: 126.9780, kx: 88255, kz: 110950 }, zones: [] };
    const st = { pos: { x: 0, z: 0 } };
    const teleports = [];
    const mgr = createSearchManager({
      manifest, st,
      teleport: async (x, z, label) => { teleports.push({ x, z, label }); },
      onToast: () => {},
      bridges: [],
      map: {
        pool: [
          { n: '남대문국밥', s: '부산 돼지국밥', c: 'l', x: 500, z: 500 },
          { n: '부산', s: '광역시', c: 'l', x: 190000, z: 265000 },
          { n: '부산역', s: '경부선 KTX', c: 's', x: 190100, z: 265100 },
          { n: '해운대해수욕장', s: '부산 사진 명소', c: 'p', x: 196000, z: 266000 },
          { n: '동대구역', s: '대구 KTX', c: 's', x: 140000, z: 185000 },
          { n: '대전역', s: '대전 KTX', c: 's', x: 40000, z: 135000 },
          { n: '광주송정역', s: '광주 호남선 KTX', c: 's', x: -16000, z: 270000 },
          { n: '제주국제공항', s: '제주특별자치도', c: 'l', x: -40000, z: 450000 },
          { n: '신림역', s: '2호선', c: 's', x: -4200, z: 9100 },
          { n: '종로', s: '종로구', c: 'l', x: 600, z: -400 },
          { n: '관광안내소', s: '북문', c: 'l', x: 150, z: 100 },
          { n: '관광 안내소', s: '북문 중복', c: 'l', x: 160, z: 120 },
          { n: '관광안내소', s: '남문', c: 'l', x: 150, z: 3500 },
        ],
        ext: (a, o, n) => [buildNaverMapUrl(a, o), buildKakaoMapUrl(a, o, n)],
        mk: matchKorean,
      },
    });

    const picks = [];
    mgr.openModal('관광안내소', dest => picks.push(dest));
    assert.match(ls.innerHTML, /북문/);
    assert.doesNotMatch(ls.innerHTML, /북문 중복/);
    assert.match(ls.innerHTML, /남문/);
    inp.onkeydown({ key: 'Enter', preventDefault() {} });
    assert.equal(mgr.open, false);
    assert.deepEqual(picks, [{ label: '관광안내소', x: 150, z: 100 }]);
    mgr.openModal('부산', dest => picks.push(dest));
    mgr.close();
    mgr.close();
    assert.deepEqual(picks.slice(1), [null], 'cancelling resolves the destination once');
    assert.equal(teleports.length, 0, 'picking a route never teleports the player');

    for (const [query, expectedLabel] of [
      ['busan', '부산'],
      ['haeundae', '해운대해수욕장'],
      ['dongdaegu', '동대구역'],
      ['daejeon', '대전역'],
      ['gwangju', '광주송정역'],
      ['jeju', '제주국제공항'],
      ['sillim', '신림역'],
      ['jongno', '종로'],
      ['해운ㄷ', '해운대해수욕장'],
      ['부산 해수욕장', '해운대해수욕장'],
    ]) {
      const res = await mgr.teleportByInput(query);
      assert.equal(res.ok, true, `teleportByInput(${query}) ok`);
      assert.equal(res.label, expectedLabel, `teleportByInput(${query}) -> ${expectedLabel}`);
      assert.equal(teleports.at(-1).label, expectedLabel, 'normal search still teleports');
    }
    console.log('[PASS] Nationwide search: mixed choseong, multi-token, romanized English & ranking');
  } finally {
    globalThis.document = origDoc;
    globalThis.localStorage = origLS;
    globalThis.fetch = origFetch;
    if (origWin !== undefined) globalThis.window = origWin;
  }
}

console.log('\nALL nav-search-nationwide unit tests PASSED!');
