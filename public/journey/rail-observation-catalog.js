// 지방 철도 현장 관찰 9코스. 역 이름은 RAIL_DATA의 canonical station name을 사용한다.
// 각 코스는 실제 플레이에서 역을 순서대로 방문하고 현장 단서를 모으는 작은 여행 단위다.
export const REGIONAL_RAIL_COURSES = [
  { id: 'regional-chungbuk', name: '충북선 들녘 코스', stops: ['청주공항', '오근장', '청주', '오송', '조치원', '부강'] },
  { id: 'regional-gyeongbuk', name: '경북선 들녘 코스', stops: ['김천', '옥산', '청리', '상주', '함창', '점촌'] },
  { id: 'regional-yeongdong', name: '영동선 산골 코스', stops: ['영주', '봉화', '춘양', '분천', '현동', '임기'] },
  { id: 'regional-taebaek', name: '태백선 탄광 코스', stops: ['제천', '쌍룡', '영월', '예미', '민둥산', '사북'] },
  { id: 'regional-janghang', name: '장항선 바다 코스', stops: ['천안', '온양온천', '예산역', '홍성', '대천', '군산'] },
  { id: 'regional-gyeongjeon-east', name: '동부 경전선 남해 코스', stops: ['부전', '태화강', '남창', '기장', '신해운대', '센텀'] },
  { id: 'regional-gyeongjeon-west', name: '서부 경전선 섬진강 코스', stops: ['순천', '하동', '횡천', '북천', '완사', '진주'] },
  { id: 'regional-east-coast', name: '동해안 파도 코스', stops: ['포항', '월포', '장사', '강구', '영덕', '영해'] },
  { id: 'regional-honam', name: '호남 들판 코스', stops: ['익산', '삼례', '전주'] },
];

export const REGIONAL_RAIL_STATION_COUNT = new Set(REGIONAL_RAIL_COURSES.flatMap(course => course.stops)).size;
