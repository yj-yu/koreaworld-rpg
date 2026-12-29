// Each cell is a count in the published sample, never a local population estimate.
export function checkPage(data, [province, size]) {
  const names = new Set();
  if (data?.version !== 1 || data.province !== province || !Array.isArray(data.rows) ||
      data.rows.length !== size) throw new Error('Invalid regional history');
  for (const row of data.rows) {
    if (!Array.isArray(row) || row.length !== 10) throw new Error('Invalid history row');
    const [area, town, ...bins] = row;
    if (typeof area !== 'string' || typeof town !== 'string') throw new Error('Invalid township label');
    const key = area + '|' + town;
    if (!/^[가-힣 ]{2,16}[시군구]$/.test(area) || !/^[가-힣0-9]{1,10}[읍면]$/.test(town) ||
      names.has(key) || bins.some(v => !Number.isInteger(v) || v < 0 || v > 500) ||
      bins.reduce((a, b) => a + b, 0) < 5) throw new Error('Invalid township history');
    names.add(key);
  }
  return data.rows;
}

export const decade = i => 1950 + 10 * i;

function sample(list, size, random) {
  const pool = [...list];
  const result = [];
  while (pool.length && result.length < size) {
    const index = Math.floor(random() * pool.length);
    result.push(...pool.splice(index, 1));
  }
  return result;
}

// Start with the selected town. In small districts one town can supply
// several questions, each asking for a different fact about that same sample.
export function questions(rows, first, random = Math.random) {
  const order = [first, ...sample(rows.filter(r => r !== first), 2, random)];
  return ['peak', 'first', 'last'].map((kind, n) => {
    const row = order[n % order.length];
    const bins = row.slice(2);
    const peaks = Math.max(...bins);
    const indices = bins.map((_, i) => i);
    const present = indices.filter(i => bins[i]);
    const answers = kind === 'peak' ? present.filter(i => bins[i] === peaks)
      : [kind === 'first' ? present[0] : present.at(-1)];
    const alternatives = indices.filter(i => !answers.includes(i));
    const options = [...sample(answers, 1, random), ...sample(alternatives, 2, random)];
    // All eight decades being tied is possible. Never make a false distractor.
    if (options.length < 3) options.push(...sample(answers.filter(i => !options.includes(i)), 3 - options.length, random));
    return { kind, row, answers, options:options.sort((a, b) => a - b) };
  });
}
