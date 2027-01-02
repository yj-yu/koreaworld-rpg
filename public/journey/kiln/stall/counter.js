import { tray } from './tray.js';
import { button, element } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { markets } from './menu.js';
import { action, customer, chef, wait } from './kitchen.js';
import { records, change, shift } from './record.js';

export function counter(root, t, shelf, book, page, jump) {
  const archive = shelf(book, 'stall', records);
  const { data } = archive;
  let kitchen, session, suggest, current;
  const tabs = element('div', root, null, 'kc-tools kc-days');
  const days = markets.map((market, i) => button(tabs, '', () => {
    if (i === data.day) return;
    data.day = i;
    open();
  }));
  const welcome = element('p', root);
  element('p', root, t('한 차례에 한 번만 움직입니다. 시루에 넣고 고명을 준비한 뒤 익으면 건네세요. 고명부터 준비해도 됩니다. 건넬 때까지 시루는 비지 않습니다.',
    'Take one action per turn. Steam the cake and prepare its garnish in either order. Serve when cooked. The steamer stays occupied until delivery.'));
  const status = element('strong', root, null, 'kc-status');
  status.setAttribute('role', 'status');
  const scene = element('canvas', root);
  scene.width = 720;
  scene.height = 420;
  scene.setAttribute('role', 'img');
  const board = element('div', root, null, 'kc-stubs');
  const tools = element('div', root, null, 'kc-tools kc-kitchen');
  const idle = button(tools, t('한 차례 기다리기', 'Wait one turn'), () => move(wait));
  const undo = button(tools, t('무르기', 'Undo'), () => move('undo'));
  const redo = button(tools, t('다시 하기', 'Redo'), () => move('redo'));
  const hint = button(tools, t('주방장 조언', 'Ask the chef'), () => {
    suggest ??= chef(kitchen.orders, kitchen.capacity);
    const plan = suggest(current.state);
    const next = keys.get(plan.hint);
    next.focus();
    next.classList.add('kc-guide');
    message.textContent = label(plan.hint) + t(' / 앞으로 늦을 손님 최소 ', ' / Fewest further late orders ') +
      plan.misses + t(' / 예상 마감 ', ' / Projected close ') + plan.turn;
  });
  const restart = button(tools, t('장사 다시 시작', 'Restart service'), () => move('reset'));
  const message = element('p', root);
  message.setAttribute('role', 'status');
  const best = element('small', root);
  const receipt = element('details', root, null, 'kc-receipt');
  element('summary', receipt, t('차례별 주문 내역', 'Kitchen log'));
  const history = element('ol', receipt);
  const ending = element('div', root, null, 'kc-stall-end');
  const warning = element('small', root);
  const verbs = {
    steam: t('찌기', 'Steam'), dress: t('고명 준비', 'Garnish'),
    serve: t('건네기', 'Serve'), wait: idle.textContent,
  };
  const keys = new Map([[wait, idle]]);
  const rows = [];

  function label(code) {
    return code === wait ? idle.textContent : t(...kitchen.orders[customer(code)].dish) + ' / ' + verbs[action(code)];
  }

  function open() {
    kitchen = shift(book, data.day);
    session = data.sessions[data.day];
    suggest = null;
    welcome.textContent = t(...markets[data.day].intro);
    board.replaceChildren();
    rows.length = 0;
    keys.clear();
    keys.set(wait, idle);
    for (const [i, ticket] of kitchen.orders.entries()) {
      const card = element('div', board, null, 'kc-card');
      element('strong', card, (i + 1) + ' ' + t(...ticket.name) + ' / ' + t(...ticket.dish));
      element('small', card, t('도착 차례 ', 'Arrival ') + ticket.opens + t(' / 약속 차례 ', ' / Due ') +
        ticket.due + t(' / 익는 시간 ', ' / Cooking time ') + ticket.heat);
      const text = element('p', card);
      const detail = element('div', card);
      const actions = element('div', card, null, 'kc-tools');
      for (let code = i * 3; code < i * 3 + 3; code++) {
        const key = button(actions, verbs[action(code)], () => move(code));
        key.setAttribute('aria-label', label(code));
        keys.set(code, key);
      }
      rows.push({ text, detail, actions });
    }
    draw();
  }

  function move(code) {
    if (!change(session, kitchen, code)) return;
    draw();
    if (current.done) restart.focus();
  }

  function report(result) {
    return t('제때 차린 상 ', 'On time ') + (result.delivered - result.misses) + '/' + kitchen.orders.length +
      t(' / 총 지각 ', ' / Total delay ') + result.delay + t(' / 사용한 차례 ', ' / Turns spent ') + (result.state.turn - 1);
  }

  function draw() {
    current = kitchen.read(session.moves);
    tray(scene, kitchen, current, t);
    const { done, choices, state, late } = current;
    const { ready, dressed, turn, served } = state;
    const occupied = ready.filter((time, i) => time && !served[i]).length;
    status.textContent = (done ? '' : t('현재 차례 ', 'Turn ') + turn + t(' / 사용 중인 시루 ', ' / Steamers in use ') +
      occupied + '/' + kitchen.capacity + ' / ') + report(current);
    days.forEach((key, i) => {
      key.textContent = (data.sessions[i].best.length ? '✓ ' : '') + t(...markets[i].title);
      key.setAttribute('aria-pressed', String(i === data.day));
    });
    for (const [code, key] of keys) {
      key.classList.remove('kc-guide');
      key.disabled = !choices.includes(code);
    }
    rows.forEach(({ text, detail, actions }, i) => {
      const ticket = kitchen.orders[i];
      text.textContent = t(...(served[i] ? ticket.thanks : ticket.request));
      actions.hidden = !!served[i];
      if (served[i]) {
        detail.textContent = (late[i] ? t('늦게 전달 ', 'Late delivery ') : t('제때 전달 ', 'Delivered on time ')) + served[i];
      } else if (turn < ticket.opens) {
        detail.textContent = t('도착 전', 'Not here yet');
      } else {
        const heat = !ready[i] ? t('찌기 전', 'Uncooked') :
          ready[i] <= turn ? t('다 익음', 'Cooked') : t('익는 차례 ', 'Cooked on turn ') + ready[i];
        detail.textContent = heat + (dressed & (1 << i) ? t(' / 고명 준비 완료', ' / Garnish ready') :
          t(' / 고명 필요', ' / Needs garnish'));
      }
    });
    undo.disabled = restart.disabled = !session.moves.length;
    redo.disabled = !session.redo.length;
    hint.disabled = done;
    history.replaceChildren();
    for (const code of session.moves) element('li', history, label(code));
    message.textContent = session.moves.length ? t('방금 한 일 ', 'Last action ') + label(session.moves.at(-1)) : '';
    best.textContent = session.best.length ? t('최고 영업 기록 / ', 'Best service / ') + report(kitchen.read(session.best)) : '';
    ending.replaceChildren();
    ending.hidden = !done;
    if (done) closeShop();
    archive.commit();
    notice(warning, t, archive.mode);
  }

  function closeShop() {
    const task = page.tasks.find(item => item.group === ['tea', 'gallery', 'mural'][data.day]);
    element('p', ending, t(...markets[data.day].end));
    if (current.misses) {
      element('p', ending, t('모든 손님과 약속을 지키면 뒷이야기가 열립니다.', 'Serve everyone on time to unlock the epilogue.'));
    } else if (!task.done) {
      element('p', ending, t('아래 작업을 마치고 수첩의 떡 장터로 돌아와 뒷이야기를 읽으세요.',
        'Finish this task, then return to the journal market to read the epilogue.'));
      button(ending, t(...task.title), () => jump(task.group, task.index));
    } else {
      const story = [
        ['배달부가 빈 찬합을 내려놓았다. 구석에 작은 쪽지가 있다. 내일은 같이 차를 마셔요.',
          'The courier returns the empty box. A note in the corner reads, Join me for tea tomorrow.'],
        ['영사기사가 낡은 필름을 돌렸다. 화면 속에서 우리 전시실의 불이 하나씩 켜진다.',
          'The projectionist winds an old reel. One by one, our gallery lights come on across the screen.'],
        ['밤새 구운 벽화 조각이 식었다. 도예가가 뒷면에 다섯 사람의 이름을 새겼다.',
          'The mural tile cools at dawn. The potter has carved five names on its back.'],
      ];
      element('strong', ending, t(...story[data.day]));
    }
  }
  open();
}
