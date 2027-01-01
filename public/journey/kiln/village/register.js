import { button, element, select } from '../../directory-controls.js';
import { seasons, skies, villages } from './stories.js';
import { months, projects, replay, ribbons } from './year.js';
import { landscape } from './landscape.js';

export function calendarPage(root, t) {
  const cover = element('details', root, null, 'kc-year-guide');
  element('summary', cover, t('열두 달 날씨와 주문서', 'Weather and orders for the year'));
  const calendar = element('div', cover, null, 'kc-year-calendar');
  return (plan, state, text) => {
    calendar.replaceChildren();
    for (const [season, order] of plan.requests.entries()) {
      const card = element('article', calendar, null, 'kc-card');
      const receipt = state.receipts.find(r => r.season === season);
      const due = (season + 1) * 3;
      element('strong', card, t(...seasons[season]) + ' / ' +
        (receipt ? '✓ ' + text.date(receipt.month) : t('납품 기한 ', 'Due ') + text.date(due - 1)));
      element('p', card, t(...plan.village.plot[season]));
      element('p', card, text.pieces(order));
      for (let i = due - 3; i < due; i++) {
        const day = element('div', card, text.date(i) + ' / ' + t(...skies[plan.weather[i]]));
        if (state.month === i) day.setAttribute('aria-current', 'date');
      }
    }
  };
}

export function honours(root, t) {
  const box = element('div', root, null, 'kc-year-ending');
  const medals = element('div', box, null, 'kc-year-medals');
  const story = element('p', box);
  const recap = element('small', box);
  const trophy = element('details', root, null, 'kc-year-gallery');
  element('summary', trophy, t('마을별 최고 기록', 'Best years by village'));
  element('p', trophy, t('납품 수, 정시 납품 수, 마을 희망 시설, 시설 수, 엽전, 적은 품팔이 순으로 비교합니다.',
    'Rank by deliveries, punctual deliveries, requested project, building count, coins and fewer odd jobs, in order.'));
  const table = element('div', trophy, null, 'kc-year-calendar');
  return log => {
    const state = log.current().past.state;
    const { plan } = log;
    box.hidden = state.month !== months;
    if (!box.hidden) {
      const result = ribbons(plan, state);
      medals.replaceChildren();
      for (const [key, title] of [
        ['complete', t('주문 네 건', 'Four deliveries')],
        ['timely', t('모두 정시', 'All on time')],
        ['project', t(...projects[plan.village.project].name)],
        ['mastered', t('정시 납품과 시설 네 곳', 'All on time with four buildings')],
      ]) {
        element('span', medals, (result[key] ? '✓ ' : '○ ') + title, result[key] ? 'kc-awarded' : '');
      }
      story.textContent = result.complete ? t(...plan.village.ending) :
        t('남은 주문이 있습니다. 장부에서 지난 일손을 골라 다른 계획으로 다시 시작해 보세요.',
          'Orders remain. Choose an earlier shift in the ledger to try a new plan.');
      recap.textContent = t('구운 그릇 ', 'Pieces fired ') + state.fired +
        t(' / 장터 판매 ', ' / Sold ') + state.sold + t(' / 아낀 장작 ', ' / Wood saved ') + state.woodSaved;
    }
    table.replaceChildren();
    log.records.forEach((record, i) => {
      const item = element('article', table, null, 'kc-card');
      element('strong', item, t(...villages[i].name));
      element('p', item, record ? t('납품 ', 'Delivered ') + record.receipts.length + '/4' +
        t(' / 정시 ', ' / On time ') + record.receipts.filter(r => r.timely).length +
        t(' / 시설 ', ' / Buildings ') + record.built.length + t(' / 엽전 ', ' / Coins ') + record.coins :
        t('한 해를 마치면 기록됩니다.', 'Finish a year to set a record.'));
    });
  };
}

export function ledger(root, t, refresh) {
  const history = element('details', root, null, 'kc-year-history');
  element('summary', history, t('장부 되짚기와 갈림길', 'Replay and branch the ledger'));
  element('p', history, t('기록을 둘러봐도 일정은 바뀌지 않습니다. 돌아간 뒤 새 일을 확정하면 이후 일정이 교체됩니다.',
    'Browsing never changes your schedule. Commit new work after rewinding to replace the later shifts.'));
  let log, text, frames, turns;
  const source = select(history, [
    ['turns', t('이번 장부', 'This ledger')], ['bookmark', t('장부 책갈피', 'Bookmark')], ['best', t('최고 기록', 'Best year')],
  ]);
  const view = element('canvas', history);
  view.setAttribute('role', 'img');
  const tape = element('input', history);
  tape.type = 'range';
  tape.min = '0';
  tape.setAttribute('aria-label', t('되짚을 일손', 'Shift to inspect'));
  const readout = element('output', history);
  const effect = element('p', history);
  const tools = element('div', history, null, 'kc-tools');
  const mark = button(tools, t('갈림길에 현재 기록 보관', 'Bookmark current progress'), () => {
    if (log.mark()) refresh();
  });
  const load = button(tools, '', () => {
    const changed = source.value === 'turns' ? log.seek(Number(tape.value)) : log.restore(source.value);
    if (changed) refresh();
  });
  element('small', history, t('갈림길과 최고 기록은 전체를 불러옵니다. 진행 중이던 기록은 갈림길에 남습니다.',
    'Bookmarks and best years load in full. Current progress moves to the bookmark.'));
  function scrub() {
    const n = Number(tape.value);
    const state = frames[n];
    const action = turns[n - 1];
    const label = n + '/' + turns.length + ' / ' + text.date(state.month) + (action ? ' / ' + text.job(action) : '');
    view.setAttribute('aria-label', label);
    if (history.open) landscape(view, log.plan, state, !!action?.startsWith('fire'));
    readout.textContent = label;
    effect.textContent = n ? text.diff(frames[n - 1], state) : '';
    const rewind = source.value === 'turns';
    load.textContent = rewind ? t('여기서 이어가기', 'Continue here') : t('기록 전체 열기', 'Load full record');
    load.disabled = !!log.page.queue.length || (rewind && log.page.cursor === n);
  }
  function selectTape() {
    turns = log.page[source.value];
    frames = replay(log.plan, turns).frames;
    tape.max = String(turns.length);
    tape.value = String(source.value === 'turns' ? log.page.cursor : turns.length);
    tape.disabled = !turns.length;
    scrub();
  }
  tape.oninput = scrub;
  source.onchange = selectTape;
  history.ontoggle = () => { if (history.open) scrub(); };
  return (record, captions) => {
    log = record;
    text = captions;
    mark.disabled = !log.page.cursor || !!log.page.queue.length;
    for (const option of source.options) option.disabled = !log.page[option.value];
    source.value = 'turns';
    selectTape();
  };
}
