// 30차: '/' 검색이 흔한 낱말(hospital, 약국, 편의점, cafe ...)을 뜻으로 알아듣고 가까운 곳부터 보여 준다 (번들 밖, 검색 창을 처음 쓸 때 받음).
// - 낱말 뜻 사전: 영어와 한국어 낱말을 한국어 이름 규칙으로 바꾼다. 실제 지도 앱처럼 같은 뜻이면 거리순.
// - 근처 가게: 폰 배달, 버스 앱이 쓰는 상가 자료(청크별 s_*.json, 공공데이터 상가정보)와 큰 지도의 병원, 공원, 시장 이름(seoul-labels.json, Overture).
//   글자를 넣었을 때만, 지금 자리 둘레 3x3 청크(약 1.5 km)를 받는다.
// - 북한 항목: 이름에 북한 지명을 넣었을 때만 위로. 휴전선은 손으로 짚은 꺾은선(추정, 판정용)이다.

// [뜻, 영어 낱말, 한국어 낱말(정규식: 화면 글이 아니라 i18n 추출에서 빠짐), 이름 규칙, 빼는 이름 규칙, 맞는 검색 종류 코드, 가게 업종]
// The local nine cells still use the normal loader. These trades expand
// only across resident regional packs, including their loaded overflow.
const resident = new Set(['fuel', 'homestay', 'mill', 'hardware', 'repair', 'laundry', 'farm-supply', 'equipment', 'vet']);
const C = [
  ['bus-stop', 'bus stop|bus stops|bus shelter|bus shelters', /^(?:버스\s*)?정류(?:장|소)$/, null],
  ['hospital', 'hospital|hospitals|general hospital|medical center|medical centre|emergency room', /^(?:병원|종합병원|응급실|대학병원)$/i, /병원|의료원|메디컬센터/, /동물병원|치과|한방|한의|병원역$/, 'h', 2],
  ['clinic', 'clinic|clinics|doctor|doctors', /^(?:의원|클리닉)$/i, /의원$|의원\s|클리닉|치과|한의원/, null, '', 2],
  ['dentist', 'dentist|dental clinic|dental', /^(?:치과)$/i, /치과/, null, '', 2],
  ['vet', 'vet|veterinary|animal hospital|veterinary clinic', /^(?:동물병원|동물 병원|수의사)$/, /동물병원/, null, '', 2],
  // Trade codes are broad. Require a named sign with an explicit suffix
  // before offering it as a local service. These are not opening hours.
  ['fuel', 'gas station|gas stations|petrol station|fuel station', /^주유소$/, /.+주유소$/, null, '', 1],
  ['homestay', 'guesthouse|guesthouses|guest house|homestay', /^(?:민박|민박집|농어촌민박)$/, /.+민박$/, /낚시|식당|횟집|슈퍼|수퍼|(?:^|[^스])마트|카페|부동산|건설|상회/, '', 5],
  ['mill', 'rice mill|oil mill|grain mill', /^(?:(?:떡|기름|고추|참기름)방앗간|방앗간)$/, /.+(?:떡|기름|고추)방앗간$/, null, '', 0],
  ['hardware', 'hardware store|hardware shop', /^(?:철물점|철물|철물상회|철물건재)$/, /.+철물(?:점|상회|건재)?$/, null, '', 1],
  ['repair', 'auto repair|auto repair shop|car repair|garage', /^(?:카센[터타]|정비소|자동차 ?(?:정비소|공업사|정비))$/, /.+(?:카센[터타]|자동차공업사|자동차정비소)$/, null, '', 4],
  ['laundry', 'laundry|laundromat|dry cleaners', /^(?:세탁소|빨래방)$/, /.+(?:세탁소|빨래방)$/, null, '', 4],
  ['farm-supply', 'farm supplies|agricultural supplies', /^(?:농약사|농약종묘사?|농자재(?:마트)?)$/, /.+(?:농약사|농약종묘사?|농자재(?:마트)?)$/, null, '', 1],
  ['equipment', 'farm machinery|farm equipment', /^농기계(?:수리센터|수리점|수리소|정비소)?$/, /.+농기계(?:수리센터|수리점|수리소|정비소)?$/, null, '', 4, 1],
  ['pharmacy', 'pharmacy|pharmacies|drugstore|drug store|chemist', /^(?:약국)$/i, /약국/, null, '', 2],
  ['convenience', 'convenience store|convenience stores|convenience|cvs|konbini', /^(?:편의점)$/i, /편의점|GS25|^CU|CU\s|CU$|씨유|세븐일레븐|이마트24|미니스톱/i, null, '', 1],
  ['cafe', 'cafe|cafes|coffee|coffee shop|coffee shops', /^(?:카페|커피|커피숍|찻집)$/i, /카페|커피|스타벅스|투썸|이디야|빽다방|메가엠지씨|메가커피|컴포즈|할리스|탐앤탐스|폴바셋|cafe|coffee/i, /낚시|만화|보드|키즈|애견|PC/i, '', 0],
  ['restaurant', 'restaurant|restaurants|food|eat|place to eat', /^(?:식당|음식점|밥집|맛집)$/i, null, null, '', 0],
  ['bakery', 'bakery|bakeries|bread', /^(?:빵집|베이커리|제과점)$/i, /베이커리|제과|파리바게뜨|뚜레쥬르|빵/, null, '', 0],
  ['mart', 'supermarket|grocery|groceries|grocery store|mart', /^(?:마트|슈퍼|슈퍼마켓)$/i, /마트|슈퍼/, null, '', 1],
  ['bank', 'bank|banks|atm', /^(?:은행|에이티엠)$/i, /은행|새마을금고|신협|농협/, /농협.*(?:마트|주유소|공판장|판매장|정미소|농기계|농자재|창고|가공장)(?!.*(?:은행|지점|출장소|ATM|현금인출기))/i],
  ['post', 'post office|post', /^(?:우체국)$/i, /우체국/],
  ['police', 'police|police station|police box', /^(?:경찰서|파출소|지구대|치안센터)$/i, /경찰|파출소|지구대|치안센터/],
  ['school', 'school|schools|elementary school|middle school|high school', /^(?:학교|초등학교|중학교|고등학교)$/i, /학교/, null, 'u', -1],
  ['university', 'university|college|campus', /^(?:대학교|대학|캠퍼스)$/i, /대학교|대학$|캠퍼스/, null, 'u', -1],
  ['park', 'park|parks', /^(?:공원)$/i, /공원/, /공원역$/, '', -1],
  ['station', 'station|stations|subway|subway station|metro|metro station', /^(?:역|지하철역|지하철)$/i, null, null, 's', -1],
  ['market', 'market|markets|traditional market', /^(?:시장|전통시장)$/i, /시장/, /시장(?:역|약국|식당|마트|점)$/],
  ['gym', 'gym|fitness', /^(?:헬스장|헬스|체육관)$/i, /헬스|피트니스|짐$|체육관/],
  ['karaoke', 'karaoke|noraebang', /^(?:노래방|코인노래방)$/i, /노래/],
  ['pc', 'pc bang|pc room|internet cafe', /^(?:피시방|PC방)$/i, /PC|피시/i],
  // 체인 이름: 영어로 넣어도 한국어 간판 이름과 맞게
  ['starbucks', 'starbucks', /^(?:스타벅스)$/i, /스타벅스|starbucks/i],
  ['paiks', "paik's coffee|paiks coffee|paik's|paiks", /^(?:빽다방)$/i, /빽다방/],
  ['ediya', 'ediya|ediya coffee', /^(?:이디야)$/i, /이디야/],
  ['twosome', 'twosome|twosome place|a twosome place', /^(?:투썸|투썸플레이스)$/i, /투썸/],
  ['megacoffee', 'mega coffee|megacoffee|mega mgc coffee', /^(?:메가커피|메가엠지씨커피)$/i, /메가/],
  ['compose', 'compose coffee', /^(?:컴포즈커피|컴포즈)$/i, /컴포즈/],
  ['gs25', 'gs25|gs 25', /^(?:지에스25|GS25)$/i, /GS25|지에스25|지에스 25/i],
  ['cu', 'cu', /^(?:씨유|CU)$/i, /^CU|CU\s|CU$|씨유/],
  ['seven', '7-eleven|7eleven|seven eleven|seven-eleven', /^(?:세븐일레븐)$/i, /세븐일레븐|7-?eleven/i],
  ['emart24', 'emart24|emart 24', /^(?:이마트24)$/i, /이마트24|이마트 24/],
  ['oliveyoung', 'olive young|oliveyoung', /^(?:올리브영)$/i, /올리브영/],
  ['daiso', 'daiso', /^(?:다이소)$/i, /다이소/],
  ['mcdonalds', "mcdonald's|mcdonalds|mcdonald", /^(?:맥도날드)$/i, /맥도날드/],
  ['lotteria', 'lotteria', /^(?:롯데리아)$/i, /롯데리아/],
  ['burgerking', 'burger king|burgerking', /^(?:버거킹)$/i, /버거킹/],
  ['parisbaguette', 'paris baguette|parisbaguette', /^(?:파리바게뜨|파리바게트)$/i, /파리바게/],
  ['touslesjours', 'tous les jours|touslesjours', /^(?:뚜레쥬르)$/i, /뚜레쥬르/],
  ['baskin', 'baskin robbins|baskin-robbins|baskin', /^(?:배스킨라빈스|베스킨라빈스)$/i, /[배베]스킨/],
  ['kfc', 'kfc', /^(?:케이에프씨|KFC)$/i, /KFC|케이에프씨/i],
].map(([id, en, ko, re, not, code = '', shop, alternate]) => ({ id, words: new Set(en.split('|')), ko, re, not, code, shop, alternate, signOnly: resident.has(id) && id !== 'vet' }));
// shop: 가게 행(상가 자료)이 맞으려면 그 업종이어야 함 (0 음식, 1 소매, 2 의료, 4 서비스, 5 숙박), -1이면 가게 행은 빼고 지도 자료만

const norm = q => (q || '').normalize('NFC').toLowerCase().replace(/[’`]/g, "'").replace(/\s+/g, ' ').trim();
// 'near me', 'nearby', '근처', '주변', '가까운'은 뜻 낱말에 붙어도 같은 뜻
const NEAR = /^(?:nearby|nearest|closest|near me|near)\s+|\s+(?:nearby|near me|near here|around here)$|^(?:가까운|근처|주변)\s*|\s*(?:근처|주변|가까운\s*곳)$/;
export function queryCategory(q) {
  let s = norm(q);
  for (let k = 0; k < 2; k++) s = s.replace(NEAR, '').trim();
  if (!s) return null;
  // 'a pharmacy', 'the hospital'
  s = s.replace(/^(?:a|an|the)\s+/, '');
  return C.find(c => c.words.has(s) || c.ko.test(s)) || null;
}
// 한 행이 그 뜻에 맞는가 (row: [이름, 설명, 종류 코드, x, z], shop 행은 .k에 상가 업종 번호)
const tradeMatches = (cat, code) => code === cat.shop || (cat.alternate !== undefined && code === cat.alternate);
export function categoryMatch(cat, row) {
  if (!cat || !row) return false;
  if (cat.id === 'bus-stop') return !!row.stop;
  if (cat.signOnly && row[2] !== 'b') return false;
  const name = row[0] || '';
  if (cat.not && cat.not.test(name)) return false;
  if (cat.code && row[2] === cat.code && (!cat.re || cat.code !== 'h' || cat.re.test(name))) return true;
  if (row[2] === 'b' && cat.shop !== undefined) {
    if (cat.shop < 0 || !tradeMatches(cat, row.k)) return false;
    if (!cat.re) return true;
  }
  if (!cat.re) return false;
  // 역 이름 속 낱말('보라매병원역', '서울숲역')은 그 시설이 아니다. 역은 역 낱말로 찾는다.
  if (row[2] === 's' && cat.id !== 'station') return false;
  return cat.re.test(name);
}

// 북한 지명이나 낱말이 들어간 검색인가
const NORTH = /pyongyang|north korea|dprk|kaesong|gaeseong|wonsan|hamhung|hamheung|sinuiju|nampo|haeju|chongjin|rason|rajin|kumgang|geumgang|paektu|baekdu|myohyang|ryugyong|juche|kim il|hyesan|sariwon|kanggye|panmunjom|mount kumgang|평양|북한|조선민주|개성|원산|함흥|신의주|남포|해주|청진|라선|나선|금강산|백두산|묘향산|류경|주체|혜산|사리원|강계|판문점|김일성/i;
export const namesNorth = q => NORTH.test(q || '');

// 휴전선(군사분계선)과 서해 북방한계선을 손으로 짚은 꺾은선 [경도, 위도] (판정용 추정, 지도 표시용 아님)
const DMZ = [[124, 38.15], [124.5, 38.05], [125.5, 37.8], [126.1, 37.8], [126.65, 37.8], [126.7, 37.95], [127, 38.25], [127.5, 38.3], [128, 38.25], [128.35, 38.6], [129.5, 38.62]];
export function isNorthKorea(lat, lon) {
  if (!(lat > 37.7) || lon < 124 || lon > 131) return false;
  if (lat > 38.7) return true;
  for (let k = 1; k < DMZ.length; k++) {
    const [o0, a0] = DMZ[k - 1], [o1, a1] = DMZ[k];
    if (lon <= o1) return lat > a0 + (a1 - a0) * (lon - o0) / (o1 - o0);
  }
  return lat > 38.62;
}

// 순위 손보기. base는 rankSearchMatch(이름 일치 단계 + 거리) 값, null이면 글자로는 맞지 않은 행.
//   뜻 낱말: 그 뜻의 행은 이름 앞부분 일치와 같은 단계에서 거리순 (실제 지도 앱처럼 가까운 곳 먼저)
//   북한 행: 북한 지명을 넣지 않았으면 맨 뒤로 (이름이 처음부터 맞으면 그대로)
export function nearScore(row, base, distKm, { cat, north, northQuery }) {
  let s = base;
  if (cat && categoryMatch(cat, row)) s = Math.min(s ?? Infinity, 1e6 + distKm);
  if (s == null || s === Infinity) return null;
  if (north && !northQuery && (cat || s >= 2e6)) s += 4e6;
  return s;
}

const NO_NAME = /^업소명없음$/;
// A bus query can name a platform or its public code. Do not fetch the
// stop tiles for unrelated searches, especially while typing a map URL.
function platformQuery(q) {
  if (queryCategory(q)?.id === 'bus-stop') return '';
  const match = /^(?:bus stops?|(?:버스\s*)?정류[장소])\s+(.+)$|^(.+?)\s+(?:bus stops?|(?:버스\s*)?정류[장소])$/i.exec(q.trim());
  return match ? (match[1] || match[2]).trim() : null;
}

// The survey point can be across a tile boundary from the fitted shelter.
// Cover the entire search cell plus the 1.5 km sign radius and 64 m margin.
async function platforms(get, tx, tz, size) {
  const index = await get('data/korea-bus-stops.json');
  if (!Array.isArray(index?.k)) return [];
  const radius = 1500, margin = radius + 64, edge = 16000;
  const x = tx * size, z = tz * size;
  const files = [];
  for (let i = 0; i < index.k.length; i += 2) {
    const a = index.k[i], b = index.k[i + 1];
    if (!Number.isInteger(a) || !Number.isInteger(b) ||
        a * edge > x + size + margin || (a + 1) * edge < x - margin ||
        b * edge > z + size + margin || (b + 1) * edge < z - margin) continue;
    files.push(get('korea/bs_' + a + '_' + b + '.json'));
  }
  const out = [];
  for (const list of await Promise.all(files)) {
    if (!Array.isArray(list)) continue;
    for (const r of list) {
      if (!Array.isArray(r) || typeof r[4] !== 'string' || !r[4].trim() ||
          !Number.isFinite(r[0]) || !Number.isFinite(r[1])) continue;
      const px = r[0] / 10, pz = r[1] / 10;
      if (px < x - radius || px > x + size + radius || pz < z - radius || pz > z + size + radius) continue;
      const info = ['버스 정류장'];
      if (r[5]) info.push(String(r[5]));
      if (r[6]) info.push(...String(r[6]).split(';'));
      out.push(Object.assign([r[4], info.join(', '), 's', px, pz], { stop: true }));
    }
  }
  return out;
}

export function createNear({ manifest, pos, assetUrl = p => p, fetchJson, streamer }) {
  const files = new Map();
  let current, area, rows = [], stops = [];
  // Keep only a neighbourhood, even after many cross-country jumps.
  // Failed downloads can be retried on the next query.
  function get(path) {
    if (files.has(path)) return files.get(path);
    const request = Promise.resolve().then(() => fetchJson(assetUrl(path))).catch(() => null).then(data => {
      // Only the stop index is an object. An error payload must not
      // become a successful empty result on every later visit.
      if (!Array.isArray(path === 'data/korea-bus-stops.json' ? data?.k : data)) {
        if (files.get(path) === request) files.delete(path);
        return null;
      }
      return data;
    });
    files.set(path, request);
    if (files.size > 20) files.delete(files.keys().next().value);
    return request;
  }
  let labels;
  async function labelRows() {
    if (labels) return labels;
    const list = await get('data/seoul-labels.json');
    if (!Array.isArray(list)) return [];
    return labels = list.filter(r => r[0] === 'hospital' || r[0] === 'park' || r[0] === 'market')
      .map(([t, n, x, z]) => [n, '', t === 'hospital' ? 'h' : t === 'park' ? 'p' : 'm', x, z]);
  }
  const validSign = r => r?.[4] && !NO_NAME.test(r[4]) && Number.isFinite(r[0]) && Number.isFinite(r[1]);
  const displaySign = r => Object.assign([String(r[4]), '', 'b', r[0], r[1]], { k: r[3] });
  async function shops(tx, tz, region) {
    const chunk = manifest?.chunks?.[tx + ',' + tz];
    let list;
    if (chunk) {
      if (!chunk.sFile) return [];
      list = await get('chunks/' + chunk.sFile);
      const extra = manifest.stationShopPoints?.[chunk.sFile];
      if (extra && Array.isArray(list)) list = list.concat(extra);
    } else {
      const kr = await region();
      if (!kr?.searchShops) {
        if (streamer?.enableKorea) throw Error('Regional search unavailable');
        return [];
      }
      list = await kr.searchShops(tx, tz);
    }
    if (!Array.isArray(list)) throw Error('Shop tile unavailable');
    return list.filter(validSign).map(displaySign);
  }
  // Typing "bus" and then "bus stop" changes the platform filter, not
  // the nine sign cells. Share the pending decode as well as the final rows.
  function neighbourhood(tx, tz) {
    if (area?.tx === tx && area.tz === tz) return area;
    // Carry only the overlap with the last nine cells. Each slot holds
    // the raw promise, so a rejection reaches every waiting neighbourhood.
    const previous = area;
    const cell = area = { tx, tz, slots: [] };
    let loading;
    const region = async () => {
      const kr = streamer?.korea || await (loading ||= streamer?.enableKorea?.());
      cell.korea = kr;
      return kr;
    };
    const part = async promise => {
      try { return await promise; }
      catch { cell.retry = true; return []; }
    };
    const local = [part(labelRows())];
    for (let i = tx - 1; i <= tx + 1; i++) for (let j = tz - 1; j <= tz + 1; j++) {
      let slot;
      if (previous && Math.abs(i - previous.tx) <= 1 && Math.abs(j - previous.tz) <= 1) {
        const mapped = manifest?.chunks?.[i + ',' + j];
        // A regional visit also needs its own streamer for rural expansion.
        if (mapped || (streamer?.korea && previous.korea === streamer.korea)) {
          slot = previous.slots[(i - previous.tx + 1) * 3 + j - previous.tz + 1];
          if (!mapped) cell.korea = streamer.korea;
        }
      }
      slot ||= shops(i, j, region);
      cell.slots.push(slot);
      local.push(part(slot));
    }
    cell.wait = Promise.all(local).then(parts => {
      if (!labels) cell.retry = true;
      if (cell.retry && area === cell) area = null;
      return parts.flat();
    });
    return cell;
  }
  // In small towns the nearest pharmacy or grocer may be in the next
  // village. Only expand a trade query with no match in the local nine
  // cells. Keep ordinary names, stop codes and Seoul on the usual path.
  async function beyond(cell, visit, cat, size, local) {
    if (current !== visit || cell.retry || !cat || !(cat.shop >= 0) ||
        manifest?.chunks?.[cell.tx + ',' + cell.tz] || !manifest?.origin ||
        local.some(row => row[2] === 'b' && categoryMatch(cat, row))) return local;
    const kr = cell.korea;
    if (!kr?.searchShops || current !== visit) return local;
    const { x, z } = visit, radius = 3000, max = Math.ceil(radius / size);
    const cachedTrade = resident.has(cat.id) ? cat : undefined;
    const cells = [];
    // Distance to the cell rectangle gives a lower bound for every sign.
    // Include a metre for the rounding of the packed coordinates.
    for (let i = cell.tx - max; i <= cell.tx + max; i++) {
      for (let j = cell.tz - max; j <= cell.tz + max; j++) {
        if (Math.abs(i - cell.tx) <= 1 && Math.abs(j - cell.tz) <= 1) continue;
        if (manifest.chunks?.[i + ',' + j]) continue;
        const dx = Math.max(0, i * size - x, x - (i + 1) * size);
        const dz = Math.max(0, j * size - z, z - (j + 1) * size);
        const d = dx * dx + dz * dz;
        if (d <= (radius + 1) ** 2) cells.push({ i, j, d });
      }
    }
    // Only network reads need distance ordering. Resident scans rank signs directly.
    if (!cachedTrade) cells.sort((a, b) => a.d - b.d);
    // Overflow cells can contain hundreds of unrelated trades. Rank raw
    // signs in stable tile order and materialize only the displayed rows.
    const limit = 14, found = [], distances = new Float64Array(limit);
    const probe = Object.assign(['', '', 'b'], { k: cat.shop });
    function collect(list) {
      for (const sign of list) {
        if (!tradeMatches(cat, sign?.[3]) || !validSign(sign)) continue;
        probe[0] = String(sign[4]);
        if (!categoryMatch(cat, probe)) continue;
        const distance = Math.hypot(sign[0] - x, sign[1] - z);
        if (distance > radius || (found.length === limit && distance >= distances[limit - 1])) continue;
        let n = Math.min(found.length, limit - 1);
        while (n > 0 && distances[n - 1] > distance) {
          distances[n] = distances[n - 1];
          found[n] = found[n - 1];
          n--;
        }
        distances[n] = distance;
        found[n] = sign;
      }
    }
    let deadline = cachedTrade ? performance.now() + 4 : 0;
    for (let offset = 0; offset < cells.length; offset += 8) {
      if (current !== visit) return local;
      if (!cachedTrade && found.length === limit && cells[offset].d > (distances[limit - 1] + 1) ** 2) break;
      if (cachedTrade) {
        // Resident packs are synchronous. Avoid creating a promise for
        // every empty cell, but give input a turn during long scans.
        for (let i = offset; i < cells.length && i < offset + 8; i++) {
          const tile = cells[i];
          try {
            const rows = kr.searchShops(tile.i, tile.j, cachedTrade);
            const signs = Array.isArray(rows) ? rows : await rows;
            if (Array.isArray(signs)) collect(signs);
            else visit.retry = true;
          } catch { visit.retry = true; }
        }
        if (offset + 8 < cells.length && performance.now() > deadline) {
          if (globalThis.scheduler?.yield) await globalThis.scheduler.yield();
          else await new Promise(resolve => setTimeout(resolve, 0));
          deadline = performance.now() + 4;
        }
        continue;
      }
      const batch = await Promise.all(cells.slice(offset, offset + 8).map(async ({ i, j }) => {
        try {
          const signs = await kr.searchShops(i, j);
          if (Array.isArray(signs)) return signs;
        } catch { /* Retry this query on the next visit. */ }
        visit.retry = true;
        return [];
      }));
      if (current !== visit) return local;
      for (const list of batch) collect(list);
    }
    return found.length ? local.concat(found.map(displaySign)) : local;
  }

  function ensure(q = '') {
    const size = manifest?.chunkSize || 500, tx = Math.floor(pos.x / size), tz = Math.floor(pos.z / size);
    const bus = platformQuery(q) !== null;
    const cat = bus ? null : queryCategory(q);
    const trade = cat?.shop >= 0 ? cat.id : '';
    const key = trade ? trade + ',' + pos.x + ',' + pos.z : tx + ',' + tz + ',' + bus;
    if (current?.key === key) return current.wait;
    const visit = current = { key, x: pos.x, z: pos.z };
    const cell = neighbourhood(tx, tz);
    rows = []; stops = [];
    const read = async path => {
      if (current !== visit) return null;
      const data = await get(path);
      if (!data) visit.retry = true;
      return data;
    };
    const board = bus ? platforms(read, tx, tz, size).catch(() => {
      visit.retry = true;
      return [];
    }) : [];
    const result = trade ? cell.wait.then(local => beyond(cell, visit, cat, size, local)) : cell.wait;
    visit.wait = Promise.all([result, board]).then(([local, platforms]) => {
      if (visit !== current) return [];
      rows = local;
      stops = platforms;
      if (visit.retry || cell.retry) current = null;
      return rows;
    });
    return visit.wait;
  }
  function cancel() {
    // Detach the visit, not the neighbourhood. A returning search can
    // reuse its nine sign cells even while their reads are still pending.
    current = null;
    rows = [];
    stops = [];
  }
  return { ensure, cancel, get rows() { return rows; }, get stops() { return stops; }, platformQuery };
}
