// A school visit. Fees come from the bilingual survey where available.
// A descriptive entry goes to an audio guide workshop, never a guessed fee.
import { int, fmt, step } from './kit.js';

function admission(ko, english) {
  const free = /어른과 어린이 관람료가 모두 무료/.test(ko);
  if (free && /free admission for adults and children/.test(english)) return [0, 0];
  const a = /어른 관람료는 ([\d,]+)원, 어린이 관람료는 ([\d,]+)원/.exec(ko);
  const b = /fees of ([\d,]+) won for adults and ([\d,]+) won for children/.exec(english);
  if (!a && !b && !free && !/관람료|fees of|free admission/.test(ko + english)) return null;
  if (!a || !b || free || a[1] !== b[1] || a[2] !== b[2]) return;
  const prices = a.slice(1).map(v => /^(?:0|[1-9]\d{0,2}(?:,\d{3})*|[1-9]\d+)$/.test(v)
    ? Number(v.replaceAll(',', '')) : NaN);
  if (prices.every(v => v >= 0 && v <= 10000000)) return prices;
}

function guide(row, rows, en, random) {
  // The guest exhibit is also a descriptive record. A generic fee
  // schedule cannot identify a museum. The host record lets the visitor
  // match either of the two tracks even without knowing the guest site.
  const other = rows.filter(r => Array.isArray(r) && r.length === 8 && r.slice(2,6).every(v => typeof v === "string" && v.trim()) && r[1] === 'museum' && r[6] === row[6] &&
    admission(r[4], r[5]) === null && r[2] !== row[2] && r[3] !== row[3] && r[4] !== row[4] && r[5] !== row[5]);
  if (!other.length) return;
  const sibling = other[int(0, other.length - 1, random)];
  const which = int(0,1,random);
  const [first, second] = which ? [row, sibling] : [sibling, row];
  const silent = en ? 'Neither entry' : '두 곳 모두 아님';
  return step(en
    ? `The audio guide covers this museum and one guest, ${sibling[3]}. Compare the local record. Which museum supplied this note? “${first[5]}”`
    : `이곳과 초청 전시관 한 곳(${sibling[2]})의 음성 안내를 준비해요. 지역 자료와 대조하면 어느 곳의 설명일까요? “${first[4]}”`,
    first[en ? 3 : 2], [second[en ? 3 : 2], silent],
    en ? `The note belongs to ${first[3]}. The other record says: ${second[5]}`
      : `이 설명은 ${first[2]}의 자료예요. 다른 곳의 설명은 다음과 같아요. ${second[4]}`);
}

export function build({row, rows = [], en, random}) {
  if (row?.[1] !== 'museum' || row[6] !== '15017323' ||
      !row.slice(2,6).every(v => typeof v === 'string' && v.trim())) return [];
  const fees = admission(row[4], row[5]);
  if (fees === undefined) return [];
  const say = (ko, english) => en ? english : ko;
  const money = n => say(fmt(n) + '원', fmt(n) + ' won');
  const group = n => say(n + '팀', String(n));
  const time = n => Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0');
  const adults = int(2,4,random), kids = int(9,18,random), total = adults + kids;
  const cost = int(2,6,random) * 500;
  const result = [];
  if (fees) {
    const [a,c] = fees;
    const tickets = a * adults + c * kids;
    const charge = say(`자료상 어른 ${money(a)}, 어린이 ${money(c)}입니다.`,
                       `The survey lists ${money(a)} per adult and ${money(c)} per child.`);
    result.push(step(
      say(`${charge} 어른 ${adults}명과 어린이 ${kids}명이 추가 할인 없이 입장할 때 입장료 합계는?`,
          `${charge} How much is entry for ${adults} adults and ${kids} children without further discounts?`),
      money(tickets), [tickets + (a || cost), tickets + 2 * (a || cost)].map(money),
      say(`어른 요금 합계는 ${money(a * adults)}, 어린이 요금 합계는 ${money(c * kids)}입니다.`,
          `Adults cost ${money(a * adults)} and children cost ${money(c * kids)}.`)));
    const copies = int(2,kids - 1,random);
    const extra = int(1,cost / 100 - 1,random) * 100;
    const budget = tickets + copies * cost + extra;
    result.push(step(
      say(`모의 예산 ${money(budget)}에서 입장료 ${money(tickets)}을 빼고 한 권에 ${money(cost)}인 활동지를 최대 몇 권 살 수 있나요?`,
          `Our game budget is ${money(budget)}. After paying ${money(tickets)} for entry, how many workbooks can we afford at ${money(cost)} each?`),
      say(copies + '권',String(copies)), [copies - 1, copies + 1].map(n => say(n + '권',String(n))),
      say(`${copies}권을 사면 ${money(extra)}이 남아 한 권 값에 못 미쳐요.`,
          `Buying ${copies} leaves ${money(extra)}, less than the price of one more.`)));
  } else {
    const track = guide(row, rows, en, random);
    if (track) result.push(track);
    const shared = int(2,4,random), sets = Math.ceil(total / shared);
    result.push(step(
      say(`모의 음성 안내에 어른 ${adults}명과 어린이 ${kids}명이 참여해요. 한 기기를 최대 ${shared}명이 공유하면 최소 몇 대가 필요할까요?`,
          `In our audio workshop ${adults} adults and ${kids} children share devices. At most ${shared} people can use each. How many devices are needed?`),
      say(sets + '대',String(sets)), [sets - 1, sets + 1].map(n => say(n + '대',String(n))),
      say(`${total}명이므로 ${sets - 1}대로는 ${total - (sets - 1) * shared}명이 듣지 못해요.`,
          `With ${total} listeners, ${sets - 1} devices leave ${total - (sets - 1) * shared} without audio.`)));
  }

  const limit = int(4,8,random), groups = Math.ceil(total / limit);
  const start = int(9,14,random) * 60 + 45, duration = int(4,8,random) * 5;
  const gap = int(1,3,random) * 5;
  const finish = n => time(start + n * duration + (n - 1) * gap);
  result.push(step(
    say(`이제 모의 해설을 들어요. 일행 ${total}명을 한 팀 최대 ${limit}명으로 나누면 최소 몇 팀인가요?`,
        `Our mock gallery tour takes up to ${limit} visitors per group. How many groups do we need for ${total} people?`),
    group(groups), [groups - 1, groups + 1].map(group),
    say(`${groups - 1}팀이 가득 차고도 ${total - limit * (groups - 1)}명이 남아요.`,
        `${groups - 1} full groups leave ${total - limit * (groups - 1)} visitors for the final group.`)));
  result.push(step(
    say(`${time(start)}부터 ${groups}팀이 차례로 ${duration}분씩 해설을 들어요. 팀 사이에만 ${gap}분씩 쉬면 마지막 해설이 끝나는 시각은?`,
        `At ${time(start)} a guide starts ${groups} consecutive tours of ${duration} minutes each. With ${gap} minutes between tours only, when does the last one finish?`),
    finish(groups), [time(start + duration * groups), time(start + groups * (duration + gap))],
    say(`해설 ${groups * duration}분에 쉬는 시간 ${groups - 1}회로 ${gap * (groups - 1)}분을 더해요.`,
        `Add ${groups * duration} minutes of tours and ${groups - 1} breaks totalling ${gap * (groups - 1)} minutes.`)));
  return result;
}
