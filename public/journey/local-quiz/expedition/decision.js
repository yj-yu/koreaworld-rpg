import {int, step} from './kit.js';

// Values and formulas are shared by the two languages. Only the prompt and
// explanation are translated. A missed round must stand on its own.
const letters = ['A', 'B', 'C'];

function shuffle(items, random) {
  const copy = items.slice();
  for (let end = copy.length - 1; end > 0; --end) {
    const other = int(0, end, random);
    [copy[end], copy[other]] = [copy[other], copy[end]];
  }
  return copy;
}

// Find changes of plan, not simply changes in the numerical result.
// Store small integer inputs only. Do not consume RNG while searching,
// so accepting a translation cannot change a player's saved answers.
export function scenarios(model) {
  const {range, offers, evaluate, maximize} = model;
  const groups = offers.map(() => []);
  for (let input = range[0]; input <= range[1]; input++) {
    const scores = offers.map(offer => evaluate(offer, input).score);
    const best = maximize ? Math.max(...scores) : Math.min(...scores);
    const winner = scores.indexOf(best);
    if (winner === scores.lastIndexOf(best)) groups[winner].push(input);
  }
  return groups;
}

function describe(model, order, input, en) {
  const {offers, evaluate, prompt, columns, rule, unit} = model;
  const lang = en ? 1 : 0;
  const scores = order.map(i => evaluate(offers[i], input));
  const values = scores.map(s => s.score);
  const best = model.maximize ? Math.max(...values) : Math.min(...values);
  const winner = values.indexOf(best);
  const table = order.map((i, j) => letters[j] + '   ' + offers[i].join(' / '));
  const question = [
    (en ? 'Simulation / ' : '모의 실습 / ') + prompt[lang].replace('{n}', String(input)),
    columns[lang],
    ...table,
  ].join('\n');
  const details = scores.map(({formula, score}, i) =>
    letters[i] + '   ' + formula + ' = ' + score + (unit ? ' ' + unit : ''));
  const why = [rule[lang], ...details].join('\n');
  return step(question, letters[winner], letters.filter((_, i) => i !== winner), why);
}

export function decision(model) {
  // The first visit compiles a small menu of unambiguous practice rounds.
  let groups;
  return ({random, en}) => {
    groups ??= scenarios(model);
    const order = shuffle([0, 1, 2], random);
    const pools = groups.map(values => shuffle(values, random));
    const cards = [];
    let previous = -1;
    for (let round = 0; round < 5; round++) {
      const candidates = order.filter(i => pools[i].length && i !== previous);
      if (!candidates.length) break;
      const next = candidates[int(0, candidates.length - 1, random)];
      cards.push(describe(model, order, pools[next].pop(), en));
      previous = next;
    }
    return cards;
  };
}
