// Korea Heritage Service selections. The key is kind_code, province_code and number.
// The compiler checks the Korean title against the register before using coordinates.
export const selections = [
  {
    id: 'goheung', area: '전남 고흥군', city: 'Goheung',
    theme: '고인돌과 산성의 돌쌓기', themeEn: 'Dolmens and fortress stonework',
    stops: [
      ["23-36-0001590000000", "고흥유둔리덕암지석묘군", "Deogam Dolmens in Yudun-ri"],
      ["23-36-0001600000000", "고흥중산리지석묘군", "Jungsan-ri Dolmens"],
      ["23-36-0002070000000", "고흥남양리산성", "Namyang-ri Fortress"],
    ],
  },
  {
    id: 'gokseong', area: '전남 곡성군', city: 'Gokseong',
    theme: '향교와 옛 면사무소', themeEn: 'A school and the old township office',
    stops: [
      ["21-36-0001090000000", "옥과향교", "Okgwa Confucian School"],
      ["12-36-0013220000000", "곡성 가곡리 오층석탑", "Gagok-ri Five-story Pagoda"],
      ["79-36-0002220000000", "곡성 구 삼기면사무소", "Former Samgi Township Office"],
    ],
  },
  {
    id: 'gurye', area: '전남 구례군', city: 'Gurye',
    theme: '봉서리와 죽마리 고인돌', themeEn: 'Bongseo-ri and Jungma-ri dolmens',
    stops: [
      ["21-36-0001100000000", "구례향교", "Gurye Confucian School"],
      ["23-52-0001490000000", "구례봉서리지석묘군", "Bongseo-ri Dolmens"],
      ["31-36-0001820000000", "구례죽마리지석묘군", "Jungma-ri Dolmens"],
    ],
  },
  {
    id: 'boseong', area: '전남 보성군', city: 'Boseong',
    theme: '석탑의 층수 세기', themeEn: 'Counting the pagoda tiers',
    stops: [
      ["12-36-0011150000000", "보성 봉천리 오층석탑", "Bongcheon-ri Five-story Pagoda"],
      ["31-36-0001330000000", "보성계산리삼층석탑", "Gyesan-ri Three-story Pagoda"],
      ["21-36-0001410000000", "보성옥마리오층석탑", "Ongma-ri Five-story Pagoda"],
    ],
  },
  {
    id: 'yeonggwang', area: '전남 영광군', city: 'Yeonggwang',
    theme: '신천리 석탑에서 당간지주까지', themeEn: 'Stone pagoda to flagpole supports',
    stops: [
      ["12-36-0005040000000", "영광 신천리 삼층석탑", "Sincheon-ri Three-story Pagoda"],
      ["21-36-0001250000000", "영광향교", "Yeonggwang Confucian School"],
      ["21-36-0001530000000", "영광단주리당간지주", "Danju-ri Flagpole Supports"],
    ],
  },
  {
    id: 'jangseong', area: '전남 장성군', city: 'Jangseong',
    theme: '향교와 서원 사이 오층석탑', themeEn: 'Five tiers between two schools',
    stops: [
      ["21-36-0001050000000", "장성향교", "Jangseong Confucian School"],
      ["31-36-0001030000000", "장성 수산리 오층석탑", "Susan-ri Five-story Pagoda"],
      ["23-36-0000540000000", "장성 봉암서원", "Bongam Academy"],
    ],
  },
  {
    id: 'jangheung', area: '전남 장흥군', city: 'Jangheung',
    theme: '사인정과 두 배움터', themeEn: 'Sainjeong and the two schools',
    stops: [
      ["21-36-0000550000000", "장흥사인정", "Sainjeong Pavilion"],
      ["21-36-0001070000000", "장흥향교", "Jangheung Confucian School"],
      ["23-36-0000180000000", "장흥연곡서원", "Yeongok Academy"],
    ],
  },
  {
    id: 'haenam', area: '전남 해남군', city: 'Haenam',
    theme: '방산리에서 용일리 고분까지', themeEn: 'Burial mounds from Bangsan-ri to Yongil-ri',
    stops: [
      ["23-36-0001020000000", "해남신월리방대형고분", "Sinwol-ri Square Tomb"],
      ["23-36-0000850000000", "해남방산리장고봉고분", "Janggobong Tomb in Bangsan-ri"],
      ["31-36-0002320000000", "해남용일리용운고분군", "Yongun Tombs in Yongil-ri"],
    ],
  },
  {
    id: 'hwasun', area: '전남 화순군', city: 'Hwasun',
    theme: '능주의 옛 배움터와 정자', themeEn: 'Neungju school and pavilion',
    stops: [
      ["21-36-0001240000000", "능주향교", "Neungju Confucian School"],
      ["31-36-0002350000000", "화순관영리고분", "Gwanyeong-ri Tomb"],
      ["31-52-0000670000000", "영벽정", "Yeongbyeokjeong Pavilion"],
    ],
  },
  {
    id: 'buan', area: '전북 부안군', city: 'Buan',
    theme: '마을을 지킨 당산', themeEn: 'Village guardian shrines',
    stops: [
      ["18-35-0000190000000", "부안 동문안 당산", "Dongmunan Village Shrine"],
      ["24-35-0000180000000", "남문안당산", "Nammunan Village Shrine"],
      ["24-35-0000190000000", "돌모산당산", "Dolmosan Village Shrine"],
    ],
  },
  {
    id: 'wanju', area: '전북 완주군', city: 'Wanju',
    theme: '위봉산성 너머의 마애석불', themeEn: 'A rock carving beyond Wibong Fortress',
    stops: [
      ["12-35-0012430000000", "완주 송광사 대웅전", "Songgwangsa Main Hall"],
      ["13-35-0004710000000", "완주 위봉산성", "Wibong Fortress"],
      ["21-35-0000840000000", "수만리마애석불", "Suman-ri Rock-carved Buddha"],
    ],
  },
  {
    id: 'imsil', area: '전북 임실군', city: 'Imsil',
    theme: '오수의 정자와 망루', themeEn: 'Osu pavilion and lookout',
    stops: [
      ["31-35-0001670000000", "오괴정", "Ogoejeong Pavilion"],
      ["21-35-0000860000000", "오수리석불", "Osu-ri Stone Buddha"],
      ["79-35-0001880000000", "임실 오수망루", "Osu Watchtower"],
    ],
  },
  {
    id: 'jangsu', area: '전북 장수군', city: 'Jangsu',
    theme: '동촌리에서 창계서원까지', themeEn: 'Dongchon-ri to Changgye Academy',
    stops: [
      ["13-35-0005520000000", "장수 동촌리 고분군", "Dongchon-ri Tombs"],
      ["12-35-0002720000000", "장수향교 대성전", "Jangsu Confucian Shrine"],
      ["31-35-0000360000000", "창계서원", "Changgye Academy"],
    ],
  },
  {
    id: 'geumsan', area: '충남 금산군', city: 'Geumsan',
    theme: '두 마을의 석탑', themeEn: 'Stone towers of two villages',
    stops: [
      ["31-34-0003260000000", "탑선리석탑", "Tapseon-ri Stone Pagoda"],
      ["23-34-0001210000000", "금산향교", "Geumsan Confucian School"],
      ["31-34-0003270000000", "아인리석탑", "Ain-ri Stone Pagoda"],
    ],
  },
  {
    id: 'seocheon', area: '충남 서천군', city: 'Seocheon',
    theme: '한산의 성곽과 배움터', themeEn: 'Hansan fortress and schools',
    stops: [
      ["23-34-0001310000000", "한산향교", "Hansan Confucian School"],
      ["13-34-0000600000000", "서천 건지산성", "Geonji Fortress"],
      ["31-34-0001250000000", "문헌서원", "Munheon Academy"],
    ],
  },
  {
    id: 'yesan', area: '충남 예산군', city: 'Yesan',
    theme: '성당에서 향천사까지', themeEn: 'Church to Hyangcheonsa Temple',
    stops: [
      ["23-34-0001640000000", "예산성당", "Yesan Catholic Church"],
      ["23-34-0001380000000", "예산향교", "Yesan Confucian School"],
      ["31-34-0001740000000", "향천사구층석탑", "Hyangcheonsa Nine-story Pagoda"],
    ],
  },
  {
    id: 'cheongyang', area: '충남 청양군', city: 'Cheongyang',
    theme: '우산성과 읍내 석탑', themeEn: 'Usan Fortress and the town pagoda',
    stops: [
      ["23-34-0000810000000", "우산성", "Usan Fortress"],
      ["31-34-0001480000000", "청양삼층석탑", "Cheongyang Three-story Pagoda"],
      ["23-34-0001330000000", "청양향교", "Cheongyang Confucian School"],
    ],
  },
  {
    id: 'taean', area: '충남 태안군', city: 'Taean',
    theme: '백화산성으로 가는 세 지점', themeEn: 'Three landmarks up to Baekhwa Fortress',
    stops: [
      ["31-34-0002010000000", "남문리오층석탑", "Nammun-ri Five-story Pagoda"],
      ["21-34-0001230000000", "경이정", "Gyeongijeong Pavilion"],
      ["31-34-0002120000000", "백화산성", "Baekhwa Fortress"],
    ],
  },
  {
    id: 'hongseong', area: '충남 홍성군', city: 'Hongseong',
    theme: '홍주읍성 밖 절터와 향교', themeEn: 'Temple site and school beyond Hongju walls',
    stops: [
      ["13-34-0002310000000", "홍성 홍주읍성", "Hongju Walled Town"],
      ["31-34-0001590000000", "광경사지삼층석탑", "Gwanggyeongsa Site Pagoda"],
      ["23-34-0001350000000", "홍주향교", "Hongju Confucian School"],
    ],
  },
  {
    id: 'yeongdong', area: '충북 영동군', city: 'Yeongdong',
    theme: '영동향교에서 이의정 유적까지', themeEn: 'County school to the Yi Ui-jeong site',
    stops: [
      ["21-33-0000990000000", "영동향교", "Yeongdong Confucian School"],
      ["23-33-0000340000000", "영동 부용리 고분", "Buyong-ri Tomb"],
      ["31-33-0000060000000", "영동 이의정 유적", "Yi Ui-jeong Historic Site"],
    ],
  },
  {
    id: 'okcheon', area: '충북 옥천군', city: 'Okcheon',
    theme: '죽향리 석탑과 성당', themeEn: 'Jukhyang-ri stone pagoda and church',
    stops: [
      ["21-33-0000970000000", "옥천향교", "Okcheon Confucian School"],
      ["31-33-0000510000000", "옥천 죽향리사지 삼층석탑", "Jukhyang-ri Temple Site Pagoda"],
      ["79-33-0000070000000", "옥천성당", "Okcheon Catholic Church"],
    ],
  },
  {
    id: 'eumseong', area: '충북 음성군', city: 'Eumseong',
    theme: '모전석탑과 수정산성', themeEn: 'Brick-style pagoda and Sujeong Fortress',
    stops: [
      ["21-33-0000090000000", "음성 읍내리 오층모전석탑", "Eumnae-ri Five-story Stone Pagoda"],
      ["21-33-0001040000000", "음성향교", "Eumseong Confucian School"],
      ["23-33-0001110000000", "음성 수정산성", "Sujeong Fortress"],
    ],
  },
  {
    id: 'jeungpyeong', area: '충북 증평군', city: 'Jeungpyeong',
    theme: '추성산성에서 사곡리 우물로', themeEn: 'From Chuseong Fortress to Sagok-ri Well',
    stops: [
      ["13-33-0005270000000", "증평 추성산성", "Chuseong Fortress"],
      ["23-33-0001430000000", "증평 사곡리 우물", "Sagok-ri Well"],
      ["21-33-0001410000000", "증평 남하리사지 삼층석탑", "Namha-ri Temple Site Pagoda"],
    ],
  },
  {
    id: 'jincheon', area: '충북 진천군', city: 'Jincheon',
    theme: '농다리와 두 지붕', themeEn: 'Stone bridge and two rooftops',
    stops: [
      ["21-33-0000280000000", "진천 농다리", "Nongdari Bridge"],
      ["79-33-0000080000000", "대한성공회 진천성당", "Jincheon Anglican Church"],
      ["21-33-0001010000000", "진천향교", "Jincheon Confucian School"],
    ],
  },
];
