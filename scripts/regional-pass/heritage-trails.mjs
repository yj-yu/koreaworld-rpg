// Korea Heritage Service selections. The key is kind_code, province_code and number.
// The compiler checks the Korean title against the register before using coordinates.
export const selections = [
  {
    id: 'inje', area: '강원 인제군', city: 'Inje',
    theme: '내설악 계곡과 봉정암', themeEn: 'Inner Seorak valleys and Bongjeongam',
    stops: [
      ["15-32-0001040000000", "설악산 내설악 만경대", "Mangyeongdae in Inner Seorak"],
      ["15-32-0000990000000", "설악산 수렴동 구곡담 계곡 일원", "Suryeomdong and Gugokdam Valleys"],
      ["12-51-0018320000000", "인제 봉정암 오층석탑", "Bongjeongam Five-story Pagoda"],
    ],
  },
  {
    id: 'geochang', area: '경남 거창군', city: 'Geochang',
    theme: '수승대와 황산마을 돌담', themeEn: 'Suseungdae and the walls of Hwangsan',
    stops: [
      ["15-38-0000880000000", "거창 용암정 일원", "Yongamjeong Pavilion and Grounds"],
      ["15-38-0000530000000", "거창 수승대", "Suseungdae Terrace"],
      ["79-38-0002590000000", "거창 황산마을 옛 담장", "Old Walls of Hwangsan Village"],
    ],
  },
  {
    id: 'hadong', area: '경남 하동군', city: 'Hadong',
    theme: '쌍계사에서 악양정까지', themeEn: 'Ssanggyesa Temple to Agyangjeong Pavilion',
    stops: [
      ["12-38-0005000000000", "하동 쌍계사 대웅전", "Ssanggyesa Main Hall"],
      ["21-38-0001300000000", "하동 탑리 삼층석탑", "Tap-ri Three-story Pagoda"],
      ["31-38-0002200000000", "하동 악양정", "Agyangjeong Pavilion"],
    ],
  },
  {
    id: 'hamyang', area: '경남 함양군', city: 'Hamyang',
    theme: '상림과 학사루 느티나무', themeEn: 'Sangnim Forest and the Haksaru zelkova',
    stops: [
      ["16-38-0001540000000", "함양 상림", "Sangnim Forest"],
      ["21-38-0000320000000", "함양 이은리 석불", "Ieun-ri Stone Buddha"],
      ["16-38-0004070000000", "함양 학사루 느티나무", "Haksaru Zelkova"],
    ],
  },
  {
    id: 'seongju', area: '경북 성주군', city: 'Seongju',
    theme: '경산리 성밖숲의 풍경', themeEn: 'The forest beyond the wall',
    stops: [
      ["16-37-0004030000000", "성주 경산리 성밖숲", "Seongbaksup Grove in Gyeongsan-ri"],
      ["21-37-0000610000000", "쌍충사적비", "Ssangchung Memorial Stele"],
      ["21-37-0000600000000", "동방사지칠층석탑", "Dongbangsa Site Seven-story Pagoda"],
    ],
  },
  {
    id: 'uljin', area: '경북 울진군', city: 'Uljin',
    theme: '두 향나무와 죽변등대', themeEn: 'Two junipers and Jukbyeon Lighthouse',
    stops: [
      ["16-37-0003120000000", "울진 화성리 향나무", "Hwaseong-ri Juniper"],
      ["16-37-0001580000000", "울진 후정리 향나무", "Hujeong-ri Juniper"],
      ["23-37-0001540000000", "울진죽변등대", "Jukbyeon Lighthouse"],
    ],
  },
  {
    id: 'cheongdo', area: '경북 청도군', city: 'Cheongdo',
    theme: '처진소나무에서 선암서원까지', themeEn: 'From the weeping pine to Seonam Academy',
    stops: [
      ["16-37-0002950000000", "청도 동산리 처진소나무", "Dongsan-ri Weeping Pine"],
      ["24-37-0001710000000", "청도 삼족대", "Samjokdae Pavilion"],
      ["21-37-0000790000000", "선암서원", "Seonam Academy"],
    ],
  },
  {
    id: 'muan', area: '전남 무안군', city: 'Muan',
    theme: '청천리 숲과 고절리 고분', themeEn: 'Cheongcheon-ri grove and Gojeol-ri tomb',
    stops: [
      ["16-36-0000820000000", "무안 청천리 팽나무와 개서어나무 숲", "Cheongcheon-ri Hackberry and Hornbeam Grove"],
      ["21-36-0001140000000", "무안향교", "Muan Confucian School"],
      ["31-36-0002250000000", "무안고절리고분", "Gojeol-ri Tomb"],
    ],
  },
  {
    id: 'yeongam', area: '전남 영암군', city: 'Yeongam',
    theme: '월곡리 느티나무와 옛 담장', themeEn: 'A zelkova and old village walls',
    stops: [
      ["16-36-0002830000000", "영암 월곡리 느티나무", "Wolgok-ri Zelkova"],
      ["79-36-0003680000000", "영암 죽정마을 옛 담장", "Old Walls of Jukjeong Village"],
      ["23-52-0000200000000", "왕인박사유적지", "Wangin Historic Site"],
    ],
  },
  {
    id: 'jindo', area: '전남 진도군', city: 'Jindo',
    theme: '쌍계사 숲과 초하리 무환자나무', themeEn: 'Ssanggyesa grove and the Choha-ri soapberry',
    stops: [
      ["16-36-0001070000000", "진도 쌍계사 상록수림", "Ssanggyesa Evergreen Grove"],
      ["21-36-0001210000000", "쌍계사대웅전", "Ssanggyesa Main Hall"],
      ["23-36-0002160000000", "진도초하리무환자나무", "Choha-ri Soapberry Tree"],
    ],
  },
  {
    id: 'hampyeong', area: '전남 함평군', city: 'Hampyeong',
    theme: '향교리 숲에서 옛 성당까지', themeEn: 'Hyanggyo-ri woods to the former church',
    stops: [
      ["16-36-0001080000000", "함평 향교리 느티나무 팽나무 개서어나무 숲", "Hyanggyo-ri Grove"],
      ["31-36-0001680000000", "영파정", "Yeongpajeong Pavilion"],
      ["79-36-0001170000000", "구 함평성당", "Former Hampyeong Catholic Church"],
    ],
  },
  {
    id: 'gangneung', area: '강원 강릉시', city: 'Gangneung',
    theme: '연곡에서 장덕리 은행나무로', themeEn: 'Yeongok to the Jangdeok-ri ginkgo',
    stops: [
      ["31-32-0000530000000", "연곡고분", "Yeongok Tomb"],
      ["21-32-0000360000000", "방내리삼층석탑", "Bangnae-ri Three-story Pagoda"],
      ["16-51-0001660000000", "강릉 장덕리 은행나무", "Jangdeok-ri Ginkgo"],
    ],
  },
  {
    id: 'donghae', area: '강원 동해시', city: 'Donghae',
    theme: '삼화사와 무릉계곡', themeEn: 'Samhwasa and Mureung Valley',
    stops: [
      ["23-51-0000900000000", "동해 삼화동 고려고분", "Samhwa-dong Goryeo Tomb"],
      ["12-51-0012770000000", "동해 삼화사 삼층석탑", "Samhwasa Three-story Pagoda"],
      ["15-51-0000370000000", "동해 무릉계곡", "Mureung Valley"],
    ],
  },
  {
    id: 'sokcho', area: '강원 속초시', city: 'Sokcho',
    theme: '설악산 두 폭포의 물길', themeEn: 'Two waterfalls of Seoraksan',
    stops: [
      ["16-51-0003510000000", "속초 설악동 소나무", "Seorak-dong Pine"],
      ["15-32-0000950000000", "설악산 비룡폭포 계곡 일원", "Biryong Falls Valley"],
      ["15-32-0000960000000", "설악산 토왕성폭포", "Towangseong Falls"],
    ],
  },
  {
    id: 'gimhae', area: '경남 김해시', city: 'Gimhae',
    theme: '두 마을의 이팝나무', themeEn: 'Fringe trees of two villages',
    stops: [
      ["16-38-0003070000000", "김해 천곡리 이팝나무", "Cheongok-ri Fringe Tree"],
      ["23-38-0002900000000", "김해 원지리 고분군", "Wonji-ri Tombs"],
      ["16-38-0001850000000", "김해 신천리 이팝나무", "Sincheon-ri Fringe Tree"],
    ],
  },
  {
    id: 'jinju', area: '경남 진주시', city: 'Jinju',
    theme: '석탑과 화석에 남은 발자국', themeEn: 'Stone pagodas and fossil footprints',
    stops: [
      ["21-38-0000050000000", "진주 청곡사 삼층석탑", "Cheonggoksa Three-story Pagoda"],
      ["21-38-0002000000000", "진주 두방사 다층석탑", "Dubangsa Stone Pagoda"],
      ["16-38-0003950000000", "진주 가진리 새발자국과 공룡발자국 화석산지", "Gajin-ri Bird and Dinosaur Tracks"],
    ],
  },
  {
    id: 'yeongju', area: '경북 영주시', city: 'Yeongju',
    theme: '느티나무와 갈참나무', themeEn: 'Two zelkovas and an oak',
    stops: [
      ["16-37-0002730000000", "영풍 단촌리 느티나무", "Danchon-ri Zelkova"],
      ["16-37-0002740000000", "영풍 태장리 느티나무", "Taejang-ri Zelkova"],
      ["16-37-0002850000000", "영풍 병산리 갈참나무", "Byeongsan-ri Oriental Oak"],
    ],
  },
  {
    id: 'gwangyang', area: '전남 광양시', city: 'Gwangyang',
    theme: '읍수와 이팝나무', themeEn: 'The town grove and its fringe tree',
    stops: [
      ["21-36-0001110000000", "광양향교", "Gwangyang Confucian School"],
      ["16-36-0002350000000", "광양읍수와 이팝나무", "Gwangyang Grove and Fringe Tree"],
      ["13-36-0004920000000", "광양 마로산성", "Maro Fortress"],
    ],
  },
  {
    id: 'naju', area: '전남 나주시', city: 'Naju',
    theme: '동백나무와 호랑가시나무', themeEn: 'A camellia and a holly tree',
    stops: [
      ["16-36-0005150000000", "나주 송죽리 금사정 동백나무", "Geumsajeong Camellia"],
      ["23-36-0001350000000", "나주신포리지석묘군", "Sinpo-ri Dolmens"],
      ["16-36-0005160000000", "나주 상방리 호랑가시나무", "Sangbang-ri Chinese Holly"],
    ],
  },
  {
    id: 'suncheon', area: '전남 순천시', city: 'Suncheon',
    theme: '평중리 이팝나무에서 송광사로', themeEn: 'From a fringe tree to Songgwangsa',
    stops: [
      ["16-36-0000360000000", "순천 평중리 이팝나무", "Pyeongjung-ri Fringe Tree"],
      ["12-36-0003950000000", "순천 선암사 동 서 삼층석탑", "Seonamsa Twin Pagodas"],
      ["21-36-0000590000000", "송광사삼청교및우화각", "Samcheong Bridge and Uhwagak Pavilion"],
    ],
  },
  {
    id: 'gunsan', area: '전북 군산시', city: 'Gunsan',
    theme: '공룡 발자국과 자천대', themeEn: 'Dinosaur tracks and Jacheondae',
    stops: [
      ["16-35-0005480000000", "군산 산북동 공룡발자국과 익룡발자국 화석산지", "Sanbuk-dong Dinosaur and Pterosaur Tracks"],
      ["79-35-0000640000000", "군산 동국사 대웅전", "Dongguksa Main Hall"],
      ["31-35-0001160000000", "자천대", "Jacheondae Pavilion"],
    ],
  },
  {
    id: 'namwon', area: '전북 남원시', city: 'Namwon',
    theme: '진기리 느티나무와 절터', themeEn: 'Jingi-ri zelkova and temple site',
    stops: [
      ["31-35-0000550000000", "호암서원", "Hoam Academy"],
      ["16-35-0002810000000", "남원 진기리 느티나무", "Jingi-ri Zelkova"],
      ["23-35-0000760000000", "귀정사지", "Gwijeongsa Temple Site"],
    ],
  },
  {
    id: 'seogwipo', area: '제주 서귀포시', city: 'Seogwipo',
    theme: '해안의 화석과 폭포', themeEn: 'Coastal fossils and falls',
    stops: [
      ["16-50-0001950000000", "제주 서귀포층 패류 화석산지", "Seogwipo Shell Fossils"],
      ["16-50-0003790000000", "제주 천지연 난대림", "Cheonjiyeon Warm-temperate Forest"],
      ["15-50-0000430000000", "제주 서귀포 정방폭포", "Jeongbang Falls"],
    ],
  },
  {
    id: 'gongju', area: '충남 공주시', city: 'Gongju',
    theme: '고마나루와 황새바위', themeEn: 'Gomanaru and Hwangsaebawi Rock',
    stops: [
      ["15-34-0000210000000", "공주 고마나루", "Gomanaru Ferry Site"],
      ["13-34-0004740000000", "공주 정지산 유적", "Jeongjisan Archaeological Site"],
      ["23-34-0001780000000", "공주 황새바위 천주교순교유적", "Hwangsaebawi Martyrs Site"],
    ],
  },
  {
    id: 'dangjin', area: '충남 당진시', city: 'Dangjin',
    theme: '면천 은행나무와 산성', themeEn: 'Myeoncheon ginkgo and hilltop fortress',
    stops: [
      ["23-34-0001410000000", "면천향교", "Myeoncheon Confucian School"],
      ["16-34-0005510000000", "당진 면천 은행나무", "Myeoncheon Ginkgo"],
      ["23-34-0001620000000", "당진성상리산성", "Seongsang-ri Fortress"],
    ],
  },
  {
    id: 'seosan', area: '충남 서산시', city: 'Seosan',
    theme: '두 서원과 향나무', themeEn: 'Two academies and a juniper',
    stops: [
      ["31-34-0002050000000", "성암서원", "Seongam Academy"],
      ["23-34-0000630000000", "서산둔당리지석묘", "Dundang-ri Dolmen"],
      ["16-34-0005530000000", "서산 송곡서원 향나무", "Songgok Academy Juniper"],
    ],
  },
];
