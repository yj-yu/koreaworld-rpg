// 지역 라디오 (DOM 없음, node 테스트 가능): 광역시에 들어서면 짧은 교통,날씨 소식 한 꼭지. 실제 방송국 이름이나 네트워크 없이 게임 상태로만 만듦:
// 교통 = 내 둘레 TRAFFIC_R 안 움직이는 차 수(traffic agents) + 시간대(env.tod), 날씨 = weather.mode, 계절 = KST 달, 장날,축제,야시장 = 그 도시 안
// 오늘 열린 것(모두 추정 자료). 문장마다 따로 번역 키(영어 화면은 문장별로 바뀜)
export const METROS = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const TRAFFIC_R = 300, COOLDOWN = 30 * 6e4, DELAY = 6500;

// 차 수 → 'low' | 'mid' | 'high'
export const density = n => (n < 6 ? 'low' : n < 15 ? 'mid' : 'high');
export const TRAFFIC_LINE = {
  low: '이 근처 도로는 한산해요.',
  mid: '이 근처 도로는 차가 조금 있지만 잘 움직여요.',
  high: '이 근처 도로가 붐벼요. 여유 있게 움직이세요.',
};
export const TOD_LINE = { morning: '아침 출근 시간이라 큰길이 차츰 막힐 수 있어요.', sunset: '퇴근 시간이라 시내 쪽 도로를 조심하세요.', night: '밤길 운전, 보행자를 잘 살피세요.' };
export const WEATHER_LINE = {
  clear: '날씨는 맑아요.',
  haze: '하늘이 뿌옇고 미세먼지가 있어요. 마스크를 챙기세요.',
  rain: '비가 와요. 우산 챙기시고 빗길 운전 조심하세요.',
  snow: '눈이 와요. 길이 미끄러우니 천천히 다니세요.',
  wind: '바람이 세게 불어요. 간판과 나뭇가지를 조심하세요.',
};
export const SEASON_LINE = { spring: '봄 나들이하기 좋은 때예요.', summer: '더운 여름, 물 자주 드세요.', autumn: '선선한 가을, 걷기 좋은 날이에요.', winter: '겨울이라 쌀쌀해요. 따뜻하게 입으세요.' };
export const seasonOf = m => (m >= 3 && m <= 5 ? 'spring' : m >= 6 && m <= 8 ? 'summer' : m >= 9 && m <= 11 ? 'autumn' : 'winter');

// s: { city(이름), cars(둘레 차 수, 모르면 null), tod, weather(mode), month, market(이름|null), fest(이름|null), night(이름|null) }
// 돌려줌: { title, lines: [{ icon, text }] } (화면에 한 줄씩, 글은 아이콘과 따로 감싸 영어 화면 문장 번역이 맞게)
export function compose(s) {
  const lines = [];
  const t = [];
  if (Number.isFinite(s.cars)) t.push(TRAFFIC_LINE[density(s.cars)]);
  if (TOD_LINE[s.tod]) t.push(TOD_LINE[s.tod]);
  if (t.length) lines.push({ icon: '🚗', text: t.join(' ') });
  const w = [WEATHER_LINE[s.weather], SEASON_LINE[seasonOf(s.month)]].filter(Boolean);
  if (w.length) lines.push({ icon: '🌤️', text: w.join(' ') });
  const e = [];
  if (s.market) e.push(`오늘은 ${s.market} 장날이에요 (추정).`);
  if (s.fest) e.push(`지금은 ${s.fest} 기간이에요 (추정).`);
  if (s.night) e.push(`저녁에는 ${s.night}이 열려요 (추정).`);
  if (e.length) lines.push({ icon: '🎪', text: e.join(' ') });
  return { title: `📻 ${s.city} 지역 라디오`, lines };
}

// 들어설 때마다(다른 도시에서, 또는 도시 밖에서) 한 번, 같은 도시는 COOLDOWN 안에 다시 안 함
export function createRadioGate() {
  let cur = null;
  const last = new Map();
  return function enter(cityName, now = Date.now()) {
    if (cityName === cur) return false;
    cur = cityName;
    if (!cityName || !METROS.includes(cityName)) return false;
    if (now - (last.get(cityName) ?? -Infinity) < COOLDOWN) return false;
    last.set(cityName, now);
    return true;
  };
}
