// 서울 밖 출동 거점의 지역 나누기와 불러오기 (번들 밖, dispatch.js가 부른다). 지역마다 public/data/bases/<id>.json 하나, 형식은 seoul-bases.json과 같다.
// 플레이어가 있는 곳 둘레의 지역 파일만 받는다. 원본은 data/bases/<종류>/<id>.json, 굽기는 scripts/bake-bases.mjs, 방법은 data/bases/README.md
//
// Regions outside Seoul for the emergency bases. box: [south, west, north, east] in degrees, only decides when a file is fetched.
// sido (and sigungu for Gyeonggi) say which region a row belongs to; tests/regional-bases.mjs checks it
const NORTH = ['고양시', '남양주시', '파주시', '의정부시', '양주시', '구리시', '포천시', '동두천시', '가평군', '연천군'];
export const REGIONS = [
  { id: 'gyeonggi-south', name: 'Southern Gyeonggi', sido: ['경기'], not: NORTH, box: [36.89, 126.35, 37.78, 127.87] },
  { id: 'gyeonggi-north', name: 'Incheon and northern Gyeonggi', sido: ['인천', '경기'], only: NORTH, box: [37.10, 124.55, 38.30, 127.65] },
  { id: 'gangwon', name: 'Gangwon', sido: ['강원'], box: [37.00, 127.05, 38.65, 129.40] },
  { id: 'chungcheong', name: 'Chungcheong, Daejeon, Sejong', sido: ['충남', '충북', '충청', '대전', '세종'], box: [35.95, 125.50, 37.30, 128.70] },
  { id: 'jeolla', name: 'Jeolla, Gwangju', sido: ['전남', '전북', '전라', '광주'], box: [33.90, 125.05, 36.20, 127.95] },
  { id: 'gyeongbuk', name: 'Daegu, Gyeongbuk', sido: ['경북', '경상북', '대구'], box: [35.55, 127.75, 37.60, 131.95] },
  { id: 'gyeongnam', name: 'Busan, Ulsan, Gyeongnam', sido: ['경남', '경상남', '부산', '울산'], box: [34.45, 127.55, 35.95, 129.50] },
  { id: 'jeju', name: 'Jeju', sido: ['제주'], box: [33.05, 126.05, 34.05, 127.05] },
];
export const KINDS = ['fire', 'hospital', 'police', 'box'];
/** 시도와 시군구 이름으로 지역. 서울과 모르는 곳은 null */
export function regionOf(sido = '', sigungu = '') {
  return REGIONS.find(r => r.sido.some(s => sido.startsWith(s)) && (!sido.startsWith('경기') || (r.only ? r.only.some(n => sigungu.startsWith(n)) : !r.not?.some(n => sigungu.startsWith(n))))) || null;
}
const EDGE = 25000; // 지역 테두리에서 이만큼(m) 안으로 들어오면 미리 받는다
/** 이 자리에서 받아야 하는 지역들. O: manifest.origin { lat, lon, kx, kz } */
export function regionsNear(x, z, O, edge = EDGE) {
  const la = O.lat - z / O.kz, lo = O.lon + x / O.kx, a = edge / O.kz, b = edge / O.kx;
  return REGIONS.filter(({ box: [s, w, n, e] }) => la > s - a && la < n + a && lo > w - b && lo < e + b);
}

/** near(x, z)를 가끔 부르면 필요한 파일을 한 번씩 받아 onLoad(id, 자료)로 준다 */
export function createBases({ origin, get, onLoad }) {
  const asked = new Set(); let busy = 0;
  return {
    /** 받는 중인 파일이 있다: 아직 가장 가까운 거점을 알 수 없다 */
    get busy() { return busy > 0; },
    near(x, z) {
      for (const { id } of regionsNear(x, z, origin)) if (!asked.has(id)) {
        asked.add(id); busy++;
        Promise.resolve().then(() => get(`data/bases/${id}.json`)).then(j => { if (j) onLoad(id, j); }).catch(() => setTimeout(() => asked.delete(id), 20000)).finally(() => { busy--; });
      }
    },
  };
}

// Bound the scan by the last qualifying distance. For dispatches needing
// every option, defer sorting until after the radius and island filters.
// A stable tie follows request kind order, then source order within a kind.
export function nearbyBases(db, kind, x, z, max, islandAt, limit = Infinity, available) {
  const here = islandAt(x, z), hits = [];
  const kinds = Array.isArray(kind) ? kind : [kind];
  if (limit <= 0) return hits;
  let radius = max === undefined ? Infinity : max;
  for (const k of kinds) {
    const rows = db?.[k];
    if (!rows) continue;
    for (const base of rows) {
      const dx = base.x - x;
      if (Math.abs(dx) > radius) continue;
      const dz = base.z - z;
      if (Math.abs(dz) > radius) continue;
      const distance = Math.hypot(dx, dz);
      if (!(distance <= radius) || (hits.length === limit && distance === radius)) continue;
      if (islandAt(base.x, base.z) !== here || (available && !available(base))) continue;
      if (limit === Infinity) {
        hits.push([distance, base]);
        continue;
      }
      let at = hits.length;
      const pair = at === limit ? hits[--at] : [];
      pair[0] = distance;
      pair[1] = base;
      while (at && hits[at - 1][0] > distance) {
        hits[at] = hits[at - 1];
        at--;
      }
      hits[at] = pair;
      if (hits.length === limit) radius = hits[limit - 1][0];
    }
  }
  if (limit === Infinity) hits.sort((a, b) => a[0] - b[0]);
  return hits;
}
