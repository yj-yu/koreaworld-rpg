// Reserve training centres of Seoul and Gyeonggi. Row: ../grounds/region.js
// The place is open ground near the published address or bus stop (est: up to 610 m off, chosen so that no road or house of the map is touched). Halls and town are invented.
// Incheon: no centre there is called 과학화 in public sources, so there is none here. Gangdong-Songpa belongs to the Seocho centre.
export const CAPITAL = [
  { id: 'geumgok', label: '남양주', name: '남양주 금곡 과학화예비군훈련장', lat: 37.61708, lon: 127.20035, level: 40.3, side: 'n', town: 0 }, // public list: Hongyureung-ro 154, bus stop 금곡예비군훈련장
  { id: 'bakdal', label: '안양', name: '안양 박달 과학화예비군훈련장', lat: 37.38868, lon: 126.88303, level: 55.3, side: 'e', town: 1 }, // city notice: Sambong-ro 270, bus stop of the same name
  { id: 'yatap', label: '성남', name: '성남 야탑 과학화예비군훈련장', lat: 37.40135, lon: 127.15193, level: 164.9, side: 'e', town: 2 }, // bus stop 야탑고교.예비군훈련장 only, placed on the hill behind it
  { id: 'unhak', label: '용인', name: '용인 운학 과학화예비군훈련장', lat: 37.21625, lon: 127.22726, level: 104.5, side: 'e', town: 3 }, // notice of Myongji University: Mukdong-ro 73-1, bus stop of the same name
  { id: 'hwaseong', label: '화성', name: '수원화성 과학화예비군훈련장', lat: 37.21766, lon: 126.87456, level: 67.8, side: 'w', town: 4 }, // notice of Hanshin University: Bibong-myeon, Yangno-ri 762-6
  { id: 'pyeongtaek', label: '평택', name: '평택오산 과학화예비군훈련장', lat: 37.05630, lon: 127.02959, level: 23.1, side: 'w', town: 5 }, // notice of Ajou University: Godeok-dong san 421, bus stop of the same name
  { id: 'icheon', label: '이천', name: '이천 천덕봉 과학화예비군훈련장', lat: 37.33921, lon: 127.44743, level: 138.8, side: 'e', town: 0 }, // public charger listing: Baeksa-myeon, Gyeongsa-ri 615-6
  { id: 'danwon', label: '안산 단원', name: '안산 단원 과학화예비군훈련장', lat: 37.34295, lon: 126.79812, level: 49.5, side: 's', town: 1 }, // public listing: Seonbu-dong 123-2
  { id: 'sangnok', label: '안산 상록', name: '안산 상록 과학화예비군훈련장', lat: 37.34654, lon: 126.84563, level: 33.1, side: 'e', town: 2 }, // press: Yangsang-dong, Garugae-ro 112. Place along the road estimated from the number
  { id: 'jichuk', label: '고양', name: '고양 지축 과학화예비군훈련장', lat: 37.68888, lon: 126.96544, level: 142.3, side: 'w', town: 3 }, // public guide: Bukhansan-ro 727, bus stop 지축예비군훈련장
  { id: 'gyohyeon', label: '양주', name: '양주 교현 과학화예비군훈련장', lat: 37.69528, lon: 126.96499, level: 143.5, side: 'n', town: 4 }, // ministry's list: Jangheung-myeon 785, bus stop 솔고개.교현예비군훈련장
];
