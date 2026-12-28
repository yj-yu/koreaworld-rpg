// Reserve training centres of Gwangju, Jeolla and Jeju. Row: ../grounds/region.js
// The place is open ground in the village of the published address (est: chosen so that no road or house of the map is touched). Halls and town are invented.
// Left out: Gwangju and Jeju (only ordinary grounds in the ministry's list), Yeosu Manseong-ri (closed in 2025, Newstop Jeonnam) and Wanju (listed both ways, and the press counts only Namwon and Jeongeup in Jeonbuk).
export const HONAM_JEJU = [
  { id: 'suncheon', label: '순천', name: '순천 과학화예비군훈련장', lat: 34.88304, lon: 127.43237, level: 56.3, side: 'n', town: 4 },   // opened 2025-02 (Newsis); map listing: Byeollyang-myeon, Uncheon-ri 339. Placed in the village
  { id: 'jeongeup', label: '정읍', name: '정읍 과학화예비군훈련장', lat: 35.59258, lon: 126.81501, level: 33.6, side: 'e', town: 2 },   // finished 2021-12 (Jeonbuk Ilbo); charging station listing: Yonggye-dong. Placed in the quarter
  { id: 'namwon', label: '남원', name: '남원 과학화예비군훈련장', lat: 35.47956, lon: 127.34968, level: 124.2, side: 'e', town: 1 },     // open since 2023 at the latest (CBS); ministry's list: Samae-myeon. Placed near the middle of the township
  { id: 'gangjin', label: '강진', name: '강진 과학화예비군훈련장', lat: 34.63413, lon: 126.73348, level: 44.7, side: 'n', town: 3 },    // in use 2026-02 (Namdo Ilbo); ministry's list: Gangjin-eup. Placed west of the town
  { id: 'mokpo', label: '목포', name: '목포 과학화예비군훈련장', lat: 34.82819, lon: 126.44807, level: 12.1, side: 'w', town: 0 },      // ministry's list 2026-04: Muan, Samhyang-eup, for eight cities and counties; no report of the opening found. Placed in the town
];
