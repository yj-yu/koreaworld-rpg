import { comparisonFrames, facts } from './challenge.js';

export function splitReview(live, offer, ui) {
  const { t, label, append, button, section } = ui;
  const { block } = live;
  const { frames, groups, fork } = comparisonFrames(block, live.history, offer.keys);
  function action(step, ended) {
    if (ended) return t('raceEnd');
    if (!step.event) return t('raceStartPoint');
    const pad = block.byId.get(step.event.key);
    return pad ? label(pad) : t(step.event.key);
  }
  function positions(track) {
    if (!['currentWalk', 'raceOther'].includes(track.selection)) return null;
    const frame = frames[track.cursor];
    return { mine: frame.left.state.at, other: frame.right.state.at };
  }
  function render(parent, track, seek) {
    const box = section(parent, 'race-compare');
    const source = track.selection === 'raceOther' ? 'raceOther' : 'currentWalk';
    function jump(turn) {
      let lane = source;
      if (turn > live.history.length) lane = 'raceOther';
      if (turn > offer.keys.length) lane = 'currentWalk';
      seek(turn, lane);
    }
    const i = Math.min(track.cursor, frames.length - 1);
    const current = frames[i];
    append(box, 'strong', t('raceSteps') + ' / ' + i);
    const columns = section(box, 'race-columns');
    for (const [name, step, ended] of [['raceMine', current.left, current.leftDone], ['raceOther', current.right, current.rightDone]]) {
      const cell = section(columns, 'race-runner');
      append(cell, 'b', t(name));
      append(cell, 'span', action(step, ended));
      append(cell, 'small', label(block.byId.get(step.state.at)) + ' / ' + t('energy') + ' ' + step.state.energy);
      if (block.kitten) append(cell, 'small', t('kitten') + ' / ' + label(block.byId.get(step.state.kitten)));
      append(cell, 'small', t(offer.goal) + ' ' + facts(step)[offer.goal]);
    }
    append(box, 'p', t(current.kind));
    append(box, 'small', t('racePin'));
    if (fork === null) append(box, 'small', t('raceMatches'));
    else button(box, t('fork') + ' / ' + (fork + 1), 'guest-fork', () => jump(fork + 1));
    const nav = section(box, 'row');
    const group = groups.findIndex(g => g.start <= i && g.end >= i);
    button(nav, t('racePrevious'), 'guest-prev', () => jump(groups[group - 1].start)).disabled = group === 0;
    button(nav, t('raceNext'), 'guest-next', () => jump(groups[group + 1].start)).disabled = group === groups.length - 1;
    const lanes = section(box, 'race-steps');
    for (const part of groups) {
      const interval = part.start === part.end ? String(part.start) : part.start + '-' + part.end;
      const b = button(lanes, interval + ' / ' + t(part.kind), 'guest-step-' + part.start, () => jump(part.start));
      if (part === groups[group]) b.setAttribute('aria-current', 'step');
    }
    const selected = lanes.querySelector('[aria-current]');
    if (selected) lanes.scrollLeft = selected.offsetLeft - (lanes.clientWidth - selected.offsetWidth) / 2;
  }
  return { render, positions };
}
