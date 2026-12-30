// Songdo waterfront. KR plans (OpenStreetMap contributors, ODbL) in
// metres. Positive z faces the long side, ry turns that side in the map.
// See audit/regional-landmarks/songdo-waterfront.md for source photos.
import { farBox } from '../modern-kit.mjs';

const west = [[-15.59,-16.93],[-69.81,-16.85],[-69.68,-8.69],[-57.92,-8.02],
  [-62.24,-1.27],[-39.91,7.97],[-16.83,11.9]];
const hall = [[16.49,-17.01],[15.15,17.51],[-17.01,16.16],[-15.53,-18.35]];
const east = [[46.13,-17.01],[46.66,-9.15],[55.76,-8.85],[56.07,41.19],
  [37.47,40.9],[30.8,33.52],[16.38,32.47],[15.15,17.51],[16.49,-17.01]];

export const hotels = [
  { // KR -59,39 #2
    id: 'songdo-sheraton', name: '쉐라톤 그랜드 인천 호텔', en: 'Sheraton Grand Incheon Hotel',
    type: 'sheraton', x: -29346, z: 19567, ry: -2.054532, top: 102, rows: 20,
    plan: [[19.12,-18.86],[-28.75,-37.31],[-28.85,4.65],[-34.12,4.71],
      [-38.77,24.89],[30.25,24.89],[35.34,4.48],[21.25,4.54],[25.82,-17.52]],
    trees: [[-17,14,28],[18,13,22],[-11,-9,24],[-20,-25,14]],
    distant: [[-1,14.6,68,20.3,102,'#99a9ac'],[-4,-9,47,28,15,'#607784']],
    notes: '22 floors. Hotel grid and side glazing interpreted from Marriott exterior photos.',
  },
  { // KR -61,38 #9
    id: 'songdo-holiday-inn', name: '홀리데이 인 인천 송도', en: 'Holiday Inn Incheon Songdo',
    type: 'holiday', x: -30458, z: 19228, ry: .119949, top: 87, rows: 18,
    // Leave the two mapped 7.5 m retail roofs along the shared rear edge.
    plan: [[-16,-5.15],[-11.42,-8.02],[42.06,-8.02],[53.45,3.62],[45.22,10.36],
      [-26.52,10.18],[-43.57,-1.89],[-40.47,-5.18]],
    trees: [[-31,1,17],[-9,2,17],[13,2,17],[36,2,19]],
    distant: [[3,2,78,16.4,87,'#42748b']],
    notes: 'Hotel floors 12 to 20. Height estimated from KR. Two groups of windows, ice-blue glass and a green roof strip.',
  },
  { // KR -61,38 #26 (hotel), -61,39 #0 (link) and #1 (residences)
    id: 'songdo-central-park-hotel', name: '송도 센트럴파크 호텔', en: 'Songdo Central Park Hotel',
    type: 'lake', x: -30058, z: 19512, ry: -.644176, top: 93, rows: 20,
    plan: [hall[3], east[8], ...east.slice(0, 8), hall[2], west[6], ...west.slice(1, 6).reverse()],
    west, hall, east,
    trees: [[-57,-10,16],[-32,-5,23],[0,0,23],[32,3,27],[39,24,24]],
    distant: [[-42,-6,49,21,65,'#604c3f'],[0,0,34,32,31,'#745438'],[36,7,36,44,93,'#695242']],
    notes: '16-storey hotel and 22-storey residences joined by an event hall. West roof and hall heights estimated from photos.',
  },
  { // KR -60,40 #5
    id: 'songdo-bridge-hotel', name: '브릿지호텔 인천 송도', en: 'Bridge Hotel Incheon Songdo',
    type: 'bridge', x: -29932, z: 20189, ry: .863275, top: 81, rows: 16,
    plan: [[-8.65,19.11],[-3.12,6.35],[-26.33,-2.48],[-23.11,-11.95],[-19.4,-10.38],
      [-19.58,-19.97],[29.5,-19.97],[29.54,-4.08],[9.09,-3.83],[8.96,.63],[14.81,2.86],
      [11.05,12],[2.26,8.33],[-3.22,21.31]],
    trees: [[-16,-10,16],[2,-5,19],[18,-12,15],[-5,14,8]],
    distant: [[11.6,-12,35.5,16,74.6,'#446482'],[-14.5,-10,9,15,67,'#9dabb8'],[11,-12,21.8,12,81,'#b8c9cb']],
    notes: '18 floors. Height estimated from KR. Recess and trusses beside the glazed tower interpreted from photos.',
  },
];

export function farHotel({ ry, distant }) {
  return distant.map(([x,z,w,d,h,c]) => farBox(x,z,w,d,-4,h+4,c,ry));
}
