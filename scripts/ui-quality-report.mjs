import { appendFileSync } from 'node:fs';

// Emit one annotation per viewport. Keep the full list in the job log.
export function reportQuality(results, lang) {
  const summary = ['## UI quality (' + lang + ')', '',
    '| Scenario | Fixed HUD / modal conflicts | Off screen | Panel warnings | Clipped text | Design warnings | Interaction |',
    '| --- | ---: | ---: | ---: | ---: | ---: | --- |'];
  for (const r of results) {
    const { vp, design = [], cut = [], notes = [] } = r;
    const failed = r.error || r.overlaps.length || r.off.length;
    const status = r.error ? 'Failed' : vp === 'patrol' ? 'HUD only' : 'Passed';
    const metrics = r.error ? ['?', '?', '?', '?'] : [r.overlaps.length, r.off.length, notes.length, cut.length];
    summary.push('| ' + [vp + ' (' + r.samples.length + ' views)', ...metrics, vp === 'patrol' ? 'n/a' : design.length, status].join(' | ') + ' |');
    if (vp !== 'patrol') console.log('[' + vp + '] ' + (r.controls || 0) + ' control measurements, ' + design.length + ' design warnings');
    for (const { tag, warning } of design) console.log('  DESIGN [' + vp + '/' + tag + '] ' + warning);
    if (!process.env.GITHUB_ACTIONS) continue;
    if (failed) console.log('::error title=UI ' + lang + '/' + vp + '::' + (r.error
      ? r.error.split('\n')[0].replaceAll('%', '%25').replaceAll('\r', '%0D')
      : r.overlaps.length + ' overlaps, ' + r.off.length + ' off screen'));
    if (design.length || cut.length || notes.length) console.log('::warning title=UI ' + lang + '/' + vp + '::' +
      design.length + ' design warnings, ' + cut.length + ' clipped labels, ' + notes.length + ' panel warnings. See the UI check log.');
  }
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary.join('\n') + '\n');
}
