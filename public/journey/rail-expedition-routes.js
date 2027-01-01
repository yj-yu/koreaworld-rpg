// The order is a suggested journey through the game's rail network. Passenger
// counts and station dates stay in the existing station ledger.
const routes = [
  {
    id: 'inland',
    ko: '살미에서 문경까지',
    en: 'Salmi to Mungyeong',
    introKo: '중부내륙선 네 역 중 내린 사람이 탄 사람보다 많은 두 역을 찾아보세요.',
    introEn: 'At which two of these four inland stops did more passengers get off than on?',
    names: ['살미', '수안보온천', '연풍', '문경'],
  },
  {
    id: 'janghang',
    ko: '장항선을 따라 군산으로',
    en: 'To Gunsan on the Janghang Line',
    introKo: '홍성과 광천의 영업 개시일을 비교해 보세요. 두 역은 한 달 차이로 문을 열었습니다.',
    introEn: 'Compare the opening dates at Hongseong and Gwangcheon. The stations opened one month apart.',
    names: ['홍성', '광천', '대천', '서천', '장항', '군산'],
  },
  {
    id: 'honam',
    ko: '목포행 다섯 정거장',
    en: 'Five stops toward Mokpo',
    introKo: '나주에서 목포까지 승차 인원이 가장 적은 역을 찾고, 그 역에서 내린 사람 수도 확인하세요.',
    introEn: 'Find the quietest of the five stops by boardings. How many people got off there?',
    names: ['나주', '함평', '몽탄', '일로', '목포'],
  },
  {
    id: 'jeolla',
    ko: '전라선의 세 쌍',
    en: 'Three pairs on the Jeolla Line',
    introKo: '삼례부터 두 역씩 짝지어 보세요. 짝마다 영업을 시작한 날짜가 같습니다.',
    introEn: 'Pair the stops in order from Samnye. Each pair shares an opening date.',
    names: ['삼례', '전주', '임실', '오수역', '남원', '곡성'],
  },
  {
    id: 'southwest',
    ko: '순천에서 화순까지',
    en: 'Suncheon to Hwasun',
    introKo: '경전선 서부에서 1930년 크리스마스에 함께 영업을 시작한 두 역을 찾아보세요.',
    introEn: 'Look for two stations that opened on Christmas Day in 1930 on the western Gyeongjeon Line.',
    names: ['순천', '벌교', '득량', '보성', '능주', '화순'],
  },
  {
    id: 'southeast',
    ko: '진주에서 광양으로',
    en: 'Jinju to Gwangyang',
    introKo: '진주를 떠나 다섯 역을 더 방문하세요. 어느 역까지 하차 인원이 승차 인원보다 많을까요?',
    introEn: 'Visit five more stations after Jinju. How far does the run of more arrivals than departures last?',
    names: ['진주', '완사', '북천', '횡천', '하동', '광양'],
  },
  {
    id: 'donghae',
    ko: '동해선 북쪽으로',
    en: 'North on the Donghae Line',
    introKo: '영덕에서 묵호까지 북쪽으로 올라가며 승차 인원이 처음 10만 명을 넘는 역을 찾으세요.',
    introEn: 'Heading north from Yeongdeok to Mukho, find the first listed stop with over 100,000 boardings.',
    names: ['영덕', '후포', '울진', '삼척', '동해', '묵호'],
  },
  {
    id: 'mountains',
    ko: '동백산에서 갈아타기',
    en: 'Change at Dongbaeksan',
    introKo: '태백과 동백산의 역명 변경일을 비교한 뒤, 동백산에서 영동선으로 갈아타고 승부로 향하세요.',
    introEn: 'Compare the name changes at Taebaek and Dongbaeksan, then take the Yeongdong Line to Seungbu.',
    names: ['예미', '사북', '태백', '동백산', '철암', '승부'],
  },
  {
    id: 'gyeongbuk',
    ko: '영주에서 경북선으로',
    en: 'Join the Gyeongbuk Line at Yeongju',
    introKo: '풍기에서 영주로 가서 경북선으로 갈아타세요. 점촌과 상주 중 어느 역이 먼저 영업을 시작했을까요?',
    introEn: 'From Punggi, change at Yeongju for the Gyeongbuk Line. Which opened first, Jeomchon or Sangju?',
    names: ['풍기', '영주', '예천', '점촌', '상주', '김천'],
  },
];

export function expeditions(rail, profiles) {
  const stations = new Map();
  for (const station of rail.stations) {
    if (profiles.has(station)) stations.set(station.name, station);
  }
  const trips = [];
  for (const {names, ...trip} of routes) {
    const stops = names.map(name => stations.get(name));
    // A partial ledger must not silently turn a route into a shorter badge.
    if (stops.every(Boolean)) trips.push({...trip, stops});
  }
  return trips;
}
