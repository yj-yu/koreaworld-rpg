// What a real parking lot record means in play (lots from traffic-ext/parking-lots-tile.js decodeLots): is it open now, what does a stay
// cost, how full is it, which lot is the player in. No DOM, no three.
// Real (the source, 전국주차장정보표준데이터): position, bay count, operating hours per kind of day, the tariff fields.
// ESTIMATED here and marked so: the footprint (no outline in the source), how full a lot is (no occupancy in the source), and the
// reading of the tariff where the source is silent (see feeFor).

/** 0 weekday, 1 Saturday, 2 Sunday or public holiday (the source's 평일, 토요일, 공휴일 columns; Sunday follows the holiday column) */
export const dayType = (weekday, holiday) => (holiday || weekday === 0 ? 2 : weekday === 6 ? 1 : 0);

/** [open, close] minutes of that kind of day, [0, 1440] when open all day, null when not operated */
export function hoursOn(lot, type) {
  if (!lot.hours) return [0, 1440];
  const o = lot.hours[type * 2], c = lot.hours[type * 2 + 1];
  if (o < 0) return null;
  // the source writes all day as 00:00 to 23:59, and a few rows as the same minute twice
  return o === c || o <= 1 && c >= 1439 ? [0, 1440] : [o, c >= 1439 ? 1440 : c];
}
/** open at this minute (0..1439) of this kind of day. A close before the open runs past midnight (09:00 to 01:00) */
export function openNow(lot, minute, type) {
  const h = hoursOn(lot, type); if (!h) return false;
  return h[0] < h[1] ? minute >= h[0] && minute < h[1] : minute >= h[0] || minute < h[1];
}

/**
 * Fee in won for a stay of `minutes`: { won, est } or null when the source states no usable tariff.
 * Free lots cost 0. Paid: the first base minutes cost the base fee, every started added unit after that the added fee, and a day
 * ticket, where stated, caps each 24 hours. est marks a reading the source does not spell out: an empty base fee with an added fee
 * is read as a free first period, and a base fee with no added fee is read as charged again for every started base period.
 */
export function feeFor(lot, minutes) {
  if (lot.fee === 'free') return { won: 0, est: false };
  const r = lot.rate; if (!r || !(minutes >= 0)) return null;
  const [bm, bw, am, aw, day] = r, add = am > 0 && aw >= 0;
  if (!(bm > 0) || bw < 0 && !add) return day > 0 ? { won: Math.ceil(Math.max(minutes, 1) / 1440) * day, est: true } : null;
  let est = bw < 0 || !add;
  const part = m => (m <= 0 ? 0 : Math.max(bw, 0) + (m <= bm ? 0 : add ? Math.ceil((m - bm) / am) * aw : Math.ceil((m - bm) / bm) * Math.max(bw, 0)));
  const days = Math.floor(minutes / 1440), rest = minutes - days * 1440;
  if (!(day > 0)) return { won: days * part(1440) + part(rest), est };
  return { won: days * Math.min(day, part(1440)) + Math.min(day, part(rest)), est };
}

/**
 * Share of a lot's stalls that hold a car at this hour: an ESTIMATED model, not a count (the source has no occupancy).
 * Open lots follow the day (fullest 10:00 to 18:00), free ones fuller than paid ones. Outside operating hours an off street lot
 * keeps a few cars behind its gate, while an on street lot fills up: kerb bays are not charged then.
 */
export function fillShare(lot, hour, type) {
  const h = Number.isFinite(hour) ? ((Math.floor(hour) % 24) + 24) % 24 : 12;
  if (!openNow(lot, h * 60 + 30, type)) return lot.type === 'onstreet' ? 0.6 : 0.1;
  const day = h < 6 ? 0.3 : h < 10 ? 0.5 : h < 18 ? 0.75 : h < 22 ? 0.55 : 0.4;
  return Math.min(0.95, day * (lot.fee === 'free' ? 1.15 : lot.fee === 'paid' ? 0.85 : 1));
}

/** ESTIMATED radius (m) of the ground a lot takes: about 27 m2 per bay with its share of aisle, as a disc, 8 to 90 m */
export const footprint = lot => Math.max(8, Math.min(90, Math.sqrt(lot.spots * 27 / Math.PI)));

/** the nearest lot whose point is within r m (default: its estimated footprint, at most cap m) of x, z: { lot, d } or null */
export function lotNear(lots, x, z, r, cap = 25) {
  let best = null;
  for (const lot of lots || []) {
    const d = Math.hypot(lot.x - x, lot.z - z);
    if (d <= (r ?? Math.min(cap, footprint(lot))) && (!best || d < best.d)) best = { lot, d };
  }
  return best;
}

/** what a board at the gate would say, as data for the runtime to word: bays, today's hours, open now, tariff, an hour's fee */
export function boardOf(lot, minute, type) {
  const h = hoursOn(lot, type), r = lot.rate, hour = feeFor(lot, 60);
  return {
    spots: lot.spots, hours: h, allDay: !!h && h[0] === 0 && h[1] === 1440, open: openNow(lot, minute, type), fee: lot.fee,
    base: r && r[0] > 0 && r[1] >= 0 ? [r[0], r[1]] : null, add: r && r[2] > 0 && r[3] >= 0 ? [r[2], r[3]] : null,
    day: r && r[4] > 0 ? r[4] : null, month: r && r[5] > 0 ? r[5] : null, hour,
  };
}
