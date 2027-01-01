// The night shift reuses the household's windows but changes the handover
// list. Each exposed floor has two windy beats followed by two calm beats.
// Numbering here follows the day manifest so the variations are auditable.
const nights = [
  {
    order: [4, 1, 5, 2, 3, 8, 7, 9, 6, 10],
    gusts: [[2, 0]],
    direct: [2, 6, 8],
    target: 64,
    tip: ['앞치마와 밀가루를 먼저 모아 보세요. 별표가 있는 상자는 마당에 둘 수 없어요.',
      'Start with the apron and flour. Boxes with a star must skip the yard.']
  },
  {
    order: [6, 5, 4, 8, 7, 9, 3, 2, 1, 10],
    gusts: [[1, 2], [3, 1]],
    direct: [3, 5, 6, 10],
    target: 68,
    tip: ['인화지부터 시작해 보세요. 왕복을 줄이려면 인화지와 액자를 함께 실으세요.',
      'Try the studio side first. Group the prints and frames to save a trip.']
  },
  {
    order: [4, 3, 10, 8, 9, 7, 6, 1, 2, 5],
    gusts: [[0, 1], [2, 2]],
    direct: [2, 4, 7, 9],
    target: 65,
    tip: ['고사리부터 받아요. 바람을 피해 내려올 때 다음 짐을 모아 보세요.',
      'The fern goes first. Collect the next box on the way down between gusts.']
  },
  {
    order: [7, 6, 5, 10, 9, 8, 4, 3, 1, 2],
    gusts: [[0, 3], [1, 0]],
    direct: [2, 5, 7, 8, 9],
    target: 64,
    tip: ['오른쪽 위부터 내려오세요. 천과 찻잔, 다관을 한 번에 실을 수 있어요.',
      'Start high on the right. The cloth, tea cups and teapot fit together.']
  },
  {
    order: [3, 6, 7, 10, 8, 1, 2, 4, 9, 5],
    gusts: [[0, 0], [2, 1], [3, 3]],
    direct: [1, 3, 6, 8, 9],
    target: 68,
    tip: ['책과 색연필 옆에 리본 한 묶음도 들어가요. 동생의 방으로 가기 전에 왼쪽 창을 확인하세요.',
      'Ribbons fit beside the books and pencils. Check the left windows before switching rooms.']
  },
  {
    order: [4, 3, 1, 2, 9, 8, 5, 6, 10, 7],
    gusts: [[0, 2], [1, 1], [2, 0]],
    direct: [2, 5, 7, 8, 9],
    target: 78,
    tip: ['주차를 여러 번 바꿔야 해요. 별이 없는 단추를 미리 내려 두면 한 번 덜 움직여요.',
      'Several bay changes await. Bring down the unstarred buttons early to save a switch.']
  },
  {
    order: [7, 6, 5, 4, 3, 9, 10, 8, 2, 1],
    gusts: [[0, 2], [1, 2], [3, 0]],
    direct: [1, 2, 4, 6, 9, 10],
    target: 72,
    tip: ['꼭대기 창 세 개를 한 번에 들러 보세요. 내려갈 때 차양이 열리는 박자를 확인하세요.',
      'Visit three rooftop windows in one trip. Check the awnings on the way down.']
  },
  {
    order: [6, 1, 3, 4, 7, 5, 9, 2, 8, 10],
    gusts: [[0, 0], [1, 3], [2, 1], [3, 2]],
    direct: [2, 3, 4, 6, 8, 10],
    target: 82,
    tip: ['시계와 바둑판이 첫 짝이에요. 가운데 두 열은 양쪽에서 닿지만 간판이 길을 막을 수 있어요.',
      'Pair the clock and Go board first. Both bays reach the middle columns, though signs may block the way.']
  }
];

export function atNight(scene) {
  const { order, gusts, direct, target, tip } = nights[scene.level];
  const boxes = order.map((number, id) => ({
    ...scene.boxes[number - 1], id, direct: direct.includes(id + 1)
  }));
  return { ...scene, night: true, boxes, gusts, target, tip };
}
