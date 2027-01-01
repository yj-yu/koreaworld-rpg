// How fast a train is: from height and losses. Shared by the search for the heights of a track (scripts/lib/grounds/rides/) and by the train that runs on it
// (public/grounds/motion/machines/coaster.js). ESTIMATED: the losses, those of a steel coaster with rubber wheels.
export const G = 9.81;
export const LIFT = { speed: 2.5, slope: Math.tan(34 * Math.PI / 180) }; // m/s on the chain, and how steep it goes up
export const BRAKED = 5;    // m/s on the brakes before the station
export const ROLL = .017;   // rolling resistance as a share of the weight
const AIR = .00033;         // 1 / m: half the density of air by drag and face of a train, over its mass

/** Speed squared after a way of `long` metres over which the track rises `up` */
export const after = (v2, up, long) => v2 - 2 * G * up - 2 * (ROLL * G + AIR * Math.max(0, v2)) * long;
