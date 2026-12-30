// Four turns on a fictional water board. All numbers are game tokens.
// Site order and deals belong to the saved choice history. Append new boards
// without changing old ones, or migrate the histories before replay.
export const ROUNDS = 4;
export const MIN_LEVEL = 1;
export const MAX_LEVEL = 8;

const boards = [
  { start: 4, rain: [3, 1, 5, 3], goal: 5 },
  { start: 7, rain: [5, 4, 0, 1], goal: 6 },
  { start: 4, rain: [0, 4, 2, 6], goal: 5 },
  { start: 6, rain: [6, 2, 5, 0], goal: 6 },
];

// The smaller bundle changes hands each turn. The first option always
// favours the village and the second always favours the garden.
function deals(round) {
  return round % 2
    ? [{ village: 3, garden: 1 }, { village: 0, garden: 2 }]
    : [{ village: 2, garden: 0 }, { village: 1, garden: 3 }];
}

// Rebuild every observation from the choices alone. Never trust a saved
// balance or completion flag, or accept more turns after a loss.
export function simulate(siteIndex, choices = []) {
  if (!Number.isInteger(siteIndex) || !boards[siteIndex]) return null;
  if (!Array.isArray(choices) || choices.length > ROUNDS) return null;
  const { start, rain, goal } = boards[siteIndex];
  let level = start, village = 0, garden = 0, status = 'playing';
  const history = [];
  for (const choice of choices) {
    if (status !== 'playing' || (choice !== 0 && choice !== 1)) return null;
    const turn = history.length;
    const given = deals(turn)[choice];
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
    options: status === 'playing' ? deals(round) : [],
    forecast: status === 'playing' ? rain[round] : 0,
  };
}
