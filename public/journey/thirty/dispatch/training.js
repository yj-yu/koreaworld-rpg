import { scenario } from './scenarios.js';
import { fresh, edit, history } from './journal.js';
import { preview } from './engine.js';

// A separate replay script makes walking backwards through a lesson
// deterministic. These examples never take a campaign storage handle.
const courses = [
  {
    level: 0,
    title: ['두 차 사이', 'Between two buses'],
    steps: [
      ['go', ['첫차를 보내세요. 아래 그림은 각 정류장에서 몇 명이 타는지 보여 줘요.',
        'Send the first bus. The diagram previews how many riders board at each stop.']],
      ['go', ['두 번째 차도 바로 보내 보세요. 종점 간격이 30초로 줄어드는지 확인하세요.',
        'Send the second bus right away. Notice the terminal gap drops to 30 seconds.']],
      ['undo', ['목표는 60초 이상이에요. 되돌리기로 두 번째 차를 다시 불러오세요.',
        'We need a gap of at least 60 seconds. Undo the second bus.']],
      ['choice-hold', ['30초 대기를 고르세요. 아직 출발하지 않으니 예상 시각을 비교할 수 있어요.',
        'Select the 30 second hold. You can compare estimates before dispatch.']],
      ['go', ['간격이 60초가 됐어요. 두 번째 차를 보내세요. 누적 지연은 30초 늘어요.',
        'The gap is now 60 seconds. Send bus two. Total delay increases by 30 seconds.']],
      ['go', ['세 번째 차는 바로 보내도 간격이 90초예요. 출발시키세요.',
        'Bus three can leave now with a 90 second gap. Dispatch it.']],
      ['go', ['마지막 차는 모든 줄을 비워야 해요. 남은 승객을 태우고 마치세요.',
        'The last bus needs to clear the queues. Collect the remaining riders.']]
    ]
  },
  {
    level: 2,
    title: ['한 번의 우선 신호', 'One signal pass'],
    steps: [
      ['go', ['첫차는 예정대로 보내고 우선 신호는 아껴 두세요.',
        'Send bus one on time and save the signal pass.']],
      ['choice-both', ['대기와 우선 신호를 함께 고르세요. 운동장에 늦게 온 사람도 탈 수 있어요.',
        'Select Hold + pass. This lets later arrivals board at the field.']],
      ['go', ['운동장에서 7명이 타면 30초가 더 걸려요. 우선 신호로 다음 구간을 30초 줄여 보세요.',
        'Seven riders boarding at the field add 30 seconds. Dispatch with priority to save 30 seconds on the next leg.']],
      ['go', ['세 번째 차는 운동장을 지난 뒤 길이 막혀요. 더 기다리지 말고 출발시키세요.',
        'Bus three faces delays after the field. Send it without extra waiting.']],
      ['go', ['네 번째 차도 바로 보내세요. 앞차와 60초 간격을 지킬 수 있어요.',
        'Dispatch bus four now. It can keep a 60 second gap.']],
      ['choice-wait', ['구름길 정류장에 마지막 두 명이 늦게 도착해요. 60초 대기를 고르세요.',
        'The last two riders reach Cloud Lane late. Select the 60 second hold.']],
      ['go', ['이제 전부 태울 수 있어요. 마지막 차를 보내세요.',
        'Everyone can now board. Send the last bus.']]
    ]
  }
];

export function lesson(course = 0, index = 0) {
  const spec = courses[course];
  if (!spec || !Number.isInteger(index) || index < 0 || index > spec.steps.length) {
    throw new RangeError('Unknown dispatch lesson');
  }
  const scene = scenario(spec.level, false);
  let journal = fresh(scene);
  let choice = 'go';
  for (let i = 0; i < index; i++) {
    const command = spec.steps[i][0];
    if (command.startsWith('choice-')) choice = command.slice(7);
    else {
      journal = edit(scene, journal, command === 'go' ? choice : command);
      choice = 'go';
    }
  }
  const record = history(scene, journal);
  const [expected, copy] = spec.steps[index] || [];
  return {
    scene, course, title: spec.title, index, expected, copy,
    choice, record, count: spec.steps.length,
    proposal: preview(scene, record.state, choice)
  };
}

export function follow(frame, command) {
  if (command === 'previous') return lesson(frame.course, Math.max(0, frame.index - 1));
  if (command === 'next-course') return lesson((frame.course + 1) % courses.length);
  if (command === 'repeat') return lesson(frame.course);
  if (command && command === frame.expected) return lesson(frame.course, frame.index + 1);
  return frame;
}
