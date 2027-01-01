// Selected checkpoints, in travel order. No arrival times or transfer guarantees.
// Source snapshots and directional trip IDs are in tests/regional-pass-bus.mjs.
// A transfer uses one shared stop ID, including the side of the road.
const chungju = 'Chungju City, data.go.kr';
const yangpyeong = 'Gyeonggi Data Dream, data.go.kr';
const jeju = 'Jeju Province, MOLIT, data.go.kr';

export const routes = [
  {
    id: 'bus-chungju-rowing', source: chungju,
    name: '충주 112-1번, 탄금대에서 조정경기장까지',
    en: 'Chungju 112-1, Tangeumdae to the rowing course',
    stops: [
      ['터미널(하이마트건너편)', 'Terminal, opposite Hi-Mart', 36.980545, 127.914229],
      ['탄금공원', 'Tangeum Park', 36.985423, 127.905308],
      ['탄금대입구', 'Tangeumdae entrance', 36.986151, 127.901976],
      ['중앙탑', 'Jungangtap Pagoda', 37.018632, 127.86434],
      ['조정경기장', 'Rowing course', 37.02111, 127.862733],
    ],
  },
  {
    id: 'bus-chungju-suanbo', source: chungju,
    name: '충주 411번에서 240번으로, 노은에서 수안보까지',
    en: 'Chungju 411 to 240, Noeun to Suanbo',
    stops: [
      ['노은', 'Noeun', 37.047496, 127.756145],
      ['중앙탑', 'Jungangtap Pagoda', 37.018928, 127.863986],
      ['탄금공원', 'Tangeum Park', 36.985423, 127.905308],
      ['터미널(하이마트건너편), 240번 환승', 'Terminal, opposite Hi-Mart, change to 240', 36.980545, 127.914229],
      ['옹달샘시장', 'Ongdalsaem Market', 36.964594, 127.932717],
      ['살미면행정복지센터', 'Salmi Township Office', 36.903424, 127.963209],
      ['수안보(우체국)', 'Suanbo Post Office', 36.847606, 127.990511],
    ],
  },
  {
    id: 'bus-chungju-dam', source: chungju,
    name: '충주 301번, 호암지에서 충주나루까지',
    en: 'Chungju 301, Hoam Reservoir to Chungju Naru',
    stops: [
      ['호암지', 'Hoam Reservoir', 36.966597, 127.923868],
      ['무학시장', 'Muhak Market', 36.973439, 127.927404],
      ['농수산시장', 'Produce and seafood market', 37.005034, 127.920249],
      ['충주댐', 'Chungju Dam', 37.008732, 127.985137],
      ['충주댐물문화관', 'Chungju Dam Water Culture Center', 37.004532, 127.996929],
      ['충주나루휴게소', 'Chungju Naru Rest Area', 36.997138, 128.005215],
    ],
  },
  {
    id: 'bus-chungju-lake', source: chungju,
    name: '충주 316번, 자유시장에서 충주호까지',
    en: 'Chungju 316, Jayu Market to Chungju Lake',
    stops: [
      ['자유시장(맞은편)', 'Opposite Jayu Market', 36.972763, 127.934052],
      ['터미널', 'Terminal', 36.98254, 127.916978],
      ['충주자연생태체험관', 'Chungju Nature Center', 37.025459, 127.952697],
      ['동량', 'Dongnyang', 37.027146, 127.968329],
      ['충주호리조트', 'Chungju Lake Resort', 37.033012, 128.039297],
    ],
  },
  {
    id: 'bus-yangpyeong-rivers', source: yangpyeong,
    name: '양평 3번에서 88-1번으로, 두물머리 지나 문호리까지',
    en: 'Yangpyeong 3 to 88-1, via Dumulmeori to Munho-ri',
    stops: [
      ['양평터미널', 'Yangpyeong Terminal', 37.491233, 127.502183],
      ['양평시장입구', 'Yangpyeong Market entrance', 37.489933, 127.493717],
      ['아신리.아신역입구', 'Asin-ri, Asin Station entrance', 37.51205, 127.447617],
      ['신원역', 'Sinwon Station', 37.52535, 127.37165],
      ['양수리두물머리, 88-1번 환승', 'Yangsu-ri Dumulmeori, change to 88-1', 37.5439, 127.3204],
      ['노적사입구.건지미', 'Nojeoksa Temple entrance, Geonjimi', 37.576283, 127.336433],
      ['문호리종점', 'Munho-ri terminus', 37.604017, 127.354217],
    ],
  },
  {
    id: 'bus-yangpyeong-flowers', source: yangpyeong,
    name: '양평 6-2번, 사나사 입구와 들꽃수목원',
    en: 'Yangpyeong 6-2, Sanasa Temple entrance and Wildflower Garden',
    stops: [
      ['양평터미널', 'Yangpyeong Terminal', 37.491233, 127.502183],
      ['용천2리사나사입구', 'Yongcheon 2-ri, Sanasa Temple entrance', 37.5267, 127.492033],
      ['옥천농협.체육공원', 'Okcheon Nonghyup, Sports Park', 37.521533, 127.460183],
      ['아신역', 'Asin Station', 37.5135, 127.443067],
      ['들꽃수목원', 'Wildflower Garden', 37.502783, 127.470167],
    ],
  },
  {
    id: 'bus-yangpyeong-art', source: yangpyeong,
    name: '양평 30-5번, 미술관에서 증동리 마을회관까지',
    en: 'Yangpyeong 30-5, art museum to Jeungdong-ri Village Hall',
    stops: [
      ['양평미술관', 'Yangpyeong Art Museum', 37.49665, 127.48355],
      ['국수역', 'Guksu Station', 37.5157, 127.399833],
      ['증동3리마을회관', 'Jeungdong 3-ri Village Hall', 37.5418, 127.418283],
    ],
  },
  {
    id: 'bus-jeju-port', source: jeju,
    name: '제주 722-1번에서 501번으로, 성읍에서 성산항까지',
    en: 'Jeju 722-1 to 501, Seongeup to Seongsan Port',
    stops: [
      ['성읍 신문화마을', 'Seongeup New Culture Village', 33.39302, 126.797903],
      ['혼인지입구', 'Honinji Pond entrance', 33.411984, 126.899452],
      ['고성오일시장', 'Goseong Five-Day Market', 33.4523, 126.914133],
      ['오조해녀의집', 'Ojo Haenyeo House', 33.4687, 126.922317],
      ['성산일출봉입구, 501번 환승', 'Seongsan Ilchulbong entrance, change to 501', 33.463767, 126.933767],
      ['성산항', 'Seongsan Port', 33.471323, 126.930676],
    ],
  },
  {
    id: 'bus-jeju-folk', source: jeju,
    name: '제주 732-1번, 감귤과 허브를 지나 민속촌으로',
    en: 'Jeju 732-1, citrus and herbs on the way to the Folk Village',
    stops: [
      ['성읍 신문화마을', 'Seongeup New Culture Village', 33.39302, 126.797903],
      ['감귤유통센터', 'Citrus Distribution Center', 33.332143, 126.809185],
      ['표선허브동산', 'Pyoseon Herb Garden', 33.330558, 126.816525],
      ['표선도서관', 'Pyoseon Library', 33.324916, 126.838588],
      ['제주민속촌', 'Jeju Folk Village', 33.324741, 126.842358],
    ],
  },
  {
    id: 'bus-jeju-pottery', source: jeju,
    name: '제주 761-2번, 운진항에서 옹기박물관을 거쳐 고산까지',
    en: 'Jeju 761-2, Unjin Port to Gosan via the pottery museum',
    stops: [
      ['모슬포 남항 여객선 터미널(운진항)', 'Moseulpo South Ferry Terminal, Unjin Port', 33.211189, 126.257486],
      ['모슬포항', 'Moseulpo Port', 33.217541, 126.252397],
      ['평지동 옹기박물관', 'Pyeongji-dong Onggi Museum', 33.282426, 126.223497],
      ['무릉문화의 집', 'Mureung Culture Center', 33.272733, 126.199101],
      ['고산1리 육거리', 'Gosan 1-ri six-way junction', 33.300926, 126.179185],
    ],
  },
  {
    id: 'bus-jeju-stone', source: jeju,
    name: '제주 131번, 돌문화공원과 붉은오름',
    en: 'Jeju 131, Stone Park and Bulgeun Oreum',
    stops: [
      ['제주버스터미널', 'Jeju Bus Terminal', 33.499357, 126.515446],
      ['제주돌문화공원', 'Jeju Stone Park', 33.446151, 126.664287],
      ['붉은오름 휴양림입구', 'Bulgeun Oreum Forest entrance', 33.402406, 126.682741],
      ['남원읍사무소', 'Namwon Town Office', 33.279398, 126.719745],
    ],
  },
  {
    id: 'bus-jeju-waterfalls', source: jeju,
    name: '서귀포 690번, 두 시장과 천제연폭포',
    en: 'Seogwipo 690, two markets and Cheonjeyeon Falls',
    stops: [
      ['서귀포향토오일시장', 'Seogwipo Five-Day Market', 33.265737, 126.573943],
      ['매일올레시장 7번입구', 'Maeil Olle Market, gate 7', 33.249721, 126.565957],
      ['강정천', 'Gangjeong Stream', 33.233601, 126.486346],
      ['천제연폭포', 'Cheonjeyeon Falls', 33.25395, 126.418983],
      ['대포포구', 'Daepo Harbor', 33.23879, 126.43575],
    ],
  },
];
