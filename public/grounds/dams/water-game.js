import { WATER_SITES } from './water-sites.js';

// Four turns on a fictional water board. All numbers are game tokens.
// Site order and deals belong to the saved choice history. Append new boards
// without changing old ones, or migrate the histories before replay.
export const ROUNDS = 4;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 8;

const boards = {
  andong: { start: 4, rain: [3, 1, 5, 3], goal: 5 },
  imha: { start: 7, rain: [5, 4, 0, 1], goal: 6 },
  hapcheon: { start: 4, rain: [0, 4, 2, 6], goal: 5 },
  miryang: { start: 6, rain: [6, 2, 5, 0], goal: 6 },
  unmun: { start: 6, rain: [6, 1, 7, 0], goal: 7, deals: [0, 2, 5, 3] },
  yeongcheon: { start: 7, rain: [6, 3, 2, 0], goal: 7, deals: [3, 5, 1, 2] },
  bohyeonsan: { start: 2, rain: [6, 7, 0, 3], goal: 8, deals: [3, 5, 2, 1] },
  gunwi: { start: 5, rain: [0, 3, 5, 2], goal: 6, deals: [6, 4, 2, 5] },
  buhang: { start: 6, rain: [0, 7, 6, 2], goal: 7, deals: [4, 1, 5, 6] },
  yongdam: { start: 6, rain: [1, 2, 4, 3], goal: 6, deals: [4, 6, 2, 5] },
  seomjingang: { start: 7, rain: [6, 3, 1, 7], goal: 7, deals: [3, 2, 0, 5] },
  juam: { start: 5, rain: [5, 2, 3, 1], goal: 7, deals: [0, 5, 4, 6] },
  sangsa: { start: 5, rain: [7, 4, 5, 2], goal: 7, deals: [3, 5, 1, 6] },
  jangseong: { start: 2, rain: [2, 7, 5, 3], goal: 7, deals: [1, 6, 5, 2] },
  boryeong: { start: 4, rain: [1, 7, 3, 6], goal: 7, deals: [0, 5, 4, 1] },
  cheongpyeong: { start: 2, rain: [4, 1, 5, 6], goal: 5, deals: [5, 3, 6, 1] },
  chuncheon: { start: 4, rain: [6, 4, 5, 0], goal: 6, deals: [4, 6, 0, 1] },
  peace: { start: 6, rain: [1, 2, 5, 3], goal: 7, deals: [0, 4, 2, 6] },
  doam: { start: 7, rain: [6, 4, 0, 5], goal: 6, deals: [3, 5, 0, 2] },
  yeongju: { start: 3, rain: [3, 5, 7, 1], goal: 8, deals: [2, 6, 0, 3] },
  seongdeok: { start: 7, rain: [4, 6, 0, 2], goal: 8, deals: [3, 6, 5, 1] },
  gangcheon: { start: 6, rain: [7, 2, 1, 3], goal: 8, deals: [5, 1, 6, 3] },
  yeoju: { start: 4, rain: [5, 1, 4, 7], goal: 8, deals: [5, 3, 1, 0] },
  ipo: { start: 6, rain: [1, 0, 7, 2], goal: 6, deals: [4, 3, 0, 1] },
  sangju: { start: 3, rain: [7, 5, 3, 0], goal: 6, deals: [6, 0, 1, 2] },
  nakdan: { start: 7, rain: [2, 3, 4, 1], goal: 7, deals: [0, 3, 6, 1] },
  chilgok: { start: 6, rain: [3, 6, 0, 1], goal: 6, deals: [4, 0, 2, 3] },
  gangjeong: { start: 7, rain: [0, 2, 1, 6], goal: 5, deals: [3, 5, 0, 6] },
  dalseong: { start: 3, rain: [7, 0, 5, 6], goal: 7, deals: [4, 1, 3, 0] },
  hapchang: { start: 2, rain: [3, 2, 7, 0], goal: 5, deals: [0, 4, 3, 1] },
  haman: { start: 6, rain: [5, 6, 1, 0], goal: 6, deals: [3, 1, 6, 2] },
  sejong: { start: 6, rain: [1, 6, 0, 5], goal: 7, deals: [0, 5, 1, 4] },
  gongju: { start: 6, rain: [6, 5, 1, 0], goal: 5, deals: [6, 2, 4, 5] },
  seungchon: { start: 3, rain: [4, 5, 1, 6], goal: 6, deals: [5, 4, 2, 1] },
  juksan: { start: 5, rain: [7, 1, 4, 5], goal: 6, deals: [5, 3, 0, 1] },
};

// Each day offers two bundles, village first and garden second. The
// totals may differ, so the smaller gift can protect a low reservoir.
// The original four sites keep their alternating offers for old saves.
const original = [0, 1, 0, 1];
const bundles = [
  [2, 0, 1, 3],
  [3, 1, 0, 2],
  [3, 0, 1, 4],
  [4, 1, 0, 3],
  [2, 1, 1, 2],
  [4, 1, 1, 2],
  [2, 1, 1, 4],
];

function offers(index) {
  const [a, b, c, d] = bundles[index];
  return [{ village: a, garden: b }, { village: c, garden: d }];
}

// Rebuild every observation from the choices alone. Never trust a saved
// balance or completion flag, or accept more turns after a loss.
export function simulate(siteIndex, choices = []) {
  if (!Number.isInteger(siteIndex) || !WATER_SITES[siteIndex]) return null;
  if (!Array.isArray(choices) || choices.length > ROUNDS) return null;
  const { start, rain, goal, deals = original } = boards[WATER_SITES[siteIndex].id];
  let level = start, village = 0, garden = 0, status = 'playing';
  const history = [];
  for (const choice of choices) {
    if (status !== 'playing' || (choice !== 0 && choice !== 1)) return null;
    const turn = history.length;
    const given = offers(deals[turn])[choice];
    village += given.village;
    garden += given.garden;
    level += rain[turn] - given.village - given.garden;
    history.push({ level, forecast: rain[turn], ...given });
    if (level < MIN_LEVEL || level > MAX_LEVEL) status = 'lost';
    else if (history.length === ROUNDS) status = village >= goal && garden >= goal ? 'won' : 'lost';
  }
  const round = history.length;
  return {
    level, village, garden, goal, history, status, round,
    options: status === 'playing' ? offers(deals[round]) : [],
    forecast: status === 'playing' ? rain[round] : 0,
  };
}
