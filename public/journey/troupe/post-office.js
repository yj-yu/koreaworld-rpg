import { element, button, select } from '../directory-controls.js';
import { chapter, commissions, itinerary, readLetter } from './dispatch.js';
import { routes, follow } from './connections.js';
import { advance } from './circuit.js';
import { label } from './ledger.js';
import { days, lookup } from './venues.js';

function guide(parent, t, state, story, act) {
  const box = element('details', parent, null, 'st-letter-guide');
  element('summary', box, t('남은 날짜로 가능한 일정 보기', 'Preview a remaining itinerary'));
  element('small', box, t('예시는 필요할 때 거리 공연으로 경비를 마련합니다. 실제 일정에는 첫 행동만 추가할 수 있습니다.',
    'This example busks for fares as needed. You can add just its first action to the tour.'));
  const stage = chapter(state, story);
  const transport = select(box, [['fast', t('빠른 길', 'Fast travel')], ['cheap', t('저렴한 길', 'Low fare')]]);
  const first = select(box, story.offers.map((choice, i) => [i, t(...choice.label)]));
  const second = select(box, story.tasks.map((choice, i) => [i, t(...choice.label)]));
  first.disabled = stage.stage > 0;
  second.disabled = stage.stage > 1;
  first.value = String(stage.first ?? 0);
  second.value = String(stage.second ?? 0);
  const preview = element('div', box, null, 'st-record');
  function describe() {
    if (!box.open) return;
    const proposal = itinerary(state, story, {
      transport: transport.value, offer: Number(first.value), task: Number(second.value),
    }, { advance, routes, follow });
    preview.replaceChildren();
    if (!proposal) {
      element('span', preview, t('이 선택으로는 예시 일정을 찾지 못했습니다. 교통편이나 약속을 바꿔 보세요.',
        'No sample plan found. Try another route or promise.'));
      return;
    }
    const { actions, end } = proposal;
    element('strong', preview, t('마지막 날 ', 'Final day ') + (end.day - 1) + t(' / 잔액 ', ' / Balance ') + end.coins);
    const rows = element('ol', preview);
    for (const row of actions) {
      element('li', rows, row.day + ' / ' + t(...lookup.get(row.from).city) + ' / ' + label(t, row));
    }
    const firstAction = actions[0];
    button(preview, t('첫 행동만 진행 / ', 'Take first action / ') + label(t, firstAction), () => {
      act(advance(state, firstAction.action));
    });
  }
  transport.onchange = first.onchange = second.onchange = box.ontoggle = describe;
}

export function mailbag(parent, t, change, action) {
  const panel = element('details', parent, null, 'st-mailbag');
  const heading = element('summary', panel);
  const selection = select(panel, commissions.map(item => [item.id, t(...item.title)]));
  selection.setAttribute('aria-label', t('전할 편지', 'Travelling letter'));
  const page = element('div', panel, null, 'st-record');
  const album = element('details', panel);
  const caption = element('summary', album);
  const collection = element('div', album, null, 'st-deck');
  const city = at => t(...lookup.get(at).city);
  let state, picked = false;

  function render() {
    const chapters = commissions.map(story => chapter(state, story));
    const complete = chapters.filter(row => row.ending !== null).length;
    const nearby = chapters.findIndex(row => row.present);
    heading.textContent = t('세 도시의 편지 ', 'Three-city letters ') + complete + ' / ' + commissions.length +
      (nearby >= 0 && state.day <= days ? t(' / 이곳에 편지가 있습니다', ' / Letter here') : '');
    if (!panel.open) return;
    if (!picked && nearby >= 0) selection.value = commissions[nearby].id;
    caption.textContent = t('여행 기념품 ', 'Keepsakes ') + complete;
    collection.replaceChildren();
    commissions.forEach((story, i) => {
      const chapter = chapters[i];
      selection.options[i].text = (chapter.present ? '◆ ' : '') + t(...story.title) +
        (chapter.ending !== null ? ' ✓' : ' / ' + city(chapter.destination));
      if (chapter.ending !== null) {
        const card = element('div', collection, null, 'st-record');
        element('strong', card, t(...story.keepsake));
        element('span', card, t(...chapter.text));
      }
    });
    const i = selection.selectedIndex;
    const story = commissions[i];
    const current = chapters[i];
    page.replaceChildren();
    element('strong', page, t(...story.sender));
    const route = element('div', page, null, 'st-tools');
    for (const [n, id] of story.stops.entries()) {
      element('span', route, (current.stage > n ? '✓ ' : current.stage === n ? '→ ' : '') + city(id),
        state.at === id ? 'st-audience' : '');
    }
    if (current.first !== undefined) {
      element('small', page, t('가방 안 / ', 'In the bag / ') + t(...story.offers[current.first].carry));
    }
    for (const row of current.events) {
      element('small', page, row.day + ' / ' + city(row.from) + ' / ' + t(...readLetter(row)));
    }
    if (current.ending !== null) {
      element('strong', page, t('결말 ', 'Ending ') + (current.ending + 1) + ' / 4');
      element('p', page, t(...current.text), 'st-audience');
      return;
    }
    if (state.day > days) {
      element('span', page, t('이번 순회가 끝났습니다.', 'This tour has ended.'));
      return;
    }
    const next = current.destination;
    if (!current.present) {
      element('p', page, t('다음 편지는 이곳에서 만납니다. ', 'Find the next letter in ') + city(next));
    } else {
      element('p', page, t(...current.text));
      const command = 'letter:' + story.id + '.' + current.stage + '.';
      if (current.stage === 0) {
        element('strong', page, t(...story.question));
        story.offers.forEach((offer, index) => action(page, t(...offer.label), command + index));
      } else if (current.stage === 1) {
        element('strong', page, t(...story.dilemma));
        for (const [index, task] of story.tasks.entries()) {
          const need = task.need === 'street' ? t('거리 공연', 'Busk') : t('휴식과 수선', 'Rest and mend');
          if (!current[task.need]) {
            action(page, t('준비 / ', 'Prepare / ') + need, task.need === 'street' ? 'street' : 'mend');
          }
          action(page, t(...task.label), command + index);
        }
      } else {
        element('small', page, t('여기서 공연을 마친 뒤 편지를 읽습니다. 정식 공연을 하면 더 많은 관객이 함께합니다.',
          'Read the letter after a local performance. A full production draws a larger audience.'));
        if (!current.performance && !current.street) action(page, t('거리 공연', 'Busk'), 'street');
        action(page, t('마지막 편지 읽기', 'Read last letter'), command + '0');
      }
    }
    guide(page, t, state, story, change);
  }
  panel.ontoggle = render;
  selection.onchange = () => { picked = true; render(); };
  return tour => { state = tour; render(); };
}
