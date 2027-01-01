// Shared fishery settlement for wild catches and aquaculture harvests.
// DOM-free, deterministic and reusable by both job paths.
const roundKg = n => Math.round(n * 10) / 10;
const finiteKg = n => Number.isFinite(n) && n > 0;

// A farm may harvest several lots of the same species. Validate each
// weight before grouping so an invalid lot cannot cancel out another.
function harvestRows(rows) {
  if (!Array.isArray(rows)) return null;
  const totals = new Map();
  for (const row of rows) {
    if (typeof row?.species !== 'string' || !row.species.trim() ||
        !Number.isSafeInteger(row.kg) || row.kg <= 0) return null;
    const species = row.species.trim();
    totals.set(species, (totals.get(species) || 0) + row.kg);
  }
  return Array.from(totals, ([species, kg]) => ({ species, kg }));
}

export function addHaul(lots, first, second, kg, firstKg) {
  if (!Array.isArray(lots) || !Number.isSafeInteger(kg) || kg <= 0 || !Number.isSafeInteger(firstKg) || firstKg < 0 || firstKg > kg || typeof first !== 'string' || !first.trim() || typeof second !== 'string' || !second.trim()) throw new RangeError('Invalid haul');
  const add = (species, weight) => { if (!weight) return; const lot = lots.find(row => row.species === species); if (lot) lot.kg += weight; else lots.push({ species, kg: weight }); };
  if (first === second) add(first, kg); else { add(first, firstKg); add(second, kg - firstKg); }
}

export function landingManifest(lots, totalKg) {
  if (!Number.isSafeInteger(totalKg) || totalKg <= 0 || !Array.isArray(lots)) return null;
  let remaining = totalKg; const seen = new Set();
  for (const lot of lots) { if (!lot || typeof lot.species !== 'string' || !lot.species.trim() || seen.has(lot.species) || !Number.isSafeInteger(lot.kg) || lot.kg <= 0 || lot.kg > remaining) return null; seen.add(lot.species); remaining -= lot.kg; }
  return remaining === 0 ? lots.map(({ species, kg }) => ({ species, kg })) : null;
}

export function createCatchBatch({ id, source, portId = 'unknown-port', marketId = 'regional-market', catchRows, totalKg, createdAt = Date.now() }) {
  if (!id || !['wild', 'aquaculture'].includes(source) || !finiteKg(totalKg)) throw new TypeError('invalid fishery batch');
  const rows = source === 'aquaculture' ? harvestRows(catchRows) : catchRows;
  const manifest = catchRows == null ? null : landingManifest(rows, totalKg);
  if (catchRows != null && !manifest) throw new RangeError('Invalid landing manifest'); return { schema: 1, id: String(id), source, portId: String(portId), marketId: String(marketId), rows: manifest || [{ species: '수산물', kg: roundKg(totalKg) }], totalKg: roundKg(totalKg), createdAt, status: 'listed', bids: [], winner: null, deliveredAt: null, cancelledAt: null };
}

export function placeBid(batch, { id, buyer, amount, placedAt = Date.now(), expiresAt = placedAt + 30000 }) {
  if (batch.status !== 'listed' || !id || !buyer || !(Number.isFinite(amount) && amount >= 0)) return false;
  batch.bids.push({ id: String(id), buyer: String(buyer), amount: Math.max(0, Math.round(amount / 100) * 100), placedAt, expiresAt }); return true;
}

export function settleAuction(batch, now = Date.now()) {
  if (batch.status !== 'listed') return batch;
  const live = batch.bids.filter(bid => bid.expiresAt >= now); live.sort((a, b) => b.amount - a.amount || a.placedAt - b.placedAt || a.id.localeCompare(b.id));
  const bid = live[0]; if (!bid) { batch.status = 'unsold'; return batch; }
  batch.winner = { id: bid.id, buyer: bid.buyer, amount: bid.amount }; batch.status = 'awarded'; return batch;
}

export function completeDelivery(batch, now = Date.now()) {
  if (batch.status !== 'awarded' || !batch.winner) return null;
  batch.status = 'delivered'; batch.deliveredAt = now; return { amount: batch.winner.amount, batch };
}

export function cancelBatch(batch, now = Date.now()) { if (batch.status === 'delivered') return false; batch.status = 'cancelled'; batch.cancelledAt = now; return true; }

export function settleCatchBatch(batch, { base, buyer = 'regional-market', now = Date.now() }) {
  if (batch.status === 'delivered') return { base: batch.winner.amount, text: '🎣 고기 ' + batch.totalKg + 'kg을 위판장에 넘겼습니다', batch };
  const amount = Math.max(0, Math.round(Number(base) || 0));
  placeBid(batch, { id: 'model:' + batch.id, buyer, amount, placedAt: now, expiresAt: now }); settleAuction(batch, now);
  const delivery = completeDelivery(batch, now); if (!delivery) throw new Error('fishery batch was not delivered');
  return { base: delivery.amount, text: '🎣 고기 ' + batch.totalKg + 'kg을 위판장에 넘겼습니다', batch };
}

export function recordBatch(state, batch) {
  if (!state || typeof state !== 'object') throw new TypeError('state is required');
  state.shipments ||= {}; const prior = state.shipments[batch.id];
  if (prior) { if (prior.totalKg !== batch.totalKg || prior.source !== batch.source) throw new Error('fishery batch id collision'); return prior; }
  state.shipments[batch.id] = batch; return batch;
}
