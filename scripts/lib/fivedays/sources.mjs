// Reads data/fivedays/markets.tsv, the list of five-day markets with the source of every row.
import fs from 'node:fs';
import path from 'node:path';

const FILE = path.resolve(import.meta.dirname, '../../../data/fivedays/markets.tsv');

/** '3' is every day that ends in 3 and 8, '5!' only the fifth, the fifteenth and the twenty-fifth */
export function digitsOf(text) {
  const first = Number(text[0]);
  if (!/^[1-5]!?$/.test(text)) throw new Error('days ' + text);
  return text.endsWith('!') ? [first] : [first, (first + 5) % 10];
}

export function readMarkets() {
  const rows = fs.readFileSync(FILE, 'utf8').split('\n').filter(l => l && !l.startsWith('#'));
  return rows.map(line => {
    const [sido, county, town, name, days, stalls, sources, stop] = line.split('\t');
    const place = /^@([\d.]+),([\d.]+)$/.exec(stop || '');
    return {
      sido, county, town, name, days: digitsOf(days), stalls: Number(stalls) || 0, sources,
      stop: place ? '' : stop || '',
      place: place && { lat: Number(place[1]), lon: Number(place[2]) },
      weak: sources === 'L', // needs a second witness
    };
  });
}
