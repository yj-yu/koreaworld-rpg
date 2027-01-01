import { gardens } from './terraces.js';
import { gardenSession } from './session.js';
import { glyph } from './water.js';

const messages = {
  capacity: ['물통이 모자라요. 물이 닿는 화분 수를 줄여요.',
    'The tank is too small. Connect fewer pots.'],
  shade: ['그늘진 화분에 물길이 닿아요. 오늘 해가 드는 곳을 확인하세요.',
    'A pot in shade is connected. Check today’s sun.'],
  rest: ['어제 물을 마신 화분에 휴식이 필요해요.',
    'A pot watered yesterday needs a day of rest.'],
  full: ['다 자란 화분은 물길을 끊어 주세요.',
    'Disconnect any fully grown plants.'],
  future: ['이대로는 나중에 햇빛이나 물이 부족해요. 달력을 보고 다른 화분부터 주세요.',
    'This leaves too few sunny slots or too little water later. Try a different pot first.']
};
const directions = [['위', 'North'], ['오른쪽', 'East'], ['아래', 'South'], ['왼쪽', 'West']];
const blooms = ['#ffad94', '#ffda88', '#bcc4ff', '#fc9bc8', '#c0f37a', '#92eaf4'];
const letter = i => String.fromCharCode(65 + i);

function add(parent, tag, cls, text) {
  const el = document.createElement(tag);
  if (cls) el.className = 'md-garden-' + cls;
  if (text != null) el.textContent = text;
  parent.append(el);
  return el;
}
function button(parent, label, action, cls) {
  const el = add(parent, 'button', cls, label);
  el.type = 'button';
  el.addEventListener('click', action);
  return el;
}
function names(garden, mask) {
  return garden.crops.map((_, i) => mask & (1 << i) ? letter(i) : '').filter(Boolean).join(' + ');
}

export function mount({ root, level, data, save, finish, english, exit }) {
  const t = pair => pair[english ? 1 : 0];
  const garden = gardens[level];
  const { plan, crops, sunlight, capacity } = garden;
  const game = gardenSession(garden, level, data, save);
  const page = add(root, 'section');
  page.className = 'md-garden';
  let advice = null;
  let done = false;
  const heading = add(page, 'div', 'heading');
  add(heading, 'h2', '', t(garden.title));
  button(heading, t(['목록으로', 'Back']), exit);
  add(page, 'p', 'intro', t(garden.request));
  const columns = add(page, 'div', 'columns');
  const left = add(columns, 'div', 'workspace');
  const dashboard = add(left, 'div', 'heading');
  const day = add(dashboard, 'strong');
  const tank = add(dashboard, 'span');
  const board = add(left, 'div', 'board');
  board.style.setProperty('--cols', plan.width);
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t(['베란다 물길', 'Balcony channels']));
  const tiles = Array.from(plan.cells, (kind, i) => {
    if (kind === '.') {
      const tile = add(board, 'span', 'empty');
      tile.setAttribute('aria-hidden', 'true');
      return null;
    }
    if (kind === '*') {
      const source = add(board, 'div', 'source');
      source.setAttribute('role', 'img');
      source.setAttribute('aria-label', t(['물통', 'Tank']));
      add(source, 'i');
      return null;
    }
    const crop = plan.pots.indexOf(i);
    if (crop >= 0) {
      const tile = add(board, 'div', 'pot');
      tile.style.setProperty('--bloom', blooms[crop]);
      tile.setAttribute('role', 'img');
      add(tile, 'b', '', letter(crop));
      const flower = add(tile, 'i');
      const sun = add(tile, 'span');
      return { tile, crop, flower, sun };
    }
    const tile = kind === '┼' ? add(board, 'span', 'pipe') :
      button(board, '', () => change(() => game.rotate(i)), 'pipe');
    const arms = directions.map(() => add(tile, 'i'));
    add(tile, 'b');
    return { tile, arms };
  });
  board.addEventListener('keydown', event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (dir === -1) return;
    const here = tiles.findIndex(cell => cell?.tile === event.target);
    if (here < 0) return;
    event.preventDefault();
    let next = plan.neighbors[here][dir];
    while (next >= 0 && !plan.editable.includes(next)) next = plan.neighbors[next][dir];
    if (next >= 0) tiles[next].tile.focus();
  });
  add(left, 'p', 'note', t(['물통에서 이어진 파란 물길만 흘러요. 칸을 눌러 시계 방향으로 돌려요.',
    'Only blue channels carry water from the tank. Tap a channel to turn it clockwise.']));
  const status = add(left, 'p', 'status');
  status.setAttribute('role', 'status');
  const primary = add(left, 'div', 'primary');
  const water = button(primary, '', () => change(() => game.water()), 'water');
  const hint = button(primary, t(['힌트', 'Hint']), () => {
    advice = game.hint();
    render();
  }, 'hint');
  const apply = button(primary, t(['힌트 실행', 'Apply hint']), () => change(() => game.follow()), 'apply');
  const tools = add(left, 'div', 'tools');
  const undo = button(tools, t(['무르기', 'Undo']), () => change(() => game.undo()));
  const redo = button(tools, t(['다시 실행', 'Redo']), () => change(() => game.redo()));
  const dawn = button(tools, t(['아침으로', 'Dawn']), () => change(() => game.dawn()));
  const restart = button(tools, t(['첫날로', 'Day one']), () => change(() => game.restart()));

  const right = add(columns, 'div', 'panel');
  const growth = add(right, 'h3');
  const list = add(right, 'ul', 'list');
  const rows = crops.map((crop, i) => {
    const row = add(list, 'li');
    const tag = add(row, 'b', '', letter(i));
    tag.style.backgroundColor = blooms[i];
    const label = add(row, 'span', '', t(crop.name));
    if (crop.rest) add(label, 'small', '', t([' / 격일', ' / Rest after watering']));
    const amount = add(row, 'strong');
    const light = add(row, 'span');
    return { row, amount, light };
  });
  const table = add(right, 'table', 'calendar');
  add(table, 'caption', '', t(['햇살 달력', 'Sun calendar']));
  const labels = add(add(table, 'thead'), 'tr');
  add(labels, 'th', '', t(['날짜', 'Day'])).scope = 'col';
  for (let i = 0; i < crops.length; i++) add(labels, 'th', '', letter(i)).scope = 'col';
  const days = add(table, 'tbody');
  const dates = sunlight.map((sun, d) => {
    const row = add(days, 'tr');
    add(row, 'th', '', d + 1).scope = 'row';
    const cells = crops.map(() => add(row, 'td'));
    return { row, cells };
  });
  add(right, 'p', 'note', t(['☀ 햇살 / ✓ 물 준 날 / 달력의 밝은 줄이 오늘이에요.',
    '☀ Sun / ✓ Watered / The bright row marks today.']));
  const end = add(left, 'div', 'end');
  add(end, 'p', '', t(garden.harvest));
  const score = add(end, 'strong');
  const finishButton = button(end, t(['수확 마치기', 'Finish harvest']), () => {
    if (done || !game.result) return;
    done = true;
    finishButton.disabled = true;
    finish(game.result);
  }, 'finish');
  const details = add(page, 'details', 'help');
  add(details, 'summary', '', t(['물길과 햇살 활용법', 'How to use the channels and sunlight']));
  for (const pair of [
    ['물통은 사방으로 물을 보내요. 이웃한 두 물길의 끝이 맞닿으면 이어져요. 뚫린 끝에서 물이 새지는 않아요. 십자 모양은 고정이에요.',
      'Water leaves the tank in all four directions. Matching channel ends connect. Open ends never leak. Crossings are fixed.'],
    ['파란 테두리의 화분이 물을 받아요. 화분을 통과해서 다른 곳으로 보낼 수는 없어요. 햇살이 드는 날에만 물을 주고 다 자라면 연결을 끊어요.',
      'Pots with blue outlines receive water and cannot pass it along. Water only in sunlight. Disconnect mature plants.'],
    ['격일 표시가 있는 식물은 물을 준 다음 날 쉬어야 해요. 하루를 넘길 때마다 달력이 바뀌어요. 수확할 방법이 남아 있을 때만 다음 날로 넘어가요.',
      'Some plants must rest the day after watering. Each day advances the calendar. You can advance only while a full harvest remains possible.'],
    ['방향키로 물길 사이를 옮겨 다니고 Enter로 돌려요. 아침으로 돌아가면 오늘 돌린 내용만 취소해요.',
      'Use arrow keys between channels and Enter to rotate. Dawn undoes just today’s turns.'],
    ['하루 안에 같은 물길을 돌려 제자리로 돌아오면 불필요한 회전 한 번마다 2점씩 줄어요. 100점부터 시작해서 최소 60점이에요.',
      'Repeated turns that return a channel to an equivalent position on the same day cost 2 points per wasted turn. Start at 100 with a minimum of 60.']
  ]) add(details, 'p', '', t(pair));

  function change(action) {
    if (done) return;
    advice = null;
    action();
    render();
    if (game.result) finishButton.focus();
  }

  function render() {
    const { board: masks, calendar, complete, log } = game.state;
    const { day: d, left: needs, resting } = calendar;
    const { distance, wet, error } = game.preview();
    day.textContent = t(['날짜', 'Day']) + ' ' + (complete ? d : d + 1) + '/' + sunlight.length;
    const connected = plan.pots.filter(i => distance[i] >= 0).length;
    tank.textContent = t(['물통', 'Tank']) + ' ' + connected + '/' + capacity;
    tank.classList.toggle('warning', connected > capacity);
    const light = crops.map((crop, i) => {
      if (!needs[i]) return t(['수확', 'Ready']);
      if (resting & (1 << i)) return t(['휴식', 'Rest']);
      return sunlight[d] & (1 << i) ? t(['햇살', 'Sun']) : t(['그늘', 'Shade']);
    });
    tiles.forEach((cell, i) => {
      if (!cell) return;
      const { tile, arms, crop, sun, flower } = cell;
      tile.classList.toggle('wet', distance[i] >= 0);
      tile.classList.toggle('suggested', advice?.tile === i);
      if (arms) {
        const open = [];
        arms.forEach((arm, dir) => {
          arm.hidden = !(masks[i] & (1 << dir));
          if (!arm.hidden) open.push(t(directions[dir]));
        });
        const location = letter(i % plan.width) + (1 + Math.floor(i / plan.width));
        const desc = [location, glyph[masks[i]], open.join(', '),
          distance[i] >= 0 ? t(['물 흐름', 'Flowing']) : t(['비어 있음', 'Dry'])];
        if (advice?.tile === i) desc.push(t(['추천 회전', 'Suggested turn']));
        tile.setAttribute('aria-label', desc.join(' / '));
        if (tile.tagName === 'BUTTON') tile.disabled = complete || game.limit;
      } else {
        tile.classList.toggle('ripe', !needs[crop]);
        const bright = sunlight[d] & (1 << crop);
        sun.textContent = !needs[crop] ? '✓' : resting & (1 << crop) ? 'z' : bright ? '☀' : '';
        flower.style.setProperty('--size', .45 + .55 * (1 - needs[crop] / crops[crop].need));
        tile.setAttribute('aria-label', [letter(crop), t(crops[crop].name), light[crop],
          distance[i] >= 0 ? t(['연결', 'Connected']) : t(['미연결', 'Disconnected'])].join(' / '));
      }
    });
    growth.textContent = t(['성장 기록', 'Growth']) + ' / ' + t(['행동', 'Moves']) + ' ' + game.moves;
    rows.forEach(({ amount, row, light: label }, i) => {
      amount.textContent = (crops[i].need - needs[i]) + '/' + crops[i].need;
      label.textContent = light[i];
      row.classList.toggle('wet', Boolean(wet & (1 << i)));
    });
    dates.forEach(({ row, cells }, index) => {
      row.classList.toggle('today', index === d && !complete);
      cells.forEach((cell, i) => {
        const bit = 1 << i;
        const watered = log[index] & bit;
        const bright = sunlight[index] & bit;
        cell.textContent = watered ? '✓' : bright ? '☀' : '';
        cell.setAttribute('aria-label', watered ? t(['물 줌', 'Watered']) :
          bright ? t(['햇살', 'Sun']) : t(['그늘', 'Shade']));
      });
    });
    status.classList.toggle('warning', !!error && !complete && !advice);
    if (complete) status.textContent = t(['모든 화분이 다 자랐어요!', 'Every plant has matured!']);
    else if (game.limit) status.textContent = t(['기록 한도에 닿았어요. 무르기나 아침으로 돌아가기를 사용하세요.',
      'History is full. Undo or go back to dawn.']);
    else if (advice) {
      const step = advice.tile === -1 ? t(['다음 날로', 'Advance day']) :
        letter(advice.tile % plan.width) + (1 + Math.floor(advice.tile / plan.width)) + ' ↻';
      status.textContent = step + ' / ' + t(['오늘의 목표', 'Today’s target']) + ' ' +
        (names(garden, advice.mask) || t(['쉬기', 'Rest']));
    } else if (error) status.textContent = t(messages[error]);
    else status.textContent = wet ? names(garden, wet) + ' / ' + t(['물을 줄 수 있어요.', 'Ready to water.']) :
      t(['연결된 화분이 없어요. 오늘은 쉬어도 돼요.', 'No pots connected. You can rest today.']);
    water.textContent = wet ? t(['물 주기', 'Water']) : t(['하루 쉬기', 'Rest']);
    water.disabled = complete || !!error || game.limit;
    hint.disabled = complete || game.limit;
    apply.disabled = !advice;
    undo.disabled = !game.moves;
    redo.disabled = !game.canRedo;
    restart.disabled = !game.moves;
    dawn.disabled = !game.state.turns;
    end.hidden = !complete;
    score.textContent = complete ? t(['정원 점수', 'Garden score']) + ' ' + game.result.score + '/100' : '';
  }
  render();
  return () => {
    done = true;
    page.remove();
  };
}
