import { methods, crateKg } from './packing.js';
import { compare, holdOptions, pickupForecast } from './planner.js';
import { regions } from './places.js';
import { iso, marketHours } from './daily.js';
import { km, won } from './view.js';

const channels = { wholesale: '도매 거래', fair: '오일장', island: '섬 배송' };
const shortDate = day => iso(day).slice(5);

export function board(ui, root, t, state, env, filters, update, choose) {
  const { row, line, select, button, box } = ui;
  const search = row(root);
  select(search, '비교 범위', [
    ['all', t('전국 산지')],
    ...Object.entries(regions).map(([id, r]) => [id, t(r.name)]),
  ], filters.region || 'all', id => update({ region: id === 'all' ? null : id }));
  select(search, '정렬', [
    ['near', t('가까운 산지')], ['points', t('보상 높은 순')], ['rate', t('거리당 보상')],
  ], filters.sort, sort => update({ sort }));
  const buyers = row(root);
  select(buyers, '판매처', [
    ['all', t('모든 판매처')],
    ...Object.entries(channels).map(([id, label]) => [id, t(label)]),
  ], filters.channel || 'all', id => update({ channel: id === 'all' ? null : id }));
  select(buyers, '인수 시간', [['open', t('지금 영업 중')], ['all', t('기한 내 영업')]],
    filters.openOnly ? 'open' : 'all', key => update({ openOnly: key === 'open' }));
  select(row(root), '출하 방식', Object.entries(methods).map(([key, m]) =>
    [key, t(m.label)]), filters.pack || 'plain', pack => update({ pack }));
  if (filters.pack === 'cure' && filters.openOnly) {
    line(root, t('산지 가공은 다음 날부터 납품해요. 인수 시간을 기한 내 영업으로 바꾸세요.'));
  }
  const matches = compare(state, env, filters);
  line(root, t('현재 상차 한도와 첫 거래 가능일 기준입니다. 이동 시간은 제외했어요.'));
  if (!matches.length) {
    line(root, t('가능한 의뢰가 없어요. 판매처, 장날과 운반 수단을 확인하세요.'));
    return;
  }
  const size = 4;
  const pages = Math.ceil(matches.length / size);
  const page = Math.min(filters.page, pages - 1);
  const controls = row(root);
  button(controls, t('이전'), () => update({ page: page - 1 }), false, page === 0);
  line(controls, (page + 1) + ' / ' + pages);
  button(controls, t('다음'), () => update({ page: page + 1 }), false, page + 1 === pages);
  for (const entry of matches.slice(page * size, (page + 1) * size)) {
    const { lot, bill, name, approach, efficiency } = entry;
    const title = t(regions[lot.region].name) + ' → ' + t(bill.buyer.name);
    const pane = box(root, title);
    line(pane, t(name) + ' / ' + (lot.quantity * crateKg(lot.crop, lot.pack)) + ' kg / ' + t(channels[lot.channel]));
    if (lot.pack) line(pane, t(methods[lot.pack].label));
    line(pane, t('산지까지') + ' ' + km(approach) + ' + ' + t('배송 거리') + ' ' + km(bill.metres));
    line(pane, shortDate(bill.settlement) + ' / ' + won(bill.sale) + ' / ' + efficiency.toFixed(2) + ' P/km');
    if (bill.start != null) line(pane, t('오일장') + ' ' + bill.start + ':00 ~ ' + bill.end + ':00');
    button(row(pane), t('의뢰 선택') + '  +' + bill.points + ' P', () => choose(lot), true);
  }
  line(root, t('거리당 보상은 현재 위치에서 산지를 거쳐 판매처까지의 직선 거리로 계산해요.'));
}

export function forecast(ui, parent, t, state, env, region, crop) {
  const { line, box } = ui;
  const data = pickupForecast(region, crop, state, env);
  const pane = box(parent, t('앞으로 5일 출하 전망'));
  line(pane, t('같은 시각에 새 화물을 맡을 때의 단가와 최대 수량입니다.'));
  for (const day of data) {
    const date = shortDate(day.day);
    const prices = won(day.price) + ' × ' + day.max;
    line(pane, date + ' / ' + t(day.name) + ' / ' + prices, day.day === env.day);
    if (day.harvest || day.loss) {
      const warning = day.loss ? t(day.event.name) + '  -' + day.loss : '';
      line(pane, [day.harvest ? t('수확 작업') : '', warning].filter(Boolean).join(' / '));
    }
  }
}

export function holding(ui, parent, t, env, lot, state, bill) {
  // Check for a second eligible day without quoting every possible date.
  const tomorrow = bill.settlement + 1;
  if ((marketHours(bill.buyer, tomorrow, bill.start).next ?? tomorrow) > bill.due) return;
  const details = ui.add(parent, 'details');
  ui.add(details, 'summary', t('납품일별 예상 보상'), 'cursor:pointer;padding:9px 0');
  details.ontoggle = () => {
    if (!details.open || !details.isConnected) return;
    details.ontoggle = null;
    showOptions(ui, details, t, holdOptions(lot, env, state));
  };
}

function showOptions(ui, details, t, options) {
  ui.line(details, t('현재 화물을 보관할 때 시세와 품질 하락을 반영해요.'));
  const best = Math.max(...options.map(option => option.points));
  for (const day of options) {
    const text = shortDate(day.settlement) + ' / ' + t('품질') + ' ' + Math.round(day.quality * 100) +
      '% / ' + won(day.sale) + ' / ' + day.points + ' P';
    ui.line(details, text, day.points === best);
  }
}
