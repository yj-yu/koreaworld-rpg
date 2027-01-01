import { wrappingTable } from './bojagi/table.js';
import { button, element } from '../directory-controls.js';
import { stroke, suggestion } from './wheel.js';
import { impact, imprint, pigments, patterns, steps } from './ornament.js';
import { controls, fire } from './firing.js';
import { grade } from './pottery.js';

const signed = n => n > 0 ? '+' + n : String(n);
export function wheel(root, t, act) {
  const main = element('div', root, null, 'kc-wheel');
  element('p', main, t('한 층에서 바로 위나 아래로 흙 한 칸을 옮겨 목표에 맞추세요. 위가 그릇 입구입니다.',
    'Move one measure up or down to match the outline. The rim is at the top.'));
  const chart = element('div', main);
  const rows = Array.from({ length: 7 }, (_, i) => {
    const row = element('div', chart, null, 'kc-course');
    const number = element('span', row, i + 1);
    number.title = t('층', 'Band');
    const track = element('div', row, null, 'kc-track');
    const outline = element('span', track);
    const clay = element('i', track);
    const counter = element('span', row);
    const controls = [1, -1].map(dir => {
      const key = button(row, dir === 1 ? '↑' : '↓', () => act('stroke', { from: i, to: i + dir }));
      const name = t((i + 1) + '층 흙을 ', 'Band ' + (i + 1) + ' ') +
        (dir === 1 ? t('위로', 'up') : t('아래로', 'down'));
      key.setAttribute('aria-label', name);
      return key;
    });
    return { outline, clay, counter, controls };
  });
  const hint = element('p', main);
  hint.setAttribute('role', 'status');
  let next;
  button(main, t('다음 한 수', 'Next stroke'), () => {
    hint.textContent = t('흙 한 칸 ', 'Move one measure ') + (next.from + 1) + ' → ' + (next.to + 1);
    rows[next.from].controls[Number(next.to < next.from)].focus();
  }).className = 'kc-hint';
  return (order, draft, view) => {
    main.hidden = view.phase !== 'wheel';
    if (main.hidden) return;
    hint.textContent = t('현재 / 목표', 'Now / goal');
    const target = order.form.shape;
    next = suggestion(view.shape, target);
    rows.forEach(({ outline, clay, counter, controls }, i) => {
      const value = view.shape[i];
      outline.style.width = target[i] * 10 + '%';
      clay.style.width = value * 10 + '%';
      clay.className = value === target[i] ? 'kc-right' : '';
      counter.textContent = value + ' / ' + target[i];
      controls.forEach((key, j) => {
        key.disabled = draft.clay.length >= 96 || !stroke(view.shape, i, i + (j ? -1 : 1));
      });
    });
    if (draft.clay.length >= 96) hint.textContent = t('96수 한도입니다. 무르거나 다시 시작하세요.',
      '96 strokes used. Undo or start over.');
  };
}

const signs = ['○', '✿', '◆', '∿'];
function tracing(parent, text) {
  const row = element('div', parent, null, 'kc-strip');
  row.setAttribute('aria-label', text);
  const boxes = Array.from({ length: 8 }, () => element('span', row));
  return (letters, target) => boxes.forEach((box, i) => {
    box.textContent = signs[Number(letters[i])];
    box.className = target ? (target[i] === letters[i] ? 'kc-match' : 'kc-wrong') : 'kc-target';
  });
}

export function pattern(root, t, act) {
  const main = element('div', root, null, 'kc-pattern');
  const title = element('p', main);
  const palette = element('div', main, null, 'kc-tools kc-pigments');
  const paints = pigments.map(({ name, base }, id) => {
    const key = button(palette, t(...name), () => act('glaze', { id }));
    key.style.setProperty('--swatch', 'rgb(' + base.join(',') + ')');
    return key;
  });
  element('p', main, t('위는 주문서, 아래는 현재 띠입니다. 화살표를 누르면 표시한 수만큼 아래층부터 세 띠가 함께 움직입니다.',
    'Order above, current band below. Each arrow lists how the three bands shift, from bottom to top.'));
  let best;
  const note = element('div', main);
  note.setAttribute('role', 'status');
  const hint = button(main, t('한 칸 힌트', 'Hint'), () => {
    const key = rows[best >> 1].buttons[best % 2];
    note.textContent = key.getAttribute('aria-label');
    key.focus();
  });
  const rows = Array.from({ length: 3 }, (_, i) => {
    const area = element('div', main, null, 'kc-tape');
    const label = [t('아래', 'Lower'), t('가운데', 'Middle'), t('위', 'Upper')][i];
    element('strong', area, label);
    const model = tracing(area, t('목표', 'Target'));
    const current = tracing(area, t('현재', 'Current'));
    const tools = element('div', area, null, 'kc-tools');
    const buttons = [0, 1].map(dir => button(tools, '', () => act('turn', { id: i * 2 + dir })));
    return { model, current, buttons, label };
  });
  return (order, draft, view) => {
    main.hidden = view.phase !== 'pattern';
    if (main.hidden) return;
    title.textContent = t('지정 유약 ', 'Requested glaze ') + t(...pigments[order.glaze].name) +
      ' / ' + t(...(order.motif ?? patterns[order.sign]).name);
    paints.forEach((button, id) => button.setAttribute('aria-pressed', String(id === draft.paint)));
    const route = steps(order, view.bands);
    best = route[0];
    const full = draft.turns.length >= 64;
    hint.disabled = !route.length || draft.paint === null || full;
    note.textContent = full ? t('64수 한도입니다. 무르거나 다시 시작하세요.', '64 turns used. Undo or start over.') :
      draft.paint !== order.glaze ? t('지정 유약을 골라 주세요.', 'Choose the requested glaze.') :
        t('남은 최소 회전 ', 'Minimum turns left ') + route.length;
    const actual = imprint(order, view.bands);
    rows.forEach(({ model, current, buttons, label }, i) => {
      const target = (order.motif ?? patterns[order.sign]).bands[i];
      model(target);
      current(actual[i], target);
      buttons.forEach((key, dir) => {
        key.disabled = draft.paint === null || full;
        key.textContent = (dir ? '→ ' : '← ') + impact(order, i * 2 + dir).map(signed).join(' ');
        key.setAttribute('aria-label', label + ' ' + key.textContent);
      });
    });
  };
}

export function furnace(root, t, act) {
  const main = element('div', root, null, 'kc-fire');
  const reading = element('p', main);
  const manual = element('details', main);
  element('summary', manual, t('게임 속 가마 규칙', 'Game kiln rules'));
  element('p', manual, t('매 단계의 오차는 열 차이의 두 배에 공기 차이를 더합니다. 정점은 두 배로 계산합니다. 연료 8칸 안에서 오차를 줄이세요.',
    'Each stage costs twice the heat gap plus the air gap. The peak counts double. Minimise error with eight fuel units.'));
  element('p', manual, t('열은 이전 공기의 부호와 화력만큼 오르고 손실만큼 내립니다. 공기는 바람과 조작에 따라 변합니다. 숫자는 실제 가마와 무관한 게임 값입니다.',
    'Heat changes by the sign of previous air plus the chosen lift minus loss. Wind and the action change air. These are fictional game units.'));
  const table = element('table', main);
  const head = element('tr', table);
  for (const text of t(['단계', '목표 열/공기', '바람', '손실', '결과'], ['Stage', 'Heat/air', 'Wind', 'Loss', 'Result'])) element('th', head, text);
  const marks = Array.from({ length: 7 }, () => {
    const row = element('tr', table);
    return { row, cells: Array.from({ length: 5 }, () => element('td', row)) };
  });
  const buttons = element('div', main, null, 'kc-options');
  let index, tip;
  const keys = controls.map(({ label }, id) => {
    const key = button(buttons, t(...label), () => act('fire', { id, index }));
    const detail = element('small', key);
    return { key, detail };
  });
  const note = element('p', main);
  note.setAttribute('role', 'status');
  const hint = button(main, t('가마 힌트', 'Kiln hint'), () => {
    note.textContent = t('추천 ', 'Try ') + t(...controls[tip.moves[0]].label) +
      t(' / 이후 최소 오차 ', ' / Minimum further error ') + tip.cost;
    keys[tip.moves[0]].key.focus();
  });
  const history = element('div', main, null, 'kc-tools');
  return (order, draft, view, engine) => {
    main.hidden = view.phase !== 'heat' && !view.done;
    if (main.hidden) return;
    const { state, log } = view.kiln;
    index = state.index;
    reading.textContent = t('열 ', 'Heat ') + state.heat + t(' / 공기 ', ' / Air ') + state.air +
      t(' / 연료 ', ' / Fuel ') + state.fuel + t(' / 오차 ', ' / Error ') + state.penalty;
    marks.forEach(({ row, cells }, i) => {
      const m = engine.table[i];
      const after = log[i]?.next;
      row.className = i === index ? 'kc-now' : '';
      const values = [t(...m.phase) + (m.weight > 1 ? ' ×2' : ''), m.heat + '/' + m.air,
        signed(m.wind), m.loss, after ? after.heat + '/' + after.air : '-'];
      cells.forEach((cell, j) => { cell.textContent = String(values[j]); });
    });
    buttons.hidden = hint.hidden = view.done;
    note.textContent = view.done ? t('단계를 골라 다시 구울 수 있습니다.', 'Pick a stage to replay.') :
      t('예상 열 / 공기, 남는 연료', 'Predicted heat / air, fuel left');
    tip = engine.rest(state);
    keys.forEach(({ key, detail }, id) => {
      const next = fire(engine.table, state, id);
      key.disabled = !next;
      detail.textContent = next ? next.heat + ' / ' + next.air + t(' 잔량 ', ' Left ') + next.fuel : t('연료 부족', 'Short of fuel');
    });
    history.replaceChildren();
    log.forEach(({ state, next }, i) => {
      const lost = next.penalty + engine.rest(next).cost - state.penalty - engine.rest(state).cost;
      button(history, t(...engine.table[i].phase) + ' +' + lost, () => act('revisit', { id: i }));
    });
  };
}

export function review(root, t, send) {
  const main = element('div', root, null, 'kc-result');
  const title = element('strong', main);
  const line = element('p', main);
  const message = element('p', main);
  const wrap = wrappingTable(main, t, send);
  return (order, draft, view, engine) => {
    main.hidden = !view.done;
    if (main.hidden) return;
    const score = grade(order, draft, engine);
    wrap(order);
    title.textContent = '★'.repeat(score.stars) + ' / ' + t(...order.form.title);
    line.textContent = t('최적보다 더 쓴 수 / 물레 ', 'Above optimum / Wheel ') + score.extra +
      t(' / 무늬 ', ' / Pattern ') + score.spins + t(' / 가마 오차 ', ' / Firing error ') + score.loss;
    message.textContent = t(...order.form.reply);
  };
}
