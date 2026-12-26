// Words on the mountains: goals on the guide posts, the ranger's notice, what a player reads at a name stone.
// Walking distances: Chiaksan from the leaflet of Wonju city (cts5044), Songnisan from the leaflet of the park
//   (round trip 13.8 km), Baegunsan (Jeongseon) from the Forest Service book. Everywhere else a board names the nearest other summits of
//   peaks.js and says that the figure is the straight line (직선).
// The sentences: Forest Service book (우리나라 100대 명산, 2023) and the sources named beside them; each stands for one thing that is built on that top.
import { PEAKS } from './peaks.js';
import { fireSeason, parkClosed, entry } from './season.js';
const WALK = {
  chiak: [['세렴폭포', 2.7], ['입석사', 2.5]], songni: [['법주사 탐방지원센터', 6.9]],
  'baegun-js': [['점재교', 1.1], ['문희마을', 3.2]],
};
const km = d => (d < 10 ? d.toFixed(1) : Math.round(d)) + 'km';
/** Up to three goals for the guide post of a summit: [[name, distance words], ...] */
export function goals(p) {
  if (WALK[p.id]) return WALK[p.id].map(([n, d]) => [n, km(d)]);
  return PEAKS.filter(q => q !== p).map(q => [q, Math.hypot(q.x - p.x, q.z - p.z) / 1000]).sort((a, b) => a[1] - b[1]).slice(0, 2).filter(a => a[1] < 30)
    .map(([q, d]) => [q.mountain === q.top ? q.top : `${q.mountain} ${q.top}`, '직선 ' + km(d)]);
}
/** The board of the ranger on day t { m, d }: { rows, warn } or null where nothing is asked of the hiker */
export function notice(p, t) {
  const f = fireSeason(t), shut = p.park && parkClosed(t), e = entry(t);
  if (shut) return { warn: true, rows: [['산불조심기간 탐방로 통제', .1], [`${shut.from} ~ ${shut.to}`, .15, [.74, .13, .1]], ['화기물 반입 금지', .1], ['개방 구간은 공원사무소 확인', .075]] };
  if (f) return { warn: true, rows: [['산불조심', .12], [`${f.from} ~ ${f.to}`, .15, [.74, .13, .1]], ['라이터, 버너 소지 금지', .095], ['산불 신고 119', .095]] };
  if (p.park) return { warn: false, rows: [['입산시간 지정제', .11], [`${e.winter ? '동절기 12월 ~ 2월' : '3월 ~ 11월'}`, .1], [`${String(e.open).padStart(2, '0')}:00부터`, .15, [.13, .35, .24]], ['구간별 통제시간 확인', .075]] };
  return null;
}
const TOLD = {
  jiri: '천왕봉 바로 아래 바위에는 1924년에 새긴 392자의 글씨가 있어요.', // korea.kr news 148932598
  taebaek: '산꼭대기에 하늘에 제사를 지내던 천제단이 있어요. 장군단, 천왕단, 하단이 한 줄로 놓여 있어요.', // 한국민족문화대백과사전 E0058932
  chiak: '남쪽부터 용왕탑, 산신탑, 칠성탑이에요. 한 사람이 돌을 져 올려 쌓았어요.', // 국립공원공단 치악산 경관자원 해설자료집
  mudeung: '천왕봉 남서쪽의 서석대와 입석대는 뜨거운 화산재가 쌓여 식으면서 갈라진 돌기둥이에요.', mai: '산 전체가 자갈이 섞인 한 덩어리 바위예요.',
  mani: '산 위의 참성단은 하늘에 제사를 지내던 돌 제단이에요.', deogyu: '향적봉 둘레에는 주목이 무리 지어 자라요.', hwawang: '꼭대기의 둥근 분지에 억새밭이 펼쳐져 있어요.',
  jangan: '정상 능선이 넓은 억새 평원이에요.', yumyeong: '정상에 억새밭이 있고 패러글라이더가 여기서 날아올라요.', biseul: '평평한 정상이 봄이면 진달래로 덮여요.',
  muhak: '정상은 편평한 바위이고 돌탑이 서 있어요.', seodae: '화강암 정상에 비석과 돌탑이 있어요.', gamak: '글자가 다 닳은 오래된 비석이 정상에 서 있어요.',
  mireuk: '정상에는 옛 봉수대 터가 있어요.', chungnyeong: '정상에 돌탑이 있어요.', cheonma: '정상에 국기봉이 서 있어요.', moak: '정상에 송신탑이 있어요.',
  hwangseok: '정상은 두 개의 큰 암봉이에요. 남쪽 봉우리가 더 뾰족해요.', paryeong: '여덟 개의 바위 봉우리가 이어져요.', gari: '정상에 큰 바위 봉우리 세 개가 솟아 있어요.',
  huiyang: '정상 일대가 하얀 화강암 벽이에요.', gubyeong: '정상석 앞에 죽은 나무 한 그루가 서 있어요.', gongjak: '바위 정상을 철쭉이 둘러싸고 있어요.', 'baegun-gy': '바위 능선 위에 전망 데크가 있어요.',
};
/** One sentence about the top, or '' */
export const told = p => TOLD[p.id] || '';
