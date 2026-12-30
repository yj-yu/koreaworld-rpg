// Korea Heritage Service, 국가유산청 국가유산검색 목록. Each comment is ccbaCpno.
// https://www.khs.go.kr/cha/SearchKindOpenapiList.do?pageUnit=20000&pageIndex=1
// Coordinates are catalogue points rounded to five decimals. Names use readable spacing.
// These game itineraries do not establish public access, paths or official trail alignments.
export const routes = [
  {
    id: "tourism-buyeo", name: "부여 절터에서 산성까지", en: "Buyeo temples and fortress",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["부여 군수리 사지", "Gunsu-ri Temple Site", 36.26901, 126.90904], // 1333400440000
      ["부여 정림사지 오층석탑", "Jeongnimsa Site Five-story Pagoda", 36.2793, 126.91336], // 1113400090000
      ["부여 동헌", "Buyeo Magistrate Hall", 36.28501, 126.91268], // 2113400960000
      ["부여 부소산성", "Busosanseong Fortress", 36.29086, 126.91262], // 1333400050000
    ],
  },
  {
    id: "tourism-gochang", name: "고창 읍성 밖 풍경", en: "Gochang beyond the walls",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["취석정", "Chwiseokjeong Pavilion", 35.4167, 126.70474], // 2113501530000
      ["고창읍성", "Gochang Walled Town", 35.43078, 126.70462], // 1333501450000
      ["고창 교촌리 멀구슬나무", "Gyochon-ri Chinaberry", 35.43537, 126.70219], // 1363505030000
      ["고창향교 대성전", "Gochang Confucian School Shrine", 35.43783, 126.70264], // 3413500980000
    ],
  },
  {
    id: "tourism-haman", name: "함안 말이산에서 무진정까지", en: "Haman tombs and pavilion",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["함안 말이산 고분군", "Marisan Tombs", 35.26898, 128.403], // 1333805150000
      ["함안 무진정", "Mujinjeong Pavilion", 35.25546, 128.42307], // 2113801580000
      ["함안 주리사지 사자석탑", "Jurisa Site Lion Pagoda", 35.24142, 128.42144], // 2113800080000
      ["함안향교", "Haman Confucian School", 35.23624, 128.41773], // 2113802110000
    ],
  },
  {
    id: "tourism-uiseong", name: "의성 시간의 흔적", en: "Layers of Uiseong",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["의성 제오리 공룡발자국 화석산지", "Jeo-ri Dinosaur Tracks", 36.28514, 128.69665], // 1363703730000
      ["의성 금성면 고분군", "Geumseong-myeon Tombs", 36.27389, 128.67709], // 1333705550000
      ["의성 탑리리 오층석탑", "Tapri-ri Five-story Pagoda", 36.25521, 128.68383], // 1113700770000
    ],
  },
  {
    id: "tourism-boeun", name: "보은 관아와 산성", en: "Boeun halls and fortress",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["보은향교", "Boeun Confucian School", 36.49211, 127.71357], // 2113300950000
      ["보은 동헌", "Boeun Magistrate Hall", 36.48451, 127.71544], // 2113301150000
      ["보은 삼년산성", "Samnyeonsanseong Fortress", 36.48857, 127.74232], // 1333302350000
      ["보은 대야리 고분군", "Daeya-ri Tombs", 36.47579, 127.74983], // 2333301560000
    ],
  },
  {
    id: "tourism-sunchang", name: "순창 읍내 기행", en: "Sunchang township",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["순화리 삼층석탑", "Sunhwa-ri Stone Pagoda", 35.37779, 127.13373], // 2113500260000
      ["순창향교 대성전", "Sunchang Confucian School Shrine", 35.37354, 127.13422], // 3413500680000
      ["귀래정", "Gwiraejeong Pavilion", 35.36595, 127.13992], // 3413500670000
    ],
  },
  {
    id: "tourism-yeongyang", name: "영양 석탑과 정자", en: "Yeongyang pagodas and pavilions",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["영양 현리 삼층석탑", "Hyeon-ri Three-story Pagoda", 36.65224, 129.11359], // 1123706100000
      ["영양 삼구정", "Samgujeong Pavilion", 36.65802, 129.14067], // 2113702320000
      ["영양 숙운정", "Sugunjeong Pavilion", 36.66483, 129.13918], // 3413704900000
      ["영양 삼지동 모전석탑", "Samji-dong Brick-style Stone Pagoda", 36.67416, 129.13658], // 2113704710000
    ],
  },
  {
    id: "tourism-gangjin", name: "강진 월출산 자락", en: "Gangjin foothills",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["무위사 삼층석탑", "Muwisa Stone Pagoda", 34.73861, 126.68655], // 3413600760000
      ["강진 백운동 원림", "Baegundong Garden", 34.74343, 126.69963], // 1353601150000
      ["강진 월남사지 삼층석탑", "Wollamsa Site Stone Pagoda", 34.74254, 126.71169], // 1123602980000
    ],
  },
  {
    id: "tourism-yecheon", name: "예천 두 석탑과 향교", en: "Yecheon twin pagoda tour",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["예천 개심사지 오층석탑", "Gaesimsa Site Five-story Pagoda", 36.65203, 128.45478], // 1112512180002
      ["예천 동본리 삼층석탑", "Dongbon-ri Stone Pagoda", 36.65893, 128.46176], // 1123704260000
      ["예천향교", "Yecheon Confucian School", 36.66088, 128.45527], // 3413701380000
      ["흑응산성", "Heugeungsanseong Fortress", 36.65852, 128.448], // 3413701440000
    ],
  },
  {
    id: "tourism-damyang", name: "담양 읍내 돌과 숲", en: "Damyang town and grove",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["남희정", "Namhijeong Pavilion", 35.31251, 126.98861], // 3413600180000
      ["담양 남산리 오층석탑", "Namsan-ri Five-story Pagoda", 35.31992, 126.9918], // 1123605060000
      ["담양 관방제림", "Gwanbangjerim Grove", 35.32378, 126.992], // 1363603660000
      ["담양향교", "Damyang Confucian School", 35.32612, 126.98543], // 2113601030000
    ],
  },
  {
    id: "tourism-yeongwol", name: "영월 옛 고을과 왕릉", en: "Yeongwol royal history",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["영월향교", "Yeongwol Confucian School", 37.18547, 128.47534], // 2113201000000
      ["영월부 관아", "Yeongwol Government Office", 37.18376, 128.47062], // 1333205340000
      ["영월 장릉", "Jangneung Royal Tomb", 37.19514, 128.45493], // 1333201960000
    ],
  },
  {
    id: "tourism-goesan", name: "괴산 향교와 동헌", en: "Goesan school and magistrate",
    source: "국가유산청 / Korea Heritage Service",
    stops: [
      ["괴산향교", "Goesan Confucian School", 36.81551, 127.78885], // 2113301020000
      ["괴산 동헌", "Goesan Magistrate Hall", 36.81036, 127.79241], // 2113301630000
      ["괴산 애한정", "Aehanjeong Pavilion", 36.80579, 127.823], // 2113300500000
    ],
  },
];
