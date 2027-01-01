import { compareWalks, facts, objectives, openPostcard, postcard } from './challenge.js';

function field(host, ui) {
  const text = ui.append(host, 'textarea');
  text.rows = 2;
  text.maxLength = 110;
  text.spellcheck = false;
  text.autocapitalize = 'characters';
  text.setAttribute('aria-label', ui.t('raceCode'));
  return text;
}

export function lobby(parent, active, start, ui) {
  const { t, tr, append, button, section } = ui;
  const box = append(parent, 'details', '', 'ac-postcard');
  const title = append(box, 'summary', t('raceIntro'));
  title.dataset.cat = 'challenge';
  box.open = !!active;
  if (active) {
    const b = button(box, t('raceReturn') + ' / ' + tr(active.block.title), 'raceReturn', () => start(active));
    b.className = 'ac-primary';
  }
  append(box, 'p', t('raceHelp'));
  const text = field(box, ui);
  text.dataset.cat = 'guest-code';
  const result = section(box, 'guest-info');
  result.setAttribute('role', 'status');
  text.oninput = () => result.replaceChildren();
  button(box, t('raceOpen'), 'raceOpen', () => {
    result.replaceChildren();
    const offer = openPostcard(text.value);
    if (!offer) {
      append(result, 'strong', t('raceBad'));
      return;
    }
    const metric = facts(offer.steps.at(-1))[offer.goal];
    append(result, 'strong', tr(offer.block.title));
    append(result, 'p', t(offer.goal) + ' / ' + t('raceTarget') + ' ' + metric);
    append(result, 'small', t('raceExplain'));
    const same = offer.code === active?.code;
    const label = !active ? 'raceStart' : same ? 'raceReturn' : 'raceNew';
    const b = button(result, t(label), 'accept-race', () => start(same ? active : offer));
    b.className = 'ac-primary';
    b.focus();
  });
  append(box, 'small', t('racePrivate'));
  return title;
}

export function sendWalk(host, game, layout, goal, ui) {
  const { t, append, button, section } = ui;
  const finished = game.state.result === 'home';
  const keys = finished ? game.history : game.record;
  if (!keys) return;
  const box = append(host, 'details', '', 'ac-postcard');
  const title = goal ? 'raceReply' : finished ? 'raceShare' : 'raceShareBest';
  append(box, 'summary', t(title)).dataset.cat = 'invite';
  // Custom layouts run a full route check before encoding. Never do
  // that work during ordinary movement, animation or scrubbing.
  box.ontoggle = () => {
    if (!box.open || box.childElementCount !== 1) return;
    append(box, 'p', t('raceInvite'));
    const row = section(box, 'row');
    const label = append(row, 'label', t('raceGoal'));
    const select = append(label, 'select');
    select.dataset.cat = 'race-goal';
    for (const objective of objectives) append(select, 'option', t(objective)).value = objective;
    select.value = goal ?? objectives[0];
    append(box, 'small', t('raceExplain'));
    const text = field(box, ui);
    text.dataset.cat = 'my-code';
    text.readOnly = true;
    const note = append(box, 'p');
    note.setAttribute('role', 'status');
    const copy = button(box, t('copyPlan'), 'copy-race', async () => {
      const value = text.value;
      let result;
      try {
        await navigator.clipboard.writeText(value);
        result = 'copySuccess';
      } catch {
        result = 'copyManually';
      }
      if (!box.isConnected || value !== text.value) return;
      if (result === 'copyManually') text.select();
      note.textContent = t(result);
    });
    function refresh() {
      text.value = postcard(game.block, keys, select.value, layout) ?? '';
      copy.disabled = !text.value;
      note.textContent = text.value ? '' : t('raceBad');
    }
    select.onchange = refresh;
    refresh();
  };
}

export function raceProgress(host, game, challenge, review, ui) {
  const { t, append, button, section } = ui;
  const stats = compareWalks(challenge, game.history);
  const box = section(host, 'race-status');
  append(box, 'strong', t(challenge.goal));
  const metric = challenge.goal;
  const line = section(box, 'row');
  append(line, 'span', t('raceMine') + ' ' + stats.me[metric]);
  append(line, 'span', t('raceOther') + ' ' + stats.them[metric]);
  if (stats.complete) {
    append(box, 'b', t(stats.outcome) + ' / ' + t('raceUnit') + ' ' + Math.abs(stats.delta));
    button(box, t('raceSide'), 'raceSide', review).className = 'ac-primary';
  } else append(box, 'small', t('raceRemaining'));
}
