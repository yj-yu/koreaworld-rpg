import { button, element } from '../../directory-controls.js';
import { examine } from './lines.js';

export function keyboard(board, buttons, width) {
  board.onkeydown = event => {
    const i = buttons.indexOf(event.target);
    if (i < 0) return;
    const x = i % width;
    const y = Math.floor(i / width);
    const next = {
      ArrowLeft: x ? i - 1 : i,
      ArrowRight: x < width - 1 ? i + 1 : i,
      ArrowUp: y ? i - width : i,
      ArrowDown: y < width - 1 ? i + width : i,
      Home: i - x, End: i - x + width - 1,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    buttons[next].focus();
  };
}

export function cellName(i, width, t) {
  const y = Math.floor(i / width) + 1;
  const x = i % width + 1;
  return t(y + '행 ' + x + '열', 'Row ' + y + ', column ' + x);
}

function stripeName(line, t) {
  const n = line.index + 1;
  return line.vertical ? t(n + '열', 'Column ' + n) : t(n + '행', 'Row ' + n);
}

export function grid(root, t, done) {
  const tools = css => element('div', root, null, 'kc-tools ' + css);
  element('p', root, t('숫자는 한 줄에서 연달아 칠할 칸 수입니다. 덩어리 사이는 한 칸 이상 비우세요. 금색 ◆는 새겨진 단서입니다.',
    'Numbers give consecutive runs of paint. Leave a gap between runs. Gold diamonds are fixed clues.'), 'kc-brief');
  const brushes = tools('kc-brush');
  const tips = [t('지우기', 'Erase'), t('칠하기', 'Paint'), t('비우기', 'Cross')];
  const pens = [1, 2, 0].map(i => button(brushes, tips[i], () => choose(i)));
  const zoom = button(brushes, t('확대', 'Zoom'), () => {
    const large = frame.classList.toggle('kc-magnified');
    zoom.setAttribute('aria-pressed', String(large));
    zoom.textContent = large ? t('맞춤', 'Fit') : t('확대', 'Zoom');
  });
  zoom.setAttribute('aria-pressed', 'false');
  const frame = element('div', root, null, 'kc-scroll');
  const board = element('div', frame, null, 'kc-squares');
  const summary = element('div', root, null, 'kc-status');
  summary.setAttribute('role', 'status');
  const actions = tools('kc-inlay-tools');
  const undo = button(actions, t('뒤로', 'Undo'), () => { game.undo(); draw(); });
  const redo = button(actions, t('다시', 'Redo'), () => { game.redo(); draw(); });
  const reset = button(actions, t('초기화', 'Reset'), () => { game.reset(); draw(); });
  const tip = button(actions, t('단서 읽기', 'Explain'), () => draw(game.explain()));
  const notice = element('div', root, null, 'kc-logic');
  notice.setAttribute('role', 'status');
  const use = button(root, t('이 단서 적용', 'Apply deduction'), () => {
    if (game.apply(step)) draw();
  });
  use.className = 'kc-apply';
  let game, brush, step, buttons, labels;
  function choose(id) {
    brush = [0, 1, -1][id];
    pens.forEach((key, i) => key.setAttribute('aria-pressed', String([1, 2, 0][i] === id)));
  }
  function open(next) {
    game = next;
    choose(1);
    const { width, lines } = game.plan;
    board.replaceChildren();
    frame.scrollTo(0, 0);
    board.style.setProperty('--squares', width);
    labels = lines.map(line => {
      const text = line.clues.join(line.vertical ? '\n' : ' ') || '0';
      const el = element('span', board, text, line.vertical ? 'kc-vertical' : 'kc-horizontal');
      el.style.gridColumn = line.vertical ? line.index + 2 : 1;
      el.style.gridRow = line.vertical ? 1 : line.index + 2;
      return el;
    });
    buttons = game.cells.map((_, i) => {
      const key = button(board, '', () => {
        if (game.mark([i], game.cells[i] === brush ? 0 : brush)) draw();
      });
      key.style.gridColumn = i % width + 2;
      key.style.gridRow = Math.floor(i / width) + 2;
      key.setAttribute('aria-disabled', String(!!game.plan.start[i]));
      return key;
    });
    keyboard(board, buttons, width);
    draw();
  }

  function draw(suggestion) {
    step = suggestion;
    const { width, start } = game.plan;
    const cells = game.cells;
    const { conflict, readings, complete } = examine(game.plan, cells);
    let marked = [];
    notice.textContent = '';
    if (step?.type === 'erase') {
      marked = [step.id];
      notice.textContent = cellName(step.id, width, t) +
        t(' 표시가 다른 단서와 충돌합니다. 이 칸을 지워 보세요.',
          ' conflicts with the clues. Erase this mark.');
    } else if (step?.type === 'line') {
      marked = step.forced.map(([i]) => i);
      const list = wanted => step.forced.filter(([, v]) => v === wanted)
        .map(([i]) => step.line.ids.indexOf(i) + 1).join(', ') || '-';
      notice.textContent = stripeName(step.line, t) +
        t(' / 가능한 배치 ', ' / Possible layouts ') + step.count +
        t(' / 공통으로 칠할 자리 ', ' / Always paint ') + list(1) +
        t(' / 비울 자리 ', ' / Always cross ') + list(-1);
    }
    use.hidden = !marked.length;
    for (const [i, el] of labels.entries()) {
      const reading = readings[i];
      el.classList.toggle('kc-clash', !reading.count);
      el.classList.toggle('kc-matched', reading.satisfied);
      el.classList.toggle('kc-suggested', reading.line === step?.line);
    }
    buttons.forEach((key, i) => {
      const v = cells[i];
      key.classList.toggle('kc-ink', v === 1);
      key.classList.toggle('kc-suggested', marked.includes(i));
      key.textContent = start[i] ? '◆' : v === -1 ? '×' : '';
      const state = start[i] ? t('고정', 'fixed') : v === 0 ? t('미정', 'unknown') :
        v === 1 ? t('칠함', 'painted') : t('빈칸 표시', 'Mark empty');
      const across = readings[Math.floor(i / width)].line.clues.join(', ') || '0';
      const down = readings[width + i % width].line.clues.join(', ') || '0';
      key.setAttribute('aria-label', cellName(i, width, t) + ' / ' + state +
        t(' / 가로 ', ' / Across ') + across + t(' / 세로 ', ' / Down ') + down);
    });
    undo.disabled = !game.undoable;
    redo.disabled = !game.redoable;
    reset.disabled = cells.every((v, i) => v === start[i]);
    tip.disabled = complete;
    summary.textContent = complete ? t('벽화 완성', 'Tile complete') :
      conflict ? stripeName(conflict.line, t) + t(' 단서와 맞지 않습니다.', ' conflicts with your marks.') :
        t('맞춘 줄 ', 'Matching lines ') + readings.filter(r => r.satisfied).length + '/' + readings.length;
    done(complete, cells);
  }
  return open;
}
