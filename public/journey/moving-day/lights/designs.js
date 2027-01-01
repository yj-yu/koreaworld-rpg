import { panel } from './rays.js';

function scene(title, request, lesson, reveal, rows, directions) {
  return { title, request, lesson, reveal, plan: panel(rows, directions) };
}

export const scenes = [
  scene(
    ['오븐 옆 홍등', 'A lantern by the oven'],
    ['새벽 첫 손님이 빵집을 찾도록 위쪽 홍등을 켜 주세요.',
      'Light the red lantern above the oven for the first guest at dawn.'],
    ['사선 거울을 한 번 눌러 보세요. 오른쪽으로 오던 빛이 위쪽으로 꺾여요.',
      'Tap the diagonal mirror once. The rightward ray will turn upward.'],
    ['홍등 아래 갓 구운 빵 봉투가 놓였어요.', 'A warm paper bag waits under the red lantern.'],
    [
      '...r.',
      '.....',
      'R..\\.',
      '...#.'
    ], [1]
  ),
  scene(
    ['한 장의 노을', 'A sunset print'],
    ['서로 다른 조명 두 개로 노을빛 하나를 만들어요. 아랫집 창문은 어둡게 두세요.',
      'Compose a single sunset from two lights. Keep the downstairs windows dark.'],
    ['빨강과 초록이 같은 등에 닿으면 노랑이 돼요. 양쪽 빛을 모두 위로 꺾은 다음 가운데로 모아요.',
      'Red and green in the same lantern make yellow. Turn both rays up and then toward the middle.'],
    ['인화지에서 노을빛이 서서히 떠올랐어요.', 'A sunset slowly develops on the print.'],
    [
      '.\\.y./.',
      '.......',
      'R\\.#./G',
      '.......',
      '.z...z.'
    ], [1, 3]
  ),
  scene(
    ['무지개 화분', 'Rainbow pots'],
    ['세 화분 위에 빨강, 초록, 파랑을 하나씩 걸어 주세요.',
      'Hang one red, one green and one blue light over the pots.'],
    ['삼각 프리즘은 흰빛을 나눠요. 초록은 직진하고 빨강과 파랑은 반대쪽으로 가요. 누르면 두 색이 바뀌어요.',
      'The triangular prism separates white. Green continues straight. Tap to swap the red and blue sides.'],
    ['세 잎사귀가 서로 다른 색 그림자를 만들어요.', 'Each leaf casts a different colored shadow.'],
    [
      '...\\..r',
      '.......',
      'W..J..g',
      '.......',
      '.../..b'
    ], [1]
  ),
  scene(
    ['유약 빛깔 시험', 'Testing glazes'],
    ['흰 조명 하나로 세 가지 유약을 비춰요. 잠든 창은 깨우지 마세요.',
      'Show three glazes with one white lamp. Leave sleeping windows dark.'],
    ['점선 반거울은 빛을 직진시키면서 복사해 꺾어요. 색 필터를 누르면 빨강, 초록, 파랑 순으로 한 색만 통과해요.',
      'A dotted half mirror sends light both straight and around a corner. A filter cycles through red, green and blue, passing one color.'],
    [
      '슬며시 찻잔을 돌리면 유약 속 색이 달라 보여요.',
      'The glaze shifts as the teacup turns.'
    ],
    [
      '..r.z..',
      '..2....',
      '.......',
      'W.q.p3g',
      '....1..',
      '.......',
      '..z.b..'
    ], [1]
  ),
  scene(
    ['같은 색 종이별', 'Matching paper stars'],
    ['종이별에는 자홍빛을, 책상에는 초록빛을 보내요.',
      'Light the star in magenta and the desk in green.'],
    ['빨강과 파랑을 돌려 한곳에서 만나게 하세요. 서로 가로지르는 빛은 꺾이지 않아요.',
      'Bring red and blue back together. Rays crossing on empty tiles do not turn.'],
    ['책상에 앉은 둘의 손등에 똑같은 별이 맺혔어요.',
      'A matching star appears on each hand at the desks.'],
    [
      '...\\../',
      '....g..',
      '.......',
      'W..J\\.m',
      '.......',
      '....z..',
      '.../..\\'
    ], [1]
  ),
  scene(
    ['세 가지 실타래', 'Three spools'],
    ['노랑과 청록에 모두 초록이 필요해요. 남은 빨강은 바늘 상자를 비춰 주세요.',
      'Yellow and cyan both need green. Use the spare red to light the needle box.'],
    ['초록을 반으로 나누어 두 등에 보내요. 빨강도 직진과 반사를 모두 쓰고 파랑은 필터를 통과시키세요.',
      'Split green between two lanterns. Send red straight and reflected, then pass blue through its filter.'],
    ['작은 바늘귀까지 선명하게 보여요.', 'Even the eye of the needle is clear.'],
    [
      '..\\y...',
      'R.q...r',
      '.......',
      'G..q..c',
      '.......',
      '......1',
      '...z..B'
    ], [1, 1, 0]
  ),
  scene(
    ['밤에도 읽는 책', 'A book after dark'],
    ['책에는 흰빛을 비추고 위아래 표지에는 각기 다른 색을 남겨요.',
      'Give the book white light while keeping the two colored covers distinct.'],
    ['초록은 그대로 보내고 빨강과 파랑은 반거울로 복사해요. 복사한 빛을 가운데로 합치면 흰빛이 돼요.',
      'Let green through. Copy red and blue with half mirrors. Recombine the copies in the middle to make white.'],
    ['흰 페이지에 첫 줄이 또렷하게 떠올라요.', 'The first line stands out on a bright white page.'],
    [
      '...r...',
      '...q2./',
      '.......',
      'W..J..w',
      '.......',
      '...p1.\\',
      '...b...'
    ], [1]
  ),
  scene(
    ['두 줄의 가족 등불', 'A family of lanterns'],
    ['위아래에는 자홍, 가운데에는 초록을 켜고 양쪽 끝도 모두 맞춰요.',
      'Light magenta above and below, green in the middle and the correct colors on both sides.'],
    ['두 흰빛은 반대쪽에서 출발해요. 프리즘의 왼쪽과 오른쪽은 빛이 나아가는 방향을 기준으로 해요. 먼저 양끝 색을 확인하세요.',
      'The two lamps face opposite ways. Prism sides are relative to the incoming ray. Check the outer colors first.'],
    ['세 세대가 매단 일곱 개의 등이 한꺼번에 빛나요.',
      'Seven lanterns hung by three generations shine together.'],
    [
      '..\\.m./..',
      'r.p...p.b',
      '..2......',
      'W.L.g.J.W',
      '......2..',
      'b.q...q.r',
      '../.m.\\..'
    ], [1, 3]
  )
];
