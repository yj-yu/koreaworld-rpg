// Navigation exercise on a paper grid. A rotated map changes the direction
// of the arrow on the page, never the real location of the destination.
import { fmt, int, pick, step } from './kit.js';
import { survey } from './survey.js';

const compass = [
  ['북쪽', 'north'], ['동쪽', 'east'], ['남쪽', 'south'], ['서쪽', 'west'],
];
const page = [
  ['위', 'up'], ['오른쪽', 'right'], ['아래', 'down'], ['왼쪽', 'left'],
];

export function build({ cityId, en, random }) {
  const data = survey(cityId, en, random);
  if (!data) return [];
  const { points: [a, b, c], legs: [ab, bc, ca] } = data;
  const t = (ko, english) => en ? english : ko;
  const dir = i => t(...compass[i]);
  const arrow = i => t(...page[i]);
  const metres = n => fmt(n) + ' m';
  const east = n => n === 0 ? '0 m' : dir(n > 0 ? 1 : 3) + ' ' + metres(Math.abs(n));
  const north = n => n === 0 ? '0 m' : dir(n > 0 ? 0 : 2) + ' ' + metres(Math.abs(n));
  const vector = p => east(p.east) + ', ' + north(p.north);
  const route = [a, b, c].map(p => p.label).join(' / ');

  const top = int(0, 3, random);
  const leg = pick([ab, bc], random);
  const section = leg === ab ? 'A → B' : 'B → C';
  const horizontal = Math.abs(leg.east) >= Math.abs(leg.north);
  const bearing = horizontal ? (leg.east > 0 ? 1 : 3) : (leg.north > 0 ? 0 : 2);
  const heading = (bearing + 4 - top) % 4;
  const orientation = step(
    t(`모의 지도, ${route}. ${section} 이동량은 약 ${vector(leg)}예요. 지도 위가 ${dir(top)}일 때 더 긴 성분은 종이에서 어느 쪽일까요? 같으면 동서축을 골라요.`,
      `Map exercise, ${route}. ${section} is about ${vector(leg)}. With ${dir(top)} at the top, which way does the larger component point on paper? Break ties east-west.`),
    arrow(heading), [arrow((heading + 1) % 4), arrow((heading + 2) % 4)],
    t(`긴 성분은 ${dir(bearing)}이에요. 위를 ${dir(top)}으로 놓으면 종이의 ${arrow(heading)} 방향이에요.`,
      `The longer component points ${dir(bearing)}. With ${dir(top)} at the top that means ${arrow(heading)}.`));

  // Ask about the combined displacement rather than the sum of absolute
  // component lengths. Exactly one axis is chosen, even on a cardinal leg.
  const useEast = int(0, 1, random) === 1;
  const axis = useEast ? 'east' : 'north';
  const display = useEast ? east : north;
  const value = -ca[axis];
  const delta = Math.max(1, Math.abs(bc[axis]));
  const displacement = step(
    t(`A → B는 ${vector(ab)}, B → C는 ${vector(bc)}예요. A에서 본 C의 ${useEast ? '동서' : '남북'} 성분은 얼마인가요?`,
      `A → B is ${vector(ab)} and B → C is ${vector(bc)}. What is C's ${useEast ? 'east-west' : 'north-south'} displacement from A?`),
    display(value), [display(value + delta), display(value - delta)],
    t(`반대 방향은 서로 빼요. ${display(ab[axis])}와 ${display(bc[axis])}를 합치면 ${display(value)}예요.`,
      `Opposing movements cancel. Combining ${display(ab[axis])} and ${display(bc[axis])} gives ${display(value)}.`));

  const unit = pick([25, 50, 100, 200], random);
  const across = Math.abs(ca.east), along = Math.abs(ca.north);
  const cols = Math.ceil(across / unit), rows = Math.ceil(along / unit);
  const grid = step(
    t(`C에서 A까지 동서 ${metres(across)}, 남북 ${metres(along)}를 그려요. 한 칸은 ${unit} m예요. 두 축에 필요한 칸 수를 각각 올려 더하면 몇 칸인가요?`,
      `Plot C to A across ${metres(across)} horizontally and ${metres(along)} vertically. Each square spans ${unit} m. Round each axis up separately. How many squares in total?`),
    fmt(cols + rows), [fmt(cols + rows - 1), fmt(cols + rows + 1)],
    t(`가로 ${cols}칸과 세로 ${rows}칸을 합하면 ${cols + rows}칸이에요.`,
      `You need ${cols} squares across and ${rows} vertically, totaling ${cols + rows}.`));

  const scale = pick([10000, 20000, 50000], random);
  const length = Math.round(ca.meters * 1000 / scale);
  const mm = n => fmt(n) + ' mm';
  const ruler = step(
    t(`모형 지도에서 C와 A의 직선거리는 지상 약 ${metres(ca.meters)}예요. 축척 1:${fmt(scale)}에서 선의 길이를 밀리미터 단위로 반올림하면 얼마인가요?`,
      `The straight line from C to A represents about ${metres(ca.meters)} on the ground. At 1:${fmt(scale)}, how long is it to the nearest millimeter? Round halves up.`),
    mm(length), [mm(length * 2), mm(Math.floor(length / 2))],
    t(`지도 1 mm는 지상 ${scale / 1000} m예요. ${fmt(ca.meters)}를 ${scale / 1000}으로 나눈 뒤 반올림해요.`,
      `One millimeter represents ${scale / 1000} m. Divide ${fmt(ca.meters)} by ${scale / 1000} and round.`));
  return [orientation, displacement, grid, ruler];
}
