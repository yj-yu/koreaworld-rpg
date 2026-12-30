// Korea Heritage Service selections. The key is kind_code, province_code and number.
// The compiler checks the Korean title against the register before using coordinates.
export const selections = [
  {
    id: 'goseong-gw', area: '강원 고성군', city: 'Goseong',
    theme: '문암리와 왕곡마을의 풍경', themeEn: 'Munam-ri and Wanggok Village',
    stops: [
      ["13-32-0004260000000", "고성 문암리 유적", "Munam-ri Archaeological Site"],
      ["18-32-0002350000000", "고성 왕곡마을", "Wanggok Village"],
      ["31-32-0001040000000", "간성향교", "Ganseong Confucian School"],
    ],
  },
  {
    id: 'ulleung', area: '경북 울릉군', city: 'Ulleung',
    theme: '남서동에서 태하리 암각문으로', themeEn: 'Namseo tombs and Taeha rock inscriptions',
    stops: [
      ["23-37-0000720000000", "울릉남서동고분군", "Namseo-dong Tombs"],
      ["31-37-0004120000000", "울릉도태하리임오명각석문", "Imo Inscription in Taeha-ri"],
      ["31-37-0004110000000", "울릉도태하리광서명각석문", "Gwangseo Inscription in Taeha-ri"],
    ],
  },
  {
    id: 'sinan', area: '전남 신안군', city: 'Sinan',
    theme: '흑산도 진리와 사리마을', themeEn: 'Heuksando from Jin-ri to Sari Village',
    stops: [
      ["31-36-0001930000000", "신안흑산진리무심사지삼층석탑과석등", "Musimsa Site Pagoda and Lantern"],
      ["79-36-0007590000000", "신안 흑산성당", "Heuksan Catholic Church"],
      ["79-52-0002820000000", "신안 흑산도 사리마을 옛 담장", "Old Walls of Sari Village"],
    ],
  },
  {
    id: 'chuncheon', area: '강원 춘천시', city: 'Chuncheon',
    theme: '봉의산에서 칠층석탑까지', themeEn: 'Bonguisan to the seven-story pagoda',
    stops: [
      ["23-32-0000260000000", "춘천봉의산성", "Bongui Fortress"],
      ["21-32-0000020000000", "조양루", "Joyangnu Pavilion"],
      ["12-51-0000770000000", "춘천 칠층석탑", "Chuncheon Seven-story Stone Pagoda"],
    ],
  },
  {
    id: 'miryang', area: '경남 밀양시', city: 'Miryang',
    theme: '추화산성 양쪽의 정자', themeEn: 'Two pavilions by Chuhwa Fortress',
    stops: [
      ["31-38-0002150000000", "밀양 오연정", "Oyeonjeong Pavilion"],
      ["23-38-0000940000000", "밀양 추화산성", "Chuhwa Fortress"],
      ["21-38-0002430000000", "밀양 월연정", "Woryeonjeong Pavilion"],
    ],
  },
  {
    id: 'geoje', area: '경남 거제시', city: 'Geoje',
    theme: '옥녀봉 봉수대에서 아주동으로', themeEn: 'From Ongnyeobong Beacon to Aju-dong',
    stops: [
      ["23-38-0001290000000", "거제 옥녀봉 봉수대", "Ongnyeobong Beacon"],
      ["31-38-0000330000000", "거제 아주동 삼층석탑", "Aju-dong Stone Pagoda"],
      ["23-38-0001610000000", "거제 아주동 고분군", "Aju-dong Tombs"],
    ],
  },
  {
    id: 'pohang', area: '경북 포항시', city: 'Pohang',
    theme: '흥해에서 냉수리까지', themeEn: 'From Heunghae to Naengsu-ri',
    stops: [
      ["21-37-0004510000000", "포항 흥해향교 대성전", "Heunghae Confucian Shrine"],
      ["31-37-0003690000000", "칠인정", "Chirinjeong Pavilion"],
      ["23-37-0000950000000", "영일 냉수리 고분", "Naengsu-ri Tomb"],
    ],
  },
];
