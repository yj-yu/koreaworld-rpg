// Measures of the tour vehicles in metres, shared by the seats (tours.js) and the shapes (scripts/regional-landmarks/everland/tour-vehicles.mjs).
// Known: forty seats, the amphibious vehicle 2.4 m wide (news.samsungcnt.com/en/?p=1548); forty seats in the electric bus (wikitree.co.kr/articles/1138352);
// eight people in a cabin of Sky Cruise (coaster.cloud); two in a chair of Human Sky (remontees-mecaniques.net). ESTIMATED: every other number.
export const ROW = .74; // from one bench to the next
/** half: half the width; seat: height of the seats; inner, outer: a rider beside the aisle and one beside the wall; z0: the first bench */
export const BUS = { half: 1.2, front: 4.3, back: -4.2, floor: .72, sill: 1.5, roof: 2.8, seat: 1.16, inner: .42, outer: .88, rows: 10, z0: 3.1 };
export const AMPHIBIAN = { half: 1.2, front: 4.2, back: -4.3, floor: 1.3, roof: 3.45, seat: 1.74, inner: .42, outer: .88, rows: 10, z0: 3 };
/** Heights below the rope */
export const CABIN = { r: 1.16, floor: -3.4, sill: -2.35, top: -1.3, seat: -2.95 };
export const CHAIR = { seat: -2.6, half: .56 };
export const rowZ = ({ z0 }, i) => z0 - ROW * i;
