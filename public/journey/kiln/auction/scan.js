import { element, button, select } from '../../directory-controls.js';
import { runner, explore, ordered } from './probes.js';

export function scanner(parent, words, original, signal, accept) {
  const { t, round, curator } = words;
  const panel = element('details', parent, null, 'kc-price-scan');
  element('summary', panel, t('이번 회차 다른 선택 찾기', 'Explore this round'));
  const type = select(panel, [
    ['single', t('한 작품씩 가능한 금액 전부', 'All legal bids on one lot at a time')],
    ['minimum', t('작품별 최소 낙찰가 조합', 'Combinations at winning thresholds')],
  ]);
  const explanation = element('small', panel);
  const search = button(panel, t('선택 비교 시작', 'Compare choices'), begin);
  const status = element('output', panel);
  const sort = select(panel, [
    ['rank', t('순위와 선두 상대와의 점수 차', 'Rank and margin against best rival')],
    ['score', t('전시 점수 높은 순', 'Highest exhibit score')],
    ['balance', t('잔여 예산 많은 순', 'Highest remaining budget')],
    ['impact', t('원본과 낙찰자가 많이 달라진 순', 'Most buyer changes from record')],
  ]);
  const result = element('div', panel, null, 'kc-scan-results');
  const pageSize = 5;
  const nav = element('div', panel, null, 'kc-tools');
  const previous = button(nav, t('앞 선택', 'Previous choices'), () => { page--; draw(); });
  const count = element('span', nav);
  const next = button(nav, t('뒤 선택', 'More choices'), () => { page++; draw(); });
  const blocked = element('details', panel);
  const bad = element('summary', blocked);
  const paged = element('div', blocked, null, 'kc-scan-results');
  const more = button(blocked, t('다음 예산 초과 사례', 'More over-budget cases'), () => {
    start = start + pageSize >= data.paused.length ? 0 : start + pageSize;
    showBlocked();
  });
  const job = runner(panel, signal);
  let branch, index, strategy, data, page, start;
  function clear() {
    job.cancel();
    result.replaceChildren();
    paged.replaceChildren();
    data = null;
    sort.hidden = blocked.hidden = nav.hidden = true;
    blocked.open = false;
    search.disabled = false;
    status.textContent = '';
    explanation.textContent = type.value === 'single' ?
      t('다른 두 금액은 유지합니다. 같은 금액은 제외하고 아래의 이후 회차 방침을 적용합니다.',
        'Keep the other two amounts unchanged. Skip unchanged bids and apply the selected future policy.') :
      t('각 작품을 포기하거나 최소 낙찰가로 입찰합니다. 차순위 가격제에서는 패한 입찰도 상대의 지출을 바꾸므로 모든 가능성을 다루지는 않습니다.',
        'Pass or bid the winning threshold on each lot. This is not exhaustive because losing bids can affect second prices.');
  }
  function begin() {
    clear();
    search.disabled = true;
    job.start(explore(original, branch, index, type.value, strategy), row => {
      status.textContent = t('비교 중 ', 'Comparing ') + row.done + ' / ' + row.count;
    }, rows => {
      data = rows;
      search.disabled = false;
      page = start = 0;
      sort.hidden = !data.rows.length;
      status.textContent = t('완주 가능한 선택 ', 'Feasible finishes ') + data.rows.length +
        t(' / 예산 조정 필요 ', ' / Budget repair needed ') + data.paused.length;
      blocked.hidden = !data.paused.length;
      bad.textContent = t('예산 초과 선택 보기 ', 'See budget overruns ') + data.paused.length;
      draw();
      showBlocked();
    }, clear);
  }
  function showBlocked() {
    paged.replaceChildren();
    for (const row of data.paused.slice(start, start + pageSize)) {
      const key = button(paged, row.row.join(' / '), () => accept(row.row, strategy));
      element('small', key, round(row.round) + t(' / 부족 ', ' / Short ') + row.short);
    }
    more.hidden = data.paused.length <= pageSize;
  }
  function draw() {
    result.replaceChildren();
    if (!data) return;
    const rows = ordered(data.rows, sort.value);
    const pages = Math.ceil(rows.length / pageSize);
    page = Math.max(0, Math.min(page, pages - 1));
    for (const trial of rows.slice(page * pageSize, (page + 1) * pageSize)) {
      const key = button(result, '', () => accept(trial.row, strategy));
      element('strong', key, trial.row.join(' / ') + '  →  #' + trial.player.rank);
      element('small', key, words.total(trial.player.total) + ' / ' + words.balance(trial.player.balance));
      element('small', key, trial.owners.map((i, j) => curator(original.book, i) + ' ' + trial.prices[j]).join(', '));
      element('small', key, t('상대 반응 회차 ', 'Rival responses ') + trial.reactions +
        t(' / 낙찰자 변경 ', ' / Buyer changes ') + trial.changes);
    }
    nav.hidden = pages <= 1;
    count.textContent = (page + 1) + ' / ' + pages;
    previous.disabled = !page;
    next.disabled = page + 1 >= pages;
  }
  sort.onchange = () => { page = 0; draw(); };
  type.onchange = clear;
  panel.ontoggle = () => { if (!panel.open) clear(); };
  return {
    update(current, focus, tail) {
      branch = current;
      index = focus;
      strategy = tail;
      clear();
    },
    cancel: job.cancel,
  };
}
