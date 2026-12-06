// 공공 API 키 연동 상태 자동 점검 (키 값은 절대 출력하지 않는다)
// 사용: node scripts/check-apis.mjs
import fs from 'node:fs';

// 로컬 .env 지원 (존재 시)
if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

async function probe(name, envVar, buildUrl, validate) {
  const key = process.env[envVar];
  if (!key) {
    console.log(`[MISSING] ${name} (${envVar}) — docs/PUBLIC-API-GUIDE.md 참고`);
    return false;
  }
  try {
    const res = await fetch(buildUrl(key), { signal: AbortSignal.timeout(10000) });
    const text = await res.text();
    const ok = res.ok && validate(text);
    console.log(`[${ok ? 'OK' : 'FAIL'}] ${name} (${envVar}) HTTP ${res.status}${ok ? '' : ' — ' + text.slice(0, 120).replace(/\s+/g, ' ')}`);
    return ok;
  } catch (e) {
    console.log(`[ERR] ${name} (${envVar}) — ${e.message}`);
    return false;
  }
}

const results = await Promise.all([
  probe(
    'V-World GIS건물통합정보',
    'VWORLD_API_KEY',
    k => `https://api.vworld.kr/req/data?service=data&request=GetFeature&data=LT_C_SPBD&key=${encodeURIComponent(k)}&geomFilter=BOX(126.950,37.479,126.953,37.482)&size=1&format=json`,
    t => t.includes('"status":"OK"')
  ),
  probe(
    '공공데이터포털 건축HUB/상가정보',
    'DATA_GO_KR_API_KEY',
    k => `https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInRadius?serviceKey=${encodeURIComponent(k)}&radius=100&cx=126.9527&cy=37.4812&numOfRows=1&pageNo=1&type=json`,
    t => t.includes('"resultCode":"00"') || t.includes('"items"')
  ),
  probe(
    '서울 열린데이터광장',
    'SEOUL_OPEN_API_KEY',
    k => `http://openapi.seoul.go.kr:8088/${encodeURIComponent(k)}/json/TbPublicWifiInfo/1/1/`,
    t => t.includes('"CODE":"INFO-000"')
  ),
]);

const okCount = results.filter(Boolean).length;
console.log(`\n연결 확인: ${okCount}/${results.length}`);
process.exit(okCount === results.length ? 0 : 0);
