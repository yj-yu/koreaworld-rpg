import { element, button, select } from '../../directory-controls.js';
import { alphabet, arrows, choices, walks, limit } from './floor.js';
import { koreaDay, nearby } from './calendar.js';
import { paint, hit } from './paint.js';
import { rally } from './rally.js';
import { scoreboard } from './scoreboard.js';
import { sections } from './pacing.js';

function weekly(parent, t, league, tiers, open) {
  const panel = element('details', parent, null, 'kc-rally-week');
  element('summary', panel, t('지난 일주일 출고표', 'Seven-day log'));
  element('small', panel, t('고른 날까지 일주일을 표시합니다. 별은 기준 밀기 이내에 완주한 기록입니다. 칸을 누르면 해당 창고로 갑니다.',
    'Seven days up to your selected date. Stars mark finishes within the push target. Select a cell to play.'));
  const table = element('div', panel, null, 'kc-week-grid');
  const status = element('output', panel);
  function draw() {
    if (!panel.open) return;
    const rows = league.week(league.game.day);
    table.replaceChildren();
    element('small', table, t('날짜', 'Date'));
    tiers.forEach(title => element('small', table, title));
    let stars = 0, wins = 0;
    for (const { day, marks } of rows) {
      element('small', table, day.slice(5));
      marks.forEach((record, i) => {
        const star = record && record.pushes <= record.target;
        if (record) wins++;
        if (star) stars++;
        const label = !record ? '-' : (star ? '★' : '✓') + record.pushes;
        const key = button(table, label, () => {
          panel.open = false;
          open(day, i);
        });
        key.setAttribute('aria-label', [day, tiers[i], label].join(' '));
        if (day === league.game.day && i === league.game.tier) key.setAttribute('aria-current', 'true');
      });
    }
    status.textContent = t('출고 완료 ', 'Shipped ') + wins + ' / ' + rows.length * 3 + '   ★ ' + stars;
  }
  panel.ontoggle = draw;
  return draw;
}

export function daily(root, t, storage, signal) {
  const league = rally(storage);
  const tiers = [t('초급', 'Easy'), t('중급', 'Medium'), t('고급', 'Hard')];
  const heading = element('strong', root);
  const date = element('input', root);
  date.type = 'date';
  date.min = '2000-01-01';
  date.max = '2099-12-31';
  date.setAttribute('aria-label', t('출고 날짜', 'Shipment date'));
  const calendar = element('div', root, null, 'kc-tools');
  const prev = button(calendar, t('전날', 'Day before'), () => open(nearby(league.game.day, -1), league.game.tier));
  button(calendar, t('한국 오늘', 'Today in Korea'), () => open(koreaDay(), league.game.tier));
  const next = button(calendar, t('다음 날', 'Day after'), () => open(nearby(league.game.day, 1), league.game.tier));
  const tier = select(root, tiers.map((name, i) => [i, name + t(' / 상자 ', ' / Crates ') + (i + 1)]));
  tier.setAttribute('aria-label', t('출고 난이도', 'Shipment difficulty'));
  date.onchange = () => open(date.value, league.game.tier);
  tier.onchange = () => open(league.game.day, tier.selectedIndex);
  const rules = element('details', root);
  element('summary', rules, t('매일 출고 규칙', 'Daily shipment rules'));
  element('p', rules, t('한국 날짜마다 모두 같은 세 창고를 받습니다. 기준 밀기는 배치를 만들 때 확인한 경로의 횟수로, 더 줄일 수도 있습니다.',
    'Everyone gets the same three warehouses per Korean date. The target counts pushes on a verified route. You may beat it.'));
  element('p', rules, t('상자를 누른 뒤 화살표 칸을 누르면 그쪽으로 밉니다. 바닥의 점을 누르면 걷습니다. 판에 초점을 두면 방향키도 쓸 수 있습니다.',
    'Tap a crate and an arrow tile to push, or a dotted tile to walk. Focus the board to use arrow keys.'));
  element('p', rules, t('최근 플레이한 28일의 진행과 최고 기록을 기기에 저장합니다. 받은 기록은 내 기록과 별도로 이번 대결에서만 사용합니다.',
    'Progress and best routes for the last 28 played dates stay on this device. Guest runs last for this contest only.'));
  const stats = element('div', root, null, 'kc-depot-score');
  const totals = element('strong', stats);
  const record = element('small', stats);
  const board = element('canvas', root, null, 'kc-depot-map');
  board.tabIndex = 0;
  board.setAttribute('aria-label', t('오늘의 출고 지도', 'Daily shipping floor'));
  const info = element('output', root, null, 'kc-depot-message');
  const pad = element('div', root, null, 'kc-tools kc-depot-pad');
  const keys = arrows.map((arrow, i) => button(pad, arrow, () => play('apply', alphabet[i])));
  const tools = element('div', root, null, 'kc-tools');
  const undo = button(tools, t('한 수 무르기', 'Undo move'), () => play('undo'));
  const redo = button(tools, t('다시 두기', 'Redo move'), () => play('redo'));
  button(tools, t('처음부터 도전', 'Retry challenge'), () => {
    league.reset();
    refresh();
  });
  const options = element('details', root, null, 'kc-rally-push');
  element('summary', options, t('밀기 선택과 길 안내', 'Push options and route aid'));
  const list = element('div', options, null, 'kc-tools');
  const help = element('p', options);
  const guide = button(options, t('기준 경로에서 다음 밀기', 'Next push on target route'), () => {
    if (hint) play('apply', hint);
  });
  const scores = scoreboard(root, t, league, signal, open);
  const week = weekly(root, t, league, tiers, open);
  const save = element('small', root);
  let legal, selected, hint, route, active;
  function open(day, rank) {
    if (day !== league.game.day || rank !== league.game.tier) {
      if (!league.open(day, rank)) {
        date.value = league.game.day;
        info.textContent = t('2000년부터 2099년 사이의 날짜를 고르세요.', 'Pick a date between 2000 and 2099.');
        return;
      }
    }
    refresh();
  }
  function play(action, arg) {
    if (league.play(action, arg)) refresh();
    else info.textContent = league.current.state.moves + (arg?.length || 1) > limit ?
      t('경로가 가득 찼습니다. 이전 이동을 무르세요.', 'Route full. Undo earlier moves.') :
      t('그 방향은 막혔습니다.', 'That way is blocked.');
  }
  function draw() {
    const { state } = league.current;
    const targets = new Map();
    for (const row of legal) {
      if (row.box === selected) targets.set(row.state.boxes[selected], arrows[row.direction]);
    }
    paint(board, league.game.board, state, {
      selected, targets, reachable: walks(league.game.board, state),
    });
  }
  board.onclick = event => {
    if (league.complete) return;
    const cell = hit(board, league.game.board, event);
    const { state } = league.current;
    const box = state.boxes.indexOf(cell);
    if (box >= 0) {
      selected = selected === box ? -1 : box;
      draw();
      return;
    }
    const push = legal.find(row => row.box === selected && row.state.boxes[selected] === cell);
    if (push) play('apply', push.path);
    else if (cell !== state.porter) play('walk', cell);
  };
  board.onkeydown = event => {
    const i = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(event.key);
    if (i < 0 || event.altKey || event.ctrlKey || event.metaKey) return;
    event.preventDefault();
    event.stopPropagation();
    if (!event.repeat && !league.complete) play('apply', alphabet[i]);
  };
  function actions(state) {
    legal = choices(league.game.board, state);
    list.replaceChildren();
    for (const row of legal) {
      button(list, 'ABC'[row.box] + ' ' + arrows[row.direction], () => play('apply', row.path));
    }
    const part = route.parts[state.pushes];
    const onTrack = part && part.before.boxes.every((cell, i) => cell === state.boxes[i]);
    const turn = onTrack && legal.find(row => row.box === part.index && row.direction === part.direction);
    hint = turn?.path;
    guide.disabled = !hint;
    help.textContent = league.complete ? '✓' : turn ?
      t('다음 기준 밀기 ', 'Next target push ') + 'ABC'[turn.box] + ' ' + arrows[turn.direction] :
      t('기준 경로를 벗어났습니다. 계속 풀거나 이전 밀기를 무르세요.',
        'Off the target route. Keep solving or undo to rejoin it.');
  }
  function refresh() {
    const { game, current, best } = league;
    if (active !== game) {
      active = game;
      route = sections(game.board, game.solution);
    }
    date.value = game.day;
    tier.selectedIndex = game.tier;
    prev.disabled = !nearby(game.day, -1);
    next.disabled = !nearby(game.day, 1);
    heading.textContent = game.day + ' / ' + tiers[game.tier] + t(' / 기준 밀기 ', ' / Push target ') + game.target;
    totals.textContent = t('밀기 ', 'Pushes ') + current.state.pushes + t(' / 걸음 ', ' / Steps ') + current.state.moves;
    record.textContent = best.steps && best.pushes ? t('최소 밀기 ', 'Best pushes ') + best.pushes.pushes +
      t(' / 최소 걸음 ', ' / Best steps ') + best.steps.moves :
      t('상자를 같은 글자의 점선 칸으로 미세요.', 'Push crates to the matching dashed docks.');
    selected = -1;
    actions(current.state);
    draw();
    keys.forEach(key => { key.disabled = league.complete; });
    undo.disabled = !current.canUndo;
    redo.disabled = !current.canRedo;
    info.textContent = !league.complete ? '' : current.state.pushes <= game.target ?
      t('★ 기준 이내에 출고했습니다!', '★ Shipped within target!') : t('출고 완료', 'Shipped');
    scores();
    week();
    save.textContent = league.stored ? t('이 기기에 저장했습니다.', 'Saved on this device.') :
      t('저장 전에는 완주 코드를 보관하세요.', 'Keep your finish code until saved.');
  }
  return refresh;
}
