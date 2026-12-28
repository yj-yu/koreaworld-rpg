// First settlement cluster in each named locality, copied from
// public/data/kr-dong-points.json. V-World GIS buildings (KOGL Type 1),
// Overture Maps and OpenStreetMap contributors (ODbL 1.0), administrative
// districts via vuski/admdongkor 2025-04-01. These are game collection
// areas, not facility locations. See tests/rural-depots.mjs for a replay.
// Crop associations follow countryside/roadside/crops.js. Catch groups
// follow countryside/harbour/{regions,seasons}.js, not catch statistics.
function depot(name, locality, lat, lon, buyer, crops, market) {
  return { name, locality, lat, lon, buyer, crops, market };
}

export const depots = {
  hongcheon: depot('홍천', '홍천군 홍천읍', 37.7127, 127.91275, 'wonju', ['corn'], '원주 민속풍물시장'),
  yanggu: depot('양구', '양구군 양구읍', 38.1642, 128.007875, 'chuncheon', ['watermelon'], '양양 전통시장'),
  yeongwol: depot('영월', '영월군 영월읍', 37.2588, 128.517875, 'wonju', ['corn'], '단양장'),
  jeongseon: depot('정선', '정선군 정선읍', 37.4038, 128.593125, 'wonju', ['corn'], '정선 아리랑시장'),
  yangyang: depot('양양', '양양군 양양읍', 38.1017, 128.56875, 'gangneung', ['squid'], '동해 북평시장'),
  gangneung: depot('강릉', '강릉시 주문진읍', 37.9058, 128.80425, 'wonju', ['squid'], '동해 북평시장'),
  danyang: depot('단양', '단양군 단양읍', 36.9816, 128.361625, 'chungju', ['garlic'], '단양장'),
  okcheon: depot('옥천', '옥천군 옥천읍', 36.3254, 127.58925, 'daejeon', ['peach', 'grape'], '보은전통시장'),
  boeun: depot('보은', '보은군 보은읍', 36.5157, 127.691875, 'cheongju', ['jujube'], '보은전통시장'),
  eumseong: depot('음성', '음성군 음성읍', 36.9648, 127.679125, 'chungju', ['peach', 'watermelon'], '진천 중앙시장'),
  cheongyang: depot('청양', '청양군 청양읍', 36.4666, 126.784625, 'daejeon', ['chili'], '보령 중앙시장'),
  seocheon: depot('서천', '서천군 서천읍', 36.1019, 126.719, 'jeonju', ['laver', 'webfoot'], '보령 중앙시장'),
  taean: depot('태안', '태안군 태안읍', 36.7967, 126.294625, 'daejeon', ['garlic', 'webfoot'], '보령 중앙시장'),
  buyeo: depot('부여', '부여군 부여읍', 36.3256, 126.97825, 'daejeon', ['watermelon', 'nut'], '부여 새시장'),
  yesan: depot('예산', '예산군 예산읍', 36.7366, 126.8565, 'daejeon', ['apple'], '온양 온천시장'),
  gochang: depot('고창', '고창군 고창읍', 35.4526, 126.67475, 'gwangju', ['watermelon', 'webfoot'], '순창 아랫장'),
  jangsu: depot('장수', '장수군 장수읍', 35.6517, 127.523375, 'jeonju', ['apple'], '거창시장'),
  muju: depot('무주', '무주군 무주읍', 36.0432, 127.645875, 'daejeon', ['apple'], '거창시장'),
  gunsan: depot('군산', '군산시 옥구읍', 35.9349, 126.7015, 'jeonju', ['webfoot'], '보령 중앙시장'),
  jindo: depot('진도', '진도군 진도읍', 34.5236, 126.229625, 'mokpo', ['laver', 'mustard'], '구례 오일장'),
  gokseong: depot('곡성', '곡성군 곡성읍', 35.3048, 127.2905, 'gwangju', ['melon'], '구례 오일장'),
  damyang: depot('담양', '담양군 담양읍', 35.3246, 126.98025, 'gwangju', ['strawberry'], '순창 아랫장'),
  jangheung: depot('장흥', '장흥군 장흥읍', 34.6923, 126.91775, 'suncheon', ['laver', 'octopus'], '구례 오일장'),
  yeosu: depot('여수', '여수시 돌산읍', 34.7232, 127.7505, 'suncheon', ['oyster', 'octopus'], '하동 공설시장'),
  bonghwa: depot('봉화', '봉화군 봉화읍', 36.9063, 128.759625, 'andong', ['apple', 'chili'], '단양장'),
  yeongyang: depot('영양', '영양군 영양읍', 36.6654, 129.1185, 'andong', ['chili'], '청송시장'),
  seongju: depot('성주', '성주군 성주읍', 35.9289, 128.262875, 'daegu', ['chamoe'], '거창시장'),
  cheongdo: depot('청도', '청도군 청도읍', 35.6807, 128.751125, 'daegu', ['peach', 'persimmon'], '밀양 아리랑시장'),
  pohang: depot('포항', '포항시 남구 구룡포읍', 35.9846, 129.531875, 'daegu', ['squid'], '청송시장'),
  ulleung: depot('울릉', '울릉군 울릉읍', 37.5283, 130.93675, 'pohang', ['squid'], '동해 북평시장'),
  uljin: depot('울진', '울진군 울진읍', 37.0279, 129.35425, 'pohang', ['squid'], '동해 북평시장'),
  tongyeong: depot('통영', '통영시 산양읍', 34.8262, 128.356375, 'jinju', ['oyster', 'octopus'], '남해 고현시장'),
  geoje: depot('거제', '거제시 일운면', 34.8411, 128.702125, 'jinju', ['oyster', 'anchovy'], '밀양 아리랑시장'),
  geochang: depot('거창', '거창군 거창읍', 35.6877, 127.903875, 'jinju', ['apple'], '거창시장'),
  haman: depot('함안', '함안군 가야읍', 35.3048, 128.406375, 'jinju', ['watermelon'], '밀양 아리랑시장'),
  sancheong: depot('산청', '산청군 산청읍', 35.4196, 127.879125, 'jinju', ['strawberry'], '하동 공설시장'),
  changnyeong: depot('창녕', '창녕군 창녕읍', 35.5442, 128.495875, 'daegu', ['onion', 'persimmon', 'watermelon'], '밀양 아리랑시장'),
  hamyang: depot('함양', '함양군 함양읍', 35.5161, 127.708625, 'jinju', ['apple', 'onion'], '거창시장'),
  pocheon: depot('포천', '포천시 소흘읍', 37.833, 127.1435, 'chuncheon', ['corn'], '양평시장'),
  yeoju: depot('여주', '여주시 가남읍', 37.1863, 127.537125, 'wonju', ['sweetpotato'], '양평시장'),
  ganghwa: depot('강화', '강화군 강화읍', 37.7823, 126.4985, 'wonju', ['sweetpotato'], '김포 오일장'),
  sinan: depot('신안 도초', '신안군 도초면', 34.7049, 125.942125, 'mokpo', ['laver', 'onion'], '보령 중앙시장'),
  gijang: depot('기장', '기장군 기장읍', 35.2552, 129.195875, 'jinju', ['mustard', 'kelp'], '밀양 아리랑시장'),
};
