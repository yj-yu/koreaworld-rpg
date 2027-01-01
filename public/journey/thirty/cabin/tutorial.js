import { sceneAt } from './scenes.js';
import { replay, inspect } from './engine.js';

// Practice never shares commands, timers or progress with a shift.
const script = [
  ['cell-18', ['앞문 아래 19번 좌석을 눌러 경로를 확인하세요.',
    'Select seat 19 below the front door to preview the path.']],
  ['go', ['한 칸 이동에 1초, 한 칸짜리 말에 2초가 들어요. 승차를 눌러 이동하세요.',
    'One step takes a second and a single piece takes two more. Press Board.']],
  ['cell-23', ['두 번째 승객은 뒷문으로 타요. 바로 아래 24번을 고르세요.',
    'The second rider uses the rear door. Choose 24 just below it.']],
  ['go', ['승차를 누르면 산책로 정류장으로 넘어가요.',
    'Board the rider to move to the Walk stop.']],
  ['go', ['먼저 내리는 순서예요. 첫 승객을 앞문으로 보내세요.',
    'Exits come first. Send the first rider out at the front.']],
  ['cell-18', ['방금 비워진 19번에 다음 승객을 태울 수 있어요. 그 자리를 눌러 보세요.',
    'The next rider can use the newly free seat. Select 19.']],
  ['go', ['승차를 눌러 마지막 정류장으로 가세요.',
    'Board to reach the final stop.']],
  ['go', ['두 번째 승객은 뒷문으로 내려요. 하차를 누르세요.',
    'The second rider exits at the rear. Press Exit bus.']],
  ['door-F', ['마지막 승객은 두 문 모두 쓸 수 있어요. 더 가까운 앞문을 고르세요.',
    'Either door works for the last rider. Select the nearer front door.']],
  ['go', ['마지막 승객을 내리면 연습이 끝나요.',
    'Let the final rider off to finish practice.']]
];

export function practice(index = 0) {
  const scene = sceneAt(0);
  const commands = [];
  let place = 18;
  for (const [key] of script.slice(0, index)) {
    if (key.startsWith('cell-')) place = Number(key.slice(5));
    if (key !== 'go') continue;
    const event = scene.events[commands.length];
    const door = event.door === '*' ? 'F' : event.door;
    commands.push({ door, place: event.board ? place : commands[scene.events.findIndex(e => e.board && e.id === event.id)].place });
  }
  const record = replay(scene, commands);
  const [expected, text] = script[index] || [];
  const event = scene.events[commands.length];
  let move;
  if (event) {
    const cell = event.board ? (expected?.startsWith('cell-') ? Number(expected.slice(5)) : place) : record.state.places[event.id];
    const door = event.door === '*' ? (expected === 'door-F' ? 'R' : 'F') : event.door;
    move = inspect(scene, record.state, { door, place: cell });
  }
  return { scene, record, move, index, expected, text, total: script.length };
}
