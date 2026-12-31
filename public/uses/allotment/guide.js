import { button, element, openDirectory, tr } from '../../journey/directory-controls.js';
import { routes, crops } from './seasons.js';
import { notebook, movesOf } from './book.js';
import { start, advance, preview, report, replay } from './harvest.js';
import { guide, journal, totals, turnLine, afterLine, bedControl } from './pages.js';

export function openGarden({ z, active, signal }) {
  if (signal.aborted || !active()) return;
  const view = openDirectory('allotment-year', '두 이랑 텃밭', '');
  if (!view) return;
  const { dialog, status, controller } = view;
  const panel = element('section', dialog);
  dialog.translate = false;
  const book = notebook();
  const close = () => dialog.close();
  signal.addEventListener('abort', close, { once:true, signal:controller.signal });

  let saved = true;
  function live(node) {
    if (!dialog.open || !dialog.contains(node)) return false;
    if (!active() || signal.aborted) {
      close();
      return false;
    }
    return true;
  }

  function action(parent, label, run) {
    const b = button(parent, tr(label), () => { if (live(b)) run(); });
    return b;
  }

  function heading(line) {
    panel.replaceChildren();
    dialog.scrollTop = 0;
    status.textContent = line;
    status.tabIndex = -1;
    status.focus({ preventScroll:true });
    if (!saved) element('small', panel, tr('지금은 창을 닫으면 연습 기록이 사라져요.'));
  }

  function choose() {
    const { best, current } = book.progress();
    heading(tr('부탁을 마친 횟수') + ' ' + Object.keys(best).length + ' / ' + routes.length);
    element('small', panel, tr('이곳의 위도에 맞춘 농사 연습이에요. 날씨와 수확량은 게임 설정이고 실제 밭은 바뀌지 않아요.'));
    if (current) {
      const { game, z:origin } = current;
      const bar = element('div', panel, null, 'md-actions');
      action(bar, '이어서 가꾸기', () => play(game, origin));
      element('small', panel, tr(game.route.title) + ' / ' + game.turn + ' / ' + game.days.length);
    }
    for (const [i, route] of routes.entries()) {
      const card = element('article', panel);
      element('strong', card, (i + 1) + '. ' + tr(route.title));
      element('p', card, tr(route.request));
      const rows = route.pair.map(path => path.split('+').map(k => tr(crops[k].name)).join(' → '));
      element('small', card, rows.join(' / '));
      if (best[route.id]) {
        const n = best[route.id];
        element('small', card, [
          tr('최고 기록'), tr('꾸러미') + ' ' + Math.floor(n / 100),
          tr('자재') + ' ' + Math.floor(n / 10) % 10, tr('물통') + ' ' + n % 10,
        ].join(' / '));
      }
      const row = element('div', card, null, 'md-actions');
      const b = action(row, '밭으로 가기', () => {
        if (current) return confirm(route, choose);
        commit(start(route,z), z);
      });
      b.setAttribute('aria-label', tr('밭으로 가기') + ' / ' + tr(route.title));
    }
  }

  function confirm(route, back) {
    heading(tr(route.title));
    element('p', panel, tr('진행 중인 연습을 지우고 새로 시작할까요? 최고 기록은 남아요.'));
    const bar = element('div', panel, null, 'md-actions');
    action(bar, '돌아가기', back);
    action(bar, '새로 시작', () => commit(start(route,z), z));
  }

  function commit(game, origin) {
    if (!game) return;
    const record = report(game).rank > (book.progress().best[game.route.id] || 0);
    saved = book.record(game, origin);
    play(game, origin, record);
  }

  function play(game, origin, record = false) {
    const { route, turn, days } = game;
    const { done, won } = report(game);
    if (done) {
      heading(won ? tr('약속한 수확을 마쳤어요!') : tr('부탁받은 수량에 못 미쳤어요.'));
      element('strong', panel, tr(route.title));
      if (record) element('p', panel, tr('이 밭의 최고 기록을 세웠어요.'));
      element('p', panel, tr(route.tip));
      const bar = element('div', panel, null, 'md-actions');
      const next = routes[routes.indexOf(route) + 1];
      action(bar, '다시 가꾸기', () => commit(start(route, origin), origin));
      if (won && next) action(bar, '다음 부탁', () => commit(start(next,z), z));
      action(bar, '부탁 목록', choose);
      totals(panel, game);
      journal(panel, game);
      return;
    }

    heading(tr(route.title) + ' / ' + (turn + 1) + ' / ' + days.length);
    element('strong', panel, turnLine(game));
    element('small', panel, tr(route.request));
    if (turn && days[turn - 1].harvest) {
      element('p', panel, tr('첫 수확을 마쳤어요. 시설을 남겨 두고 다음 작물을 심었어요.'));
    }
    guide(panel, game);
    const controls = [0,1].map(i => bedControl(panel,game,i,update));
    const values = () => controls.map(c => c.field.value);
    const line = element('output', element('p',panel));
    line.setAttribute('aria-live','polite');
    const bar = element('div',panel,null,'md-actions');
    if (turn) action(bar, '한 차례 되돌리기', () => {
      commit(replay(route, origin, movesOf(game).slice(0,-1)), origin);
    });
    const run = action(bar, days[turn].harvest ? '작업하고 수확' : '작업 마치기',
      () => commit(advance(game, values()), origin));
    function update() {
      if (!live(line)) return;
      const result = preview(game,values());
      run.disabled = !result || !!result.error;
      line.textContent = afterLine(result);
      controls.forEach(c => c.show(result));
    }
    update();
    element('small',panel,tr(route.tip));
    const links = element('div',panel,null,'md-actions');
    action(links, '부탁 목록', choose);
    action(links, '처음부터 가꾸기', () => confirm(route, () => play(game,origin)));
    totals(panel, game);
    journal(panel, game);
  }

  choose();
  return dialog;
}
