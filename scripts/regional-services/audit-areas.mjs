// Offline inspection. Empty categories indicate catalogue gaps only, not
// the absence of a real service. A full machine-readable report goes to stdout.
import { readFileSync } from 'node:fs';
import { auditAreas } from './area-coverage.mjs';
import { loadAreas } from './areas.mjs';

const root = new URL('../../public/', import.meta.url);
const json = file => JSON.parse(readFileSync(new URL(file, root), 'utf8'));

export function summarize(report) {
  const { count, assigned, unassigned, districts, noCoverage, gaps, review } = report;
  const text = [
    'Assigned ' + assigned + ' / ' + count + ', unassigned ' + unassigned.count,
    'Districts with any places ' + (districts.length - noCoverage.length) + ' / ' + districts.length
  ];
  if (noCoverage.length) text.push('Empty districts ' + noCoverage.join(', '));
  text.push('Category\tTotal\tUnassigned\tDistricts missing this category');
  for (const [kind, total] of Object.entries(report.totals)) {
    text.push([kind, total, unassigned.byKind[kind], gaps[kind].length].join('\t'));
  }
  const fewest = [...districts].sort((a, b) => b.missing.length - a.missing.length || a.count - b.count);
  text.push('Fewest categories first, then fewest places');
  for (const d of fewest.slice(0, 12)) {
    text.push([d.name, d.count, 'missing ' + (d.missing.join(', ') || 'none')].join('\t'));
  }
  text.push('Review ' + review.closePairs + ' same-name pairs within 30 m, ' +
    review.samePositionPairs + ' at the same position, ' +
    review.crowdedPoints + ' coordinates with three or more different names.');
  return text.join('\n');
}

if (import.meta.main) {
  const args = process.argv.slice(2);
  if (args.some(arg => arg !== '--json' && arg !== '--check-boundaries')) {
    throw Error('Usage: node scripts/regional-services/audit-areas.mjs [--json] [--check-boundaries]');
  }
  const catalog = json('app-ext/regional-index.json');
  const boundaries = args.includes('--check-boundaries') ? loadAreas() : null;
  const report = auditAreas(catalog, hash => json('korea/regional-pages/' + hash + '.json'), boundaries);
  console.log(args.includes('--json') ? JSON.stringify(report) : summarize(report));
}
