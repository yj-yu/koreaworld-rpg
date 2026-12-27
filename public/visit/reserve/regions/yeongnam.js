// Reserve training centres of Busan, Daegu, Ulsan and Gyeongsang. Row: ../grounds/region.js
// The place is open ground near the published address (est: up to 900 m off, chosen so that no road, railway or house of the map is touched). Halls and town are invented.
// Daegu: no public notice of a centre of this kind was found (2026-12), so it has none here.
// Chilgok, Yeongcheon, Andong: the Army announced them for October 2026 (Newsis 2026-03-04) on the training grounds that were there before. No report of the opening day was found.
export const YEONGNAM = [
  { id: 'busan', label: '부산', name: '부산 과학화예비군훈련장', lat: 35.18769, lon: 129.17835, level: 77.4, side: 'n', town: 1 },         // press: Haeundae-gu Jwa-dong, near Sinhaeundae station. The first of its three grounds
  { id: 'ulsan', label: '울산', name: '울산 과학화예비군훈련장', lat: 35.48113, lon: 129.29410, level: 26.2, side: 'e', town: 3 },         // University of Ulsan: Namchang-ro 1117-27. Place along the road estimated from the number
  { id: 'gimhae', label: '김해', name: '김해 과학화예비군훈련장', lat: 35.28408, lon: 128.76636, level: 22.5, side: 'e', town: 0 },        // public list: Jinyeong-eup, Jukgok-ri 698-1. Placed in the village
  { id: 'jinju', label: '진주', name: '진주 과학화예비군훈련장', lat: 35.13392, lon: 128.17689, level: 34.1, side: 'e', town: 5 },         // Gyeongsang National University: Geumgok-myeon, Jeongjacheon-ro 15beon-gil 75-16
  { id: 'hapcheon', label: '합천', name: '합천 과학화예비군훈련장', lat: 35.37469, lon: 128.10553, level: 71, side: 's', town: 2 },        // Gyeongsang National University: Samga-myeon, Hapcheon-daero 455. Place along the road estimated from the number
  { id: 'chilgok', label: '칠곡', name: '칠곡 과학화예비군훈련장', lat: 36.01542, lon: 128.42683, level: 54.4, side: 'e', town: 4 },       // 병무청: Waegwan-eup, Agok 8-gil 50. Placed in the village
  { id: 'yeongcheon', label: '영천', name: '영천 과학화예비군훈련장', lat: 35.98928, lon: 128.92690, level: 105.4, side: 'w', town: 3 },   // 병무청: Cheonmun-ro 622-37
  { id: 'andong', label: '안동', name: '안동 과학화예비군훈련장', lat: 36.56857, lon: 128.70191, level: 142.6, side: 'e', town: 1 },       // 병무청: Gyeongdong-ro 371
];
