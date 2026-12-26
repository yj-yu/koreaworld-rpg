// Sizes that the fixed models (scripts/regional-landmarks/everland) and the moving parts share. Riders and arm lengths follow the sources in the
// contribution files of the models.
export const HURRICANE = { hub: 13.4, arm: 10.9, axis: [.97, 0, -.243], seats: 40, r: 4.6 };
export const TWIST = { hub: 10.6, tilt: .86, boom: 6, face: [.35, .94], arms: 6, each: 5, star: 4.1 };
export const RODEO = { floor: .9, hub: 6.1, car: 2.75, hubs: 4, cars: 4, each: 3 };
export const SHIPS = { hub: 17, dir: [.53, .848], centre: [2.3, -5], side: 6.7, drop: 14.2, rows: 8, across: 4 };
export const TOPSPIN = { at: [6, 2], turn: -.97, deck: .9, hub: 8.9, arm: 7.2, seats: 19, half: 7 };
// canopies of Magic Land: x, z, radius, vehicle
export const TENTS = [[13.9, -22.2, 9.6, 'cars'], [-19.1, 3.8, 11.8, 'boats'], [11.9, 9.8, 7.4, 'cups'], [33.9, 17.8, 6.4, 'planes'], [12.9, 75.8, 6.4, 'planes']];
export const TENT_SEAT = { cars: [.55, .5], boats: [1, .45], cups: [.55, .5], planes: [1.1, .45] }; // lift of the vehicle, seat above it
export const tentCount = r => Math.max(6, Math.round(r * 1.1));
