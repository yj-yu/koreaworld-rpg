/**
 * Oil-market produce shipment domain. UI-agnostic and safe to call outside the
 * render loop: the phone UI renders returned cards and never mutates state.
 */
export const STATUS = Object.freeze({ RESERVED:'reserved', PARTIAL:'partial', DELIVERED:'delivered', CANCELLED:'cancelled', SETTLED:'settled' });
const clone = x => JSON.parse(JSON.stringify(x));
const int = (x, name, min = 1) => { if (!Number.isInteger(x) || x < min) throw new RangeError(name + ' must be an integer >= ' + min); return x; };
const cash = x => Math.round(x * 100) / 100;

export function normalizeFieldPlan(plan = {}) {
  const source = plan.marketDays || plan.markets || plan.schedule || [];
  if (!Array.isArray(source)) throw new TypeError('weekly plan market days must be an array');
  return source.map((x, i) => ({
    id: String(x.id || x.marketId || x.key || 'market-' + i),
    day: String(x.day || x.date || x.weekday || ''),
    countyId: String(x.countyId || x.county || plan.countyId || 'county'),
    label: String(x.label || x.name || x.id || 'market-' + i),
    capacity: x.capacity == null || x.capacity === Infinity ? Infinity : int(x.capacity, 'capacity', 0),
    open: x.open !== false,
  }));
}

function makeState({ plan, inventory = [], cash: balance = 0, actorId = 'player' }) {
  const lots = {};
  for (const x of inventory) {
    const id = String(x.id || x.cropId);
    const available = int(x.available ?? x.quantity ?? 0, id + '.available', 0);
    const unitPrice = Number(x.unitPrice ?? x.price ?? 0);
    if (!Number.isFinite(unitPrice) || unitPrice < 0) throw new RangeError(id + '.unitPrice must be non-negative');
    lots[id] = { id, cropId: String(x.cropId || id), name: String(x.name || id), unit: String(x.unit || 'box'), available, initial: available, unitPrice };
  }
  return { version: 1, actorId: String(actorId), cash: cash(Number(balance) || 0), markets: normalizeFieldPlan(plan), lots, shipments: {}, ledger: [], sequence: 0 };
}
const findMarket = (s, id) => {
  const m = s.markets.find(x => x.id === id);
  if (!m) throw new Error('Unknown market day: ' + id);
  if (!m.open) throw new Error('Market day is closed: ' + id);
  return m;
};
const findShipment = (s, id) => {
  if (!s.shipments[id]) throw new Error('Unknown shipment: ' + id);
  return s.shipments[id];
};
function openStatus(x) { return x.status !== STATUS.CANCELLED && x.status !== STATUS.SETTLED; }
function capacity(s, marketId, ignore = '') {
  const m = findMarket(s, marketId);
  if (m.capacity === Infinity) return Infinity;
  return m.capacity - Object.values(s.shipments).filter(x => x.id !== ignore && x.marketId === marketId && openStatus(x)).reduce((n, x) => n + x.remaining, 0);
}
function event(s, type, shipmentId, detail = {}) {
  s.ledger.push({ id: ++s.sequence, at: new Date().toISOString(), type, shipmentId, ...clone(detail) });
}
function move(x, next) {
  const allowed = {
    [STATUS.RESERVED]: [STATUS.PARTIAL, STATUS.DELIVERED, STATUS.CANCELLED],
    [STATUS.PARTIAL]: [STATUS.PARTIAL, STATUS.DELIVERED, STATUS.CANCELLED],
    [STATUS.DELIVERED]: [STATUS.SETTLED], [STATUS.SETTLED]: [], [STATUS.CANCELLED]: [],
  };
  if (!allowed[x.status].includes(next)) throw new Error('Invalid shipment transition ' + x.status + ' -> ' + next);
  x.status = next;
}
function actions() {
  return {
    reserve: { ko: '물량 예약', en: 'Reserve produce' },
    deliver: { ko: '부분 인도', en: 'Deliver part' },
    reassign: { ko: '장날 재배정', en: 'Move market day' },
    cancel: { ko: '예약 취소', en: 'Cancel reservation' },
    settle: { ko: '대금 정산', en: 'Settle payment' },
  };
}

function apiFor(s) {
  const pub = x => clone(x);
  return {
    get state() { return clone(s); },
    listInventory() { return Object.values(s.lots).map(pub); },
    listShipments() { return Object.values(s.shipments).map(pub); },
    getSettlementSummary() {
      const shipments = Object.values(s.shipments);
      const deliveredUnsettled = shipments.filter(x => x.status === STATUS.DELIVERED);
      const settled = shipments.filter(x => x.status === STATUS.SETTLED);
      return {
        cash: s.cash,
        reservedQuantity: shipments.filter(openStatus).reduce((n, x) => n + x.remaining, 0),
        deliveredUnsettledQuantity: deliveredUnsettled.reduce((n, x) => n + x.delivered, 0),
        deliveredUnsettledAmount: cash(deliveredUnsettled.reduce((n, x) => n + x.delivered * x.unitPrice, 0)),
        settledAmount: cash(settled.reduce((n, x) => n + x.paid, 0)),
        cancelledQuantity: shipments.filter(x => x.status === STATUS.CANCELLED).reduce((n, x) => n + x.reserved, 0),
      };
    },
    listMarketDays() {
      return s.markets.map(m => ({ ...m, reserved: Object.values(s.shipments).filter(x => x.marketId === m.id && openStatus(x)).reduce((n, x) => n + x.remaining, 0), remainingCapacity: m.open ? capacity(s, m.id) : 0 }));
    },
    reserve({ marketId, cropId, quantity, unitPrice, sellerId = s.actorId, note = '' }) {
      const m = findMarket(s, marketId), lot = s.lots[String(cropId)];
      if (!lot) throw new Error('Unknown produce lot: ' + cropId);
      const qty = int(quantity, 'quantity'), price = unitPrice == null ? lot.unitPrice : Number(unitPrice);
      if (!Number.isFinite(price) || price < 0) throw new RangeError('unitPrice must be non-negative');
      if (qty > lot.available) throw new Error('Insufficient inventory for reservation');
      if (qty > capacity(s, marketId)) throw new Error('Market-day capacity exceeded');
      const id = 'shipment-' + (++s.sequence);
      lot.available -= qty;
      s.shipments[id] = { id, marketId: m.id, countyId: m.countyId, lotId: lot.id, cropId: lot.cropId, cropName: lot.name, unit: lot.unit, sellerId: String(sellerId), reserved: qty, delivered: 0, remaining: qty, unitPrice: cash(price), paid: 0, status: STATUS.RESERVED, note: String(note), reassignedFrom: null, reassignments: [] };
      event(s, 'reserved', id, { quantity: qty, marketId: m.id, cropId: lot.cropId });
      return pub(s.shipments[id]);
    },
    deliver({ shipmentId, quantity }) {
      const x = findShipment(s, shipmentId);
      if (![STATUS.RESERVED, STATUS.PARTIAL].includes(x.status)) throw new Error('Shipment cannot be delivered');
      const qty = int(quantity, 'quantity');
      if (qty > x.remaining) throw new Error('Delivery exceeds remaining reservation');
      x.delivered += qty; x.remaining -= qty; move(x, x.remaining ? STATUS.PARTIAL : STATUS.DELIVERED);
      event(s, 'delivered', x.id, { quantity: qty, due: cash(qty * x.unitPrice), remaining: x.remaining });
      return pub(x);
    },
    cancel({ shipmentId, reason = 'seller-cancelled' }) {
      const x = findShipment(s, shipmentId);
      if (![STATUS.RESERVED, STATUS.PARTIAL].includes(x.status)) throw new Error('Only an open shipment can be cancelled');
      const candidates = Object.values(s.lots).filter(l => x.lotId ? l.id === x.lotId : l.cropId === x.cropId);
      if (candidates.length !== 1) throw new Error("Cannot identify original inventory lot");
      const returned = x.remaining; candidates[0].available += returned; x.remaining = 0; move(x, STATUS.CANCELLED);
      event(s, 'cancelled', x.id, { returned, reason: String(reason) }); return pub(x);
    },
    reassign({ shipmentId, marketId, reason = 'market-day-reassigned' }) {
      const x = findShipment(s, shipmentId);
      if (![STATUS.RESERVED, STATUS.PARTIAL].includes(x.status)) throw new Error('Only an open shipment can be reassigned');
      const target = findMarket(s, marketId);
      if (target.id === x.marketId) return pub(x);
      if (x.remaining > capacity(s, target.id, x.id)) throw new Error('Target market-day capacity exceeded');
      const from = x.marketId; x.marketId = target.id; x.countyId = target.countyId; x.reassignedFrom = from;
      (x.reassignments ||= []).push({ from, to: target.id, reason: String(reason), at: new Date().toISOString() });
      event(s, 'reassigned', x.id, { from, to: target.id, reason: String(reason) }); return pub(x);
    },
    settle({ shipmentId }) {
      const x = findShipment(s, shipmentId);
      if (x.status === STATUS.SETTLED) return pub(x);
      if (x.status !== STATUS.DELIVERED) throw new Error('Only fully delivered shipments can be settled');
      const total = cash(x.delivered * x.unitPrice), outstanding = cash(total - x.paid);
      x.paid = total; s.cash = cash(s.cash + outstanding); move(x, STATUS.SETTLED);
      event(s, 'settled', x.id, { paid: outstanding, total, cash: s.cash }); return pub(x);
    },
    getMarketDayCard(marketId) {
      const m = findMarket(s, marketId);
      return { id: m.id, label: m.label, day: m.day, countyId: m.countyId, capacity: m.capacity, remainingCapacity: capacity(s, m.id), shipments: Object.values(s.shipments).filter(x => x.marketId === m.id && x.status !== STATUS.CANCELLED).map(pub), report: apiFor(s).getMarketDayReport(m.id), inventory: apiFor(s).getInventoryReport(), summary: apiFor(s).getSettlementSummary(), actions: actions() };
    },
    getInventoryReport() {
      return Object.values(s.lots).map(lot => {
        const rows = Object.values(s.shipments).filter(x => x.lotId === lot.id);
        const returned = s.ledger.filter(x => x.type === 'cancelled' && rows.some(row => row.id === x.shipmentId)).reduce((n, x) => n + (x.returned || 0), 0);
        return {
          id: lot.id, cropId: lot.cropId, name: lot.name, unit: lot.unit,
          available: lot.available,
          reserved: rows.filter(openStatus).reduce((n, x) => n + x.remaining, 0),
          delivered: rows.reduce((n, x) => n + x.delivered, 0),
          returned,
          valueAtListPrice: cash(lot.available * lot.unitPrice),
        };
      });
    },
    getConservationReport() {
      return Object.values(s.lots).map(lot => {
        const rows = Object.values(s.shipments).filter(x => x.lotId === lot.id);
        const available = lot.available;
        const reserved = rows.filter(openStatus).reduce((n, x) => n + x.remaining, 0);
        const delivered = rows.reduce((n, x) => n + x.delivered, 0);
        // A cancelled remainder is already returned to `available`; counting it
        // again here would create a false surplus after a cancel/revisit cycle.
        const conserved = available + reserved + delivered;
        return { id: lot.id, cropId: lot.cropId, unit: lot.unit, available, reserved, delivered, conserved };
      });
    },
    getMarketDayReport(marketId) {
      const market = findMarket(s, marketId);
      const rows = Object.values(s.shipments).filter(x => x.marketId === market.id);
      return {
        ...clone(market),
        reservedQuantity: rows.filter(openStatus).reduce((n, x) => n + x.remaining, 0),
        deliveredQuantity: rows.reduce((n, x) => n + x.delivered, 0),
        dueAmount: cash(rows.filter(x => x.status === STATUS.DELIVERED).reduce((n, x) => n + x.delivered * x.unitPrice, 0)),
        settledAmount: cash(rows.filter(x => x.status === STATUS.SETTLED).reduce((n, x) => n + x.paid, 0)),
        cancelledQuantity: rows.filter(x => x.status === STATUS.CANCELLED).reduce((n, x) => n + x.reserved, 0),
      };
    },
    listLedger() { return s.ledger.map(pub); },
    getShipmentTimeline(shipmentId) {
      findShipment(s, shipmentId);
      return s.ledger.filter(x => x.shipmentId === shipmentId).map(pub);
    },
    getSettlementReceipt(shipmentId) {
      const x = findShipment(s, shipmentId);
      const settled = s.ledger.findLast?.(row => row.shipmentId === shipmentId && row.type === 'settled') || s.ledger.slice().reverse().find(row => row.shipmentId === shipmentId && row.type === 'settled');
      return settled ? { shipmentId: x.id, marketId: x.marketId, cropId: x.cropId, quantity: x.delivered, unit: x.unit, unitPrice: x.unitPrice, amount: x.paid, cashAfter: settled.cash, settledAt: settled.at } : null;
    },
    reserveAcrossMarketDays({ cropId, quantity, marketIds = s.markets.map(m => m.id), unitPrice, sellerId = s.actorId, note = '' }) {
      const lot = s.lots[String(cropId)];
      if (!lot) throw new Error('Unknown produce lot: ' + cropId);
      const requested = int(quantity, 'quantity');
      let remaining = requested;
      const allocations = [];
      for (const marketId of marketIds) {
        if (!remaining || !lot.available) break;
        let room;
        try { room = capacity(s, marketId); } catch { continue; }
        if (room === 0) continue;
        const amount = Math.min(remaining, lot.available, room === Infinity ? remaining : room);
        if (amount > 0) {
          allocations.push({ marketId, quantity: amount });
          remaining -= amount;
          lot.available -= amount;
        }
      }
      // Reserve in one pass after planning so a full/closed day cannot consume
      // inventory before a later day is considered.
      for (const allocation of allocations) lot.available += allocation.quantity;
      const reserveOne = apiFor(s).reserve;
      const shipments = allocations.map(allocation => reserveOne({
        ...allocation, cropId, unitPrice, sellerId, note: note || 'weekly-plan-allocation',
      }));
      return { requested, allocated: requested - remaining, unallocated: remaining, shipments };
    },
    getWeeklyPlanReport() {
      const api = apiFor(s);
      return s.markets.map(m => {
        const rows = Object.values(s.shipments).filter(x => x.marketId === m.id);
        const openRows = rows.filter(openStatus);
        const reservedQuantity = openRows.reduce((n, x) => n + x.remaining, 0);
        const deliveredQuantity = rows.reduce((n, x) => n + x.delivered, 0);
        const dueAmount = cash(rows.filter(x => x.status === STATUS.DELIVERED).reduce((n, x) => n + x.delivered * x.unitPrice, 0));
        const settledAmount = cash(rows.filter(x => x.status === STATUS.SETTLED).reduce((n, x) => n + x.paid, 0));
        const cancelledQuantity = rows.filter(x => x.status === STATUS.CANCELLED).reduce((n, x) => n + x.reserved, 0);
        return {
          id: m.id, day: m.day, label: m.label, countyId: m.countyId, open: m.open,
          reservedQuantity, deliveredQuantity, dueAmount, settledAmount, cancelledQuantity,
          remainingCapacity: m.open ? capacity(s, m.id) : 0,
        };
      });
    },
    settleAllDelivered() {
      const ids = Object.values(s.shipments).filter(x => x.status === STATUS.DELIVERED).map(x => x.id);
      ids.forEach(id => apiFor(s).settle({ shipmentId: id }));
      return ids.map(id => pub(s.shipments[id]));
    },
    settleMarketDay({ marketId }) {
      findMarket(s, marketId);
      const ids = Object.values(s.shipments)
        .filter(x => x.marketId === marketId && x.status === STATUS.DELIVERED)
        .map(x => x.id);
      ids.forEach(id => apiFor(s).settle({ shipmentId: id }));
      return { marketId, settled: ids.map(id => pub(s.shipments[id])), receiptCount: ids.length };
    },
    getMarketDayLedger(marketId) {
      const market = findMarket(s, marketId);
      const rows = Object.values(s.shipments).filter(x => x.marketId === market.id);
      return {
        ...clone(market),
        shipments: rows.map(pub),
        openQuantity: rows.filter(openStatus).reduce((n, x) => n + x.remaining, 0),
        deliveredQuantity: rows.reduce((n, x) => n + x.delivered, 0),
        dueAmount: cash(rows.filter(x => x.status === STATUS.DELIVERED).reduce((n, x) => n + x.delivered * x.unitPrice, 0)),
        settledAmount: cash(rows.filter(x => x.status === STATUS.SETTLED).reduce((n, x) => n + x.paid, 0)),
        cancelledQuantity: rows.filter(x => x.status === STATUS.CANCELLED).reduce((n, x) => n + x.reserved, 0),
      };
    },
    getAuditReport() {
      const conservation = apiFor(s).getConservationReport();
      const issues = conservation.filter(x => {
        const lot = s.lots[x.id];
        return !Number.isFinite(lot.initial) || x.conserved !== lot.initial || x.conserved < 0;
      }).map(x => x.id);
      return { ok: issues.length === 0, issues, conservation, ledgerEntries: s.ledger.length, shipmentCount: Object.keys(s.shipments).length };
    },
    serialize() { return JSON.stringify(s); },
  };
}

export function createProduceShipmentBook(options = {}) { return apiFor(makeState(options)); }

export function restoreProduceShipmentBook(serialized) {
  const s = typeof serialized === 'string' ? JSON.parse(serialized) : clone(serialized);
  if (s?.version !== 1 || !Array.isArray(s.markets) || !s.lots || !s.shipments) throw new Error('Unsupported shipment save');
  // JSON.stringify converts Infinity to null; restore the unlimited market capacity sentinel.
  s.markets = s.markets.map(m => ({ ...m, capacity: m.capacity == null ? Infinity : m.capacity }));
  for (const lot of Object.values(s.lots)) {
    if (lot.initial == null) {
      const rows = Object.values(s.shipments).filter(x => x.lotId === lot.id);
      lot.initial = lot.available + rows.filter(openStatus).reduce((n, x) => n + x.remaining, 0) + rows.reduce((n, x) => n + x.delivered, 0);
    }
  }
  return apiFor(s);
}
