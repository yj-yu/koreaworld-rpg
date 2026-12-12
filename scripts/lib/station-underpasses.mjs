// Road underpasses under rail station houses on piloti that the source data does not carry (estimated), as road-structures items:
// one covered section (type 4, flat, under the station house and the tracks) and two approach ramps (type 3, listed from the portal up
// to grade, as the baked ramps are). Used by scripts/add-station-underpasses.mjs (applies them to public/data/road-structures.bin) and by
// scripts/build-road-structures.mjs (keeps them on a rebake).
//
// Changdong (Nohae-ro under Changdong station, Dobong-gu): the chunk road (OSM via the Seoul bake) stops 58.6 m short on both sides of
//   the station house that scripts/build-rail-station-houses.mjs lifts onto piloti over the tracks (deck underside 39 m, ground 28 m); seven
//   tracks cross the gap at grade in a shallow cut (rail tiles 23.9 to 27.9 m), so it read as a broken road (audit shots-1212-s section 1). The centre lanes run between one-way surface side
//   roads (about 12 m either side) from the junction 135 m west to the merge 154 m east, the usual Seoul underpass layout.
//   Geometry (all estimated): covered section between the two road ends, 5.5 m under the lowest ground along it (4.9 m headroom, the
//   box height road-structs.js draws, plus 0.6 m cover under the tracks), so the box roof carries the tracks and the piloti columns stand
//   on it, out of the carriageway; ramps along the road axis to 115 m west and 91.4 m east (short of the junction and of the cross
//   street), linear with eased ends: mean grade 8.6 % west and 10 % east, steepest 9.8 % and 11.3 % (steep for an arterial: the gap
//   between the junctions is short); 10.4 m wide so the retaining walls clear the side roads. No name (the real one is not in the data).
export const STATION_UNDERPASSES = [
  { id: 'changdong', a: [6184.1, -9446.4], b: [6240.2, -9463.2], west: 115, east: 91.4, w: 10.4 },
];
export const HEADROOM = 4.9, COVER = 0.6, STEP = 8, EASE = 0.12;

// eased ramp profile: 0 at the portal, 1 at grade; linear in the middle, quadratic over the first and last EASE of the length
export const ease = u => {
  const e = EASE, v = 1 / (1 - e); // slope in the middle, so the total is 1
  if (u <= e) return v * u * u / (2 * e);
  if (u >= 1 - e) return 1 - v * (1 - u) * (1 - u) / (2 * e);
  return v * (u - e / 2);
};

// items for road-structures.bin: { type, w, P: [[x, z]...], Y: [...], nm }; ht(x, z) = ground height (the bake's DEM sampler)
export function stationUnderpassItems(ht) {
  const out = [];
  for (const U of STATION_UNDERPASSES) {
    const [ax, az] = U.a, [bx, bz] = U.b, L = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / L, uz = (bz - az) / L;
    let gmin = Infinity; for (let s = 0; s <= L; s += 2) gmin = Math.min(gmin, ht(ax + ux * s, az + uz * s));
    const y = Math.round((gmin - HEADROOM - COVER) * 10) / 10;
    out.push({ type: 4, w: U.w, P: [[ax, az], [bx, bz]], Y: [y, y], nm: '' });
    // ramp from portal p outwards along d for len metres
    const ramp = (px, pz, dx, dz, len) => {
      const n = Math.ceil(len / STEP), P = [], Y = [], gEnd = ht(px + dx * len, pz + dz * len);
      for (let i = 0; i <= n; i++) { const s = len * i / n, x = px + dx * s, z = pz + dz * s; P.push([Math.round(x * 10) / 10, Math.round(z * 10) / 10]); Y.push(Math.round((y + (gEnd - y) * ease(s / len)) * 10) / 10); }
      return { type: 3, w: U.w, P, Y, nm: '' };
    };
    out.push(ramp(ax, az, -ux, -uz, U.west), ramp(bx, bz, ux, uz, U.east));
  }
  return out;
}
