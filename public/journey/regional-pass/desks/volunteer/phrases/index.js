import { meeting } from './meeting.js';
import { records } from './register.js';
import { access } from './access.js';
import { advance, begin, breakdown, heard, order, written } from './conversation.js';

export function start({ title, note, action, t, finish, exit, desk, route }) {
  const tracks = [
    {
      name: t('일행 만나기', 'Meeting the group'),
      script: () => meeting(t, route),
    },
    {
      name: t('안내소 기록 읽기', 'Reading the directory'),
      script: () => records(t, desk),
    },
    {
      name: t('부탁 전하기', 'Passing on a request'),
      script: () => access(t),
    },
  ];
  const leave = () => action(t('그만두기', 'Leave'), exit);
  const seed = Number(desk.day.replaceAll('-', '')) + route.length;
  const completed = [];
  let track, scripts, state;

  function pick() {
    title(t('여행자 통역', 'Visitor conversations'));
    note(desk.name);
    note(t('한 주제를 골라 네 사람을 도와주세요. 먼저 질문하고, 두 칸의 전달 메모를 쓴 다음, 상대가 이해한 내용을 확인해요.',
      'Pick a topic and help four visitors. Ask a question, write a two-part message and check what the listener understood.'));
    note(t('한 명당 질문 5점, 메모 12점, 전달 확인 8점입니다. 실수하면 고쳐서 이어 갈 수 있어요.',
      'Each visitor offers 5 points for questions, 12 for the note and 8 for checking. You can fix mistakes and continue.'));
    note(t('이야기 속 일정과 부탁은 가상입니다. 등록 정보는 각 안내소의 기준일 자료입니다.',
      'Requests and itineraries are fictional. Register details are dated records from each centre.'));
    for (const topic of tracks) {
      action(topic.name, () => {
        track = topic;
        scripts = topic.script();
        next();
      });
    }
    leave();
  }

  function next() {
    const i = completed.length;
    state = begin(scripts[i], seed + i * 7 + tracks.indexOf(track));
    render();
  }

  function choose(label, answer, primary = false) {
    action(label, () => {
      advance(state, answer);
      render();
    }, primary);
  }

  function line(label, content) {
    note(label + ' / ' + content);
  }

  function interview() {
    const { script, asked } = state;
    note(script.opening);
    note(script.context);
    if (asked.length) {
      const [question, response] = script.questions[asked.at(-1)];
      line(t('방금 한 질문', 'Your question'), question);
      line(t('답변', 'Reply'), response);
      note(t('아직 메모를 완성할 수 없어요. 다시 물어보세요.',
        'The note is still missing details. Ask a follow-up.'));
    } else {
      note(t('무엇을 먼저 물을까요?', 'What will you ask first?'));
    }
    for (const i of order(state, 3, 0)) {
      if (!asked.includes(i)) choose(script.questions[i][0], i);
    }
  }

  function message() {
    const { script, draft } = state;
    const step = draft.length;
    const field = script.fields[step];
    note(script.context);
    line(t('여행자의 답', 'Visitor reply'), script.questions[0][1]);
    if (step) line(script.fields[0].label, written(state, 0));
    note(t('메모에 쓸 말 / ', 'Enter in the note / ') + field.label);
    for (const i of order(state, 2, step)) choose(field.options[i], i);
  }

  function repair() {
    const { script, repairs, stage } = state;
    if (stage === 'explain') {
      note(t('그 부분은 이미 맞아요. 아직 고칠 부분이 남아 있어요.',
        'That part is already right. A different part needs fixing.'));
      choose(t('메모에서 다시 찾기', 'Look at the note again'), 0);
    } else if (stage === 'rewrite') {
      const i = repairs.at(-1);
      const field = script.fields[i];
      line(t('처음 적은 말', 'Original'), field.options[1]);
      note(field.reason);
      choose(t('고쳐 쓰기 / ', 'Replace with / ') + written(state, i), 0, true);
    } else {
      note(t('전달하기 전, 답변과 맞지 않는 부분을 눌러서 고쳐 주세요.',
        'Before passing it on, select a part that conflicts with the reply.'));
      note(script.context);
      note(script.questions[0][1]);
      script.fields.forEach(({ label }, i) => {
        if (repairs.includes(i)) line(label, written(state, i));
        else choose(label + ' / ' + written(state, i), i);
      });
    }
  }

  function check() {
    const { script, stage, mismatch } = state;
    if (stage === 'rehearse') {
      note(t('두 표현을 다시 비교해 보세요.', 'Compare both expressions again.'));
      script.fields.forEach((field, i) => {
        line(t('전달한 내용', 'Your note'), written(state, i));
        line(t('상대가 이해한 내용', 'Listener'), heard(state, i));
        if (i === mismatch) note(field.reason);
      });
      if (mismatch < 0) note(t('두 표현 모두 같은 뜻이에요.', 'Both parts match the note.'));
      choose(t('다시 확인하기', 'Check again'), 0);
      return;
    }
    note(t('상대가 이렇게 이해했어요. 그대로 확정할까요, 한 부분을 바로잡을까요?',
      'This is what the listener understood. Confirm it or correct one detail.'));
    script.fields.forEach((field, i) => line(field.label, heard(state, i)));
    if (!state.reviewed && !state.missedCheck) {
      action(t('메모 다시 펼치기 (2점 사용)', 'Reopen the note (costs 2 points)'), () => {
        state.reviewed = true;
        render();
      });
    } else {
      line(t('전달 메모', 'Your note'), [written(state, 0), written(state, 1)].join(' / '));
    }
    choose(t('이대로 맞아요', 'Both parts match'), 0);
    script.fields.forEach((field, i) => choose(t('정정 / ', 'Correct / ') + field.label, i + 1));
  }

  function result() {
    const { script, mismatch } = state;
    const score = breakdown(state);
    if (mismatch >= 0) line(t('바로잡아 전했어요', 'Correction sent'), written(state, mismatch));
    else note(t('전달한 내용이 모두 맞았어요.', 'The message was understood correctly.'));
    note(script.ending);
    line(t('질문 점수', 'Question points'), score.ask + '/5');
    line(t('메모 점수', 'Message points'), score.field + '/12');
    line(t('확인 점수', 'Check points'), score.check + '/8');
    const last = completed.length === scripts.length - 1;
    action(last ? t('통역 기록 보기', 'Review your work') : t('다음 여행자 만나기', 'Next visitor'), () => {
      completed.push(state);
      if (last) summary();
      else next();
    }, true);
  }

  function summary() {
    title(track.name);
    const total = completed.reduce((n, item) => n + breakdown(item).total, 0);
    for (const item of completed) {
      line(item.script.title, breakdown(item).total + '/25');
      if (item.asked.length > 1) note(item.script.questions[0][0]);
      for (const i of item.repairs) note(item.script.fields[i].reason);
      if (item.missedCheck) line(t('다시 전한 메모', 'Message to remember'),
        [written(item, 0), written(item, 1)].join(' / '));
    }
    action(t('통역 마치기 / ', 'Finish interpreting / ') + total + '/100', () => finish(total), true);
    leave();
  }

  function render() {
    title((completed.length + 1) + '/' + scripts.length + '  ' + state.script.title);
    switch (state.stage) {
      case 'interview': interview(); break;
      case 'write': message(); break;
      case 'repair':
      case 'explain':
      case 'rewrite': repair(); break;
      case 'check':
      case 'rehearse': check(); break;
      case 'done': result(); break;
    }
    leave();
  }

  pick();
}
