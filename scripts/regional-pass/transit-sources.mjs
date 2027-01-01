// Only datasets used to identify the line, order and stop coordinates.
// No schedule, geometry, train or map features are republished.
export const sources = {
  pyeongchang: {
    file: 'kr-gangwon-pyeongchang', area: '강원 평창군', areaEn: 'Pyeongchang, Gangwon',
    bounds: [37.25, 37.70, 128.25, 128.60],
    files: [[15179956, '2026-12-15'], [15179952, '2026-12-15'], [15179944, '2026-12-15']],
  },
  hampyeong: {
    file: 'kr-jeolla-hampyeong', area: '전남 함평군', areaEn: 'Hampyeong, Jeonnam',
    bounds: [35.04, 35.20, 126.35, 126.65],
    files: [[15176672, '2026-10-26'], [15129754, '2026-07-03']],
  },
  changnyeong: {
    file: 'kr-gyeongnam-changnyeong', area: '경남 창녕군', areaEn: 'Changnyeong, Gyeongnam',
    bounds: [35.36, 35.61, 128.34, 128.68],
    files: [[15005337, '2026-05-08'], [15067528, '2026-11-09']],
  },
  miryang: {
    file: 'kr-gyeongnam-miryang', area: '경남 밀양시', areaEn: 'Miryang, Gyeongnam',
    bounds: [35.41, 35.60, 128.6, 128.85],
    files: [[15111088, '2022-09-08'], [15067528, '2026-11-09']],
  },
  jinju: {
    file: 'kr-gyeongnam-jinju', area: '경남 진주시', areaEn: 'Jinju, Gyeongnam',
    bounds: [35.13, 35.28, 127.93, 128.38],
    files: [[15111077, '2022-12-23'], [15067528, '2026-11-09']],
  },
  yangsan: {
    file: 'kr-gyeongnam-yangsan', area: '경남 양산시', areaEn: 'Yangsan, Gyeongnam',
    bounds: [35.27, 35.52, 128.90, 129.20],
    files: [[15160339, '2026-06-16'], [15156436, '2025-12-12']],
  },
  chuncheon: {
    file: 'kr-gangwon-chuncheon', area: '강원 춘천시', areaEn: 'Chuncheon, Gangwon',
    bounds: [37.76, 37.94, 127.59, 127.78],
    files: [[15060075, '2026-03-26']],
  },
  cheongju: {
    file: 'kr-chungcheong-cheongju', area: '충북 청주시', areaEn: 'Cheongju, Chungbuk',
    bounds: [36.57, 36.76, 127.30, 127.54],
    files: [[15178252, '2026-11-18'], [15067528, '2026-12']],
  },
};

export function verifyPack(pack, source) {
  if (pack.id !== source.file) throw Error('Incorrect snapshot: ' + pack.id);
  for (const [file, date] of source.files) {
    const url = 'https://www.data.go.kr/data/' + file + '/fileData.do';
    const entries = pack.sources.filter(entry => entry.url === url);
    if (entries.length !== 1 || entries[0].date !== date ||
        entries[0].license !== '이용허락범위 제한 없음') {
      throw Error('Review source date, license and attribution: ' + url);
    }
  }
}
