import { button, element } from '../../directory-controls.js';
import { arrows } from './floor.js';
import { navigator } from './routes.js';
import { stages } from './levels.js';

export function coach(parent, t, game, signal, point, act) {
  const panel = element('div', parent, null, 'kc-depot-guide');
  const tools = element('div', panel, null, 'kc-tools');
  const advice = button(tools, t('짐꾼의 조언', 'Porter tip'), () => {
    cancel();
    info.textContent = t(...stages[game.index].advice);
  });
  const hint = button(tools, t('최소 경로 찾기', 'Find fewest pushes'), start);
  const follow = button(tools, t('추천대로 한 번 밀기', 'Make suggested push'), () => {
    if (choice) act(choice.path);
  });
  const info = element('output', panel);
  let job, choice, board, solver;
  function cancel() {
    if (job) cancelAnimationFrame(job.id);
    job = choice = null;
    follow.hidden = true;
    hint.disabled = game.complete;
    point(null);
  }
  function start() {
    cancel();
    hint.disabled = true;
    const token = {};
    job = token;
    const worker = solver.plan(game.state);
    function run() {
      if (token !== job || signal.aborted) return;
      if (!panel.isConnected || panel.closest('[hidden]')) {
        cancel();
        info.textContent = '';
        return;
      }
      const startTime = performance.now();
      let step;
      do {
        step = worker.next();
      } while (!step.done && performance.now() - startTime < 6);
      if (!step.done) {
        info.textContent = t('검토한 배치 ', 'Positions checked ') + step.value;
        token.id = requestAnimationFrame(run);
        return;
      }
      const plan = step.value;
      job = null;
      hint.disabled = false;
      if (plan.exhausted) {
        info.textContent = t('탐색 한도에 닿았습니다. 앞선 밀기를 다시 살펴보세요.',
          'Search limit reached. Review your earlier pushes.');
      } else if (plan.blocked) {
        info.textContent = t('현재 배치에서는 완주할 수 없습니다. 이전 밀기를 무르세요.',
          'No route remains. Undo a previous push.');
      } else if (plan.first) {
        choice = plan.first;
        follow.hidden = false;
        info.textContent = t('남은 최소 밀기 ', 'Minimum pushes left ') + plan.pushes +
          ' / ' + 'ABC'[choice.box] + ' ' + arrows[choice.direction];
        point(choice);
      }
    }
    token.id = requestAnimationFrame(run);
  }
  signal.addEventListener('abort', cancel, { once: true });
  return () => {
    if (game.board !== board) {
      board = game.board;
      solver = navigator(board);
    }
    cancel();
    const stuck = solver.trapped(game.state);
    advice.disabled = game.complete;
    info.textContent = stuck < 0 ? '' : 'ABC'[stuck] + t(' 상자가 출고대로 갈 수 없습니다. 한 수 무르세요.',
      ' cannot reach its dock. Undo a move.');
  };
}
