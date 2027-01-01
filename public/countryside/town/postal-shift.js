// A shift is a sequence of drills on this district's published records.
// The numbers are labels, never an estimate of physical travel distance.
export const drills = ['ends', 'stencil', 'tails', 'median', 'relay', 'trays', 'sum', 'recall'];

function shuffle(values, random) {
  for (let i = values.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [values[i], values[j]] = [values[j], values[i]];
  }
  return values;
}

// Rotate through every distinct postcode before starting another batch.
// A small district may need a fresh batch partway through a hand. Keep
// any codes already dealt in that hand for later rounds.
function sorter(rows, random) {
  const offices = new Map();
  for (const row of rows) {
    if (!offices.has(row[1])) offices.set(row[1], []);
    offices.get(row[1]).push(row);
  }
  if (offices.size < 2) throw Error('Too few postcodes for a shift');
  let queue = [];
  return () => {
    const cards = [];
    const count = Math.min(5, offices.size);
    while (cards.length < count) {
      if (!queue.length) queue = shuffle([...offices.keys()], random);
      const i = queue.findIndex(code => !cards.some(row => row[1] === code));
      const choices = offices.get(queue.splice(i, 1)[0]);
      cards.push(choices[Math.floor(random() * choices.length)]);
    }
    return shuffle(cards, random);
  };
}

// Reveal only enough digits to distinguish one remaining label. Prefer
// different positions on each ticket, including any leading zero.
function stencil(target, codes, random) {
  const mask = Array(5).fill('?');
  let remaining = codes;
  for (const pos of shuffle([0,1,2,3,4], random)) {
    const matches = remaining.filter(code => code[pos] === target[pos]);
    if (matches.length === remaining.length) continue;
    mask[pos] = target[pos];
    remaining = matches;
    if (remaining.length === 1) break;
  }
  return mask.join('');
}

const digitSum = code => [...code].reduce((n, digit) => n + Number(digit), 0);

// Compile each card sequence once. A miss or a hint must never change
// the clue, reroll the hand or silently consume an item.
export function tickets(mode, cards, random = Math.random) {
  const codes = cards.map(row => row[1]);
  const pending = codes.slice().sort();
  const list = [];
  const lowest = by => pending.reduce((a,b) => by(b) < by(a) ? b : a);
  while (pending.length) {
    let code, clue;
    switch (mode) {
      case 'ends':
        clue = list.length % 2 ? 'low' : 'high';
        code = clue === 'high' ? pending.at(-1) : pending[0];
        break;
      case 'stencil':
        code = pending[Math.floor(random() * pending.length)];
        clue = stencil(code, pending, random);
        break;
      case 'tails':
        code = lowest(s => Number(s.slice(-2)));
        break;
      case 'median':
        code = pending[Math.floor((pending.length - 1) / 2)];
        break;
      case 'relay':
        clue = list.length ? codes[list.at(-1).index] : null;
        code = clue ? lowest(s => Math.abs(Number(s) - Number(clue))) : pending[Math.floor(pending.length / 2)];
        break;
      case 'trays':
        clue = pending.some(s => Number(s) % 2 === 0) ? 0 : 1;
        code = pending.find(s => Number(s) % 2 === clue);
        break;
      case 'sum':
        code = lowest(digitSum);
        break;
      case 'recall':
        code = pending[Math.floor(random() * pending.length)];
        clue = code;
        break;
      default:
        throw Error('Unknown sorting drill');
    }
    list.push({ index: codes.indexOf(code), clue });
    pending.splice(pending.indexOf(code), 1);
  }
  return list;
}

export function startShift(rows, random = Math.random) {
  const draw = sorter(rows, random);
  const history = [];
  let stage = 0;
  let hand, sequence, used, errors, hints, preview;
  let clean = 0;
  // Offer one fresh hand for each drill that needed help. The first
  // result is final, and errors in review never create endless repeats.
  let review = null;
  let repaired = 0;
  function begin(cards) {
    hand = cards;
    sequence = tickets(drills[stage], hand, random);
    used = new Set();
    errors = 0;
    hints = new Set();
    preview = drills[stage] === 'recall';
  }
  begin(draw());
  function playing() {
    return !preview && used.size < hand.length;
  }
  return {
    get stage() { return stage; },
    get mode() { return drills[stage]; },
    get cards() { return hand; },
    get count() { return used.size; },
    get misses() { return errors; },
    get hints() { return hints.size; },
    get clean() { return clean; },
    get preview() { return preview; },
    get done() { return used.size === hand.length; },
    get complete() {
      return review ? !review.length && used.size === hand.length : history.length === drills.length;
    },
    get reviewing() { return !!review; },
    get repaired() { return repaired; },
    get clue() { return playing() ? sequence[used.size].clue : undefined; },
    get review() { return history.filter(entry => entry.errors || entry.hints); },
    seen(index) { return used.has(index); },
    hide() {
      if (!preview) return false;
      preview = false;
      return true;
    },
    hint() {
      if (!playing()) return;
      hints.add(used.size);
      return sequence[used.size].index;
    },
    pick(index) {
      if (!playing() || !Number.isInteger(index) || !hand[index] || used.has(index)) return;
      if (index !== sequence[used.size].index) {
        errors++;
        return false;
      }
      used.add(index);
      if (used.size === hand.length) {
        if (review) {
          if (!errors && !hints.size) repaired++;
          return true;
        }
        if (!errors && !hints.size) clean++;
        history.push({ stage, errors, hints: hints.size });
      }
      return true;
    },
    retry() {
      if (review || history.length !== drills.length || clean === drills.length) return false;
      review = history.filter(entry => entry.errors || entry.hints).map(entry => entry.stage);
      stage = review.shift();
      begin(draw());
      return true;
    },
    next() {
      if (used.size !== hand.length) return false;
      if (review) {
        if (!review.length) return false;
        stage = review.shift();
      } else if (stage + 1 < drills.length) stage++;
      else return false;
      begin(draw());
      return true;
    },
  };
}
