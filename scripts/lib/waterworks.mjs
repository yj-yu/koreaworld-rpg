// What the script and the tests of the waterworks share: the plane of the game and the distance at which a work wakes.
const O = { lat: 37.5665, lon: 126.978, kx: 88237.38, kz: 110950 };
export const lonLatXZ = {
  xz: (lat, lon) => [(lon - O.lon) * O.kx, (O.lat - lat) * O.kz],
  latLon: (x, z) => [O.lat - z / O.kz, O.lon + x / O.kx],
};
/** A high dam is seen from farther down its valley than a weir over the river bank */
export const wakeOf = ({ len, high = 12 }) => Math.round((900 + len * .6 + high * 5) / 50) * 50;
