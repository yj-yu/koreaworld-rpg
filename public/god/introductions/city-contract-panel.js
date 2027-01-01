import { criteria, findContracts, nextContract, metrics, fits } from './city-contracts.js';
import { formatClock } from './city-calendar.js';

const pageSize = 8;

export function createBoard(rows) {
  const distinct = values => [...new Set(values)].sort((a, b) => a - b);
  return {
    query: criteria(), open: false, active: null, page: 0,
    targets: distinct(rows.map(r => r.target)),
    starts: distinct(rows.flatMap(r => r.missions.map(m => m.start))),
    lengths: distinct(rows.map(r => r.length)),
  };
}

function labels(tr) {
  return {
    end: tr('종료 시각', 'Finish by'), used: tr('승차권', 'Tickets'),
    gap: tr('도착 차이', 'Arrival gap'), walk: tr('도보 합계', 'Total walk'),
    new: tr('미시작', 'New'), playing: tr('진행 중', 'In progress'),
    met: tr('조건 달성', 'Goal met'), retry: tr('기록 갱신 필요', 'Try again'),
    any: tr('전체', 'Any'), index: tr('도전 번호', 'Challenge number'),
  };
}

function unit(tr, key, value) {
  if (key === 'end') return formatClock(value);
  if (key === 'gap') return value + tr('분', ' min');
  if (key === 'walk') return value + ' m';
  return value + tr('장', ' tickets');
}

export function contractSummary(ui, root, shelf, view, resume) {
  const { add, tr, action } = ui;
  const { board, index } = shelf;
  const active = board.active;
  if (!active) return;
  const names = labels(tr);
  const panel = add(root, 'article');
  const limits = active.limits;
  const keys = metrics.filter(k => limits[k] != null);
  const won = view.score && fits(view.score, limits);
  add(panel, 'strong', view.score ? won ? names.met : names.retry : tr('맞춤 합류 도전', 'Custom meetup'));
  for (const key of keys) {
    const row = names[key] + ' ≤ ' + unit(tr, key, limits[key]);
    const current = view.score ? ' / ' + unit(tr, key, view.score[key]) : '';
    add(panel, 'div', row + current, view.score && view.score[key] <= limits[key] ? 'ok' : '');
  }
  if (keys.length) add(panel, 'small', tr('힌트는 모든 조건을 지킵니다. 마지막으로 조건을 달성한 경로 한 개를 별도로 기억합니다.',
    'Hints respect all limits. The latest qualifying route is saved separately.'));
  action(panel, 'returnBoard', tr('검색 결과로', 'Back to results'), () => {
    board.open = true;
  });
  if (won) {
    const { matches } = findContracts(shelf, active);
    const next = nextContract(matches, index);
    if (next !== null) action(panel, 'contractNext', tr('다음 미달성 도전', 'Next unmet goal'), () => resume(next, active));
  }
  action(panel, 'clearContract', tr('일반 합류로', 'Regular meetup'), () => resume(index, null));
}

export function contractPanel(ui, shelf, describe, resume) {
  const { main, add, tr, select, action } = ui;
  const { board, rows } = shelf;
  const { query } = board;
  const names = labels(tr);
  const form = add(main, 'article');
  add(form, 'strong', tr('약속 찾기', 'Find a meetup'));
  add(form, 'p', tr('한 경로에서 모든 조건을 지킬 수 있는 약속만 표시합니다. 두 팀이 함께 쓰는 한도입니다.',
    'Every listed meetup has a route that meets all limits at once. Both teams share the allowance.'));
  const criteriaRow = add(form, 'nav');
  function field(root, key, title, values, model, label) {
    const wrap = add(root, 'label');
    add(wrap, 'small', title);
    select(wrap, 'contract-' + key, title, values.map(label), values.indexOf(model[key]), i => {
      model[key] = values[i];
      board.page = 0;
    });
  }
  for (const [key, ids, title] of [
    ['target', board.targets, tr('만날 시민', 'Host')],
    ['start', board.starts, tr('한 팀의 출발 시민', 'Either start')],
    ['length', board.lengths, tr('총 소개 횟수', 'Total introductions')],
  ]) {
    field(criteriaRow, key, title, [null, ...ids], query, id => id === null ? names.any :
      key === 'length' ? String(id) : describe(id));
  }
  const filters = add(form, 'nav');
  const values = {
    end: [660, 720, 780, 840, 900, 960, 1020, 1080, 1140],
    used: [0, 1, 2],
    gap: [0, 5, 10, 15, 30, 60, 90, 120, 180],
    walk: [0, 1000, 3000, 5000, 10000, 15000, 20000, 30000, 40000],
  };
  for (const key of metrics) {
    if (query.limits[key] == null) query.limits[key] = null;
    const options = new Set(values[key]);
    if (query.limits[key] != null) options.add(query.limits[key]);
    field(filters, key, names[key], [null, ...[...options].sort((a, b) => a - b)], query.limits,
      v => v === null ? names.any : '≤ ' + unit(tr, key, v));
  }
  const controls = add(form, 'nav');
  const { matches, totals, relax, candidates } = findContracts(shelf, query);
  field(controls, 'status', tr('진행 상태', 'Progress'), ['any', 'new', 'playing', 'met', 'retry'], query,
    k => names[k] + (k === 'any' ? '' : ' (' + totals[k] + ')'));
  field(controls, 'sort', tr('오름차순', 'Sort ascending'), ['index', ...metrics], query, key => names[key]);
  action(controls, 'resetBoard', tr('조건 초기화', 'Reset filters'), () => {
    board.query = criteria();
    board.page = 0;
  });
  const report = add(main, 'strong', tr('가능한 약속 ', 'Feasible meetups ') + matches.length + ' / ' + candidates);
  report.dataset.key = 'contractCount';
  report.setAttribute('role', 'status');
  if (!matches.length) {
    const suggests = Object.entries(relax);
    add(main, 'p', suggests.length ? tr('다른 조건은 유지하고 한 가지만 바꿔 보세요.',
      'Keep the other limits and change one value.') :
      tr('시민, 진행 상태 또는 여러 조건을 바꿔 보세요.', 'Try a different citizen, progress filter or combination of limits.'));
    for (const [key, value] of suggests) {
      action(main, 'relax-' + key, names[key] + ' ≤ ' + unit(tr, key, value), () => {
        query.limits[key] = value;
        board.page = 0;
      });
    }
    return;
  }
  const pages = Math.ceil(matches.length / pageSize);
  board.page = Math.min(board.page, pages - 1);
  const pager = add(main, 'nav');
  const offset = board.page * pageSize;
  action(pager, 'contractPrev', tr('이전', 'Previous'), () => board.page--, !board.page);
  add(pager, 'strong', (board.page + 1) + ' / ' + pages);
  action(pager, 'contractMore', tr('다음', 'Next'), () => board.page++, board.page + 1 === pages);
  for (const [i, { index, best, stage }] of matches.slice(offset, offset + pageSize).entries()) {
    const pair = rows[index];
    const card = add(main, 'article');
    add(card, 'strong', (index + 1) + '. ' + describe(pair.target) + ' / ' + names[stage]);
    add(card, 'div', pair.missions.map(m => describe(m.start) + ' (' + m.length + ')').join(' + '));
    add(card, 'small', tr('가능한 기록 ', 'One feasible result ') +
      metrics.map(k => names[k] + ' ' + unit(tr, k, best[k])).join(' / '));
    action(card, 'pickContract' + i, stage === 'new' ? tr('도전하기', 'Start') : tr('이어하기', 'Resume'),
      () => resume(index, structuredClone(query)));
  }
}
