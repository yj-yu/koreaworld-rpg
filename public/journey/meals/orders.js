// The cafe is fictional. Each card keeps its own MOIS price and name.
// Quantities, the cash envelope and the split between friends are puzzles,
// not offers or ordering conditions at the underlying businesses.
const pairs = [
  'exact', 'gap', 'twoShops', 'envelope',
  'doubleLow', 'doubleHigh', 'change', 'closest'
];
const triples = ['table', 'guest', 'topUp', 'spread'];
export const lessons = [...pairs, ...triples];

function combinations(rows, count) {
  const result = [];
  function visit(ids, first) {
    if (ids.length === count) {
      const prices = ids.map(i => rows[i].price);
      const lo = Math.min(...prices);
      const hi = Math.max(...prices);
      const sum = prices.reduce((a,b) => a+b, 0);
      const shops = new Set(ids.map(i => rows[i].name)).size;
      result.push({ids, lo, hi, sum, shops});
      return;
    }
    const remaining = count-ids.length;
    for (let i=first; i <= rows.length-remaining; i++) visit([...ids, i],i+1);
  }
  visit([],0);
  return result;
}

function sample(rows, random) {
  const take = list => list[Math.floor(random()*list.length)];
  const first = take(rows);
  const second = take(rows.filter(row => row.price !== first.price));
  if (!second) throw Error('The menu needs two distinct prices');
  const shown = [first, second];
  // Duplicate shop names are possible. Only ask for different names on
  // a hand where it is actually possible to choose them.
  if (first.name === second.name) {
    const other = take(rows.filter(row => row.name !== first.name));
    if (other) shown.push(other);
  }
  const remaining = rows.filter(row => !shown.includes(row));
  while (remaining.length && shown.length < 6) {
    const i = Math.floor(random()*remaining.length);
    shown.push(remaining[i]);
    remaining[i] = remaining.at(-1);
    remaining.pop();
  }
  for (let i=shown.length-1; i>0; --i) {
    const j = Math.floor(random()*(i+1));
    [shown[i],shown[j]] = [shown[j],shown[i]];
  }
  return shown;
}

function measure(rule, {sum, lo, hi}) {
  switch (rule) {
    case 'gap': case 'closest': case 'spread': return hi-lo;
    case 'doubleLow': case 'topUp': return sum+lo;
    case 'doubleHigh': return sum+hi;
    case 'guest': return sum-hi;
    default: return sum;
  }
}

// Make both higher and lower distractions when possible. Never ask for
// a unique pair: alternate cards with the same result count too.
function aim(values, random) {
  const unique = [...new Set(values)].sort((a,b) => a-b);
  if (unique.length > 2) return unique[1+Math.floor(random()*(unique.length-2))];
  return unique[Math.floor(random()*unique.length)];
}

function request(rule, groups, random) {
  const eligible = rule === 'twoShops' ? groups.filter(g => g.shops === 2) : groups;
  if (!eligible.length) return request('exact',groups,random);
  const values = eligible.map(g => measure(rule,g));
  if (new Set(values).size === 1 && eligible.length === groups.length) {
    // Some small districts have three identical prices and a fourth
    // outlier. A three-card spread then has no losing answer.
    return request(groups[0].ids.length === 3 ? 'table' : 'exact', groups, random);
  }
  let goal = rule === 'closest' ? Math.min(...values) : aim(values,random);
  let cash = 0;
  if (rule === 'envelope') {
    // The next more expensive order cannot fit. When all sums are under
    // the cap, the winning group must spend the most.
    const higher = Math.min(...values.filter(n => n > goal));
    cash = goal + Math.min(500, Math.floor((higher-goal)/2));
  }
  if (rule === 'change') cash = (1+Math.floor(goal/10000))*10000;
  const answers = eligible.filter(g => measure(rule,g) === goal).map(g => g.ids);
  return {rule, goal, cash, answers};
}

export function order(rows, rule, random=Math.random) {
  if (!lessons.includes(rule) || rows.length < 4) throw Error('Invalid meal lesson');
  const options = sample(rows,random);
  const count = pairs.includes(rule) ? 2 : 3;
  const groups = combinations(options,count);
  const target = request(rule,groups,random);
  return { options, count, ...target };
}

export function bill(plan, selected) {
  const items = [...selected].map(i => plan.options[i]);
  const prices = items.map(row => row.price);
  const sum = prices.reduce((a,b) => a+b,0);
  if (items.length !== plan.count) return {sum, result:'open'};
  const amount = measure(plan.rule,{ sum, lo:Math.min(...prices), hi:Math.max(...prices) });
  let result = amount > plan.goal ? 'high' : amount < plan.goal ? 'low' : 'won';
  if (plan.rule === 'twoShops' && items[0].name === items[1].name) result = 'same';
  if (plan.rule === 'envelope' && amount <= plan.cash && amount !== plan.goal) result = 'room';
  if (plan.rule === 'closest' && amount !== plan.goal) result = 'closer';
  return {sum, amount, result};
}
