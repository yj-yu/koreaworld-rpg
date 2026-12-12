// 라디오 지역 상식 (DOM 없음, node 테스트 가능): 폰 음악(phone.js)이 곡 사이(SONG_S 마다)에 'koop:song-break' 를 보내면
// 광역시 안일 때 그 도시의 사실 한 가지를 라디오 칸에 글로 보여 줌. 사실마다 출처(기관, 주소)와 확인한 날을 자료에 적음.
// 지어낸 사실 없음: 2026-12-13 에 아래 주소(공식 기관, 백과사전, 당시 보도)에서 확인한 해,수치만 씀. 출처끼리 다른 날짜,수치는 넣지 않았음
// (예: 광안대교 개통일은 출처마다 달라 뺌, '아시아 최초' 같은 말은 확인되지 않아 뺌). 문장에 쉼표 없음(한국어 화면 규칙), 회사,사람 이름 없음
export const TRIVIA_CITIES = ['부산', '대구', '인천', '광주', '대전', '울산'];
export const CHECKED = '2026-12-13', SHOW_MS = 12000;
export const SOURCES = {
  busan: ['부산광역시', 'https://www.busan.go.kr/news/specnews/view?dataNo=42012'],
  aks: ['한국민족문화대백과사전', 'https://encykorea.aks.ac.kr/'],
  biff: ['부산국제영화제', 'https://www.biff.kr/eng/html/archive/arc_history.asp?pyear=1996'],
  wa: ['세계육상연맹', 'https://worldathletics.org/news/amp/daegu-entry-lists-202-national-teams-now-1'],
  seoulDaily: ['서울신문', 'https://m.go.seoul.co.kr/news/2015/04/24/20150424800001'],
  knnews: ['경남신문', 'https://www.knnews.co.kr/news/articleView.php?idxno=1231304'],
  etnews: ['전자신문', 'https://www.etnews.com/201209110595'],
  incheon: ['인천광역시', 'https://www.incheon.go.kr/welcomecenter/WEL060102'],
  molit: ['국토교통부', 'https://www.molit.go.kr/USR/policyTarget/dtl.jsp?idx=148'],
  archives: ['국가기록원', 'https://theme.archives.go.kr/'],
  gb: ['광주비엔날레', 'https://www.gwangjubiennale.org/en/biennale/past/50.do'],
  briefing: ['대한민국 정책브리핑', 'https://www.korea.kr/'],
};
// [도시, 문장, 출처 키, 출처 안 자세한 주소(없으면 출처 주소)]
export const TRIVIA = [
  ['부산', '부산항은 1876년에 문을 연 무역항이에요. 2026년에 개항 150주년을 맞았어요.', 'busan', ''],
  ['부산', '광안대교는 길이 약 7.4 km의 2층 바다 다리예요.', 'aks', 'https://encykorea.aks.ac.kr/Article/E0067772'],
  ['부산', '부산국제영화제는 1996년 9월에 처음 열렸어요. 우리나라에서 처음 열린 국제영화제예요.', 'biff', ''],
  ['대구', '대구 약령시는 1658년 무렵 봄과 가을에 열린 한약재 시장에서 시작됐다고 전해져요.', 'aks', 'https://encykorea.aks.ac.kr/Article/E0014120'],
  ['대구', '2011년 8월 대구에서 세계육상선수권대회가 열렸어요. 202개 나라 선수단이 참가했어요.', 'wa', ''],
  ['대구', '대구 도시철도 3호선은 2015년 4월에 개통한 우리나라 첫 모노레일 도시철도예요.', 'seoulDaily', ''],
  ['인천', '인천 제물포는 1883년에 국제 개항장으로 문을 열었어요.', 'incheon', ''],
  ['인천', '인천대교는 2009년 10월에 개통했어요. 전체 길이는 21.38 km예요.', 'molit', ''],
  ['인천', '인천국제공항은 2001년 3월 29일에 문을 열었어요.', 'archives', 'https://theme.archives.go.kr/next/govpo/detail.do?policySeq=323'],
  ['광주', '5.18 민주화운동 기록물은 2011년에 유네스코 세계기록유산이 됐어요.', 'archives', 'https://theme.archives.go.kr/next/koreaOfRecord/5_18.do'],
  ['광주', '광주비엔날레는 1995년 9월에 처음 열린 국제 현대미술 전시예요.', 'gb', ''],
  ['광주', '2015년 7월 광주에서 하계유니버시아드 대회가 열렸어요.', 'briefing', 'https://www.korea.kr/news/policyNewsView.do?newsId=148797628'],
  ['대전', '1993년 대전엑스포에는 108개 나라가 참가했어요. 93일 동안 열렸어요.', 'etnews', ''],
  ['대전', '대덕연구단지는 1973년 연구학원도시 건설 계획에서 시작됐어요. 2005년에 대덕연구개발특구가 됐어요.', 'archives', 'https://theme.archives.go.kr/next/koreaOfRecord/daedukResearch.do'],
  ['대전', '대전은 1989년에 직할시가 됐어요. 1995년에 광역시로 이름이 바뀌었어요.', 'aks', 'https://encykorea.aks.ac.kr/Article/E0054559'],
  ['울산', '울산은 1962년에 특정공업지구로 지정됐어요. 공업도시 울산이 여기서 시작됐어요.', 'archives', 'https://theme.archives.go.kr/next/industry/delegate1960A.do'],
  ['울산', '울산은 1997년 7월 15일에 광역시가 됐어요.', 'knnews', ''],
  ['울산', '반구천의 암각화는 2025년 7월 유네스코 세계유산이 됐어요. 우리나라의 17번째 세계유산이에요.', 'briefing', 'https://www.korea.kr/briefing/pressReleaseView.do?newsId=156562670'],
  ['울산', '태화강 국가정원은 2019년 7월 순천만에 이어 우리나라 두 번째 국가정원이 됐어요.', 'briefing', 'https://www.korea.kr/news/customizedNewsView.do?newsId=148946478'],
].map(([city, text, src, url]) => ({ city, text, src: SOURCES[src][0], url: url || SOURCES[src][1], checked: CHECKED }));

// 도시마다 차례로(저장, 다시 처음으로 돎): saved.trivia = { 도시: 다음 차례 }
export function createTrivia(saved) {
  if (!saved.trivia || typeof saved.trivia !== 'object' || Array.isArray(saved.trivia)) saved.trivia = {};
  const S = saved.trivia;
  const of = city => TRIVIA.filter(f => f.city === city);
  function next(city) {
    const L = of(city); if (!L.length) return null;
    const i = (Number.isInteger(S[city]) && S[city] >= 0 ? S[city] : 0) % L.length;
    S[city] = (i + 1) % L.length;
    return L[i];
  }
  return { next, of };
}
// 라디오 칸 모양(radio-core compose 와 같은 { title, lines })
export const card = (city, f) => ({ title: `📻 ${city} 이야기`, lines: [{ icon: '💡', text: f.text }, { icon: '📚', text: `출처: ${f.src}` }] });
