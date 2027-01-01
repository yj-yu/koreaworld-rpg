import { relayBonus, relaySummary } from './relays.js';
import { bonusTrail } from './trail.js';

export function relayPanel(run, panel, ui) {
  const { t, append, button, suggest } = ui;
  const { complete, log, current } = run.progress;
  const { block, stage, state } = current;
  const route = run.route;
  const recap = relaySummary(log);
  const card = append(panel, 'div', '', 'ac-dispatch');
  append(card, 'strong', t('dispatchStory'));
  append(card, 'p', t(route.chapters[block.sourceId]));
  if (block.leg.bonus) append(card, 'p', '✓ ' + t(block.leg.bonus));
  if (block.post) append(card, 'small', t('dispatchClock') + ' +' + block.leg.elapsed);
  if (stage + 1 < route.streets.length) {
    const goal = block.post ? 'relayQuiet' : block.search ? 'relayMap' : 'relayPump';
    append(card, 'strong', t('dispatchExtra'));
    append(card, 'p', t(goal));
    if (state.result === 'home') {
      append(card, 'b', t(relayBonus(current) ? 'dispatchYes' : 'dispatchNo'));
    } else if (!state.result) {
      const hint = button(card, t('dispatchHint'), 'dispatch-hint', () => {
        const plan = bonusTrail(block, state, final => !!relayBonus({ block, state: final }));
        if (plan) suggest(plan[0]);
        else {
          hint.disabled = true;
          append(card, 'p', t('dispatchMiss')).setAttribute('role', 'status');
        }
      });
    }
  }
  const summary = append(card, 'details');
  summary.open = complete;
  append(summary, 'summary', t('dispatchLog'));
  for (const [name, value] of Object.entries(recap)) {
    append(summary, 'div', t('dispatch_' + name) + ' / ' + value);
  }
  if (complete) {
    append(summary, 'p', t(recap.earned === log.length - 1 ? 'dispatchPerfect' :
      recap.sightings === 0 ? 'dispatchSilent' : 'dispatchTeam'));
  }
}
