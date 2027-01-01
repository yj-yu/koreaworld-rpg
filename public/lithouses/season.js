// What grows in the gardens of the literature houses on a day of the year, and how much room each piece takes. Buckwheat after a report on Bongpyeong (sown early in
// July, in flower from late August to the middle of September). ESTIMATED: the days on which the other plants change.
const steps = rows => ({ md }) => { let now = rows.at(-1)[1]; for (const [from, stage] of rows) if (+md >= from) now = stage; return now; };
const still = () => 'same';

/** r: radius on the ground in metres; stage(day) -> the look of the day */
export const GARDEN = {
  jars: { r: 1.7, stage: still },
  sheaf: { r: 2.6, stage: still },
  stones: { r: 2.4, stage: still },
  flag: { r: 1.2, stage: still },
  mill: { r: 3.6, stage: still },
  buckwheat: { r: 6, stage: steps([[705, 'sprout'], [805, 'green'], [825, 'flower'], [918, 'seed'], [1010, 'bare']]) },
  plot: { r: 3, stage: steps([[415, 'sprout'], [520, 'summer'], [901, 'cabbage'], [1125, 'bare']]) },
  arbour: { r: 2.8, stage: steps([[415, 'leaf'], [701, 'grapes'], [901, 'leaf'], [1105, 'bare']]) },
};
