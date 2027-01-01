import { audition, roster } from './ensemble.js';
import { lookup, opens } from './venues.js';

function bill(id, title, slots, target, towns, sky, setup, finish) {
  return { id, title, slots, target, towns, sky, setup, finish };
}
export const revues = [
  bill('clothes', ['빨랫줄 극장', 'A theatre on a line'], [0, 3], 6, ['bridge', 'paper'], 'wind',
    ['베갯잇 두 장 사이로 고양이가 지나갑니다. 줄을 흔들어 고양이보다 큰 그림자를 만들어 주세요.',
      'A cat slips between two pillowcases. Shake the line to cast a larger shadow.'],
    ['빨래를 걷고 나서도 관객들이 고양이 꼬리를 찾았습니다.', 'After the wash came down the audience still looked for a tail.']),
  bill('soda', ['유리병 속의 파도', 'Waves in a bottle'], [1, 2], 6, ['pier', 'cliff'], 'rain',
    ['빈 병을 굴릴 때 바다가 들린다는 아이에게 유리 너머의 파도를 보여 주세요.',
      'A child hears the sea inside an empty bottle. Let them see it through the glass.'],
    ['물결은 병을 빠져나와 아이 신발 코까지 밀려들었습니다.', 'The tide escaped the bottle and washed over the child’s shoes.']),
  bill('tail', ['꼬리를 빌려드립니다', 'Tails for hire'], [2, 0], 7, ['reed', 'willow'], 'bright',
    ['서로 꼬리를 바꾼 새와 여우가 등장합니다. 걸음걸이를 보고 누가 누구인지 알려 주세요.',
      'A fox and a bird swap tails. Explain how to tell them apart by their walk.'],
    ['자기 꼬리를 돌려받은 새는 잠시 네 발로 걸었습니다.', 'The bird got its tail back and walked on all fours for a while.']),
  bill('frost', ['서리 편지', 'Letters in frost'], [3, 1], 7, ['ridge', 'pine'], 'frost',
    ['하얀 창을 만들고 뒤에서 서서히 빛을 비춰 편지의 마지막 줄만 남겨 보세요.',
      'Build a white window and light it from behind until only the last line remains.'],
    ['유리창에 남은 말은 내일 또 보자는 인사였습니다.', 'The window kept a promise to meet again tomorrow.']),
  bill('alley', ['골목의 키 재기', 'Measuring a lane'], [0, 1], 7, ['arch', 'tiles'], 'mild',
    ['해 질 녘 기와집 그림자와 나란히 서면 누가 더 클까요?',
      'Stand beside a house at sunset. Whose shadow is taller?'],
    ['키가 가장 작은 손님이 지붕을 넘었습니다.', 'The shortest visitor towered above the roof.']),
  bill('seat', ['의자 한 칸', 'The spare seat'], [2, 3], 7, ['loom', 'pass'], 'wind',
    ['빈 의자에 앉았다 가는 사람들의 하루를 한 문장씩 이어 보세요.',
      'Give each visitor to the empty chair one sentence about their day.'],
    ['마지막 문장을 들은 목수가 의자를 하나 더 꺼냈습니다.', 'After the last line a carpenter brought another chair.']),
  bill('moth', ['빛을 먹는 나방', 'The light eater'], [0, 1, 2], 10, ['sun', 'bay'], 'mild',
    ['나방이 불빛을 하나씩 삼키고 있습니다. 객석을 지나 무사히 새벽에 닿게 해 주세요.',
      'The moth is swallowing one light at a time. Lead it through the audience until dawn.'],
    ['가장 어두운 곳에서 나방의 두 날개가 등을 밝혔습니다.', 'In the darkest corner both wings began to glow.']),
  bill('steam', ['김이 나는 돌담', 'Steam over basalt'], [1, 0, 3], 10, ['island', 'mill'], 'rain',
    ['비가 갠 돌담에서 구름이 만들어지는 장면을 무대에 올립니다.',
      'Build a wall and show clouds rising from its stones after rain.'],
    ['구름 사이로 한동안 돌담 모양의 빛이 비쳤습니다.', 'For a moment a wall of light shone through the clouds.']),
  bill('rail', ['막차를 놓친 별', 'A star misses the train'], [3, 2, 1], 11, ['bridge', 'arch', 'loom'], 'frost',
    ['새벽 첫차가 올 때까지 작은 별의 정거장을 지켜 주세요.',
      'Keep watch beside the little star until the first train arrives.'],
    ['열차가 출발하자 창문마다 작은 별 하나가 앉았습니다.', 'When the train left, every window held a star.']),
  bill('barley', ['보리 한 줌', 'A handful of barley'], [2, 3, 0], 11, ['pass', 'paper', 'ridge'], 'bright',
    ['한 줌의 보리가 밭을 가득 채우는 한 해를 보여 주세요.',
      'Let the audience watch a handful of barley fill a field over a year.'],
    ['빈손을 펼치자 무대 가득 이삭이 흔들렸습니다.', 'The actor opened empty hands and the stage filled with grain.']),
  bill('clock', ['바다의 시계', 'The sea clock'], [3, 0, 1, 2], 14, ['pier', 'bay', 'island'], 'wind',
    ['초침 대신 파도가 움직이는 시계를 완성해 주세요. 가장 작은 바늘은 게가 맡습니다.',
      'Build a clock with waves for hands. A crab plays the shortest one.'],
    ['시계가 멈췄습니다. 모두 한참 동안 썰물을 기다렸습니다.', 'The clock stopped. We waited together for the ebb tide.']),
  bill('dawn', ['첫빛의 약속', 'Promise of first light'], [0, 2, 3, 1], 15, ['sun', 'pine', 'reed'], 'bright',
    ['아침이 올 때까지 무대의 작은 불씨를 차례로 옮겨 주세요.',
      'Pass a tiny ember across the stage until daylight arrives.'],
    ['막을 걷자 맨 뒷줄 손님의 손바닥에서 해가 떠올랐습니다.', 'The sun rose from the palm of a guest in the back row.']),
];

export const bills = new Map(revues.map(call => [call.id, call]));

export function revueCommand(call, cast) {
  return 'revue:' + [call.id, ...cast].join('.');
}

export function stageRevue(state, token) {
  if (typeof token !== 'string') return { error: 'unknown' };
  const [id, ...cast] = token.split('.');
  const call = bills.get(id);
  if (!call) return { error: 'unknown' };
  const here = lookup.get(state.at);
  if (!opens(here, state.day)) return { error: 'dark' };
  const test = audition(state, roster(state), call, cast);
  if (test.error) return { error: test.error };
  const { rating, stars, guests, income, repeats, local } = test;
  const costs = test.parts.map(part => part.cost);
  return {
    crew: { kind: 'revue', id, cast, rating, stars, costs },
    show: { at: state.at, day: state.day, index: 'revue/' + id, guests, stars, favourite: !!local },
    guests, income, wear: cast.length > 2 ? 3 : 2, fame: repeats ? 0 : stars,
  };
}

export function companyAwards(state) {
  const group = roster(state);
  const highlights = Array.from(group.scores.values()).filter(stars => stars === 3);
  return [
    { title: ['합동 무대', 'Ensemble'], value: group.scores.size, target: 3 },
    { title: ['단원의 비밀', 'Green room stories'], value: group.memories.length, target: 2 },
    { title: ['세 번의 기립 박수', 'Three standing ovations'], value: highlights.length, target: 3 },
  ];
}
