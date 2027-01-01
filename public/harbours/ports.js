// Passenger harbours and the coastal lines between them (out of the bundle; public/harbours/runtime.js).
// at: the berth, one of the ferry places of public/data/port-boats.bin (scripts/bake-port-boats.mjs: ferry terminal stops from
//   OpenStreetMap via Overture, ODbL; every hull point checked on drawn water). Names follow those stops and the public port names.
// ship 'cruise': the big cruise ship (public/traffic-ext/cruise-ship.js), no place in port-boats.bin;
//   the berth is hand-placed along the drawn shore, yaw with the land on the +x side.
// Lines join harbours that real coastal ferries join. min (sailing time), fare (won, an adult on a weekday) and the two boats per line are
// route defaults. For departures and vessel-specific fares see published.js and docs/COASTAL-SAILINGS.md. Base fares exclude fuel:
// baengnyeong 71,700, jawol 20,800 out and 19,300 back (the Incheon terminal fee is only in the way out), jeju 35,400.
// fee: is the terminal fee in the fare from a, from b. back: the fare from b if it differs. pass: whose residents pay less. flat: no weekend
// surcharge. fare.js works out what one passenger pays.
export const PORTS = {
  incheon: { name: '인천항', en: 'Incheon Port', at: [-33748.2, 12733] },
  incheon2: { name: '인천항', en: 'Incheon Port', at: [-33626.5, 12926] },
  baengnyeong: { name: '백령도 용기포항', en: 'Baengnyeongdo Yonggipo Port', at: [-197923, -43306.5] },
  jawol: { name: '자월도 달바위선착장', en: 'Jawoldo Dalbawi Pier', at: [-58106.5, 35719.8] },
  sammok: { name: '영종도 삼목선착장', en: 'Yeongjongdo Sammok Pier', at: [-46170.8, 7405.5] },
  jangbong: { name: '장봉도 장봉선착장', en: 'Jangbongdo Pier', at: [-52322.9, 3897] },
  pohang: { name: '포항항', en: 'Pohang Port', at: [211867.3, 168012.6] },
  jeodong: { name: '울릉도 저동항', en: 'Ulleungdo Jeodong Port', at: [346976.4, 7926.9] },
  hupo: { name: '후포항', en: 'Hupo Port', at: [219062.2, 98444.9] },
  jeodong2: { name: '울릉도 저동항', en: 'Ulleungdo Jeodong Port', at: [346981.3, 7991.5] },
  mokpo: { name: '목포항', en: 'Mokpo Port', at: [-52294.5, 308950.4] },
  jeju: { name: '제주항', en: 'Jeju Port', at: [-39010.5, 448917.3] },
  yeosu: { name: '여수항', en: 'Yeosu Port', at: [67009.7, 313843.8] },
  yeondo: { name: '연도 역포항', en: 'Yeondo Yeokpo Port', at: [72754.9, 345425.6] },
  cbusan: { name: '부산 국제크루즈터미널', en: 'Busan International Cruise Terminal', at: [185578, 275856], yaw: 3.642, ship: 'cruise' },
  cincheon: { name: '인천항 크루즈터미널', en: 'Incheon Port Cruise Terminal', at: [-31985, 24830], yaw: 1.5708, ship: 'cruise' },
  cseogwipo: { name: '서귀포 강정 크루즈터미널', en: 'Seogwipo Gangjeong Cruise Terminal', at: [-44841, 481530], yaw: 0.687, ship: 'cruise' },
  cjeju: { name: '제주항 크루즈부두', en: 'Jeju Port Cruise Pier', at: [-38049, 448237], yaw: 3.1416, ship: 'cruise' },
};
export const LINES = [
  { id: 'baengnyeong', a: 'incheon', b: 'baengnyeong', min: 240, fare: 71700, fee: [1, 1], pass: 'incheon' },
  { id: 'jawol', a: 'incheon2', b: 'jawol', min: 50, fare: 20800, back: 19300, fee: [1, 0], pass: 'incheon' },
  { id: 'jangbong', a: 'sammok', b: 'jangbong', min: 40, fare: 3400, flat: 1, pass: 'incheon' },
  { id: 'ulleung', a: 'pohang', b: 'jeodong', min: 180, fare: 78000, fee: [1, 1], pass: 'ulleung' },
  { id: 'ulleung2', a: 'hupo', b: 'jeodong2', min: 160, fare: 65000, fee: [1, 1], pass: 'ulleung' },
  { id: 'jeju', a: 'mokpo', b: 'jeju', min: 270, fare: 35400, fee: [1, 1] },
  { id: 'cruise', a: 'cbusan', b: 'cjeju', min: 660, fare: 260000, ship: 'cruise' },
  { id: 'cruise2', a: 'cincheon', b: 'cseogwipo', min: 900, fare: 320000, ship: 'cruise' },
  { id: 'yeondo', a: 'yeosu', b: 'yeondo', min: 100, fare: 22700, back: 21200, fee: [1, 0] },
];
