// One practical question per trip. Interpret the bilingual survey entries
// already loaded for this round. The group, date and occupancy are fictional.
// Nothing here is a live price, an opening guarantee or a booking.
const format = n => n.toLocaleString('en-US');
const oneOf = (list, random) => list[Math.floor(random() * list.length)];

function numbers(note, pattern) {
  const match = pattern.exec(note);
  if (!match) return null;
  if (!match.slice(1).every(s => /^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(s))) return null;
  const values = match.slice(1).map(s => Number(s.replaceAll(',', '')));
  return values.every(v => Number.isSafeInteger(v) && v >= 0 && v <= 10000000) ? values : null;
}

function market(note, en, random) {
  const days = numbers(note, en ? /end(?:ing)? in (\d) or (\d)\./ : /끝자리가 (\d) 또는 (\d)인 날/);
  if (!days || days[1] - days[0] !== 5 && !(days[0] === 5 && days[1] === 0)) return;
  // All candidates fall in the first 28 days. There is no ambiguous
  // rollover from the 30th into a month without a 31st.
  const start = 1 + Math.floor(random() * 22);
  let next = start;
  while (!days.includes(next % 10)) next++;
  const label = d => en ? 'Day ' + d : d + '일';
  const question = en
    ? `The register gives market dates ending in ${days.join(' or ')}. Arriving on day ${start}, what is the first market date you can catch, including arrival day?`
    : `장날은 날짜 끝자리가 ${days.join(' 또는 ')}인 날이에요. ${start}일에 도착한다면 도착일을 포함해 가장 빠른 장날은 언제일까요?`;
  const other = Array.from({length: 5}, (_, i) => start + i).filter(d => d !== next);
  return [question, label(next), other.map(label)];
}

function tickets(note, en, random) {
  const fees = numbers(note, en
    ? /fees of ([\d,]+) won for adults and ([\d,]+) won for children/
    : /어른 관람료는 ([\d,]+)원, 어린이 관람료는 ([\d,]+)원/);
  if (!fees || !fees[0] || fees[1] > fees[0]) return;
  const [adult, child] = fees;
  const a = oneOf([2, 3, 4], random), c = oneOf([1, 2, 3], random);
  const total = a * adult + c * child;
  const money = n => en ? format(n) + ' won' : format(n) + '원';
  const question = en
    ? `The register lists ${money(adult)} per adult and ${money(child)} per child. What would ${a} adults and ${c === 1 ? 'one child' : c + ' children'} pay without discounts?`
    : `자료에 나온 관람료는 어른 ${money(adult)}, 어린이 ${money(child)}입니다. 어른 ${a}명과 어린이 ${c}명의 관람료를 할인 없이 합하면 얼마일까요?`;
  return [question, money(total), [total - adult, total + adult, a * adult, (a + c) * adult].map(money)];
}

function capacity(kind, note, en, random) {
  const [ko, english, unit, units] = {
    library: [/열람 좌석 ([\d,]+)석/, / ([\d,]+) reading seats\./, '열람 좌석', 'reading seats'],
    forest: [/수용 인원은 ([\d,]+)명/, /visitor capacity of ([\d,]+)\./, '수용 인원', 'visitor places'],
    attraction: [/주차 공간이 ([\d,]+)면/, /lists ([\d,]+) parking spaces/, '주차 공간', 'parking spaces'],
  }[kind];
  const size = numbers(note, en ? english : ko)?.[0];
  if (!size || size < 8) return;
  const group = oneOf([2, 3, 4, 5].filter(n => n * 3 <= size), random);
  const used = 1 + Math.floor(random() * Math.floor(size / 3));
  const count = Math.floor((size - used) / group);
  const suffix = kind === 'attraction' ? '대' : '명';
  const koUnit = kind === 'attraction' ? '면' : kind === 'library' ? '석' : '명';
  const question = en
    ? `Of the ${format(size)} recorded ${units}, imagine ${used} already in use. How many more whole groups of ${group} ${kind === 'attraction' ? 'cars' : 'people'} fit?`
    : `자료상 ${unit} ${format(size)}${koUnit} 중 이미 사용 중인 수는 ${used}${koUnit}입니다. ${group}${suffix}씩 몇 팀까지 더 들어갈 수 있을까요?`;
  const label = n => en ? format(n) + (n === 1 ? ' group' : ' groups') : format(n) + '팀';
  return [question, label(count), [count - 1, count + 1, Math.floor(size / group)].map(label)];
}

function anniversary(kind, note, en, random) {
  const heritage = kind === 'heritage';
  const pattern = heritage
    ? (en ? /designated as [A-Za-z ]+ in (\d{4})\./ : /지정 연도는 (\d{4})년/)
    : (en ? /designation notice dates to (\d{4})\./ : /공원 지정 고시 연도는 (\d{4})년/);
  const year = numbers(note, pattern)?.[0];
  if (!year || year < 1900) return;
  const years = oneOf([10, 20, 25, 30, 50], random);
  const event = heritage ? '지정' : '공원 지정 고시';
  const question = en
    ? `The ${heritage ? 'heritage designation' : 'park designation notice'} dates to ${year}. Which year marks its ${years}th anniversary?`
    : `${event} 연도는 ${year}년이에요. ${event} ${years}주년은 몇 년일까요?`;
  const label = n => String(n) + (en ? '' : '년');
  const answer = year + years;
  return [question, label(answer), [answer - 1, answer + 1, answer - 5, answer + 5].map(label)];
}

export function fieldTrip(place, en, random) {
  const {kind, fact} = place;
  let task;
  if (kind === 'market') task = market(fact, en, random);
  if (kind === 'museum') task = tickets(fact, en, random);
  if (kind === 'library' || kind === 'forest' || kind === 'attraction') task = capacity(kind, fact, en, random);
  if (kind === 'park' || kind === 'heritage') task = anniversary(kind, fact, en, random);
  if (!task) return null;
  const [prompt, answer, alternatives] = task;
  return [`[${place.town}] ${place.name}\n${prompt}`, answer, alternatives];
}
