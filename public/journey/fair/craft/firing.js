import {element} from '../../directory-controls.js';
import {vessel} from './vessel.js';
import {mix} from './glaze.js';
import {actions, fire, move, onTrack} from './kiln.js';

export function knobs(t) {
  return [
    t('불 올리기', 'Stoke'),
    t('닫아 두기', 'Keep shut'),
    t('살짝 열기', 'Open a crack'),
    t('활짝 열기', 'Open wide'),
  ];
}

function chart(parent, oven, fires, label) {
  const panel = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  parent.appendChild(panel);
  panel.setAttribute('viewBox','0 0 340 144');
  panel.setAttribute('class','clay-chart');
  panel.setAttribute('role','img');
  panel.setAttribute('aria-label',label);
  const x = turn => 28 + 295 * turn / oven.turns;
  const y = heat => 115 - 11 * heat;
  function add(tag, attrs) {
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, value);
    panel.appendChild(node);
    return node;
  }
  for (const mark of [0, 3, 6, 9]) {
    add('line', {x1:23,y1:y(mark),x2:330,y2:y(mark),stroke:'#426374'});
    add('text', {x:5,y:y(mark)+4,fill:'#dae5ee','font-size':14}).textContent = String(mark);
  }
  add('line', {x1:x(oven.riseEnd), x2:x(oven.soakEnd),
    y1:y(oven.peak), y2:y(oven.peak), stroke:'#d7b565', 'stroke-width':5});
  for (const [turn, heat] of oven.goals) {
    add('line', {x1:x(turn), y1:y(heat), x2:x(turn), y2:119, stroke:'#c09858', 'stroke-dasharray':'2 3'});
    add('text', {x:x(turn),y:136,fill:'#ffe5ac','font-size':13,'text-anchor':'middle'}).textContent = String(turn);
    add('circle', {cx:x(turn),cy:y(heat),r:5,fill:'none',stroke:'#ffe29b','stroke-width':2});
  }
  const points = fires.map(state => x(state.turn) + ',' + y(state.heat));
  add('polyline', {points:points.join(' '),stroke:'#86e4d1','stroke-width':2,fill:'none'});
  for (const state of fires) {
    add('circle', {cx:x(state.turn),cy:y(state.heat),r:3.5,fill:onTrack(oven,state) ? '#acefde' : '#ff8477'});
  }
}

export function firing(view, job, state, title) {
  const {root, t, press} = view;
  const {oven} = job;
  const current = state.fires.at(-1);
  if (current.turn === oven.turns && onTrack(oven, current)) {
    element('p', root, t('가마를 열자 무늬가 드러납니다. 주문한 그릇이 완성됐어요.',
      'The motif emerges as the kiln opens. The order is complete.'), 'clay-aqua');
    vessel(root, job.shape, state.clay, mix(state.cups), state.motif, title);
    element('p', root, t('유약 배합', 'Glaze blend') + ' / ' + mix(state.cups).join(' / '));
    chart(root, oven, state.fires, t('완성한 가마 곡선', 'Completed kiln chart'));
    return;
  }
  const task = t('노란 원을 지나는 열 곡선을 그리세요. 노란 가로 구간에서는 높이를 유지합니다.',
    'Follow the yellow rings. Keep the heat level across the yellow bar.');
  element('p', root, task);
  const marks = Array.from(oven.goals, ([turn, heat]) => turn + '→' + heat);
  element('p', root, t('차례→열', 'Turn→heat') + ' / ' + marks.join(', '));
  chart(root, oven, state.fires, task);
  const now = [
    t('현재 차례', 'Turn') + ' ' + current.turn + '/' + oven.turns,
    t('가마 열', 'Heat') + ' ' + current.heat,
    t('남은 불씨', 'Embers') + ' ' + current.ember,
  ];
  element('p', root, now.join(' / '), 'clay-message').setAttribute('role','status');
  if (!onTrack(oven,current)) {
    element('p', root, t('목표에서 벗어났어요. 한 수 취소로 돌아가세요.',
      'You missed a mark. Undo to step back.'), 'clay-message');
    return;
  }
  const next = Array.from(oven.goals).find(([turn]) => turn > current.turn);
  const goal = t('다음 목표', 'Next goal') + ' / ' + next.join('→');
  element('p', root, goal, 'clay-aqua');
  element('p', root, t('불을 올리면 열이 2 오르고 불씨가 1 남아요. 닫거나 불을 올리면 남은 불씨만큼 더 오릅니다. 열면 불씨가 꺼져요.',
    'Stoke adds 2 heat and leaves 1 ember. Stoke or keep shut to add any previous ember too. Opening clears embers.'));
  const tray = element('div', root, null, 'clay-grid');
  const labels = knobs(t);
  for (const [i, action] of actions.entries()) {
    const after = fire(current, action);
    const label = labels[i] + '\n' + current.heat + ' → ' + after.heat;
    const knob = press(tray, label, {type:'fire', action}, action);
    knob.disabled = !move(oven, current, action);
  }
}
