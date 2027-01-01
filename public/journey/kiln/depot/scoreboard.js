import { element, button, select } from '../../directory-controls.js';
import { readTicket, ticket, entrant } from './rally.js';
import { race } from './race.js';
import { fastest } from './pacing.js';

export function scoreboard(parent, t, league, signal, load) {
  const panel = element('details', parent, null, 'kc-shipping kc-rally-scores');
  element('summary', panel, t('출고 대결과 경로 비교', 'Route challenge and comparison'));
  element('p', panel, t('이 기기에서만 순위를 매깁니다. 같은 날짜와 난이도의 완주 코드 세 개까지 받을 수 있습니다. 창고를 바꾸면 받은 기록은 지워집니다.',
    'Rank locally against up to three finish codes from the same date and tier. Changing warehouses clears guest runs.'));
  const selectRank = select(panel, [
    ['pushes', t('밀기 우선, 동률이면 걸음', 'Fewest pushes, then steps')],
    ['steps', t('걸음 우선, 동률이면 밀기', 'Fewest steps, then pushes')],
  ]);
  const output = element('textarea', panel);
  output.readOnly = true;
  output.setAttribute('aria-label', t('내 완주 코드', 'My finish code'));
  output.placeholder = t('완주 후 이곳에서 기록을 복사하세요.', 'Finish to copy your record here.');
  const input = element('textarea', panel);
  input.maxLength = 1524;
  input.setAttribute('aria-label', t('도전자의 완주 코드', 'Challenger finish code'));
  const tools = element('div', panel, null, 'kc-tools');
  const labels = {
    invalid: t('완주할 수 있는 코드인지 확인하세요.', 'Check that this code reaches the finish.'),
    different: t('날짜 또는 난이도가 다릅니다.', 'The date or tier differs.'),
    duplicate: t('이미 받은 경로입니다.', 'This route is already here.'),
    full: t('세 명까지 초대할 수 있습니다.', 'Three guest slots are already filled.'),
    accepted: t('완주를 검증해 추가했습니다.', 'Finish verified and added.'),
  };
  const info = element('output', panel);
  button(tools, t('대결에 추가', 'Add challenger'), () => {
    const status = league.invite(input.value.trim());
    info.textContent = labels[status];
    other.hidden = status !== 'different';
    if (status === 'accepted') {
      input.value = '';
      update();
    }
  });
  const other = button(panel, t('해당 창고로 이동해 대결', 'Go to this challenge'), () => {
    const code = input.value.trim();
    const data = readTicket(code);
    if (!data) {
      info.textContent = labels.invalid;
      return;
    }
    load(data.game.day, data.game.tier);
    info.textContent = labels[league.invite(code)];
    input.value = '';
    other.hidden = true;
    update();
  });
  other.hidden = true;
  const clear = button(tools, t('도전자 비우기', 'Clear challengers'), () => {
    league.clearGuests();
    info.textContent = '';
    update();
  });
  const rows = element('div', panel, null, 'kc-rally-ranks');
  const compare = element('div', panel, null, 'kc-tools');
  const left = select(compare, [['0', t('첫 기록', 'First run')]]);
  const right = select(compare, [['1', t('둘째 기록', 'Second run')]]);
  const watch = button(compare, t('두 기록 비교', 'Compare two runs'), () => {
    cancel();
    const ranking = league.ranking(selectRank.value);
    if (left.value === right.value) return;
    replay.open(league.game, ranking[left.selectedIndex], ranking[right.selectedIndex]);
  });
  const hint = button(panel, t('내 기록과 최적 경로 비교', 'Compare my run with an optimal route'), analyse);
  const status = element('output', panel);
  const label = record => record.title ?? (record.place === 0 ? t('내 기록', 'My run') : t('도전자 ', 'Guest ') + record.place);
  const replay = race(panel, t, signal, label);
  let job, active;
  function cancel() {
    if (job) cancelAnimationFrame(job.id);
    job = null;
    hint.disabled = false;
    status.textContent = '';
  }
  function analyse() {
    cancel();
    replay.close();
    const priority = selectRank.value;
    const token = {};
    const { board } = league.game;
    const search = fastest(board, board.start, priority);
    job = token;
    hint.disabled = true;
    function tick() {
      if (job !== token || signal.aborted) return;
      if (!panel.open || panel.closest('[hidden]') || !panel.isConnected) return cancel();
      const time = performance.now();
      let step;
      do step = search.next(); while (!step.done && performance.now() - time < 6);
      if (!step.done) {
        status.textContent = t('검토한 배치 ', 'Positions checked ') + step.value;
        token.id = requestAnimationFrame(tick);
        return;
      }
      cancel();
      const target = entrant(league.game, step.value.path);
      if (!target) {
        status.textContent = t('탐색 한도에 닿아 최적 경로를 확인하지 못했습니다.',
          'Search limit reached before an optimum could be verified.');
        return;
      }
      status.textContent = t('최적 기록 / 밀기 ', 'Optimal / pushes ') + target.pushes + t(' / 걸음 ', ' / Steps ') + target.moves;
      replay.open(league.game, { ...league.best[priority], place: 0 }, {
        ...target, title: priority === 'steps' ? t('최소 걸음', 'Fewest steps') : t('최소 밀기', 'Fewest pushes'),
      });
    }
    token.id = requestAnimationFrame(tick);
  }
  function update() {
    cancel();
    replay.close();
    if (active !== league.game) {
      active = league.game;
      info.textContent = input.value = '';
      other.hidden = true;
    }
    const priority = selectRank.value;
    const own = league.best[priority];
    const ranking = league.ranking(priority);
    clear.disabled = !league.guestCount;
    output.value = own ? ticket(league.game, own.path) : '';
    hint.hidden = !own;
    rows.replaceChildren();
    left.replaceChildren();
    right.replaceChildren();
    ranking.forEach((run, i) => {
      const row = element('div', rows);
      element('strong', row, '#' + run.rank + ' ' + label(run));
      element('span', row, t('밀기 ', 'Pushes ') + run.pushes + t(' / 걸음 ', ' / Steps ') + run.moves);
      for (const picker of [left, right]) element('option', picker, label(run)).value = i;
    });
    compare.hidden = ranking.length < 2;
    right.selectedIndex = 1;
    watch.disabled = ranking.length < 2;
  }
  left.onchange = right.onchange = () => {
    cancel();
    replay.close();
    watch.disabled = left.value === right.value;
  };
  selectRank.onchange = update;
  signal.addEventListener('abort', cancel, { once: true });
  return update;
}
