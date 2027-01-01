import { terrace } from './water.js';

function pot(name, need, rest = false) {
  return { name, need, rest };
}

function garden(title, request, harvest, rows, crops, days, capacity) {
  const plan = terrace(rows);
  const sunlight = days.map(day => crops.reduce((bits, _, i) =>
    day.includes(String.fromCharCode(65 + i)) ? bits | (1 << i) : bits, 0));
  return { title, request, harvest, plan, crops, sunlight, capacity };
}

export const gardens = [
  garden(
    ['빵집의 허브 창틀', 'Bakery windowsill'],
    ['빵에 얹을 허브를 키워요. 물통이 작아서 하루에 한 포기씩만 줄 수 있어요.',
      'Grow herbs for bread. The little tank holds enough for one pot each day.'],
    ['따뜻한 빵 위에서 허브 향이 퍼져요.', 'Fresh herbs perfume the warm loaf.'],
    [
      '.....',
      'A│*│B',
      '.....'
    ],
    [pot(['바질', 'Basil'], 2), pot(['타임', 'Thyme'], 1)],
    ['AB', 'A', 'B'], 1
  ),
  garden(
    ['사진관의 색채 표본', 'A study in color'],
    ['사진에 담을 꽃을 길러요. 팬지는 물을 주고 하루를 쉬어요.',
      'Grow flowers for a portrait. Pansies need a day off after watering.'],
    ['햇살에 드러난 꽃잎의 결이 사진에 그대로 담겼어요.',
      'The portrait caught every sunlit vein in the petals.'],
    [
      '..A..',
      '..─..',
      'B│*│C',
      '.....'
    ],
    [pot(['팬지', 'Pansy'], 2, true), pot(['수레국화', 'Cornflower'], 1), pot(['백일홍', 'Zinnia'], 1)],
    ['ABC', 'BC', 'AC', 'AB'], 1
  ),
  garden(
    ['바람길 모종대', 'Breezy nursery'],
    ['창틀을 따라 물길을 꺾어요. 두 화분에 한 번에 물을 보낼 수 있어요.',
      'Bend the channels around the sill. You can water two pots at once.'],
    ['새순 아래로 작은 물방울이 굴러요.', 'Droplets roll under the new leaves.'],
    [
      'A...B',
      '─...─',
      '┘│*│└',
      '..─..',
      '..C..'
    ],
    [pot(['민트', 'Mint'], 3), pot(['세이지', 'Sage'], 2, true), pot(['딜', 'Dill'], 2)],
    ['AB', 'ABC', 'AC', 'BC'], 2
  ),
  garden(
    ['옹기 위의 다육이', 'Succulents on clay'],
    ['옹기 네 개가 놓인 베란다예요. 물을 머금은 다육이는 다음 날 쉬게 해 주세요.',
      'Four clay pots line the balcony. Give each succulent a rest the day after a soak.'],
    ['직접 구운 화분에 작은 꽃이 피었어요.', 'A tiny flower opened in a handmade pot.'],
    [
      'A...B',
      '┌─┴│┐',
      '..*..',
      '└│┬─┘',
      'C...D'
    ],
    [pot(['돌나물', 'Stonecrop'], 2, true), pot(['염좌', 'Jade'], 2, true),
      pot(['알로에', 'Aloe'], 2, true), pot(['바위솔', 'Rock pine'], 2, true)],
    ['ABC', 'BCD', 'AB', 'ACD', 'BD'], 2
  ),
  garden(
    ['둘이 나눈 텃밭', 'Two halves of a garden'],
    ['간식으로 먹을 채소를 함께 길러요. 저녁에는 오른쪽 그늘이 길어져요.',
      'Grow a snack together. The shadow to the right gets longer each evening.'],
    ['두 그릇에 싱싱한 채소를 똑같이 나눠 담았어요.',
      'Two bowls hold equal shares of fresh greens.'],
    [
      '.A...B.',
      '.─...─.',
      '.├│*│┤.',
      '.─.─.─.',
      '.C.E.D.'
    ],
    [pot(['상추', 'Lettuce'], 2), pot(['치커리', 'Chicory'], 2),
      pot(['방울토마토', 'Cherry tomato'], 2), pot(['무', 'Radish'], 2, true), pot(['완두', 'Pea'], 2)],
    ['ABDE', 'BCE', 'ACD', 'BCE', 'AD'], 2
  ),
  garden(
    ['염색용 꽃밭', 'A dyer’s blossoms'],
    ['천 조각에 꽃으로 물을 들여요. 가운데 갈림길은 늘 열려 있어요.',
      'Grow dyes for scraps of fabric. The central crossing is always open.'],
    ['손수건 끝에 꽃빛이 스며들었어요.', 'Petal colors soaked into the hem of a handkerchief.'],
    [
      'A..B..C',
      '┌│┬│┴│┐',
      '..│─│..',
      'D│┼*┼│E',
      '.......'
    ],
    [pot(['홍화', 'Safflower'], 2, true), pot(['금잔화', 'Calendula'], 2),
      pot(['쪽', 'Indigo'], 3), pot(['치자', 'Gardenia'], 2, true), pot(['꼭두서니', 'Madder'], 2)],
    ['ACD', 'BCE', 'ADE', 'BCD', 'ACE', 'BD'], 2
  ),
  garden(
    ['책갈피가 될 잎', 'Leaves for bookmarks'],
    ['압화 책갈피를 만들 거예요. 양쪽 화분 뒤로 물을 더 보낼 수는 없어요.',
      'Grow pressed bookmarks. Water cannot pass through the pots at either end.'],
    ['잎맥이 비치는 책갈피를 어린이 책에 끼웠어요.',
      'A translucent leaf marks a page in a storybook.'],
    [
      'A..B..C',
      '┌│┐─└─┐',
      '..┴*┴..',
      'D│┘─└│E',
      '...F...'
    ],
    [pot(['토끼풀', 'Clover'], 2), pot(['제비꽃', 'Violet'], 2, true),
      pot(['고사리', 'Fern'], 2), pot(['나팔꽃', 'Morning glory'], 2),
      pot(['봉선화', 'Balsam'], 2, true), pot(['개망초', 'Fleabane'], 2)],
    ['ABDE', 'ACEF', 'BCDF', 'ADEF', 'BCEF', 'ABCD'], 2
  ),
  garden(
    ['온 가족의 쌈 채소', 'Greens for the whole family'],
    ['여섯 화분을 일주일 동안 돌봐요. 마지막 날까지 햇살을 잘 나눠 주세요.',
      'Care for six pots for a week. Make each sunny window count.'],
    ['할머니의 첫 쌈에 손주가 기른 깻잎을 한 장 얹었어요.',
      'A homegrown perilla leaf tops Grandma’s first wrap.'],
    [
      'A..B..C',
      '─..─..─',
      '└│┤*├│┘',
      '..─│─..',
      'D│┘─└│E',
      '...F...'
    ],
    [pot(['깻잎', 'Perilla'], 3, true), pot(['적상추', 'Red leaf lettuce'], 2),
      pot(['청경채', 'Bok choy'], 2), pot(['케일', 'Kale'], 3, true),
      pot(['겨자채', 'Mustard'], 2), pot(['쑥갓', 'Crown daisy'], 2)],
    ['ABCE', 'BCDF', 'ADE', 'BCDF', 'ACEF', 'ABDE', 'CDF'], 2
  )
];
