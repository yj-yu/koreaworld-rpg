// A fictional festival in one hall. Letters stand for exhibition booths,
// not a walking order, actual venue availability or promises of funding.
import { pick, int, step } from './kit.js';

const source = {
  library: '15013109', market: '15012894', museum: '15017323',
  park: '15012890', heritage: 'khs', forest: '15013111',
  tree: '15013194', attraction: '15021141',
};
const norm = s => s.normalize('NFKC').replace(/\s+/g,'').toLowerCase();

function exhibits(rows, cityId, random) {
  const choices = rows.filter(r => Array.isArray(r) && r.length === 8 &&
    r[0] === cityId && source[r[1]] === r[6] && r.every(v => typeof v === 'string' && v.trim()));
  const selected = [];
  while (selected.length < 3) {
    const unique = choices.filter(r => selected.every(s =>
      (s[6] !== r[6] || s[7] !== r[7]) && norm(s[2]) !== norm(r[2]) && norm(s[3]) !== norm(r[3])));
    if (!unique.length) break;
    const fresh = unique.filter(r => selected.every(s => s[1] !== r[1]));
    const civic = fresh.filter(r => ['market','museum','library'].includes(r[1]));
    selected.push(pick(civic.length ? civic : fresh.length ? fresh : unique, random));
  }
  return selected;
}

const letters = ['A','B','C'];
function permutation(random) {
  const remaining = letters.slice();
  const [first] = remaining.splice(int(0,2,random),1);
  if (int(0,1,random)) remaining.reverse();
  return [first,...remaining];
}
const order = (...labels) => labels.join(' → ');
const pair = (a,b) => [a,b].sort().join(' + ');

function curator(records, en, random) {
  const names = records.map(r => r[en ? 3 : 2]);
  if (names.length === 2) names.push(en ? 'Festival desk' : '축제 안내소');
  const signs = names.map((name,i) => letters[i] + ': ' + name).join(' / ');
  // Two institutions may have identical register notes. Do not treat an
  // indistinguishable record as a unique clue in either language.
  const unique = records.filter(r => records.every(s => s === r ||
    norm(r[4]) !== norm(s[4]) && norm(r[5]) !== norm(s[5])));
  const target = pick(unique.length ? unique : records,random);
  const at = records.indexOf(target);
  const hint = unique.length ? target[en ? 5 : 4] : names[at];
  return step(en
    ? `Set up our imaginary festival. ${signs}. Which booth gets the label “${hint}”?`
    : `모의 축제 전시를 준비해요. ${signs}. “${hint}” 설명표가 갈 곳은 어디일까요?`,
  letters[at], letters.filter(l => l !== letters[at]),
  en ? `Booth ${letters[at]} presents ${names[at]}. Its record says: ${target[5]}`
    : `${letters[at]} 부스가 소개할 곳은 ${names[at]}입니다. 자료의 설명은 이렇습니다. ${target[4]}`);
}

function stage(en, random) {
  const [first, middle, last] = permutation(random);
  const reverse = int(0,1,random) === 1;
  const question = reverse
    ? (en ? `${first} presents immediately before ${middle}. ${last} cannot open the show.`
      : `${first} 바로 다음에 ${middle} 발표가 이어져요. ${last} 발표로 시작할 수 없어요.`)
    : (en ? `${middle} presents immediately before ${last}. ${first} cannot close the show.`
      : `${middle} 바로 다음에 ${last} 발표가 이어져요. ${first} 발표로 끝낼 수 없어요.`);
  const original = order(first,middle,last);
  // Move the blocked presenter to the opposite end while retaining the
  // relative order of the two others. Earlier rules expire explicitly.
  const blocked = pick([first,last],random);
  const other = blocked === first ? last : first;
  const revised = blocked === first ? order(middle,last,first) : order(last,first,middle);
  return [
    step(en ? `All booths present once. ${question} Which order works?`
      : `세 부스가 한 번씩 발표해요. ${question} 가능한 순서는?`,
    original, [order(middle,last,first), order(last,first,middle)],
    en ? `Only ${original} keeps the required neighbours together and respects the end restriction.`
      : `${original} 순서만 발표 두 개가 연달아 오면서 첫 순서와 마지막 순서 조건도 맞아요.`),
    step(en ? `Replace the old rules. Starting from ${original}, move ${blocked} to the slot of ${other} and shift both others without reversing them. New running order?`
      : `이전 조건은 취소해요. ${original} 순서에서 ${blocked} 발표를 ${other} 자리에 옮기고 나머지 둘은 순서를 유지한 채 한 칸씩 밀어요. 바뀐 순서는?`,
    revised,[order(last,middle,first),original],
    en ? `Move only ${blocked} across both others. The revised order is ${revised}.`
      : `${blocked} 발표만 나머지 둘을 건너뛰므로 ${revised} 순서가 돼요.`),
  ];
}

function volunteers(en, random) {
  const [early, middle, late] = permutation(random);
  const start = int(9,13,random) * 60 + int(0,3,random) * 15;
  const duration = int(3,6,random) * 10;
  const overlap = int(1,2,random) * 5;
  const time = t => Math.floor(t/60) + ':' + String(t%60).padStart(2,'0');
  const range = t => time(t) + ' ~ ' + time(t + duration);
  const windows = {[early]:range(start),[middle]:range(start + duration - overlap),[late]:range(start + duration)};
  const shifts = letters.map(l => l + ' ' + windows[l]).join(', ');
  return step(en
    ? `After the show, booth shifts are ${shifts}. With instant handover, which two full shifts can one volunteer cover?`
    : `발표 뒤 부스 당번 시간은 ${shifts}입니다. 교대 시간이 따로 필요 없다면 한 사람이 처음부터 끝까지 맡을 수 있는 두 부스는?`,
  pair(early,late), [pair(early,middle),pair(middle,late)],
  en ? `${early} ends exactly when ${late} starts. ${middle} overlaps both.`
    : `${early} 종료 시각과 ${late} 시작 시각이 같아요. ${middle} 시간은 둘 다와 겹쳐요.`);
}

function supplies(en, random) {
  const [cheap, middle, large] = permutation(random);
  const base = int(2,5,random), gap = int(1,3,random);
  const costs = {[cheap]:base,[middle]:base+gap,[large]:base+2*gap};
  const cap = costs[cheap] + costs[large];
  const first = int(6,12,random);
  const seats = {[cheap]:first,[middle]:first+int(1,4,random),[large]:first+int(5,9,random)};
  const labels = letters.map(l => en ? `${l} costs ${costs[l]} for ${seats[l]} seats`
    : `${l} 비용 ${costs[l]}점에 ${seats[l]}석`).join(', ');
  return step(en
    ? `For the finale, spend up to ${cap} points. ${labels}. Fund exactly two booths once each. Which pair adds the most seats within budget?`
    : `폐막 행사에 최대 ${cap}점을 써요. ${labels}. 딱 두 부스를 한 번씩 지원해 예산 안에서 좌석을 가장 많이 늘리는 조합은?`,
  pair(cheap,large), [pair(cheap,middle),pair(middle,large)],
  en ? `${pair(middle,large)} exceeds the budget. Of the affordable pairs, ${pair(cheap,large)} adds more seats: ${seats[cheap]+seats[large]}.`
    : `${pair(middle,large)} 조합은 예산을 넘어요. 가능한 두 조합 중 ${pair(cheap,large)} 조합이 ${seats[cheap]+seats[large]}석으로 더 많아요.`);
}

export function build({rows, cityId, en, random}) {
  if (!Array.isArray(rows) || !cityId) return [];
  const records = exhibits(rows,cityId,random);
  if (records.length < 2) return [];
  return [curator(records,en,random), ...stage(en,random), volunteers(en,random), supplies(en,random)];
}
