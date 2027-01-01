import { dial } from './mechanism.js';

export const screenDistance = 120;
export const distances = [40, 48, 60, 80, 96];
export const levels = [-10, -5, 0, 5, 10];

export const cast = {
  rabbit: ['토끼', 'Rabbit'],
  fish: ['잉어', 'Carp'],
  crane: ['두루미', 'Crane'],
  pine: ['소나무', 'Pine'],
  boat: ['돛단배', 'Sailboat'],
  kite: ['방패연', 'Kite'],
  cat: ['고양이', 'Cat'],
  fox: ['여우', 'Fox']
};

// Each performer has its own stage bay. All point lamps sit on one
// horizontal bar. The puppet planes are parallel to a common screen.
// An actor references controls by number. A negative number is a pulley
// driven from the opposite end. Zero means a fixed central mount.
function actor(shape, rail, lift, height, center) {
  return { shape, rail, lift, height, center };
}
function act(title, lesson, lamp, settings, actors) {
  return { title, lesson, lamp, settings, actors };
}

export const plays = [
  act(['달을 기다리는 토끼', 'Waiting for the moon'],
    ['토끼를 등불 쪽으로 옮겨 그림자를 키우세요. 점선은 목표 윤곽이에요.',
      'Move the rabbit toward the lamp to enlarge its shadow. The dotted outline is the target.'],
    null, [4], [actor('rabbit', 1, 0, 40, 0)]),
  act(['수면 위로', 'Above the water'],
    ['크기를 먼저 맞추고 잉어를 들어 올려요. 인형보다 그림자가 더 많이 움직여요.',
      'Match the size, then lift the carp. Its shadow travels farther than the puppet.'],
    null, [3, 0], [actor('fish', 1, 2, 60, 15)]),
  act(['낮게 나는 새', 'A low flight'],
    ['새는 고정 높이예요. 등불을 올렸을 때 그림자가 어느 쪽으로 가는지 보세요.',
      'The bird is fixed in height. Watch which way its shadow moves as you raise the lamp.'],
    0, [0], [actor('crane', 1, 0, 30, -5)]),
  act(['돛과 연', 'Sail and kite'],
    ['서로 다른 두 막에 배와 연을 맞춰요. 인형마다 레일과 높이가 따로 있어요.',
      'Frame the boat and the kite in separate bays. Each has its own rail and lift.'],
    null, [4, 4, 1, 1], [actor('boat', 1, 2, 50, -12.5), actor('kite', 3, 4, 25, 12.5)]),
  act(['연못을 사이에 두고', 'Across the pond'],
    ['뒤집힌 연결줄 때문에 한 인형이 가까워지면 다른 인형은 멀어져요. 등불은 함께 움직여요.',
      'A reversed cable pulls one puppet near while the other moves away. The lamps move together.'],
    4, [4, 0], [actor('cat', 1, 0, 50, 7.5), actor('fish', -1, 2, 30, 10)]),
  act(['솔가지 너머', 'Above the pines'],
    ['새와 나무의 높이가 반대로 바뀌어요. 공통 등불로 두 그림자의 중심을 함께 조율하세요.',
      'The tree and bird move vertically in opposite directions. Use the shared lamp bar to align their centers.'],
    4, [3, 3, 4], [actor('pine', 1, 2, 60, -20), actor('crane', 3, -2, 40, 25)]),
  act(['산길의 세 그림자', 'Three shadows on a ridge'],
    ['양쪽 레일은 반대로, 여우와 나무의 높이도 반대로 움직여요. 새의 높이는 고정이에요.',
      'The outside rails move opposite ways, as do the fox and tree lifts. The bird is fixed in height.'],
    0, [0, 0, 4], [
      actor('fox', 1, 2, 30, 5), actor('pine', 3, -2, 40, -15), actor('crane', -1, 0, 50, -7.5)
    ]),
  act(['물에 비친 달밤', 'Moonlight on water'],
    ['첫째와 셋째 인형은 거리와 높이가 모두 반대예요. 가운데 인형은 따로 맞추세요.',
      'The outside puppets share both cables in reverse. Adjust the middle puppet separately.'],
    4, [4, 4, 3, 0], [
      actor('rabbit', 1, 2, 60, 5), actor('fish', 3, 4, 40, 10), actor('kite', -1, -2, 25, 8.75)
    ])
];

export function project(lamp, distance, center) {
  if (![lamp, distance, center].every(Number.isFinite) || distance <= 0 || distance > screenDistance) {
    throw new RangeError('Puppet must lie between lamp and screen');
  }
  const scale = screenDistance / distance;
  return { height: scale * 20, center: lamp + (center - lamp) * scale, scale };
}

function reading(state, ref) {
  if (ref === 0) return 2;
  const value = state[Math.abs(ref) - 1];
  return ref > 0 ? value : 4 - value;
}

function observe(play, state) {
  const lamp = play.lamp === null ? 0 : levels[state.at(-1)];
  const images = play.actors.map(actor => {
    const distance = distances[reading(state, actor.rail)];
    const elevation = levels[reading(state, actor.lift)];
    const image = project(lamp, distance, elevation);
    const sizeMatch = image.height === actor.height;
    const centerMatch = image.center === actor.center;
    return { ...image, distance, elevation, sizeMatch, centerMatch, match: sizeMatch && centerMatch };
  });
  const count = images.filter(image => image.match).length;
  return { lamp, images, count, total: images.length, solved: count === images.length };
}

// Invert the projection for each possible lamp setting. Assignments made
// by different actors must agree on every shared control.
function solutions(play) {
  const answers = [];
  for (const lamp of play.lamp === null ? [0] : levels) {
    const state = play.settings.map(() => null);
    function bind(ref, i) {
      if (i < 0) return false;
      if (!ref) return i === 2;
      const index = Math.abs(ref) - 1;
      const desired = ref > 0 ? i : 4 - i;
      if (state[index] !== null && state[index] !== desired) return false;
      state[index] = desired;
      return true;
    }
    const fits = play.actors.every(({ height, center, rail, lift }) => {
      const distance = 20 * screenDistance / height;
      const elevation = lamp + (center - lamp) * distance / screenDistance;
      return bind(rail, distances.indexOf(distance)) && bind(lift, levels.indexOf(elevation));
    });
    if (!fits || state.includes(null)) continue;
    if (play.lamp !== null) state.push(levels.indexOf(lamp));
    answers.push(state);
  }
  return answers;
}

export function theatre(level) {
  const play = plays[level];
  const controls = play.settings.map((start, i) => {
    const owner = play.actors.findIndex(actor => [actor.rail, actor.lift].includes(i + 1));
    const rail = play.actors[owner].rail === i + 1;
    const linked = play.actors.findIndex(actor => [actor.rail, actor.lift].includes(-i - 1));
    const label = rail ? ['거리', 'Distance'] : ['높이', 'Height'];
    return { ...dial(label, 5, start, rail ? 'rail' : 'lift', owner), linked };
  });
  if (play.lamp !== null) controls.push(dial(['등불 높이', 'Lamp height'], 5, play.lamp, 'lamp'));
  return { ...play, controls, read: state => observe(play, state), solutions: solutions(play) };
}
