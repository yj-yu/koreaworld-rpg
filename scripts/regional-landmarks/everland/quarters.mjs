// The quarters of the park whose ordinary buildings get park houses instead of office blocks. Outlines in metres on the frame of plan.mjs.
// Names of the houses come from OpenStreetMap. The looks are ESTIMATES in the spirit of each quarter; roofs follow the satellite picture where trees leave a view.
// `south`: corners beyond this line are left out. There the mapped house holds the open station of the Festival Train, which garden-train.mjs builds.
export const QUARTERS = {
  fair: { id: 'everland-global-fair', name: '에버랜드 글로벌 페어', en: 'Everland Global Fair', at: [205, -150], style: 'fair', outline: [[28, -126], [86, -130], [88, -236], [140, -262], [178, -268], [238, -262], [243, -212], [262, -150], [262, -55], [180, -40], [124, -24], [82, -24], [70, -72], [30, -74]] },
  village: { id: 'everland-aesop-village', name: '에버랜드 이솝 빌리지 가게와 식당', en: "Everland Aesop's Village Shops", at: [-136, -62], style: 'village', outline: [[-184, -120], [-88, -122], [-86, -92], [-112, -78], [-114, 4], [-160, 4], [-184, -30]] },
  holland: { id: 'everland-holland-village', name: '에버랜드 홀랜드 빌리지', en: 'Everland Holland Village', south: 203, at: [-100, 186], style: 'holland', outline: [[-142, 170], [-46, 168], [-42, 200], [-146, 200]] },
  middle: { id: 'everland-central-shops', name: '에버랜드 카니발 광장 가게', en: 'Everland Carnival Square Shops', at: [-70, 106], style: 'village', outline: [[-138, 128], [-92, 124], [-92, 78], [-62, 74], [4, 88], [2, 118], [-66, 110], [-84, 158], [-138, 158]] },
  stadium: { id: 'everland-grand-stadium', name: '에버랜드 그랜드 스타디움', en: 'Everland Grand Stadium', at: [16, 262], style: 'hall', outline: [[-30, 216], [64, 208], [64, 310], [-30, 312]] },
  east: { id: 'everland-american-adventure', name: '에버랜드 아메리칸 어드벤처 건물', en: 'Everland American Adventure Halls', at: [150, 230], style: 'hall', outline: [[92, 162], [186, 152], [196, 200], [182, 205], [214, 262], [212, 300], [92, 300], [90, 205]] },
  west: { id: 'everland-garden-west', name: '에버랜드 포시즌스 가든 서쪽 건물', en: 'Everland Houses West of the Garden', at: [-184, 262], style: 'village', outline: [[-208, 212], [-171, 212], [-171, 296], [-154, 298], [-154, 306], [-208, 306]] },
  southeast: { id: 'everland-southeast-halls', name: '에버랜드 허리케인 동쪽 건물', en: 'Everland Halls East of Hurricane', at: [268, 268], style: 'hall', outline: [[214, 270], [238, 228], [276, 228], [276, 188], [342, 188], [342, 300], [304, 330], [214, 330]] },
  northeast: { id: 'everland-northeast-houses', name: '에버랜드 판다월드 남동쪽 건물', en: 'Everland Houses beyond Panda World', at: [196, 126], style: 'village', outline: [[157, 84], [212, 84], [240, 112], [280, 134], [280, 168], [218, 170], [218, 180], [194, 180], [190, 152], [157, 138]] },
  coaster: { id: 'everland-coaster-shops', name: '에버랜드 롤링 엑스 트레인 북쪽 건물', en: 'Everland Houses North of Rolling X-Train', at: [8, -62], style: 'fair', outline: [[-24, -96], [2, -96], [2, -68], [46, -68], [46, -52], [-24, -52]] },
  skyway: { id: 'everland-skyway-top', name: '에버랜드 스카이웨이 위쪽 건물', en: 'Everland Skyway Upper Houses', at: [22, 55], style: 'village', outline: [[-6, 45], [53, 45], [53, 65], [-6, 65]] },
};
