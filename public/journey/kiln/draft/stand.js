import { button, element, select } from '../../directory-controls.js';
import { outlook, projected, report } from './season.js';

const signed = value => value > 0 ? '+' + value : String(value);

function grid(parent, labels, caption) {
  const table = element('table', parent);
  element('caption', table, caption);
  const head = element('tr', element('thead', table));
  for (const label of labels) element('th', head, label).scope = 'col';
  const body = element('tbody', table);
  return (values, cut) => {
    const row = element('tr', body);
    if (cut) row.className = 'kc-cup-cut';
    values.forEach((value, i) => {
      const cell = element(i ? 'td' : 'th', row, String(value));
      if (!i) cell.scope = 'row';
    });
  };
}

export function ranking(parent, rows, words, preview = false) {
  const { team, t } = words;
  const add = grid(parent, [
    t('공방', 'Studio'), t('승점', 'Pts'), t('승/무/패', 'W/D/L'), t('득실', 'Diff'), t('득점', 'For'),
  ], preview ? t('가상 순위', 'Projected standings') : t('예선 순위', 'Qualifying table'));
  rows.forEach((entry, i) => {
    add([i + 1 + ' ' + team(entry.team), entry.points, [entry.wins, entry.draws, entry.losses].join('/'),
      signed(entry.margin), entry.total], i === 3 && rows.length > 4);
  });
}

export function scout(parent, snapshot, words, watch) {
  const { t, team, stage, duel } = words;
  const panel = element('details', parent, null, 'kc-scout');
  element('summary', panel, t('공방별 성적과 번호표 분석', 'Studio results and ticket analysis'));
  const choice = select(panel, snapshot.roster.map((role, i) => [String(i), team(i) + ' / ' + words.roles[role]]));
  choice.setAttribute('aria-label', t('분석할 공방', 'Studio to analyse'));
  const display = element('div', panel);
  function render() {
    display.replaceChildren();
    const id = choice.selectedIndex;
    const data = report(snapshot, id);
    const { wins, losses, ties, awards, games, tokens } = data;
    if (snapshot.next?.stage === 'league') {
      const range = outlook(snapshot.table, id);
      const text = range.safe ? t('4강 확보', 'Qualified') : range.out ? t('진출 불가', 'Eliminated') :
        t('순위 경쟁 중', 'Still in contention');
      element('p', display, text + t(' / 최대 승점 ', ' / Maximum points ') + range.max);
    }
    if (!games.length) {
      element('p', display, t('아직 마친 대국이 없습니다.', 'No completed matches yet.'));
      return;
    }
    element('strong', display, t('본선 포함 승/무/패 ', 'W/D/L including playoffs ') + [wins, ties, losses].join('/'));
    element('p', display, words.breakdown(awards));
    const rows = grid(display, [t('번호표', 'Ticket'), t('먼저 고른 횟수', 'First picks'), t('진열 득점', 'Placement points')],
      t('번호표별 누적 성과', 'Totals by ticket'));
    for (const token of tokens) rows([token.token, token.first, token.gain]);
    element('small', display, t('각 줄과 이웃 점수는 완성한 그릇을 고를 때 낸 번호표에 더합니다.',
      'Links and sets count toward the ticket used for the piece that completed them.'));
    const history = element('div', display, null, 'kc-cup-list');
    for (const game of games) {
      const row = snapshot.played[game.index];
      button(history, stage(row) + ' / ' + duel(row) + ' (' + signed(game.delta) + ')', () => watch(row));
    }
  }
  panel.ontoggle = () => { if (panel.open) render(); };
  choice.onchange = render;
}

export function forecast(parent, snapshot, words) {
  const { t, team } = words;
  const fixtures = snapshot.days.flat().slice(snapshot.played.length);
  if (!fixtures.length || fixtures.length > snapshot.roster.length) return;
  const panel = element('details', parent, null, 'kc-cup-forecast');
  element('summary', panel, t('마지막 두 경기일 순위 실험', 'Explore the last two matchdays'));
  element('p', panel, t('예상 점수를 넣어 4강 진출을 비교하세요. 빈 대국은 제외하고 실제 순위는 그대로 둡니다.',
    'Enter projected scores to compare qualifiers. Blank matches are skipped. Live standings stay unchanged.'));
  const fields = fixtures.map((pair, i) => {
    const row = element('div', panel);
    return pair.map(id => {
      const input = element('input', element('label', row, team(id)));
      input.type = 'number';
      input.min = '0';
      input.max = '72';
      input.placeholder = '0~72';
      input.setAttribute('aria-label', (i + 1) + ' / ' + team(id));
      input.oninput = render;
      return input;
    });
  });
  button(panel, t('가상 점수 지우기', 'Clear predictions'), () => {
    fields.flat().forEach(input => { input.value = ''; });
    render();
  });
  const display = element('div', panel);
  function render() {
    const values = fields.map(pair => pair.every(field => field.value === '' && !field.validity.badInput) ?
      null : pair.map(field => field.valueAsNumber));
    const table = projected(snapshot, values);
    display.replaceChildren();
    if (!table) {
      element('p', display, t('양쪽 모두 0부터 72 사이 정수로 채우세요.', 'Enter whole scores from 0 to 72 for both sides.'));
      return;
    }
    ranking(display, table, words, true);
  }
  render();
}
