// Fictional concert bookings using the coach sample. The order of the
// player IDs also fixes the tab order on the booking desk.
function date(title, venue, curtain, duration, budget, homes) {
  const crew = homes.map(([part, home, open = 360, close = 1420]) => ({ part, home, open, close }));
  return { title, venue, curtain, duration, budget, crew };
}

export const dates = [
  date(['막이 오르기 전에', 'Before the curtain'], 'gwangju', 900, 60, 76000, [
    [0, 'mokpo'], [2, 'yeosu'], [3, 'suncheon'],
  ]),
  date(['호수에 비친 조명', 'Lake reflections'], 'daejeon', 975, 65, 87000, [
    [0, 'jeonju', 510], [4, 'east'], [5, 'express', 450, 1360],
  ]),
  date(['섬에서 온 초대장', 'Island invitation'], 'mokpo', 855, 50, 85000, [
    [0, 'gwangju'], [1, 'jindo'], [5, 'wando'],
  ]),
  date(['첫차 타는 건반', 'Keys on the first coach'], 'jeonju', 900, 70, 215000, [
    [0, 'daejeon'], [4, 'gunsan'], [2, 'east'], [3, 'gwangju'],
  ]),
  date(['유성의 밤공기', 'Air of Yuseong'], 'yuseong', 955, 60, 285000, [
    [0, 'central'], [1, 'jeonju', 430], [2, 'gunsan'], [3, 'gwangju'],
  ]),
  date(['배꽃 아래 작은 무대', 'Beneath pear blossoms'], 'naju', 840, 65, 129000, [
    [0, 'mokpo'], [1, 'haenam'], [4, 'suncheon'], [5, 'yeonggwang'],
  ]),
  date(['여름 항구의 낮 공연', 'Summer harbour matinee'], 'yeosu', 810, 55, 151000, [
    [0, 'suncheon'], [2, 'gwangju'], [3, 'haenam'], [5, 'mokpo'],
  ]),
  date(['방울 소리 닿는 섬', 'Bells across the water'], 'jindo', 840, 75, 190000, [
    [0, 'mokpo'], [1, 'yeosu'], [2, 'gwangju'], [5, 'suncheon'],
  ]),
  date(['숲길을 따라', 'Along the forest trail'], 'suncheon', 910, 70, 221000, [
    [0, 'mokpo'], [1, 'central'], [3, 'gwangju'], [4, 'yeosu'], [5, 'wando'],
  ]),
  date(['두 번째 커튼콜', 'Second curtain call'], 'central', 960, 85, 235000, [
    [0, 'jeonju', 550], [2, 'gunsan', 510], [3, 'mokpo'], [4, 'yuseong', 600], [5, 'gwangju'],
  ]),
  date(['바다 건너 여섯 손', 'Six on the coast'], 'wando', 855, 65, 431000, [
    [0, 'haenam'], [1, 'mokpo'], [2, 'gwangju'], [3, 'suncheon'], [4, 'yeosu'], [5, 'daejeon'],
  ]),
  date(['다시 모인 골목 악단', 'The alley band reunites'], 'gwangju', 1020, 80, 207000, [
    [0, 'haenam', 540], [1, 'suncheon'], [2, 'east'], [3, 'mokpo', 600], [4, 'daejeon'], [5, 'jindo'],
  ]),
];
