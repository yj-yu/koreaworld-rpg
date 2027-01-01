import { element, button, select } from '../../directory-controls.js';
import { candidates, claims } from './variations.js';
import { outcome, roundName } from './comparison.js';

export function scans(parent, t, words, archive, accept) {
  const panel = element('details', parent, null, 'kc-swap-scan');
  element('summary', panel, t('한 번 바꿔 얻는 결과', 'One-change trials'));
  element('p', panel, t('현재 차례와 다른 차례의 번호표나 진열 칸을 맞바꾸거나, 지금 고를 수 있는 그릇 하나를 바꿉니다. 등수, 상대 최고점과의 차이, 내 점수 순으로 정렬합니다.',
    'Swap one ticket or cell with another round, or pick a different available piece. Ranked by position, margin over the best rival and own score.'));
  const targets = element('div', panel, null, 'kc-taken');
  const labels = {
    all: t('모든 변경', 'All changes'), tickets: t('번호표 맞교환', 'Exchange tickets'),
    cells: t('진열 칸 맞교환', 'Exchange cells'), pieces: t('그릇 변경', 'Replace piece'),
  };
  const filter = select(panel, Object.entries(labels));
  filter.setAttribute('aria-label', t('비교할 변경 선택', 'Filter trials'));
  const progress = element('output', panel);
  const list = element('div', panel, null, 'kc-swap-list');
  let active, job, trials, count;
  function stop() {
    if (job) cancelAnimationFrame(job.id);
    job = null;
  }
  function show() {
    list.replaceChildren();
    if (!trials) return;
    const visible = trials.filter(row => filter.value === 'all' || row.field === filter.value);
    progress.textContent = t('비교한 선택 ', 'Choices compared ') + visible.length + '/' + trials.length;
    const { plan, round } = active;
    for (const row of visible) {
      const key = button(list, '', () => accept(row.next));
      const description = row.field === 'pieces' ? words.piece(row.value) :
        roundName(round, t) + ' ↔ ' + roundName(row.value, t);
      element('strong', key, labels[row.field] + ' / ' + description);
      if (row.field !== 'pieces') {
        const text = value => row.field === 'cells' ? words.cell(value) : String(value);
        element('small', key, text(plan[row.field][round]) + ' → ' + text(plan[row.field][row.value]));
      }
      element('span', key, outcome(row, t));
      if (row.fallbacks) element('small', key, t('전체 대체 선택 ', 'Substitutions across all seats ') + row.fallbacks);
    }
  }
  function present(rows) {
    targets.replaceChildren();
    if (!rows.length) return;
    element('strong', targets, t('선점된 그릇을 가져오려면', 'Claiming a piece taken earlier'));
    element('small', targets, t('희망품을 바꾸고 번호표를 한 번 교환합니다. 각 그릇을 얻는 방법 중 성적이 가장 좋은 선택입니다.',
      'Change the requested piece and swap two tickets. These are the best outcomes that secure each piece.'));
    for (const row of rows) {
      const best = row.options[0];
      if (!best) {
        element('p', targets, words.piece(row.piece) + t(' / 교환 한 번으로 불가', ' / Unreachable in one swap'));
        continue;
      }
      const key = button(targets, '', () => accept(best.next));
      element('strong', key, words.piece(row.piece));
      element('small', key, roundName(active.round, t) + ' ↔ ' + roundName(best.swap, t));
      element('small', key, outcome(best, t));
    }
  }
  function* explore(plan, round) {
    const changes = yield* candidates(archive, plan, round);
    const takeovers = yield* claims(archive, plan, round);
    return { changes, takeovers };
  }
  function refresh() {
    stop();
    if (!active || !panel.open) return;
    if (trials) return show();
    count = 0;
    const worker = explore(active.plan, active.round);
    const token = {};
    function step() {
      if (job !== token || !panel.open || !panel.isConnected) return;
      const start = performance.now();
      let entry;
      do {
        entry = worker.next();
        count++;
      } while (!entry.done && performance.now() - start < 6);
      if (entry.done) {
        job = null;
        trials = entry.value.changes;
        present(entry.value.takeovers);
        show();
      } else {
        progress.textContent = t('계산 중인 선택 ', 'Testing alternative ') + count;
        token.id = requestAnimationFrame(step);
      }
    }
    job = token;
    token.id = requestAnimationFrame(step);
  }
  filter.onchange = show;
  panel.ontoggle = refresh;
  return {
    load(plan, round) {
      active = { plan, round };
      trials = null;
      targets.replaceChildren();
      progress.textContent = '';
      list.replaceChildren();
      refresh();
    },
    stop,
  };
}
