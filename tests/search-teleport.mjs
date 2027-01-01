// Unit tests for Spotlight Seoul Place Search, Naver/Kakao/Google URL parsing, EPSG:3857<->WGS84 math & Korean chosung matching
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';

registerHooks({
  load(url, ctx, next) {
    if (url.endsWith('.css')) return { format: 'module', source: '', shortCircuit: true };
    return next(url, ctx);
  },
});

const {
  SEOUL_BOUNDS,
  inSeoul,
  mercToWgs,
  wgsToMerc,
  buildNaverMapUrl,
  buildKakaoMapUrl,
  toChoseong,
  matchKorean,
  parseExternalMapInput,
} = await import('../src/search/index.js');

// Panning the map must not change where the selected place takes the player.
{
  const place = 'https://www.google.com/maps/place/Busan+City/@37.5665,126.978,14z/data=';
  const pin = '!8m2!3d35.1796123!4d129.0756123!16sabc';
  for (const url of [
    place + pin,
    place + pin.replaceAll('!', '%21'),
    'https://maps.google.com/?ll=37.5665,126.978&q=35.1796123%2C129.0756123',
    'https://www.google.co.kr/maps/search/?api=1&query=35.1796123%2C+129.0756123',
    'https://map.naver.com/p/?c=14132242.10,4506360.50,16&lng=129.0756123&lat=35.1796123',
  ]) {
    const result = parseExternalMapInput(url);
    assert.deepEqual([result.lat, result.lon], [35.1796123, 129.0756123], url);
    assert.equal(result.inSeoul, false);
  }
  assert.equal(parseExternalMapInput(place + pin).label, 'Busan City');
  assert.equal(parseExternalMapInput(place + '!3d35.6762!4d139.6503').outOfBounds, true);
  assert.equal(parseExternalMapInput(place + '!3d35.1!4dinvalid'), null);
  assert.equal(parseExternalMapInput(place + '!3d129!4d35'), null);
}

const haversineM = (la1, lo1, la2, lo2) => {
  const R = 6371000, r = Math.PI / 180;
  const dLa = (la2 - la1) * r, dLo = (lo2 - lo1) * r;
  const a = Math.sin(dLa / 2) ** 2 + Math.cos(la1 * r) * Math.cos(la2 * r) * Math.sin(dLo / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

// Both coordinate orders should reach the northern map, including its northeast.
for (const [lat, lon] of [[39.019318,125.754338],[41.9934043,128.0783021],[42.65,130.4]]) {
  for (const input of [lat + ',' + lon, lon + ',' + lat]) {
    const p = parseExternalMapInput(input);
    assert.ok(p.ok && !p.inSeoul && p.lat === lat && p.lon === lon, input);
  }
}
assert.equal(parseExternalMapInput('44.5,127.0').ok, false);

// 1) Naver Map EPSG:3857 URL -> Seoul City Hall (~37.5665, 126.9780)
{
  const r = parseExternalMapInput('https://map.naver.com/p/?c=14135123.5,4518394.2,16,0,0,0,dh');
  assert.equal(r.ok, true);
  assert.equal(r.source, 'Naver Map');
  assert.ok(Math.abs(r.lat - 37.5665) < 0.001, `lat=${r.lat}`);
  assert.ok(Math.abs(r.lon - 126.9780) < 0.001, `lon=${r.lon}`);

  const r2 = parseExternalMapInput('https://map.naver.com/v5/search/%EA%B0%95%EB%82%A8%EC%97%AD?c=14140645.1,4508757.8,15,0,0,0,dh');
  assert.equal(r2.ok, true);
  assert.equal(r2.label, '강남역');
  assert.ok(Math.abs(r2.lat - 37.4979) < 0.002, `gangnam lat=${r2.lat}`);

  const r3 = parseExternalMapInput('https://map.naver.com/?lng=127.0276&lat=37.4979');
  assert.equal(r3.ok, true);
  assert.ok(Math.abs(r3.lat - 37.4979) < 1e-5 && Math.abs(r3.lon - 127.0276) < 1e-5);
  console.log('[PASS] Naver Map URL parsing (EPSG:3857 Web Mercator + lng/lat)');
}

// 2) KakaoMap URL (link/map/Name,lat,lon & urlX/urlY)
{
  const r = parseExternalMapInput('https://map.kakao.com/link/map/강남역,37.4979,127.0276');
  assert.equal(r.ok, true);
  assert.equal(r.source, 'KakaoMap');
  assert.equal(r.label, '강남역');
  assert.ok(Math.abs(r.lat - 37.4979) < 1e-6 && Math.abs(r.lon - 127.0276) < 1e-6);

  const r2 = parseExternalMapInput('https://map.kakao.com/?urlX=495147&urlY=1129715');
  assert.equal(r2.ok, true);
  assert.equal(r2.source, 'KakaoMap');
  assert.ok(Math.abs(r2.lat - 37.5665) < 0.003 && Math.abs(r2.lon - 126.9780) < 0.003);
  console.log('[PASS] KakaoMap URL parsing (link/map + urlX/urlY)');
}

// 3) Google Maps URL (@lat,lon + q=lat,lon)
{
  const r = parseExternalMapInput('https://www.google.com/maps/place/Lotte+World+Tower/@37.5125,127.1025,17z/data=!3m1!4b1');
  assert.equal(r.ok, true);
  assert.equal(r.source, 'Google Maps');
  assert.equal(r.label, 'Lotte World Tower');
  assert.ok(Math.abs(r.lat - 37.5125) < 1e-6 && Math.abs(r.lon - 127.1025) < 1e-6);

  const r2 = parseExternalMapInput('https://maps.google.com/?q=37.5512,126.9882');
  assert.equal(r2.ok, true);
  assert.ok(Math.abs(r2.lat - 37.5512) < 1e-6 && Math.abs(r2.lon - 126.9882) < 1e-6);
  console.log('[PASS] Google Maps URL parsing (@lat,lon + q=lat,lon)');
}

// 4) Raw lat,lon & swapped lon,lat auto-detection
{
  const a = parseExternalMapInput('37.5665, 126.9780');
  const b = parseExternalMapInput('126.9780, 37.5665');
  assert.equal(a.ok, true);
  assert.equal(b.ok, true);
  assert.equal(a.lat, 37.5665);
  assert.equal(a.lon, 126.9780);
  assert.equal(b.lat, 37.5665);
  assert.equal(b.lon, 126.9780);
  assert.equal(parseExternalMapInput('강남역'), null);
  console.log('[PASS] Raw coordinates & swapped lon,lat auto-detection');
}

// 5) Nationwide Korea acceptance & overseas bounds rejection
{
  assert.equal(inSeoul(37.5665, 126.9780), true);
  assert.equal(inSeoul(35.1796, 129.0756), false); // Busan is outside Seoul 25-gu
  assert.equal(SEOUL_BOUNDS.latMin, 37.41);
  assert.equal(SEOUL_BOUNDS.lonMax, 127.20);

  const busan = parseExternalMapInput('35.1796, 129.0756');
  assert.equal(busan.ok, true);
  assert.equal(busan.inSeoul, false);
  assert.equal(busan.outOfBounds, false);

  const tokyoUrl = parseExternalMapInput('https://www.google.com/maps/@35.6762,139.6503,15z');
  assert.equal(tokyoUrl.ok, false);
  assert.equal(tokyoUrl.outOfBounds, true);
  console.log('[PASS] Nationwide Korea bounds acceptance & overseas rejection');
}

// 6) Reverse Naver Map EPSG:3857 & KakaoMap URL round-trip (< 1m accuracy)
{
  const pts = [
    ['서울시청', 37.5665, 126.9780],
    ['강남역', 37.4979, 127.0276],
    ['롯데월드타워', 37.5125, 127.1025],
    ['서울대학교', 37.4666, 126.9483],
    ['여의도공원', 37.5262, 126.9222],
  ];
  for (const [name, lat, lon] of pts) {
    const { mx, my } = wgsToMerc(lat, lon);
    const back = mercToWgs(mx, my);
    assert.ok(haversineM(lat, lon, back.lat, back.lon) < 0.01, `${name} merc round-trip drifted`);

    const nvUrl = buildNaverMapUrl(lat, lon, 16);
    assert.ok(nvUrl.startsWith('https://map.naver.com/p/?c='));
    const parsedNv = parseExternalMapInput(nvUrl);
    assert.equal(parsedNv.ok, true);
    const errNv = haversineM(lat, lon, parsedNv.lat, parsedNv.lon);
    assert.ok(errNv < 1.0, `${name} Naver URL round-trip error ${errNv.toFixed(3)}m >= 1m`);

    const kkUrl = buildKakaoMapUrl(lat, lon, name);
    const parsedKk = parseExternalMapInput(kkUrl);
    assert.equal(parsedKk.ok, true);
    assert.equal(parsedKk.label, name);
    const errKk = haversineM(lat, lon, parsedKk.lat, parsedKk.lon);
    assert.ok(errKk < 1.0, `${name} Kakao URL round-trip error ${errKk.toFixed(3)}m >= 1m`);
  }
  console.log('[PASS] Reverse Naver Map (EPSG:3857) & KakaoMap URL round-trip (< 1m accuracy)');
}

// 7) Korean chosung matching
{
  assert.equal(toChoseong('강남역'), 'ㄱㄴㅇ');
  assert.equal(toChoseong('서울대학교'), 'ㅅㅇㄷㅎㄱ');
  assert.equal(toChoseong('반포대교'), 'ㅂㅍㄷㄱ');
  assert.equal(matchKorean('강남역', 'ㄱㄴㅇ'), true);
  assert.equal(matchKorean('서울대학교 관악캠퍼스', 'ㅅㅇㄷ'), true);
  assert.equal(matchKorean('반포대교', 'ㅂㅍㄷㄱ'), true);
  assert.equal(matchKorean('여의도공원', 'ㅇㅇㄷ'), true);
  assert.equal(matchKorean('롯데월드타워', '롯데 타워') || matchKorean('롯데월드타워', 'ㄹㄷㅇㄷ'), true);
  assert.equal(matchKorean('강남역', '홍대'), false);
  console.log('[PASS] Korean chosung & full-text search matching');
}

console.log('\nALL search-teleport unit tests PASSED!');
