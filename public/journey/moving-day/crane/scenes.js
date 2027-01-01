// All distances are board coordinates. The player is arranging a hanging
// miniature in a tabletop skyline. Stacks are [centre, top, width].
const cards = [
  {
    name: ['빵집의 초승달', 'A crescent for the bakery'],
    object: ['달 모양 빵', 'Crescent loaf'],
    clue: ['가운데로 옮긴 뒤 진자가 가라앉을 때까지 기다려 보세요.',
      'Move to the middle and wait for the pendulum to settle.'],
    from: [2, 4], to: [6, 4], stacks: [],
    bias: 0, gust: [0], target: 9, color: '#ffcb82'
  },
  {
    name: ['사진관의 붉은 등', 'The darkroom lamp'],
    object: ['암실등', 'Darkroom lamp'],
    clue: ['저울의 바늘을 가운데로 맞추세요. 추를 왼쪽으로 한 칸 옮기면 균형이 잡혀요.',
      'Centre the needle. One counterweight step to the left balances the lamp.'],
    from: [9, 5], to: [4, 4], stacks: [[7, 4.7, 1.25]],
    bias: 1, gust: [0], target: 13, color: '#ff9b91'
  },
  {
    name: ['옥상에 닿은 잎', 'Up to the rooftop'],
    object: ['덩굴 화분', 'Trailing plant'],
    clue: ['화분이 흔들리면 줄이 비스듬해져요. 높은 화단 위를 가로질러 보세요.',
      'The rope tilts as the planter swings. Pass above the raised beds.'],
    from: [2, 6], to: [9, 5], stacks: [[4, 4.4, 1.2], [6, 3.55, 1.5]],
    bias: -1, gust: [0, .35, .2, 0, -.25, -.3], target: 19, color: '#90e5b8'
  },
  {
    name: ['백자 풍경', 'A porcelain chime'],
    object: ['도자기 종', 'Porcelain bell'],
    clue: ['종을 낮추기 전에 꼭대기를 넘으세요. 반대 방향 바람을 이용하면 흔들림이 작아져요.',
      'Clear the high stack before lowering the bell. An opposing gust can reduce swing.'],
    from: [10, 4], to: [3, 6], stacks: [[8, 3.3, 1], [5.5, 4.75, 1.6]],
    bias: 2, gust: [.7, .42, 0, -.6, -.2, 0], target: 21, color: '#c6e8ff'
  },
  {
    name: ['쌍둥이 별자리', 'Twin constellations'],
    object: ['나무 별', 'Wooden star'],
    clue: ['두 탑 사이로 별을 내려 주세요. 마지막에는 좌우 움직임을 줄이세요.',
      'Set the star between the two towers. Reduce side motion before descending.'],
    from: [1, 5], to: [7, 6], stacks: [[4, 4, 1.5], [5.6, 4.7, .7], [8.5, 4.7, .75]],
    bias: -2, gust: [-.8, .2, .5, .35, 0, -.25], target: 22, color: '#ffe18a'
  },
  {
    name: ['재단실의 실타래', 'A spool for the studio'],
    object: ['실타래', 'Yarn'],
    clue: ['줄이 짧을 때는 더 빠르게 흔들려요. 같은 동작도 박자에 따라 달라져요.',
      'A short rope swings faster. Try the same move on different beats.'],
    from: [9, 6], to: [2, 5], stacks: [[7, 3.25, 1.1], [5, 5.4, 1.4], [3.6, 4.2, .7]],
    bias: 1, gust: [-.75, -.35, .1, .5, .8, .3, -.45], target: 22, color: '#ffbde3'
  },
  {
    name: ['떠다니는 책갈피', 'The floating bookmark'],
    object: ['책 모양 장식', 'Book ornament'],
    clue: ['바람이 가장 강한 박자에는 기다리기도 동작이에요. 다음 바람을 보고 움직이세요.',
      'Waiting counts as a move during a gust. Check the wind forecast.'],
    from: [3, 5], to: [10, 6], stacks: [[1.4, 4.1, .8], [5, 3.15, 1.3], [8.15, 3.7, 1.2]],
    bias: 2, gust: [1.1, .65, 0, -.65, -1.1, 0, 0], target: 23, color: '#9ad9ff'
  },
  {
    name: ['세 창을 잇는 모빌', 'A mobile for three windows'],
    object: ['가족 모빌', 'Family mobile'],
    clue: ['세 봉우리를 넘고 마지막 창 안으로 모빌을 맞추세요. 줄을 풀면서 흔들림을 줄여 보세요.',
      'Cross three peaks and fit the mobile in the last window. Try lengthening the rope as the swing slows.'],
    from: [10, 6], to: [1, 6], stacks: [[8.15, 3.55, 1.05], [5.7, 3.15, 1.5], [3, 3.65, 1.15]],
    bias: -2, gust: [1, -.4, -.9, -.65, .3, .8, 0, 0], target: 26, color: '#cabdff'
  }
];

export function sceneAt(level) {
  if (!Number.isInteger(level) || !cards[level]) throw new RangeError('Unknown mobile scene');
  return { ...cards[level], level };
}
