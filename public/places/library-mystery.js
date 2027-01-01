// A shelf of interactive fiction. Loaded only after choosing the third novel.
// No global listeners, scene objects, timers or save keys of its own.
import { market } from './library-market.js';
import { river } from './library-river.js';
import { archive } from './library-archive.js';
import {
  choose, conflicts, newCase, profiles, readCount, remaining, rewardKey, traits,
} from './library-deduction.js';

export const volumes = [
  { title: '야시장의 불빛', chapters: market },
  { title: '강변의 하루', chapters: river },
  { title: '한옥 전시관', chapters: archive },
];

function headings(K, volume) {
  const { chapters, title } = volume;
  const n = chapters.slice(0, 3).filter(ch => readCount(K, ch)).length;
  const complete = n === 3 && readCount(K, chapters[3]);
  return K.fill(complete ? '{title} (완결)' : '{title} ({n}/3)', { title: K.tr(title), n });
}

function chapterTitle(K, chapter) {
  return K.fill('{title} (결말 {n}/4)', {
    title: K.tr(chapter.title), n: Math.min(4, readCount(K, chapter)),
  });
}

// K.ask can show three alternatives. Its separate close action always leaves
// the reader, including mid-puzzle. Returning to the shelf restores that page.
async function browse(K, ask) {
  const shelf = await ask(
    '사건을 푸는 책',
    '세 편을 풀면 마지막 편이 열려요. 다시 읽으면 단서와 결말이 달라져요.',
    volumes.map(v => headings(K, v)),
  );
  if (shelf < 0) return;
  const { chapters, title } = volumes[shelf];
  const first = chapters.slice(0, 3);
  if (first.every(ch => readCount(K, ch))) {
    const i = await ask(title, '마지막 사건을 펼칠까요?', [
      chapterTitle(K, chapters[3]), '앞의 세 편 읽기',
    ]);
    if (i < 0) return;
    if (i === 0) return chapters[3];
  }
  const i = await ask(title, '먼저 풀 사건을 골라요. 숫자는 찾은 결말 수예요.', first.map(ch => chapterTitle(K, ch)));
  return first[i];
}

export function page(K, state) {
  const { chapter, target, notes, screen, lead, pair, rejected } = state;
  const { title, story, outcomes, leads } = chapter;
  const { tr, fill } = K;
  const name = i => tr(outcomes[i][0]);
  const entries = traits(chapter, target);
  const note = notes.map(i => tr(entries[i])).join(', ');
  const candidate = i => fill('{who} ({traits})', {
    who: name(i), traits: traits(chapter, i).map(tr).join(', '),
  });
  const group = i => fill('{a} 또는 {b}', { a: name(i), b: name(i + 1) });
  switch (screen) {
    case 'cover':
      return [title, story, ['첫 단서 찾기', '다른 사건 고르기']];
    case 'search':
      return [
        title,
        notes.length ? fill('{note}. 다음에 조사할 곳은?', { note }) : fill('{n}번째 단서를 고르세요.', { n: 1 }),
        remaining(state).map(i => leads[i].source),
      ];
    case 'puzzle': {
      const { source, readings, choices } = leads[lead];
      return [source, readings[profiles[target][lead]], [...choices, '다른 곳 조사하기']];
    }
    case 'hint':
      return [leads[lead].source, leads[lead].hint, ['다시 추리하기', '다른 곳 조사하기']];
    case 'desk': {
      const choices = ['후보 대조하기'];
      if (notes.length === 2) choices.push('단서 하나 더 찾기');
      return ['수첩에 남긴 단서', note, choices];
    }
    case 'pairs':
      return ['어느 쪽을 살펴볼까요?', note, [group(0), group(2), '수첩 다시 보기']];
    case 'verdict':
      return [title, note, [candidate(pair * 2), candidate(pair * 2 + 1), '다른 두 후보 보기']];
    case 'contradiction':
      return [
        title,
        fill('{who}, 수첩과 맞지 않아요. 다시 확인할 단서는 {lead}입니다.', {
          who: name(rejected), lead: tr(leads[conflicts(state, rejected)[0]].source),
        }),
        ['다시 대조하기', '근거 다시 보기'],
      ];
    case 'ending':
      return [
        fill(notes.length === 2 ? '{title}, 단서 두 개로 해결' : '{title}, 단서 세 개로 해결', { title: name(target) }),
        outcomes[target][1],
        ['다음 사건 고르기', '달라진 단서로 다시 풀기'],
      ];
  }
}

export async function readMystery(K, bookmark, current) {
  const ask = async (title, text, actions) => {
    if (!current()) return -1;
    const i = await K.ask(title, text, actions, '여기까지 읽기');
    return current() && Number.isInteger(i) && i >= 0 && i < actions.length ? i : -1;
  };
  if (bookmark.state) {
    const i = await ask('사건을 푸는 책', bookmark.state.chapter.title, ['이어서 추리하기', '처음부터 고르기']);
    if (i < 0) return;
    if (i === 1) bookmark.state = null;
  } else if (!bookmark.intro) {
    const i = await ask('사건을 푸는 책', '단서 두 개로 네 후보 중 하나를 찾아요. 책을 덮어도 이번 방문 중에는 이어 읽을 수 있어요.', ['첫 단서 찾기']);
    if (i < 0) return;
    bookmark.intro = true;
  }
  while (current()) {
    if (!bookmark.state) {
      const chapter = await browse(K, ask);
      if (!chapter || !current()) return;
      bookmark.state = newCase(chapter, readCount(K, chapter));
    }
    const state = bookmark.state;
    const index = await ask(...page(K, state));
    if (index < 0 || !current()) return;
    const result = choose(state, index);
    if (result === 'shelf') bookmark.state = null;
    if (result === 'again') bookmark.state = newCase(state.chapter, readCount(K, state.chapter));
    if (result === 'solved') {
      // Only one reward path per chapter, including all alternative endings.
      // K.reward owns the repeat cooldown and the persistent completion count.
      await K.reward(rewardKey(state.chapter), 35, { fx: 'fun', icon: '📖' });
    }
  }
}
