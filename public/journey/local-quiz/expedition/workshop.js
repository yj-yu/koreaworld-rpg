import {fmt, int, step} from './kit.js';

// Every card repeats its inputs so that it also works in missed-only review.
const operations = {
  '+': (a, b) => a + b,
  '-': (a, b) => a - b,
  '*': (a, b) => a * b,
  '/': (a, b) => a / b,
  floor: (a, b) => Math.floor(a / b),
  ceil: (a, b) => Math.ceil(a / b),
  remainder: (a, b) => a % b,
  min: Math.min,
};

export function workshop(build) {
  return ({random, en}) => {
    const cards = [];
    const draw = (lo, hi) => int(lo, hi, random);
    function ask(a, op, b, unit, ko, english) {
      const value = operations[op](a, b);
      const label = n => fmt(n) + (unit ? ' ' + unit : '');
      const choices = new Set();
      // Keep plausible off-by-one answers even for a perfect division or tie.
      const side = draw(-1, 1);
      const near = side === 0 ? [-1, 1] : [side, 2 * side];
      for (const n of [...near.map(delta => value + delta), value + 1, value + 2]) {
        if (n >= 0) choices.add(n);
      }
      const x = fmt(a), y = fmt(b);
      const explanations = {
        '+': x + ' + ' + y,
        '-': x + ' − ' + y,
        '*': x + ' × ' + y,
        '/': x + ' ÷ ' + y,
        floor: (en ? 'Round down' : '버림') + ' (' + x + ' ÷ ' + y + ')',
        ceil: (en ? 'Round up' : '올림') + ' (' + x + ' ÷ ' + y + ')',
        remainder: (en ? 'Remainder' : '나머지') + ' (' + x + ' ÷ ' + y + ')',
        min: (en ? 'Minimum' : '최솟값') + ' (' + x + ', ' + y + ')',
      };
      cards.push(step(en ? 'Simulation / ' + english : '모의 실습 / ' + ko,
        label(value), [...choices].slice(0, 2).map(label), explanations[op] + ' = ' + label(value)));
      return value;
    }
    build(draw, ask);
    return cards;
  };
}
