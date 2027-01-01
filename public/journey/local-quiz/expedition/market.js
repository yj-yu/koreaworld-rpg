// The register describes a pattern, not confirmed opening times. Use a
// paper calendar so a short February never adds a nonexistent market day.
import { pick, int, step } from './kit.js';

function calendar(row) {
  if (row?.[1] !== 'market' || row[6] !== '15012894') return;
  const ko = row[4], english = row[5];
  if (typeof ko !== 'string' || typeof english !== 'string') return;
  if (/매일/.test(ko) && /a daily market\./.test(english)) return { daily: true };
  const a = /끝자리가 ([1-5]) 또는 ([06789])인 날/.exec(ko);
  const b = /end(?:ing)? in ([1-5]) or ([06789])\./.exec(english);
  if (!a || !b || a[1] !== b[1] || a[2] !== b[2]) return;
  if ((Number(a[1]) + 5) % 10 !== Number(a[2])) return;
  return { daily: false, endings: [Number(a[1]), Number(a[2])] };
}

export function build({ row, en, random }) {
  const plan = calendar(row);
  if (!plan) return [];
  const say = (ko, english) => en ? english : ko;
  const [year, month, length] = pick([[2027,2,28], [2028,2,29], [2027,4,30], [2027,7,31]], random);
  // The collection van at a daily market follows its own route on
  // alternate days. It restarts each month, just like the order dates.
  const parity = int(0, 1, random);
  const start = length - int(1, 4, random);
  const day = n => n > length ? n - length : n;
  const runs = n => plan.daily ? day(n) % 2 === parity : plan.endings.includes(day(n) % 10);
  const date = n => {
    const m = n > length ? month + 1 : month;
    return say(`${m}월 ${day(n)}일`, `${['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug'][m - 1]} ${day(n)}`);
  };
  const rule = plan.daily
    ? say(`상설장이라 모의 배송차가 매달 ${parity ? '홀수' : '짝수'} 날짜에만 와요.`,
          `For this daily market the game van runs only on ${parity ? 'odd' : 'even'} dates each month.`)
    : say(`자료대로 날짜 끝이 ${plan.endings.join(' 또는 ')}인 날에만 장이 선다고 가정해요.`,
          `Assume the market runs only on dates ending in ${plan.endings.join(' or ')} as recorded.`);
  const monthEnd = say(`${year}년 ${month}월은 ${length}일까지예요.`, `In ${year}, ${date(length)} ends the month.`);
  const service = [];
  for (let n = start; n <= length + 17; n++) if (runs(n)) service.push(n);
  const [first, second] = service;
  const dates = [start, start + 1, start + 2, first + 1].filter(n => n !== first).slice(0,2);
  const stop = second + int(3, 7, random);
  const count = service.filter(n => n <= stop).length;
  const perRun = int(4, 9, random);
  const reserved = int(1, perRun - 1, random);
  const stock = count * perRun - reserved;
  const size = int(3, 6, random);
  const trips = Math.ceil(stock / size);
  const quantity = (n, unit) => say(n + unit, String(n));
  return [
    step(say(`${monthEnd} ${rule} ${date(start)} 아침부터 처음 물건을 받을 수 있는 날은?`,
             `${monthEnd} ${rule} Starting on the morning of ${date(start)}, when can we first collect supplies?`),
      date(first), dates.map(date),
      say(`${date(start)}부터 날짜를 대조하면 ${date(first)}에 처음 받아요.`,
          `Starting on ${date(start)}, the first matching date is ${date(first)}.`)),
    step(say(`${rule} ${monthEnd} ${date(first)}부터 ${date(stop)}까지 양끝을 포함해 모두 몇 번 받을까요?`,
             `${rule} ${monthEnd} How many collections from ${date(first)} through ${date(stop)}, inclusive?`),
      quantity(count, '번'), [count - 1, count + 1].map(n => quantity(n, '번')),
      say(`수령 가능한 날은 ${service.slice(0,count).map(date).join(', ')}입니다.`,
          `Collection dates are ${service.slice(0,count).map(date).join(', ')}.`)),
    step(say(`${count}번에 걸쳐 매번 채소 ${perRun}상자를 받아요. 전체에서 ${reserved}상자를 한 번만 빼두면 배달할 상자는?`,
             `Collect ${perRun} vegetable crates on each of ${count} visits. Set aside ${reserved} from the total just once. How many remain to deliver?`),
      quantity(stock, '상자'), [count * perRun, count * (perRun - reserved)].map(n => quantity(n, '상자')),
      say(`총 ${count * perRun}상자에서 ${reserved}상자만 빼요.`,
          `Subtract ${reserved} just once from ${count * perRun} crates.`)),
    step(say(`채소 ${stock}상자를 한 번에 최대 ${size}상자씩 옮기려면 최소 몇 번 가야 할까요?`,
             `A cart carries at most ${size} crates. What is the fewest trips to move all ${stock} crates?`),
      quantity(trips, '번'), [trips - 1, trips + 1].map(n => quantity(n, '번')),
      say(`${trips - 1}번 가득 실어도 ${stock - (trips - 1) * size}상자가 남아 한 번 더 가야 해요.`,
          `After ${trips - 1} full loads, the last trip carries ${stock - (trips - 1) * size} of the crates.`)),
  ];
}
