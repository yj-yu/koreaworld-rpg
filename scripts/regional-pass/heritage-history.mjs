// Korea Heritage Service selections. The key is kind_code, province_code and number.
// The compiler checks the Korean title against the register before using coordinates.
export const selections = [
  {
    id: 'pyeongchang', area: '강원 평창군', city: 'Pyeongchang',
    theme: '노산성에서 오층석탑까지', themeEn: 'From Nosan Fortress to the five-story pagoda',
    stops: [
      ["23-51-0000800000000", "평창노산성", "Nosan Fortress"],
      ["21-32-0001010000000", "평창향교", "Pyeongchang Confucian School"],
      ["31-51-0000300000000", "유동리오층석탑", "Yudong-ri Five-story Stone Pagoda"],
    ],
  },
  {
    id: 'hongcheon', area: '강원 홍천군', city: 'Hongcheon',
    theme: '희망리의 돌과 진리의 석불', themeEn: 'Stonework in Huimang-ri and Jin-ri',
    stops: [
      ["12-51-0000790000000", "홍천 희망리 삼층석탑", "Huimang-ri Stone Pagoda"],
      ["31-32-0000140000000", "홍천진리석불", "Jin-ri Stone Buddha"],
      ["12-51-0000800000000", "홍천 희망리 당간지주", "Huimang-ri Flagpole Supports"],
    ],
  },
  {
    id: 'hwacheon', area: '강원 화천군', city: 'Hwacheon',
    theme: '선사 유적에서 향교까지', themeEn: 'From early settlements to the county school',
    stops: [
      ["21-32-0000300000000", "위라리칠층석탑", "Wira-ri Seven-story Stone Pagoda"],
      ["23-32-0000830000000", "화천용암리선사유적", "Yongam-ri Prehistoric Site"],
      ["31-32-0001020000000", "화천향교", "Hwacheon Confucian School"],
    ],
  },
  {
    id: 'hoengseong', area: '강원 횡성군', city: 'Hoengseong',
    theme: '두 석탑 사이의 향교', themeEn: 'A school between two stone pagodas',
    stops: [
      ["21-32-0000190000000", "중금리삼층석탑", "Junggeum-ri Three-story Pagoda"],
      ["31-32-0001000000000", "횡성향교", "Hoengseong Confucian School"],
      ["21-32-0000230000000", "읍하리삼층석탑", "Eupha-ri Three-story Pagoda"],
    ],
  },
  {
    id: 'goseong-gn', area: '경남 고성군', city: 'Goseong',
    theme: '두 고인돌과 마을 담장', themeEn: 'Dolmens and village walls',
    stops: [
      ["23-38-0000360000000", "고성 오방리 지석묘", "Obang-ri Dolmen"],
      ["23-38-0000370000000", "고성 학림리 지석묘", "Hangnim-ri Dolmen"],
      ["79-38-0002580000000", "고성 학동마을 옛 담장", "Old Walls of Hakdong Village"],
    ],
  },
  {
    id: 'sancheong', area: '경남 산청군', city: 'Sancheong',
    theme: '절터와 두 배움터', themeEn: 'The temple site and two schools',
    stops: [
      ["23-38-0002250000000", "산청지곡사지", "Jigoksa Temple Site"],
      ["21-38-0002240000000", "산청향교", "Sancheong Confucian School"],
      ["31-38-0000490000000", "산청 서계서원", "Seogye Confucian Academy"],
    ],
  },
  {
    id: 'uiryeong', area: '경남 의령군', city: 'Uiryeong',
    theme: '성터와 고분 사이의 서원', themeEn: 'The academy between fortress and tombs',
    stops: [
      ["23-38-0000640000000", "의령 벽화산성지", "Byeokhwa Fortress Site"],
      ["31-38-0001310000000", "의령 덕곡서원", "Deokgok Academy"],
      ["23-38-0001890000000", "의령 중동리 고분군", "Jungdong-ri Tombs"],
    ],
  },
  {
    id: 'changnyeong', area: '경남 창녕군', city: 'Changnyeong',
    theme: '얼음 창고와 두 석탑', themeEn: 'The icehouse and two pagodas',
    stops: [
      ["11-38-0000340000000", "창녕 술정리 동 삼층석탑", "East Pagoda of Suljeong-ri"],
      ["12-38-0003100000000", "창녕 석빙고", "Changnyeong Stone Icehouse"],
      ["21-38-0000100000000", "창녕 퇴천리 삼층석탑", "Toecheon-ri Stone Pagoda"],
    ],
  },
  {
    id: 'hapcheon', area: '경남 합천군', city: 'Hapcheon',
    theme: '해인사의 석등과 계곡 정자', themeEn: 'Temple lanterns and a valley pavilion',
    stops: [
      ["12-38-0005180000000", "합천 해인사 원당암 다층석탑 및 석등", "Wondangam Pagoda and Stone Lantern"],
      ["21-38-0002540000000", "합천 해인사 삼층석탑", "Haeinsa Three-story Pagoda"],
      ["31-38-0001720000000", "합천 농산정", "Nongsanjeong Pavilion"],
    ],
  },
  {
    id: 'goryeong', area: '경북 고령군', city: 'Goryeong',
    theme: '지산동 고분과 주산성', themeEn: 'Jisan-dong tombs and Jusan Fortress',
    stops: [
      ["12-37-0000540000000", "고령 지산리 당간지주", "Jisan-ri Flagpole Supports"],
      ["13-37-0000790000000", "고령 지산동 고분군", "Jisan-dong Tombs"],
      ["13-37-0000610000000", "고령 주산성", "Jusan Fortress"],
    ],
  },
  {
    id: 'bonghwa', area: '경북 봉화군', city: 'Bonghwa',
    theme: '세 정자의 이름을 찾아서', themeEn: 'Three pavilions by name',
    stops: [
      ["21-37-0005080000000", "봉화 경체정", "Gyeongchejeong Pavilion"],
      ["31-37-0006060000000", "봉화 뇌풍정", "Noepungjeong Pavilion"],
      ["31-37-0002490000000", "사덕정", "Sadeokjeong Pavilion"],
    ],
  },
  {
    id: 'yeongdeok', area: '경북 영덕군', city: 'Yeongdeok',
    theme: '영해의 정자와 향교', themeEn: 'Yeonghae pavilions and school',
    stops: [
      ["31-37-0003920000000", "영해입천정", "Ipcheonjeong Pavilion"],
      ["31-37-0003970000000", "괴시리괴정", "Goejeong Pavilion in Goesi-ri"],
      ["31-37-0005130000000", "영덕영해향교", "Yeonghae Confucian School"],
    ],
  },
  {
    id: 'chilgok', area: '경북 칠곡군', city: 'Chilgok',
    theme: '송림사에서 가산산성까지', themeEn: 'Songnimsa Temple to Gasan Fortress',
    stops: [
      ["12-37-0021310000000", "칠곡 송림사 대웅전", "Songnimsa Main Hall"],
      ["12-37-0005100000000", "칠곡 기성리 삼층석탑", "Giseong-ri Three-story Pagoda"],
      ["13-37-0002160000000", "칠곡 가산산성", "Gasan Fortress"],
    ],
  },
];
