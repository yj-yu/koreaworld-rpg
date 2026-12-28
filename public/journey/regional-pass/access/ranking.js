// Great-circle estimates from a player or checkpoint, never walking routes.
// Keep the same mean Earth radius as the regional delivery trip log.
export const EARTH = 6371008.8;
export const RAD = Math.PI / 180;
export const RADIUS = 2000;
export const KINDS = ['parking', 'toilet', 'library', 'info'];
function longitudeDelta(a, b) {
  const d = b - a;
  return (d > 180 ? d - 360 : d < -180 ? d + 360 : d) * RAD;
}

export function cosLat(lat) {
  return Math.abs(lat) === 90 ? 0 : Math.cos(lat * RAD);
}

// This value increases monotonically out to the antipode. Inverse trig
// and the initial heading are needed only for rows that survive selection.
export function haversine(lat, lon, cos, otherLat, otherLon) {
  const y = Math.sin((otherLat - lat) * RAD / 2);
  const x = Math.sin(longitudeDelta(lon, otherLon) / 2);
  return Math.min(1, y * y + cos * cosLat(otherLat) * x * x);
}

export function threshold(metres) {
  if (metres >= Math.PI * EARTH) return 1;
  // A coordinate computed on the inclusive boundary may lose a few
  // nanometres when two large longitudes are subtracted.
  const half = Math.sin((metres ? metres + 1e-8 : 0) / (2 * EARTH));
  return half * half;
}

export function heading(fromLat,fromLon,lat,lon) {
    const dl = longitudeDelta(fromLon, lon), c = cosLat(lat);
    const east = Math.sin(dl) * c;
    const north = Math.sin((lat - fromLat) * RAD) +
      2 * Math.sin(fromLat * RAD) * c * Math.sin(dl / 2) ** 2;
    return (Math.atan2(east, north) / RAD + 360) % 360;
}

export const metres = score=>2 * EARTH * Math.asin(Math.sqrt(score));

// Relay stops and pack coordinates are already validated. Keep the best
// three rows of each kind. Rank by score and defer heading until details.
const max = threshold(RADIUS);
export function atStop(rows,stop) {
  const lat = stop[2], lon = stop[3], cos = cosLat(lat);
  const groups = [];
  for (const row of rows) {
    const score = haversine(lat,lon,cos,row[3],row[4]);
    if (score > max) continue;
    const i = KINDS.indexOf(row[1]);
    const group = groups[i] ??= [];
    let pos = group.length;
    while (pos && score < group[pos-1].score) pos--;
    if (pos===3) continue;
    group.splice(pos,0,{row,score});
    if (group.length>3) group.pop();
  }
  return groups;
}
