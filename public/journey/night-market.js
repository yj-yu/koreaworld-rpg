// 야시장 (DOM, three 없음, node 테스트 가능): 부산 부평깡통시장, 전주 남부시장, 대구 서문시장
// 요일 규칙은 실제 운영 요일(KST): 부평깡통 야시장 매일, 전주 남부시장 야시장 금요일과 토요일.
// 시각은 여행 안내마다 조금씩 달라 짧은 쪽으로 잡은 추정값. 위치도 추정(저장소 데이터에 두 시장 이름이 없음: 정류장, 아틀라스, 뉴스 자료 확인함),
// 시장 한가운데쯤으로 잡고 노점 줄은 오일장과 같은 규칙(market-core pickRoad: 120 m 안 넓은 길, layoutFit)으로 놓음.
// 출처(2026-12 확인, 시간은 추정):
//   전주: 비짓전주 야시장 안내(금, 토 17:00~23:00), 인용 https://www.trvlogue.com/ko/jeonju-nambu-night-market-guide
//   부산: 한국관광공사 대한민국 구석구석 안내(야시장 19:30~23:30, 점포마다 다름), 인용 https://mom-mom.net/travel/places/65936a28b48147c080a98264
//   대구: 2026년 3월 27일부터 12월까지, 금, 토 19:00~23:30, 일 19:00~22:30, 노점 26곳. https://www.kukinews.com/article/view/kuk202603260005 ,
//   https://www.hankyung.com/article/202603267407h . 1월부터 3월 하순까지 쉼. 다음 해도 같은 날짜로 추정. 위치는 저장소의 서문시장 모델
// [id, 이름, 도시 id(city-data.js), 위도, 경도, 요일(0 일 ~ 6 토, null 매일), [여는 시, 닫는 시], 예외 { season: [첫날, 마지막 날] MMDD, sun: 일요일 닫는 시 }]
export const NIGHT_MARKETS = [
  ['busan-bupyeong', '부평깡통시장 야시장', '부산', 35.1016, 129.0262, null, [19.5, 23.5]],
  ['jeonju-nambu', '남부시장 야시장', '전북 전주시', 35.8124, 127.1468, [5, 6], [17, 23]],
  ['daegu-seomun', '서문시장 야시장', '대구', 35.869095, 128.580741, [5, 6, 0], [19, 23.5], { season: ['0327', '1231'], sun: 22.5 }],
];
export const TOAST_R = 1200, PROP_R = 700, DROP_R = 1000, PICK_R = 120;
const DOW = ['일', '월', '화', '수', '목', '금', '토'];

export const kstNow = (now = Date.now()) => { const d = new Date(now + 9 * 36e5); return { dow: d.getUTCDay(), h: d.getUTCHours() + d.getUTCMinutes() / 60, key: d.toISOString().slice(0, 10) }; };
const hm = h => `${Math.floor(h)}:${String(Math.round((h % 1) * 60)).padStart(2, '0')}`;

export function createNightMarkets(toXZ, list = NIGHT_MARKETS) {
  const markets = list.map(([id, name, city, la, lo, dows, hours, extra]) => { const [x, z] = toXZ(la, lo); return { id, name, city, x, z, dows, hours, ...extra }; });
  const inSeason = (m, key) => { const md = key.slice(5).replace('-', ''); return !m.season || (md >= m.season[0] && md <= m.season[1]); };
  const open = (m, now = Date.now()) => { const K = kstNow(now); return (!m.dows || m.dows.includes(K.dow)) && inSeason(m, K.key) && K.h >= m.hours[0] && K.h < (K.dow === 0 && m.sun || m.hours[1]); };
  function nearOpen(x, z, now, r = TOAST_R) {
    let b = null, bd = r;
    for (const m of markets) { if (!open(m, now)) continue; const d = Math.hypot(m.x - x, m.z - z); if (d < bd) { bd = d; b = m; } }
    return b;
  }
  const when = m => `${m.dows ? m.dows.map(d => DOW[d]).join(',') + '요일' : '매일'} ${hm(m.hours[0])}~${hm(m.hours[1])}${m.sun ? `, 일 ${hm(m.sun)}까지` : ''}`;
  // 야시장 길: 큰길(c 0~2, 차가 많이 다니는 간선) 말고 PICK_R 안 가장 가까운 골목,동네 길(c 3~5, 길이 12 m 이상). 폭은 따지지 않음:
  // 좁으면 layoutFit 이 길 가운데 한 줄(야시장 골목). 노점 줄(앞뒤 9.2 m)이 마디 안에 들게 가운데를 당김
  function pickRoad(segs, x, z, r = PICK_R) {
    let b = null, bd = r;
    for (const s of segs || []) {
      if (s.c < 3 || s.c > 5) continue;
      const vx = s.bx - s.ax, vz = s.bz - s.az, L = Math.hypot(vx, vz);
      if (L < 12) continue;
      let t = Math.max(0, Math.min(1, ((x - s.ax) * vx + (z - s.az) * vz) / (L * L)));
      const d = Math.hypot(x - s.ax - vx * t, z - s.az - vz * t);
      if (d >= bd) continue;
      const m = Math.min(0.5, 9.2 / L); t = Math.max(m, Math.min(1 - m, t));
      bd = d; b = { x: s.ax + vx * t, z: s.az + vz * t, dx: vx / L, dz: vz / L, w: s.w, c: s.c, d };
    }
    return b;
  }
  return { markets, open, nearOpen, when, pickRoad };
}
