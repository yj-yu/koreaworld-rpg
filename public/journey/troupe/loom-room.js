import { button, element, select, checkbox } from '../directory-controls.js';
import { inspectionText, threadButtons } from './loom-tools.js';
import { loomDrawing } from './loom-view.js';
import { weaveOrders } from './weave-orders.js';
import { loomSession, readSampler } from './loom-register.js';
import { loomHint, inspectPick, threadDyes, dyeName, options } from './loom.js';
import { lookup } from './venues.js';

export function loomRoom(parent, t, register, visit) {
  const root = element('details', parent, null, 'st-loom');
  const title = element('summary', root);
  const order = select(root, weaveOrders.map(({ town, title }, i) =>
    [i, t(...lookup.get(town).city) + ' / ' + t(...title)]));
  order.setAttribute('aria-label', t('직조 주문', 'Weaving order'));
  order.onchange = () => choose(Number(order.value));
  const brief = element('p', root);
  const intro = element('details', root);
  element('summary', intro, t('베틀 읽는 법', 'How to read the loom'));
  for (const [ko, en] of [
    ['왼쪽은 베틀, 오른쪽은 주문한 앞면입니다. 점은 자유롭게 채우세요. 노란 테두리가 현재 줄입니다.',
      'The loom is on the left, the requested front on the right. Dots are free. Gold frames the current row.'],
    ['발판을 밟으면 표시된 번호의 종광이 날실을 들어 올립니다. 나머지 칸은 북에 감은 실 색이 보입니다.',
      'A pedal lifts the numbered shafts. The other squares show the thread in the shuttle.'],
    ['날실이 계속 위나 아래에 있거나 가로로 같은 상태가 길면 실이 뜹니다. 느낌표는 한도를 넘은 곳입니다.',
      'A raised or lowered run across or down the fabric is a float. Exclamation marks flag excessive floats.'],
    ['화살표는 북이 가는 방향입니다. 돌아올 때 반전되는 주문에서는 짝수 줄의 종광이 반대로 움직입니다.',
      'Arrows show shuttle travel. With return inversion, even rows reverse the pedal lift.'],
    ['베틀은 놀이용 모형입니다. 실제 직조의 실 굵기와 장력은 생략했습니다.',
      'This is a play loom. Thread gauge and tension are simplified.'],
  ]) element('p', intro, t(ko, en));
  const rule = element('strong', root);
  const canvas = element('canvas', root);
  canvas.width = 820;
  canvas.height = 598;
  const rear = checkbox(root, t('왼쪽 직물 뒷면 보기', 'View reverse of left fabric'));
  rear.onchange = render;
  const status = element('output', root);
  const controls = threadButtons(root, t, (p, c) => {
    pedal = p;
    dye = c;
    render();
  });
  const notice = element('output', root);
  const weave = button(root, t('북 한 번 보내기', 'Pass the shuttle'), () => {
    if (session.weave(session.state.code + pedal + dye)) {
      if (!session.state.stock[dye]) dye = firstThread();
      render();
    }
  });
  const correction = element('div', root, null, 'st-tools');
  const undo = button(correction, t('직전 작업 취소', 'Undo weaving'), () => { session.undo(); reset(); });
  const redo = button(correction, t('직전 작업 복구', 'Redo weaving'), () => { session.redo(); reset(); });
  const pull = button(correction, t('한 줄 풀기', 'Unweave one row'), () => {
    session.weave(session.state.code.slice(0, -2));
    reset();
  });
  const clear = button(correction, t('새로 짜기', 'Start fresh'), () => { session.weave(''); reset(); });
  const help = element('div', root, null, 'st-tools st-shuttle');
  const suggest = button(help, t('다음 실 찾기', 'Suggest thread'), hint);
  const apply = button(help, t('제안 적용', 'Apply suggestion'), () => {
    if (tip?.type === 'pick') weave.click();
    if (tip?.type === 'back') {
      session.weave(tip.code);
      reset();
    }
  });
  const guidance = element('output', root);
  const log = element('details', root);
  element('summary', log, t('앞면과 뒷면 직조 기록', 'Front and reverse log'));
  const rows = element('div', log, null, 'st-record');
  const handover = element('div', root, null, 'st-tools st-loom-finish');
  const prize = element('strong', handover);
  button(handover, t('순회 주문대에서 사용', 'Use at touring counter'), () => visit(index));
  const notes = element('details', root);
  element('summary', notes, t('베틀 기록 옮기기', 'Transfer loom record'));
  const saved = element('textarea', notes);
  saved.readOnly = true;
  saved.setAttribute('aria-label', t('작업 중인 직물', 'Weaving in progress'));
  saved.onfocus = () => saved.select();
  const finished = button(notes, t('마지막 직물 복원', 'Restore finished fabric'), () => {
    const entry = readSampler(register.finished(index));
    if (entry) session.weave(entry.state.code);
    reset();
  });
  const input = element('textarea', notes);
  input.maxLength = 31;
  input.placeholder = t('직조 코드 입력', 'Enter weaving code');
  input.setAttribute('aria-label', input.placeholder);
  const incoming = element('output', notes);
  const replace = button(notes, t('해당 주문의 진행 기록 교체', 'Replace progress for this order'), () => {
    const entry = readSampler(input.value.trim());
    if (!entry) return;
    register.remember(input.value.trim());
    choose(entry.index);
  });
  replace.disabled = true;
  input.oninput = () => {
    const item = readSampler(input.value.trim());
    replace.disabled = !item;
    incoming.textContent = item ? t(...item.order.title) + ' / ' + item.state.picks.length :
      t('올바른 직조 기록을 넣으세요.', 'Enter a valid weaving record.');
  };
  const lock = element('small', root);
  let index = 0, session, spec, pedal, dye, tip;

  function firstThread() {
    return threadDyes.find(c => session.state.stock[c]) || spec.yarn[0];
  }
  function reset() {
    pedal = 0;
    dye = session.state.stock[session.state.last] ? session.state.last : firstThread();
    render();
  }
  function choose(i) {
    index = i;
    order.value = i;
    spec = weaveOrders[i].spec;
    session = loomSession(register, i);
    rear.checked = false;
    brief.textContent = t(...weaveOrders[i].clue);
    rule.textContent = t('최대 뜨는 길이 ', 'Maximum float ') + spec.float +
      (spec.reverse ? t(' / 돌아올 때 반전', ' / Inverted return') : t(' / 양방향 동일', ' / Same both ways'));
    reset();
  }
  function hint() {
    const answer = loomHint(spec, session.state);
    if (!answer) return;
    if (answer.type === 'limit') {
      guidance.textContent = t('남은 줄을 모두 확인하지 못했습니다.', 'Could not check all remaining rows.');
      return;
    }
    if (answer.type === 'pick') {
      pedal = answer.pedal;
      dye = answer.dye;
      render();
      guidance.textContent = t('발판 번호 ', 'Pedal number ') + (pedal + 1) + ' / ' + t(...dyeName[dye]) +
        (answer.limited ? '' : t(' / 완성 방법 ', ' / Ways to finish ') + answer.alternatives);
    } else guidance.textContent = t('풀어야 할 줄 수 ', 'Rows to undo ') + answer.remove;
    tip = answer;
    apply.disabled = false;
  }
  function render() {
    const state = session.state;
    tip = null;
    apply.disabled = true;
    guidance.textContent = '';
    title.textContent = t('순회 베틀 ', 'Travelling loom ') + register.total + '/' + weaveOrders.length;
    lock.textContent = register.locked ? t('저장이 막혀 있습니다. 직조 코드를 복사하세요.', 'Storage unavailable. Copy the weaving code.') : '';
    status.textContent = t('짠 줄 ', 'Woven rows ') + state.picks.length + '/' + spec.rows.length +
      t(' / 실 교체 ', ' / Changes ') + state.swaps + '/' + spec.changes;
    controls.update(spec, state, pedal, dye);
    const pick = state.complete ? null : inspectPick(spec, state, pedal, dye);
    loomDrawing(canvas, spec, state, pick, rear.checked);
    canvas.setAttribute('aria-label', status.textContent + ' / ' + spec.rows.join(' / '));
    notice.textContent = pick ? inspectionText(t, spec, state, pick) : '';
    if (pick && !options(spec, state).length) notice.textContent = t('짤 수 있는 줄이 없습니다. 실을 풀거나 도움을 받으세요.',
      'No legal picks. Unweave a row or request a hint.');
    weave.disabled = !pick || !!pick.error;
    undo.disabled = !session.canUndo;
    redo.disabled = !session.canRedo;
    clear.disabled = pull.disabled = !state.code;
    suggest.disabled = state.complete;
    handover.hidden = !state.complete;
    prize.textContent = t(...weaveOrders[index].title) + t(' 완성', ' complete');
    saved.value = session.code;
    finished.disabled = !register.finished(index);
    rows.replaceChildren();
    element('span', rows, t('줄 / 발판 / 실 / 앞 / 뒤', 'Row / Pedal / Thread / Front / Back'));
    state.picks.forEach((row, i) => element('code', rows, [i + 1, row.pedal + 1, row.dye, row.front, row.back].join(' / ')));
  }
  root.ontoggle = () => { if (root.open && !session) choose(0); };
  title.textContent = t('순회 베틀 ', 'Travelling loom ') + register.total + '/' + weaveOrders.length;
  return {
    show(i) {
      root.open = true;
      choose(i);
      root.scrollIntoView({ block: 'start' });
    },
  };
}
