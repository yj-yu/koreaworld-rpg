// Pure rules of the visit to the tower: opening hours, the colour of the evening light, directions, what a telescope can see.
// Facts: hours and prices https://korean.visitseoul.net/attractions/남산서울타워/KOP000036 (2026),
//   floors https://imgstower.ytn.co.kr/notice/2026/YTN Seoul Tower Information Leaflet(EN).pdf (T4 and T5 are the observatory),
//   light: fine dust (PM2.5) 0 to 15, 16 to 35, 36 to 75, 76 and more https://seoulytn.ytn.co.kr/en/tour/tower_light ,
//   blue, green, yellow, red and "from sunset to midnight" https://www.segye.com/newsView/20261127509082
const { sin, cos, atan2, sqrt, asin, PI, round, min, max } = Math, D = PI / 180;

export const TOWER = [37.5512, 126.9882], ADULT = 29000, CHILD = 23000;
export const LAST = .5; // the last visitor goes up half an hour before closing
export const hoursOn = rest => rest ? [10, 23] : [10, 22.5];
export function gate(hour, rest) { const [a, b] = hoursOn(rest); return hour < a ? 'early' : hour >= b ? 'closed' : hour >= b - LAST ? 'last' : 'open'; }

export const GRADES = [
  { id: 'blue', ko: '파란색', air: '좋음', hex: 0x2f7dff }, { id: 'green', ko: '초록색', air: '보통', hex: 0x35e07a },
  { id: 'yellow', ko: '노란색', air: '나쁨', hex: 0xffc62e }, { id: 'red', ko: '빨간색', air: '매우 나쁨', hex: 0xff3a2c }];
export const airGrade = pm25 => { const v = round(pm25); return v <= 15 ? 0 : v <= 35 ? 1 : v <= 75 ? 2 : 3; };
/** is the tower lit: from sunset (hour) to midnight */
export const litAt = (hour, sunset) => hour >= sunset && hour < 24;

/** great circle distance in km and first bearing in degrees clockwise from north */
export function way(la, lo, from = TOWER) {
  const a = from[0] * D, b = la * D, l = (lo - from[1]) * D, h = sin((b - a) / 2) ** 2 + cos(a) * cos(b) * sin(l / 2) ** 2;
  return { km: 2 * 6371.0088 * asin(min(1, sqrt(h))), az: (atan2(sin(l) * cos(b), cos(a) * sin(b) - sin(a) * cos(b) * cos(l)) / D + 360) % 360 };
}
export const turn = (a, b) => ((b - a + 540) % 360) - 180; // signed degrees from a to b
export const WINDS = ['북쪽', '북동쪽', '동쪽', '남동쪽', '남쪽', '남서쪽', '서쪽', '북서쪽'];
export const wind = az => WINDS[round(((az % 360) + 360) % 360 / 45) % 8];

// The names on the glass. [Korean, English, latitude, longitude, time zone]. Which cities the real windows carry is an estimate,
// apart from the South Pole (https://thegatewithbriancohen.com/review-n-seoul-tower).
export const CITIES = [
  ['도쿄', 'Tokyo', 35.6895, 139.6917, 'Asia/Tokyo'], ['베이징', 'Beijing', 39.9042, 116.4074, 'Asia/Shanghai'], ['평양', 'Pyongyang', 39.0392, 125.7625, 'Asia/Pyongyang'],
  ['부산', 'Busan', 35.1796, 129.0756, 'Asia/Seoul'], ['제주', 'Jeju', 33.4996, 126.5312, 'Asia/Seoul'], ['타이베이', 'Taipei', 25.033, 121.5654, 'Asia/Taipei'],
  ['싱가포르', 'Singapore', 1.3521, 103.8198, 'Asia/Singapore'], ['방콕', 'Bangkok', 13.7563, 100.5018, 'Asia/Bangkok'], ['뉴델리', 'New Delhi', 28.6139, 77.209, 'Asia/Kolkata'],
  ['카이로', 'Cairo', 30.0444, 31.2357, 'Africa/Cairo'], ['나이로비', 'Nairobi', -1.2921, 36.8219, 'Africa/Nairobi'], ['로마', 'Rome', 41.9028, 12.4964, 'Europe/Rome'],
  ['파리', 'Paris', 48.8566, 2.3522, 'Europe/Paris'], ['모스크바', 'Moscow', 55.7558, 37.6173, 'Europe/Moscow'], ['런던', 'London', 51.5074, -.1278, 'Europe/London'],
  ['레이캬비크', 'Reykjavik', 64.1466, -21.9426, 'Atlantic/Reykjavik'], ['뉴욕', 'New York', 40.7128, -74.006, 'America/New_York'], ['시카고', 'Chicago', 41.8781, -87.6298, 'America/Chicago'],
  ['밴쿠버', 'Vancouver', 49.2827, -123.1207, 'America/Vancouver'], ['로스앤젤레스', 'Los Angeles', 34.0522, -118.2437, 'America/Los_Angeles'], ['호놀룰루', 'Honolulu', 21.3069, -157.8583, 'Pacific/Honolulu'],
  ['오클랜드', 'Auckland', -36.8509, 174.7645, 'Pacific/Auckland'], ['시드니', 'Sydney', -33.8688, 151.2093, 'Australia/Sydney'], ['남극점', 'South Pole', -90, 0, 'Antarctica/McMurdo'],
  ['울란바토르', 'Ulaanbaatar', 47.8864, 106.9057, 'Asia/Ulaanbaatar'], ['부에노스아이레스', 'Buenos Aires', -34.6037, -58.3816, 'America/Argentina/Buenos_Aires']];
/** one pane of the ring for each city, over its true direction: at most two on a pane, else the next pane. pane 0 is centred on north */
export function panes(list = CITIES, n = 32) {
  const w = 360 / n, used = new Map();
  return list.map((c, i) => ({ i, ...way(c[2], c[3]) })).sort((a, b) => a.az - b.az).map(c => {
    const at = round(c.az / w), near = c.az / w >= at ? 1 : -1;
    for (const k of [0, near, -near, 2 * near]) { const p = (at + k + n) % n, u = used.get(p) || 0; if (u < 2) { used.set(p, u + 1); return { ...c, pane: p, row: u }; } }
    throw Error('no pane');
  });
}

// What the telescopes look for. at: place, h: metres above the ground to aim at, w: how wide it is (sets the zoom), when: night or day only.
export const SIGHTS = [
  { id: 'gung', ko: '경복궁', at: [37.579, 126.9779], h: 12, w: 180, clue: '산을 등지고 앉은 조선의 으뜸 궁궐' },
  { id: 'bukhan', ko: '북한산 백운대', at: [37.6587, 126.978], h: 0, w: 1500, clue: '북쪽 하늘에 솟은 하얀 바위 봉우리', snow: '눈을 이고 선 북한산이에요. 오늘만 이 모습이에요' },
  { id: 'inwang', ko: '인왕산', at: [37.5849, 126.9577], h: 0, w: 700, clue: '성곽이 허리를 두른 바위산', when: 'day' },
  { id: 'bugak', ko: '북악산', at: [37.5929, 126.9736], h: -20, w: 900, clue: '궁궐 뒤에 삼각형으로 선 바위산', when: 'day' },
  { id: 'cityhall', ko: '서울시청', at: [37.56665, 126.9779], h: 25, w: 110, clue: '잔디 광장 앞에 유리 파도처럼 굽은 건물' },
  { id: 'forest', ko: '서울숲 옆 고층 건물', at: [37.5449, 127.0437], h: 95, w: 560, clue: '숲과 강 사이에 나란히 선 키 큰 건물들' },
  { id: 'lotte', ko: '롯데월드타워', at: [37.5125, 127.1025], h: 330, w: 420, clue: '동남쪽 끝, 우리나라에서 가장 높은 건물' },
  { id: 'coex', ko: '삼성동 무역센터', at: [37.5101, 127.0607], h: 130, w: 260, clue: '강 건너 계단처럼 깎인 유리 빌딩' },
  { id: 'gwanak', ko: '관악산 연주대', at: [37.4449, 126.964], h: 0, w: 1500, clue: '남쪽 끝에 톱니처럼 선 산마루' },
  { id: 'museum', ko: '국립중앙박물관', at: [37.5239, 126.9804], h: 20, w: 300, clue: '용산 공원 옆에 길게 누운 돌 상자', when: 'day' },
  { id: 'sebit', ko: '세빛섬', at: [37.5117, 126.9949], h: 12, w: 170, clue: '밤 강물 위에 떠서 빛나는 세 섬', when: 'night' },
  { id: 'b63', ko: '63빌딩', at: [37.5198, 126.9402], h: 150, w: 260, clue: '노을을 닮은 금빛 유리 건물' },
  { id: 'parc', ko: '여의도 파크원', at: [37.5268, 126.9276], h: 190, w: 330, clue: '밤이면 붉은 모서리가 빛나는 쌍둥이 빌딩', when: 'night' },
  { id: 'ansan', ko: '안산 봉수대', at: [37.5765, 126.9455], h: 0, w: 700, clue: '옛날에 봉화를 올리던 서쪽 산꼭대기', when: 'day' },
  { id: 'acha', ko: '아차산', at: [37.5714, 127.1036], h: 0, w: 1300, clue: '동쪽 끝, 해돋이를 먼저 보는 산', when: 'day' },
];
/** how far one sees, km. Clean winter air 40, a dusty day 8, falling rain or snow less. An estimate for play. */
export const seeKm = (mode, pm25) => { const air = min(45, max(5, 520 / max(8, pm25))); return mode === 'rain' ? min(air, 9) : mode === 'snow' ? min(air, 5) : mode === 'haze' ? min(air, 8) : air; };
export const canSee = (s, { night, km }) => way(...s.at).km <= km && (!s.when || (s.when === 'night') === !!night);
export const SCOPES = [0, 90, 180, 270], SWING = 62; // the four telescopes look north, east, south and west and turn this far
export const inSwing = (s, az) => Math.abs(turn(az, way(...s.at).az)) <= SWING - 4;
/** what to look for next: something new first, then what was not yet seen in this light. seen: { id: 1 by day | 2 by night } */
export function nextSight(az, sky, seen = {}, not) {
  const bit = sky.night ? 2 : 1, list = SIGHTS.filter(s => inSwing(s, az) && canSee(s, sky) && s.id !== not);
  return list.find(s => !seen[s.id]) || list.find(s => !(seen[s.id] & bit)) || list[0] || null;
}
/** field of view in degrees that shows a sight well */
export const zoomFor = s => min(9, max(1.8, 2.2 * atan2(s.w / 2, way(...s.at).km * 1000) / D));

// The slow postbox: a card posted today is there from the next day on.
export const dayOf = t => Math.floor((t + 9 * 36e5) / 864e5);
export const arrived = (cards, t) => cards.filter(c => dayOf(t) > dayOf(c.t));

// The lift: height in metres above the base at a moment of the ride (soft start and stop)
export const RIDE = 13;
export const climb = (t, long = RIDE) => { const k = min(1, max(0, t / long)); return k * k * (3 - 2 * k); };
