// Groups share a delivery window. Tickets keep their number even when the
// kitchen serves them in a different order. All stories and costs are fictional.
const ticket = (arrive,due,...meals) => ({ arrive, due, meals });

export const shifts = [
  {
    title: '첫 손님은 두 사람',
    story: '장 보러 가는 두 분이 김밥과 따뜻한 국을 함께 부탁합니다.',
    tip: '국을 먼저 올리고 끓는 동안 김밥을 마세요. 한 번에 두 그릇도 됩니다.',
    ending: '두 분이 국그릇을 비우고 장바구니를 챙겨 일어납니다.',
    orders: [
      ticket(2,3,'roll','soup'),
      ticket(3,4,'roll','soup')
    ]
  },
  {
    title: '버스 출발 전',
    story: '첫차 승객은 국수를, 기사님은 김밥을 찾습니다. 국수는 바로 내야 합니다.',
    tip: '완성 시각이 손님 도착보다 빠르면 면이 붑니다. 도착 두 칸 전에 시작하세요.',
    ending: '빈 그릇이 쌓이고 버스가 정류장을 빠져나갑니다.',
    orders: [
      ticket(1,2,'roll'),
      ticket(3,3,'noodle','noodle'),
      ticket(4,5,'roll','noodle')
    ]
  },
  {
    title: '비 오는 오일장',
    story: '비를 피한 상인들이 전을 나눠 먹습니다. 두 번째 상에는 국도 놓아야 합니다.',
    tip: '전 두 장은 함께 부칠 수 있습니다. 첫 장을 낸 다음 칸까지 둘째 장을 쓸 수 있어요.',
    ending: '비가 그치자 천막 밖에서 다시 호객 소리가 들립니다.',
    orders: [
      ticket(3,3,'pancake','bibim'),
      ticket(4,4,'pancake','soup'),
      ticket(5,6,'omelet','roll')
    ]
  },
  {
    title: '두 반의 소풍',
    story: '두 반이 시간차를 두고 옵니다. 두 번째 반을 위해 김밥을 미리 말아 두세요.',
    tip: '김밥을 완성한 뒤 세 칸까지 둘 수 있습니다. 두 번째 반의 달걀말이도 미리 준비할 수 있어요.',
    ending: '마지막 아이가 물통을 챙겨 줄 끝으로 달려갑니다.',
    orders: [
      ticket(3,4,'roll','roll','omelet'),
      ticket(6,6,'roll','roll','omelet'),
      ticket(7,8,'bibim','soup')
    ]
  },
  {
    title: '아침 배달 누락',
    story: '달걀 두 개가 덜 왔습니다. 한 번에 받으면 배달비를 아낄 수 있습니다.',
    tip: '장보기에도 한 칸이 듭니다. 달걀 두 개를 한 번에 사면 잔돈이 남아요.',
    ending: '주방에서 마지막 달걀 껍데기를 치웁니다.',
    cash: 1800,
    reserve: 500,
    short: { egg: 2 },
    orders: [
      ticket(3,4,'omelet','soup'),
      ticket(4,5,'roll','soup'),
      ticket(6,7,'bibim','omelet')
    ]
  },
  {
    title: '극장 막간',
    story: '공연이 쉬는 짧은 틈에 세 상을 냅니다. 막이 오르면 전부 자리를 뜹니다.',
    tip: '달걀말이를 먼저 만들고 뒤이어 전을 부치세요. 국수는 마지막에 맞춥니다.',
    ending: '다음 장면을 알리는 종이 울리고 객석 불이 꺼집니다.',
    orders: [
      ticket(4,5,'roll','omelet'),
      ticket(5,6,'bibim','soup'),
      ticket(6,6,'pancake','noodle')
    ]
  },
  {
    title: '시장 골목 공사',
    story: '길이 막히면 배달이 끊깁니다. 묶음으로 미리 받아 두세요.',
    tip: '밥과 채소, 육수를 한 번에 받아 배달비를 한 번만 내세요.',
    short: { rice: 1, greens: 1, stock: 1 },
    bundles: [['rice','greens','stock'],['rice','greens']],
    noMarket: [2,3,4,5],
    cash: 3400,
    reserve: 1000,
    ending: '공사가 끝나자 배달 자전거가 다시 골목을 지납니다.',
    orders: [
      ticket(2,3,'roll','soup'),
      ticket(4,6,'pancake','bibim'),
      ticket(6,7,'roll','noodle','noodle')
    ]
  },
  {
    title: '동호회 합석',
    story: '등산객과 자전거 모임이 합석합니다. 전을 부치는 동안 냄비를 두 번 돌리세요.',
    tip: '첫 상과 둘째 상의 달걀국은 한 냄비로 됩니다. 부추전도 두 장을 같이 부치세요.',
    ending: '서로 산길 정보를 나누던 두 모임이 다른 길로 떠납니다.',
    orders: [
      ticket(2,3,'soup','roll'),
      ticket(4,4,'pancake','soup'),
      ticket(5,5,'pancake','noodle'),
      ticket(6,7,'omelet','bibim')
    ]
  },
  {
    title: '항구의 교대 시간',
    story: '배가 들어올 때는 장을 볼 수 없습니다. 사리와 반죽, 달걀이 모자랍니다.',
    tip: '사리와 반죽을 묶어 사고 달걀 두 개는 따로 사세요. 첫 상은 김밥만 있어도 됩니다.',
    short: { noodles: 1, dough: 1, egg: 2 },
    bundles: [['noodles','dough'],['egg','noodles']],
    cash: 3600,
    reserve: 500,
    noMarket: [3,4,5,6],
    ending: '새벽 근무를 마친 이들이 빈 도시락을 들고 귀가합니다.',
    orders: [
      ticket(1,2,'roll'),
      ticket(4,5,'soup','bibim'),
      ticket(6,8,'noodle','pancake'),
      ticket(8,10,'omelet','omelet','roll')
    ]
  },
  {
    title: '골목 잔칫날',
    story: '이웃 네 팀이 차례로 들어옵니다. 두 번의 장보기와 세 조리 공간을 모두 챙기세요.',
    tip: '채소 두 개를 먼저 사고 국을 끓이세요. 두 번째 장보기는 길이 다시 열린 뒤에도 됩니다.',
    short: { greens: 2, rice: 1, egg: 1, noodles: 1 },
    cash: 4600,
    reserve: 1000,
    bundles: [['rice','egg','noodles'],['rice','greens','egg'],['noodles','greens']],
    noMarket: [2,3,4],
    ending: '마지막 상을 치우니 이웃들이 앞치마를 걷고 함께 설거지를 시작합니다.',
    orders: [
      ticket(3,4,'soup','roll'),
      ticket(5,6,'pancake','bibim','soup'),
      ticket(7,9,'omelet','noodle','noodle'),
      ticket(9,10,'roll','bibim','omelet')
    ]
  }
];
