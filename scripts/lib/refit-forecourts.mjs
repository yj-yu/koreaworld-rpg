// Reuse the full baker's building, parking, rail and road checks. Keep
// the footprint and all car bits so capacity and bay indices stay valid.
export function refitForecourts(buffer, retry, { nearestRoad, site, taken, signed }) {
  const restored = [];
  for (const point of signed) taken.push(point);
  for (const { o, x, z, hl, hd, kd } of retry) {
    const road = nearestRoad(x, z, 25);
    if (!road) continue;
    const next = site(x, z, road, [[hl, hd, kd]], 2, [0, 3, -3, 6, -6, 9, -9, 12, -12], 30.1);
    if (!next) continue;
    const px = Math.round(next.cx * 10), pz = Math.round(next.cz * 10);
    if (Math.hypot(px / 10 - x, pz / 10 - z) > 18) continue;
    // Reject cross streets and opposing carriageways.
    const turn = (next.yaw - buffer[o + 8] + 256) % 256;
    if (Math.min(turn, 256 - turn) > 32) continue;
    const row = buffer.subarray(o, o + 11);
    row.writeInt32LE(px, 0);
    row.writeInt32LE(pz, 4);
    row[8] = next.yaw;
    taken.push([px / 10, pz / 10]);
    restored.push(row);
  }
  return restored;
}
