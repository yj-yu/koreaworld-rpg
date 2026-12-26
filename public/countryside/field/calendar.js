// The farming year by latitude: when rice is set out and cut, when the false acacia flowers, and what follows from it. Days of the year, 0 to 365.
// Rice, setting out: Korean Journal of Crop Science JAKO200557708941502 gives the best days by variety: 8 to 27 May in Cheorwon, 19 May to 4 June in Andong,
//   23 May to 19 June on the plains of Iksan and Naju, 5 to 19 June in Jinju and Miryang.
// Rice, harvest: Cheorwon starts at the end of August and ends in the middle of October (Kukinews 2024-08-31, Kyongnam Shinmun), the combines then move south;
//   the late varieties, nine tenths of the crop, are cut from early and middle October (Ministry of Agriculture 2025-09-25).
// False acacia: first flowers on 29 April in Changnyeong and Hwasun, 1 to 3 May in the south, 3 to 7 May in the middle, 5 to 8 May in Paju, Yeoncheon and
//   Cheorwon (forecast of the National Institute of Agricultural Sciences); it lasts about ten days in one place, and beekeepers follow it north.
// ESTIMATED: the straight lines between these places, the days when canals carry water, melons, manure and fences.

const NORTH = 38.2; // Cheorwon
const SOUTH = 35.2; // Jinju

export const latitude = z => 37.5665 - z / 110950;

/** A day between the one in the south and the one in the north */
function between(lat, south, north) {
  const t = Math.max(0, Math.min(1, (lat - SOUTH) / (NORTH - SOUTH)));
  return south + (north - south) * t;
}
const within = (day, [from, to]) => day >= from && day < to;

export const plantingDays = lat => [between(lat, 152, 128), between(lat, 172, 148)];
export const harvestDays = lat => [between(lat, 276, 243), between(lat, 303, 288)];
export const acaciaDays = lat => [between(lat, 118, 126), between(lat, 128, 136)];

export const planting = (day, lat) => within(day, plantingDays(lat));
export const harvest = (day, lat) => within(day, harvestDays(lat));
/** Hives come a little before the flowers and leave when the last honey is taken off */
export const honey = (day, lat) => { const [from, to] = acaciaDays(lat); return within(day, [from - 2, to + 3]); };
/** Ears are eaten by sparrows from about a month before the harvest; the last fields are cut a week before its end */
export const guarded = (day, lat) => { const [from, to] = harvestDays(lat); return within(day, [from - 32, to - 7]); };
/** Hand cut rice stands in the field for some two weeks until it is threshed */
export const drying = (day, lat) => { const [from, to] = harvestDays(lat); return within(day, [from + 6, to + 16]); };

/** Canals carry water from the end of April, for the nurseries, until the paddies are drained in September */
export const irrigated = day => within(day, [112, 262]);
/** Vines cover the beds from June; ripe melons lie there in July and August */
export const vines = day => within(day, [155, 246]);
export const melons = day => within(day, [180, 236]);
/** Manure and fertiliser wait at the fields until they are ploughed */
export const manured = day => within(day, [45, 112]);
/** Wires are up while there is something to eat behind them: from the sprouting of the maize to the last sweet potatoes */
export const wired = day => within(day, [125, 300]);
/** Hives are wrapped against the cold */
export const wrapped = day => day >= 325 || day < 66;
