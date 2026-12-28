import { gameDay } from './game-day.js';

// Both crops count from zero on 1 January. Preview seasons follow the
// existing canola presets. Online play uses the live Korean date via gameDay.
let lastKey, lastSearch, day;
export function cropDay() {
  const key = gameDay();
  const search = globalThis.location?.search;
  if (key !== lastKey || lastSearch !== search) {
    const season = new URLSearchParams(search).get('season');
    const preset = { spring: 95, blossom: 95, summer: 210, autumn: 300, bare: 355, winter: 355 }[season];
    day = typeof preset === 'number' ? preset : (Date.parse(key) - Date.parse(key.slice(0, 4) + '-01-01')) / 864e5;
    lastSearch = search;
    lastKey = key;
  }
  return day;
}
