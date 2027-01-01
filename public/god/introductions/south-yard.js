import {
  docks, layout, interact, reach, newCart, cartReplay, roll, route, receipt, finished, maxActions,
} from './south-docks.js';

export function yard(town, second, replay = null) {
  const board = layout(town, second);
  return { board, par: route(board, newCart(board)).length, replay, history: [''], index: 0 };
}

const tips = {
  gone: ['이미 옮긴 짐입니다.', 'Already collected.'],
  full: ['두 개까지만 실을 수 있어요.', 'The cart holds two loads.'],
  buried: ['맨 위 짐부터 내려 주세요.', 'Unload the top item first.'],
  missing: ['같은 글자의 짐을 가져오세요.', 'Bring the matching load.'],
  done: ['이곳은 배송 완료!', 'Delivery complete here.'],
  floor: ['짐이나 도착지를 누르세요.', 'Tap a load or destination.'],
  load: ['싣기', 'Load'], drop: ['내리기', 'Unload'],
};

export function drawYard({ tr, add, main, signal, action }, run, close, accept) {
  const { board, replay, par } = run;
  const [ko, en, parcel, item] = docks[board.town];
  const title = tr(ko, en) + ' / ' + tr(parcel, item);
  const bar = add(main, 'nav');
  action(bar, 'southLeaveYard', tr('여행으로', 'Back to trip'), close);
  add(bar, 'strong', title + (board.second ? tr(' 반송', ' returns') : ''));
  const info = add(main, 'details');
  add(info, 'summary', tr('작업 방법과 수당', 'Controls and bonus'));
  add(info, 'p', tr('같은 글자의 짐을 목적지에 배달하세요. 두 개를 실으면 위쪽 짐부터 내리고 좁은 길(≋)을 지날 수 없습니다.',
    'Match loads to their letters. With two on board, unload the top one first and avoid narrow lanes (≋).'));
  add(info, 'p', tr('칸을 누르면 이동합니다. 방향키로 한 칸씩 움직이고 스페이스로 짐을 옮길 수 있습니다. 이동과 상하차는 각각 한 수입니다.',
    'Tap a tile to move, or use arrows and Space on the board. Each step, pickup or delivery counts as one move.'));
  add(info, 'small', tr('최단 경로 +₩1,200 / 다섯 수 이내 초과 +₩900 / 그 외 +₩600. 정산 전에는 돈과 시간이 그대로입니다.',
    'Shortest +₩1,200 / up to five extra moves +₩900 / otherwise +₩600. No pay or time changes before settlement.'));
  const status = add(main, 'p');
  status.setAttribute('role', 'status');
  status.dataset.key = 'yardStatus';
  const grid = add(main, 'div');
  grid.tabIndex = 0;
  grid.dataset.key = 'yardGrid';
  grid.setAttribute('role', 'group');
  grid.setAttribute('aria-label', title + tr(' 방향키 이동, 스페이스 상하차', ' arrows move, Space handles cargo'));
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(6,1fr);gap:3px;max-width:354px;margin:6px auto;scroll-margin-top:80px';
  let state, paths, timer, index = 0, autoplay = false;
  const notice = add(main, 'small');
  notice.setAttribute('aria-live', 'polite');
  const commands = add(main, 'nav');
  const button = (key, label, click) => {
    const b = add(commands, 'button', label);
    b.dataset.key = 'yard' + key;
    b.type = 'button';
    b.onclick = click;
    return b;
  };
  const history = () => replay ? replay.slice(0, index) : run.history[run.index];
  function move(path) {
    if (replay || !path || finished(board, state)) return;
    const next = history() + path;
    if (next.length > maxActions) {
      notice.textContent = tr('160수 한도입니다. 되돌리거나 다시 시작하세요.', '160 moves reached. Undo or restart.');
      return;
    }
    if (!cartReplay(board, next)) return;
    run.history.splice(run.index + 1, Infinity, next);
    run.index++;
    paint();
  }
  const tiles = Array.from(board.tiles, (c, pos) => {
    if (c === '#') {
      const wall = add(grid, 'span');
      wall.style.cssText = 'background:repeating-linear-gradient(135deg,#334950 0 4px,#233a40 4px 8px);border-radius:6px';
      return null;
    }
    const b = add(grid, 'button');
    b.type = 'button';
    b.dataset.key = 'yardCell' + pos;
    b.style.cssText = 'padding:0;aspect-ratio:1;min-height:36px;line-height:1;font-weight:bold;font-size:16px';
    b.onclick = () => {
      if (pos === state.pos) move('X');
      else if (paths.has(pos)) move(paths.get(pos));
      else notice.textContent = tr('좁은 길은 짐을 하나만 실어야 지나갑니다.', 'Only one load fits through a narrow lane.');
    };
    return b;
  });
  const arrows = { ArrowUp: 'U', ArrowRight: 'R', ArrowDown: 'D', ArrowLeft: 'L', ' ': 'X' };
  grid.onkeydown = e => {
    if (replay || e.altKey || e.ctrlKey || e.metaKey || !Object.hasOwn(arrows, e.key)) return;
    e.preventDefault();
    if (roll(board, state, arrows[e.key])) move(arrows[e.key]);
  };
  let undo, redo, lift, guide, restart, settle, scrub, play;
  const stop = () => {
    clearTimeout(timer);
    autoplay = false;
    if (play) play.textContent = tr('재생', 'Play');
  };
  if (replay) {
    scrub = add(main, 'input');
    scrub.dataset.key = 'yardScrub';
    scrub.type = 'range';
    scrub.min = 0;
    scrub.max = replay.length;
    scrub.style.width = '100%';
    scrub.setAttribute('aria-label', tr('이동 기록', 'Move history'));
    scrub.oninput = () => { stop(); index = Number(scrub.value); paint(); };
    signal.addEventListener('abort', stop, { once: true });
    function advance() {
      if (!autoplay || signal.aborted) return;
      index++;
      paint();
      if (index === replay.length) stop();
      else timer = setTimeout(advance, 360);
    }
    play = button('Play', tr('재생', 'Play'), () => {
      if (autoplay) return stop();
      if (index === replay.length) index = 0;
      autoplay = true;
      play.textContent = tr('멈춤', 'Pause');
      advance();
    });
  } else {
    lift = button('Lift', '', () => move('X'));
    undo = button('Undo', tr('되돌리기', 'Undo'), () => { run.index--; paint(); });
    redo = button('Redo', tr('다시', 'Redo'), () => { run.index++; paint(); });
    guide = button('Guide', tr('다음 목적지', 'Hint'), () => {
      const path = route(board, state);
      if (!path) {
        notice.textContent = tr('두 짐이 막혔습니다. 되돌려 주세요.', 'No way through. Undo a pickup.');
        return;
      }
      const leg = path.slice(0, path.indexOf('X'));
      const dest = cartReplay(board, history() + leg);
      if (!dest) {
        notice.textContent = tr('남은 수가 부족합니다. 되돌려 주세요.', 'Not enough moves. Undo a turn.');
        return;
      }
      const pos = dest.pos;
      tiles[pos].style.boxShadow = 'inset 0 0 0 4px #ffb242';
      notice.textContent = tr(...tips[interact(board, dest)]) + ' ' + board.tiles[pos].toUpperCase() +
        ' / ' + tr('남은 최소 ', 'At least ') + path.length;
    });
    restart = button('Reset', tr('초기화', 'Restart'), () => {
      run.index = 0;
      run.history = [''];
      paint();
    });
    settle = action(main, 'southSettle', '', () => accept(history()));
    settle.className = 'go';
  }

  function paint() {
    const code = history();
    state = cartReplay(board, code);
    const complete = finished(board, state);
    paths = reach(board, state);
    const { stack, delivered } = state;
    status.textContent = tr('짐 ', 'Cart ') + ([...stack].join(' ↑ ') || '-') +
      tr(' / 완료 ', ' / Done ') + delivered.length + '/' + board.goods.length +
      tr(' / 현재 ', ' / Moves ') + code.length + tr(' / 최단 ', ' / Par ') + par;
    tiles.forEach((b, i) => {
      if (!b) return;
      const tile = board.tiles[i], letter = tile.toUpperCase();
      const drop = tile !== letter;
      const empty = delivered.includes(letter) || !drop && stack.includes(letter);
      const cargo = board.goods.includes(letter) && !empty;
      const here = state.pos === i;
      const icon = cargo ? (drop ? '↓' : '↑') + letter : tile === ':' ? '≋' : empty ? '✓' : '';
      b.textContent = here ? '●' + icon : icon;
      b.style.background = here ? '#9fedcb' : cargo ? drop ? '#27516a' : '#805129' : '#203a43';
      b.style.color = here ? '#102126' : '#fff6df';
      b.style.boxShadow = '';
      b.disabled = !!replay || complete;
      b.setAttribute('aria-label', (here ? tr('현재 위치 ', 'Here ') : '') +
        (cargo ? tr(...tips[drop ? 'drop' : 'load']) + ' ' + letter : tile === ':' ?
          tr('좁은 길', 'Narrow lane') : tr('통로', 'Aisle')) +
        ' (' + (Math.floor(i / board.width) + 1) + ', ' + (i % board.width + 1) + ')');
    });
    const task = interact(board, state);
    notice.textContent = complete ? tr('모든 짐 배송 완료!', 'All delivered!') :
      tr('↑ 짐 / ↓ 도착지 / ≋ 한 짐만', '↑ Load / ↓ Drop / ≋ One only') + '   ' + tr(...tips[task]);
    if (replay) { scrub.value = index; return; }
    undo.disabled = run.index === 0;
    redo.disabled = run.index === run.history.length - 1;
    restart.disabled = run.history.length === 1;
    lift.disabled = !['load', 'drop'].includes(task) || complete;
    lift.textContent = task === 'drop' ? tr('내리기', 'Unload') : tr('싣기', 'Load');
    guide.disabled = complete;
    settle.hidden = !complete;
    settle.disabled = !complete;
    if (complete) {
      const bonus = receipt(board, code).bonus;
      settle.textContent = tr('근무 정산 / 수당 ', 'Finish shift / bonus ') + '+₩' + bonus;
    }
  }
  paint();
}
