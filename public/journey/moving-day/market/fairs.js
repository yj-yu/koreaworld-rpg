// Each compact listing reads "stall:what the visitor gives>what comes
// back". A plus joins lots in a single indivisible exchange. Stalls can
// return later asking for different goods, but stamp only once per fair.
const fairs = [
  {
    name: ['아침 식탁', 'Breakfast table'],
    request: ['빵을 구울 틀과 함께 나눌 쟁반을 구해 주세요.',
      'Find a baking tin and a tray for sharing the first batch.'],
    tip: ['두 물건이 한꺼번에 돌아오는 교환도 있어요.',
      'One exchange can bring home two items.'],
    start: 'bag+jar', target: 'pan+tray', stamps: 3, capacity: 4,
    rounds: [
      ['clay:jar>mug', 'book:bag>book', 'sew:mug>cloth'],
      ['hall:bag>lamp', 'play:book>toy+bell', 'bake:mug>tray'],
      ['garden:toy>pot', 'clay:bell>pan', 'book:lamp>album']
    ]
  },
  {
    name: ['인화실의 밤', 'After dark in the print room'],
    request: ['사진을 꽂을 사진첩과 작업대 한쪽을 밝힐 탁상등을 찾아요.',
      'Bring an album for the prints and a lamp for the workbench.'],
    tip: ['같은 가게라도 시간이 지나면 다른 제안을 해요.',
      'A returning stall can make a different offer.'],
    start: 'frame+cloth', target: 'album+lamp', stamps: 4, capacity: 3,
    rounds: [
      ['photo:frame>pen', 'sew:pen>scarf', 'book:cloth>bag', 'bake:cloth>tray'],
      ['clay:mug>lamp', 'hall:pen>clock', 'garden:bag>pot', 'sew:scarf>cloth'],
      ['photo:pot>album', 'play:tray>toy', 'book:clock>lamp', 'hall:scarf>mat']
    ]
  },
  {
    name: ['새싹 두 봉투', 'Two seed packets'],
    request: ['씨앗 두 봉투와 볕이 잘 드는 창가에 놓을 화분 하나가 필요해요.',
      'Bring two seed packets and a pot for the sunny window.'],
    tip: ['찻잔은 다음 차례에 구할 수 있어요. 텃밭 제안을 먼저 예약하세요.',
      'You can get a mug next round. Reserve the garden offer first.'],
    start: 'jar+bag', target: 'seed+seed+pot', stamps: 4, capacity: 4,
    rounds: [
      ['photo:bag>album', 'clay:jar>plate', 'garden:mug>seed+seed', 'sew:plate>fan'],
      ['book:plate>mug', 'play:album>bell', 'clay:jar>pot', 'hall:bag>box'],
      ['sew:bag>cloth', 'garden:box>pot', 'hall:cloth>pot', 'photo:bell>stand']
    ]
  },
  {
    name: ['공방 앞 소풍', 'A picnic outside the studio'],
    request: ['마당에 돗자리를 펴고 손으로 빚은 찻잔과 접시를 올리고 싶어요.',
      'Find a picnic mat for the yard, a mug and a handmade plate.'],
    tip: ['공방에서 두 가지를 한 묶음으로 받아요. 쟁반을 빵집에 보여 주세요.',
      'The studio asks for a pair. Try showing the bakery your tray.'],
    start: 'tray+box', target: 'plate+mug+mat', stamps: 5, capacity: 3,
    rounds: [
      ['bake:tray>jar+pan', 'clay:tray>plate', 'book:box>album', 'play:box>toy'],
      ['garden:pan>pot', 'photo:album>frame', 'clay:jar+pan>plate+mug', 'book:toy>book'],
      ['sew:cloth>mat', 'play:frame>bell', 'hall:frame>cloth', 'clay:pot>mug']
    ]
  },
  {
    name: ['놀이터의 종소리', 'The playground bell'],
    request: ['놀이가 끝나는 시간을 알릴 종과 돗자리, 어린 동생이 쓸 발판을 구해 주세요.',
      'Find a bell to signal the end of play, a mat and a step stool for the younger child.'],
    tip: ['물건이 넷이면 가방이 가득 차요. 팽이 하나는 마지막까지 남겨 두세요.',
      'Four items fill the bag. Keep a top until the final round.'],
    start: 'book+toy+bag', target: 'stool+mat+bell', stamps: 6, capacity: 4,
    rounds: [
      ['book:toy>lamp', 'play:book>toy+pen', 'bake:bag>pan', 'garden:toy>seed'],
      ['hall:lamp>stool', 'photo:pen>frame', 'play:pan>toy', 'book:bag>album'],
      ['garden:toy>pot', 'sew:bag>mat', 'clay:pen>jar', 'photo:album>clock'],
      ['bake:jar+toy>bell', 'clay:frame>plate', 'hall:pot>stool', 'play:clock>bell']
    ]
  },
  {
    name: ['수선실의 벽시계', 'The sewing room clock'],
    request: ['수선한 옷을 담을 가방과 보자기, 새 벽에 걸 시계를 부탁해요.',
      'Bring a bag and wrapping cloth for the mended clothes, plus a clock for the new wall.'],
    tip: ['회관은 탁상등을 찾아요. 사진 동아리가 오는 때까지 예약을 유지하세요.',
      'The hall needs a lamp. Keep its offer until the photo club arrives.'],
    start: 'scarf+yarn+tray', target: 'bag+cloth+clock', stamps: 6, capacity: 4,
    rounds: [
      ['garden:yarn>seed', 'sew:yarn>fan+cloth', 'photo:tray>stand', 'book:scarf>pen'],
      ['garden:pen>seed', 'play:fan>toy', 'hall:lamp>clock', 'sew:tray>bag'],
      ['book:toy>pen', 'photo:seed>lamp', 'bake:stand>pan', 'hall:tray>bell'],
      ['sew:lamp>bag', 'clay:fan>mug', 'garden:pan>pot', 'bake:tray+mug>bag']
    ]
  },
  {
    name: ['책방에 남길 물건', 'Things to keep at the bookshop'],
    request: ['사진첩에 이야기를 기록할 만년필과 시계를 구해요. 원래 있던 탁상등도 꼭 가져오세요.',
      'Find an album, a fountain pen and a clock. Be sure to bring the original lamp home.'],
    tip: ['받침대를 바꾼 쟁반이 두 물건으로 돌아와요. 네 번째 차례까지 탁상등을 지키세요.',
      'The tray from the stand trade can become two items. Keep your lamp through round four.'],
    start: 'book+lamp+box', target: 'album+clock+pen+lamp', stamps: 7, capacity: 5,
    rounds: [
      ['photo:book>frame+stand', 'bake:lamp>tray', 'hall:box>toy', 'sew:book>cloth'],
      ['clay:frame>jar', 'play:toy>bell', 'bake:stand>tray', 'garden:lamp>pot'],
      ['book:tray>album', 'clay:tray>jar+plate', 'garden:jar>clock', 'hall:bell>stool'],
      ['play:stool>toy', 'book:bell+plate>pen', 'sew:frame>album', 'photo:lamp>clock']
    ]
  },
  {
    name: ['여덟 이웃의 초대', 'Eight neighbours gather'],
    request: ['여덟 모임의 도장을 받고 세대가 함께 쓸 접시, 손종, 사진첩과 시계를 찾아요.',
      'Collect all eight stamps and bring a plate, bell, album and clock for the family gathering.'],
    tip: ['놀이터 모임은 한 번만 와요. 필요한 탁상등이 없더라도 제안을 예약할 수 있어요.',
      'The play group visits only once. Reserve its offer even if you lack a lamp.'],
    start: 'tray+box+cloth', target: 'plate+bell+album+clock', stamps: 8, capacity: 4,
    rounds: [
      ['sew:box>bag', 'bake:tray>pan+jar', 'book:box>pen', 'photo:cloth>frame'],
      ['hall:pan>clock', 'sew:cloth>bag', 'play:lamp>bell', 'clay:jar>plate'],
      ['photo:bag>album', 'book:pen>book', 'garden:bag>lamp', 'bake:jar>tray'],
      ['clay:pan+jar>plate+stand', 'sew:pen>scarf', 'photo:pen>album', 'garden:pan>seed'],
      ['book:album>pen', 'hall:stand>clock', 'bake:stand>tray', 'clay:seed>jar']
    ]
  }
];

function lots(text) {
  const result = {};
  for (const id of text.split('+')) result[id] = (result[id] || 0) + 1;
  return result;
}

function listing(text, round, index) {
  const [stall, exchange] = text.split(':');
  const [give, receive] = exchange.split('>');
  return { stall, round, index, give: lots(give), receive: lots(receive) };
}

export const marketCount = fairs.length;
export function fair(level) {
  if (!Number.isInteger(level) || level < 0 || level >= fairs.length) throw new RangeError('Unknown market');
  const day = fairs[level];
  const rounds = day.rounds.map((list, i) => list.map((text, j) => listing(text, i, j)));
  return { ...day, level, rounds, start: lots(day.start), target: lots(day.target) };
}
