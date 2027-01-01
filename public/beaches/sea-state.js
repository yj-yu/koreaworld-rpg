// How the sea is at a beach: height of the waves, temperature of the water, what surfers wear, the flag on the tower. Pure.
// Sources
//   mean significant wave height near the shore, the ten years to 2025, of the Korea Meteorological Administration's monthly marine reports:
//     July: west 0.3 m, south and east 0.6 m (https://www.kma.go.kr/marine/marine_08/pdf/data_202607.pdf, data_202507.pdf)
//     January: west 0.6 m, south 0.5 m (data_202601.pdf), east 1.0 m (data_202201.pdf)
//   wetsuits by water temperature: https://www.surfertoday.com/surfing/the-wetsuit-thickness-and-water-temperature-chart/amp
//   waves for beginners 0.3 to 0.8 m, wind up to 5 m/s: https://info.koreacharts.com/surfing.html
// ESTIMATED: the months between January and July, how the height follows the wind of the game, the limits of the flags. The live wave height and
//   sea temperature of the game's weather are used where it has them.
import { classifyWaterBody, estimateWaterTempC } from '../swim/swim.js';

const { cos, PI, max, min, round } = Math;
const MEAN = { west_sea: [.6, .3], south_sea: [.5, .6], east_sea: [1, .6] };
const MEAN_WIND = 3.6; // m/s: the wind of the game's plain days, app-ext/weather.js
const MOST = 4;

/** 'west_sea', 'south_sea' or 'east_sea' */
export const coastOf = (lat, lon) => {
  const c = classifyWaterBody({ lat, lon });
  return MEAN[c] ? c : lon < 127.4 ? 'west_sea' : 'south_sea';
};

/** Mean height of the waves in a month */
export function meanWave(coast, month) {
  const [jan, jul] = MEAN[coast];
  return jul + (jan - jul) * (.5 + .5 * cos((month - 1) / 6 * PI));
}

/** live: the liveData of the game's weather */
export function seaOf({ lat, lon, month, weather, live }) {
  const coast = coastOf(lat, lon);
  const wind = weather === 'storm' ? max(14, live?.windSpeedMs || 0) : live?.windSpeedMs ?? MEAN_WIND;
  const known = live?.live && Number.isFinite(live.waveM);
  const wave = known ? live.waveM : min(MOST, meanWave(coast, month) * (.55 + .45 * (wind / MEAN_WIND) ** 1.2));
  const temp = estimateWaterTempC({ lat, lon, month, sst: live?.live ? live.sst : NaN }).tempC;
  return { coast, wind, wave: round(wave * 10) / 10, temp };
}

/** 'green', 'yellow' (weak swimmers stay out) or 'red' (nobody goes in) */
export function flag({ wave, wind }, weather) {
  if (weather === 'storm' || wave >= 1.5 || wind >= 14) return 'red';
  return wave >= .8 || wind >= 9 ? 'yellow' : 'green';
}

/** What surfers wear in water of so many degrees: { mm, hood, gloves, long }. mm 0: board shorts */
export function suit(temp) {
  if (temp >= 24) return { mm: 0, hood: false, gloves: false, long: false };
  if (temp >= 19) return { mm: 2, hood: false, gloves: false, long: false };
  if (temp > 14.4) return { mm: 3, hood: false, gloves: false, long: true };
  if (temp > 11.1) return { mm: 4, hood: true, gloves: false, long: true };
  return { mm: temp > 5.5 ? 5 : 6, hood: true, gloves: true, long: true };
}

/** How good the surf is: 0 flat, 1 for beginners, 2 good, 3 only for the experienced, 4 closed */
export function surf({ wave, wind }, weather) {
  if (weather === 'storm' || wave > 2.5 || wind >= 14) return 4;
  if (wave < .3) return 0;
  if (wave > 1.5) return 3;
  return wave <= .8 && wind <= 5 ? 1 : 2;
}
export const RATING = ['파도 없음', '초보 좋음', '좋음', '상급자만', '입수 통제'];

/** Share of the surfers of a good day who are out. A cold sea keeps the most eager only */
export function surfersOut(sea, weather, weekend) {
  const s = [.1, 1, .9, .35, 0][surf(sea, weather)];
  const cold = sea.temp < 8 ? .35 : sea.temp < 14 ? .55 : 1;
  return s * cold * (weekend ? 1 : .45) * (weather === 'rain' ? .7 : 1);
}
