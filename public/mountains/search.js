// Reuse the coordinates and membership of the Forest Service challenge.
// These are reference points. The nearby terrain and course stone determine
// the actual point at which a climb is recorded.
import { PEAKS } from './peaks.js';

const key = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '')
  .normalize('NFC').toLowerCase().replace(/[\s()-]/g, '');

export function summitResults(query, romanize, distance) {
  if (typeof query !== 'string' || query.length > 64) return [];
  const match = /^(?:명산|100대 명산|summit)\s+(.+)$/i.exec(query.trim().normalize('NFC'));
  if (!match) return [];
  const wanted = key(match[1]);
  const latin = /^[a-z]{3,}$/.test(wanted);
  if (!latin && !/^[가-힣]{2,}$/.test(wanted)) return [];
  // The maximum possible distance within Korea is below 1000 km.
  // Exact mountain names beat summit homonyms and both beat prefixes.
  const hits = [];
  for (const p of PEAKS) {
    if (!p.listed) continue;
    const name = p.top === p.mountain ? p.top : p.mountain + ' ' + p.top;
    const names = [p.mountain, p.top, name].map(s => key(latin ? romanize(s) : s));
    const rank = names[0] === wanted || names[2] === wanted ? 0
      : names[1] === wanted ? 1 : names.some(s => s.startsWith(wanted)) ? 2 : -1;
    if (rank < 0) continue;
    const row = [name, '명산 등정 기준점' + ', ' + Math.round(p.ele) + ' m', 'p', p.x, p.z];
    hits.push({ row, score: -10000 + 1000 * rank + distance(row) });
  }
  return hits.sort((a, b) => a.score - b.score).slice(0, 14);
}
