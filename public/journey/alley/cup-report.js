import { firstDifference } from './footprints.js';
import { standings, teams } from './street-cup.js';
import { picker } from './cup-setup.js';

export function headToHead(cup, me, rival) {
  if (me === rival || ![me, rival].every(i => Number.isInteger(i) && i >= 0 && i < cup.count)) return null;
  const score = { wins: 0, draws: 0, losses: 0, rounds: [] };
  for (const [index, row] of cup.rounds.entries()) {
    const mine = row.entries[me], theirs = row.entries[rival];
    if (!mine || !theirs) continue;
    const a = mine.stats[row.goal], b = theirs.stats[row.goal];
    if (a < b) score.wins++;
    else if (a === b) score.draws++;
    else score.losses++;
    const fork = firstDifference(mine.keys, theirs.keys);
    score.rounds.push({
      index, a, b, gap: Math.abs(a - b), fork: fork === null ? null : fork + 1,
      counted: row.entries.every(Boolean),
    });
  }
  return score;
}

// Running totals follow schedule order, independent of submission order.
// A round not yet scored is a gap, not a zero awarded to a team.
export function progressByEvent(cup) {
  const { results } = standings(cup);
  const totals = Array(cup.count).fill(0);
  const checkpoints = [];
  for (const i of cup.rounds.keys()) {
    if (results[0].rounds[i] === null) continue;
    for (const result of results) totals[result.team] += result.rounds[i];
    const values = totals.map((points, team) => ({
      points, team, rank: 1 + totals.filter(value => value > points).length,
    }));
    checkpoints.push({ index: i, values });
  }
  return checkpoints;
}

export function reportPanel(parent, cup, initial, ui) {
  const { t, tr, append, section } = ui;
  const panel = append(parent, 'details', '', 'ac-cup-panel');
  append(panel, 'summary', t('cupSummary')).dataset.cat = 'cup-report';
  const controls = section(panel, 'row');
  const body = section(panel, 'cup-comparison');
  body.setAttribute('aria-live', 'polite');
  const checkpoints = progressByEvent(cup);
  let me = initial, rival = (initial + 1) % cup.count;
  const options = teams.slice(0, cup.count).map((name, i) => [i, t(name)]);
  const a = picker(controls, t('cupFocus'), 'report-team', options, me, value => {
    if (Number(value) === rival) rival = me;
    me = Number(value);
    render();
  }, ui);
  const b = picker(controls, t('cupRival'), 'report-rival', options, rival, value => {
    if (Number(value) === me) me = rival;
    rival = Number(value);
    render();
  }, ui);
  function render() {
    a.value = String(me);
    b.value = String(rival);
    body.replaceChildren();
    const score = headToHead(cup, me, rival);
    append(body, 'strong', t('cupCompare') + ' / ' + t(teams[me]) + ' / ' + t('cupRecord') + ' ' +
      [score.wins, score.draws, score.losses].join(' / '));
    if (!score.rounds.length) append(body, 'p', t('cupNoResult'));
    const cards = section(body, 'cup-rounds');
    for (const result of score.rounds) {
      const row = cup.rounds[result.index];
      const card = section(cards, 'cup-panel');
      append(card, 'b', tr(row.block.title) + ' / ' + t(row.goal));
      const bars = section(card, 'cup-bars');
      for (const [team, value] of [[me, result.a], [rival, result.b]]) {
        const line = append(bars, 'div', t(teams[team]) + ' / ' + value);
        const bar = append(line, 'span');
        bar.style.width = value / Math.max(1, result.a, result.b) * 100 + '%';
      }
      const lead = result.gap ? t('cupLead') + ' / ' + t(teams[result.a < result.b ? me : rival]) : t('cupEven');
      append(card, 'div', lead + ' / ' + t('raceUnit') + ' ' + result.gap);
      append(card, 'small', result.fork === null ? t('raceMatches') : t('cupTrail') + ' ' + result.fork);
      if (!result.counted) append(card, 'p', t('cupUnscored'));
    }
    append(body, 'h3', t('cupMomentum'));
    if (!checkpoints.length) append(body, 'p', t('cupUnranked'));
    for (const { index, values } of checkpoints) {
      const row = section(body, 'cup-momentum');
      append(row, 'b', (index + 1) + '. ' + tr(cup.rounds[index].block.title));
      for (const seat of [me, rival]) {
        const { rank, points } = values[seat];
        append(row, 'span', t(teams[seat]) + ' / ' + t('cupRank') + ' ' + rank + ' / ' + t('cupPoints') + ' ' + points);
      }
    }
  }
  render();
}
