import { button, element } from '../directory-controls.js';
import { drawing, heights, recipe, repeats, unpack } from './blueprint.js';
import { limit } from './album.js';
import { patterns, pigments } from './ornament.js';
import { stroke } from './wheel.js';
import { vessel } from './vessel.js';

const symbols = ['○', '✿', '◆', '∿'];

export function designer(root, t, cabinet, start, sync, context) {
  const draft = drawing();
  let angle = 0, brush = 1, deleting = null;
  const tools = (parent, css = '') => element('div', parent, null, 'kc-tools ' + css);
  const help = element('p', root, t('층 사이에서 흙을 옮기고 띠에 무늬를 찍으세요. 도안 번호로 다른 사람도 같은 주문에 도전할 수 있습니다.',
    'Move clay between levels, then stamp the bands. Give someone the design code to try the same challenge.'));
  help.className = 'kc-brief';
  const canvas = element('canvas', root);
  canvas.setAttribute('role', 'img');
  const actions = tools(root, 'kc-edit');
  const undo = button(actions, t('무르기', 'Undo'), () => { draft.undo(); draw(); });
  const redo = button(actions, t('다시 하기', 'Redo'), () => { draft.redo(); draw(); });
  const turn = button(actions, '', () => { angle = (angle + 1) % 8; preview(); });
  const changes = action => {
    if (draft.apply(action)) draw();
  };
  function group(name, labels, callback, css) {
    const row = tools(root, css);
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', name);
    element('strong', row, name);
    const keys = labels.map((text, i) => button(row, text, () => callback(i)));
    return index => keys.forEach((key, i) => key.setAttribute('aria-pressed', String(i === index)));
  }
  const size = group(t('높이', 'Height'), heights.map(String), value => changes({ kind: 'size', value }));
  const stack = element('div', root, null, 'kc-stack');
  const levels = Array.from({ length: 7 }, (_, row) => {
    const line = element('div', stack, null, 'kc-course');
    element('span', line, row + 1);
    const bar = element('div', element('div', line, null, 'kc-track'));
    const num = element('strong', line);
    const moves = [1, -1].map(dir => {
      const key = button(line, dir > 0 ? '↑' : '↓', () => changes({ kind: 'clay', row, col: row + dir }));
      key.setAttribute('aria-label', t((row + 1) + '층에서 ' + (dir > 0 ? '위로' : '아래로'),
        'Move clay ' + (dir > 0 ? 'up' : 'down') + ' from level ' + (row + 1)));
      return key;
    });
    return shape => {
      num.textContent = shape[row];
      bar.style.width = shape[row] * 10 + '%';
      moves.forEach((key, i) => { key.disabled = !stroke(shape, row, row + (i ? -1 : 1)); });
    };
  });
  const paint = group(t('유약', 'Glaze'), pigments.map(p => t(...p.name)), value => changes({ kind: 'paint', value }), 'kc-colors');
  const presets = group(t('띠 전체 교체', 'Replace all bands'), patterns.map(p => t(...p.name)),
    value => changes({ kind: 'template', value }));
  const names = [t('비우기', 'Blank'), t('꽃', 'Flower'), t('마름모', 'Diamond'), t('물결', 'Wave')];
  const choose = group(t('무늬 도장', 'Pattern stamp'), names.map((s, i) => symbols[i] + ' ' + s), value => {
    brush = value;
    choose(brush);
  }, 'kc-brush');
  choose(brush);
  const strips = [2, 1, 0].map(row => {
    const label = [t('아래', 'Lower'), t('가운데', 'Middle'), t('위', 'Upper')][row];
    const heading = tools(root);
    element('strong', heading, label);
    button(heading, t('무늬 좌우 뒤집기', 'Reflect'), () => changes({ kind: 'reverse', row }));
    button(heading, t('한 칸 밀기', 'Roll right'), () => changes({ kind: 'slide', row }));
    const strip = element('div', root, null, 'kc-strip kc-cells');
    const cells = Array.from({ length: 8 }, (_, col) =>
      button(strip, '', () => changes({ kind: 'mark', row, col, value: brush })));
    return bands => {
      const band = bands[row];
      cells.forEach((cell, i) => {
        cell.textContent = symbols[band[i]];
        cell.setAttribute('aria-label', label + ' ' + (i + 1) + ' / ' + names[band[i]]);
      });
      strip.classList.toggle('kc-repeat', repeats(band));
    };
  });
  const gears = group(t('연동 난이도', 'Gear difficulty'), ['1', '2', '3'],
    value => changes({ kind: 'shift', value }));
  const message = element('p', root, null, 'kc-warning');
  message.setAttribute('role', 'status');
  const code = element('input', root, null, 'kc-code');
  code.readOnly = true;
  code.setAttribute('aria-label', t('내 도안 번호', 'My design code'));
  code.onfocus = () => code.select();
  const store = tools(root, 'kc-save');
  button(store, t('번호 선택', 'Select code'), () => { code.focus(); code.select(); });
  const save = button(store, t('작품장에 놓기', 'Add to shelf'), () => {
    cabinet.add(draft.model);
    draw();
  });
  const attempt = button(store, t('저장 후 도전', 'Save and play'), () => {
    if (!cabinet.find(code.value)) cabinet.add(draft.model);
    const game = cabinet.session(code.value);
    if (game) start(game);
    draw();
  });
  const inbox = element('input', root, null, 'kc-inbox');
  inbox.maxLength = 48;
  inbox.placeholder = t('받은 도안 번호 MW1-…', 'Received code MW1-…');
  inbox.setAttribute('aria-label', inbox.placeholder);
  inbox.autocomplete = 'off';
  inbox.spellcheck = false;
  const open = button(root, t('도안 불러오기', 'Open design'), () => {
    if (!unpack(inbox.value)) {
      message.textContent = t('도안 번호와 마지막 두 문자를 확인하세요.', 'Check the design code including the last two characters.');
      inbox.focus();
      return;
    }
    draft.open(inbox.value);
    inbox.value = '';
    draw();
    showPreview();
  });
  open.className = 'kc-load';
  const marbling = element('details', root, null, 'kc-marbling');
  element('summary', marbling, t('연리문 공방 / 색흙 겹치기', 'Marbling studio / Layered clay'));
  const table = element('div', marbling, null, 'kc-marbling-table');
  let prepare, turnId = 0;
  marbling.ontoggle = async () => {
    const ticket = ++turnId;
    if (!marbling.open) return;
    try {
      if (!prepare) {
        table.textContent = t('색흙을 나누는 중', 'Dividing clay');
        const { bench } = await import('./marbling/bench.js');
        if (!table.isConnected || !marbling.open || turnId !== ticket) return;
        table.replaceChildren();
        prepare = bench(table, t, context.storage, context.name, () => draft.model, model => {
          draft.open(recipe(model));
          draw();
          showPreview();
        });
      }
      prepare(context.local());
    } catch {
      prepare = null;
      table.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const light = element('details', root, null, 'kc-light');
  element('summary', light, t('빛살 창 / 그림 퍼즐을 함께 풀어요', 'Light windows / Shared picture puzzles'));
  const station = element('div', light, null, 'kc-light-station');
  let openWindow, windowId = 0;
  light.ontoggle = async () => {
    const id = ++windowId;
    if (!light.open) return;
    try {
      if (!openWindow) {
        const { windowBench } = await import('./light/window.js');
        if (!station.isConnected || !light.open || id !== windowId) return;
        station.replaceChildren();
        openWindow = windowBench(station, t, context.storage, model => {
          draft.open(recipe(model));
          draw();
          showPreview();
        });
      }
      openWindow(context.local(), draft.model);
    } catch {
      openWindow = null;
      station.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const exhibit = element('details', root, null, 'kc-balance');
  element('summary', exhibit, t('그릇 모빌 전시 / 내 작품으로 균형 잡기', 'Hanging exhibition / Balance your vessels'));
  const room = element('div', exhibit, null, 'kc-salon');
  let refresh, visit = 0;
  exhibit.ontoggle = async () => {
    const id = ++visit;
    if (!exhibit.open) return;
    if (!refresh) {
      room.textContent = t('그릇에 줄을 매는 중', 'Hanging the vessels');
      try {
        const { salon } = await import('./balance/salon.js');
        if (!room.isConnected || !exhibit.open || visit !== id) return;
        room.replaceChildren();
        refresh = salon(room, t);
      } catch {
        if (visit === id) room.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
        return;
      }
    }
    refresh(draft.model, cabinet.items);
  };
  const capacity = element('strong', root);
  const shelf = element('div', root, null, 'kc-shelf');
  const warning = element('p', root, null, 'kc-warning');
  warning.setAttribute('role', 'status');

  function showPreview() {
    canvas.tabIndex = -1;
    canvas.focus({ preventScroll: true });
    canvas.scrollIntoView({ block: 'center' });
  }
  function preview() {
    const { shape, bands, paint, size } = draft.model;
    vessel(canvas, { form: { height: heights[size] }, motif: { bands } }, shape, [0, 0, 0], paint, angle * Math.PI / 4);
    turn.textContent = t('회전 ', 'Rotate ') + angle * 45 + '°';
    canvas.setAttribute('aria-label', t(...pigments[paint].name) + ' / ' + shape.join(', ') + ' / ' + turn.textContent);
  }
  function showShelf() {
    shelf.replaceChildren();
    capacity.textContent = t('작품장 ', 'Shelf ') + cabinet.items.length + '/' + limit;
    cabinet.items.forEach(({ code, page }, i) => {
      const row = element('div', shelf, null, 'kc-card');
      const model = unpack(code);
      const tag = (i + 1) + '. ' + t(...pigments[model.paint].name) + ' / ' + heights[model.size];
      element('strong', row, tag + (page?.best ? ' ✓' : ''));
      element('small', row, code);
      const buttons = tools(row);
      button(buttons, t('편집', 'Edit'), () => { draft.open(code); draw(); showPreview(); });
      if (page) button(buttons, t('도전', 'Play'), () => start(cabinet.session(code)));
      if (deleting === code) {
        element('span', buttons, t('기록도 지웁니다.', 'Also removes progress.'));
        button(buttons, t('확인', 'Confirm'), () => { cabinet.remove(code); sync(); draw(); save.focus(); });
        button(buttons, t('취소', 'Cancel'), () => { deleting = null; showShelf(); });
      } else {
        button(buttons, t('삭제', 'Delete'), () => {
          deleting = code;
          showShelf();
          shelf.children[i].querySelector('button:last-child').focus();
        });
      }
    });
    warning.textContent = cabinet.mode === 'saved' ? '' : cabinet.mode === 'stale' ?
      t('다른 창에서 작품장을 수정했습니다. 공방을 다시 여세요.', 'Shelf changed elsewhere. Reopen the studio.') :
      t('지금은 임시 작품장입니다. 닫기 전에 도안 번호를 적어 두세요.', 'Temporary shelf. Keep the codes before closing.');
  }
  function draw() {
    exhibit.open = marbling.open = light.open = false;
    const model = draft.model;
    preview();
    size(model.size);
    paint(model.paint);
    gears(model.shift);
    presets(patterns.findIndex(p => p.bands.join() === model.bands.join()));
    levels.forEach(update => update(model.shape));
    strips.forEach(update => update(model.bands));
    undo.disabled = !draft.undoable;
    redo.disabled = !draft.redoable;
    code.value = recipe(model);
    const duplicate = cabinet.find(code.value);
    const full = !duplicate && cabinet.items.length >= limit;
    const repeated = model.bands.some(repeats);
    save.disabled = !!duplicate || full || cabinet.mode === 'stale';
    attempt.disabled = repeated || full || cabinet.mode === 'stale';
    message.textContent = repeated ?
      t('반복되는 띠는 전시 전용입니다. 도전하려면 표시된 띠의 앞뒤 네 칸을 다르게 만드세요.',
        'Display only. To play, make the two halves of each outlined band different.') :
      full ? t('작품장이 가득 찼습니다.', 'The shelf is full.') : duplicate ? t('작품장에 있는 도안입니다.', 'Already on the shelf.') : '';
    deleting = null;
    showShelf();
  }
  return draw;
}
