// How common the works of the plains are, by county.
// Sources: Gimje got five drainage districts at once in 2023, more than any other place (Jeonbuk Ilbo 2023-03-28); drainage stations and gates are built where
//   low farmland by a river floods again and again (Ministry of Agriculture, 2025-01-23).
// ESTIMATED: the two lists beyond Gimje, after where the low reclaimed and river plains of the country lie, and every share.

/** Low plains by the sea or a large river, where rain has to be pumped out of the fields */
export const LOW_PLAINS = new Set(['김제시', '부안군', '김해시', '당진시', '익산시', '나주시', '군산시', '정읍시', '서산시', '아산시', '평택시', '영암군', '강서구']);
/** Other wide paddy plains with canals of their own */
export const PLAINS = new Set(['예산군', '홍성군', '부여군', '논산시', '서천군', '고창군', '영광군', '함평군', '무안군', '해남군', '강진군', '고흥군', '보성군',
  '순천시', '창녕군', '밀양시', '함안군', '창원시', '의성군', '상주시', '경주시', '포항시', '철원군', '김포시', '파주시', '화성시', '안성시', '이천시', '여주시', '강화군',
  '완주군', '태안군', '보령시', '청주시']);

/** Share of the farmed squares of 500 m that get a canal */
export const canalShare = county => (LOW_PLAINS.has(county) ? .5 : PLAINS.has(county) ? .32 : .16);

/** Share of the canals that stand on legs. On the plains most lie in the ground */
export const raisedShare = county => (LOW_PLAINS.has(county) ? .22 : PLAINS.has(county) ? .3 : .42);

/** Metres between two gates in the banks */
export const gateSpacing = county => (LOW_PLAINS.has(county) ? 1500 : 3200);
