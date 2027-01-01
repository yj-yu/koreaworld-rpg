// What each kind of lamp (C1 type, table 9.54 of the source) says about a junction.
const VEHICLE = new Set([1, 2, 3, 4, 5, 6, 7, 14, 15]);
// Four lights and the arrow signals carry a green left arrow, three round lights do not.
const ARROW = new Set([2, 3, 4, 6, 7, 15]);
const BUS = 8, WARNING = 10, WALK = 11;

export const isVehicle = t => VEHICLE.has(t) || t === BUS;
export const hasArrow = t => ARROW.has(t);
export const isWalk = t => t === WALK;
// 경보형 등: amber or red flashing beacon, no cycle. The source does not say which of the two colours.
export const isFlashing = t => t === WARNING;
// Lane control signs over the lanes (9) and bicycle lamps (12, 13) do not control a junction for cars.
export const isControl = t => isVehicle(t) || isWalk(t) || isFlashing(t);
