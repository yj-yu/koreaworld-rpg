import { stage } from './levels.js';
import { start, preview, step, pick } from './game.js';

// The practice room has an independent, linear script. Its state can
// always be reconstructed from an instruction index and a selection.
// It does not receive a storage handle or any campaign callbacks.
const lessons = [
  [pick(1), ['2번 창부터 눌러 보세요. 화살표로 경로를 확인하고 같은 창을 다시 누르거나 실행을 누르세요.',
    'Tap window 2 first. Follow the arrows, then tap the same window again or press Go.']],
  ['unload', ['내려놓기를 두 번 누르세요. 트럭은 1번부터 받기 때문에 2번은 마당에서 기다려요.',
    'Press Unload twice. The truck needs 1 first, so 2 will wait in the yard.']],
  [pick(0), ['마당 한 칸을 2번이 쓰고 있어요. 이제 1번 창에서 짐을 실으세요.',
    'Box 2 now fills the yard. Collect box 1 from its window.']],
  ['unload', ['1번을 내려놓으세요. 순서가 맞으면 마당의 2번도 자동으로 트럭에 실려요.',
    'Unload 1. Now the numbers are in order, so 2 will transfer automatically.']],
  ['shift', ['빗금이 있는 창은 멀어요. 차 옮기기를 두 번 눌러 오른쪽으로 가세요.',
    'Hatched windows are too far away. Press Change bay twice to move to the right.']],
  [pick(2), ['3번 상자 아래 점 세 개는 승강대 세 칸을 뜻해요. 먼저 3번을 실으세요.',
    'The three dots below box 3 mean it takes three lift slots. Collect box 3.']],
  [pick(3), ['승강대에 한 칸이 남았어요. 이번에는 4번을 함께 실으세요.',
    'The lift has one free slot. Collect box 4 on the same trip.']],
  ['unload', ['두 상자를 한 번에 내려놓으세요. 네 상자가 모두 트럭으로 가면 연습이 끝나요.',
    'Unload both boxes together. All four will be on the truck.']]
];

export function practiceRoom() {
  const base = stage(0);
  const goods = [base.boxes[0], base.boxes[1], base.boxes[7], base.boxes[6]];
  const windows = [12, 13, 15, 11];
  const slots = [2, 1, 3, 1];
  const boxes = goods.map((item, id) => ({ ...item, id, cell: windows[id], size: slots[id] }));
  return { ...base, boxes, range: 1, yard: 1 };
}

export function lesson(scene, index = 0, key = '') {
  let state = start();
  for (let i = 0; i < index; i++) state = step(scene, state, lessons[i][0]);
  const [expected, instruction] = lessons[index] || [];
  const move = key ? preview(scene, state, key) : {};
  return {
    state, index, expected, instruction, key, move, total: lessons.length,
    ready: Boolean(expected && expected === key && move.next)
  };
}

export function practiceAction(scene, frame, cmd) {
  if (cmd === 'again') return lesson(scene);
  if (cmd === 'previous') return lesson(scene, Math.max(0, frame.index - 1));
  if (!frame.expected) return frame;
  if (cmd === 'go' || cmd === frame.key) {
    if (frame.ready) return lesson(scene, frame.index + 1);
    return frame;
  }
  return lesson(scene, frame.index, cmd);
}
