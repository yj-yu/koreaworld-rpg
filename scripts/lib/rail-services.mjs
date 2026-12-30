// Journey cards cover key stops across departures, not one train's calling pattern.
// Coordinates are approximate P625 records, Wikidata (CC0). Retain entity IDs here
// for field checks. Never send the source catalogue or query Wikidata at runtime.
// Legacy stop keys stay stable. Re-anchor points from P625 where the old
// regional simulation used an older building or a nearby road. The updated
// positions are within 40 m of the OSM tracks in public/korea/rw_*.json.
export const stationUpdates = [
  ['공주', 36.33245, 127.09685, 'Q1586754'],
  ['마산', 35.23590, 128.57728, 'Q624162'],
  ['만종', 37.35636, 127.89640, 'Q545459'],
  ['원주', 37.31626, 127.92178, 'Q545473'],
  ['안동', 36.57511, 128.67488, 'Q623565'],
  ['진영', 35.29861, 128.77389, 'Q1332309'],
  ['창원중앙', 35.24227, 128.70186, 'Q1332386'],
  ['진부', 37.64250, 128.57472, 'Q31179712'],
];
export const extraStops = [
  ['곡성', 35.2837, 127.304, 'Q1232230'],
  ['구례구', 35.1635, 127.453, 'Q1232219'],
  ['여천', 34.7791, 127.664, 'Q1163006'],
  ['서대구', 35.8808, 128.539, 'Q341676'],
  ['포항', 36.07138, 129.34227, 'Q624288'],
  ['횡성', 37.48278, 128.01028, 'Q31179710'],
  ['둔내', 37.51, 128.22111, 'Q31179696'],
  ['평창', 37.56222, 128.43, 'Q31179708'],
  ['정동진', 37.6914, 129.033, 'Q983383'],
  ['묵호', 37.5461, 129.108, 'Q1162845'],
  ['동해', 37.49798, 129.12276, 'Q1162839'],
  ['삼척', 37.42993, 129.17872, 'Q1599269'],
  ['울진', 36.98279, 129.39501, 'Q126365729'],
  ['영덕', 36.41042, 129.37731, 'Q31180375'],
  ['태화강', 35.53912, 129.35421, 'Q626465'],
  ['부전', 35.1646, 129.06, 'Q624891'],
  ['서원주', 37.3498, 127.837, 'Q545380'],
  ['단양', 36.97322, 128.34375, 'Q1591787'],
  ['풍기', 36.87401, 128.52312, 'Q727651'],
  ['의성', 36.3539, 128.693, 'Q728716'],
  ['영천', 35.9595, 128.939, 'Q755243'],
];

// https://etk.srail.kr/cms/archive.do?pageId=KR0405000000
// https://info.korail.com/info/selectBbsNttView.do?bbsNo=199&key=911&nttNo=25981
// Korail press releases at the same endpoint: 7472 (Donghae branch),
// 6830 (Gangneung), 23918 (Jungang extension), 25981 (coast).
const north = ['서울역', '광명', '천안아산', '오송'];
const srt = ['수서', '동탄', '평택지제', '천안아산', '오송'];
const southeast = ['대전역', '김천구미', '서대구', '동대구역'];
const busan = [...southeast, '신경주', '울산', '부산역'];
const jinju = [...southeast, '밀양', '진영', '창원중앙', '창원', '마산', '진주'];
const honam = ['공주', '익산', '정읍', '광주송정역', '나주', '목포'];
const jeolla = ['공주', '익산', '전주', '남원', '곡성', '구례구', '순천', '여천', '여수엑스포'];
const wonju = ['서울역', '청량리', '양평', '만종', '횡성'];
const donghae = ['정동진', '묵호', '동해'];
const bujeon = ['신경주', '태화강', '부전'];

export const services = [
  ['ktx-gyeongbu', 'KTX 경부선', [...north, ...busan]],
  ['ktx-honam', 'KTX 호남선', ['용산', ...north.slice(1), ...honam]],
  ['ktx-jeolla', 'KTX 전라선', ['용산', ...north.slice(1), ...jeolla]],
  ['ktx-gyeongjeon', 'KTX 경전선', [...north, ...jinju]],
  ['srt-gyeongbu', 'SRT 경부선', [...srt, ...busan]],
  ['srt-honam', 'SRT 호남선', [...srt, ...honam]],
  ['ktx-gangneung', 'KTX 강릉선', [...wonju, '둔내', '평창', '진부', '강릉']],
  ['ktx-jungang', 'KTX 중앙선', [
    '청량리', '양평', '서원주', '원주', '제천', '단양', '풍기', '영주', '안동', '의성', '영천', ...bujeon,
  ]],
  ['srt-jeolla', 'SRT 전라선', [...srt, ...jeolla]],
  ['srt-gyeongjeon', 'SRT 경전선', [...srt, ...jinju]],
  ['srt-donghae', 'SRT 동해선', [...srt, ...southeast, '포항']],
  ['ktx-donghae', 'KTX 동해선', [...north, ...southeast, '포항']],
  ['ktx-gangneung-donghae', 'KTX 강릉선 동해행', [...wonju, '평창', '진부', ...donghae]],
  ['ktx-coast', 'KTX 부전 강릉', ['강릉', ...donghae, '삼척', '울진', '영덕', '포항', ...bujeon]],
];
