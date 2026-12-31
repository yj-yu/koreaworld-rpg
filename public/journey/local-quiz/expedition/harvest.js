// The roadside game estimates sales windows. Reuse its day-of-year model
// (365 days), including winter crops sold on both sides of New Year.
import {CROPS, cropsOf, onSale} from '../../../countryside/roadside/crops.js';
import {date, openHour} from '../../../countryside/roadside/calendar.js';
import {townName} from '../towns.js';
import {int, pick, step} from './kit.js';
import {supplier} from './provisions.js';

const names = {
  chamoe: 'Korean melon', watermelon: 'watermelon', melon: 'melon', corn: 'waxy corn',
  strawberry: 'strawberries', grape: 'grapes', peach: 'peaches', plum: 'plums',
  pear: 'pears', apple: 'apples', persimmon: 'sweet persimmons', jujube: 'jujubes',
  chestnut: 'chestnuts', sweetpotato: 'sweet potatoes', onion: 'onions',
  garlic: 'garlic', chili: 'dried chilies', yuja: 'yuja', tangerine: 'mandarins',
};
const region = id => {
  const [sido, county] = id.split(' ');
  return {sido, county};
};
const stock = id => cropsOf(region(id)).filter(crop => names[crop]);
const wrap = d => (d + 365) % 365;
const windows = new Map();

function season(id, crop) {
  const key = id + '/' + crop;
  if (windows.has(key)) return windows.get(key);
  const area = region(id), crops = cropsOf(area);
  // Midpoints of N equal slices reach every crop even on days when
  // fewer than N crops overlap. onSale already handles the year boundary.
  const active = Array.from({length: 365}, (_, day) =>
    crops.some((_, i) => onSale(area, day, (i + .5) / crops.length) === crop));
  const start = active.findIndex((on, d) => on && !active[wrap(d - 1)]);
  if (start < 0) return null;
  let end = start;
  while (active[wrap(end + 1)]) end++;
  windows.set(key, {start, end});
  return windows.get(key);
}

function stamp(day) {
  const d = wrap(day);
  let m = 12;
  while (date(m, 1) > d) m--;
  return m + '/' + (1 + d - date(m, 1));
}

function clock(minutes) {
  return Math.floor(minutes / 60) + ':' + String(minutes % 60).padStart(2, '0');
}

export function build(context) {
  const {en, random} = context;
  const id = supplier(context, stock);
  if (!id) return [];
  const crop = pick(stock(id), random);
  const window = season(id, crop);
  if (!window) return [];
  const {start, end} = window;
  const town = townName(id, en);
  const host = townName(context.cityId, en);
  const produce = en ? names[crop] : CROPS[crop].name;
  const say = (ko, english) => en ? english : ko;
  const trips = int(3, 5, random), gap = pick([5, 7, 10], random);
  const span = (trips - 1) * gap;
  if (end - start < span) return [];
  const first = end - span;
  const schedule = step(
    say(`수령지 ${host} / 공급지 ${town}\n노점의 ${produce} 판매 예상 기간은 ${stamp(start)}부터 ${stamp(end)}까지예요(월/일). ${gap}일 간격으로 ${trips}번 받으려면 첫 수령일은 늦어도 언제일까요?`,
        `Host ${host} / Supplier ${town}\nRoadside stand, ${produce}. Estimated game season from ${stamp(start)} through ${stamp(end)} (M/D). For pickups ${gap} days apart, what is the latest start for ${trips} visits?`),
    stamp(first), [stamp(first - gap), stamp(first + gap)],
    say(`첫날은 간격에 넣지 않아요. ${trips - 1}구간만큼 마지막 날에서 ${span}일을 거슬러 가요.`,
        `There are ${trips - 1} gaps between visits. Count back ${span} days from the last sale date.`));

  const opening = Array.from({length: 48}, (_, i) => i * 30).filter(m => openHour(m / 60));
  const close = opening.at(-1) + 30;
  const drive = int(3, 11, random) * 5, load = int(2, 6, random) * 5;
  const leave = close - drive - load;
  const pickup = step(
    say(`마지막 날 노점은 ${clock(close)}에 닫아요. 가는 데 ${drive}분, 싣는 데 ${load}분이 걸려요. 마감까지 작업을 마치려면 늦어도 언제 출발해야 할까요?`,
        `The stand closes at ${clock(close)} on the final day. Allow ${drive} min to get there and ${load} min to load. Latest departure to finish by closing?`),
    clock(leave), [clock(close - drive), clock(leave - drive)],
    say(`${clock(leave)}에 출발하면 ${clock(close - load)}에 도착해 마감과 동시에 끝나요.`,
        `Leave at ${clock(leave)}, arrive at ${clock(close - load)} and finish just as the stand shuts.`));

  // Coprime capacities. Fewer than 'big' small crates prevents an
  // exchange of a whole block of small crates for additional large ones.
  const [big, small] = pick([[7,4],[8,5],[9,5],[11,6]], random);
  const crates = int(small + 1, 11, random), boxes = int(2, big - 1, random);
  const total = crates * big + boxes * small;
  const plan = (a, b) => say(`큰 상자 ${a}개, 작은 상자 ${b}개`, `${a} large, ${b} small`);
  const pack = step(
    say(`${produce} ${total}팩을 남김없이 포장해요. 큰 상자는 ${big}팩, 작은 상자는 ${small}팩을 담아요. 모두 꽉 채울 때 상자 수가 가장 적은 조합은?`,
        `Pack ${produce}, ${total} packs in all. Large crates hold ${big}, small ones hold ${small}. Which plan uses the fewest crates with no empty space or leftovers?`),
    plan(crates, boxes), [plan(crates - small, boxes + big), plan(crates + 1, boxes - 1)],
    say(`${crates} × ${big} + ${boxes} × ${small} = ${total}. 작은 상자 ${big}개를 큰 상자 ${small}개로 바꾸면 담는 양이 같고 상자 수가 줄어요.`,
        `${crates} × ${big} + ${boxes} × ${small} = ${total}. Trading ${big} small crates for ${small} large ones holds the same stock in fewer crates.`));

  const perCart = int(3, 5, random);
  const slots = 2 * crates + boxes;
  const carts = Math.max(Math.ceil(slots / perCart), Math.ceil(crates / Math.floor(perCart / 2)));
  const transport = step(
    say(`큰 상자 ${crates}개는 한 개에 두 칸, 작은 상자 ${boxes}개는 한 개에 한 칸을 차지해요. 수레마다 ${perCart}칸이에요. 한 번에 모두 옮기는 최소 수레 수는?`,
        `Each of ${crates} large crates takes two slots and each of ${boxes} small ones takes one. Carts have ${perCart} slots each. Fewest carts for one trip?`),
    String(carts), [String(carts - 1), String(carts + 1)],
    say(`총 ${slots}칸이 필요해요. 큰 상자는 수레당 최대 ${Math.floor(perCart / 2)}개씩 싣고 빈칸에 작은 상자를 넣어요.`,
        `You need ${slots} slots. Fit at most ${Math.floor(perCart / 2)} large crates per cart, then fill the gaps with small ones.`));
  return [schedule, pickup, pack, transport];
}
