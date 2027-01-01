// Local metres in the KR grid. Tower 101 on the harbour side is newer
// than the source tile. Its outline follows OpenStreetMap way 1481401023.
import { ringArea } from '../leveled-kit.mjs';

const harbour = [
  [-24.6,3.31],[-22.27,-4.33],[-23.51,-4.7],[-21.51,-11.3],[-15.16,-9.43],
  [-13.73,-14.14],[-3.68,-11.17],[-4.37,-8.9],[2.16,-6.97],[2.86,-9.3],
  [11.11,-6.86],[13.09,-13.38],[23.37,-10.34],[15.62,15.22],
];
export const cm = n => Math.round(100*n)/100;
export const shift = (p,x,z) => p.map(([a,b]) => [cm(a+x),cm(b+z)]);
export const local = (a,b) => [cm(.953*a+.303*b),cm(.953*b-.303*a)];
export const rectangle = (a,b,c,d) => [local(a,b),local(c,b),local(c,d),local(a,d)];

// The lane in the game passes beneath the returning stair of 103. Keep
// the full survey overhead, with two separate ground floors on its sides.
// The break in the southern wall also leaves room at the end of a spur.
export const port = [
  [[10.5,-25.2],[19.59,-15.51],[7.01,-6.68],[6.52,-6.23],[-11.38,14.4],
   [-13.2,12.5],[-8.3,8],[-11.7,4.4],[-4,-2.6],[-2.4,-.9],[2.6,-5.5],
   [1,-7.3],[7.3,-13],[2.6,-18]],
  [[-2,22.5],[-6.35,17.91],[10.86,-1.92],[23.81,-11.02],[28.8,-5.7],
   [8.4,12.89],[4.2,12.46],[2.69,14.97],[2.68,18.2]],
];

export function outline(unit, footprint) {
  const { district, number } = unit;
  if (district === 'sokcho' && number === 101) return harbour;
  if (district === 'ulsan' && number === 2) return rectangle(-20,-18,20,19);
  const pts = footprint(unit);
  if (ringArea(pts) < 0) pts.reverse();
  return pts;
}

// The convex hull would erase a 29.5 m building south of 112 and a
// 10.5 m one west of 101. Follow the clear side of each courtyard.
// Keep these bends in the exclusion only, never in the collision.
export function clearance(site, plans, hull) {
  if (plans.length === 1 || site.district === 'ulsan') return plans[0];
  if (site.district === 'daejeon' && site.number === 111) return [
    [-29,-95],[-5,-115],[8,-94],[-10,-78],[-19,-76],[-18,-46],
    [18,1],[35,95],[16,111],[-2,90],[-20,-3],[-24,-46],[-25,-83],
  ];
  if (site.district === 'gwangju' && site.number === 101) return [
    [-70,68],[-19,28],[-25,2],[-17,-6],[15,-11],[23,-2],[-23,74],[-44,95],
  ];
  return hull(plans.flat());
}
