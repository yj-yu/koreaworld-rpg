// The year on the heritage register is not the construction year. Only
// interpret a bilingual pair when both records describe the same event.
import { int, pick, step } from './kit.js';

const categories = [
  ['사적', 'a Historic Site'],
  ['보물', 'a Treasure'],
  ['시도유형문화유산', 'Provincial Tangible Cultural Heritage'],
  ['문화유산자료', 'Cultural Heritage Material'],
  ['시도기념물', 'a Provincial Monument'],
  ['명승', 'a Scenic Site'],
  ['국보', 'a National Treasure'],
];

export function record(row) {
  if (!Array.isArray(row) || row.length !== 8 || row[1] !== 'heritage' || row[6] !== 'khs'
    || !row.every(x => typeof x === 'string' && x.trim())) return null;
  const [, , ko, en, left, right, , ref] = row;
  const registration = /^(\d{4})년 등록된 국가등록문화유산이에요\.$/.exec(left);
  if (registration && right === 'It joined the national heritage register in ' + registration[1] + '.') {
    return { ko, en, ref, year: Number(registration[1]), registered: true };
  }
  const entry = /국가유산청 분류는 (\S+)이며 지정 연도는 (\d{4})년이에요\.$/.exec(left);
  if (!entry) return null;
  const pair = categories.find(([label]) => label === entry[1]);
  if (!pair || !right.endsWith('It was designated as ' + pair[1] + ' in ' + entry[2] + '.')) return null;
  return { ko, en, ref, year: Number(entry[2]), registered: false };
}

export function build({ row, rows, cityId, en, random }) {
  const current = record(row);
  if (!current || !Array.isArray(rows) || (cityId && row[0] !== cityId)) return [];
  const other = [];
  for (const item of rows) {
    const peer = record(item);
    if (!peer || peer.ref === current.ref || peer.ko === current.ko || peer.en === current.en) continue;
    if (item[0].split(' ')[0] === row[0].split(' ')[0]) other.push(peer);
  }
  if (!other.length) return [];
  const partner = pick(other, random);
  const t = (ko, english) => en ? english : ko;
  const label = item => en ? item.en : item.ko;
  const event = item => item.registered ? t('등록', 'registration') : t('지정', 'designation');
  const year = n => String(n) + t('년', '');
  const tag = item => label(item) + ' (' + event(item) + ' ' + year(item.year) + ')';
  const { year: a } = current, { year: b } = partner;

  const types = [t('지정 연도', 'Designation year'), t('등록 연도', 'Registration year'),
    t('처음 지은 연도', 'Year built')];
  const key = current.registered ? 1 : 0;
  const caption = step(
    t(`전시 준비 중이에요. ${label(current)} 자료의 ${year(a)}은 어떤 날짜로 표기해야 하나요?`,
      `Prepare the exhibit label for ${label(current)}. What does the catalogue year ${a} refer to?`),
    types[key], [types[1 - key], types[2]],
    t(`기록에는 ${year(a)} ${event(current)}으로 나와요. 이 기록만으로 조성 시기는 알 수 없어요.`,
      `The year ${a} marks the ${event(current)}. It does not establish a construction date.`));

  const first = Math.min(a, b), last = Math.max(a, b);
  const askEarlier = int(0, 1, random) === 0;
  const left = tag(current), right = tag(partner);
  const choices = [label(current), label(partner), t('같은 해', 'Same year')];
  const index = a === b ? 2 : (a < b) === askEarlier ? 0 : 1;
  const order = step(
    t(`${left}, ${right}. 기록 연도순으로 전시할 때 더 ${askEarlier ? '이른' : '늦은'} 쪽은 어디인가요?`,
      `${left}, ${right}. Which has the ${askEarlier ? 'earlier' : 'later'} year on record?`),
    choices[index], choices.filter((_, i) => i !== index),
    t(`연도로 비교하면 ${year(first)}부터 ${year(last)}까지 차이는 ${last - first}년이에요.`,
      `The entries span ${first} to ${last}, a difference of ${last - first} years.`));

  const width = pick([5, 10, 20], random);
  const origin = Math.floor(first / width) * width;
  const range = n => String(n) + ' ~ ' + String(n + width - 1);
  const lower = Math.floor(last / width) * width;
  const filing = step(
    t(`첫 서랍에는 ${range(origin)}년 자료를 넣고 다음 서랍부터 ${width}년씩 이어져요. ${year(last)} 자료는 어느 서랍에 넣나요?`,
      `The first drawer covers ${range(origin)}, then each drawer covers another ${width} years. Where does the ${last} record go?`),
    range(lower), [range(lower + width), range(lower + (lower === origin ? 2 : -1) * width)],
    t(`시작과 끝 연도를 모두 포함해요. ${year(lower)}부터 ${year(lower + width - 1)}까지가 한 묶음이에요.`,
      `Both ends count. The drawer starts in ${lower} and ends in ${lower + width - 1}.`));

  const gap = last - first;
  const stride = pick([2, 3, 4, 5], random);
  const ticks = Math.floor(gap / stride) + 1;
  const markers = step(
    t(`전시 연표에 ${year(first)}부터 ${stride}년 간격으로 표시를 찍어요. 첫해도 찍고 ${year(last)}을 넘기지 않으면 총 몇 개일까요?`,
      `Start the timeline in ${first} and mark it every ${stride} years. Include that first mark and stop before passing ${last}. How many marks fit?`),
    String(ticks), [String(ticks - 1), String(ticks + 1)],
    t(`첫 표시 뒤에 ${stride}년짜리 간격이 ${ticks - 1}번 들어가요. 마지막 표시는 ${year(first + (ticks - 1) * stride)}이에요.`,
      `At ${stride} years per interval, ${ticks - 1} full intervals fit after the first mark. The last mark is in ${first + (ticks - 1) * stride}.`));

  const anniversary = pick([10, 25, 50], random);
  const opening = last + int(1, 15, random);
  const next = first + anniversary * (Math.floor((opening - first) / anniversary) + 1);
  const calendar = step(
    t(`첫 기록은 ${year(first)}이에요. 모의 기념전을 그때부터 ${anniversary}년마다 열어요. ${year(opening)}이 지난 뒤 처음 열리는 해는 언제인가요?`,
      `The first record is from ${first}. Plan a fictional anniversary exhibit every ${anniversary} years from then. What is the next exhibit year strictly after ${opening}?`),
    year(next), [year(next - anniversary), year(next + anniversary)],
    t(`${year(next - anniversary)}은 기준 연도를 넘지 않아요. 다음 차례는 ${year(next)}이에요.`,
      `${next - anniversary} is at or before the cutoff. The next turn is ${next}.`));
  return [caption, order, filing, markers, calendar];
}
