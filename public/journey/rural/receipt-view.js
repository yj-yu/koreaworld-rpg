import { methods, cargoName } from './packing.js';
import { paidPoints, receiptLimit, week } from './receipts.js';
import { regions, route } from './places.js';
import { goods } from './products.js';
import { iso } from './daily.js';
import { km, won } from './view.js';

export function receiptList(ui, parent, t, state, repeat) {
  if (!state.receipts?.length) return;
  const pane = ui.box(parent, t('정산 영수증') + ' / ' + state.receipts.length + ' (' + receiptLimit + ')');
  state.receipts.forEach((row, index) => {
    const detail = ui.add(pane, 'details');
    const name = t(cargoName(row, row.fresh));
    const summary = iso(row.settled).slice(5) + ' / ' + t(regions[row.region].name) +
      ' / ' + name + ' / +' + paidPoints(row) + ' P';
    ui.add(detail, 'summary', summary, 'padding:11px 0;cursor:pointer;overflow-wrap:anywhere');
    function expand() {
      if (!detail.open) return;
      detail.ontoggle = null;
      const origin = t(regions[row.region].name) + (row.centre ? ' APC #' + row.centre : '');
      const stops = route(row.region, row.channel);
      ui.line(detail, origin + ' → ' + stops.map(stop => t(stop.name)).join(' → '), true);
      ui.line(detail, iso(row.pickup) + ' → ' + iso(row.settled) + ' / ' + row.kg + ' kg');
      if (row.pack) {
        const method = methods[row.pack];
        ui.line(detail, t(goods[row.crop].name) + ' → ' + t(method.label) + ' / ' +
          t('정산 비율') + ' ' + Math.round(method.rate * 100) + '%');
      }
      ui.line(detail, t('품질') + ' ' + row.quality + '% / ' + km(row.metres));
      ui.line(detail, t('생산자 판매액') + ' ' + won(row.unit) + ' × ' + row.quantity + ' = ' + won(row.unit * row.quantity));
      ui.line(detail, t('판매 수수료') + ' +' + row.commission + ' P');
      ui.line(detail, t('거리 보상') + ' +' + row.freight + ' P');
      ui.line(detail, t('수확 보상') + ' +' + row.harvest + ' P');
      ui.line(detail, t('지급 완료') + ' +' + paidPoints(row) + ' P', true);
      if (!state.lot) ui.button(ui.row(detail), t('이 경로 다시 보기'), () => repeat(row));
    }
    detail.open = index === 0;
    if (detail.open) expand();
    else detail.ontoggle = expand;
  });
}

export function weeklyView(ui, parent, t, state, region, crop, today) {
  const data = week(state, region, crop, today);
  const pane = ui.box(parent, t('최근 7일 공급과 내 배송'));
  ui.line(pane, t('내 배송') + ' ' + data.shipped + ' kg / ' + t('거점 공급') + ' ' + data.released + ' kg');
  ui.line(pane, t('배송 비중') + ' ' + (100 * data.share).toFixed(1) + '% / ' +
    t('가상 피해량') + ' ' + data.lost + ' kg');
  const max = Math.max(1, ...data.rows.map(row => row.released));
  for (const row of data.rows) {
    const line = ui.row(pane);
    ui.add(line, 'span', iso(row.day).slice(5), 'font-variant-numeric:tabular-nums');
    const bar = ui.add(line, 'span', undefined, 'height:9px;flex:1;background:#8882;border-radius:5px;overflow:hidden');
    const supply = ui.add(bar, 'span', undefined, 'display:block;height:100%;background:#67a3be88;width:' +
      row.released / max * 100 + '%');
    ui.add(supply, 'span', undefined, 'display:block;height:100%;background:#10be87;width:' +
      row.shipped / Math.max(1, row.released) * 100 + '%');
    ui.add(line, 'span', row.shipped + ' / ' + row.released + ' kg', 'font-variant-numeric:tabular-nums');
  }
  ui.line(pane, t('출하일 기준입니다. 납품을 마친 기록만 포함하며 이전 버전의 누계는 제외해요.'));
}
