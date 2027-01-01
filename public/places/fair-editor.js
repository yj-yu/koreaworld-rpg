import { craft } from './fair-craft.js';
import { numbers } from './fair-numbers.js';
import { people } from './fair-people.js';
import {
  assignment, category, contacts, edit, editionKey, evidence,
  questionOrder, titleOrder, verified,
} from './fair-desk.js';

export const sections = [
  { name: '공방 취재', stories: craft },
  { name: '숫자 확인', stories: numbers },
  { name: '사진과 발언', stories: people },
];

function count(K, story) {
  const n = K.times(editionKey(story));
  return Number.isSafeInteger(n) && n >= 0 ? n : 0;
}

async function browse(K, ask) {
  const section = await ask(
    '박람회 소식지',
    '가상 편집부입니다. 서로 다른 두 출처로 확인하고 제목을 고르세요. 이곳의 기사는 게임 속 뉴스에 게시되지 않아요.',
    sections.map(({ name, stories }) => K.fill('{title} ({n}/3)', {
      title: K.tr(name), n: stories.filter(story => count(K, story)).length,
    })),
  );
  if (section < 0) return;
  const { name, stories } = sections[section];
  const index = await ask(name, '어떤 제보를 확인할까요?', stories.map(story =>
    count(K, story) ? K.fill('{title} (게재)', { title: K.tr(story.title) }) : story.title));
  return stories[index];
}

// Every page fits the existing three numbered choices on the side card.
export function card(K, state) {
  const { story, screen, cursor, minutes, quote, mistakes, withdrawals } = state;
  const { title, tip, headlines } = story;
  const { tr, fill } = K;
  const person = story.contacts[state.contact];
  const notes = evidence(state);
  const status = fill('남은 {n}분, 확인 {v}/2', { n: minutes, v: notes.length });
  switch (screen) {
    case 'tip':
      return [title, tip, ['취재를 시작할게요', '다른 제보 보기']];
    case 'rules':
      return [title, state.prepared
        ? '관련 부스 도장이 있어요. 준비 시간을 아껴 20분 동안 취재할 수 있어요. 한 번에 5분입니다.'
        : '인터뷰 한 번에 5분입니다. 15분 안에 두 출처를 확보하세요. 마감이 지나도 추가 취재는 가능해요.',
      ['취재 계속하기']];
    case 'contacts':
      return [status, '누구에게 물어볼까요? 이미 정리한 출처는 취재 수첩에서 확인할 수 있어요.',
        contacts(state).map(i => story.contacts[i].name)];
    case 'question':
      return [person.name, tip, [...questionOrder(state).map(i => person.interview[i][0]), '취재처 다시 고르기']];
    case 'classify':
      return [person.name, person.interview[quote][1],
        ['제보 관련 직접 근거', '처음 제보를 재전달', '관련 근거 부족']];
    case 'retry':
      return [person.name, '방금 답변을 잘못 분류했어요. 출처와 내용부터 다시 살펴보세요.', ['분류 다시 하기']];
    case 'filed':
      return [status, [
        '제보와 관련된 직접 관찰이나 기록이에요. 취재 수첩에 넣었어요.',
        '처음 제보와 출처가 같아요. 별도 확인으로 세지 않아요.',
        '이 답변에는 제보를 판단할 근거가 없어요. 다시 질문할 수 있어요.',
      ][category(state)], ['취재 계속하기', '취재 수첩 보기']];
    case 'notes':
    case 'archive': {
      const source = story.contacts[notes[cursor]];
      const text = source
        ? fill('{who} / {reply}', { who: tr(source.name), reply: tr(source.interview[0][1]) })
        : '아직 확인한 출처가 없어요.';
      const back = screen === 'archive' ? '취재 결과' :
        verified(state) || minutes === 0 ? '편집 회의로' : '취재 계속하기';
      return ['취재 수첩', text, cursor + 1 < notes.length ? [back, '다음 메모 보기'] : [back]];
    }
    case 'meeting':
      return verified(state)
        ? [status, '두 출처를 확인했어요. 근거가 뒷받침하는 제목을 고르세요.', ['기사 제목 고르기', '취재 수첩 보기']]
        : [status, '마감이 됐어요. 확인이 부족해요. 10분 더 취재하거나 현재 메모로 속보를 낼 수 있어요.',
          ['10분 더 취재하기', '현재 메모로 속보 내기']];
    case 'headline':
      return [title, verified(state)
        ? '두 출처를 확인했어요. 근거가 뒷받침하는 제목을 고르세요.'
        : '속보 제목을 고르세요. 독립된 두 출처가 없으면 확인되지 않은 속보를 거둬야 해요.',
      titleOrder(state).map(i => headlines[i])];
    case 'withdraw':
      return ['잘못 나간 속보',
        fill('{title}. 확인한 출처가 부족해요. 속보를 거두고 다시 취재하세요.', { title: tr(headlines[state.flash]) }),
        ['속보 철회 후 추가 취재']];
    case 'challenge':
      return ['바로잡습니다',
        fill('{title}. 독자가 근거를 물어왔어요. 확인한 범위에 맞게 제목을 바로잡으세요.', {
          title: tr(headlines[mistakes.at(-1)]),
        }), ['정정 제목 고르기', '취재 수첩 보기']];
    case 'reason':
      return ['정정 이유 확인', story.correction, ['정정문 함께 싣기']];
    case 'report':
      return [withdrawals || mistakes.length ? '정정 보도' : state.extensions ? '마감 후 보도' : '마감 안에 보도',
        headlines[0], ['취재 결과']];
    case 'outcome':
      return [fill('인터뷰 {n}회, 분류 다시 하기 {m}회', { n: state.calls, m: state.retries }),
        story.result, ['다른 제보 보기', '취재 수첩 보기']];
  }
}

export async function editBulletin(K, local, current, stamps) {
  const ask = async (head, text, actions) => {
    if (!current()) return -1;
    const i = await K.ask(head, text, actions, '편집부 나가기');
    return current() && Number.isInteger(i) && i >= 0 && i < actions.length ? i : -1;
  };
  if (local.state) {
    const i = await ask('박람회 소식지', local.state.story.title, ['취재 이어가기', '취재 메모 접고 다른 제보 보기']);
    if (i < 0) return;
    if (i === 1) local.state = null;
  }
  while (current()) {
    if (!local.state) {
      const story = await browse(K, ask);
      if (!story || !current()) return;
      local.state = assignment(story, stamps, count(K, story));
    }
    const state = local.state;
    const i = await ask(...card(K, state));
    if (!current() || i < 0) return;
    const event = edit(state, i);
    if (event === 'browse') local.state = null;
    if (event === 'publish') {
      // K.reward applies the usual repeat cooldown. No money or free stamps.
      await K.reward(editionKey(state.story), 35, { fx: 'fun', icon: '📰' });
    }
  }
}
