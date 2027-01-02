/**
 * Mobile-friendly oil-market shipment activity.
 * The domain lives in produce-shipment.js; this adapter owns persistence, plan
 * handoff and the small phone panel so it can be opened from the game shell.
 */
import { createProduceShipmentBook, restoreProduceShipmentBook, normalizeFieldPlan, STATUS } from './produce-shipment.js';

const SAVE_KEY = 'seoulworld-rpg.field-shipment.v1';
const PLAN_KEY = 'seoulworld-rpg.field-plan.v1';
const esc = value => String(value ?? '').replace(/[&<>\"]/g, c => '&#' + c.charCodeAt(0) + ';');
const won = value => Math.round(value || 0).toLocaleString('ko-KR') + '원';
const statusText = status => ({
  [STATUS.RESERVED]: '예약됨 / Reserved',
  [STATUS.PARTIAL]: '부분 인도 / Partial',
  [STATUS.DELIVERED]: '인도 완료·정산 대기 / Delivered·due',
  [STATUS.CANCELLED]: '취소·재고 반환 / Cancelled',
  [STATUS.SETTLED]: '정산 완료 / Settled',
}[status] || status);
const byId = (root, prefix, id) => root.querySelector('[data-field="' + prefix + id.replace(/[^\w-]/g, '') + '"]');
const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} };
const emitUpdate = (book, marketId) => {
  try { globalThis.dispatchEvent(new CustomEvent('koop:field-shipment-updated', { detail: {
    marketId, summary: book.getSettlementSummary(), inventory: book.getInventoryReport(), audit: book.getAuditReport(),
  } })); } catch {}
};
const defaultPlan = {
  countyId: 'county',
  marketDays: [5, 10, 15, 20, 25].map(day => ({
    id: 'county-' + day, day: '장날 ' + day + '일', label: '우리 고을 오일장', capacity: Infinity,
  })),
};
const defaultInventory = [{ id: 'radish', cropId: 'radish', name: '무 / Radish', unit: '상자 / crate', available: 30, unitPrice: 12000 }];

// Keep the game shell's inventory/settlement view in sync with the persisted book.
// The shipment ledger remains the source of truth; these mirrors let other game
// systems show the same result without mutating the ledger behind the panel.
function mirrorGameState(game, book) {
  if (!game || !book) return;
  try {
    game.fieldInventory = book.listInventory().map(x => ({
      id: x.id, cropId: x.cropId, name: x.name, unit: x.unit,
      available: x.available, unitPrice: x.unitPrice,
    }));
    game.fieldSettlement = book.getSettlementSummary();
    game.fieldShipmentAudit = book.getAuditReport();
  } catch {}
}

function planFrom(detail) {
  const raw = detail?.marketDays || detail?.markets || detail?.schedule ? detail : read(PLAN_KEY, defaultPlan);
  try {
    const normalized = normalizeFieldPlan(raw);
    return normalized.length ? { countyId: raw.countyId || normalized[0].countyId, marketDays: normalized } : defaultPlan;
  } catch { return defaultPlan; }
}

function style() {
  if (document.getElementById('koop-field-shipment-style')) return;
  const css = `#koop-field-shipment{position:fixed;inset:auto 12px 12px auto;z-index:80;width:min(430px,calc(100vw - 24px));max-height:min(78vh,720px);overflow:auto;background:rgba(16,25,31,.97);color:#f4f7f5;border:1px solid #6b8b79;border-radius:16px;padding:14px;box-shadow:0 16px 44px #0008;font:14px/1.4 system-ui,sans-serif}#koop-field-shipment h2{font-size:18px;margin:0 0 4px}#koop-field-shipment .sub{color:#b9cabe;font-size:12px;margin-bottom:10px}#koop-field-shipment .row{display:flex;gap:7px;align-items:center;margin:7px 0}#koop-field-shipment select,#koop-field-shipment input{min-width:0;flex:1;background:#24363a;color:#fff;border:1px solid #6b8b79;border-radius:8px;padding:8px}#koop-field-shipment button{background:#d3a84d;color:#17231f;border:0;border-radius:8px;padding:8px 10px;font-weight:700}#koop-field-shipment button.secondary{background:#36534b;color:#fff}#koop-field-shipment button.danger{background:#a9514e;color:#fff}#koop-field-shipment .card{border-top:1px solid #38534a;padding:9px 0}#koop-field-shipment .pill{display:inline-block;background:#36534b;border-radius:999px;padding:2px 7px;font-size:11px;margin-left:5px}#koop-field-shipment .muted{color:#b9cabe;font-size:12px}#koop-field-shipment .actions{display:flex;flex-wrap:wrap;gap:6px;margin-top:7px}#koop-field-shipment .close{float:right;background:transparent;color:#fff;font-size:18px;padding:0 5px}`;
  document.head.appendChild(Object.assign(document.createElement('style'), { id: 'koop-field-shipment-style', textContent: css }));
}

export function createFieldShipment({ toast = () => {}, inventory = null } = {}) {
  const game = globalThis.__game;
  let plan = planFrom(), book = null, panel = null, selectedMarket = '';
  const seedInventory = () => inventory || globalThis.__game?.fieldInventory || read('seoulworld-rpg.field-inventory.v1', defaultInventory);
  const save = () => { write(SAVE_KEY, book.serialize()); mirrorGameState(game, book); };
  const rebuildForPlan = nextPlan => {
    const old = book?.state;
    if (old) {
      const next = { ...old, markets: normalizeFieldPlan(nextPlan) };
      book = restoreProduceShipmentBook(next);
    } else book = createProduceShipmentBook({ plan: nextPlan, inventory: seedInventory(), cash: 0 });
    plan = nextPlan; selectedMarket = book.listMarketDays().some(x => x.id === selectedMarket) ? selectedMarket : (book.listMarketDays()[0]?.id || ''); write(PLAN_KEY, nextPlan); save(); render();
  };
  const ensure = () => {
    if (book) return book;
    const saved = read(SAVE_KEY, null);
    try { book = saved ? restoreProduceShipmentBook(saved) : createProduceShipmentBook({ plan, inventory: seedInventory() }); }
    catch { book = createProduceShipmentBook({ plan, inventory: seedInventory() }); }
    selectedMarket ||= book.listMarketDays()[0]?.id || '';
    mirrorGameState(game, book);
    return book;
  };
  const notify = message => { try { toast(message); } catch {} };
  const act = (fn, success) => { try { fn(); save(); render(); emitUpdate(book, selectedMarket); notify(success); } catch (error) { notify(error.message || '출하 작업을 완료하지 못했어요.'); } };
  const marketOptions = () => ensure().listMarketDays().map(m => '<option value="' + esc(m.id) + '"' + (m.id === selectedMarket ? ' selected' : '') + '>' + esc(m.label + ' · ' + m.day) + '</option>').join('');
  function render() {
    if (!panel) return;
    const b = ensure(), inv = b.listInventory(), days = b.listMarketDays(), shipments = b.listShipments(), summary = b.getSettlementSummary(), conservation = b.getConservationReport?.() || [], marketReport = selectedMarket ? b.getMarketDayReport(selectedMarket) : null;
    const open = shipments.filter(x => x.status !== STATUS.CANCELLED && x.status !== STATUS.SETTLED);
    panel.innerHTML = '<button class="close" data-action="close" aria-label="닫기">×</button>' +
      '<h2>오일장 농산물 출하</h2><div class="sub">장날별 예약·부분 인도·재배정·정산을 한 번에 관리합니다. 잔액 ' + won(summary.cash) + '</div>' +
      '<div class="card"><strong>재고·정산 요약 / Stock & settlement</strong><br><span class="muted">예약 잔여 ' + summary.reservedQuantity + ' · 정산 대기 ' + summary.deliveredUnsettledQuantity + '개 (' + won(summary.deliveredUnsettledAmount) + ') · 누적 정산 ' + won(summary.settledAmount) + '</span>' + (summary.deliveredUnsettledQuantity ? '<br><button class="secondary" data-action="settle-all">정산 대기 일괄 정산 / Settle all due</button>' : '') + (marketReport ? '<br><span class="muted">선택 장날 ' + esc(marketReport.label) + ' · 예약 ' + marketReport.reservedQuantity + ' · 인도 ' + marketReport.deliveredQuantity + ' · 미정산 ' + won(marketReport.dueAmount) + '</span><br><button class="secondary" data-action="settle-market">선택 장날 정산 / Settle market day</button>' : '') + (conservation.length ? '<br><span class="muted">재고 보존 / Conserved: ' + conservation.map(x => esc(x.cropId) + ' ' + x.conserved + x.unit).join(' · ') + '</span>' : '') + '</div>' +
      '<div class="row"><select data-field="market" aria-label="장날 선택">' + marketOptions() + '</select></div>' +
      '<div class="row"><select data-field="crop" aria-label="품목">' + inv.map(x => '<option value="' + esc(x.id) + '">' + esc(x.name) + ' · 잔여 ' + x.available + x.unit + '</option>').join('') + '</select>' +
      '<input data-field="qty" inputmode="numeric" type="number" min="1" value="1" aria-label="수량"><button data-action="reserve">예약</button><button class="secondary" data-action="reserve-week">주간계획 분산 예약</button></div>' +
      '<div class="muted">장날별 잔여 용량: ' + days.map(x => esc(x.label) + ' ' + (x.remainingCapacity === Infinity ? '무제한' : x.remainingCapacity)).join(' · ') + '</div>' +
      '<div class="card" data-role="inventory-report"><strong>재고 상세 / Inventory detail</strong>' + (conservation.length ? conservation.map(x => '<br><span class="muted">' + esc(x.cropId) + ' · 가용 ' + x.available + x.unit + ' · 예약 ' + x.reserved + x.unit + ' · 인도 ' + x.delivered + x.unit + '</span>').join('') : '<br><span class="muted">재고 정보가 없습니다.</span>') + '</div>' +
      '<div>' + (open.length ? open.map(x => '<div class="card"><strong>' + esc(x.cropName) + '</strong><span class="pill">' + esc(x.status) + '</span><br><span class="muted">' + esc(x.marketId) + ' · 예약 ' + x.reserved + ' · 인도 ' + x.delivered + ' · 잔여 ' + x.remaining + ' · 단가 ' + won(x.unitPrice) + '</span><div class="actions">' +
        (x.remaining ? '<input data-field="deliver-' + esc(x.id) + '" inputmode="numeric" type="number" min="1" max="' + x.remaining + '" value="' + x.remaining + '" aria-label="인도 수량"><button data-action="deliver" data-id="' + esc(x.id) + '">부분 인도 / Deliver</button>' : '') +
        (x.status === STATUS.DELIVERED ? '<button data-action="settle" data-id="' + esc(x.id) + '">대금 정산 / Settle ' + won(x.delivered * x.unitPrice) + '</button>' : '') +
        '<select data-field="reassign-' + esc(x.id) + '" aria-label="재배정 장날">' + marketOptions() + '</select><button class="secondary" data-action="reassign" data-id="' + esc(x.id) + '">재배정</button>' +
        '<button class="danger" data-action="cancel" data-id="' + esc(x.id) + '">취소</button></div></div>') : '<div class="card muted">진행 중인 출하가 없습니다. 다음 장날 물량을 예약해 보세요.</div>') + '</div>' +
      '<div class="card"><strong>완료·정산 기록 / Shipment timeline</strong>' + (shipments.filter(x => x.status === STATUS.SETTLED || x.status === STATUS.CANCELLED).slice(-5).reverse().map(x => '<details><summary>' + esc(x.cropName) + ' · ' + esc(statusText(x.status)) + ' · ' + (x.paid ? won(x.paid) : '재고 반환') + '</summary><div class="muted">' + b.getShipmentTimeline(x.id).map(e => esc(e.type) + ' · ' + esc(e.at)).join('<br>') + '</div></details>').join('') || '<br><span class="muted">아직 기록이 없습니다.</span>') + '</div>';
  }
  function open() { ensure(); style(); if (!panel) { panel = document.createElement('section'); panel.id = 'koop-field-shipment'; document.body.appendChild(panel); panel.addEventListener('click', onClick); panel.addEventListener('change', e => { if (e.target.dataset.field === 'market') selectedMarket = e.target.value; }); } panel.hidden = false; render(); return api; }
  function onClick(event) {
    const button = event.target.closest('button[data-action]'); if (!button) return;
    const action = button.dataset.action;
    if (action === 'close') { panel.hidden = true; return; }
    const id = button.dataset.id, qtyEl = id && byId(panel, 'deliver-', id);
    if (action === 'settle-all') return act(() => book.settleAllDelivered(), '정산 대기 물량을 모두 정산했어요.');
    if (action === 'settle-market') return act(() => book.settleMarketDay({ marketId: selectedMarket }), '선택한 장날의 대금을 정산했어요.');
    if (action === 'reserve') {
      const crop = panel.querySelector('[data-field="crop"]').value, qty = Number(panel.querySelector('[data-field="qty"]').value);
      return act(() => book.reserve({ marketId: selectedMarket, cropId: crop, quantity: qty }), '물량을 예약했어요.');
    }
    if (action === 'reserve-week') {
      const crop = panel.querySelector('[data-field="crop"]').value, qty = Number(panel.querySelector('[data-field="qty"]').value);
      const marketIds = [selectedMarket, ...book.listMarketDays().map(x => x.id).filter(id => id !== selectedMarket)];
      return act(() => {
        const result = book.reserveAcrossMarketDays({ marketIds, cropId: crop, quantity: qty, note: 'county-radio-weekly-plan' });
        if (result.unallocated) notify(result.allocated + '개를 분산 예약했어요. ' + result.unallocated + '개는 재고/용량 부족으로 남았어요.');
        else notify(result.allocated + '개를 주간계획 장날에 분산 예약했어요.');
      }, '주간계획에 맞춰 물량을 예약했어요.');
    }
    const x = book.listShipments().find(s => s.id === id);
    if (!x) return;
    if (action === 'deliver') return act(() => { book.deliver({ shipmentId: id, quantity: Number(qtyEl?.value) }); }, '인도 완료. 정산 버튼으로 대금을 반영하세요.');
    if (action === 'settle') return act(() => book.settle({ shipmentId: id }), '대금을 정산해 잔액에 반영했어요.');
    if (action === 'cancel') return act(() => book.cancel({ shipmentId: id }), '남은 물량을 재고로 돌렸어요.');
    if (action === 'reassign') { const target = byId(panel, 'reassign-', id).value; return act(() => book.reassign({ shipmentId: id, marketId: target }), '장날을 재배정했어요.'); }
  }
  const api = {
    open, close: () => { if (panel) panel.hidden = true; }, reload: () => { book = null; ensure(); render(); emitUpdate(book, selectedMarket); return api; }, get book() { return ensure(); },
    setPlan: next => rebuildForPlan(planFrom(next)), setInventory: next => { write('seoulworld-rpg.field-inventory.v1', next); book = createProduceShipmentBook({ plan, inventory: next, cash: book?.state.cash || 0 }); save(); render(); },
    snapshot: () => ensure().state,
  };
  const onPlan = event => rebuildForPlan(planFrom(event.detail));
  addEventListener('koop:field-plan', onPlan);
  // County radio/field-plan producers may use either event name; both feed the
  // same idempotent plan rebuild and preserve existing shipment state.
  addEventListener('koop:county-radio-field-plan', onPlan);
  addEventListener('koop:field-shipment-open', open);
  return api;
}
