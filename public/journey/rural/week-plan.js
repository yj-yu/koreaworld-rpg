import { methods, methodOf, cargoName, readyDay, crateKg } from './packing.js';
import { daily, dailyRange, marketHours, iso } from './daily.js';
import { goods } from './products.js';
import { regions, route, routeEnd } from './places.js';
import { crew, hours } from './crew.js';
import { loadLimit } from './ledger.js';
import { preview } from './planner.js';
import { won } from './view.js';

const time = slot => hours([[slot, slot + 1]], '').split('~')[0];
const slotNow = env => env.hour * 4 + Math.floor((env.minute ?? 0) / 15);

function elapsed({ day, slot }, env) {
  return day < env.day || (day === env.day && slot < slotNow(env));
}

// Only build these seven rows after the player opens the planning tool.
// Each row uses the same selected KST time. A past time on the first day
// is unavailable, even when that day's fair is still open.
export function weekPlan(state, env, choice, slot) {
  if (!Number.isInteger(slot) || slot < 0 || slot >= 96) return [];
  const { region, crop, centre, channel } = choice;
  const stops = route(region, channel);
  const buyer = stops[stops.length - 1];
  if (!buyer) return [];
  const rows = [];
  const batches = dailyRange(region, crop, env.day, 7);
  // A late-week pickup can settle next week. Extend the price lookup
  // without appending those days to the dispatch choices.
  const markets = batches.slice();
  const pack = methodOf(choice);
  for (let offset = 0; offset < batches.length; offset++) {
    const product = batches[offset];
    const day = env.day + offset;
    const then = {
      ...env, day, month: new Date(day * 86400000).getUTCMonth() + 1,
      hour: Math.floor(slot / 4), minute: slot % 4 * 15,
    };
    const duty = crew(region, goods[crop], then);
    const { max } = loadLimit(state, region, crop, then, pack, product, duty);
    const plan = { region, crop, channel, centre, day, slot };
    const past = day < state.day || elapsed(plan, env);
    if (pack !== 'plain') plan.pack = pack;
    const first = readyDay(plan);
    const market = marketHours(buyer, first, first === day ? then.hour : 0);
    const bill = max && !past
      ? preview({ ...plan, quantity: max, harvest: duty.harvest }, then, state, stops, product, markets, env.day, market)
      : null;
    rows.push({ plan, duty, market, max, past, product, bill });
  }
  return rows;
}

export function planView(ui, parent, t, state, env, choice, action) {
  const { add, line, row, button, select } = ui;
  const details = add(parent, 'details');
  add(details, 'summary', t('주간 출하 계획'), 'cursor:pointer;padding:12px 0;font-weight:700');
  let slot = slotNow(env);
  function draw(content) {
    content.replaceChildren();
    const rows = weekPlan(state, env, choice, slot);
    line(content, t('날짜를 골라 출하 시각과 장날을 확인하세요.'));
    line(content, t('기록만 저장합니다. 화물과 보상은 출하할 때 다시 계산해요.'));
    const best = rows.filter(r => r.bill?.eligible).sort((a, b) => b.bill.points - a.bill.points)[0];
    if (best) line(content, t('이번 주 예상 최고 보상') + ' / ' +
      iso(best.plan.day).slice(5) + ' / +' + best.bill.points + ' P', true);
    for (const item of rows) {
      const { plan, product, duty, bill, market, max, past } = item;
      const info = add(content, 'details');
      const status = bill?.eligible ? '+' + bill.points + ' P' : '×';
      add(info, 'summary', iso(plan.day) + ' / ' + t(max ? cargoName(plan, product.fresh) : product.name) + ' / ' + status,
        'padding:12px 0;cursor:pointer');
      line(info, t(duty.role) + ' / ' + hours(duty.periods, t('휴무')));
      line(info, t('출하 담당자') + ' / ' + hours(duty.clerk, t('휴무')));
      if (market.next != null) {
        line(info, t('다음 장날') + ' ' + iso(market.next) + ' / ' + market.start + ':00 ~ ' + market.end + ':00');
      }
      if (past) line(info, t('예정일이 지났어요.'));
      else if (!max) line(info, t('운반 수단이나 남은 물량을 확인해 주세요.'));
      else if (!bill?.eligible) line(info, t('장날에 맞춰 출하할 수 없어요.'));
      else {
        line(info, t('예상 상차') + ' ' + time(plan.slot) + ' / ' + max * crateKg(choice.crop, plan.pack) + ' kg');
        line(info, t('예상 납품') + ' ' + iso(bill.settlement) + ' / ' + t(bill.buyer.name));
        line(info, won(bill.sale) + ' / +' + bill.points + ' P');
        if (duty.harvest) line(info, t('수확 일손 보상 포함') + ' +' + bill.harvest + ' P');
        button(row(info), t(state.plan ? '계획 변경' : '계획 저장'), () => action('pin', { plan }), true);
      }
    }
  }
  details.ontoggle = () => {
    details.querySelector('section')?.remove();
    if (!details.open) return;
    // Keep the focused time picker and its 96 options for this expansion.
    const panel = add(details, 'section');
    const options = Array.from({ length: 96 }, (_, n) => [n, time(n)]);
    select(panel, '계획 시각', options, slot, value => {
      slot = Number(value);
      draw(content);
    });
    const content = add(panel, 'div');
    draw(content);
  };
}

export function reminder(ui, parent, t, plan, env, action, review) {
  const past = elapsed(plan, env);
  const title = !past && plan.day === env.day ? '오늘 출하 예정' : '저장한 출하 계획';
  const pane = ui.box(parent, t(title) + ' / ' + iso(plan.day) + ' ' + time(plan.slot));
  const buyer = routeEnd(plan.region, plan.channel);
  const item = daily(plan.region, plan.crop, plan.day);
  if (plan.pack) ui.line(pane, t(methods[plan.pack].label));
  ui.line(pane, t(regions[plan.region].name) + ' / ' + t(cargoName(plan, item.fresh)) + ' → ' + t(buyer.name));
  if (past) ui.line(pane, t('예정일이 지났어요.'));
  ui.line(pane, t('계획을 열면 오늘 조건으로 다시 계산해요.'));
  const controls = ui.row(pane);
  ui.button(controls, t('계획 열기'), () => review(plan), true);
  ui.button(controls, t('계획 삭제'), () => action('unpin'));
}
