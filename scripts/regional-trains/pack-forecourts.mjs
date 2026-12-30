// Keep the original service graph intact. One byte each for the
// station index and two signed metre offsets, read only by eachRailPoint.
export function packForecourts(records, stations, exits) {
  const hubs = new Set(exits.filter((_, i) => i % 3 === 0));
  const bytes = [];
  let last = -1;
  for (const [name, lat, lon, dx, dz] of records) {
    const i = stations.findIndex(([n]) => n === name);
    if (i <= last || i > 255 || hubs.has(i) || stations[i][1] !== lat || stations[i][2] !== lon ||
        !Number.isInteger(dx) || !Number.isInteger(dz) || !(dx || dz) || Math.hypot(dx, dz) > 115) {
      throw Error('Review station approach for ' + name);
    }
    bytes.push(i, dx + 128, dz + 128);
    last = i;
  }
  return Buffer.from(bytes).toString('base64');
}
