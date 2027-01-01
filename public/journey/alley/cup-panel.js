import { reportPanel } from './cup-report.js';
import { teams, record, standings, nextSeat, finish } from './street-cup.js';
import { outing } from './notebook.js';
import { picker, setup } from './cup-setup.js';
import { exchange } from './cup-exchange.js';

function scoreboard(host, cup, ui) {
  const { t, append, section } = ui;
  const { results, completed, final } = standings(cup);
  const panel = section(host, 'cup-results');
  append(panel, 'strong', t('cupCounted') + ' ' + completed + ' / ' + cup.rounds.length);
  if (final) {
    const top = results.filter(r => r.rank === 1).map(r => t(teams[r.team]));
    append(panel, 'h3', t('cupWinner') + ' / ' + top.join(', '));
  }
  const table = append(panel, 'table', '', 'ac-cup-table');
  append(table, 'caption', t('cupStandings'));
  const titles = append(append(table, 'thead'), 'tr');
  for (const key of ['cupRank', 'cupTeam', 'cupPlayed', 'cupRecord', 'cupPoints']) {
    const cell = append(titles, 'th');
    cell.scope = 'col';
    const short = { cupRank: '#', cupRecord: t('cupWDL'), cupPoints: t('cupPointsShort') }[key];
    if (!short) cell.textContent = t(key);
    else {
      append(cell, 'span', t(key), 'ac-full-title');
      append(cell, 'span', short, 'ac-brief-title');
      cell.setAttribute('aria-label', t(key));
    }
  }
  const body = append(table, 'tbody');
  for (const result of results) {
    const row = append(body, 'tr');
    if (final && result.rank === 1) row.className = 'ac-winner';
    append(row, 'td', completed ? result.rank : '-');
    append(row, 'th', t(teams[result.team])).scope = 'row';
    append(row, 'td', result.played);
    append(row, 'td', [result.wins, result.draws, result.losses].join('/'));
    append(row, 'td', result.points);
  }
  append(panel, 'p', t('cupRules'));
}

export function cupPanel(host, ui, start) {
  const { t, tr, append, button, section } = ui;
  let cup, round = 0, team = 0, message = '';
  const running = new Map();
  function replace(next, keepSessions = false) {
    if (!keepSessions) {
      running.clear();
      round = team = 0;
    }
    cup = next;
    const open = nextSeat(cup, round);
    if (open) ({ round, team } = open);
    message = '';
    render('cup-round');
  }
  function choose(r, seat) {
    round = r;
    team = seat;
    message = '';
    render('cup-start');
  }
  function play() {
    const row = cup.rounds[round];
    const key = round + '/' + team;
    const game = running.get(key) ?? outing(row.block);
    running.set(key, game);
    start({
      game, goal: row.goal, team: teams[team],
      submit() {
        message = finish(cup, round, team, game);
        if (message === 'cupRecorded' || message === 'cupKept') running.delete(key);
      },
    });
  }
  function receive(card) {
    const take = append(card, 'details');
    append(take, 'summary', t('cupReceive')).dataset.cat = 'cup-receive';
    const field = append(take, 'textarea');
    field.rows = 2;
    field.maxLength = 110;
    field.setAttribute('aria-label', t('raceCode'));
    field.dataset.cat = 'cup-paw';
    const note = append(take, 'div');
    note.setAttribute('role', 'status');
    button(take, t('cupPost'), 'cup-store', () => {
      const status = record(cup, round, team, field.value);
      if (status !== 'cupRecorded') {
        note.textContent = t(status);
        return;
      }
      message = status;
      render('cup-round');
    });
  }
  function eventCard(board) {
    const row = cup.rounds[round];
    const card = section(board, 'cup-event');
    const fields = section(card, 'row');
    const rounds = cup.rounds.map((r, i) => [i, (i + 1) + ' / ' + tr(r.block.title)]);
    picker(fields, t('cupRound'), 'cup-round', rounds, round, value => choose(Number(value), team), ui);
    picker(fields, t('cupChoose'), 'cup-team', teams.slice(0, cup.count).map((name, i) => [i, t(name)]),
      team, value => choose(round, Number(value)), ui);
    append(card, 'strong', t(row.goal));
    const entry = row.entries[team];
    append(card, 'p', t(teams[team]) + ' / ' + (entry ? entry.stats[row.goal] : t('cupPending')));
    const commands = section(card, 'row');
    const key = round + '/' + team;
    const inProgress = running.has(key);
    button(commands, t(inProgress ? 'cupResume' : entry ? 'cupRetry' : 'cupStart'), 'cup-start', play).className = 'ac-primary';
    const next = nextSeat(cup, round);
    if (next && (next.round !== round || next.team !== team)) {
      button(commands, t('cupNext') + ' / ' + t(teams[next.team]), 'cup-next', () => choose(next.round, next.team));
    }
    receive(card);
    append(card, 'small', t('raceExplain'));
    const notice = append(card, 'strong', message ? t(message) : '');
    notice.setAttribute('role', 'status');
  }
  function results() {
    append(host, 'h3', t('cupResults'));
    const grid = section(host, 'cup-rounds');
    for (const [r, row] of cup.rounds.entries()) {
      const card = section(grid, 'cup-panel');
      append(card, 'strong', (r + 1) + '. ' + tr(row.block.title));
      append(card, 'p', t(row.goal));
      for (const [i, entry] of row.entries.entries()) {
        const b = button(card, '', 'seat-' + r + '-' + i, () => choose(r, i));
        b.setAttribute('aria-pressed', String(round === r && team === i));
        append(b, 'span', t(teams[i]));
        append(b, 'b', entry ? entry.stats[row.goal] : '-');
      }
    }
  }
  function render(focus) {
    host.replaceChildren();
    append(host, 'p', t('cupIntro'));
    if (cup) {
      const board = section(host, 'cup-board');
      eventCard(board);
      scoreboard(board, cup, ui);
      reportPanel(host, cup, team, ui);
      results();
    }
    setup(host, cup, replace, ui);
    exchange(host, cup, replace, ui);
    append(host, 'p', t('cupLocal'));
    if (focus) host.querySelector('[data-cat="' + focus + '"]')?.focus();
  }
  return { render };
}
