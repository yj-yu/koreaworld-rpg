// Localized municipality labels for the nine province packs. The global UI
// dictionary also uses two of these names for a planet and a budget.
const towns = {
  강릉시: 'Gangneung', 동해시: 'Donghae', 삼척시: 'Samcheok', 속초시: 'Sokcho', 양구군: 'Yanggu',
  양양군: 'Yangyang', 영월군: 'Yeongwol', 원주시: 'Wonju', 인제군: 'Inje', 정선군: 'Jeongseon',
  철원군: 'Cheorwon', 춘천시: 'Chuncheon', 태백시: 'Taebaek', 평창군: 'Pyeongchang', 홍천군: 'Hongcheon',
  화천군: 'Hwacheon', 횡성군: 'Hoengseong', 가평군: 'Gapyeong', 고양시: 'Goyang', 과천시: 'Gwacheon',
  광명시: 'Gwangmyeong', 구리시: 'Guri', 군포시: 'Gunpo', 김포시: 'Gimpo', 남양주시: 'Namyangju',
  동두천시: 'Dongducheon', 부천시: 'Bucheon', 성남시: 'Seongnam', 수원시: 'Suwon', 시흥시: 'Siheung',
  안산시: 'Ansan', 안성시: 'Anseong', 안양시: 'Anyang', 양주시: 'Yangju', 양평군: 'Yangpyeong',
  여주시: 'Yeoju', 연천군: 'Yeoncheon', 오산시: 'Osan', 용인시: 'Yongin', 의왕시: 'Uiwang',
  의정부시: 'Uijeongbu', 이천시: 'Icheon', 파주시: 'Paju', 평택시: 'Pyeongtaek', 포천시: 'Pocheon',
  하남시: 'Hanam', 화성시: 'Hwaseong', 거제시: 'Geoje', 거창군: 'Geochang', 김해시: 'Gimhae',
  남해군: 'Namhae', 밀양시: 'Miryang', 사천시: 'Sacheon', 산청군: 'Sancheong', 양산시: 'Yangsan',
  의령군: 'Uiryeong', 진주시: 'Jinju', 창녕군: 'Changnyeong', 창원시: 'Changwon', 통영시: 'Tongyeong',
  하동군: 'Hadong', 함안군: 'Haman', 함양군: 'Hamyang', 합천군: 'Hapcheon', 경산시: 'Gyeongsan',
  경주시: 'Gyeongju', 고령군: 'Goryeong', 구미시: 'Gumi', 김천시: 'Gimcheon', 문경시: 'Mungyeong',
  봉화군: 'Bonghwa', 상주시: 'Sangju', 성주군: 'Seongju', 안동시: 'Andong', 영덕군: 'Yeongdeok',
  영양군: 'Yeongyang', 영주시: 'Yeongju', 영천시: 'Yeongcheon', 예천군: 'Yecheon', 울릉군: 'Ulleung',
  울진군: 'Uljin', 의성군: 'Uiseong', 청도군: 'Cheongdo', 청송군: 'Cheongsong', 칠곡군: 'Chilgok',
  포항시: 'Pohang', 강진군: 'Gangjin', 고흥군: 'Goheung', 곡성군: 'Gokseong', 광양시: 'Gwangyang',
  구례군: 'Gurye', 나주시: 'Naju', 담양군: 'Damyang', 목포시: 'Mokpo', 무안군: 'Muan', 보성군: 'Boseong',
  순천시: 'Suncheon', 신안군: 'Sinan', 여수시: 'Yeosu', 영광군: 'Yeonggwang', 영암군: 'Yeongam',
  완도군: 'Wando', 장성군: 'Jangseong', 장흥군: 'Jangheung', 진도군: 'Jindo', 함평군: 'Hampyeong',
  해남군: 'Haenam', 화순군: 'Hwasun', 고창군: 'Gochang', 군산시: 'Gunsan', 김제시: 'Gimje', 남원시: 'Namwon',
  무주군: 'Muju', 부안군: 'Buan', 순창군: 'Sunchang', 완주군: 'Wanju', 익산시: 'Iksan', 임실군: 'Imsil',
  장수군: 'Jangsu', 전주시: 'Jeonju', 정읍시: 'Jeongeup', 진안군: 'Jinan', 서귀포시: 'Seogwipo',
  제주시: 'Jeju City', 계룡시: 'Gyeryong', 공주시: 'Gongju', 금산군: 'Geumsan', 논산시: 'Nonsan',
  당진시: 'Dangjin', 보령시: 'Boryeong', 부여군: 'Buyeo', 서산시: 'Seosan', 서천군: 'Seocheon',
  아산시: 'Asan', 예산군: 'Yesan', 천안시: 'Cheonan', 청양군: 'Cheongyang', 태안군: 'Taean',
  홍성군: 'Hongseong', 괴산군: 'Goesan', 단양군: 'Danyang', 보은군: 'Boeun', 영동군: 'Yeongdong',
  옥천군: 'Okcheon', 음성군: 'Eumseong', 제천시: 'Jecheon', 증평군: 'Jeungpyeong', 진천군: 'Jincheon',
  청주시: 'Cheongju', 충주시: 'Chungju',
  광주시: 'Gwangju, Gyeonggi',
};

export function townName(cityId, en = false) {
  const town = cityId.slice(cityId.indexOf(' ') + 1);
  if (town === '고성군') {
    if (!en) return cityId;
    return cityId.startsWith('강원 ') ? 'Goseong, Gangwon' : 'Goseong, Gyeongnam';
  }
  return en && Object.hasOwn(towns, town) ? towns[town] : town;
}
