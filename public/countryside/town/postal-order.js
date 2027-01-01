// The postal codes identify the source offices, not delivery routes.
// Each deal samples distinct office postcodes so no tie can be marked wrong.
export function deal(rows, random = Math.random) {
  const entries = [...rows];
  const seen = new Set();
  const cards = [];
  while (entries.length && cards.length < 5) {
    const n = Math.floor(random()*entries.length);
    const entry = entries[n];
    entries[n] = entries.at(-1);
    entries.pop();
    if (seen.has(entry[1])) continue;
    seen.add(entry[1]);
    cards.push(entry);
  }
  if (cards.length < 2) throw Error('Not enough distinct postcodes');
  const order = [...seen].sort();
  if (cards.every((entry,i) => entry[1] === order[i])) cards.reverse();
  let count = 0, misses = 0;
  const sorted = new Set();
  return {
    cards, sorted,
    get count() { return count; },
    get misses() { return misses; },
    get done() { return count === order.length; },
    pick(index) {
      if (!Number.isInteger(index) || !cards[index] || sorted.has(index)) return;
      if (cards[index][1] !== order[count]) {
        misses++;
        return false;
      }
      sorted.add(index);
      count++;
      return true;
    },
    hint() {
      if (count < order.length) return cards.findIndex(row => row[1] === order[count]);
    },
  };
}
