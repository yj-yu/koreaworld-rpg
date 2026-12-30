// How much steam stands over hot water in the open, and how it rises: rules for the foot baths, the spring water mains and the bath houses.
// Physics: mist forms where air saturated at the temperature of the water mixes with colder air and holds more vapour than it can carry (Magnus formula for the
// saturation pressure, WMO). On a warm, dry day nothing is seen over a bath of 41 degrees, at -10 it is a white column.
// ESTIMATED: how the excess of vapour is turned into the density of the drawn puffs.

/** Saturation vapour pressure over water in hPa */
export const saturation = celsius => 6.112 * Math.exp(17.62 * celsius / (243.12 + celsius));

/** Most vapour above saturation, in hPa, along the mixing line between the skin of the water and the air */
export function excess(water, air, humidity = .6) {
  const wet = saturation(water);
  const dry = saturation(air) * humidity;
  let most = 0;
  for (let k = 1; k < 20; k++) {
    const f = k / 20; // share of the moist air
    const over = dry + (wet - dry) * f - saturation(air + (water - air) * f);
    if (over > most) most = over;
  }
  return most;
}

const WHITE = 24; // hPa: from here on the steam is as dense as it is drawn

/** Density of the puffs, 0 to 1. Wind tears the steam away */
export function steam(water, air, { humidity = .6, wind = 1 } = {}) {
  const over = excess(water, air, humidity);
  if (over < 1.2) return 0;
  return Math.min(1, over / WHITE) / (1 + Math.max(0, wind - 2) * .12);
}

/** The water loses heat between the well and the bath: what flows in the mains under the street */
export const inMain = degrees => Math.min(degrees, 25 + (degrees - 25) * .85);
