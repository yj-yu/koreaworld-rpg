// The performers and their histories are fictional. Each worker has
// two specialties, a home stage and a different reason for travelling.
export const trades = [
  ['hand', ['인형 조종', 'Puppetry']],
  ['lamp', ['빛과 색', 'Lighting']],
  ['voice', ['해설', 'Narration']],
  ['build', ['무대 제작', 'Stagecraft']],
];

export const people = [
  {
    id: 'sol', name: ['한솔', 'Sol Han'], home: 'pine', color: '#69d2b0',
    skills: [3, 1, 0, 2], partner: 'byeol',
    trade: ['도르래 수리공', 'Pulley mechanic'],
    arrival: [
      '바닷바람이 불면 줄이 먼저 움직여요. 그때 인형이 숨을 쉬는 것처럼 보이죠.',
      'In the sea wind the strings move first. That is when a puppet seems to breathe.',
    ],
    chance: [
      '줄 하나가 짧아 둘 중 한 인형만 날 수 있습니다. 남은 줄은 어디에 묶을까요?',
      'One string is short. Only one puppet can fly. Where should the other string go?',
    ],
    answers: [
      ['날개 아래 묶기', 'Tie it below the wing'],
      ['꼬리에 감기', 'Wind it around the tail'],
    ],
    memories: [
      ['날지 못한 인형이 날개로 무대의 먼지를 쓸었습니다. 바닥에서 별 하나가 나왔어요.',
        'The grounded puppet dusted the stage with a wing and uncovered a star.'],
      ['꼬리가 연줄처럼 휘날리자 아이들이 객석에서 바람 소리를 냈습니다.',
        'The tail became a kite string. Children in the front row supplied the wind.'],
    ],
  },
  {
    id: 'byeol', name: ['서별', 'Byeol Seo'], home: 'arch', color: '#ffa56e',
    skills: [0, 3, 2, 1], partner: 'sol',
    trade: ['유리 세공사', 'Glassworker'],
    arrival: [
      '내 손을 통과한 유리에는 작은 기포가 남아요. 그 자리에만 빛이 두 번 맺힙니다.',
      'My glass holds little bubbles. Light gathers twice in each one.',
    ],
    chance: [
      '새 색유리가 한 장뿐입니다. 아침을 보여 줄까요, 늦은 밤을 보여 줄까요?',
      'We have a single coloured pane. Shall we show the morning or the late night?',
    ],
    answers: [
      ['창가에 기대 놓기', 'Lean it by the window'],
      ['구멍 난 천 위에 놓기', 'Lay it over the pierced cloth'],
    ],
    memories: [
      ['해가 뜨기도 전에 객석 맨 끝에 주황빛이 닿았습니다. 누군가 첫차를 기다리고 있었어요.',
        'Before sunrise an orange beam reached a visitor waiting for the first bus.'],
      ['천의 올 사이로 별자리가 생겼습니다. 맨 앞에 앉은 아이가 자기 이름을 붙였어요.',
        'Stars emerged between the threads. A child gave the constellation their own name.'],
    ],
  },
  {
    id: 'dam', name: ['윤담', 'Dam Yun'], home: 'bridge', color: '#d3a0eb',
    skills: [2, 1, 3, 0], partner: 'ru',
    trade: ['골목 이야기꾼', 'Lane storyteller'],
    arrival: [
      '제 이야기는 매번 한 줄씩 달라요. 맨 앞에서 졸고 있는 손님에게 물어보거든요.',
      'One line changes at every show. I ask the sleepiest guest in the front row.',
    ],
    chance: [
      '주인공의 대사를 잊었습니다. 객석에서 작은 손이 두 개 올라옵니다.',
      'I forgot the lead line. Two small hands rise from the seats.',
    ],
    answers: [
      ['둘이 동시에 말하기', 'Let them speak together'],
      ['한 단어씩 잇기', 'Alternate one word at a time'],
    ],
    memories: [
      ['같은 순간에 다른 문장이 들렸습니다. 그 뒤로 주인공의 그림자는 둘입니다.',
        'Two sentences rang out at once. Ever since, our lead has had two shadows.'],
      ['문장은 공연이 끝날 때까지 이어졌습니다. 마지막 단어는 내일이라고 했어요.',
        'The sentence lasted until curtain call. Its last word was tomorrow.'],
    ],
  },
  {
    id: 'ru', name: ['정루', 'Ru Jeong'], home: 'paper', color: '#ffdb83',
    skills: [1, 2, 0, 3], partner: 'dam',
    trade: ['한지 장인', 'Paper artisan'],
    arrival: [
      '종이에는 앞뒤가 있어요. 불빛을 비추면 앞면에 쓴 그림이 뒷면의 여백을 만납니다.',
      'Paper has two sides. A lamp brings the drawing on the front into the space on the back.',
    ],
    chance: [
      '마지막 종이가 비에 젖었습니다. 번진 먹에서 무엇을 볼 수 있을까요?',
      'Rain has soaked the last sheet. What can we make of the spreading ink?',
    ],
    answers: [
      ['접어 강줄기 만들기', 'Fold a river'],
      ['찢어 산등성이 만들기', 'Tear a ridgeline'],
    ],
    memories: [
      ['도안과 달리 강은 두 갈래로 갈라졌습니다. 배도 한 척 더 접었어요.',
        'The river forked where the plan showed one channel. We made another boat.'],
      ['두 조각의 산을 포개니 비가 그친 마을의 지붕이 나타났습니다.',
        'Two torn ridges overlapped and became the roof of a village after rain.'],
    ],
  },
  {
    id: 'seo', name: ['남서', 'Seo Nam'], home: 'cliff', color: '#72bbdf',
    skills: [3, 0, 2, 1], partner: 'rim',
    trade: ['손그림자 배우', 'Hand shadow actor'],
    arrival: [
      '바다에서는 손가락 두 개만 있어도 갈매기 한 마리를 불러올 수 있죠.',
      'At sea, two fingers are enough to bring a gull into view.',
    ],
    chance: [
      '손그림자 갈매기가 배를 떠났습니다. 어디로 보내 줄까요?',
      'The hand shadow gull has left the ship. Where should it go?',
    ],
    answers: [
      ['등대 꼭대기', 'To the lantern room'],
      ['빈 그물 위', 'Onto the empty net'],
    ],
    memories: [
      ['갈매기 날개 사이에서 등대가 깜박였습니다. 바다는 한순간 눈을 감았어요.',
        'The lamp blinked between the wings. For a moment the sea closed its eyes.'],
      ['그물이 처지자 작은 그림자 물고기들이 틈새로 빠져나갔습니다.',
        'The net sagged and tiny shadow fish slipped through.'],
    ],
  },
  {
    id: 'rim', name: ['신림', 'Rim Sin'], home: 'loom', color: '#ff998e',
    skills: [1, 0, 2, 3], partner: 'seo',
    trade: ['천막 재단사', 'Awning tailor'],
    arrival: [
      '천막을 자르기 전에 가장 키 큰 손님이 앉을 자리를 그려 둡니다.',
      'Before cutting the awning I mark where the tallest guest will sit.',
    ],
    chance: [
      '천막에서 긴 자투리가 남았습니다. 객석에서 무대까지 이어 볼까요?',
      'One long strip remains. Should it connect the stage and the seats?',
    ],
    answers: [
      ['긴 깃발로 만들기', 'Make a long flag'],
      ['의자에 리본 달기', 'Tie ribbons to the seats'],
    ],
    memories: [
      ['깃발 끝을 나눠 잡은 관객들이 파도를 만들었습니다. 배가 객석 위를 지나갔어요.',
        'Visitors lifted the ends and made a wave. A boat sailed above the audience.'],
      ['빈 의자에도 리본을 달았습니다. 다음 공연에는 그 자리에 손님이 왔어요.',
        'Even empty seats wore ribbons. At the next performance those seats filled.'],
    ],
  },
];

export const workers = new Map(people.map(person => [person.id, person]));
export const tradeName = (t, i) => t(...trades[i][1]);
export function specialty(person) {
  return person.skills.indexOf(Math.max(...person.skills));
}
export function mutual(a, b) {
  return !!a && !!b && a.partner === b.id && b.partner === a.id;
}
