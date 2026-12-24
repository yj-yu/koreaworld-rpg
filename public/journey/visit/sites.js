// Where a visitor finds something to do outside Seoul (tiny, read by city-discovery.js every half second; the rest loads near a site).
// Positions are from the landmark data of this repository. at: where a stand is wanted; the free ground next to it is found in the
// game, so a stand stands within a few metres of the point (estimate). wind and range distances are estimates.
// do: 'surf' the whole beach, 'sunrise' waiting for the sun, 'photo' a passer-by takes your picture, 'hanbok' hire,
// 'archery', 'tour' the stamp posts of TOURS.
export const SITES = [
  { id: 'haeundae', name: '해운대', at: [35.1585, 129.1604], r: 1300, do: { surf: 1, photo: [35.15905, 129.1602, 160], sunrise: [35.15885, 129.1622] } },
  { id: 'gwangalli', name: '광안리', at: [35.1532, 129.1187], r: 1000, do: { surf: 1, photo: [35.15345, 129.1190, 150] } },
  { id: 'songjeong', name: '송정', at: [35.1787, 129.1996], r: 900, do: { surf: 1 } },
  { id: 'yonggungsa', name: '해동용궁사', at: [35.1884, 129.2231], r: 420, do: { sunrise: [35.18835, 129.2234], photo: [35.1886, 129.2229, 120] } },
  { id: 'gamcheon', name: '감천문화마을', at: [35.0975, 129.0106], r: 700, do: { photo: [35.0975, 129.0106, 200] } },
  { id: 'gyeongju', name: '경주', at: [35.8357, 129.2185], r: 1900, do: { hanbok: [35.83735, 129.21085], photo: [35.83514, 129.21912, 12], tour: 'silla' } },
  { id: 'bulguksa', name: '불국사', at: [35.7893, 129.3315], r: 420, do: { photo: [35.78945, 129.33175, 0] } },
  { id: 'jeonju', name: '전주 한옥마을', at: [35.8151, 127.1521], r: 750, do: { hanbok: [35.8146, 127.1507], photo: [35.8146, 127.14985, 0] } },
  { id: 'suwon', name: '수원 화성', at: [37.2843, 127.0168], r: 1500, do: { archery: [37.28855, 127.0238], tour: 'hwaseong', hanbok: [37.2817, 127.01555], photo: [37.2872, 127.0184, 333] } },
  // The peak itself is wooded in our land cover: its list points to the open beach across the bay, where people also wait
  { id: 'ilchulbong', name: '성산일출봉', at: [33.4590, 126.9400], r: 700, do: { sunrise: [33.4527, 126.9246], photo: [33.4611, 126.9372, 110] } },
  { id: 'gwangchigi', name: '광치기해변', at: [33.4527, 126.9243], r: 600, do: { sunrise: [33.4527, 126.9246], photo: [33.4529, 126.9243, 62] } },
  { id: 'jusangjeolli', name: '주상절리', at: [33.2379, 126.4252], r: 450, do: { photo: [33.2382, 126.4252, 180] } },
  { id: 'yongduam', name: '용두암', at: [33.5160, 126.5120], r: 450, do: { photo: [33.5158, 126.5119, 330] } },
  { id: 'hyeopjae', name: '협재', at: [33.3942, 126.2397], r: 600, do: { surf: 1, photo: [33.3938, 126.2402, 330] } },
  { id: 'hamdeok', name: '함덕', at: [33.5433, 126.6690], r: 700, do: { surf: 1 } },
];
// Walks with a stamp at every stop. The wall has a stamp tour in real life; which posts stand where is simplified.
export const TOURS = {
  hwaseong: { name: '화성 성곽 스탬프', stops: [
    ['paldal', '팔달문', 37.2773, 127.01676], ['seojang', '서장대', 37.28065, 127.01045], ['hwaseo', '화서문', 37.28555, 127.00990], ['jangan', '장안문', 37.28850, 127.01440],
    ['hwahong', '화홍문', 37.28725, 127.01775], ['dongjang', '동장대', 37.28820, 127.02280], ['changnyong', '창룡문', 37.28780, 127.02480], ['bongdon', '봉돈', 37.28140, 127.02095], ['haenggung', '화성행궁', 37.28190, 127.01440]] },
  silla: { name: '신라 도장 여행', stops: [
    ['cheomseong', '첨성대', 35.83510, 129.21942], ['daereung', '대릉원', 35.8373, 129.2128], ['wolji', '동궁과 월지', 35.8344, 129.2262], ['woljeong', '월정교', 35.8297, 129.2181], ['bunhwang', '분황사', 35.8405, 129.2333]] },
};
