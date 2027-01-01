// The year and the day on the pond farms. Days count from 0 (1 January), hours are local. Pure.
// Sources
//   Shrimp: ponds in Taean were made ready from April and stocked from June to September (koreascience.kr JAKO200707341593391); in the open the season runs from May to
//     October (mt.co.kr 2020110812122681683). The harvest from 5 September to the end of October is ESTIMATED.
//   Lotus: set in April and May, dug from September to May (imaeil.com 2009111911310828481); 5 cm of water at first, 10 to 15 cm later (agri.jeju.go.kr, lotus root).
//   Water parsley under film at Hanjae: the season for buyers lasts from the end of February to the beginning of May (encykorea.aks.ac.kr E0080046).
//   Trout: spring water of 9 to 14 degrees all year (a farm in Mitan-myeon, jobploy.kr), so raceways never freeze and are sold from in any month.
//   Eel: kept at about 28 degrees (wikitree.co.kr 1084575), so the boiler has work in all but the warmest months.
// ESTIMATED: all hours, how many days in ten a lorry comes, how a field is worked plot by plot, open water parsley, the months of snails and of catfish.
import { hash } from '../../nature/kit.js';
import { date, within } from '../roadside/calendar.js';

const YEAR = 365;
const DIG = date(9, 15);
const DIG_DAYS = 55; // for one plot of four
const FILM_CUT = date(2, 15);
const OPEN_CUT = date(11, 25);
const quarter = q => Math.max(0, Math.min(4, Math.floor(q * 4))) / 4;
const since = (day, from) => (day - from + YEAR) % YEAR;

/** Water and shrimps of a pond: empty, filled, growing or being fished out */
export function shrimpStage(day) {
  if (within(day, date(9, 5), date(10, 31))) return 'harvest';
  if (within(day, date(5, 5), date(9, 4))) return 'growing';
  return within(day, date(4, 15), date(5, 4)) ? 'filled' : 'empty';
}

/** Oxygen runs short at night and in the heat */
export const airing = (hour, warm) => hour < 8 || hour >= 19 || warm && hour >= 13 && hour < 16;
const summer = day => within(day, date(6, 10), date(9, 15));

/** { look, dug } of a lotus plot: what grows there and how much of it is dug, in quarters. order: which of the four plots is dug first */
export function lotusPlot(day, order, seed) {
  const shift = Math.floor(hash(seed, 3) * 16) - 8; // days this farm is early or late
  const t = since(day, DIG + shift);
  if (t < 4 * DIG_DAYS) {
    const dug = quarter((t - order * DIG_DAYS) / DIG_DAYS);
    return { look: day >= date(9, 1) && day < date(10, 5) ? 'green' : day >= date(10, 5) && day < date(11, 1) ? 'yellow' : 'stalks', dug };
  }
  if (within(day, date(6, 12), DIG + shift)) return { look: within(day, date(7, 5), date(8, 31)) ? 'flowers' : 'green', dug: 0 };
  return { look: within(day, date(5, 15), date(6, 11)) ? 'floating' : 'water', dug: 0 };
}
export const digging = (day, seed) => [0, 1, 2, 3].some(o => { const { dug } = lotusPlot(day, o, seed); return dug > 0 && dug < 1; });

/** { tall, cut } of open water parsley: 0 bare water in summer to 3 ready, and the share of a plot that is cut */
export function parsleyPlot(day, order) {
  const t = since(day, date(8, 25));
  if (t > since(date(5, 25), date(8, 25))) return { tall: 0, cut: 0 };
  return { tall: t < 25 ? 1 : t < 75 ? 2 : 3, cut: quarter((since(day, date(8, 25)) - since(OPEN_CUT, date(8, 25)) - order * 42) / 42) };
}

/** The same under film, cut from the middle of February. In summer the ground rests */
export function filmPlot(day, order) {
  if (within(day, date(5, 20), date(9, 9))) return { tall: 0, cut: 0 };
  return { tall: day > date(9, 9) && day < date(11, 10) ? 1 : 3, cut: day < 200 ? quarter((day - FILM_CUT - order * 28) / 28) : 0 };
}

/** Film is rolled up at the sides on mild days, and day and night in the heat */
export const vented = ({ day, hour }) => summer(day) || within(day, date(3, 5), date(11, 5)) && hour >= 10 && hour < 17;

export const snailStage = day => (!within(day, date(5, 5), date(10, 15)) ? 'empty' : within(day, date(6, 10), date(9, 20)) ? 'eggs' : 'filled');

/** Whether goods are weighed and loaded in this hour: [months, share of the days] by kind of farm */
const SALES = {
  trout: () => .45, eel: () => .3, catfish: day => (within(day, date(4, 1), date(11, 20)) ? .4 : .15), shrimp: day => (shrimpStage(day) === 'harvest' ? .9 : 0),
  lotus: (day, seed) => (digging(day, seed) ? .8 : 0), parsley: day => (within(day, OPEN_CUT, date(5, 10)) ? .8 : 0),
  tunnels: day => (within(day, FILM_CUT, date(5, 10)) ? .95 : 0), snail: () => 0,
};
export const loading = ({ kind, seed }, { day, hour }) => hour >= 6 && hour < 11 && hash(seed, day, 5) < SALES[kind](day, seed);

const GREEN = day => within(day, date(4, 15), date(10, 25));

/** What a piece looks like now, as a flat object of plain values, or null where it is not there. now: { day, hour } */
export function stateOf(piece, farm, now) {
  const { day, hour } = now;
  const night = hour < 6 || hour >= 19;
  switch (piece.shape) {
    case 'shrimp': { const stage = shrimpStage(day); return { stage, air: stage !== 'empty' && stage !== 'filled' && airing(hour, summer(day)), green: GREEN(day) }; }
    case 'catfish': return { air: summer(day) && airing(hour, true), cold: within(day, date(12, 10), date(2, 25)), green: GREEN(day) };
    case 'snail': return { stage: snailStage(day), green: GREEN(day) };
    case 'raceway': return { air: summer(day) };
    case 'lotus': return { ...lotusPlot(day, piece.order, farm.seed), green: GREEN(day) };
    case 'parsley': return { ...parsleyPlot(day, piece.order), green: GREEN(day) };
    case 'tunnel': return { ...filmPlot(day, piece.order), open: vented(now) };
    case 'eelhouse': return { open: summer(day) && !night, night };
    case 'truck': return loading(farm, now) ? {} : null;
    case 'weigh': return { busy: loading(farm, now) };
    case 'crates': return SALES[farm.kind](day, farm.seed) ? { full: hour >= 8 && hour < 18 } : null;
    case 'hosepump': return digging(day, farm.seed) ? { on: hour >= 8 && hour < 16 } : null;
    default: return {};
  }
}
