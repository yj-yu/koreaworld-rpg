import { element, select, button } from '../../directory-controls.js';
import { portrait, shelf } from './porcelain.js';
import { signed } from './insights.js';

export function outcome(trial, t) {
  const place = trial.lead > 0 ? t('단독 1위', 'Outright first') :
    trial.lead === 0 ? t('공동 1위', 'Joint first') : t('등수 ', 'Rank ') + trial.rank;
  return place + ' / ' + trial.total + t('점', ' pts') + ' / ' + signed(trial.lead);
}

export function roundName(round, t) {
  return t('대국 차례 ', 'Round ') + (round + 1);
}

export function results(parent, t, words) {
  const block = element('section', parent, null, 'kc-alternate-board');
  const header = element('strong', block);
  const change = element('output', block);
  const plot = element('div', block, null, 'kc-alternate-bars');
  const footer = element('small', block);
  const details = element('details', block);
  element('summary', details, t('공방별 최종 점수와 순위', 'Final scores and positions'));
  const scores = element('div', details);

  return (plan, trial, round, jump) => {
    const { baseline, branch, changes } = trial;
    const seat = plan.seat;
    header.textContent = words.player(seat) + ' / ' + outcome(branch, t);
    change.textContent = t('실제 기록 ', 'Recorded ') + outcome(baseline, t) +
      t(' / 점수 변화 ', ' / Score change ') + signed(branch.total - baseline.total);
    const deltas = changes.map(row => row.gains[seat]);
    const max = Math.max(...deltas.map(Math.abs), 1);
    plot.replaceChildren();
    for (const [i, n] of deltas.entries()) {
      const tick = button(plot, '', () => jump(i));
      tick.setAttribute('aria-pressed', String(i === round));
      tick.setAttribute('aria-label', roundName(i, t) + ' / ' + signed(n));
      const stem = element('span', tick);
      const bar = element('span', stem);
      bar.className = n < 0 ? 'kc-negative' : 'kc-positive';
      bar.style.height = Math.abs(n) * 49 / max + '%';
      element('span', tick, String(i + 1));
      element('small', tick, signed(n));
    }
    footer.textContent = t('실제 기록 대비 차례별 누적 점수 차이입니다. 막대를 누르면 그 차례로 이동합니다.',
      'Cumulative score change from the original. Select a bar to inspect that round.');
    scores.replaceChildren();
    for (const row of branch.results) {
      const original = baseline.results.find(item => item.id === row.id);
      const card = element('article', scores, null, 'kc-card');
      element('strong', card, words.player(row.id) + ' / ' + original.total + ' → ' + row.total);
      element('p', card, t('등수 ', 'Rank ') + original.rank + ' → ' + row.rank);
      element('small', card, words.breakdown(row));
    }
  };
}

export function ripple(parent, t, words) {
  const section = element('details', parent, null, 'kc-ripple');
  element('summary', section, t('다음 차례까지 달라진 선택', 'How picks changed across rounds'));
  const label = element('small', section);
  const list = element('div', section, null, 'kc-ripple-list');
  return (trial, jump) => {
    list.replaceChildren();
    let count = 0;
    for (const row of trial.changes) {
      if (!row.reordered && !row.edited && !row.carried && !row.altered.length && !row.substituted.length) continue;
      const line = button(list, '', () => jump(row.round));
      count++;
      const actual = trial.baseline.days[row.round];
      const other = trial.branch.days[row.round];
      const tags = [];
      if (row.edited) tags.push(t('직접 변경', 'Edited'));
      if (row.reordered) tags.push(t('순서 변경', 'Reordered'));
      element('strong', line, [roundName(row.round, t), ...tags].join(' / '));
      for (const seat of row.altered) {
        element('small', line, words.player(seat) + ' / ' + words.piece(actual.picks[seat].piece) +
          ' → ' + words.piece(other.picks[seat].piece));
      }
      if (row.substituted.length) element('small', line,
        t('대체품을 받은 공방 ', 'Substitute pieces for ') + row.substituted.map(words.player).join(', '));
      if (row.carried) element('small', line, (row.round === 8 ? t('마지막 남은 그릇 ', 'Left over ') :
        t('다음 차례로 넘어간 그릇 ', 'Carried forward ')) + words.piece(actual.carry) + ' → ' + words.piece(other.carry));
    }
    label.textContent = count ? t('변화가 생긴 차례 ', 'Affected rounds ') + count + '/9' :
      t('모두 원래 선택과 같습니다.', 'All picks match the record.');
  };
}

export function compareShelves(parent, t, words, archive) {
  const section = element('details', parent, null, 'kc-split-shelves');
  element('summary', section, t('두 진열장 나란히 보기', 'Compare shelves'));
  const seats = select(section, archive.seats.map((_, seat) => [String(seat), words.player(seat)]));
  seats.setAttribute('aria-label', t('진열을 비교할 공방', 'Compare this studio'));
  const wrap = element('div', section, null, 'kc-shelf-pair');
  const notes = element('p', section);
  let trial, round, lastSeat;
  function draw() {
    if (!section.open || !trial) return;
    wrap.replaceChildren();
    const seat = seats.selectedIndex;
    const days = [trial.baseline.days[round], trial.branch.days[round]];
    const changed = days[0].boards[seat].flatMap((id, i) => id === days[1].boards[seat][i] ? [] : [i]);
    days.forEach((day, i) => {
      const side = element('div', wrap);
      element('strong', side, (i ? t('가상 대국 ', 'Trial ') : t('실제 기록 ', 'Recorded ')) + day.totals[seat]);
      shelf(side, day.boards[seat], archive.table.exhibit, words, null, changed);
      element('small', side, words.breakdown(day.picks[seat].score));
    });
    notes.textContent = roundName(round, t) + ' / ' + (changed.length ? changed.map(words.cell).join(', ') :
      t('같은 진열입니다.', 'Identical shelves.'));
  }
  seats.onchange = draw;
  section.ontoggle = draw;
  return (record, step, seat) => {
    if (lastSeat !== seat) seats.selectedIndex = seat;
    lastSeat = seat;
    trial = record;
    round = step;
    draw();
  };
}

export function procession(parent, words, t) {
  const line = element('div', parent, null, 'kc-pick-order');
  return day => {
    line.replaceChildren();
    for (const [i, id] of day.order.entries()) {
      const entry = day.picks[id];
      const card = element('div', line);
      portrait(card, entry.piece, words.piece(entry.piece));
      const text = element('div', card);
      element('strong', text, (i + 1) + '. ' + words.player(id) + t(' / 번호표 ', ' / Ticket ') + day.bids[id]);
      element('small', text, words.piece(entry.piece) + ' → ' + words.cell(entry.cell) + ' / +' + entry.delta);
      if (entry.substituted) element('small', text, t('대체 전 희망 그릇 ', 'Requested ') + words.piece(entry.wish), 'kc-lost');
    }
  };
}
