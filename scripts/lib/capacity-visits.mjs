import { visitSlot, visitZone } from './visit-sites.mjs';

// Apportion integer weights by available surplus or deficit. At most 16
// 16-bit entries can contribute. Products are exact in a JS Number.
function allocate(entries, amount, available, field, sign) {
  let left = amount;
  for (const entry of entries) {
    const numerator = entry.limit * amount;
    entry.remainder = numerator % available;
    entry.change = Math.floor(numerator / available);
    left -= entry.change;
  }
  entries.sort((a, b) => b.remainder - a.remainder || a.slot - b.slot);
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i];
    e.row[field] += sign * (e.change + (i < left ? 1 : 0));
  }
}

function balance(zone, field, stats, kinds) {
  const selected = field === 'retail' ? ['traditional'] : ['library', 'village', 'forest'];
  const total = zone.reduce((s, e) => s + e.row[field], 0);
  const mean = Math.floor(total / zone.length);
  const donors = [], targets = [];
  let supply = 0, demand = 0;
  for (const entry of zone) {
    const { row, slot, sites } = entry;
    const value = row[field];
    if (!Number.isInteger(value) || value < 0 || value > 65535) throw Error('Invalid visit weight: ' + field);
    if (sites && selected.some(kind => sites.has(kind))) {
      stats.matched++;
      stats.before += value;
      for (const kind of selected) if (sites.has(kind)) kinds[kind].matched++;
      if (value >= mean) continue;
      // The directory establishes presence but not size. Restore at most
      // the local mean, without multiplying by the number of names.
      demand += mean - value;
      targets.push({ row, slot, sites, before: value, limit: mean - value });
    } else if (value > mean) {
      const limit = Math.min(value - mean, Math.floor(value / 4));
      if (!limit) continue;
      donors.push({ row, slot, limit });
      supply += limit;
    }
  }
  const amount = Math.min(supply, demand);
  if (!amount) return;
  allocate(donors, amount, supply, field, -1);
  allocate(targets, amount, demand, field, 1);
  stats.adjustedZones++;
  stats.shifted += amount;
  for (const target of targets) if (target.row[field] > target.before) {
    stats.raised++;
    for (const kind of selected) if (target.sites.has(kind)) kinds[kind].raised++;
  }
  const after = zone.reduce((s, e) => s + e.row[field], 0);
  if (after !== total) throw Error('Unbalanced local visit weights: ' + field);
}

export function calibrateVisits(rows, { zones, counts }) {
  const buckets = new Map();
  for (const row of rows) {
    if (!row.district) continue;
    const x = row.gx * 32 + (row.sl & 31), z = row.gz * 32 + (row.sl >> 5);
    const key = visitZone(x, z, row.district), sites = zones.get(key);
    if (!sites) continue;
    const slot = visitSlot(x, z);
    if (!buckets.has(key)) buckets.set(key, []);
    const bucket = buckets.get(key);
    if (bucket.some(e => e.slot === slot)) throw Error('Duplicate visit cell');
    bucket.push({ row, slot, sites: sites.get(slot) });
  }
  const kinds = {};
  for (const [kind, info] of Object.entries(counts)) kinds[kind] = { ...info, matched: 0, raised: 0 };
  const summary = { kinds };
  for (const field of ['retail', 'leisure']) {
    const stats = summary[field] = { matched: 0, before: 0, raised: 0, shifted: 0, adjustedZones: 0 };
    for (const zone of buckets.values()) balance(zone, field, stats, kinds);
    stats.after = stats.before + stats.shifted;
  }
  return summary;
}
