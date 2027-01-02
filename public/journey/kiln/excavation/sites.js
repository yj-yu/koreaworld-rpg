// Fictional kiln grounds. The maps and finds are game pieces, independent
// of the museum entries in the directory.
export const grounds = [
  {
    title: ['버드나무 물가', 'Willow bank'],
    story: ['굽을 깎은 자리에 찻잔 조각이 흩어져 있습니다. 줄 끝의 숫자를 따라가 보세요.',
      'Teacup fragments mark where the feet were trimmed. Read the totals along each edge.'],
    size: 4, seed: 231, counts: [3], tools: ['square'], allowance: 5,
    finds: [
      ['버들잎 잔', 'Willow cup'],
    ],
  },
  {
    title: ['소나무 장작터', 'Pine yard'],
    story: ['재가 날린 자리 아래 두 번째 층이 숨어 있습니다. 위층 조사를 마치고 아래층을 여세요.',
      'A second layer lies below the ash. Finish the upper survey to open it.'],
    size: 4, seed: 492, counts: [4, 5], tools: ['cross'], allowance: 7,
    finds: [
      ['솔방울 종지', 'Pinecone dish'],
      ['재유 국그릇', 'Ash glaze bowl'],
    ],
  },
  {
    title: ['다섯 칸 돌담', 'Five-bay wall'],
    story: ['담 안으로 들어온 빗물이 흙을 옮겼습니다. 대각선 탐색으로 모서리를 살펴보세요.',
      'Runoff carried soil inside the wall. Use diagonal scans to check the corners.'],
    size: 5, seed: 751, counts: [5, 5], tools: ['diagonal', 'cross'], allowance: 8,
    finds: [
      ['비늘무늬 접시', 'Scale-pattern plate'],
      ['빗금 물병', 'Slanted stripe bottle'],
    ],
  },
  {
    title: ['구름 고개', 'Cloud pass'],
    story: ['옛길을 따라 구름무늬가 든 파편을 모읍니다. 작은 사각 틀은 가장자리에서도 쓸 수 있습니다.',
      'Follow the old road for cloud motifs. The square frame can also scan along the edge.'],
    size: 5, seed: 183, counts: [6, 7], tools: ['square', 'diagonal'], allowance: 7,
    finds: [
      ['구름 주전자', 'Cloud kettle'],
      ['하늘빛 과반', 'Sky fruit tray'],
    ],
  },
  {
    title: ['노을 언덕', 'Sunset hill'],
    story: ['세 시대의 그릇이 한 언덕에 묻혀 있습니다. 조사 시간을 세 층에 나누어 쓰세요.',
      'Three generations of pottery lie on one hill. Share your survey time across all layers.'],
    size: 5, seed: 926, counts: [6, 5, 7], tools: ['cross', 'diagonal'], allowance: 11,
    finds: [
      ['매화 화병', 'Plum blossom vase'],
      ['꽃잎 합', 'Petal box'],
      ['붉은 흙 단지', 'Red clay jar'],
    ],
  },
  {
    title: ['달빛 가마터', 'Moonlit kiln'],
    story: ['마지막 가마의 밤 작업을 복원하세요. 한 번에 넓게 훑을지 좁게 가려낼지 선택할 수 있습니다.',
      'Reconstruct a night at the final kiln. Choose between wide sweeps and narrow checks.'],
    size: 5, seed: 621, counts: [7, 8, 8], tools: ['cross', 'diagonal', 'square'], allowance: 12,
    finds: [
      ['초승달 잔', 'Crescent cup'],
      ['별점 대접', 'Star bowl'],
      ['달항아리', 'Moon jar'],
    ],
  },
];

export const tools = {
  cross: {
    title: ['십자 탐색', 'Cross scan'],
    help: ['중심과 상하좌우를 셉니다.', 'Count the centre and its orthogonal neighbours.'],
    offsets: [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]],
  },
  square: {
    title: ['네 칸 탐색', 'Square scan'],
    help: ['선택한 칸부터 오른쪽 아래로 두 칸씩 셉니다.', 'Count a two by two square extending right and down.'],
    offsets: [[0, 0], [0, 1], [1, 0], [1, 1]],
  },
  diagonal: {
    title: ['대각선 탐색', 'Diagonal scan'],
    help: ['중심과 대각선으로 맞닿은 칸을 셉니다.', 'Count the centre and its diagonal neighbours.'],
    offsets: [[0, 0], [-1, -1], [-1, 1], [1, -1], [1, 1]],
  },
};

export function coordinate(size, index) {
  return String.fromCharCode(65 + index % size) + (Math.floor(index / size) + 1);
}

export function footprint(size, tool, cell) {
  if (!Object.hasOwn(tools, tool) || !Number.isInteger(cell) || cell < 0 || cell >= size * size) return [];
  const x = cell % size, y = Math.floor(cell / size);
  const cells = [];
  for (const [dx, dy] of tools[tool].offsets) {
    const u = x + dx, v = y + dy;
    if (u >= 0 && v >= 0 && u < size && v < size) cells.push(v * size + u);
  }
  return cells.sort((a, b) => a - b);
}

export function mask(cells) {
  return cells.reduce((bits, index) => bits | (1 << index), 0);
}

export function count(bits) {
  let total = 0;
  while (bits) {
    total++;
    bits &= bits - 1;
  }
  return total;
}

export function axes(size, buried) {
  const rows = Array(size).fill(0);
  const cols = Array(size).fill(0);
  for (let i = 0; i < size * size; i++) {
    if (!(buried & (1 << i))) continue;
    rows[Math.floor(i / size)]++;
    cols[i % size]++;
  }
  return { rows, cols };
}

function random(seed) {
  let value = seed >>> 0;
  return n => {
    value = (Math.imul(value, 1664525) + 1013904223) >>> 0;
    return Math.floor(value * n / 4294967296);
  };
}

function layout(size, pieces, rng) {
  const cells = Array.from({ length: size * size }, (_, i) => i);
  for (let i = cells.length - 1; i > 0; i--) {
    const j = rng(i + 1);
    [cells[i], cells[j]] = [cells[j], cells[i]];
  }
  const chosen = [];
  for (const cell of cells) {
    const { rows, cols } = axes(size, mask(chosen.concat(cell)));
    if (Math.max(...rows, ...cols) > 3) continue;
    chosen.push(cell);
    if (chosen.length === pieces) break;
  }
  return mask(chosen);
}

export function site(index, variant = 0) {
  if (!Number.isInteger(index) || !grounds[index] ||
      !Number.isInteger(variant) || variant < 0 || variant > 9999) return null;
  const ground = grounds[index];
  const { size, counts } = ground;
  const rng = random(ground.seed + Math.imul(variant, 2654435761));
  const layers = counts.map((pieces, depth) => {
    const buried = layout(size, pieces, rng);
    return { depth, pieces, buried, size, ...axes(size, buried) };
  });
  const base = counts.reduce((sum, n) => sum + 2 * n, 0);
  return { index, variant, ground, layers, limit: base + ground.allowance };
}
