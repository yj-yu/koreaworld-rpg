import { element, button, select } from '../directory-controls.js';
import { residencyBadges, standing, stampAction } from './residence-book.js';
import { residencies, seasons } from './residencies.js';
import { workers } from './roster.js';
import { bills } from './revues.js';
import { lookup } from './venues.js';
import { traceResidency } from './residence-route.js';
import { label } from './ledger.js';
import { postcard } from './postcard.js';

function album(parent, t, rack) {
  const root = element('details', parent, null, 'st-album');
  const heading = element('summary', root);
  const gallery = element('div', root, null, 'st-record');
  let active = 0;
  function show() {
    gallery.replaceChildren();
    const records = rack.records();
    if (!records.length) {
      element('p', gallery, t('세 도시의 도장을 모으면 엽서가 여기에 보관됩니다.', 'Collect three stamps to keep a postcard here.'));
      return;
    }
    const choices = select(gallery, records.map(({ card }, i) =>
      [i, t(...seasons.get(card.id).name) + ' / ' + (card.ending + 1)]));
    choices.value = String(active);
    choices.onchange = () => { active = Number(choices.value); show(); };
    const { card, proof } = records[active];
    const canvas = element('canvas', gallery);
    canvas.width = 800;
    canvas.height = 450;
    postcard(canvas, t, card);
    element('p', gallery, t(...seasons.get(card.id).endings[card.ending]));
    for (const stop of card.stops) {
      const cast = stop.cast.map(id => t(...workers.get(id).name)).join(', ');
      element('strong', gallery, stop.day + ' / ' + t(...lookup.get(stop.at).city) + ' / ' + t(...bills.get(stop.call).title));
      element('small', gallery, cast + t(' / 관객 ', ' / Guests ') + stop.guests + t(' / 정확 ', ' / Exact ') + stop.perfect);
    }
    element('small', gallery, t('순회 일정의 불러오기 칸에서 이 기록을 재현할 수 있습니다.',
      'Replay this record with the import field in the tour ledger.'));
    const code = element('textarea', gallery);
    code.readOnly = true;
    code.value = proof;
    code.onfocus = () => code.select();
    code.setAttribute('aria-label', t('엽서의 순회 기록', 'Postcard tour record'));
  }
  root.ontoggle = () => { if (root.open) show(); };
  return () => {
    heading.textContent = t('순회 엽서 ', 'Tour postcards ') + rack.size + '/' + residencies.length * 3 +
      (rack.locked ? t(' / 이번 방문만 저장', ' / Session only') : '');
    if (root.open) show();
  };
}

export function residenceOffice(parent, t, rack, action) {
  const root = element('details', parent, null, 'st-residence');
  const title = element('summary', root);
  const list = select(root, residencies.map(story => [story.id, t(...story.name)]));
  list.setAttribute('aria-label', t('세 도시 장기 의뢰', 'Three-city commissions'));
  const plot = element('p', root);
  const pair = element('strong', root);
  const info = element('details', root);
  element('summary', info, t('도장 받는 방법', 'Collecting stamps'));
  for (const entry of [
    ['두 주역을 모두 모집하고 각 도시에서 지정한 공연을 함께 올리세요. 공연 다음 날부터 해당 도시에서 하루를 들여 도장을 받습니다.',
      'Sign both leads and cast them in the requested show in each city. Spend a day there after the show to collect its stamp.'],
    ['작은 무대는 장비 마모를 최대 3 줄입니다. 큰 무대는 수입이 높고 다음 도시에서 별 두 개 이상을 요구합니다.',
      'Small shows repair up to three wear. Large shows pay more and require two stars at the next stop.'],
    ['별 하나마다 1점, 큰 무대와 직접 지휘의 정확한 동작이 있으면 각각 1점을 더합니다. 합계 9점과 10점에서 결말이 바뀝니다.',
      'Each star counts once. Add one for a large show and one for at least one exact conducted cue. Endings change at nine and ten.'],
    ['엽서는 일정을 되돌려도 보관됩니다. 같은 결말에서는 높은 점수와 빠른 날짜를 우선합니다.',
      'Postcards survive undo. For each ending, higher scores and earlier performances take priority.'],
  ]) element('p', info, t(...entry));
  const itinerary = element('div', root, null, 'st-deck st-itinerary');
  const current = element('div', root, null, 'st-record st-stamp');
  const guide = element('details', root, null, 'st-itinerary-guide');
  element('summary', guide, t('남은 일정 시뮬레이션', 'Preview remaining dates'));
  element('p', guide, t('자동 배역으로 가능한 일정 하나를 찾습니다. 지휘 공연과 별도 연습을 이용하면 다른 일정도 가능합니다.',
    'The guide tries a cast and route. Other dates may work with conducting or additional lessons.'));
  const preference = select(guide, [['time', t('이동 시간 우선', 'Short travel')], ['fare', t('교통비 우선', 'Low fares')]]);
  const switches = element('div', guide, null, 'st-record');
  const suggestions = element('div', guide, null, 'st-record');
  const displayAlbum = album(root, t, rack);
  const plans = new Map();
  let state;
  function renderGuide() {
    if (!guide.open || guide.hidden || !state) return;
    const story = seasons.get(list.value);
    const sizes = plans.get(story.id);
    const preview = traceResidency(state, story, sizes, preference.value);
    suggestions.replaceChildren();
    if (preview.error) {
      const explanation = preview.error === 'cast' ? t('단원 구성을 바꿔야 합니다.', 'This cast cannot meet the brief.')
        : preview.error === 'quality' ? t('평점이 부족합니다.', 'Rating is too low.')
          : t('이 경로로는 시간이 부족합니다.', 'This route runs out of time.');
      element('strong', suggestions, (preview.index + 1) + ' / ' + explanation);
    } else {
      const end = standing(preview.state, story);
      element('strong', suggestions, t('예상 합계 ', 'Projected points ') + end.acclaim +
        t(' / 잔액 ', ' / Balance ') + preview.state.coins);
    }
    const first = preview.segments[0]?.steps[0];
    if (first) action(suggestions, t('첫 일정 진행 / ', 'Do first step / ') + label(t, first), first.action);
    for (const leg of preview.segments) {
      const rows = element('ol', suggestions);
      for (const step of leg.steps) {
        element('li', rows, step.day + ' / ' + t(...lookup.get(step.from).city) + ' / ' + label(t, step) + ' / ' + step.balance);
      }
    }
  }
  function render() {
    if (!state || !root.open) return;
    const story = seasons.get(list.value);
    const status = standing(state, story);
    const leads = story.leads.map(id => t(...workers.get(id).name));
    pair.textContent = leads.join(' + ') + t(' / 합계 ', ' / Total ') + status.acclaim;
    plot.textContent = t(...story.intro);
    itinerary.replaceChildren();
    switches.replaceChildren();
    if (!plans.has(story.id)) plans.set(story.id, [false, false, false]);
    const sizes = plans.get(story.id);
    for (const [i, stop] of story.stops.entries()) {
      const row = element('div', itinerary, null, 'st-record');
      const stamp = status.entries[i];
      const city = t(...lookup.get(stop.town).city);
      element('strong', row, (stamp ? '✓ ' : status.index === i ? '▸ ' : '') + city);
      if (stamp) {
        element('small', row, '★'.repeat(stamp.stars) + ' / +' + stamp.merit);
        element('p', row, t(...(stamp.large ? stop.full : stop.intimate)));
        continue;
      }
      const small = t(...bills.get(stop.small).title), large = t(...bills.get(stop.large).title);
      element('small', row, t('작은 무대 / ', 'Small / ') + small);
      element('small', row, t('큰 무대 / ', 'Large / ') + large);
      const field = element('label', switches, null, 'st-record');
      element('small', field, city);
      const toggle = select(field, [['0', small], ['1', large]]);
      toggle.value = sizes[i] ? '1' : '0';
      toggle.onchange = () => { sizes[i] = toggle.value === '1'; renderGuide(); };
    }
    current.replaceChildren();
    guide.hidden = status.complete;
    if (status.complete) {
      element('strong', current, t(...story.endings[status.ending]));
      return;
    }
    element('strong', current, '★'.repeat(status.required) + ' / ' + t(...status.stop.prompt));
    if (status.released) {
      element('small', current, t('주역과 작별했습니다. 이전 일정을 복원하거나 다음 순회에 도전하세요.',
        'A lead has left. Undo the farewell or try again next tour.'));
    } else if (status.missing.length) {
      element('small', current, t('모집할 단원 ', 'Recruit ') + status.missing.map(id => t(...workers.get(id).name)).join(', '));
    } else if (status.inTown) {
      for (const show of status.choices) {
        const name = show.day + ' / ' + t(...show.call.title) + ' / +' + show.merit;
        if (show.meets) action(current, t('도장 받기 / ', 'Collect stamp / ') + name, stampAction(story, show));
        else element('small', current, name + t(' / 별 부족', ' / Too few stars'));
      }
    }
    renderGuide();
  }
  guide.ontoggle = preference.onchange = renderGuide;
  root.ontoggle = list.onchange = render;
  return next => {
    state = next;
    rack.remember(state);
    displayAlbum();
    title.textContent = t('세 도시 장기 의뢰 ', 'Three-city commissions ') + residencyBadges(state)[0].value + '/' + residencies.length;
    render();
  };
}
