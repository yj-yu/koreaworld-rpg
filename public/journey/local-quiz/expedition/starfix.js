import { BRIGHT } from '../../../skywatch/catalog.js';
import { turn } from '../../../skywatch/almanac.js';
import { clock, night } from './nights.js';
import { int, pick, step } from './kit.js';
import { count } from './outdoors.js';

const names = {
  시리우스: 'Sirius', 아르크투루스: 'Arcturus', 직녀성: 'Vega',
  카펠라: 'Capella', 리겔: 'Rigel', 프로키온: 'Procyon',
  베텔게우스: 'Betelgeuse', 견우성: 'Altair', 알데바란: 'Aldebaran',
  스피카: 'Spica', 안타레스: 'Antares', 데네브: 'Deneb',
};
const offset = (a, b) => turn(b - a + 180) - 180;
const azimuth = p => turn(Math.round(p.az));

export function build({cityId, en, random}) {
  const site = night(cityId, en, random);
  if (!site) return [];
  const { sky, date, label } = site;
  const at = 21 * 60 + 10 * int(0, 5, random);
  const delay = pick([30, 45, 60], random);
  // Near the zenith a small motion on the sky can swing the horizontal
  // bearing rapidly. Choose an unambiguous change well above the horizon.
  const targets = [];
  for (const star of BRIGHT) {
    const start = sky(star.v, at), end = sky(star.v, at + delay);
    if (Math.min(start.alt, end.alt) < 18 || Math.max(start.alt, end.alt) > 75) continue;
    const first = azimuth(start), last = azimuth(end);
    const change = offset(first, last);
    if (Math.abs(change) < 2 || Math.abs(change) > 60) continue;
    targets.push({star, first, last, change, elevation: Math.round(start.alt)});
  }
  if (!targets.length) return [];
  const {star, first, last, change, elevation} = pick(targets, random);
  const starName = en ? names[star.id] : star.name;
  const compass = en ? ['N', 'E', 'S', 'W'] : ['북쪽', '동쪽', '남쪽', '서쪽'];
  const index = Math.floor((first + 45) / 90) % 4;
  const heading = turn(first + pick([-1, 1], random) * int(20, 150, random));
  const angle = offset(heading, first);
  const direction = en ? ['Clockwise', 'Counterclockwise', 'No turn'] : ['시계 방향', '반시계 방향', '회전 없음'];
  const sign = angle > 0 ? 0 : 1;
  return [
    step(en
      ? `Model sky at ${label}, ${date} ${clock(at)} KST. ${starName} has bearing ${first}° clockwise from north. Which cardinal point is closest? At a tie use the next clockwise point.`
      : `${label}, ${date} 한국 시각 ${clock(at)} 모형 하늘이에요. ${starName}의 방위각은 북쪽에서 시계 방향으로 ${first}°예요. 동서남북 중 가장 가까운 방향은 어디일까요? 같으면 시계 방향 쪽을 골라요.`,
    compass[index], [compass[(index + 1) % 4], compass[(index + 3) % 4]], en
      ? `Cardinal points are 90° apart. The selected point lies at ${index * 90}°, just ${Math.abs(offset(first, index * 90))}° away.`
      : `동서남북은 90° 간격이에요. 정답 방향은 ${index * 90}°이고 별과의 차이는 ${Math.abs(offset(first, index * 90))}°예요.`),
    step(en
      ? `You face ${heading}°. Turn horizontally to ${first}°. Bearings increase clockwise and wrap at 360°. Which way is shorter?`
      : `현재 ${heading}°에서 ${first}°로 수평 회전해요. 방위각은 시계 방향으로 커지고 360°에서 0°가 돼요. 어느 쪽이 더 짧을까요?`,
    direction[sign], [direction[1 - sign], direction[2]], en
      ? `The short arc is ${Math.abs(angle)}° and the long arc is ${360 - Math.abs(angle)}°.`
      : `짧은 쪽은 ${Math.abs(angle)}°이고 긴 쪽은 ${360 - Math.abs(angle)}°예요.`),
    count(en
      ? `The star is ${elevation}° above the horizon. The zenith is at 90°. How many degrees from the zenith is the star?`
      : `별은 지평선 위 ${elevation}°에 있어요. 머리 위 천정은 90°예요. 별은 천정에서 몇 도 떨어져 있을까요?`,
    90 - elevation, [elevation, 90 + elevation], en
      ? `Zenith distance is 90° minus altitude, or ${90 - elevation}°.`
      : `90°에서 고도를 빼면 천정 거리는 ${90 - elevation}°예요.`),
    count(en
      ? `At ${clock(at + delay)} the model bearing is ${last}°, previously ${first}°. What is the smaller angle between the two horizontal directions in degrees?`
      : `${clock(at + delay)}의 모형 방위각은 ${last}°이고 이전에는 ${first}°였어요. 두 수평 방향이 이루는 작은 각은 몇 도일까요?`,
    Math.abs(change), [360 - Math.abs(change), delay], en
      ? `Allow for crossing north. The two arcs measure ${Math.abs(change)}° and ${360 - Math.abs(change)}°.`
      : `북쪽을 지나는 경우도 고려해요. 두 방향으로 잰 각은 ${Math.abs(change)}°와 ${360 - Math.abs(change)}°예요.`),
  ];
}
