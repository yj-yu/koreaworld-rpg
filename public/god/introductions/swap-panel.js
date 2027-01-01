import { shifts, times, workers, endings } from './swap-story.js';
import { answer } from '../../npc/greet-back.js';
import { journal, moves, target, stamps, maxEnergy, available, outlook } from './swap-day.js';

const book = journal();
let pending = null, hint = false, archive = null, street = false, greeting;

export function swapPanel({ tr, add, main, action }) {
  const line = pair => tr(...pair);
  const name = i => line(workers[i].name);
  const move = (step, i, choice) => line(shifts[step][i].moves[choice]);
  const title = id => line(endings[id][0]);
  const sides = [0, 1];
  const role = book.role;
  const open = next => {
    pending = archive = null;
    street = hint = false;
    greeting = null;
    book.select(next);
  };
  function progress(parent, state, i) {
    const p = state.people[i];
    add(parent, 'small', name(i) + ' / ' + line(workers[i].shift));
    add(parent, 'p', tr('일 ', 'Work ') + p.work + '/' + target +
      tr(' / 기력 ', ' / Energy ') + p.energy + '/' + maxEnergy +
      tr(' / 남은 쪽지 ', ' / Notes left ') + (stamps - p.sent), p.energy ? '' : 'warn');
  }
  function rules() {
    const box = add(main, 'details');
    add(box, 'summary', tr('둘 다 무사히 마치려면', 'How to finish together'));
    add(box, 'p', tr('네 장면 동안 두 사람 모두 일 6 이상, 기력 1 이상을 남기고 각자 쪽지를 한 번 이상 보내세요.',
      'Across four scenes, finish at least six tasks each, keep one energy each and send at least one note each.'));
    add(box, 'p', tr('각자 쪽지 두 장을 받습니다. 쪽지는 다음 장면에 상대의 일 1을 대신합니다. 마지막 쪽지는 마감 직전에 읽습니다. 쉬는 중에도 도움을 받습니다.',
      'You get two notes each. A note does one task for your partner next scene, even during a break. The final note arrives before closing.'));
    add(box, 'p', tr('한 사람을 맡으면 상대는 직전 상황만 보고 결정합니다. 두 시점을 모두 마치면 두 사람의 선택을 직접 맞출 수 있습니다.',
      'In solo play your partner acts on the previous scene. Finish both perspectives to control both shifts.'));
  }
  function choose(choice) {
    if (book.choose(choice)) {
      pending = null;
      hint = false;
    }
  }
  function rewind(step) {
    book.rewind(step);
    pending = null;
    street = hint = false;
    greeting = null;
  }
  function record(entry, editable) {
    const { state, history, ending } = entry;
    const result = add(main, 'article');
    result.setAttribute('role', 'status');
    add(result, 'h2', title(ending), ending === 'together' ? 'ok' : '');
    add(result, 'p', line(endings[ending][1]));
    sides.forEach(i => progress(result, state, i));
    const peer = entry.role === 2 ? null : 1 - entry.role;
    add(main, 'h2', peer == null ? tr('두 사람의 기록', 'Two diaries') :
      name(peer) + tr('의 하루', ' on the other shift'));
    history.forEach(({ pair, after }, step) => {
      const box = add(main, 'article');
      add(box, 'strong', times[step]);
      for (const i of peer == null ? sides : [peer, entry.role]) {
        add(box, 'p', name(i) + ' / ' + move(step, i, pair[i]));
        if (pair[i] === 1) add(box, 'small', '✉ ' + line(shifts[step][i].note), 'ok');
        const help = after.people[i].help;
        if (help) add(box, 'small', tr('받은 도움으로 끝낸 일 ', 'Tasks finished by notes ') + help);
        if (i === peer || peer == null) add(box, 'small', line(shifts[step][i].diary));
      }
      if (editable) action(box, 'swapBack' + step, tr('여기부터 다시', 'Replay from here'), () => rewind(step));
    });
    if (!street) action(main, 'swapStreet', tr('다음 날 골목으로', 'Meet in the alley tomorrow'), () => { street = true; });
    else {
      const box = add(main, 'article');
      add(box, 'strong', tr('06:10 파란 간판 앞', '06:10 at the blue sign'));
      add(box, 'p', tr('두 사람이 길 건너에서 서로를 알아본다.', 'They recognise each other across the lane.'));
      const gestures = add(box, 'nav');
      for (const [what, label] of [['wave', tr('손 흔들기', 'Wave')], ['bow', tr('고개 숙이기', 'Bow')],
        ['praise', tr('엄지 올리기', 'Thumbs up')]]) {
        action(gestures, 'swapGreet' + what, label, () => { greeting = what; })
          .setAttribute('aria-pressed', String(greeting === what));
      }
      if (!greeting) return;
      const response = answer(greeting, 0, 0, { known: true });
      const gesture = response.act === 'bow' ? tr('마주 고개를 숙인다.', 'They bow to each other.') :
        response.line === 'praise' ? tr('웃으며 손을 흔들어 준다.', 'A smile and a wave in return.') :
          tr('두 사람이 손을 흔든다.', 'They wave to each other.');
      add(box, 'p', gesture, 'ok').setAttribute('role', 'status');
      for (const i of sides) {
        const step = history.findIndex(event => event.pair[1 - i] === 1);
        add(box, 'p', name(i) + ' / ' + (step < 0 ?
          tr('어제 혼자 판단하기 어려웠죠? 다음엔 제 번호를 적어 둘게요.',
            'Hard to decide alone yesterday? Next time I will leave you my number.') :
          tr('어제 ', 'Your ') + times[step] + tr(' 쪽지 고마워요. 아직 갖고 있어요.', ' note helped. I still have it.')));
        if (step >= 0) add(box, 'small', line(shifts[step][1 - i].note));
      }
    }
  }

  add(main, 'h2', tr('하루만 바꿔 살기', 'Swapped for a day'));
  if (archive) {
    action(main, 'swapHome', tr('기록 덮기', 'Close record'), () => open(null));
    record(book.revisit(archive), false);
    return;
  }
  if (role == null) {
    add(main, 'p', tr('과일 가게와 예약 사이트가 같은 주문을 받습니다. 서로의 자리에 앉아 하루를 보내세요.',
      'One fruit stall, one booking site, the same orders. Take the other person’s seat for a day.'));
    rules();
    for (const [i, worker] of workers.entries()) {
      const card = add(main, 'article');
      add(card, 'strong', name(i) + ' / ' + line(worker.job));
      add(card, 'p', tr('오늘 맡은 곳  ', 'Today’s shift  ') + line(worker.shift));
      action(card, 'swapRole' + i, (book.cleared(i) ? '✓ ' : '') + name(i) +
        tr('으로 살기', '’s perspective'), () => open(i));
    }
    action(main, 'swapRole2', tr('둘 다 맡기', 'Play both shifts'), () => open(2), !book.unlocked);
    if (!book.unlocked) add(main, 'small', tr('두 사람의 하루를 각각 마치면 열립니다.', 'Complete both solo days to unlock.'));
    add(main, 'p', tr('기록한 결말 ', 'Endings found ') + book.endings.length + '/' + Object.keys(endings).length);
    const shelf = add(main, 'nav');
    for (const id of book.endings) action(shelf, 'swapRecord' + id, title(id), () => { archive = id; });
    add(main, 'small', tr('서울 시민 두 명의 가상 체험입니다. 이 탭에만 기록하며 실제 몸과 일과는 바뀌지 않습니다.',
      'A fictional day for two Seoul citizens. Records stay in this tab. Bodies and schedules are unchanged.'));
    return;
  }

  const day = book.read();
  const step = day.state.step;
  const bar = add(main, 'nav');
  action(bar, 'swapHome', tr('인물 선택', 'Choose perspective'), () => open(null));
  if (day.ending) {
    action(bar, 'swapRestart', tr('새 하루', 'New day'), () => rewind(0));
    if (role !== 2) action(bar, 'swapOther', tr('상대의 시점', 'Switch sides'), () => open(1 - role));
    record({ ...day, role }, true);
    return;
  }
  const i = role === 2 ? Number(pending != null) : role;
  const scene = shifts[step][i];
  if (pending != null) action(bar, 'swapCancel', tr('첫 선택 바꾸기', 'Change first choice'), () => { pending = null; });
  else if (step) action(bar, 'swapUndo', tr('직전 장면으로', 'Undo scene'), () => rewind(step - 1));
  add(main, 'p', (step + 1) + '/4  ' + times[step] + ' / ' + line(scene.place), 'ok').setAttribute('role', 'status');
  for (const side of role === 2 ? sides : [i]) progress(main, day.state, side);
  if (pending != null) add(main, 'small', name(0) + ' / ' + move(step, 0, pending));
  if (day.state.people[i].mail) add(main, 'p', '✉ ' + name(1 - i) + ' / ' + line(shifts[step - 1][1 - i].note) +
    tr(' (일 +1)', ' (Work +1)'), 'ok');
  add(main, 'strong', name(i));
  add(main, 'p', line(scene.scene));
  const tips = hint ? outlook(day.state, role) : null;
  moves.forEach(({ work, cost }, j) => {
    const card = add(main, 'article');
    const allowed = available(day.state, i, j);
    action(card, 'swapPick' + j, move(step, i, j), () => {
      if (role !== 2) choose(j);
      else if (pending == null) pending = j;
      else choose([pending, j]);
    }, !allowed);
    const delta = Math.min(-cost, maxEnergy - day.state.people[i].energy);
    add(card, 'small', tr('일 +', 'Work +') + work + tr(' / 기력 ', ' / Energy ') +
      (delta > 0 ? '+' : '') + delta + (j === 1 ? tr(' / 상대 일 +1', ' / Partner work +1') : ''));
    if (!allowed) add(card, 'small', j === 1 && day.state.people[i].sent === stamps ?
      tr('쪽지를 다 썼습니다.', 'No notes left.') : tr('기력이 부족합니다.', 'Not enough energy.'), 'warn');
    if (tips && allowed) {
      const viable = [...tips].some(([k, counts]) => counts.together &&
        (role !== 2 ? k === j : pending == null ? Math.floor(k / 3) === j : k === pending * 3 + j));
      add(card, 'small', viable ? tr('함께 마칠 수 있음', 'Can finish together') :
        tr('함께 마치려면 다른 선택이 필요합니다.', 'Try a different choice or rewind.'), viable ? 'ok' : 'warn');
    }
  });
  action(main, 'swapHint', hint ? tr('도움말 숨기기', 'Hide hints') :
    tr('함께 마칠 선택 찾기', 'Check possible finishes'), () => { hint = !hint; });
  rules();
}
