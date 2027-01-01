// A fictional curators' exchange. Prices are counters confined to this game.
export const halls = [
  {
    title: ['봄의 찻상', 'Spring tea table'],
    brief: ['국수 그릇이 주인공입니다. 무늬가 같은 짝을 이어 보세요.',
      'Feature noodle bowls and pair matching patterns.'],
    axis: 'form', focus: 0, price: 'first', budget: 42, goal: 48,
    curators: ['collector', 'saver'],
  },
  {
    title: ['쪽빛 정원', 'Indigo garden'],
    brief: ['꽃무늬를 모으세요. 낙찰자는 두 번째로 높은 가격을 냅니다.',
      'Collect indigo flowers. Winners pay the second bid.'],
    axis: 'hue', focus: 0, price: 'second', budget: 39, goal: 52,
    curators: ['match', 'collector'],
  },
  {
    title: ['꽃병의 그림자', 'Shadows of vases'],
    brief: ['꽃병을 가운데 놓고 양쪽으로 다른 형태를 펼치세요.',
      'Centre the vases and flank them with different forms.'],
    axis: 'form', focus: 1, price: 'first', budget: 36, goal: 51,
    curators: ['match', 'saver'],
  },
  {
    title: ['산을 넘는 길', 'Over the peaks'],
    brief: ['황토 산 무늬가 주제입니다. 인기 작품이 나올 때까지 여력을 남겨 두세요.',
      'Highlight ochre peaks. Save room for sought-after pieces.'],
    axis: 'hue', focus: 1, price: 'second', budget: 34, goal: 52,
    curators: ['collector', 'anchor'],
  },
  {
    title: ['장독대의 계절', 'Season of jars'],
    brief: ['항아리를 중심으로 한 기획전입니다. 짝을 모으는 상대를 살피세요.',
      'Build around storage jars and watch the curator collecting pairs.'],
    axis: 'form', focus: 2, price: 'first', budget: 33, goal: 53,
    curators: ['anchor', 'match'],
  },
  {
    title: ['물결이 머문 자리', 'Where ripples rest'],
    brief: ['비취 물결을 선보이세요. 마지막 회차까지 상대의 남은 예산을 확인하세요.',
      'Showcase jade ripples. Watch both rival budgets to the last round.'],
    axis: 'hue', focus: 2, price: 'second', budget: 30, goal: 54,
    curators: ['anchor', 'collector'],
  },
];

export const rounds = 6;
export const seats = 3;
export const capacity = 5;

export function catalogue(hall, seed) {
  if (!Number.isInteger(hall) || !halls[hall] || !Number.isInteger(seed) || seed < 0 || seed > 9999) return null;
  let state = 1 + seed + hall * 10000;
  function draw(max) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    return Math.floor(state * max / 4294967296);
  }
  // Both halves contain every glaze / silhouette combination once.
  const lots = [];
  for (let half = 0; half < 2; half++) {
    const pieces = Array.from({ length: 9 }, (_, i) => i);
    while (pieces.length) {
      const piece = pieces.splice(draw(pieces.length), 1)[0];
      const value = 3 + draw(5);
      lots.push({
        id: lots.length, piece, value,
        reserve: 3 + Number(value >= 5) + draw(2),
      });
    }
  }
  return { hall, seed, rules: halls[hall], lots };
}
