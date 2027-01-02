/**
 * Reconciles saved shipments when the county radio weekly plan changes.
 * Historical market cards remain readable; open lots move to a live market when
 * capacity allows, otherwise only the undelivered remainder is returned.
 */
import { normalizeFieldPlan, restoreProduceShipmentBook, STATUS } from './produce-shipment.js?v=kw23-24c653';

const OPEN = new Set([STATUS.RESERVED, STATUS.PARTIAL]);

export function reconcileShipmentPlan(book, nextPlan, { fallbackMarketId = '' } = {}) {
  if (!book || typeof book.state !== 'object') throw new TypeError('shipment book is required');
  const state = book.state;
  const requested = normalizeFieldPlan(nextPlan);
  const requestedIds = new Set(requested.map(m => m.id));
  const historical = state.markets.filter(m => !requestedIds.has(m.id)).map(m => ({ ...m, open: false }));
  let next = restoreProduceShipmentBook({ ...state, markets: [...requested, ...historical] });
  const changes = [];
  const targets = () => next.listMarketDays().filter(m => m.open && requestedIds.has(m.id)).sort((a, b) => String(a.day).localeCompare(String(b.day)) || a.id.localeCompare(b.id));
  for (const shipment of next.listShipments()) {
    if (!OPEN.has(shipment.status) || requestedIds.has(shipment.marketId)) continue;
    const candidates = targets().filter(m => m.id !== shipment.marketId && m.remainingCapacity >= shipment.remaining);
    const target = (fallbackMarketId && candidates.find(m => m.id === fallbackMarketId)) || candidates[0];
    if (target) {
      next.reassign({ shipmentId: shipment.id, marketId: target.id, reason: 'weekly-plan-updated' });
      changes.push({ kind: 'reassigned', shipmentId: shipment.id, from: shipment.marketId, to: target.id, quantity: shipment.remaining });
    } else {
      next.cancel({ shipmentId: shipment.id, reason: 'weekly-plan-no-capacity' });
      changes.push({ kind: 'cancelled', shipmentId: shipment.id, marketId: shipment.marketId, quantity: shipment.remaining });
    }
  }
  return { book: next, changes, retiredMarketIds: historical.map(m => m.id) };
}
