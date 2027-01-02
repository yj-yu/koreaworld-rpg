import { button, element, select } from '../../directory-controls.js';
import { notice } from '../journal/archive.js';
import { villages, skies, seasons } from './stories.js';
import { actions, kinds, months, shifts, outstanding, projects, quote, resources } from './year.js';
import { suggest } from './steward.js';
import { almanac } from './almanac.js';
import { labels } from './labels.js';
import { landscape } from './landscape.js';
import { calendarPage, honours, ledger } from './register.js';

export function square(root, t, name, storage) {
  const cache = new WeakMap();
  let log, plan, text, state, advice;
  const title = element('strong', root);
  const chooser = select(root, villages.map((v, i) => [String(i), (i + 1) + ' / ' + t(...v.name)]));
  chooser.setAttribute('aria-label', t('도자기 마을 선택', 'Select pottery village'));
  chooser.onchange = () => {
    if (log.open(Number(chooser.value))) refresh();
  };
  const intro = element('p', root, null, 'kc-brief');
  const instructions = element('details', root, null, 'kc-year-rules');
  element('summary', instructions, t('첫해 길잡이', 'First year guide'));
  for (const pair of [
    ['한 달에 세 번, 한 해에 36번 일합니다. 일정을 담고 확정하세요. 미리보기에는 담은 일정까지 반영됩니다.',
      'Three shifts per month, 36 per year. Queue shifts and commit them. The preview includes queued work.'],
    ['찰흙 2와 물 1로 세 개를 빚습니다. 달이 끝나면 비가 올 때를 빼고 전부 마릅니다. 장작 1로 바로 말릴 수도 있습니다.',
      'Two clay and one water make three pieces. All air dry at month end unless it rains. Spend one wood to dry immediately.'],
    ['마른 그릇을 고르면 그 모양부터 표 순서로 돌아가며 네 개까지 굽습니다. 기본 장작은 2입니다.',
      'Fire up to four dry pieces for two wood. Begin with the selected shape, then continue down the table, wrapping around.'],
    ['세 달마다 주문이 열립니다. 수량을 모두 갖춘 주문 중 가장 오래된 것부터 보냅니다. 정시는 엽전 4, 늦으면 2를 받습니다.',
      'One order opens every three months. Deliver the oldest one you can fill. Earn four coins on time or two late.'],
    ['장터에서는 완성품 하나에 엽전 2, 이달의 인기 그릇은 3을 받습니다. 품팔이로는 1을 법니다.',
      'Sell one finished piece for two coins, or three for this month’s favourite. Odd jobs earn one coin.'],
  ]) element('p', instructions, t(...pair));
  const banner = element('output', root, null, 'kc-year-banner');
  const scene = element('canvas', root, null, 'kc-year-scene');
  scene.setAttribute('role', 'img');
  const calendar = calendarPage(root, t);
  const order = element('article', root, null, 'kc-card kc-year-order');
  const deadline = element('strong', order);
  const letter = element('p', order);
  const wanted = element('small', order);
  const resourcesRow = element('div', root, null, 'kc-year-stock');
  const grid = element('table', root, null, 'kc-year-grid');
  const head = element('tr', element('thead', grid));
  for (const label of [t('그릇', 'Shape'), t('젖음', 'Damp'), t('건조', 'Dry'), t('완성', 'Ready'), t('주문', 'Order')]) {
    element('th', head, label).scope = 'col';
  }
  const body = element('tbody', grid);
  const favourite = element('small', root);
  const trade = element('details', root, null, 'kc-trade');
  element('summary', trade, t('여덟 장터 / 교역 길 짜기', 'Eight markets / Plan a trading round'));
  const office = element('div', trade, null, 'kc-merchant');
  let openMarket, ticket = 0;
  trade.ontoggle = async () => {
    const id = ++ticket;
    if (!trade.open) return;
    try {
      if (!openMarket) {
        const { market } = await import('../trade/market.js');
        if (!trade.open || id !== ticket || !office.isConnected) return;
        office.replaceChildren();
        openMarket = market(office, t, refresh);
      }
      openMarket(log, text);
    } catch {
      openMarket = null;
      office.textContent = t('접었다 다시 열어 주세요.', 'Close and reopen to retry.');
    }
  };
  const board = element('div', root, null, 'kc-year-plan');
  const suggestion = element('p', board);
  const hint = button(board, t('추천 일감 살펴보기', 'Inspect suggested work'), () => {
    pick.value = advice.action;
    inspect();
    suggestion.textContent = text.reason(advice.why);
  });
  const pick = select(board, [['', t('일감 고르기', 'Choose work')]]);
  pick.onchange = () => { suggestion.textContent = ''; inspect(); };
  const cost = element('output', board, null, 'kc-year-cost');
  const add = button(board, t('일정에 담기', 'Queue shift'), () => {
    if (log.enqueue(pick.value)) refresh();
  });
  const queue = element('ol', board);
  const commands = element('div', board, null, 'kc-tools');
  const remove = button(commands, t('마지막 일정 빼기', 'Drop last shift'), () => {
    if (log.drop()) refresh();
  });
  const confirm = button(commands, t('일정 확정', 'Commit shifts'), () => {
    if (log.commit()) refresh();
  });
  const rewind = element('div', root, null, 'kc-tools kc-year-rewind');
  const undo = button(rewind, t('무르기', 'Undo'), () => {
    if (log.seek(log.page.cursor - 1)) refresh();
  });
  const redo = button(rewind, t('다시 진행', 'Redo'), () => {
    if (log.seek(log.page.cursor + 1)) refresh();
  });
  const restart = button(rewind, t('연초로 돌아가기', 'Rewind to January'), () => {
    if (log.seek(0)) refresh();
  });
  const note = element('small', root);
  const result = honours(root, t);
  const tape = ledger(root, t, refresh);

  function inspect() {
    const report = quote(plan, state, pick.value);
    cost.textContent = text.explain(pick.value, state, report);
    add.disabled = !report.next;
  }
  function preview(past, draft) {
    const { queue: jobs, turns, cursor } = log.page;
    const closed = past.state.month === months;
    const full = closed || draft.state.month !== past.state.month;
    board.hidden = closed;
    pick.disabled = full;
    suggestion.textContent = '';
    advice = suggest(plan, state);
    hint.disabled = full || !advice;
    queue.replaceChildren();
    jobs.forEach((action, i) => {
      const before = i === 0 ? past.state : draft.steps[i - 1].next;
      const row = element('li', queue, text.job(action));
      element('small', row, text.explain(action, before, draft.steps[i]));
    });
    queue.hidden = !jobs.length;
    remove.disabled = confirm.disabled = !jobs.length;
    undo.disabled = restart.disabled = !!jobs.length || !cursor;
    redo.disabled = !!jobs.length || cursor === turns.length;
    if (full) {
      add.disabled = true;
      cost.textContent = t('이달 일정을 모두 담았습니다. 확정하면 다음 달로 넘어갑니다.',
        'Month planned. Commit these shifts to advance.');
      return;
    }
    const chosen = pick.value;
    pick.replaceChildren();
    for (const action of actions) {
      const result = quote(plan, state, action);
      element('option', pick, (result.reason ? '○ ' : '◆ ') + text.job(action)).value = action;
    }
    pick.value = chosen || 'clay';
    inspect();
  }
  function inventory(request) {
    resourcesRow.replaceChildren();
    for (const [id, pair] of Object.entries(resources)) {
      const stat = element('div', resourcesRow, t(...pair));
      element('strong', stat, state[id]);
    }
    body.replaceChildren();
    for (const i of kinds) {
      const tr = element('tr', body);
      element('th', tr, text.shape(i)).scope = 'row';
      for (const key of ['wet', 'dry', 'finished']) element('td', tr, state[key][i]);
      const count = request?.[i] || 0;
      element('td', tr, count ? (state.finished[i] >= count ? '✓ ' : '') + count : '-');
    }
    favourite.textContent = state.month === months ? '' :
      t('이달의 인기 그릇 ', 'Market favourite ') + text.shape((state.month + plan.offset) % 3);
  }
  function refresh() {
    plan = log.plan;
    text = labels(t, plan);
    chooser.value = String(plan.index);
    const { past, draft } = log.current();
    state = draft.state;
    const { village } = plan;
    intro.textContent = t(...village.intro) + ' / ' + t('마을 희망 시설 ', 'Village wish ') + t(...projects[village.project].name);
    const planned = log.page.queue.length;
    const weather = plan.weather[state.month];
    banner.textContent = (planned ? t('예정 ', 'Preview ') : '') + text.date(state.month) +
      (weather ? t(' / 남은 일손 ', ' / Shifts left ') + (shifts - state.shift) + ' / ' + t(...skies[weather]) : '') +
      t(' / 납품 ', ' / Orders ') + state.receipts.length + '/4';
    const last = draft.steps.at(-1) ?? past.reports.at(-1);
    landscape(scene, plan, state, !!last?.load);
    scene.setAttribute('aria-label', banner.textContent + ' / ' + state.built.map(k => t(...projects[k].name)).join(', '));
    calendar(plan, state, text);
    const open = outstanding(state);
    const season = open.find(i => plan.requests[i].every((n, j) => n <= state.finished[j])) ??
      open[0] ?? Math.floor(state.month / 3) + 1;
    const request = plan.requests[season];
    order.hidden = !request;
    if (request) {
      deadline.textContent = (open.includes(season) ? '' : t('다음 주문 ', 'Upcoming ')) +
        t(...seasons[season]) + ' / ' + t('납품 기한 ', 'Due ') + text.date(season * 3 + 2);
      letter.textContent = t(...village.plot[season]);
      wanted.textContent = text.pieces(request);
    }
    inventory(request);
    preview(past, draft);
    notice(note, t, log.storageMode);
    result(log);
    tape(log, text);
    if (trade.open) openMarket?.(log, text);
  }
  return book => {
    title.textContent = name(book.row) + ' / ' + t('가마 마을의 한 해', 'A year in the kiln village');
    if (!cache.has(book)) cache.set(book, almanac(book, storage));
    log = cache.get(book);
    refresh();
  };
}
