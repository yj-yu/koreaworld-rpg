import { extractInitials } from './directory-initials.js';

// On-demand directory. No global row cache or dependency on the render loop.
// The market venue is the reported coordinate. The date follows the local five-day cycle.
export const PARKING = 1, RESTROOM = 2, PRODUCE = 4, SEAFOOD = 8, FOOD = 16, STALLS = 32;
const DAY = 86400000, KST = 9 * 3600000;

export function marketCalendar(now = Date.now()) {
  const start = Math.floor((now + KST) / DAY) * DAY;
  const dates = [], next = Array(6).fill(-1);
  // The last days of a month vary, so adding five days to a previous market can be wrong.
  for (let i = 0; i < 10; i++) {
    const day = new Date(start + i * DAY);
    const digit = ((day.getUTCDate() - 1) % 5) + 1;
    dates.push({ digit, label: day.toISOString().slice(5, 10) });
    if (next[digit] < 0) next[digit] = i;
  }
  return { dates, next, midnight: start + DAY - KST };
}

// A local five-day market may be written either way on the register or its signs.
// Fold full-width keyboard digits too. Keep the original spelling in the index for partial matches.
const normalize = value => value.normalize('NFKC').toLowerCase().replace(/[\s\-']/g, '');
export const marketAlias = text => text.includes('일') ? text.replace(/(?:오|5)일(?:시장|장)/g, '5일장') : text;
export function marketTokens(name, place, enName, enPlace) {
  // Clean each field before joining. The index keeps a single compact string
  // instead of slices of a longer record, and typing needs only substring tests.
  const original = normalize(name);
  const other = marketAlias(original);
  const fields = [original, normalize(place), normalize(enName), normalize(enPlace)];
  if (original !== other) fields.push(other);
  return fields.join('|');
}

// A date, location or facilities filter needs neither language index.
// Share the translator and address words only within this directory.
class Market {
  #labels;
  #name;
  #place;
  #local;
  #tokens;

  constructor(name, place, province, digit, flags, x, z, distance, labels) {
    this.name = name;
    this.place = place;
    this.province = province;
    this.digit = digit;
    this.flags = flags;
    this.x = x;
    this.z = z;
    this.distance = distance;
    this.#labels = labels;
  }

  get enName() { return this.#name ??= this.#labels.english(this.name); }

  get enPlace() {
    if (this.#place === undefined) {
      const { words, english } = this.#labels;
      this.#place = this.place.split(' ').map(word => {
        if (!words.has(word)) words.set(word, english(word));
        return words.get(word);
      }).join(' ');
      if (--this.#labels.remaining === 0) words.clear();
    }
    return this.#place;
  }

  get localTokens() {
    if (this.#tokens !== undefined) return this.#tokens;
    if (this.#local === undefined) {
      const name = normalize(this.name), other = marketAlias(name);
      this.#local = name + '|' + normalize(this.place) + (other === name ? '' : '|' + other);
    }
    return this.#local;
  }

  get searchTokens() {
    return this.#labels.english === untranslated ? this.localTokens : this.tokens;
  }

  get tokens() {
    if (this.#tokens === undefined) {
      this.#tokens = marketTokens(this.name, this.place, this.enName, this.enPlace);
      this.#local = undefined;
    }
    return this.#tokens;
  }
}

const untranslated = s => s;
export function projectMarkets(data, toXZ, x, z, english = untranslated) {
  if (!Array.isArray(data?.rows) || !data.rows.length || data.rows.length > 500) throw Error('Market directory schema');
  const labels = { english, words: new Map(), remaining: data.rows.length };
  return data.rows.map(([name, district, locality, lat, lon, digit, flags]) => {
    if (!name || !district || !(lat > 33 && lat < 39 && lon > 124 && lon < 132) ||
        !Number.isInteger(digit) || digit < 1 || digit > 5 || !Number.isInteger(flags)) throw Error('Bad market record');
    const [mx, mz] = toXZ(lat, lon);
    const place = locality ? district + ' ' + locality : district;
    return new Market(name, place, district.split(' ')[0], digit, flags, mx, mz, Math.hypot(mx - x, mz - z), labels);
  });
}

// Focusing the search box gives us the keyboard animation to prepare labels.
// Keep date-only browsing cheap and let input interrupt between short batches.
// Pasting before the last batch is safe: getters compute missing tokens on demand.
export function prepareMarketSearch(rows, signal) {
  let next = 0, timer;
  function schedule() {
    if (globalThis.scheduler?.postTask) globalThis.scheduler.postTask(batch, { priority: 'background' });
    else timer = setTimeout(batch, 0);
  }
  function batch() {
    if (signal.aborted) return;
    const until = performance.now() + 2;
    do {
      void rows[next++].searchTokens;
    } while (next < rows.length && performance.now() < until);
    if (next < rows.length) schedule();
  }
  if (!rows.length || signal.aborted) return;
  if (!globalThis.scheduler?.postTask) signal.addEventListener('abort', () => clearTimeout(timer), { once: true });
  schedule();
}

// Filters are conjunctive. Sorting always acts on a result list, never on the source.
export function findMarkets(rows, calendar, { query = '', province, day = -1, mask = 0, soonest = false } = {}) {
  const terms = query.trim().split(/\s+/).map(word => marketAlias(normalize(word))).filter(Boolean);
  // Published English labels contain no Hangul. Try Korean words first so
  // a mixed query translates only surviving rows. Digits can occur in either.
  const initials = extractInitials(terms);
  const local = [], other = [];
  for (const term of terms) {
    if (/[가-힣]/.test(term) && !term.includes('|')) local.push(term);
    else other.push(term);
  }
  const literal = query.includes('|');
  const selected = day < 0 ? null : calendar.dates[day];
  const result = rows.filter(r => {
    if ((province && province !== r.province) || (selected && selected.digit !== r.digit) ||
        (r.flags & mask) !== mask) return false;
    if (initials && !initials(r.localTokens ?? r.tokens)) return false;
    for (const term of local) if (!(r.localTokens ?? r.tokens).includes(term)) return false;
    if (other.length) {
      const index = literal ? r.tokens : r.searchTokens ?? r.tokens;
      for (const term of other) if (!index.includes(term)) return false;
    }
    return true;
  });
  return result.sort((a, b) =>
    (soonest && !selected && calendar.next[a.digit] - calendar.next[b.digit]) || a.distance - b.distance);
}
