// Unit strips and pigment values are tabletop quantities, not a recipe
// for shaping, mixing or firing a real vessel.
const shapes = [
  {height:152, radii:[4, 4, 8,10, 9, 7, 4]},
  {height:186, radii:[5, 3, 3, 5, 8, 8, 4]},
  {height:102, radii:[9,10,10, 9, 7, 5, 4]},
  {height:155, radii:[6, 5, 7, 8, 8, 7, 5]},
  {height:191, radii:[4, 3, 3, 6, 7, 5, 3]},
  {height:84,  radii:[10,10, 9, 7, 5, 3, 4]},
  {height:136, radii:[5, 4, 7,10, 9, 6, 4]},
  {height:173, radii:[3, 3, 4, 8, 8, 7, 3]},
  {height:119, radii:[8, 7, 7, 7, 6, 5, 5]},
  {height:182, radii:[3, 3, 8, 9, 7, 5, 4]},
  {height:132, radii:[7, 7, 8, 8, 7, 6, 6]},
  {height:115, radii:[10, 9, 7, 4, 3, 3, 5]},
];

export function wheel(seed, level, month) {
  const type = (month - 1 + (seed % 3) * 4) % shapes.length;
  const {height, radii} = shapes[type];
  const size = level + 4;
  const target = Array.from({length:size}, (_, i) => radii[Math.round(i * 6 / (size - 1))]);
  const start = target.slice();
  let state = (seed ^ 0x908133b3) >>> 0;
  function draw(pool) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return pool[Math.floor(pool.length * (state / 4294967296))];
  }
  const slots = target.map((_, i) => i);
  // Only take from a row already short or exact and give to a row
  // already wide or exact. No scramble can undo a preceding move.
  for (let i = 0; i < 2 * level + 1; i++) {
    const donors = slots.filter(x => start[x] > 2 && start[x] <= target[x]);
    const receivers = slots.filter(x => start[x] < 10 && start[x] >= target[x]);
    const from = draw(donors.filter(d => receivers.some(r => r !== d)));
    if (from == null) break;
    const to = draw(receivers.filter(r => r !== from));
    start[from]--;
    start[to]++;
  }
  return {type, height, target, start};
}

export function borrow(clay, from, to) {
  if (!Number.isInteger(from) || !Number.isInteger(to) || from === to ||
      !(clay[from] > 2) || !(clay[to] < 10)) return clay;
  const next = clay.slice();
  next[from]--;
  next[to]++;
  return next;
}

export function lack(clay, target) {
  return clay.reduce((sum, x, i) => sum + Math.max(0, target[i] - x), 0);
}

export function stroke(clay, target) {
  const from = clay.findIndex((x, i) => x > target[i]);
  const to = clay.findIndex((x, i) => x < target[i]);
  return from < 0 || to < 0 ? null : {type:'borrow', from, to};
}

export function commissions(t) {
  return [
    [t('첫눈 달항아리', 'First snow jar'), t('밤새 내린 눈을 담은 듯 어깨와 배가 둥근 항아리입니다.',
      'Round the shoulders and belly like a bank of fresh snow.')],
    [t('매화 한 가지', 'A single plum branch'), t('한 가지를 받치도록 목을 좁히고 아래를 넓혀요.',
      'A slim neck holds a single branch above a wide base.')],
    [t('꽃차 사발', 'Blossom tea bowl'), t('꽃잎이 떠오르는 모습을 볼 수 있게 입을 넉넉히 벌려요.',
      'Open the rim wide enough to watch the petals float.')],
    [t('봄쌀 단지', 'Spring rice jar'), t('둥근 몸통에 쌀을 담고 입구에 천을 묶을 자리를 남겨요.',
      'Leave a collar above the rounded rice jar to tie a cloth around.')],
    [t('갈대 물병', 'Reed bottle'), t('갈대처럼 긴 목 아래에 물이 고이는 둥근 배를 만드세요.',
      'Shape the reservoir below a neck as tall as a reed.')],
    [t('비 그친 연못', 'After the rain'), t('얕은 연못처럼 가운데에 물이 살짝 고이는 접시입니다.',
      'A shallow dish will hold a small pool in the centre.')],
    [t('참외 항아리', 'Melon jar'), t('여름 과일처럼 낮고 통통한 몸통을 빚어 주세요.',
      'Give the jar the low, plump body of a summer melon.')],
    [t('긴목 기름병', 'Long-necked oil flask'), t('기름을 조금씩 따를 수 있게 길고 좁은 입구를 내요.',
      'A tall, narrow mouth lets a trickle of oil out.')],
    [t('책상 붓통', 'Brush holder'), t('붓이 기울어도 넘어지지 않도록 굽을 넓게 잡아요.',
      'A broad foot keeps the holder steady even when the brushes lean.')],
    [t('들국화 꽃병', 'Wild aster vase'), t('꽃잎 아래 봉긋한 어깨를 만들고 아래로 갈수록 좁혀요.',
      'Round out the shoulders under the flowers, then taper to the foot.')],
    [t('겨울 약초 단지', 'Winter herb pot'), t('말린 약초를 꺼내기 쉽도록 입구와 몸통 너비를 비슷하게 맞춰요.',
      'Keep the mouth nearly as broad as the body to reach the dried herbs.')],
    [t('해맞이 굽사발', 'Sunrise pedestal bowl'), t('떠오르는 해를 받는 사발을 좁은 기둥과 굽 위에 올려요.',
      'Lift the bowl above a stem and foot to catch the sunrise.')],
  ];
}
