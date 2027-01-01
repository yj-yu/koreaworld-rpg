import { bestTime, circuits } from './circuits.js';
import { destinations } from './relays.js';
import { relayPanel } from './relay-panel.js';

export function addCircuits(parent, saved, enter, ui) {
  const { t, append, button } = ui;
  append(parent, 'h2', t('circuitIntro'));
  for (const route of circuits) {
    const entry = saved?.[route.id];
    const card = button(parent, '', route.id, () => enter(route));
    card.className = 'ac-long';
    const n = entry?.legs.length ?? 1;
    append(card, 'small', t('walkStage') + ' ' + n + ' / ' + route.streets.length + ' | ' + route.turns + ' ' + t('turn'));
    append(card, 'strong', t(route.title));
    append(card, 'span', t(route.blurb));
    if (entry?.record) append(card, 'small', t('journeyBest') + ' ' + bestTime(entry.record));
    append(card, 'b', (entry ? t('continue') : t('start')) + ' →');
  }
}

export function stagePanel(run, ui) {
  const { t, tr, append, section, button, right, actionbar, story, next } = ui;
  const { current, log, complete, left } = run.progress;
  const { route } = run;
  const stage = current.stage;
  const panel = section(right, 'route');
  const heading = section(panel, 'row');
  append(heading, 'b', t(route.title));
  append(heading, 'strong', t('timeLeft') + ' ' + left + ' / ' + route.turns);
  const meter = append(panel, 'progress');
  meter.max = route.turns;
  meter.value = left;
  meter.setAttribute('aria-label', t('timeLeft'));
  if (route.chapters) relayPanel(run, panel, ui);
  const path = append(panel, 'ol');
  for (const [i, ids] of route.streets.entries()) {
    const item = append(path, 'li');
    const leg = log[i];
    if (leg) {
      const status = leg.state.result === 'home' ? '✓ ' : '';
      append(item, 'span', status + tr(leg.block.title) + ' / ' + leg.state.turn);
      if (leg.block.leg.transfer) {
        append(item, 'small', t('transferCost') + ' +' + leg.block.leg.transfer);
      }
      if (i === stage) item.setAttribute('aria-current', 'step');
      if (i < stage) confirm(item, 'return-' + i, t('rewindStage'), () => run.rewind(i));
    } else {
      item.textContent = ids.map(id => tr(destinations.find(b => b.id === id).title)).join(' / ');
    }
  }
  append(panel, 'small', t('journeyTarget') + ' ' + route.target);
  if (run.best) append(panel, 'small', t('journeyBest') + ' ' + run.best);
  const details = append(panel, 'details');
  append(details, 'summary', t('circuitIntro'));
  append(details, 'p', t('journeyHelp'));
  if (current.elapsed > 0) confirm(panel, 'resetRoute', t('journeyReset'), run.reset);
  if (complete) {
    const quick = current.elapsed <= route.target;
    story.textContent = t(quick ? route.quick : route.ending);
    append(actionbar, 'strong', t('journeyDone') + ' / ' + current.elapsed);
    return;
  }
  if (current.state.result !== 'home') return;
  story.textContent = t(route.passages[stage]);
  const choices = section(actionbar, 'forks');
  append(choices, 'p', t('journeyHelp'));
  const ways = run.choices();
  if (!ways.some(o => o.turns)) append(choices, 'strong', t('journeyStuck'));
  for (const way of ways) {
    const id = 'link-' + way.index + '-' + Number(way.rest);
    const b = button(choices, '', id, () => {
      if (run.advance(way.index, way.rest)) next();
    });
    append(b, 'strong', tr(destinations.find(o => o.id === way.id).title));
    append(b, 'span', t(way.rest ? 'restLink' : 'directLink') + ' / +' + (way.rest ? 3 : 1));
    if (way.turns) {
      if (route.chapters) {
        append(b, 'small', t(route.chapters[way.id]));
        if (way.block.leg.bonus) append(b, 'small', '✓ ' + t('dispatchYes'));
      }
      append(b, 'small', t('entryEnergy') + ' ' + way.block.initialEnergy);
      append(b, 'small', t('leastTime') + ' ' + way.turns);
    } else {
      b.disabled = true;
      append(b, 'small', t('cantGo'));
    }
  }

  function confirm(host, key, text, action) {
    const b = button(host, text, key, () => {
      if (b.dataset.confirm === 'yes') {
        action();
        next();
        return;
      }
      b.dataset.confirm = 'yes';
      b.textContent = t('journeyConfirm');
    });
    b.addEventListener('blur', () => {
      b.dataset.confirm = '';
      b.textContent = text;
    });
  }
}
