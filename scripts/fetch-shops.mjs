// 공공데이터포털 소상공인시장진흥공단 상가(상권)정보 수집기 → raw/shops/shops.json
// storeListInDong(시군구별)으로 호출 횟수를 10배 줄여 429 없이 서울 자치구 전체 상가를 수집한다.
// 사용: node scripts/fetch-shops.mjs [--sigungu=11620] [--all-seoul] [--out=raw/shops/shops.json]
// 필요 환경변수: DATA_GO_KR_API_KEY
import fs from 'node:fs';
import path from 'node:path';

if (fs.existsSync('.env')) {
  for (const line of fs.readFileSync('.env', 'utf8').split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
  }
}

const KEY = process.env.DATA_GO_KR_API_KEY;
if (!KEY) {
  console.error('Missing DATA_GO_KR_API_KEY. 시크릿 카드 또는 .env에 키를 설정하세요 (docs/PUBLIC-API-GUIDE.md).');
  process.exit(1);
}

export const SEOUL_SIGUNGU = {
  '11110': '종로구', '11140': '중구', '11170': '용산구', '11200': '성동구', '11215': '광진구',
  '11230': '동대문구', '11260': '중랑구', '11290': '성북구', '11305': '강북구', '11320': '도봉구',
  '11350': '노원구', '11380': '은평구', '11410': '서대문구', '11440': '마포구', '11470': '양천구',
  '11500': '강서구', '11530': '구로구', '11545': '금천구', '11560': '영등포구', '11590': '동작구',
  '11620': '관악구', '11650': '서초구', '11680': '강남구', '11710': '송파구', '11740': '강동구',
};

const arg = (name, def) => {
  const f = process.argv.find(a => a.startsWith(`--${name}=`));
  return f ? f.slice(name.length + 3) : def;
};

const ALL_SEOUL = process.argv.includes('--all-seoul');
const CODES = ALL_SEOUL ? Object.keys(SEOUL_SIGUNGU) : arg('sigungu', '11620').split(',');
const OUT = arg('out', 'raw/shops/shops.json');
const CACHE_DIR = arg('cache', 'raw/shops/sigungu');
const MAX_PAGES = Number(arg('max-pages', '40'));

fs.mkdirSync(path.dirname(OUT), { recursive: true });
fs.mkdirSync(CACHE_DIR, { recursive: true });

function categoryOf(lclsCd = '', mclsNm = '') {
  if (lclsCd === 'I2' || /음식|카페|커피|치킨|분식|주점/.test(mclsNm)) return 'food';
  if (lclsCd === 'G2' || /편의점|마트|약국|소매/.test(mclsNm)) return 'retail';
  if (lclsCd === 'Q1' || /병원|의원|치과|한의원/.test(mclsNm)) return 'medical';
  if (lclsCd === 'P1' || /학원|교육/.test(mclsNm)) return 'edu';
  if (lclsCd === 'S2' || /미용|세탁|수리|부동산/.test(mclsNm)) return 'service';
  return 'etc';
}

async function fetchDongPage(sigunguCd, pageNo) {
  // 프록시 http_secret 치환 호환을 위해 KEY는 그대로 삽입한다
  const url = `https://apis.data.go.kr/B553077/api/open/sdsc2/storeListInDong?serviceKey=${KEY}&divId=signguCd&key=${sigunguCd}&numOfRows=1000&pageNo=${pageNo}&type=json`;
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
      if (res.status === 429) {
        await new Promise(r => setTimeout(r, 1500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const json = await res.json();
      const code = json?.header?.resultCode;
      if (code === '03') return { items: [], totalCount: 0 };
      if (code && code !== '00') throw new Error(`API ${code}: ${json?.header?.resultMsg || ''}`);
      const body = json?.body || {};
      return { items: body.items || [], totalCount: Number(body.totalCount || 0) };
    } catch (err) {
      if (attempt === 3) throw err;
      await new Promise(r => setTimeout(r, 1000 * (attempt + 1)));
    }
  }
  return { items: [], totalCount: 0 };
}

const seen = new Set();
const shops = [];

for (const code of CODES) {
  const guName = SEOUL_SIGUNGU[code] || code;
  const cf = path.join(CACHE_DIR, `${code}.json`);
  let rows;
  if (fs.existsSync(cf)) {
    rows = JSON.parse(fs.readFileSync(cf, 'utf8'));
    console.log(`[CACHE] ${guName}(${code}): ${rows.length.toLocaleString()} shops`);
  } else {
    rows = [];
    const p1 = await fetchDongPage(code, 1);
    const totalPages = Math.min(MAX_PAGES, Math.ceil(p1.totalCount / 1000));
    console.log(`[FETCH] ${guName}(${code}): totalCount=${p1.totalCount.toLocaleString()} (${totalPages} pages)`);
    const pushItems = items => {
      for (const it of items) {
        const lon = Number(it.lon), lat = Number(it.lat);
        if (!Number.isFinite(lon) || !Number.isFinite(lat)) continue;
        rows.push({
          id: String(it.bizesId || ''),
          name: String(it.bizesNm || '').trim(),
          branch: String(it.brchNm || '').trim(),
          cat: categoryOf(it.indsLclsCd, it.indsMclsNm),
          sub: String(it.indsSclsNm || it.indsMclsNm || '').trim(),
          floor: String(it.flrNo || '').trim(),
          gu: guName,
          lon, lat,
        });
      }
    };
    pushItems(p1.items);
    for (let pg = 2; pg <= totalPages; pg++) {
      await new Promise(r => setTimeout(r, 320));
      const pn = await fetchDongPage(code, pg);
      pushItems(pn.items);
      if (pg % 5 === 0 || pg === totalPages) {
        console.log(`  ${guName} page ${pg}/${totalPages} (${rows.length.toLocaleString()} shops)`);
      }
    }
    fs.writeFileSync(cf, JSON.stringify(rows));
  }

  for (const s of rows) {
    if (!s.name) continue;
    const key = s.id || `${s.name}:${s.lon.toFixed(5)},${s.lat.toFixed(5)}`;
    if (seen.has(key)) continue;
    seen.add(key);
    shops.push(s);
  }
}

fs.writeFileSync(OUT, JSON.stringify({
  source: '소상공인시장진흥공단 상가(상권)정보 (storeListInDong)',
  sigungu: CODES,
  fetched: new Date().toISOString(),
  count: shops.length,
  rows: shops,
}));
console.log(`Saved ${shops.length.toLocaleString()} shops → ${OUT}`);
