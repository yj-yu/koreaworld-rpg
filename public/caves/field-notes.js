// Clues refer to the same formations as sightLines. Distances and
// observation stops belong to the game trail, not a real cave survey.
const clues = {
  mite: '바닥에서 위로 자라는 돌 하나를 찾아보세요',
  mites: '작은 돌기둥이 무리 지어 솟은 바닥을 찾아보세요',
  tites: '바닥 대신 천장에서 자라는 큰 고드름 모양을 찾아보세요',
  straw: '끝에 물이 맺히는 가느다란 대롱을 찾아보세요',
  column: '위와 아래에서 자라다 서로 만난 기둥을 찾아보세요',
  throne: '왕이 앉을 의자를 닮은 돌을 찾아보세요',
  rim: '물웅덩이가 층층이 계단을 이룬 곳을 찾아보세요',
  pearl: '진주와 달걀을 한자리에서 찾아보세요',
  flow: '벽에서 흘러내리다 돌이 된 폭포를 찾아보세요',
  curtain: '기울어진 천장 아래에 드리운 얇은 막을 찾아보세요',
  bacon: '붉은 줄무늬가 비치는 얇은 돌을 찾아보세요',
  coral: '바닷속 산호를 닮은 벽을 찾아보세요',
  flower: '꽃잎처럼 사방으로 뻗은 결정을 찾아보세요',
  channel: '천장에 남은 옛 물길을 찾아보세요',
  falls: '물이 높은 곳에서 떨어지는 곳을 찾아보세요',
  drowned: '한때 물 밖에서 자랐던 돌을 물속에서 찾아보세요',
  soot: '피란 때 피운 불의 흔적으로 전해지는 곳을 찾아보세요',
  lines: '용암의 옛 높이를 알려 주는 벽의 줄을 찾아보세요',
  shelf: '벽에 붙어 굳은 용암 선반을 찾아보세요',
  raft: '용암을 타고 떠내려온 바위를 찾아보세요',
  toes: '녹은 천장에서 짧게 매달린 돌을 찾아보세요',
  lavacolumn: '천장에서 쏟아진 용암이 세운 기둥을 찾아보세요',
  pillar: '용암이 갈라져 흐른 자리에 남은 기둥을 찾아보세요',
  lake: '길 옆으로 물이 고여 있는 곳을 찾아보세요',
  vein: '석영 속에 금이 든 줄기를 찾아보세요',
  cart: '광석을 나르던 수레를 찾아보세요',
  seats: '관객이 모여 공연을 보는 공간을 찾아보세요',
  casks: '서늘한 곳에서 와인을 보관하는 통을 찾아보세요',
};

const chapters = ['모양 찾기', '순서 찾기', '거리와 모양'];

// All three walks use only the existing observation points. The second
// visits alternate points on return and the third fills the gaps.
// Every leg starts from the last answer, even after a save and reload.
export function makeNotebook(cave) {
  const stops = cave.sights.slice().sort((a, b) => a.at - b.at);
  if (stops.length < 3 || stops.some((s, i) => !clues[s.k] || !Number.isFinite(s.at) ||
      s.at <= 0 || s.at >= cave.open || (i && s.at - stops[i-1].at <= 10))) return null;
  const outward = stops.map((_, i) => i);
  const backward = outward.slice().reverse();
  // Round transitions share their starting sight. A player must physically
  // visit another point before a second answer can be recorded.
  // Read the even steps on the way back and fill gaps on the
  // following walk. Starting from the last visit keeps every move nonzero.
  const inward = backward.filter(i => i % 2 === 0 && i !== stops.length - 1);
  const skipped = outward.filter(i => i % 2 && i !== stops.length - 1);
  const order = [outward, inward, skipped.concat([stops.length - 1])];
  const signature = stops.map(s => s.at + ':' + s.k).join('/');
  return { stops, signature, order };
}

// Store only the number of consecutive matches. A changed catalogue
// invalidates this run, never the existing sights, ticket or day stamps.
function load(book, slot) {
  const saved = slot.caveNotes;
  if (saved != null && saved.version !== 1) return null;
  const length = book.order.reduce((n, route) => n + route.length, 0);
  const ok = saved?.trail === book.signature && Number.isInteger(saved.matches) &&
    saved.matches >= 0 && saved.matches <= length;
  return { matches: ok ? saved.matches : 0, length };
}

function locate(book, matches) {
  const { order } = book;
  for (let chapter = 0; chapter < order.length; chapter++) {
    const path = order[chapter];
    if (matches < path.length) {
      const index = path[matches];
      return { chapter, step: matches + 1, total: path.length, index };
    }
    matches -= path.length;
  }
  return null;
}

function distanceLine(target, here) {
  const m = Math.abs(target.at - here.at);
  return [target.at < here.at ? '입구 쪽 약 {m}m에 있는 지점이에요' : '안쪽으로 약 {m}m 떨어진 지점이에요', { m }];
}

function cluesFor(book, target, here, L) {
  const { stops } = book;
  const { chapter, step, total, index } = target;
  const goal = stops[index];
  const title = L(chapters[chapter]);
  const lines = [];
  if (chapter === 1) {
    const delta = index - stops.indexOf(here);
    const key = delta < 0 ? '게임 탐방로에서 입구 쪽으로 {n}번째 관찰 지점을 찾으세요' :
      '게임 탐방로에서 안쪽으로 {n}번째 관찰 지점을 찾으세요';
    lines.push(['{title} {step}/{total}. {clue}', { title, step, total, clue: L(key, { n: Math.abs(delta) }) }]);
  } else {
    lines.push(['{title} {step}/{total}. {clue}', { title, step, total, clue: L(clues[goal.k]) }]);
    if (chapter === 2) lines.push(distanceLine(goal, here));
    else {
      const alike = stops.filter(s => s.k === goal.k);
      if (alike.length === 2) {
        lines.push([alike[0] === goal ? '같은 모양 중 입구와 가까운 쪽이에요' : '같은 모양 중 안쪽에 있어요', {}]);
      } else if (alike.length > 2) lines.push(distanceLine(goal, here));
    }
  }
  return lines;
}

// The player can always read the original label. A second look at a
// missed clue gives the name instead of charging a retry or resetting.
export function noteSight(book, slot, here, L) {
  const result = { changed: false, lines: [] };
  if (!book || !book.stops.includes(here)) return result;
  const run = load(book, slot);
  if (!run || run.matches === run.length) return result;
  const target = locate(book, run.matches);
  const goal = book.stops[target.index];
  if (goal === here) {
    run.matches++;
    slot.caveNotes = { version: 1, trail: book.signature, matches: run.matches };
    result.changed = true;
    if (run.matches === run.length) {
      result.lines.push(['{title} 완료. 모든 관찰 지점을 찾았어요', { title: L('동굴 탐구 수첩') }]);
      return result;
    }
    if (target.step === target.total) {
      result.lines.push(['{title} 완성. 동굴 탐구 수첩 {n}/{total}', {
        title: L(chapters[target.chapter]), n: target.chapter + 1, total: chapters.length,
      }]);
    } else {
      if (run.matches === 1) result.lines.push(['동굴 탐구 수첩을 시작했어요. 단서에 맞는 곳을 살펴보세요', {}]);
      else result.lines.push(['수첩 단서와 일치해요. {n}/{total}', { n: target.step, total: target.total }]);
    }
    result.lines.push(...cluesFor(book, locate(book, run.matches), here, L));
  } else {
    result.lines.push(['다음 목표는 {name}이에요', { name: L(goal.ko) }], distanceLine(goal, here));
  }
  return result;
}
