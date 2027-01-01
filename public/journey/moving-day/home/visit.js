import { coordinate, markers, symbols } from './text.js';
import { faces } from './floor.js';
import { maxSteps } from './tour.js';

export function openVisit({ root, stage, game, t, palette, node, button, leave }) {
  const { plan, visitor } = game.tour();
  const { items, plan: floor } = stage;
  const { owner, parts } = game.view;
  const page = node(root, 'section');
  page.className = 'md-home';
  const head = node(page, 'div', 'header');
  node(head, 'h2', '', t(['집들이 산책', 'Housewarming walk']));
  button(head, t(['배치로', 'Layout']), () => {
    visitor.show(false);
    page.remove();
    leave();
  }, 'tour-back');
  node(page, 'p', 'intro', t(plan.story));
  const cols = node(page, 'div', 'columns');
  const left = node(cols, 'div', 'workspace');
  const summary = node(left, 'div', 'summary');
  const steps = node(summary, 'strong');
  const record = node(summary, 'span');
  const board = node(left, 'div', 'board');
  board.style.setProperty('--cols', floor.width);
  board.setAttribute('role', 'group');
  board.setAttribute('aria-label', t(['산책로, 방향키로 걷기', 'Walk with the arrow keys']));
  board.tabIndex = 0;
  board.addEventListener('keydown', event => {
    if (event.ctrlKey || event.altKey || event.metaKey) return;
    const dir = ['ArrowDown', 'ArrowLeft', 'ArrowUp', 'ArrowRight'].indexOf(event.key);
    if (dir < 0) return;
    event.preventDefault();
    if (!event.repeat) move(floor.neighbors[visitor.state.tile][dir]);
  });
  const tiles = Array.from(floor.cells, (kind, i) => {
    const item = owner[i];
    const el = button(board, '', () => move(i), 'tile');
    el.dataset.kind = kind;
    const label = [coordinate(floor, i)];
    if (item >= 0) {
      el.classList.add('occupied');
      el.style.setProperty('--tone', palette[item]);
      node(el, 'span', 'icon', String(item + 1) + (parts[item].anchor === i ? faces[parts[item].turn] : ''));
      label.push(t(items[item].name));
    } else {
      node(el, 'span', 'marker', symbols[kind] || '');
      label.push(t(markers[kind]));
    }
    for (const stop of plan.stops[i]) label.push(t(items[stop].name));
    return { el, label: label.join(', ') };
  });

  const message = node(left, 'div', 'message');
  message.setAttribute('role', 'status');
  const controls = node(left, 'div', 'main');
  const undo = button(controls, t(['한 발 뒤로', 'Step back']), () => {
    visitor.rewind(visitor.path.length - 1);
    render();
  });
  const tip = button(controls, t(['다음 한 발', 'Next step']), () => {
    const path = plan.route(visitor.state);
    render(path[0]);
    message.textContent = t(['추천', 'Try']) + ' ' + coordinate(floor, path[0]) + ' / ' +
      t(['남은 최단 거리', 'Shortest remaining']) + ' ' + path.length;
  }, 'tour-tip');
  const reset = button(controls, t(['처음부터', 'Restart']), () => {
    visitor.rewind(0);
    render();
  });
  const right = node(cols, 'div', 'panel');
  node(right, 'h3', '', t(['순서대로 들러요', 'Visit in order']));
  const route = node(right, 'p', 'itinerary');
  node(right, 'h3', '', t(['모두 들러요', 'Visit every front']));
  const list = node(right, 'ul', 'requests');
  const rows = items.map((item, i) => {
    const row = node(list, 'li');
    const mark = node(row, 'b');
    const label = node(row, 'strong', '', (i + 1) + ' ' + t(item.name));
    label.style.color = palette[i];
    const coords = parts[i].front.filter(tile => plan.stops[tile].includes(i));
    node(row, 'span', '', coords.map(tile => coordinate(floor, tile)).join(', '));
    return { mark, row };
  });
  node(right, 'p', 'intro', t(['가까운 칸을 누르거나 평면도에서 방향키로 걸어요. 번호가 있는 가구 앞에 서면 방문한 거예요. 순서가 이르면 다시 들러야 해요. 모두 들른 뒤 현관으로 돌아와요.',
    'Tap a neighboring tile or use arrow keys on the plan. Stand in front of each numbered item. Revisit stops taken out of order. Return to the entry to finish.']));
  node(right, 'p', 'intro', t(['최단 거리면 10점, 더 걸으면 한 걸음마다 1점씩 줄어 최소 2점이 더해져요. 총점은 100점까지예요. 배치를 바꾸면 산책 기록이 사라져요.',
    'Add 10 points for a shortest walk. Each extra step costs 1 bonus point, down to 2. Total score caps at 100. Changing the layout clears this walk.']));
  const prize = node(right, 'p', 'story');

  function move(tile) {
    if (visitor.walk(tile)) {
      render();
      board.focus({ preventScroll: true });
    }
  }

  function render(recommended = -1) {
    const { tile, mask } = visitor.state;
    const visited = i => Boolean(mask & (1 << i));
    const locked = visitor.complete || visitor.path.length >= maxSteps;
    const trail = new Set(visitor.path);
    tiles.forEach(({ el, label }, i) => {
      el.disabled = locked || !plan.edges[tile].includes(i);
      el.classList.toggle('person', i === tile);
      el.classList.toggle('route', trail.has(i) && tile !== i);
      el.classList.toggle('suggested', i === recommended);
      el.classList.toggle('possible', !el.disabled);
      el.setAttribute('aria-label', i === tile ? label + ' / ' + t(['현재 위치', 'You']) : label);
    });
    steps.textContent = t(['걸음', 'Steps']) + ' ' + visitor.path.length +
      ' / ' + t(['최단', 'Optimal']) + ' ' + plan.minimum;
    record.textContent = t(['최고', 'Best']) + ' ' + (visitor.record ?? '?');
    tip.disabled = locked;
    undo.disabled = reset.disabled = !visitor.path.length;
    route.textContent = plan.order.map(i => (visited(i) ? '✓ ' : '') + t(items[i].name)).join(' → ');
    rows.forEach(({ mark, row }, i) => {
      row.dataset.status = visited(i) ? 'true' : '';
      mark.textContent = visited(i) ? '✓' : '○';
    });
    const next = plan.order.find(i => !visited(i));
    let instruction;
    if (visitor.complete) {
      instruction = t(['현관에 도착했어요! 배치로 돌아가 집들이를 시작하세요.',
        'Back at the entrance! Return to Layout to welcome everyone home.']);
    } else if (locked) {
      instruction = t(['걸음 한도에 닿았어요. 뒤로 가거나 다시 시작해요.', 'Step limit reached. Rewind or restart.']);
    } else if (next !== undefined) {
      instruction = t(['다음 심부름', 'Next errand']) + ' / ' + t(items[next].name);
    } else if (items.every((_, i) => visited(i))) {
      instruction = t(['현관으로 돌아와요.', 'Return to the entry.']);
    } else {
      instruction = t(['남은 가구 앞에 들러요.', 'Visit the remaining furniture.']);
    }
    message.textContent = coordinate(floor, tile) + ' / ' + instruction;
    prize.textContent = visitor.bonus ? t(['산책 보너스', 'Walk bonus']) + ' +' + visitor.bonus +
      ' / ' + t(['배치 점수', 'Layout score']) + ' ' + game.result.score : '';
  }
  render();
  board.focus({ preventScroll: true });
  return () => page.remove();
}
