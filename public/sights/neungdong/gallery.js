// Seoul Facilities Corporation photo guides under /open_content/childrenpark/guidance/:
// animal/zone_tropical.jsp and zone_bird2.jsp, nature/botanical.jsp and garden.jsp.
// KTO travelogue 4a46e8ce-1767-4112-b87e-3318198053bb describes the ramp,
// parrots and snakes and the left/right beds. Reconstruction before works
// (notice 8749). Dimensions, grades, bay order, specimen sizes and groupings
// are estimates, not a surveyed plan or a live inventory.
const { min, max, sin, cos } = Math;
const exhibits = {
  tropical: [
    [
      'squirrel',
      '다람쥐원숭이',
      'Saimiri',
      -1,
      7,
      1.665,
      0.918,
      '눈 둘레의 흰 무늬와 검은 입 주변을 보세요. 가느다란 꼬리는 가지 위에서 균형을 잡아 줘요.',
    ],
    ['marmoset', '코먼마모셋', 'Callithrix jacchus', 1, 0, 1.635, 0.725, '양쪽 귀의 흰 털과 꼬리의 어두운 고리를 찾아보세요.'],
    ['macaw', '금강앵무', 'Ara macao', -1, -21, 1.665, 1.16, '금강앵무는 휘어진 부리로 가지를 잡고 발을 옮겨요.'],
    ['python', '비단뱀', 'Python', 1, -27, 1.23, 1.67, '몸을 여러 겹으로 감았어요. 등 무늬를 따라 머리에서 꼬리까지 찾아보세요.'],
  ],
  aviary: [
    ['crane', '두루미', 'Grus japonensis', 1, 7, 1.11, 2.74, '빨간 정수리 아래로 검은 목과 흰 줄이 이어져요.'],
    [
      'pelican',
      '펠리컨',
      'Pelecanus',
      1,
      -1,
      1.03,
      2.35,
      '아래 부리에 달린 커다란 주머니를 보세요. 물고기를 잡을 때 그물처럼 펼쳐요.',
    ],
    ['heron', '해오라기', 'Nycticorax nycticorax', 1, -10, 0.89, 1.02, '해오라기는 물가에서 목을 짧게 접고 가만히 먹이를 기다려요.'],
  ],
  garden: [
    [
      'cactus',
      '선인장과 다육식물',
      'Cactaceae',
      -1,
      8,
      1.67,
      3.17,
      '둥근 선인장의 골을 따라 가시가 줄지어 있어요. 두꺼운 줄기가 물을 저장해요.',
    ],
    ['banana', '바나나', 'Musa', 1, 3, 2.24, 3.5, '커다란 잎 아래에 매달린 바나나 송이와 자주색 꽃을 찾아보세요.'],
    ['pine', '분재', 'Bonsai', -1, -2, 1.72, 2.13, '얕은 화분에서 줄기가 휘어 자라요. 층층이 펼친 가지를 살펴보세요.'],
    ['fall', '금강산 폭포', 'Geumgangsan', 1, -20, 1.59, 3.59, '작은 바위 봉우리 사이로 떨어지는 물줄기를 따라가 보세요.'],
    ['hanging', '공중식물', 'Tillandsia', -1, -24, 1.94, 2.79, '마른 가지에 매단 공중식물은 잎으로 수분을 받아들여요.'],
    ['roots', '수경식물', 'Hydroponics', 1, -28, 1.395, 2.46, '투명한 병 속에서 물을 향해 뻗은 가는 뿌리를 찾아보세요.'],
  ],
};

export function plan(id) {
  const end = id === 'aviary' ? -14 : -31;
  const floor = (z) => (id === 'aviary' ? 0 : min(3, max(0, (-z - 3) / 5)));
  // Every metre of the path shares its endpoints with the foundation and rail.
  const edge = (s, z) => s * (id === 'garden' ? 2.43 + 0.47 * sin(z * 0.51 + s * 1.3) : id === 'aviary' ? 2.65 : 2.3);
  const boundary = (s, z) => {
    const i = Math.floor(z);
    return edge(s, i) + (z - i) * (edge(s, i + 1) - edge(s, i));
  };
  const displays = exhibits[id].map(([kind, name, latin, side, z, h, d, note]) => {
    const edgeX = boundary(side, z),
      y = floor(z);
    const x = edgeX + side * (id === 'aviary' ? 3.35 : 1.76);
    return { kind, name, latin, side, z, y, h, d, note, x, edgeX, sign: edgeX - side * 0.55 };
  });
  return { id, end, displays, floor, boundary };
}

export function resident(pen, i, { body, head, tail, tip, neck }) {
  const { x, y, z, side, kind } = pen,
    monkey = !!tip;
  const level = { squirrel: 1.54, marmoset: 1.54, macaw: 1.547, crane: 0.27, pelican: 0.54, heron: 0.68 }[kind];
  const size = kind === 'marmoset' ? 0.74 : 1;
  const yaw = -side * (kind === 'crane' ? 0.301 : kind === 'pelican' ? 0.423 : monkey ? 0.54 : kind === 'heron' ? 0.388 : 0.255);
  body.position.set(x + side * i * 0.22, y + level, z - i * (kind === 'pelican' ? 1.42 : 1.03));
  body.rotation.y = i ? -side * 2.22 : yaw;
  body.scale.setScalar(size * (i ? 0.88 : 1));
  return {
    root: body,
    pen,
    pose(t) {
      const u = t * (monkey ? 1.63 : 0.74) + i * 4 + z;
      head.rotation.y = (monkey ? -side * 0.423 : 0) + 0.278 * sin(u) + 0.092 * sin(2.6 * u);
      head.rotation.x = 0.1 * cos(u * 1.84) + 0.18 * max(0, sin(u * 0.67)) ** 8;
      if (neck) neck.rotation.x = 0.19 * max(0, sin(u * 0.84)) ** 5;
      if (tail) tail.rotation.z = 0.23 * sin(u);
      if (tip) tip.rotation.z = 0.34 * sin(u - 0.7);
    },
  };
}
