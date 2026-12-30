import assert from 'node:assert/strict';

// A normalized spelling alone cannot identify a station. Always require the exact
// operator and line, and refuse duplicates on either side of the join.
export const spelling = name => name.normalize('NFC').replace(/[., ]/g, '').replace(/역$/, '');
export function join(stations, lines, reports) {
  const register = new Map();
  const key = (line, name) => line + '/' + spelling(name);
  for (const [line, name, toilets, tactile] of reports) {
    const id = key(line, name);
    if (register.has(id)) throw Error('Duplicate report ' + id);
    assert.ok(Number.isInteger(toilets) && toilets > 0 && toilets <= 15);
    assert.ok(Number.isInteger(tactile) && tactile >= 0 && tactile < 1024);
    register.set(id, toilets + 16 * tactile);
  }
  const lookup = new Map();
  for (const [name, city, numbers] of stations) {
    for (const number of numbers) {
      const [line] = lines[number];
      assert.equal(line.split('-')[0], city);
      const id = key(line, name);
      if (!register.has(id) || lookup.has(id)) throw Error('Review station name ' + id);
      lookup.set(id, register.get(id));
    }
  }
  return { lookup, unmatched: [...register.keys()].filter(id => !lookup.has(id)).sort() };
}
