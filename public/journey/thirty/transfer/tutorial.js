import { network } from './networks.js';
import { boardChoices, initial } from './routing.js';
import { button, el, mapPanel } from './views.js';

// The examples are computed from the first timetable, so the tutorial
// and play always use the same access, departure and missed-trip rules.
export function lessonSteps() {
  const board = network(0);
  const first = initial(board, false);
  const held = initial(board, true);
  const direct = boardChoices(first)[0].leg;
  const delayed = boardChoices(held)[0].leg;
  return [
    {
      state: first, edge: direct.edge.index,
      prompt: ['06:40:00에 도착했어요. 승강장까지 15초가 걸려요. 몇 초에 탈 준비가 되나요?',
        'You arrive at 06:40:00. It takes 15 seconds to the platform. At what second are you ready?'],
      answers: [0, 15, 25], correct: direct.ready,
      why: ['승강장 이동은 도착 시각에 더해요.', 'Add platform access to your arrival time.']
    },
    {
      state: first, edge: direct.edge.index,
      prompt: ['B1은 06:40:25에 떠나요. 06:40:15에 준비되면 몇 초의 여유가 있나요?',
        'B1 leaves at 06:40:25. You are ready at 06:40:15. How many seconds of slack?'],
      answers: [25, 5, 10], correct: direct.slack,
      why: ['출발 시각에서 탈 준비가 된 시각을 빼세요.', 'Subtract the time you are ready from departure.']
    },
    {
      state: held, edge: delayed.edge.index,
      prompt: ['이번에는 버스를 30초 붙잡았어요. 06:40:45에 준비되면 같은 B1을 몇 초 차이로 놓칠까요?',
        'Now hold the bus for 30 seconds. Ready at 06:40:45, by how many seconds do you miss B1?'],
      answers: [20, 30, 45], correct: -delayed.slack,
      why: ['준비 시각 45초에서 출발 시각 25초를 빼세요.', 'Subtract the departure at 25 from the ready time of 45.']
    }
  ];
}

export function teach(root, t, resume) {
  const steps = lessonSteps();
  const shell = el('section', 'ts-transfer');
  const header = el('div', 'tt-row');
  const back = button('back', t(['경로로 돌아가기', 'Back to planner']));
  header.append(el('h3', '', t(['환승 연습', 'Transfer practice'])), back);
  const panel = el('div', 'tt-layout');
  const reply = el('p', 'tt-feedback');
  reply.setAttribute('role', 'status');
  shell.append(header, el('p', 'tt-sub', t(['첫 시간표로 연습해요. 저장된 경로는 바뀌지 않아요.',
    'Practice on the first timetable. Your saved route stays unchanged.'])), reply, panel);
  root.replaceChildren(shell);
  let cursor = 0;
  function paint() {
    const row = steps[cursor];
    const scene = el('div', 'tt-lesson');
    scene.append(el('strong', '', (cursor + 1) + ' / ' + steps.length), el('p', '', t(row.prompt)));
    const choices = el('div', 'tt-buttons');
    for (const num of row.answers) choices.append(button('answer-' + num, num + t(['초', 's'])));
    scene.append(choices);
    panel.replaceChildren(mapPanel(row.state, [row.edge], t), scene);
    choices.firstElementChild.focus({ preventScroll: true });
  }
  function click(event) {
    const btn = event.target.closest('button');
    if (!btn || !shell.contains(btn)) return;
    if (btn === back) {
      cleanup();
      resume();
      return;
    }
    const item = steps[cursor];
    if (Number(btn.dataset.action.slice(7)) !== item.correct) {
      reply.textContent = t(item.why);
      return;
    }
    cursor++;
    if (cursor === steps.length) {
      reply.textContent = t(['연습 완료! 출발편을 놓치면 다른 노선이나 다음 차를 찾아보세요.',
        'Practice complete! If you miss a departure, look for another line or the next run.']);
      panel.replaceChildren();
      back.focus();
    } else {
      reply.textContent = t(['맞았어요. 다음 문제로 넘어가요.', 'Correct. Try the next question.']);
      paint();
    }
  }
  function cleanup() {
    shell.removeEventListener('click', click);
  }
  shell.addEventListener('click', click);
  paint();
  return cleanup;
}
