// Read the same patch calendar as rows.js. These are clues about the game
// scenery, not claims about the cultivar or picking date of a real farm.
import { orchardOn, pickingOf } from './calendar.js';
import { FRUITS } from './fruits.js';

const names = {
  apple: ['사과', 'Apple'], pear: ['배', 'Pear'], peach: ['복숭아', 'Peach'],
  persimmon: ['감', 'Persimmon'], grape: ['포도', 'Grape'], citrus: ['감귤', 'Mandarin'],
  yuja: ['유자', 'Yuja'], chestnut: ['밤', 'Chestnut'], plum: ['매실', 'Maesil'],
  jujube: ['대추', 'Jujube'], mulberry: ['오디', 'Mulberry'], kiwi: ['참다래', 'Kiwi'],
  fig: ['무화과', 'Fig'], berry: ['베리', 'Berry'],
};

// The Seogwipo walk follows one grove. Keep its calendar consistent but
// give each viewpoint a different subject: shape, fruit, then the next visit.
function citrusClue(id, now, en) {
  if (id === 'a') return en
    ? 'Trace the rounded crowns above the first row.'
    : '첫 줄 나무의 둥근 잎 윤곽을 따라가 보세요.';
  if (id === 'b') {
    if (now.picking) return en
      ? 'Count the orange fruit still hanging during harvest.'
      : '수확 중인 나무에 아직 매달린 주황빛 열매를 세어 보세요.';
    if (now.fruit > .01) return now.ripe > 0
      ? (en ? 'Look for orange tints among the dark leaves.' : '짙은 잎 사이로 주황빛이 도는 열매를 찾아보세요.')
      : (en ? 'Spot the small green fruit against the leaves.' : '잎과 빛깔이 비슷한 작은 초록 열매를 찾아보세요.');
    return en ? 'Compare the gaps between the leafy rows.' : '잎이 무성한 나무 사이로 보이는 줄 간격을 비교해 보세요.';
  }
  if (id === 'c') return now.picking
    ? (en ? 'After harvest, the trees will still be green.' : '수확이 끝난 뒤에도 나무는 초록빛을 간직해요.')
    : (en ? 'These rows stay green even at winter harvest.' : '겨울 수확철에도 이 나무들은 잎을 간직해요.');
}

export function observe({ id, fruit, look, treeZ }, day, en = false) {
  const kind = FRUITS[fruit];
  const now = orchardOn(fruit, look, day, treeZ);
  const name = names[kind.name][en ? 1 : 0];
  // Late citrus can start in January: day 376 in the orchard calendar
  // corresponds to day 11 on the game clock. Only count down close to harvest.
  const days = (pickingOf(fruit, look) - day + 365) % 365;
  const next = !now.picking && days > 0 && days <= 60
    ? en ? (days === 1 ? ' Harvest starts tomorrow.' : ' Harvest in ' + days + ' days.')
      : ' 수확까지 ' + days + '일 남았어요.'
    : '';
  const clue = kind.name === 'citrus' && citrusClue(id, now, en);
  const entry = (stage, detail) => ({
    title: name + ', ' + stage,
    detail: clue ? clue + next : detail,
  });
  if (now.picking) {
    return en
      ? entry('Harvest', 'Picking is under way. Watch the fruit thin out along the rows.')
      : entry('수확기', '수확이 한창이에요. 날이 지날수록 나뭇줄에 달린 열매가 줄어들어요.');
  }

  if (now.film) {
    return en
      ? entry('Reflective film', 'Look for bright strips on the ground between rows.' + next)
      : entry('반사 필름', '나무 사이 땅에 길게 깔린 밝은 반사 필름을 찾아보세요.' + next);
  }
  if (now.bloom > .25) {
    return en
      ? entry('Blossom', 'Look for pale flower clusters along the crowns.' + next)
      : entry('개화', '나무 윗부분을 따라 밝은 꽃이 모여 핀 곳을 살펴보세요.' + next);
  }
  // A bag date alone is insufficient: the renderer also needs hanging fruit.
  if (now.fruit > .01) {
    if (now.bags) return en
      ? entry('Fruit bags', 'Look for pale bags covering the fruit.' + next)
      : entry('봉지 씌우기', '열매에 씌운 밝은 봉지를 찾아보세요.' + next);
    if (now.ripe > 0) return en
      ? entry('Ripening', 'The fruit is taking on its mature colour.' + next)
      : entry('익는 열매', '푸르던 열매가 제 빛깔을 내기 시작했어요.' + next);
    return en
      ? entry('Young fruit', 'Look for small green fruit among the leaves.' + next)
      : entry('어린 열매', '잎 사이에 달린 작은 초록 열매를 찾아보세요.' + next);
  }
  if (now.cover) return en
    ? entry('Vine cover', 'Follow the outline of the film above the vines.' + next)
    : entry('포도 비가림', '덩굴 위로 비닐 지붕이 이어지는 모습을 살펴보세요.' + next);
  if (now.leaf <= .22) return en
    ? entry('Bare branches', 'Trace the branches to see how the rows are spaced.' + next)
    : entry('가지 관찰', '잎이 드문 가지를 따라 나무 사이의 간격을 살펴보세요.' + next);
  return en
    ? entry('Foliage', 'Compare the outlines of neighbouring rows.' + next)
    : entry('잎 관찰', '나란히 선 나무들의 잎이 어떤 윤곽을 만드는지 살펴보세요.' + next);
}
