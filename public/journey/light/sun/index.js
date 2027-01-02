import { el, button } from '../dom.js';
import { experiment, move } from '../shadow/mechanism.js';
import { code } from '../shadow/draw.js';
import { descriptions } from './meta.js';
import { sundial } from './dial.js';
import { shadeGarden } from './garden.js';
import { windowLight } from './window.js';
import { format, seasons, clock } from './solar.js';
import { charts } from './charts.js';
import { css } from './style.js';

export const models = [sundial, shadeGarden, windowLight];

const legends = [
  ['점과 같은 색의 고리를 맞춰요. 기록 문자를 눌러 그 시각의 위치를 자세히 볼 수 있어요.',
    'Match each dot to the ring of its color. Select a letter to inspect that observation.'],
  ['해는 햇빛, 초승달은 그늘이에요. 모든 시각에서 느낌표가 사라지면 완성돼요.',
    'Suns mean direct light and crescents mean shade. Clear the exclamation marks at every time.'],
  ['창은 왼쪽에 있어요. 계절 버튼으로 다른 시각의 타일도 확인하세요.',
    'The window is on the left. Select a season to check the tiles at each time.']
];

const lessons = [
  ['수직 막대 길이에 태양 고도의 코탄젠트를 곱하면 그림자 길이가 돼요. 첫 시각을 바꾸면 관측 간격을 유지하며 모든 시각이 바뀌어요. 화면은 가장 먼 점에 맞춰 자동 확대돼요.',
    'Shadow length is rod height times the cotangent of solar elevation. Changing the first reading shifts all times together. The view scales to the farthest mark.'],
  ['점선은 수평 차양이고 실선은 그늘 중심까지 이은 선이에요. 왼쪽 위가 원점이에요. 빛이 평행하므로 차양과 그늘의 크기는 같아요. 모서리에 걸쳐도 화분 중심이 가려지면 그늘로 쳐요.',
    'Dashed outlines show horizontal canopies. Lines lead to shadow centers. Measure from the top left. Parallel sunlight preserves canopy size. Coverage is sampled at planter centers, including edges.'],
  ['남향 창과 처마가 양옆으로 길게 이어진 단면이에요. 유리와 처마 사이를 통과한 빛만 타일 중심을 밝혀요. 테두리는 빛을 막아요. 바닥은 왼쪽에서 오른쪽, 벽은 아래에서 위로 세요. 타일 폭은 25cm예요.',
    'The south-facing window and eave extend sideways. Only rays clearing the frame and eave reach tile centers. Edges block light. Count 25 cm floor tiles left to right, then wall tiles bottom to top.']
];

export function mount({ root, level, mode, t, save, restore, notify, finish, tools }) {
  const model = models[mode](level);
  const game = experiment(model, mode, level, restore, save, finish);
  let focus = 0, hint = null, closed = false;
  const page = el(root, 'section', 'sun-lab');
  el(page, 'style', '', css);
  const head = el(page, 'div', 'sun-head');
  el(head, 'h3', '', t(model.title));
  const status = el(head, 'strong');
  el(page, 'p', 'sun-intro', t(descriptions[mode]));
  const grid = el(page, 'div', 'sun-layout');
  const view = el(grid, 'div', 'sun-stack');
  const tabs = el(view, 'div', 'sun-row');
  const size = [1, 49, 32][mode];
  const buttons = Array.from({ length: model.target.length / size }, (_, i) =>
    button(tabs, '', () => { focus = i; render(); }));
  const art = el(view, 'div', 'sun-art');
  const reading = el(view, 'strong');
  const check = el(view, 'p');
  const extra = el(view, 'small');
  const panel = el(grid, 'div', 'sun-stack sun-tools');
  el(panel, 'p', 'sun-note', t(model.note));
  el(panel, 'small', '', t(legends[mode]));
  const inputs = el(panel, 'div', 'sun-controls');
  function turn(i, dir) {
    if (closed || !game.turn(i, dir)) return;
    hint = null;
    render();
  }
  const dials = model.controls.map((control, i) => {
    const row = el(inputs, 'div', 'sun-control');
    el(row, 'span', '', t(control.name));
    const minus = button(row, '−', () => turn(i, -1));
    const number = el(row, 'strong');
    const plus = button(row, '+', () => turn(i, 1));
    return { row, number, minus, plus };
  });
  const edit = el(panel, 'div', 'sun-row');
  function history(method) {
    if (!closed && game[method]()) {
      hint = null;
      render();
    }
  }
  const undo = button(edit, t(['무르기', 'Undo']), () => history('undo'));
  const redo = button(edit, t(['다시 실행', 'Redo']), () => history('redo'));
  const reset = button(edit, t(['처음부터', 'Restart']), () => history('restart'));
  const hints = el(panel, 'div', 'sun-row');
  const ask = button(hints, t(['한 걸음 힌트', 'One hint']), () => {
    hint = game.hint();
    render();
  }, 'sun-hint');
  const follow = button(hints, t(['힌트 실행', 'Try hint']), () => step(hint), 'primary sun-follow');
  const message = el(panel, 'strong');
  message.setAttribute('role', 'status');
  const details = el(page, 'details');
  el(details, 'summary', '', t(['실험 원리와 가정', 'Model and assumptions']));
  el(details, 'p', '', t(lessons[mode]));
  el(details, 'p', '', t(['가상의 북위 38도 관측소예요. 남중을 12시로 놓고 태양 적위를 겨울 −21도, 춘분 0도, 여름 21도로 가정해요. 구름과 반사광은 생략해요.',
    'This fictional observatory is at 38° N. Local solar noon is 12:00. Assumed solar declinations are −21°, 0° and 21°. The model omits clouds and reflections.']));
  if (game.readOnly) notify(t(['이전 기록을 보존하기 위해 저장 없이 연습해요.', 'Practice only to preserve an unreadable draft.']));

  function caption(i, samples) {
    if (mode === 0) return code(i) + ' ' + clock(samples[i].hour);
    if (mode === 1) return clock(model.hours[i]);
    const [s, h] = model.periods[i];
    return t(seasons[s]) + ' ' + clock(h);
  }
  function render() {
    if (closed) return;
    const state = game.state;
    const result = game.view;
    const { count, total, matches, samples } = result;
    status.textContent = t(['일치', 'Matched']) + ' ' + count + '/' + total + ' / ' +
      t(['조작', 'Moves']) + ' ' + game.moves;
    buttons.forEach((tab, i) => {
      const miss = matches.slice(i * size, (i + 1) * size).filter(v => !v).length;
      tab.textContent = caption(i, samples) + (miss ? '  ! ' + miss : '  ✓');
      tab.setAttribute('aria-pressed', String(focus === i));
    });
    art.replaceChildren();
    const label = t(model.title) + ' ' + caption(focus, samples) + ' ' + status.textContent;
    const [line1, line2, line3] = charts[mode](art, model, result, focus, label, t);
    reading.textContent = line1;
    check.textContent = line2;
    extra.textContent = line3;
    dials.forEach(({ row, number, minus, plus }, i) => {
      const control = model.controls[i];
      number.textContent = format(control, state[i], t);
      row.classList.toggle('tip', hint?.index === i);
      for (const [node, dir] of [[minus, -1], [plus, 1]]) {
        const next = move(model.controls, state, i, dir);
        node.disabled = !next || game.finished;
        const after = next ? format(control, next[i], t) : number.textContent;
        node.setAttribute('aria-label', t(control.name) + ' / ' + number.textContent + ' → ' + after);
      }
    });
    undo.disabled = !game.undoable;
    redo.disabled = !game.redoable;
    reset.disabled = game.finished || (!game.moves && !game.redoable);
    ask.disabled = game.finished;
    follow.disabled = !hint;
    if (game.finished) {
      message.textContent = t(['모든 관측이 맞아요!', 'Every observation matches!']);
    } else if (hint) {
      const i = hint.index;
      message.textContent = t(model.controls[i].name) + ' → ' +
        format(model.controls[i], state[i] + hint.direction, t);
    } else {
      message.textContent = t(['최소 남은 조작', 'Fewest turns left']) + ' ' + game.hint().distance;
    }
  }
  function step(next) {
    if (closed || !next || game.finished) return false;
    const dial = dials[next.index];
    const hit = next.direction < 0 ? dial.minus : dial.plus;
    if (hit.disabled) return false;
    hit.click();
    return true;
  }
  render();
  tools.step = () => step(game.hint());
  return () => {
    closed = true;
    delete tools.step;
    game.close();
    page.remove();
  };
}
