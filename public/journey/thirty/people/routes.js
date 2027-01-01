// These are stage schedules in a fictional Seoul. None of the locations,
// bus codes or departure times represent a live public transport service.
function line(start, origin, crossing, interval, light, stops, scene, colors, landmark) {
  const [hours, minutes, seconds] = start.split(':').map(Number);
  const [at, period, green, phase] = light;
  return {
    start: hours * 3600 + minutes * 60 + seconds,
    origin, crossing, interval, scene, colors, landmark,
    signal: { at, period, green, phase },
    stops: stops.map(([name, travel]) => ({ name, travel }))
  };
}

export const routes = [
  line('18:12:00', ['망원동 골목장터 입구', 'Mangwon market gate'], ['벽돌 사거리', 'Brick crossroads'],
    480, [85, 90, 55, 12],
    [
      [['버드나무 길', 'Willow lane'], 245],
      [['둑길 환승터', 'Embankment interchange'], 375],
      [['파란 대문 앞', 'Blue gate'], 525]
    ],
    ['시장 천막이 차례로 접혀요. 건너편 빵집에서 누군가 봉투를 안고 나왔어요.',
      'Market awnings fold one by one. Someone comes out of a bakery across the road, holding a bag.'],
    ['#753c61', '#f4a17b', '#453656'], 'river'
  ),
  line('18:43:30', ['신설동 종이골목', 'Sinseol paper alley'], ['재봉틀 사거리', 'Sewing crossroads'],
    540, [72, 100, 60, 9],
    [
      [['무대 뒤편', 'Backstage lane'], 215],
      [['가로수 환승터', 'Tree row interchange'], 320],
      [['옷감 골목', 'Fabric alley'], 450]
    ],
    ['종이 가게들이 셔터를 내려요. 횡단보도 건너 작은 상자가 팔 사이에서 흔들려요.',
      'Paper shops lower their shutters. A tiny box sways in someone’s arms across the crossing.'],
    ['#404578', '#df8d80', '#333452'], 'shops'
  ),
  line('19:04:10', ['성수동 구두골목', 'Seongsu shoe lane'], ['창고 건널목', 'Warehouse crossing'],
    420, [93, 110, 70, 61],
    [
      [['자투리 천 가게', 'Fabric scraps shop'], 210],
      [['유리 계단', 'Glass steps'], 395],
      [['오래된 공장 앞', 'Old factory'], 580]
    ],
    ['공장 유리가 붉게 물들어요. 보도 끝에서 운동화 끈이 풀린 사람이 잠깐 멈췄어요.',
      'The factory windows glow red. At the end of the pavement someone pauses over an untied shoe.'],
    ['#544170', '#ed7e61', '#353055'], 'factory'
  ),
  line('19:38:00', ['연희동 우산수선대', 'Yeonhui umbrella stall'], ['빗물 정원 앞', 'Rain garden'],
    720, [110, 95, 47, 42],
    [
      [['우체통 삼거리', 'Postbox fork'], 275],
      [['서쪽 도서관', 'West library'], 435],
      [['분수 골목', 'Fountain lane'], 605]
    ],
    ['비가 그친 뒤예요. 건너편에서 우산 세 자루를 겨드랑이에 낀 사람이 손을 들어요.',
      'The rain has stopped. Across the road a person with three umbrellas under one arm lifts a hand.'],
    ['#253f6c', '#6a98a9', '#213958'], 'rain'
  ),
  line('20:06:20', ['상도동 달계단', 'Sangdo moon steps'], ['언덕 중턱', 'Hillside crossing'],
    600, [96, 120, 62, 23],
    [
      [['낮은 옥상', 'Low roofs'], 255],
      [['흰 담장', 'White wall'], 385],
      [['별마루 환승터', 'Star ridge interchange'], 565]
    ],
    ['골목의 불이 비탈을 따라 올라가요. 한쪽 어깨에 긴 통을 멘 사람이 언덕을 내려와요.',
      'Lights climb the hillside. Someone carrying a long tube over one shoulder comes down the slope.'],
    ['#272d62', '#a36e98', '#292645'], 'hill'
  ),
  line('20:47:15', ['창동 작은연습실', 'Chang rehearsal rooms'], ['철길 너머', 'Rail crossing'],
    660, [82, 100, 65, 49],
    [
      [['악기 골목', 'Instrument lane'], 265],
      [['육교 아래', 'Footbridge'], 455],
      [['야간 교실', 'Night classes'], 625]
    ],
    ['연습실 창에서 박수를 치는 손이 보여요. 골목에서 악보철을 든 사람이 나와요.',
      'Clapping hands appear at the rehearsal room window. Someone steps out with a folder of music.'],
    ['#182450', '#845689', '#262645'], 'rail'
  ),
  line('21:52:45', ['문래동 쇳가루 길', 'Mullae iron lane'], ['굴뚝 사거리', 'Chimney crossroads'],
    840, [100, 115, 58, 54],
    [
      [['작업장 뒷문', 'Workshop back gate'], 255],
      [['공구 환승터', 'Tool market interchange'], 425],
      [['야간 매점', 'Night kiosk'], 645]
    ],
    ['철판을 세워 두던 소리가 멎었어요. 주머니를 움켜쥔 사람이 가로등 아래로 나와요.',
      'The clatter of stacked sheet metal stops. Someone under a streetlamp grips a pocket.'],
    ['#182643', '#725168', '#222840'], 'factory'
  ),
  line('23:52:30', ['잠실동 강바람 쉼터', 'Jamsil riverside shelter'], ['다리 남쪽', 'South bridge crossing'],
    900, [115, 100, 63, 7],
    [
      [['강변 계단', 'River steps'], 285],
      [['지하도 입구', 'Underpass entrance'], 485],
      [['은행나무 길', 'Ginkgo row'], 695]
    ],
    ['강 건너 창이 하나둘 꺼져요. 편의점 불빛에서 빠져나온 작은 보랏빛 상자가 가까워져요.',
      'Lights across the river blink out one by one. A violet box emerges from a lit shop and draws closer.'],
    ['#101d40', '#49416e', '#182442'], 'bridge'
  )
];
