// Independent province expectations by station, not by route. Some stations
// serve places across a boundary. Guryegu, for example, is in Suncheon.
// These names address stations, not administrative units with the same name.
const provinceStops = {
  서울: '서울역 용산 수서 청량리',
  경기: '광명 동탄 평택지제 양평 판교 부발 가남 서화성 화성시청 향남 안중',
  강원: '만종 진부 강릉 원주 횡성 둔내 평창 정동진 묵호 동해 삼척 서원주 신기 도계 동백산 철암 쌍룡 영월 예미 민둥산 사북 고한 태백 옥원 임원 근덕',
  세종: '부강 조치원 전의',
  대전: '대전역 신탄진 서대전',
  충북: '오송 제천 단양 감곡장호원 앙성온천 충주 살미 수안보온천 연풍 청주 오근장 청주공항 증평 음성 주덕 삼탄 봉양 옥천 이원 지탄 심천 각계 영동 황간 추풍령',
  충남: '천안아산 공주 인주 합덕 홍성 천안 온양온천 신창 도고온천 신례원 예산역 삽교 광천 청소 대천 웅천 판교(서천) 서천 장항 계룡 연산 논산 강경',
  전북: '익산 정읍 전주 남원 군산 대야 함열 김제 신태인 삼례 임실 오수역',
  광주: '광주송정역 효천 서광주',
  전남: '나주 목포 순천 여수엑스포 곡성 구례구 여천 광양 진상 벌교 조성 예당 득량 보성 명봉 이양 능주 화순 백양사 장성 다시역 함평 무안 몽탄 일로 임성리',
  대구: '동대구역 서대구 대구',
  경북: '김천구미 신경주 영주 안동 포항 울진 영덕 풍기 의성 영천 문경 김천 옥산 청리 상주 함창 점촌 용궁 개포 예천 석포 승부 양원 분천 현동 임기 춘양 봉화 구미 약목 왜관 신동 경산 남성현 청도 서경주 안강 월포 장사 강구 영해 고래불 후포 평해 기성 매화 죽변 흥부',
  경남: '밀양 진영 창원중앙 창원 마산 진주 물금 원동 삼랑진 한림정 진례 중리 함안 군북 반성 완사 북천 횡천 하동 상동',
  울산: '울산 태화강 남창 북울산',
  부산: '부산역 부전 사상 구포 화명 센텀 신해운대 기장',
};
export const provinces = new Map();
for (const [province, group] of Object.entries(provinceStops)) for (const name of group.split(' ')) {
  if (provinces.has(name)) throw Error('Repeated station ' + name);
  provinces.set(name, province);
}
