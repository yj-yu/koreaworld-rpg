import { field, rig, sun } from './solar.js';

const spec = {
  ax: field(['차양 A 동쪽 위치', 'A east'], 0, 7),
  ay: field(['차양 A 남쪽 위치', 'A south'], 0, 7),
  ah: field(['차양 A 높이', 'A height'], .5, 2, .5),
  bx: field(['차양 B 동쪽 위치', 'B east'], 0, 7),
  by: field(['차양 B 남쪽 위치', 'B south'], 0, 7),
  bh: field(['차양 B 높이', 'B height'], .5, 2, .5)
};

function bed(title, note, season, hours, a, b) {
  const settings = { ax: a[0], ay: a[1], ah: a[2] };
  if (b) Object.assign(settings, { bx: b[0], by: b[1], bh: b[2] });
  const sizes = [a, b].filter(Boolean).map(p => ({ width: p[3], depth: p[4] }));
  return { title, note, season, hours, sizes, settings };
}

export const gardens = [
  bed(['오이 덩굴 아래', 'Under the cucumber vine'],
    ['차양의 중심을 동쪽으로 옮겨 보세요. 정원 한 칸의 폭과 길이는 1m예요.',
      'Slide the canopy center east. Each planter is a one-metre square.'],
    2, [12], [[1, 5], 4, 1, 4, 2]),
  bed(['북쪽 이끼밭', 'Moss in the north'],
    ['겨울에는 그늘이 길어요. 차양이 높으면 그늘이 북쪽으로 더 멀리 가요.',
      'Winter shadows reach far. Raise the canopy to send the shade farther north.'],
    0, [12], [3, 6, [.5, 2], 6, 2]),
  bed(['나팔꽃 골목', 'Morning glory lane'],
    ['오전의 그늘은 서쪽으로 치우쳐요. 차양의 중심과 그늘의 중심을 비교해요.',
      'Morning shade leans west. Compare the centers of the canopy and its shadow.'],
    1, [9], [[2, 5], [6, 3], 1.5, 2, 4]),
  bed(['오후의 딸기', 'Afternoon strawberries'],
    ['두 시각의 그늘을 모두 맞춰요. 높이를 바꾸면 아침과 오후의 간격도 변해요.',
      'Match both times. Raising a canopy increases the gap between morning and afternoon shade.'],
    2, [9, 15], [[6, 3], 4, [.5, 2], 4, 4]),
  bed(['이웃한 모종', 'Neighboring seedlings'],
    ['둘 중 하나만 햇빛을 가려도 그늘이에요. 차양의 테두리 색으로 둘을 구분해요.',
      'Either canopy can block the sun. Different outlines distinguish them.'],
    1, [10, 12], [[4, 2], 3, 1, 2, 4], [[1, 5], [2, 5], 1.5, 4, 2]),
  bed(['긴 겨울 오후', 'Long winter afternoon'],
    ['해가 기울면 그늘이 정원 밖으로 나가기도 해요. 정오의 모양도 확인하세요.',
      'Low sun can carry shade outside the garden. Check the noon pattern too.'],
    0, [12, 14], [[5, 2], [3, 6], [1.5, 1], 2, 2], [3, 6, [2, .5], 4, 2]),
  bed(['교차하는 두 띠', 'Crossing strips'],
    ['움직이는 그늘이 겹치면 한쪽 테두리가 사라져요. 세 시각의 빈 공간을 단서로 써요.',
      'Overlaps hide edges. Use the clear spaces across all three times as clues.'],
    2, [8, 12, 16], [[2, 4], [3, 5], 1, 6, 2], [[6, 3], [6, 3], 1.5, 2, 4]),
  bed(['마을의 공동 정원', 'The community garden'],
    ['아침과 오후의 간격으로 A의 높이를 찾고, 정오의 빈 칸을 남기며 두 차양을 맞춰요.',
      'Use the spread from morning to afternoon to find the height of A. Leave the noon gaps clear.'],
    1, [9, 12, 15], [[6, 3], [3, 5], [.5, 1.5], 4, 2], [[2, 5], [5, 3], 1, 2, 4])
];

export function footprint(roof, sky) {
  return { ...roof, x: roof.x + roof.h * sky.dx, y: roof.y + roof.h * sky.dy };
}

// Planters sample their center. A canopy edge blocks a grazing ray.
export function covers(rect, index) {
  const x = index % 7 + .5;
  const y = Math.floor(index / 7) + .5;
  return Math.abs(x - rect.x) * 2 <= rect.width + 1e-9 &&
    Math.abs(y - rect.y) * 2 <= rect.depth + 1e-9;
}

export function roofs(sizes, input) {
  return sizes.map((size, i) => {
    const key = i ? 'b' : 'a';
    return { ...size, x: input[key + 'x'], y: input[key + 'y'], h: input[key + 'h'] };
  });
}

export function shadeGarden(level) {
  const bed = gardens[level];
  const skies = bed.hours.map(hour => sun(hour, bed.season));
  const cells = Array.from({ length: 49 }, (_, i) => i);
  // Reuse each individual footprint while varying the other canopy.
  // The solver evaluates many pairs, but each rectangle has few poses.
  const masks = skies.map(() => new Map());
  function cover(roof, sky, i) {
    const key = [roof.x, roof.y, roof.h, roof.width, roof.depth].join('/');
    if (!masks[i].has(key)) {
      const shadow = footprint(roof, sky);
      masks[i].set(key, cells.map(index => covers(shadow, index)));
    }
    return masks[i].get(key);
  }
  function observe(inputs) {
    const canopies = roofs(bed.sizes, inputs);
    const samples = [];
    skies.forEach((sky, i) => {
      const a = cover(canopies[0], sky, i);
      const b = canopies[1] ? cover(canopies[1], sky, i) : a;
      for (let j = 0; j < 49; j++) samples.push(a[j] || b[j]);
    });
    return samples;
  }
  return { ...bed, skies, ...rig(spec, bed.settings, observe, (a, b) => a === b) };
}
