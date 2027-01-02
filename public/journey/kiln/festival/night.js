import { element, button } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { canals, winds, regatta, tile } from './canal.js';
import { maximum, replay, steer, fleet } from './voyage.js';
import { river } from './river.js';
import { lights } from './lights.js';

function point(id) {
  return 'ABCDE'[id % 5] + (1 + Math.floor(id / 5));
}

function describe(canal, state, t) {
  const labels = {
    '#': t('바위', 'Rock'), s: t('해 문', 'Sun gate'), m: t('달 문', 'Moon gate'),
    '^': t('북류', 'North current'), '>': t('동류', 'East current'),
    v: t('남류', 'South current'), '<': t('서류', 'West current'),
  };
  const lines = [t('왼쪽부터 A~E열, 위부터 1~5행입니다.', 'Columns A to E from left, rows 1 to 5 from top.')];
  for (const [symbol, label] of Object.entries(labels)) {
    const locations = [];
    for (let id = 0; id < 25; id++) if (tile(canal, id) === symbol) locations.push(point(id));
    if (locations.length) lines.push(label + ' ' + locations.join(', '));
  }
  lines.push('A ' + point(state.a) + ' → ' + point(canal.docks[0]), 'B ' + point(state.b) + ' → ' + point(canal.docks[1]));
  return lines.join(' / ');
}

export function night(root, t, book, shelf, visit) {
  const archive = shelf(book, 'festival', fleet);
  const data = archive.data;
  const prizes = lights(book, shelf);
  const made = book.orders.filter((_, i) => book.state.pages[i].best);
  const cargo = made.slice(0, 2);
  let race;
  const heading = element('strong', root, null, 'kc-status');
  heading.textContent = t('내가 밝힌 등 ', 'My lanterns ') + prizes.earned.length + '/7';
  const gallery = element('details', root, null, 'kc-fair');
  element('summary', gallery, t('등불 모으기와 공방 이동', 'Collect lanterns and visit workshops'));
  element('p', gallery, t('두 배는 누구나 띄울 수 있습니다. 이곳에서 마친 활동마다 강가에 등이 하나씩 켜집니다.',
    'Both boats are ready to sail. Each activity completed here lights one more lantern on the bank.'));
  for (const item of prizes.collected) {
    const row = element('div', gallery, null, 'kc-entry');
    element('span', row, (item.count ? '✓ ' : '') + t(...item.title) + ' ' + item.count + '/' + item.max);
    button(row, t(...item.task), () => visit(item.group));
  }
  if (prizes.temporary) element('small', gallery, t('저장되지 않는 활동이 있습니다.', 'Some activity records are temporary.'), 'kc-warning');
  if (made.length) {
    const manifest = element('div', gallery, null, 'kc-tools kc-cargo');
    const titles = ['A', 'B'];
    for (const [i, side] of titles.entries()) {
      const label = element('label', manifest, side + ' ');
      const hold = element('select', label);
      element('option', hold, t('연습 등', 'Practice lantern')).value = '-1';
      made.forEach((order, j) => element('option', hold, t(...order.form.title)).value = String(j));
      hold.value = String(made.indexOf(cargo[i]));
      hold.onchange = () => {
        cargo[i] = made[Number(hold.value)];
        draw();
      };
    }
    element('small', gallery, t('내 작품 모양의 등을 띄웁니다. 공방을 떠나면 첫 작품부터 다시 배정합니다.',
      'Sail with replicas of your pieces. This selection resets when you leave.'));
  }
  const tabs = element('div', root, null, 'kc-tools kc-canals');
  const keys = canals.map((canal, index) => button(tabs, t(...canal.title), () => enter(index)));
  const guide = element('p', root, null, 'kc-brief');
  const picture = element('canvas', root);
  picture.setAttribute('role', 'img');
  const status = element('strong', root, null, 'kc-status');
  status.setAttribute('role', 'status');
  const controls = element('div', root, null, 'kc-tools kc-wind');
  const buttons = winds.map((name, i) => button(controls, '↑→↓←○'[i] + ' ' + t(...name), () => act(i)));
  const tools = element('div', root, null, 'kc-tools kc-tide');
  const undo = button(tools, t('무르기', 'Undo'), () => act('undo'));
  const redo = button(tools, t('다시 진행', 'Redo'), () => act('redo'));
  const hint = button(tools, t('다음 바람', 'Hint'), () => {
    const run = data.runs[data.index];
    const current = replay(race, run.line);
    const best = race.forecast(current.state).find(opt => opt.ideal);
    if (!best) return;
    buttons[best.id].classList.add('kc-guide');
    buttons[best.id].focus();
    message.textContent = t('추천 ', 'Try ') + t(...best.name) +
      ' / A ' + point(best.next.a) + ' / B ' + point(best.next.b);
  });
  const reset = button(tools, t('출발점으로', 'Restart'), () => act('reset'));
  const message = element('div', root, null, 'kc-status');
  message.setAttribute('aria-live', 'polite');
  const record = element('small', root);
  const chart = element('details', root);
  element('summary', chart, t('수로 좌표와 이동 규칙', 'Canal coordinates and movement rules'));
  const description = element('p', chart);
  element('p', chart, t('두 배가 같은 방향으로 움직입니다. 서로 부딪히거나 자리를 바꾸면 두 배 모두 멈춥니다. 문이 닫혀도 안에서는 나올 수 있습니다.',
    'One wind moves both boats. Both stop if they collide or swap places. A closed gate blocks entry only.'));
  const history = element('p', chart);
  const storage = element('small', root);

  function act(action) {
    const run = steer(race, data.runs[data.index], action);
    if (!run) return;
    data.runs[data.index] = run;
    draw();
  }

  function enter(index) {
    data.index = index;
    race = regatta(book, index);
    guide.textContent = t('A와 B를 각각 같은 글자의 부두로 보내세요. ', 'Sail A and B to the docks with matching letters. ') +
      t(...race.canal.text);
    draw();
  }

  function draw() {
    const run = data.runs[data.index];
    const view = replay(race, run.line);
    const { state, left, done } = view;
    const full = run.line.length >= maximum;
    keys.forEach((key, i) => {
      key.setAttribute('aria-pressed', String(i === data.index));
      key.textContent = (data.runs[i].best ? '✓ ' : '') + t(...canals[i].title);
    });
    river(picture, race, view, prizes.earned, cargo);
    description.textContent = describe(race.canal, state, t);
    picture.setAttribute('aria-label', description.textContent);
    buttons.forEach(key => {
      key.disabled = done || full;
      key.classList.remove('kc-guide');
    });
    undo.disabled = !run.line;
    redo.disabled = !run.redo;
    reset.disabled = !run.line && !run.redo;
    hint.disabled = done || full || left < 0;
    status.textContent = 'A ' + point(state.a) + ' / B ' + point(state.b) + ' / ' +
      (data.index ? state.phase ? t('달 문 열림', 'Moon gate open') : t('해 문 열림', 'Sun gate open') :
        t('바람 ', 'Gust ') + run.line.length);
    const all = data.runs.every(item => item.best);
    message.textContent = done ? (all ? t('세 수로에 모두 달이 떴습니다!', 'Moonrise on all three canals!') :
      t('두 등이 닿았습니다!', 'Both boats arrived!')) :
      full || left < 0 || run.line.length + left > maximum ? t('남은 박자로 도착할 수 없습니다. 무르거나 출발점으로 돌아가세요.',
        'Not enough beats left. Undo a move or restart.') : '';
    record.textContent = t('현재 ', 'Moves ') + run.line.length + '/' + maximum +
      t(' / 최단 ', ' / Par ') + race.par + t(' / 내 기록 ', ' / Best ') + (run.best.length || '-');
    history.textContent = t('바람 기록 ', 'Gusts ') + [...run.line].map(i => '↑→↓←○'[i]).join(' ');
    notice(storage, t, archive.commit());
  }
  enter(data.index);
}
