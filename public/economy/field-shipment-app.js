/**
 * Register the oil-market shipment panel as a real phone app.
 * Loading is side-effect free until the game shell exposes __game.
 */
import { createFieldShipment } from './field-shipment.js';

export const FIELD_SHIPMENT_APP_ID = 'shipment';

export function createFieldShipmentPhoneApp({ shipment, open = () => {
  globalThis.dispatchEvent?.(new CustomEvent('koop:field-shipment-open'));
} } = {}) {
  if (!shipment) throw new TypeError('shipment adapter is required');
  return {
    id: FIELD_SHIPMENT_APP_ID,
    e: '🧺',
    l: '오일장 출하',
    c: '#b7791f',
    render(ui) {
      const summary = shipment.book.getSettlementSummary();
      const inventory = shipment.book.getInventoryReport();
      const due = summary.deliveredUnsettledQuantity;
      const stock = inventory.reduce((total, row) => total + row.available, 0);
      return ui.card('🧺 오일장 농산물 출하', ui.m(
        '장날 물량 예약·부분 인도·재배정·취소·정산을 관리합니다. 재고 ' + stock + '개 · 잔액 ' + summary.cash.toLocaleString('ko-KR') + '원'
      ))
        + ui.btn(due ? '💰 정산 대기 물량 확인' : '📦 장날 출하 패널 열기', () => { ui.close?.(); open(); }, 'g')
        + ui.note('오일장 패널에서 입력한 내용은 저장 후 재진입해도 유지됩니다.');
    },
  };
}

export function installFieldShipmentPhoneApp({ game = globalThis.__game, shipment } = {}) {
  if (!game) return null;
  const existing = game.phoneApps?.find?.(app => app.id === FIELD_SHIPMENT_APP_ID);
  if (existing) return { app: existing, shipment: game.fieldShipment || shipment || null };
  const adapter = shipment || createFieldShipment({
    toast: typeof game.toast === 'function' ? game.toast.bind(game) : () => {},
  });
  const app = createFieldShipmentPhoneApp({ shipment: adapter });
  game.fieldShipment = adapter;
  (game.phoneApps ||= []).push(app);
  if (typeof document !== 'undefined' && document.querySelector('.ph-hb')) {
    Promise.resolve(game.phone?.()).then(phone => phone?.addApp?.(app)).catch(() => {});
  }
  return { app, shipment: adapter };
}

function waitForGame(attempt = 0) {
  const game = globalThis.__game;
  if (game?.st) return installFieldShipmentPhoneApp({ game });
  if (typeof document !== 'undefined' && attempt < 400) setTimeout(() => waitForGame(attempt + 1), 1500);
  return null;
}

if (typeof document !== 'undefined') waitForGame();
