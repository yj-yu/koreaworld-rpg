// Korea Heritage Service selections. The key is kind_code, province_code and number.
// The compiler checks the Korean title against the register before using coordinates.
export const selections = [
  {
    id: 'samcheok', area: '강원 삼척시', city: 'Samcheok',
    theme: '성내동에서 향교까지', themeEn: 'From Seongnae-dong to the county school',
    stops: [
      ["79-32-0001410000000", "삼척 성내동성당", "Seongnae-dong Catholic Church"],
      ["15-51-0000280000000", "삼척 죽서루와 오십천", "Jukseoru Pavilion and Osipcheon Stream"],
      ["21-32-0001020000000", "삼척향교", "Samcheok Confucian School"],
    ],
  },
  {
    id: 'wonju', area: '강원 원주시', city: 'Wonju',
    theme: '세 동네의 종교 건축', themeEn: 'Sacred structures of three neighbourhoods',
    stops: [
      ["79-32-0001390000000", "원주 원동성당", "Wondong Catholic Church"],
      ["21-32-0000490000000", "봉산동당간지주", "Bongsan-dong Flagpole Supports"],
      ["21-32-0000050000000", "일산동오층석탑", "Ilsan-dong Five-story Pagoda"],
    ],
  },
  {
    id: 'sacheon', area: '경남 사천시', city: 'Sacheon',
    theme: '읍성과 두 배움터', themeEn: 'The old town wall and two schools',
    stops: [
      ["23-38-0001440000000", "사천읍성", "Sacheon Walled Town"],
      ["21-38-0002200000000", "사천향교", "Sacheon Confucian School"],
      ["31-38-0000400000000", "사천 구계서원", "Gugye Academy"],
    ],
  },
  {
    id: 'yangsan', area: '경남 양산시', city: 'Yangsan',
    theme: '신기리 고인돌과 산성', themeEn: 'Singi-ri dolmen and fortress',
    stops: [
      ["23-38-0001030000000", "양산신기리지석묘", "Singi-ri Dolmen"],
      ["13-38-0000930000000", "양산 북정리 고분군", "Bukjeong-ri Tombs"],
      ["13-38-0000970000000", "양산 신기리 산성", "Singi-ri Fortress"],
    ],
  },
  {
    id: 'changwon', area: '경남 창원시', city: 'Changwon',
    theme: '관해정과 옛 성터', themeEn: 'Gwanhaejeong and the former county wall',
    stops: [
      ["31-38-0000020000000", "창원 관해정", "Gwanhaejeong Pavilion"],
      ["23-38-0000880000000", "창원 회원현성지", "Hoewon County Fortress Site"],
      ["31-38-0000820000000", "창원 몽고정", "Monggojeong Well"],
    ],
  },
  {
    id: 'gumi', area: '경북 구미시', city: 'Gumi',
    theme: '낙산리 석탑과 고분', themeEn: 'Naksan-ri pagoda and tombs',
    stops: [
      ["12-37-0004690000000", "구미 낙산리 삼층석탑", "Naksan-ri Three-story Pagoda"],
      ["13-37-0003360000000", "구미 낙산리 고분군", "Naksan-ri Tombs"],
      ["31-37-0000500000000", "삼가정", "Samgajeong Pavilion"],
    ],
  },
  {
    id: 'mungyeong', area: '경북 문경시', city: 'Mungyeong',
    theme: '사면석불에서 대웅전으로', themeEn: 'From a four-sided Buddha to the temple hall',
    stops: [
      ["21-37-0004030000000", "문경대승사사면석불", "Daeseungsa Four-sided Buddha"],
      ["31-37-0005950000000", "문경 윤필암 삼층이형석탑", "Yunpiram Three-story Pagoda"],
      ["21-37-0004530000000", "문경 김룡사 대웅전", "Gimnyongsa Main Hall"],
    ],
  },
  {
    id: 'sangju', area: '경북 상주시', city: 'Sangju',
    theme: '화달리와 병풍산의 옛 자취', themeEn: 'From Hwadal-ri to Byeongpungsan',
    stops: [
      ["12-37-0001170000000", "상주 화달리 삼층석탑", "Hwadal-ri Three-story Pagoda"],
      ["23-37-0000130000000", "정기룡장군유적", "General Jeong Gi-ryong Historic Site"],
      ["23-37-0001250000000", "상주 병풍산 고분군", "Byeongpungsan Tombs"],
    ],
  },
  {
    id: 'yeongcheon', area: '경북 영천시', city: 'Yeongcheon',
    theme: '향교와 조양각', themeEn: 'Confucian school and Joyanggak Pavilion',
    stops: [
      ["12-37-0006160000000", "영천향교 대성전", "Yeongcheon Confucian Shrine"],
      ["21-37-0001440000000", "영천조양각", "Joyanggak Pavilion"],
      ["24-37-0000200000000", "완귀정", "Wangwijeong Pavilion"],
    ],
  },
  {
    id: 'gimje', area: '전북 김제시', city: 'Gimje',
    theme: '두 사찰의 돌조각', themeEn: 'Stone carvings of two temples',
    stops: [
      ["12-35-0000290000000", "김제 금산사 심원암 삼층석탑", "Simwonam Stone Pagoda"],
      ["12-35-0000230000000", "김제 금산사 석련대", "Geumsansa Stone Lotus Pedestal"],
      ["21-35-0000620000000", "귀신사석탑", "Gwisinsa Pagoda"],
    ],
  },
  {
    id: 'iksan', area: '전북 익산시', city: 'Iksan',
    theme: '미륵산성과 두 절터', themeEn: 'Mireuk Fortress and two temple sites',
    stops: [
      ["23-35-0000120000000", "익산미륵산성", "Mireuk Fortress"],
      ["23-35-0001040000000", "사자사지", "Sajasa Temple Site"],
      ["11-35-0000110000000", "익산 미륵사지 석탑", "Mireuksa Site Stone Pagoda"],
    ],
  },
  {
    id: 'jeongeup', area: '전북 정읍시', city: 'Jeongeup',
    theme: '무성서원과 마을 석탑', themeEn: 'Museong Academy and the village pagoda',
    stops: [
      ["31-35-0001330000000", "송정", "Songjeong Pavilion"],
      ["13-35-0001660000000", "정읍 무성서원", "Museong Academy"],
      ["21-35-0001580000000", "무성리삼층석탑", "Museong-ri Stone Pagoda"],
    ],
  },
  {
    id: 'jeju-city', area: '제주 제주시', city: 'Jeju City',
    theme: '제주성에서 향교까지', themeEn: 'From Jeju Fortress to the school',
    stops: [
      ["23-50-0000030000000", "제주성지", "Jeju Fortress Site"],
      ["12-50-0003220000000", "제주 관덕정", "Gwandeokjeong Hall"],
      ["12-50-0019020000000", "제주향교 대성전", "Jeju Confucian Shrine"],
    ],
  },
  {
    id: 'nonsan', area: '충남 논산시', city: 'Nonsan',
    theme: '연산에서 황산성으로', themeEn: 'From Yeonsan to Hwangsan Fortress',
    stops: [
      ["23-34-0001190000000", "연산향교", "Yeonsan Confucian School"],
      ["23-34-0000560000000", "황산성", "Hwangsan Fortress"],
      ["23-34-0000940000000", "논산표정리고분군", "Pyojeong-ri Tombs"],
    ],
  },
  {
    id: 'boryeong', area: '충남 보령시', city: 'Boryeong',
    theme: '오층석탑과 화암서원', themeEn: 'Five-story pagoda and Hwaam Academy',
    stops: [
      ["31-34-0001390000000", "보령리오층석탑", "Boryeong-ri Five-story Pagoda"],
      ["23-34-0001120000000", "보령향교", "Boryeong Confucian School"],
      ["31-34-0001380000000", "화암서원", "Hwaam Academy"],
    ],
  },
  {
    id: 'asan', area: '충남 아산시', city: 'Asan',
    theme: '석탑에서 여민루까지', themeEn: 'Temple pagoda to Yeomillu Pavilion',
    stops: [
      ["31-34-0002320000000", "관음사석탑", "Gwaneumsa Pagoda"],
      ["23-34-0001140000000", "아산향교", "Asan Confucian School"],
      ["21-34-0000170000000", "여민루", "Yeomillu Pavilion"],
    ],
  },
  {
    id: 'cheonan', area: '충남 천안시', city: 'Cheonan',
    theme: '성거산성의 불교 유적', themeEn: 'Buddhist sites near Seonggeo Fortress',
    stops: [
      ["31-34-0002630000000", "성거산성", "Seonggeo Fortress"],
      ["31-34-0002540000000", "만일사 오층석탑", "Manilsa Five-story Pagoda"],
      ["12-34-0000990000000", "천안 천흥사지 당간지주", "Cheonheungsa Site Flagpole Supports"],
    ],
  },
  {
    id: 'cheongju', area: '충북 청주시', city: 'Cheongju',
    theme: '세 가지 건축 양식', themeEn: 'Three architectural traditions',
    stops: [
      ["21-33-0000390000000", "청주향교", "Cheongju Confucian School"],
      ["21-33-0001490000000", "청주 성공회 성당", "Cheongju Anglican Church"],
      ["21-33-0001090000000", "청주 청녕각", "Cheongnyeonggak Hall"],
    ],
  },
  {
    id: 'taebaek', area: '강원 태백시', city: 'Taebaek',
    theme: '석장승에서 장성의 다리와 옛 등기소로', themeEn: 'Stone guardian, bridge and former registry',
    stops: [
      ["24-32-0000040000000", "태백산석장승", "Taebaeksan Stone Guardian"],
      ["79-51-0001110000000", "태백 장성이중교", "Jangseong Double Bridge"],
      ["79-51-0001660000000", "구 태백등기소", "Former Taebaek Registry Office"],
    ],
  },
  {
    id: 'tongyeong', area: '경남 통영시', city: 'Tongyeong',
    theme: '향교에서 세병관과 충렬사로', themeEn: 'From the county school to Sebyeonggwan and Chungnyeolsa',
    stops: [
      ["21-38-0002180000000", "통영향교", "Tongyeong Confucian School"],
      ["11-38-0003050000000", "통영 세병관", "Sebyeonggwan Hall"],
      ["13-38-0002360000000", "통영 충렬사", "Chungnyeolsa Shrine"],
    ],
  },
  {
    id: 'gimcheon', area: '경북 김천시', city: 'Gimcheon',
    theme: '신리 정려비와 봉황대, 김산향교', themeEn: 'Silli monument, Bonghwangdae and Gimsan school',
    stops: [
      ["31-37-0003870000000", "김천신리영천이씨정려비", "Silli Monument to the Yeongcheon Yi Clan"],
      ["31-37-0000150000000", "봉황대", "Bonghwangdae"],
      ["21-37-0004630000000", "김산향교", "Gimsan Confucian School"],
    ],
  },
  {
    id: 'mokpo', area: '전남 목포시', city: 'Mokpo',
    theme: '옛 영사관에서 오포대와 은행까지', themeEn: 'From the former consulate to the noon gun and bank',
    stops: [
      ["13-36-0002890000000", "구 목포 일본영사관", "Former Japanese Consulate in Mokpo"],
      ["31-36-0001380000000", "목포오포대", "Mokpo Noon Gun Platform"],
      ["79-36-0000290000000", "구 호남은행 목포지점", "Former Mokpo Branch of Honam Bank"],
    ],
  },
  {
    id: 'jeonju', area: '전북 전주시', city: 'Jeonju',
    theme: '전동성당과 두 배움터', themeEn: 'Jeondong Cathedral and two Confucian schools',
    stops: [
      ["13-35-0002880000000", "전주 전동성당", "Jeondong Cathedral"],
      ["13-35-0003790000000", "전주향교", "Jeonju Confucian School"],
      ["31-35-0000110000000", "반곡서원", "Bangok Confucian Academy"],
    ],
  },
  {
    id: 'gyeryong', area: '충남 계룡시', city: 'Gyeryong',
    theme: '모원재에서 정려를 지나 염선재로', themeEn: 'From Mowonjae past the plaque to Yeomseonjae',
    stops: [
      ["31-34-0003080000000", "모원재", "Mowonjae Hall"],
      ["31-34-0003380000000", "이심원충신정려현판", "Commemorative Plaque for Yi Sim-won"],
      ["31-34-0003160000000", "염선재", "Yeomseonjae Hall"],
    ],
  },
];
