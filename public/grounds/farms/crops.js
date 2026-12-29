// What grows in a greenhouse on a day of the year. Pure rules, no page.
//   Strawberries: planted 9 to 15 September, first fruit in December, the last at the end of May; the houses rest or are heated against disease in summer (nongsaro.go.kr).
//   Oriental melons (참외): planted out in the middle of the winter, picked from spring to the end of summer (planting of 21 December: JAKO202328443380428).
// ESTIMATED: the days of all other crops, heights, colours, distances from row to row.
const on = (month, day) => [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334][month - 1] + day - 1;
const ramp = (v, a, b) => Math.max(0, Math.min(1, (v - a) / (b - a)));

// from: planted, ripe: first harvest, to: cleared. form: how crop-rows.js draws it. pitch: metres from row to row, high: metres when grown
export const CROPS = {
  strawberry: { form: 'bench', from: on(9, 12), ripe: on(12, 5), to: on(6, 5), pitch: 1.25, high: .1, leaf: [.24, .43, .17], fruit: [.78, .1, .09] },
  melon: { form: 'vine', from: on(1, 25), ripe: on(4, 10), to: on(9, 1), pitch: 1.9, high: .34, leaf: [.3, .45, .18], fruit: [.92, .74, .16] },
  watermelon: { form: 'vine', from: on(2, 20), ripe: on(5, 25), to: on(7, 25), pitch: 2.6, high: .32, leaf: [.33, .46, .24], fruit: [.17, .32, .14] },
  tomato: { form: 'wall', from: on(9, 1), ripe: on(11, 25), to: on(6, 30), pitch: 1.6, high: 2, leaf: [.26, .41, .17], fruit: [.8, .17, .1] },
  cucumber: { form: 'wall', from: on(10, 1), ripe: on(11, 20), to: on(6, 20), pitch: 1.6, high: 1.9, leaf: [.31, .47, .18], fruit: [.2, .4, .14] },
  pepper: { form: 'wall', from: on(8, 25), ripe: on(11, 1), to: on(6, 30), pitch: 1.5, high: 1.6, leaf: [.23, .41, .16], fruit: [.24, .44, .12] },
  perilla: { form: 'bed', from: on(9, 5), ripe: on(10, 25), to: on(6, 15), pitch: 1.5, high: .9, leaf: [.24, .42, .2] },
  flowers: { form: 'bed', from: on(8, 15), ripe: on(11, 10), to: on(7, 1), pitch: 1.4, high: .85, leaf: [.27, .42, .2], fruit: [.9, .84, .55] },
  lettuce: { form: 'bed', cycle: 52, pitch: 1.5, high: .2, leaf: [.42, .56, .22], fruit: [.42, .17, .2] },
  seedlings: { form: 'tray', cycle: 45, pitch: 1.7, high: .12, leaf: [.33, .52, .22] },
};

/** { form, pitch, high, leaf, fruit, grown: 0 to 1, ripe } or null while the house is empty. draw: 0 to 1, how early this farm is */
export function cropOn(name, day, draw = .5) {
  const crop = CROPS[name];
  if (!crop) return null;
  const shift = (draw - .5) * 16;
  if (crop.cycle) {
    const t = ((day + draw * crop.cycle) % crop.cycle) / crop.cycle;
    return { ...crop, grown: ramp(t, -.1, .75), ripe: t > .6 };
  }
  const long = (a, b) => (b - a + 365) % 365;
  const since = long(crop.from + shift, day);
  if (since >= long(crop.from, crop.to)) return null;
  return { ...crop, grown: ramp(since, -12, long(crop.from, crop.ripe) * .8), ripe: since >= long(crop.from, crop.ripe) };
}

/** Changes when the crop is to be drawn anew */
export function stageOf(name, day, draw) {
  const now = cropOn(name, day, draw);
  return now ? `${Math.round(now.grown * 5)}${now.ripe ? 'r' : ''}` : '-';
}
