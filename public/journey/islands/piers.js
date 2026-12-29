// Approximate meeting points on dry game roads near the piers. They are
// gameplay anchors, not official berth coordinates. Roads from OpenStreetMap
// via Overture (ODbL), water mask ESA WorldCover (CC BY 4.0), see LICENSE-DATA.
// Radius is a last-resort recovery area, never a boarding or stamp radius.
function port(name, lat, lon, radius = 0, cargo = 'mail') {
  return { name, lat, lon, island: radius > 0, radius, cargo };
}

export const piers = {
  incheon: port('인천항 연안여객터미널', 37.45354, 126.599035),
  daebu: port('대부도 방아머리선착장', 37.290751, 126.57856),
  deok: port('옹진 덕적도', 37.229153, 126.159434, 7500),
  sammok: port('영종도 삼목선착장', 37.499148, 126.453911),
  jangbong: port('장봉도 장봉선착장', 37.530901, 126.384314, 7800),
  gudo: port('서산 구도항', 36.827232, 126.326333),
  gopa: port('서산 고파도', 36.908861, 126.338663, 1500),
  sinjin: port('태안 안흥신항', 36.678031, 126.137873),
  gaui: port('태안 가의도', 36.678114, 126.068645, 2300),
  daecheon: port('보령 대천항 연안여객선터미널', 36.325829, 126.509946),
  janggo: port('보령 장고도', 36.389615, 126.340168, 2200),
  hyang: port('영광 향화도', 35.168904, 126.360257),
  songi: port('영광 송이도', 35.273492, 126.1495, 3200),
  nak: port('영광 하낙월도', 35.192005, 126.130748, 1600),
  ui: port('신안 우이도', 34.620879, 125.855762, 5100),
  wando: port('완도항', 34.31535, 126.759844),
  cheong: port('청산도 도청항', 34.180015, 126.858309, 8500, 'kelp'),
  mokpo: port('목포항', 34.782533, 126.384088),
  docho: port('신안 도초도', 34.715696, 125.936498, 10500, 'fish'),
  hong: port('신안 홍도', 34.682761, 125.192579, 6500, 'fish'),
  paeng: port('진도 팽목항', 34.375095, 126.135723),
  chang: port('조도 창유항', 34.306332, 126.052235, 6700, 'kelp'),
  gwan: port('관매도', 34.239515, 126.045022, 3600),
  nok: port('고흥 녹동항', 34.523952, 127.143169),
  yeosu: port('여수항', 34.738976, 127.737004),
  geo: port('여수 거문도', 34.027869, 127.310682, 7500, 'fish'),
  tong: port('통영항', 34.839591, 128.421874),
  jeogu: port('거제 저구항', 34.733938, 128.608323),
  somae: port('소매물도', 34.629088, 128.548077, 1800),
  dang: port('매물도 당금항', 34.649113, 128.575861, 2800, 'fish'),
  gunsan: port('군산항', 35.977414, 126.630975),
  eocheong: port('어청도', 36.116663, 125.983501, 3200),
  jangja: port('군산 장자도', 35.811106, 126.399304),
  mal: port('군산 말도', 35.854267, 126.318522, 2000, 'fish'),
  pohang: port('포항항', 36.052405, 129.376354),
  gang: port('강릉항', 37.772832, 128.951432),
  jeo: port('울릉도 저동항', 37.496255, 130.909715, 15500, 'fish'),
  jeju: port('제주항', 33.518724, 126.535833, 52000, 'fruit'),
  chuja: port('추자도 신양항', 33.939409, 126.323526, 6700, 'fish'),
  // Keep the road connection for local buses and existing trips.
  // Ferry arrivals use the south forecourt at the Udo waiting hall
  // (Visit Jeju CNTS_000000000022377), clear of the road end.
  seong: {
    ...port('제주 성산항', 33.470367, 126.930074, 17500, 'fruit'),
    hall: { lat: 33.472708, lon: 126.935001 },
  },
  udo: port('우도 천진항', 33.492745, 126.951908, 3700),
  udo2: port('우도 하우목동항', 33.507343, 126.942658, 3700),
  gaochi: port('통영 가오치항', 34.908871, 128.313304),
  saryang: port('사량도 금평항', 34.838818, 128.221207, 5300),
  unjin: port('제주 운진항', 33.211279, 126.257252, 4000),
  mara: port('서귀포 마라도', 33.119951, 126.268751, 900),
  sani: port('제주 산이수동항', 33.20842, 126.290104, 4000),
  songgong: port('신안 송공항', 34.848724, 126.228125),
  heuksan: port('신안 흑산항', 34.686505, 125.427859, 7300),
  singi: port('여수 신기항', 34.600006, 127.745374),
  yeocheon: port('금오도 여천항', 34.550187, 127.753063, 7900),
  hwaheung: port('완도 화흥포항', 34.305157, 126.679726),
  soan: port('완도 소안도', 34.180075, 126.635151, 8100),
  junghwa: port('통영 중화항', 34.789862, 128.390162),
  yokji: port('통영 욕지도', 34.629639, 128.269376, 4300),
  dumi: port('통영 두미도 북구', 34.709499, 128.18125, 3000),
  mukho: port('동해 묵호항', 37.551053, 129.110594),
  sadong: port('울릉도 사동항', 37.460602, 130.875779, 10300),
};
