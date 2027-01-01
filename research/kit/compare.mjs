#!/usr/bin/env node
// Side by side table of research kit result folders (or results.json files).
//   node research/kit/compare.mjs out/kit/rule out/kit/my-agent [--md out/kit/COMPARE.md]
// Rows are metrics, columns are agents. Runs on different track hashes are put in separate tables, because only
// runs on the same track (same population, seeds and config) can be compared.
import { pathToFileURL } from 'node:url';
import fs from 'node:fs';
import path from 'node:path';
import { METRICS } from './tasks.mjs';

export function compare(results) {
  const groups = new Map();
  for (const r of results) for (const [name, T] of Object.entries(r.tracks)) { const k = `${name} ${T.trackHash}`; if (!groups.has(k)) groups.set(k, []); groups.get(k).push([r.agent, T]); }
  const out = [];
  for (const [k, runs] of groups) {
    out.push(`## Track ${k}`, '', `| Metric | ${runs.map(([a]) => a).join(' | ')} |`, `|---|${runs.map(() => '---:').join('|')}|`);
    for (const [m, [dir]] of Object.entries(METRICS)) {
      if (!runs.some(([, T]) => T.summary[m])) continue;
      out.push(`| ${m}${dir > 0 ? ' (higher better)' : dir < 0 ? ' (lower better)' : ''} | ${runs.map(([, T]) => { const s = T.summary[m]; return s ? (s.sd !== undefined ? `${s.mean} (sd ${s.sd})` : `${s.mean}`) : ''; }).join(' | ')} |`);
    }
    out.push('');
  }
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const argv = process.argv.slice(2), mi = argv.indexOf('--md'), md = mi >= 0 ? argv.splice(mi, 2)[1] : null;
  const rs = argv.map(p => JSON.parse(fs.readFileSync(fs.statSync(p).isDirectory() ? path.join(p, 'results.json') : p, 'utf8')));
  const txt = compare(rs); console.log(txt); if (md) fs.writeFileSync(md, '# Research kit comparison\n\n' + txt);
}
