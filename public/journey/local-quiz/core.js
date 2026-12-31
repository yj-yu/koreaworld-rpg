import { fieldTrip } from './field-trip.js';
import { townName } from './towns.js';
export { townName };

// These are catalogue categories, not mutually exclusive descriptions of
// the real world. A historic market can also be a tourist attraction.
const kinds = {
  museum: ['박물관과 미술관', 'Museums and galleries'],
  heritage: ['국가유산', 'National heritage'],
  market: ['전통시장과 상점가', 'Traditional markets and shopping streets'],
  park: ['도시공원', 'Urban parks'],
  forest: ['자연휴양림', 'Recreational forests'],
  library: ['도서관', 'Libraries'],
  attraction: ['관광지', 'Tourist attractions'],
  tree: ['보호수', 'Protected trees'],
};
const categoryHint = /박물관|미술관|시장|상점가|공원|휴양림|도서관|관광지|보호수|museum|gallery|market|park|forest|library|tourist|protected tree/i;
const normalize = s => s.normalize('NFKC').toLowerCase().replace(/[\p{P}\s]/gu, '');

function shuffled(items, random) {
  const copy = items.slice();
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

// Index both languages before selecting a city. A name shared by two
// towns cannot identify a town, even if only one of them is in the round.
function catalogue(rows, en) {
  const places = [], towns = new Map(), owners = new Map(), categories = new Map();
  function record(map, name, value) {
    if (!map.has(name)) map.set(name, value);
    else if (map.get(name) !== value) map.set(name, null);
  }
  // Both decks group entries by town. Reuse the current label and stem
  // without retaining a pack between rounds.
  let lastCity, town, stem;
  for (const row of rows) {
    if (!Array.isArray(row) || row.length < 8) continue;
    const [cityId, kind, ko, english, factKo, factEn, source, ref] = row;
    if (!Object.hasOwn(kinds, kind) || ref == null || !String(ref).trim()) continue;
    if (![cityId, ko, english, factKo, factEn, source].every(v => typeof v === 'string' && v.trim())) continue;
    const name = (en ? english : ko).trim();
    const aliases = [normalize(ko), normalize(english)];
    if (aliases.some(s => !s)) continue;
    for (const alias of aliases) {
      record(owners, alias, cityId);
      record(categories, cityId + '/' + alias, kind);
    }
    if (lastCity !== cityId) {
      lastCity = cityId;
      town = townName(cityId, en);
      towns.set(cityId, town);
      stem = normalize(en ? town.split(',')[0].replace(/ City$/, '') : cityId.split(' ').at(-1).replace(/[시군]$/, ''));
    }
    const mentionsTown = aliases[en ? 1 : 0].includes(stem);
    places.push({
      cityId, kind, town, name, aliases, mentionsTown, source,
      fact: en ? factEn : factKo, key: JSON.stringify([cityId, source, ref]),
    });
  }
  const distinct = places.filter(p => p.aliases.every(a => categories.get(p.cityId + '/' + a) === p.kind));
  const geographic = distinct.filter(p => !p.mentionsTown && p.aliases.every(a => owners.get(a) === p.cityId));
  return { distinct, geographic, towns: [...new Set(towns.values())] };
}

function choice(question, correct, alternatives, random) {
  const wrong = [...new Set(alternatives)].filter(s => s !== correct);
  if (wrong.length < 2) return null;
  const options = shuffled([correct, ...shuffled(wrong, random).slice(0, 2)], random);
  return { question, options, answer: options.indexOf(correct) };
}

// The two decks already carry bilingual source notes. Only remove a
// specific field from a recognized sentence. Keep its unit, reporting
// year and qualifiers visible, including on the review card.
const year = 'year', fee = 'fee';
const fields = {
  market: [
    [/끝자리가 (\d 또는 \d)인 날/, /end(?:ing)? in (\d or \d)\./],
    [/개설 연도는 (\d{4})년/, /opening year is (\d{4})\./, year],
  ],
  heritage: [
    [/국가유산청 분류는 (\S+)이며/, /designated as ([A-Za-z ]+) in \d{4}\./],
    [/지정 연도는 (\d{4})년/, /designated as [A-Za-z ]+ in (\d{4})\./, year],
  ],
  park: [
    [/㎡인 (\S+공원)이에요/, /This ([a-z]+ park) covers/],
    [/공원 지정 고시 연도는 (\d{4})년/, /designation notice dates to (\d{4})\./, year],
  ],
  library: [
    [/도서 ([\d,]+)권/, / ([\d,]+) books and/],
    [/열람 좌석 ([\d,]+)석/, / ([\d,]+) reading seats\./],
  ],
  forest: [[/수용 인원은 ([\d,]+)명/, /visitor capacity of ([\d,]+)\./]],
  museum: [[/어른 관람료는 ([\d,]+)원/, /fees of ([\d,]+) won for adults/, fee]],
  attraction: [[/주차 공간이 ([\d,]+)면/, /lists ([\d,]+) parking spaces/]],
};

function valueOf(note, pattern) {
  const value = pattern.exec(note)?.[1];
  // Blanking a value that also occurs elsewhere leaves the answer on
  // screen. This includes a survey year equal to a small book count.
  if (!value || note.indexOf(value) !== note.lastIndexOf(value)) return null;
  return value;
}

// In small packs there can be only two markets or museums. Supplement
// years with designation dates, or adult prices with other admission
// prices, without inventing values or mixing incompatible units.
function supplement(options, unit, places, en, answer) {
  const patterns = unit === year
    ? [fields.market[1], fields.heritage[1], fields.park[1]]
    : [[/어린이 관람료는 ([\d,]+)원/, /and ([\d,]+) won for children/]];
  for (const other of places) {
    if (unit === fee && other.kind !== 'museum') continue;
    for (const pair of patterns) {
      const value = valueOf(other.fact, pair[en ? 1 : 0]);
      if (value && value !== answer) options.add(value);
    }
  }
}

// Prefer values of the same field from this province and register.
// Descriptive notes and small decks still work with the standard questions.
function factQuestion(place, places, en, random) {
  const group = fields[place.kind];
  if (!group) return null;
  const offset = place.kind === 'library' && random() < 0.5 ? 1 : 0;
  for (let i = 0; i < group.length; i++) {
    const pair = group[(offset + i) % group.length];
    const pattern = pair[en ? 1 : 0];
    const answer = valueOf(place.fact, pattern);
    if (!answer || place.name.toLowerCase().includes(answer.toLowerCase())) continue;
    const options = new Set();
    for (const other of places) {
      if (other === place || other.kind !== place.kind || other.source !== place.source) continue;
      const value = valueOf(other.fact, pattern);
      if (value && value !== answer) options.add(value);
    }
    if (options.size < 2 && pair[2]) supplement(options, pair[2], places, en, answer);
    if (options.size < 2) continue;
    const clue = place.fact.replace(answer, '[?]');
    return choice(`[${place.town}] ${place.name}\n${clue}`, answer, options, random);
  }
  return null;
}

export function makeRound(rows, { cityId, en = false, random = Math.random, limit = 5 } = {}) {
  if (!Array.isArray(rows) || !Number.isFinite(limit) || limit < 1) return [];
  const { distinct, geographic, towns } = catalogue(rows, en);
  const labels = Object.values(kinds).map(pair => pair[en ? 1 : 0]);
  const inScope = p => !cityId || p.cityId === cityId;
  const cards = [], used = new Set(), prompts = new Set(), names = new Set();
  const full = () => cards.length >= Math.floor(limit);
  function available(p) {
    return !used.has(p.key) && !p.aliases.some(a => names.has(a));
  }
  function add(p, card) {
    if (!card || prompts.has(card.question)) return false;
    prompts.add(card.question);
    used.add(p.key);
    for (const alias of p.aliases) names.add(alias);
    cards.push({ ...card, cityId: p.cityId, fact: p.fact, source: p.source, key: p.key });
    return true;
  }

  // Mix one local record into a town round or two different subjects
  // into a province round. Leave room for the geography questions.
  const pool = shuffled(distinct.filter(inScope), random);
  const subjects = new Set();
  const target = Math.min(cityId ? 1 : 2, Math.floor(limit / 2));
  if (target) for (const p of pool) {
    if (subjects.has(p.kind) || !available(p)) continue;
    if (add(p, factQuestion(p, distinct, en, random))) subjects.add(p.kind);
    if (subjects.size >= target) break;
  }

  // Keep at least one geography or category card. Reuse the same source
  // and review key so a missed exercise replays with the original numbers.
  if (cards.length + 1 < Math.floor(limit)) {
    for (const p of pool) {
      if (!available(p)) continue;
      const task = fieldTrip(p, en, random);
      if (task && add(p, choice(...task, random))) break;
    }
  }

  // In a city round the town is already on screen. Jeju has only two
  // municipalities. Neither case should ask for a town from three names.
  const canAskTown = !cityId && towns.length >= 3;
  for (const p of shuffled(geographic.filter(inScope), random)) {
    if (!available(p)) continue;
    const where = () => canAskTown && choice(en
      ? `Which city or county is home to ${p.name}?`
      : `‘${p.name}’의 소재지는 어느 시군일까요?`, p.town, towns, random);
    const which = () => {
      const prompt = en ? `Which place is in ${p.town}?` : `${p.town}에 있는 장소는 어디일까요?`;
      if (prompts.has(prompt)) return null;
      const other = geographic.filter(q => q.cityId !== p.cityId);
      const similar = other.filter(q => q.kind === p.kind);
      return choice(prompt, p.name, (similar.length >= 2 ? similar : other).map(q => q.name), random);
    };
    if (canAskTown && random() < 0.5) add(p, where());
    else if (!add(p, which())) add(p, where());
    if (full()) return cards;
  }

  // Prefer places whose names do not spell out their category. Retain
  // an easier question for small packs where no geographical clue works.
  for (const easy of [false, true]) {
    for (const p of pool) {
      if (!available(p) || categoryHint.test(p.name) !== easy) continue;
      const prompt = en
        ? `Which category lists ${p.name} in ${p.town}?`
        : `${p.town}에서 ‘${p.name}’의 분류는 무엇일까요?`;
      add(p, choice(prompt, kinds[p.kind][en ? 1 : 0], labels, random));
      if (full()) return cards;
    }
  }
  return cards;
}
