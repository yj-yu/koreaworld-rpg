// Approximate meeting points on dry game roads near the piers. They are
// gameplay anchors, not official berth coordinates. Roads from OpenStreetMap
// via Overture (ODbL), water mask ESA WorldCover (CC BY 4.0), see LICENSE-DATA.
// Radius is a last-resort recovery area, never a boarding or stamp radius.
function port(name, lat, lon, radius = 0, cargo = 'mail') {
  return { name, lat, lon, island: radius > 0, radius, cargo };
}

export const piers = {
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
};
