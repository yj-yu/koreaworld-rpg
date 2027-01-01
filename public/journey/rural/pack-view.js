import { methods, supplies, cargoName, permitted, withinShift, crateKg } from './packing.js';
import { quote } from './planner.js';
import { available } from './ledger.js';
import { iso } from './daily.js';

const percent = x => Math.round(x * 100) + '%';

function label(t, crop, pack) {
  const result = cargoName({ crop, pack }, true);
  return t(methods[pack].label) + (pack === 'cure' ? ' / ' + t(result) : '');
}

// Quote the requested quantity, clamping each method to the actual load
// limit. An unavailable method can still be selected for weekly planning.
export function packingPanel(ui, parent, t, state, env, choice, quantity, duty, choose) {
  const { crop, region, pack } = choice;
  const options = Object.keys(methods).filter(key => permitted(crop, env.month, key));
  if (options.length === 1) return;
  const pane = ui.add(parent, 'div');
  ui.line(pane, t('출하 방식'), true);
  for (const key of options) {
    const { max } = available(state, region, crop, env, key);
    const n = Math.min(quantity, max);
    const proposal = { ...choice, day: env.day, harvest: duty.harvest, quantity: n, pack: key };
    const bill = n ? quote(proposal, env, state) : null;
    const reward = bill?.eligible ? n * crateKg(crop, key) + ' kg / ' + iso(bill.settlement).slice(5) + ' / +' + bill.points + ' P'
      : !withinShift(key, env.hour) ? t('작업 종료') : t('현재 출하 불가');
    const button = ui.button(ui.row(pane), label(t, crop, key) + ' / ' + reward,
      () => choose(key), pack === key);
    button.setAttribute('aria-pressed', String(pack === key));
  }
  ui.line(pane, t('현재 수량과 방식별 상한 중 작은 수량으로 비교해요.'));
  if (pack === 'plain') return;
  const method = methods[pack];
  ui.line(pane, t('정산 비율') + ' ' + percent(method.rate) + ' / ' +
    t('오늘 남은 포장량') + ' ' + supplies(state, env.day, pack) + '/' + method.quota);
  if (pack === 'chill') {
    ui.line(pane, t('얼음 무게 포함') + ' ' + crateKg(crop, pack) + ' kg / ' +
      t('상자당 1 kg 추가, 기한 2일 연장'));
  } else {
    ui.line(pane, t('가공 접수') + ' 09:00 ~ 16:00 / ' + t('다음 날부터 인계할 수 있어요.'));
    ui.line(pane, t('원물 무게 기준이며 가공 후 7일간 품질이 천천히 떨어져요.'));
  }
  ui.line(pane, t('하루 포장 한도는 모든 산지가 공유해요. 반납해도 복구되지 않아요.'));
}

export function shippingTerms(ui, parent, t, lot, bill, env) {
  const method = methods[lot.pack];
  ui.line(parent, t(method.label) + ' / ' + t('정산 비율') + ' ' + percent(method.rate) +
    ' / ' + t('예상 품질') + ' ' + percent(bill.quality));
  if (env.day < bill.ready) {
    ui.line(parent, t('가공 중') + ' / ' + t('인계 가능일') + ' ' + iso(bill.ready), true);
  }
}
