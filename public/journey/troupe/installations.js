const port = [-4, -3, -2, -1];
const starboard = [1, 2, 3, 4];
const fixed = (mass, pin) => [mass, pin, [pin]];

export const installations = [
  {
    title: ['바람에 뜬 씨앗', 'Seed on the breeze'],
    text: ['가벼운 씨앗을 멀리 보내 부채와 균형을 잡으세요.', 'Move the light seed farther out to balance the fan.'],
    rows: [[[1, -1, port], fixed(2, 2)]],
  },
  {
    title: ['비 오는 나루', 'Rain on the landing'],
    text: ['양쪽의 무게와 거리를 각각 곱해 보세요.', 'Multiply weight by distance on each side.'],
    rows: [[[3, -4, port], [4, 1, starboard]]],
  },
  {
    title: ['잉어의 꼬리', 'The carp’s tail'],
    text: ['잉어 한 마리를 작은 장식 둘로 받칩니다.', 'Two small ornaments counter a single carp.'],
    rows: [[[5, -3, port], [1, 1, starboard], [2, 3, starboard]]],
  },
  {
    title: ['장단 교환', 'Trading beats'],
    text: ['빈 자리가 없으면 같은 줄에서 위치를 맞바꿔 보세요.', 'With no free pin, exchange two pieces on the same rail.'],
    rows: [[[6, -3, [-3, -1]], [2, -1, [-3, -1]], fixed(4, 3)]],
  },
  {
    title: ['구름과 작은 배', 'Cloud and sail'],
    text: ['구름은 움직이지 않습니다. 바람과 돛을 맞춰 보세요.', 'The cloud is fixed. Match the sail to the wind.'],
    rows: [[fixed(8, -2), [7, 1, starboard], [2, 2, starboard], [1, -1]]],
  },
  {
    title: ['두 번째 가지', 'A second branch'],
    text: ['아래 막대의 부채와 씨앗을 합치면 물방울과 같은 무게입니다.',
      'The fan and seed together weigh as much as the drop on the upper bar.'],
    rows: [[[-1, -4, port], [3, 2, starboard]], [[2, -3, port], [1, 2, starboard]]],
  },
  {
    title: ['달을 낚는 날', 'Fishing for a moon'],
    text: ['아래 장식 세 개의 무게를 더해 보세요. 달과 같습니다.',
      'Sum the three ornaments below. They weigh as much as the moon.'],
    rows: [[[9, -1, port], [-1, 3, starboard]], [[5, -2, port], [3, 4, starboard], [1, 3, starboard]]],
  },
  {
    title: ['물속에 비친 북', 'A drum reflected'],
    text: ['두 나뭇가지의 총무게를 비교한 뒤 줄을 옮기세요.',
      'Compare the combined weights of both branches before shifting their cords.'],
    rows: [[[-1, -1, port], [-2, 4, starboard]], [[6, -3, port], [3, 1, starboard]],
      [[4, -2, port], [3, 3, starboard], [2, 1, starboard]]],
  },
  {
    title: ['고갯마루 달맞이', 'Moonrise on the pass'],
    text: ['가장 낮은 막대부터 한 층씩 올라오세요.', 'Begin with the lowest bar and work upwards.'],
    rows: [[[-1, -1, port], [9, 3, starboard]], [[-2, 4, starboard], [3, -1, port]],
      [[4, 1, starboard], [2, -1, port]]],
  },
  {
    title: ['한밤의 어시장', 'Midnight fish market'],
    text: ['가운데 작은 씨앗이 왼쪽과 오른쪽 사이를 오갈 수 있습니다.',
      'The small seed may change sides between the two branches.'],
    rows: [[[-1, -3, port], [-2, 2, starboard], [1, -1]], [[5, -4, port], [4, 2, starboard], [1, 3]],
      [[6, -1, port], [2, 4, starboard]]],
  },
  {
    title: ['다섯 갈래의 길', 'Five ways home'],
    text: ['서로 다른 두 쌍의 가지를 같은 지점에서 매답니다.',
      'Suspend two unlike pairs of branches from one centre.'],
    rows: [[[-1, -3, port], [-2, 4, starboard]], [[-3, -1, port], [3, 2, starboard]],
      [[-4, 3, starboard], [4, -1, port]], [[1, -2, port], [2, 2, starboard]],
      [[3, 4, starboard], [1, -2, port]]],
  },
  {
    title: ['바다 위 등불 행렬', 'Lantern procession at sea'],
    text: ['가장 먼 네 가지가 각각 다른 쪽으로 기웁니다. 위쪽 막대에 걸린 무게도 잊지 마세요.',
      'Four outer branches tip in different directions. Remember their weights on the upper bars.'],
    rows: [[[-1, -4, port], [-2, 1, starboard]],
      [[-3, 4, starboard], [-4, -1, port]], [[-5, -4, port], [-6, 2, starboard]],
      [[4, -1, port], [2, 4, starboard]], [[3, -3, port], [3, 2, starboard]],
      [[2, -4, port], [1, 2, starboard]], [[6, -4, port], [3, 1, starboard]]],
  },
];
