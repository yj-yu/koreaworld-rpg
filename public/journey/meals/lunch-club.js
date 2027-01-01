import { lessons, order, bill } from './orders.js';

// Keep a run inside its district dialog. Neither paying nor awarding money
// is appropriate: the cards are a historical sample, not live offers.
export function lunchClub(rows, random=Math.random) {
  let queue = lessons.map(rule => ({rule}));
  let active;
  let cursor = 0;
  const history = [];
  const missed = [];
  let review = false;

  function start() {
    const entry = queue[cursor];
    const plan = entry.plan || order(rows, entry.rule, random);
    active = {plan, selected:new Set(), attempts:0, hints:0, result:bill(plan,[])};
  }

  function snapshot() {
    if (!active) return null;
    const { plan, selected, attempts, hints, result } = active;
    const { options, count, rule, goal, cash } = plan;
    return {
      options:options.slice(), count, rule, goal, cash, selected:new Set(selected),
      attempts, hints, result:{...result}, won:result.result === 'won',
      review, position:cursor+1, length:queue.length
    };
  }

  function toggle(i) {
    if (!active || active.result.result === 'won' ||
        !Number.isInteger(i) || i < 0 || i >= active.plan.options.length) return false;
    const { selected, plan } = active;
    if (!selected.delete(i)) {
      if (selected.size === plan.count) selected.clear();
      selected.add(i);
    }
    active.shown = false;
    active.result = bill(plan,selected);
    if (selected.size === plan.count) active.attempts++;
    return true;
  }

  function canHint() {
    return !!active && !active.shown && active.result.result !== 'won';
  }

  function hint() {
    if (!canHint()) return false;
    const { selected, plan } = active;
    // Prefer an answer sharing the most choices with the player. Reveal
    // one more card at a time, leaving at least the final card to choose.
    const overlap = answer => answer.filter(i => selected.has(i));
    let best = plan.answers[0];
    for (const answer of plan.answers) {
      if (overlap(answer).length > overlap(best).length) best = answer;
    }
    const keep = overlap(best);
    if (keep.length < plan.count-1) keep.push(best.find(i => !selected.has(i)));
    // Do not leak which selections are viable through the button's
    // disabled state. Asking to confirm a good partial choice is a hint.
    active.shown = keep.length === plan.count-1;
    active.selected = new Set(keep);
    active.hints++;
    active.result = bill(plan,active.selected);
    return true;
  }

  function advance() {
    if (active?.result.result !== 'won') return false;
    const {plan, hints, attempts} = active;
    if (!review) {
      const entry = queue[cursor];
      const clean = !hints && attempts === 1;
      history.push({rule:plan.rule, clean, hints, attempts});
      if (!clean) missed.push({...entry, plan});
    }
    cursor++;
    if (cursor === queue.length) active = null;
    else start();
    return true;
  }

  function retry() {
    if (active || !missed.length || review) return false;
    queue = missed;
    cursor = 0;
    review = true;
    start();
    return true;
  }

  start();
  return {
    snapshot, toggle, hint, advance, retry, canHint,
    summary() {
      return {
        clean:history.filter(entry => entry.clean).length,
        solved:history.length,
        attempts:history.reduce((sum,entry) => sum+entry.attempts,0),
        hints:history.reduce((sum,entry) => sum+entry.hints,0),
        missed:missed.length, review,
      };
    }
  };
}
