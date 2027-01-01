// The market carts belong to fictional local clubs. Each keeps one
// running stamp for the visit, even when its requests change later.
export const neighbours = {
  bake: {
    name: ['골목 빵집', 'Alley bakery'], mark: '✿',
    greeting: ['반죽이 부푸는 동안 가게 앞에 자리를 폈어요.',
      'I set up out front while the dough rises.'],
    again: ['두 번째 빵이 나왔어요. 이번에는 뭘 바꿔 볼까요?',
      'The second batch is out. What shall we swap this time?'],
    thanks: ['가게 문 닫고 둘러앉을 때 쓸게요. 옆집에도 한 조각 남겨 둘까요?',
      'We’ll use this after closing. Shall I save a slice for next door?']
  },
  photo: {
    name: ['사진 동아리', 'Photo club'], mark: '◎',
    greeting: ['저 골목의 마지막 간판을 찍고 왔어요. 오늘 볕이 참 좋네요.',
      'We just photographed the last old sign on the lane. Such good light today.'],
    again: ['아까 건네준 물건도 사진에 담았어요. 여기, 한 장 더 볼래요?',
      'I took a picture of your last swap. Want to see another print?'],
    thanks: ['오늘 장터 사진을 인화하면 맨 먼저 보여 드릴게요.',
      'You’ll get the first look when we print the market photos.']
  },
  garden: {
    name: ['옥상 텃밭', 'Roof garden'], mark: '❀',
    greeting: ['창가에 빈자리가 있나요? 햇빛 한 뼘이면 충분해요.',
      'Have room by a window? A handspan of sunlight will do.'],
    again: ['자리를 조금 옮겼어요. 해가 들면 잎들이 고개를 들거든요.',
      'I moved the stall a little. The leaves perk up in the sun.'],
    thanks: ['다음 수확 때는 옥상으로 오세요. 첫 잎은 같이 따요.',
      'Come up for the next harvest. We can pick the first leaves together.']
  },
  clay: {
    name: ['도자기 공방', 'Clay studio'], mark: '◇',
    greeting: ['그릇마다 엄지 자국이 달라요. 누구 손에서 나왔는지 알아맞혀 보세요.',
      'Each bowl has its own thumbprint. Can you guess who made it?'],
    again: ['막내가 빚은 접시도 꺼내 놨어요. 모양이 제각각이죠?',
      'Our newest potter put out some plates. No two alike, are they?'],
    thanks: ['교실에 하나 부족했는데 잘됐네요. 오늘은 모두 자리가 있겠어요.',
      'We were one short in class. Now everyone can join in.']
  },
  play: {
    name: ['놀이터 모임', 'Play group'], mark: '☆',
    greeting: ['아이들이 직접 바꿀 물건을 골랐어요. 순서도 정했답니다.',
      'The children chose their own swaps. They even worked out whose turn is first.'],
    again: ['다시 오셨네요. 아이들이 다음 상자를 벌써 열었어요.',
      'Welcome back. The children have already opened the next box.'],
    thanks: ['오늘 놀이가 끝나면 정리도 우리가 할게요. 약속!',
      'We’ll put everything away after playtime. Promise!']
  },
  sew: {
    name: ['동네 수선실', 'Sewing circle'], mark: '✂',
    greeting: ['여기 단추가 다 다른 앞치마 보이죠? 한 집에 하나씩 모았어요.',
      'See the mismatched buttons on this apron? One from each household.'],
    again: ['방금 바느질을 마쳤어요. 안쪽에 작은 주머니도 달았죠.',
      'Just finished the stitching. I even added a tiny pocket inside.'],
    thanks: ['손때가 참 곱게 묻었네요. 오래오래 아껴 쓸게요.',
      'You’ve taken such good care of this. I’ll do the same.']
  },
  book: {
    name: ['작은 책방', 'Little bookshop'], mark: '▤',
    greeting: ['헌책에서 말린 잎을 찾았어요. 오늘은 어떤 이야기가 올까요?',
      'I found a pressed leaf in an old book. What story will come by today?'],
    again: ['금방 새 상자가 도착했어요. 책갈피는 제가 끼워 뒀고요.',
      'A fresh box just arrived. I slipped the bookmarks in myself.'],
    thanks: ['작은 책방 창가에 놓아둘게요. 다음에 와서 꼭 찾아보세요.',
      'It’ll be by the bookshop window. Look for it next time you visit.']
  },
  hall: {
    name: ['마을 회관', 'Village hall'], mark: '⌂',
    greeting: ['저녁에 한자리에 모여요. 빈손으로 오셔도 좋아요.',
      'We’re all meeting here tonight. You can come empty-handed.'],
    again: ['저녁 자리가 거의 다 찼어요. 의자를 더 꺼내야겠네요.',
      'Almost every seat is taken tonight. We may need more chairs.'],
    thanks: ['이웃들끼리 돌려 쓸게요. 필요한 날에는 언제든 들르세요.',
      'We’ll share it around. Drop by whenever you need it.']
  }
};

export const goods = {
  tray: ['쟁반', 'Tray'],
  jar: ['유리병', 'Jar'],
  pan: ['빵틀', 'Baking tin'],
  mug: ['찻잔', 'Mug'],
  bag: ['천 가방', 'Tote'],
  album: ['사진첩', 'Album'],
  frame: ['액자', 'Frame'],
  lamp: ['탁상등', 'Lamp'],
  pot: ['화분', 'Plant pot'],
  seed: ['씨앗 봉투', 'Seeds'],
  stool: ['발판', 'Step stool'],
  mat: ['돗자리', 'Picnic mat'],
  book: ['그림책', 'Picture book'],
  scarf: ['목도리', 'Scarf'],
  yarn: ['실타래', 'Yarn'],
  fan: ['부채', 'Fan'],
  clock: ['벽시계', 'Clock'],
  toy: ['나무 팽이', 'Top'],
  plate: ['접시', 'Plate'],
  box: ['나무 상자', 'Wooden box'],
  bell: ['손종', 'Handbell'],
  cloth: ['보자기', 'Wrapping cloth'],
  stand: ['받침대', 'Stand'],
  pen: ['만년필', 'Fountain pen']
};
