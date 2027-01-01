import { field, rig, sun } from './solar.js';

const spec = {
  sill: field(['창턱 높이', 'Sill height'], 0, 1.5, .25),
  span: field(['유리 높이', 'Glass height'], .5, 2, .25),
  reach: field(['처마 길이', 'Eave reach'], 0, 1.25, .25),
  gap: field(['창 위 간격', 'Eave clearance'], 0, 1, .25)
};

function room(title, note, periods, sill, span, reach, gap) {
  return { title, note, periods, settings: { sill, span, reach, gap } };
}

export const rooms = [
  room(['창가의 고양이', 'Cat by the window'],
    ['창턱을 높이면 빛이 바닥 안쪽으로 옮겨가요. 빛줄기 사이의 타일을 살펴보세요.',
      'Raise the sill to move the patch deeper into the room. Watch the tiles between the rays.'],
    [[1, 12]], [.25, 1.25], 1, 0, 0),
  room(['작업대 위의 빛', 'Light at the bench'],
    ['유리가 높아지면 빛이 더 깊이 닿아요. 겨울에는 맞은편 벽까지 밝아져요.',
      'Taller glass lets light travel farther. Winter light can reach the far wall.'],
    [[0, 12]], 1, [.5, 2], 0, 0),
  room(['여름의 처마', 'Summer eaves'],
    ['처마가 길어지면 가파르게 들어오는 여름 햇살이 먼저 잘려요.',
      'Extending the eave cuts off steep summer rays first.'],
    [[2, 12], [1, 12]], .25, 2, [0, .5], 0),
  room(['겨울 아침 벽화', 'Winter morning mural'],
    ['창턱으로 밝은 띠의 시작점을, 유리 높이로 끝점을 맞춰요. 바닥 끝에서 벽으로 이어져요.',
      'Use the sill for the start of the band and the glass for its end. It wraps from floor to wall.'],
    [[0, 9], [0, 12]], [0, 1.25], [2, 1.25], 0, 0),
  room(['작은 독서실', 'The reading room'],
    ['봄과 여름의 빛 각도가 달라요. 봄의 밝은 부분을 남기면서 여름 햇살을 줄이세요.',
      'Spring and summer have different ray slopes. Keep the spring patch while trimming summer sun.'],
    [[1, 12], [2, 12]], [.25, 1], 2, [1, .5], .5),
  room(['떠 있는 덧지붕', 'Floating visor'],
    ['처마와 창 사이의 틈으로 빛이 들어와요. 같은 길이의 처마도 높이 들면 더 많은 빛이 지나가요.',
      'Raise the visor to admit more light without shortening it. Check both angles of incidence.'],
    [[0, 11], [1, 10], [2, 13]], .75, [.5, 1.75], [.25, .75], [.25, .75]),
  room(['두 계절의 전시장', 'Two-season gallery'],
    ['겨울 오전에는 낮은 빛이 벽을 타고 올라가요. 정오에 바닥의 그늘도 확인하세요.',
      'Low winter morning light climbs the wall. Inspect the floor shadows at noon as well.'],
    [[0, 9], [0, 12], [1, 12]], [1.5, .5], [.75, 2], [0, 1], .25),
  room(['사계절 다락', 'Year-round loft'],
    ['여름에는 눈부심을 줄이고 겨울에는 벽까지 밝혀요. 세 계절의 관측을 모두 만족하는 창을 찾으세요.',
      'Cut summer glare and light the wall in winter. Find a window fitting all three seasonal records.'],
    [[0, 10], [1, 12], [2, 12]], [0, 1], [1, 2], [1.25, .5], [0, .75])
];

// Section through a south-facing window. The window and eave are long
// east-west strips. A ray at height z inside crosses the pane at z+x*k.
export function opening({ sill, span, reach, gap }, sky) {
  if (sky.south <= 0 || sky.up <= 0) throw new RangeError('Sun must face the window');
  const slope = sky.up / sky.south;
  const head = sill + span;
  const eave = head + gap;
  const limit = eave - slope * reach;
  const top = Math.min(head, limit);
  return { sill, head, eave, top, slope, clear: top > sill };
}

export const tiles = Array.from({ length: 32 }, (_, i) =>
  i < 16 ? { x: (i + .5) / 4, z: 0 } : { x: 4, z: (i - 15.5) / 4 });

export function receives(aperture, tile) {
  const z = tile.z + tile.x * aperture.slope;
  return z > aperture.sill + 1e-9 && z < aperture.top - 1e-9;
}

export function landing(aperture, z) {
  const x = Math.min(4, z / aperture.slope);
  return { x, z: Math.max(0, z - x * aperture.slope) };
}

export function windowLight(level) {
  const card = rooms[level];
  const skies = card.periods.map(([season, hour]) => sun(hour, season));
  const observe = settings => skies.flatMap(sky => {
    const aperture = opening(settings, sky);
    return tiles.map(tile => receives(aperture, tile));
  });
  return { ...card, skies, ...rig(spec, card.settings, observe, (a, b) => a === b) };
}
