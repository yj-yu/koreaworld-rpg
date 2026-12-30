// What of the weather matters to people outside besides rain: how warm it is, the wind, the waves. From the live data of the game's weather where it has them.
// ESTIMATED: the mean of each month where the game has no weather, about that of the whole country.
const MEANS = [-1, 1, 6, 12, 17, 21, 25, 25, 20, 14, 8, 1];
const CALM = 3.6;     // m/s, the wind of plain days in the game (app-ext/weather.js)
const WINDY = { wind: 11, storm: 16 }; // m/s in these modes of the game at least

/** { temp: degrees, wind: m/s, wave: metres or null } */
export function skyOf(weather, month) {
  const live = weather?.liveData;
  const of = (v, other) => (Number.isFinite(v) ? v : other);
  return {
    temp: of(live?.tempC, MEANS[month - 1]),
    wind: Math.max(of(live?.windSpeedMs, CALM), WINDY[weather?.mode] || 0),
    wave: of(live?.waveM, null),
  };
}
