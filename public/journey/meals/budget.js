// Draw an attainable two-item total. An alternate pair for the same total
// also wins. Only rows from the currently visible district participate.
export function challenge(rows, random = Math.random) {
  const lowest = rows[0].price;
  const higher = rows.findIndex(row => row.price > lowest);
  if (higher < 1) throw Error('At least two prices required');
  const pick = n => Math.floor(random()*n);
  const chosen = [rows[pick(higher)],rows[higher+pick(rows.length-higher)]];
  // Partial shuffle over unused candidates. Constant random functions also terminate.
  const pool = rows.filter(row => !chosen.includes(row));
  while (pool.length && chosen.length < 6) {
    const index = pick(pool.length);
    chosen.push(pool[index]);
    pool[index] = pool.at(-1);
    pool.pop();
  }
  for (let i = chosen.length-1; i > 0; --i) {
    const other = pick(i+1);
    [chosen[i],chosen[other]] = [chosen[other],chosen[i]];
  }
  const pairs = [];
  for (let i=0; i<chosen.length; ++i) {
    for (let j=i+1; j<chosen.length; ++j) pairs.push([i,j]);
  }
  const [first,second] = pairs[pick(pairs.length)];
  const goal = chosen[first].price + chosen[second].price;
  const selected = new Set();
  let solved = false, attempts = 0;
  const total = () => [...selected].reduce((n,i) => n+chosen[i].price,0);
  return {
    options:chosen, goal, selected, total,
    get won() { return solved; },
    get attempts() { return attempts; },
    toggle(index) {
      if (solved || !Number.isInteger(index) || !chosen[index]) return false;
      if (!selected.delete(index)) {
        if (selected.size === 2) selected.clear();
        selected.add(index);
      }
      if (selected.size === 2) {
        attempts++;
        solved = total() === goal;
      }
      return true;
    },
    hint() {
      if (solved) return;
      selected.clear();
      selected.add(first);
    },
  };
}
