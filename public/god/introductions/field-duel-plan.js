// The public game tree has no access to a selected route. A policy is
// a mapping from a set of possible routes to a question. Price a question
// by its most expensive possible answer, then by total cost under a
// uniform prior and finally by the number of the column.
function split(rows,column) {
  const buckets = new Map();
  for (const row of rows) {
    const value = row.cells[column];
    let group = buckets.get(value);
    if (!group) buckets.set(value,group = []);
    group.push(row);
  }
  return buckets;
}

export function playableRoutes(sheet) {
  const labels = new Map();
  for (const row of sheet.rows) {
    const key = row.cells.join('/');
    labels.set(key,(labels.get(key) ?? 0)+1);
  }
  return sheet.rows.filter(row => labels.get(row.cells.join('/')) === 1);
}

export function options(sheet,rows) {
  const questions = [];
  for (const [column,clue] of sheet.columns.entries()) {
    const distribution = split(rows,column);
    if (distribution.size < 2) continue;
    const histogram = [...distribution].map(([value,group]) => ({ value,count:group.length }))
      .sort((a,b) => a.value-b.value);
    const largest = Math.max(...histogram.map(b => b.count));
    const squares = histogram.reduce((sum,b) => sum+b.count*b.count,0);
    questions.push({ column,cost:clue.cost,histogram,largest,squares });
  }
  return questions;
}

// A short-sighted investigator buys the largest expected reduction in
// candidates per unit. This deliberately differs from minimax play.
export function scout(sheet,rows) {
  const choices = options(sheet,rows);
  const n = rows.length;
  choices.sort((a,b) => (n*n-b.squares)*a.cost-(n*n-a.squares)*b.cost ||
    a.largest-b.largest || a.cost-b.cost || a.column-b.column);
  return choices[0]?.column ?? null;
}

export function analyst(sheet) {
  const index = new Map(sheet.rows.map((row,i) => [row,i]));
  const cache = new Map();
  const terminal = { column:null,worst:0,total:0,count:1 };
  function plan(rows) {
    if (rows.length === 1) return terminal;
    // Filtering preserves order. Each subset can be reached through
    // many sequences of clues, but needs to be priced only once.
    const key = rows.map(row => index.get(row)).join('.');
    if (cache.has(key)) return cache.get(key);
    let best = null;
    for (const [column,{cost}] of sheet.columns.entries()) {
      if (best && cost > best.worst) continue;
      const groups = split(rows,column);
      if (groups.size < 2) continue;
      let worst = cost, total = cost*rows.length;
      for (const group of groups.values()) {
        if (group.length === 1) continue;
        const sub = plan(group);
        if (!sub) {
          worst = Infinity;
          break;
        }
        worst = Math.max(worst,cost+sub.worst);
        if (best && worst > best.worst) break;
        total += sub.total;
      }
      if (Number.isFinite(worst) && (!best || worst < best.worst ||
          (worst === best.worst && total < best.total))) {
        best = { column,worst,total,count:rows.length };
      }
    }
    cache.set(key,best);
    return best;
  }
  return rows => {
    if (!Array.isArray(rows) || !rows.length || rows.some(r => !index.has(r)) ||
        new Set(rows).size !== rows.length) return null;
    const result = plan(rows);
    return result && {...result};
  };
}

// Compare the question actually bought to an optimal continuation from
// every branch. No use of the hidden answer in the guarantee itself.
export function guarantee(sheet,rows,column,plan) {
  if (!sheet.columns[column] || !Number.isInteger(column)) return null;
  const groups = split(rows,column);
  if (groups.size < 2) return null;
  const branches = [];
  let worst = 0;
  for (const [value,group] of groups) {
    const next = plan(group);
    if (!next) return null;
    const cost = sheet.columns[column].cost+next.worst;
    worst = Math.max(worst,cost);
    branches.push({ value,remaining:group.length,cost,next:next.column });
  }
  return { worst,branches:branches.sort((a,b) => a.value-b.value) };
}
