// Story characters are fictional. Each venue changes the waiting order,
// never the advertised service time of a dish.
export const guests = [
  {
    name: ['새벽 배달부', 'Dawn courier'], dish: ['백설기', 'White rice cake'], heat: 2,
    request: ['첫차에 실을 거예요. 보자기에 싸 주세요.', 'Wrap mine for the first bus.'],
    thanks: ['빈 배달통에 따뜻한 김이 서렸다.', 'Steam fogs the empty delivery box.'],
  },
  {
    name: ['등 만드는 아이', 'Lantern maker'], dish: ['단호박설기', 'Pumpkin cake'], heat: 4,
    request: ['달처럼 노란 걸로요. 등 안에 그릴 거예요.', 'A yellow moon, please. I want to draw it inside my lantern.'],
    thanks: ['종이등 한가운데에 호박빛 달이 떴다.', 'A pumpkin moon rises in the paper lantern.'],
  },
  {
    name: ['꽃집 주인', 'Florist'], dish: ['쑥버무리', 'Mugwort cake'], heat: 3,
    request: ['가게 문 열기 전에 쑥 향부터 맡고 싶네요.', 'I want the smell of mugwort before I open the shop.'],
    thanks: ['떡을 받던 손에 들국화 한 송이가 남았다.', 'A wild chrysanthemum changes hands for the cake.'],
  },
  {
    name: ['극장 영사기사', 'Projectionist'], dish: ['팥시루떡', 'Red bean cake'], heat: 5,
    request: ['필름 갈 때 나눠 먹게 팥을 듬뿍 올려 주세요.', 'Extra beans, please. We share between reels.'],
    thanks: ['매표소에 다음 상영 시간표가 붙었다.', 'The next showtime goes up at the ticket booth.'],
  },
  {
    name: ['야간 도예가', 'Night potter'], dish: ['밤설기', 'Chestnut cake'], heat: 3,
    request: ['가마 옆에 앉아서 한 알씩 골라 먹을래요.', 'I will sit by the kiln and pick out each chestnut.'],
    thanks: ['가마 옆 낡은 의자에 작은 접시가 놓였다.', 'A small plate rests on the old chair by the kiln.'],
  },
];

export const markets = [
  {
    title: ['첫차가 오기 전', 'Before the first bus'],
    intro: ['시루 하나와 빈 찬합 세 개로 아침 장사를 엽니다. 떡이 익는 동안 다음 사람 몫까지 꾸며 두세요.',
      'Open with one steamer and three lunch boxes. Prepare the next garnish while a cake cooks.'],
    end: ['첫차가 모퉁이를 돌자 꽃집 앞에 길게 늘어선 화분들이 드러났다.',
      'The bus turns the corner, revealing a long row of flowerpots.'],
    roster: [0, 2, 1], extra: [2, 1, 1],
  },
  {
    title: ['막간의 찻집', 'A tea room at intermission'],
    intro: ['영화가 잠시 멈추자 관객들이 몰려옵니다. 늦게 도착하는 손님의 주문은 표에 적힌 차례부터 준비할 수 있어요.',
      'The audience spills out at intermission. Start each order only when that customer arrives.'],
    end: ['불이 꺼지고, 창밖 흰 담에 무성 영화의 첫 장면이 비친다.',
      'Lights fade. A silent film flickers on the courtyard wall.'],
    roster: [1, 3, 0, 2], extra: [1, 2, 0, 0],
  },
  {
    title: ['가마를 지키는 밤', 'Watch by the kiln'],
    intro: ['마지막 손님은 가마를 떠날 수 없어 심부름꾼을 보냈습니다. 손님마다 도착과 약속 시간이 다릅니다.',
      'The potter sends a runner from the kiln. Watch both arrivals and deadlines.'],
    end: ['찬합 뚜껑을 닫을 때마다 가마 속에서 그릇 하나가 맑게 울렸다.',
      'Each closing lid finds an echo in the cooling kiln.'],
    roster: [2, 4, 1, 3, 0], extra: [2, 0, 1, 0, 0],
  },
];

export function tickets(book, day) {
  const market = markets[day];
  let seed = book.orders[day].seed + 71;
  function pick(n) {
    seed = seed * 48271 % 2147483647;
    return seed % n;
  }
  function shuffle(list) {
    for (let i = list.length - 1; i > 0; i--) {
      const j = pick(i + 1);
      [list[i], list[j]] = [list[j], list[i]];
    }
    return list;
  }
  // Reserve enough turns for a feasible batch. The morning stall has one
  // steamer, later stalls have two. Start each cake, then dress each box,
  // then serve the batch in order as the steaming times expire.
  const roster = shuffle(market.roster.slice());
  const size = day ? 2 : 1;
  const orders = [];
  let turn = 1;
  for (let index = 0; index < roster.length; index += size) {
    const batch = roster.slice(index, index + size);
    const start = turn;
    turn += batch.length * 2;
    for (const [j, id] of batch.entries()) {
      const guest = guests[id];
      const opens = day ? Math.max(1, start + j - pick(day === 1 ? 6 : 4)) : 1;
      turn = Math.max(turn, start + j + guest.heat);
      const due = turn + market.extra[index + j];
      orders.push({ ...guest, id, opens, due });
      turn++;
    }
  }
  return shuffle(orders);
}
