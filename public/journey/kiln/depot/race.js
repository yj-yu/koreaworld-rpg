import { element, button, select } from '../../directory-controls.js';
import { replay, arrows } from './floor.js';
import { paint } from './paint.js';
import { sections } from './pacing.js';

function track(board, row) {
  const { parts, saved, compact } = sections(board, row.path);
  const frames = [board.start];
  for (const letter of row.path) frames.push(replay(board, letter, frames.at(-1)));
  return { row, frames, parts, saved, compact };
}

export function sync(board, first, second, mode) {
  if (!['steps', 'pushes'].includes(mode)) return null;
  const pair = [first, second].map(row => track(board, row));
  const total = Math.max(...pair.map(run => mode === 'steps' ? run.frames.length - 1 : run.parts.length));
  function frame(i) {
    if (!Number.isInteger(i) || i < 0 || i > total) return null;
    return pair.map(run => {
      const state = mode === 'steps' ? run.frames[Math.min(i, run.frames.length - 1)] :
        i === 0 ? board.start : run.parts[Math.min(i, run.parts.length) - 1].after;
      const part = run.parts[state.pushes - 1];
      return {
        state, part: part?.after.moves === state.moves ? part : null,
        done: state.moves === run.frames.length - 1,
      };
    });
  }
  const fork = pair[0].parts.findIndex((part, i) => {
    const other = pair[1].parts[i];
    return !other || part.index !== other.index || part.direction !== other.direction;
  });
  return { frame, pair, total, fork };
}

export function race(parent, t, signal, label) {
  const panel = element('div', parent, null, 'kc-race');
  const heading = element('strong', panel);
  const mode = select(panel, [
    ['pushes', t('같은 밀기 횟수로 비교', 'Compare at equal pushes')],
    ['steps', t('같은 걸음 수로 비교', 'Compare at equal steps')],
  ]);
  const grids = element('div', panel, null, 'kc-race-grids');
  const lanes = [0, 1].map(() => {
    const block = element('div', grids);
    return {
      title: element('strong', block),
      map: element('canvas', block),
      score: element('small', block),
      action: element('span', block),
    };
  });
  const bar = element('input', panel);
  bar.type = 'range';
  bar.min = 0;
  bar.setAttribute('aria-label', t('비교할 시점', 'Comparison position'));
  const counter = element('output', panel);
  const controls = element('div', panel, null, 'kc-tools');
  const back = button(controls, '−1', () => seek(cursor - 1));
  const run = button(controls, '', toggle);
  const forward = button(controls, '+1', () => seek(cursor + 1));
  const mark = button(controls, t('첫 갈림점', 'First different push'), () => {
    const i = session.fork + 1;
    mode.value = 'pushes';
    setup(i);
  });
  const walk = element('div', panel, null, 'kc-race-walk');
  let board, rows, session, cursor, timer;
  function pause() {
    clearTimeout(timer);
    timer = null;
    run.textContent = t('나란히 재생', 'Play together');
  }
  function draw() {
    const states = session.frame(cursor);
    states.forEach(({ state, part, done }, i) => {
      const lane = lanes[i];
      paint(lane.map, board, state, { hint: part?.to });
      lane.score.textContent = t('밀기 ', 'Pushes ') + state.pushes + t(' / 걸음 ', ' / Steps ') + state.moves;
      lane.action.textContent = (part ? 'ABC'[part.index] + arrows[part.direction] : '') + (done ? ' ✓' : '');
    });
    counter.textContent = cursor + ' / ' + session.total;
    bar.value = cursor;
    back.disabled = !cursor;
    forward.disabled = cursor === session.total;
  }
  function seek(i) {
    pause();
    cursor = Math.min(Math.max(i, 0), session.total);
    draw();
  }
  function toggle() {
    if (timer) return pause();
    if (cursor === session.total) seek(0);
    run.textContent = t('나란히 정지', 'Pause comparison');
    function tick() {
      if (signal.aborted || panel.closest('[hidden], details:not([open])') || !panel.isConnected) return pause();
      cursor++;
      draw();
      if (cursor >= session.total) return pause();
      timer = setTimeout(tick, mode.value === 'steps' ? 320 : 700);
    }
    timer = setTimeout(tick, 250);
  }
  function setup(i = 0) {
    session = sync(board, rows[0], rows[1], mode.value);
    bar.max = session.total;
    mark.disabled = session.fork < 0;
    heading.textContent = session.fork < 0 ?
      t('상자를 미는 순서와 방향이 같습니다.', 'Both routes push the same crates in the same directions.') :
      t('처음 달라지는 밀기 번호 ', 'First different push ') + (session.fork + 1);
    walk.replaceChildren();
    session.pair.forEach((track, i) => {
      const name = label(rows[i]);
      lanes[i].title.textContent = name;
      lanes[i].map.setAttribute('aria-label', name);
      const item = element('div', walk);
      element('strong', item, name + t(' / 줄일 수 있는 걸음 ', ' / Steps to save ') + track.saved);
      const long = track.parts.filter(part => part.saved);
      if (!long.length) {
        element('p', item, t('각 밀기 사이를 가장 짧게 걸었습니다.', 'All walks between pushes are shortest.'));
        return;
      }
      element('small', item, t('상자를 미는 순서를 유지한 채 돌아간 구간을 선택하세요.',
        'Select a detour to inspect it without changing the push order.'));
      const entries = element('div', item, null, 'kc-tools');
      for (const part of long) {
        button(entries, '#' + part.after.pushes + ' −' + part.saved, () => {
          mode.value = 'steps';
          setup(part.before.moves);
        });
      }
    });
    seek(i);
  }
  bar.oninput = () => seek(bar.valueAsNumber);
  mode.onchange = () => setup();
  signal.addEventListener('abort', pause, { once: true });
  panel.hidden = true;
  return {
    open(plan, left, right) {
      board = plan.board;
      rows = [left, right];
      panel.hidden = false;
      setup();
    },
    close() { pause(); panel.hidden = true; },
  };
}
