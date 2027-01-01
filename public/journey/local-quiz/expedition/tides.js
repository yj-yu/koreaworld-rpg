import { int, pick, step } from './kit.js';
import { count } from './outdoors.js';
import { clock } from './nights.js';

// Four simulated logbook pages for each local gauge. No network requests.
// These are the first two turning points on the 15th of March, June,
// September and December 2027 in KST, computed by nature/tides.js from
// data/nature/tides.json. Each pair is [minute, cm, minute, cm], measured
// relative to midnight and mean sea level. Tests reproduce every entry.
// The harmonic model omits weather. Never use these exercises for navigation.
export const logs = new Map([
  ['경기 안산시', ['안산', 'Ansan', [[150, -347, 537, 308], [99, 241, 474, -197], [276, 313, 643, -290], [317, 329, 687, -446]]]],
  ['충남 보령시', ['보령', 'Boryeong', [[89, -285, 477, 258], [37, 204, 411, -168], [212, 265, 580, -240], [253, 266, 622, -371]]]],
  ['전북 군산시', ['군산', 'Gunsan', [[68, -275, 458, 246], [18, 196, 392, -158], [190, 246, 557, -222], [231, 253, 601, -357]]]],
  ['전남 목포시', ['목포', 'Mokpo', [[370, 177, 739, -106], [295, -108, 649, 111], [91, 170, 457, -148], [130, 166, 501, -258]]]],
  ['전남 완도군', ['완도', 'Wando', [[160, 105, 533, -47], [98, -71, 447, 76], [240, -116, 596, 118], [284, -186, 683, 192]]]],
  ['전남 여수시', ['여수', 'Yeosu', [[72, 91, 442, -51], [19, -65, 374, 72], [171, -111, 529, 110], [214, -159, 606, 165]]]],
  ['경남 통영시', ['통영', 'Tongyeong', [[60, 73, 431, -41], [3, -52, 357, 56], [152, -87, 511, 87], [198, -126, 590, 131]]]],
  ['강원 동해시', ['묵호', 'Mukho', [[145, -12, 603, 2], [68, 5, 382, -1], [201, 2, 490, -3], [176, 15, 642, -18]]]],
  ['강원 속초시', ['속초', 'Sokcho', [[148, -12, 574, 1], [56, 4, 359, -2], [188, 3, 491, -4], [178, 17, 640, -19]]]],
  ['제주 제주시', ['제주', 'Jeju', [[217, 69, 583, -22], [137, -42, 477, 50], [274, -73, 628, 78], [320, -133, 727, 129]]]],
  ['제주 서귀포시', ['서귀포', 'Seogwipo', [[139, 74, 496, -23], [70, -43, 411, 57], [213, -83, 567, 89], [256, -153, 662, 144]]]],
]);

export function build({cityId, en, random}) {
  const gauge = logs.get(cityId);
  if (!gauge) return [];
  const name = gauge[en ? 1 : 0];
  const page = int(0, 3, random);
  const date = '2027-' + String((page + 1) * 3).padStart(2, '0') + '-15';
  const [a, first, b, second] = gauge[2][page];
  const interval = b - a;
  const range = Math.abs(second - first);
  const rate = pick([10, 15, 20, 30], random);
  const readings = 1 + Math.floor(interval / rate);
  const direction = en ? ['Rising', 'Falling', 'No change'] : ['상승', '하강', '변화 없음'];
  const sign = first < second ? 0 : 1;
  const zero = pick([500, 600, 700], random);
  return [
    step(en
      ? `Simulated ${name} gauge, ${date} KST. Not for navigation. Relative to mean sea level, the first two turns are ${first} cm at ${clock(a)} and ${second} cm at ${clock(b)}. Which way does the level move between them?`
      : `${name} 관측소 ${date} 한국 시각 모의 기록이에요. 항해용이 아니에요. 평균 해수면 기준 첫 두 전환점은 ${clock(a)}에 ${first}cm, ${clock(b)}에 ${second}cm예요. 그 사이 수위는 어떻게 변할까요?`,
    direction[sign], [direction[1 - sign], direction[2]], en
      ? `Subtract the earlier reading from the later one. The signed change is ${second - first} cm.`
      : `나중 값에서 처음 값을 빼면 부호를 포함한 변화량은 ${second - first}cm예요.`),
    count(en
      ? `What is the tidal range in centimetres between ${first} cm and ${second} cm? Report a positive distance.`
      : `${first}cm와 ${second}cm 사이의 조차는 몇 cm일까요? 두 높이의 차이를 양수로 구해요.`,
    range, [Math.abs(first + second), Math.abs(second)], en
      ? `Distance ignores direction. The change has magnitude ${range} cm.`
      : `상승과 하강을 구분하지 않고 변화량의 절댓값을 구하면 ${range}cm예요.`),
    count(en
      ? `How many minutes elapsed between the two recorded turns at ${clock(a)} and ${clock(b)} on the same day?`
      : `같은 날 ${clock(a)}과 ${clock(b)}에 기록된 두 전환점 사이에는 몇 분이 지났을까요?`,
    interval, [interval + 60, interval - 60], en
      ? `Count from midnight. ${b} - ${a} = ${interval} minutes.`
      : `자정 기준으로 분을 세요. ${b} - ${a} = ${interval}분이에요.`),
    count(en
      ? `Log the first turn, then take readings every ${rate} minutes through the next ${interval} minutes. Include an exact endpoint but no extra reading. How many entries?`
      : `첫 전환점을 기록한 뒤 ${interval}분 동안 ${rate}분 간격으로 기록해요. 끝 시각이 간격에 맞으면 포함하고 따로 추가하지 않아요. 총 몇 번 기록할까요?`,
    readings, [readings - 1, readings + 1], en
      ? `There are ${readings - 1} complete intervals. Include the initial reading to get ${readings} entries.`
      : `완전한 간격은 ${readings - 1}개예요. 처음 기록까지 더하면 ${readings}번이에요.`),
    count(en
      ? `A mock ruler has zero ${zero} cm below mean sea level. What does it read in centimetres at the second turn, ${second} cm relative to the mean?`
      : `모의 눈금자의 0점이 평균 해수면보다 ${zero}cm 아래에 있어요. 평균 해수면 기준 ${second}cm인 두 번째 전환점에서 눈금자는 몇 cm를 가리킬까요?`,
    zero + second, [zero - second, zero + first], en
      ? `Mean sea level reads ${zero} cm. Add the signed offset of ${second} cm to get ${zero + second} cm.`
      : `평균 해수면의 눈금은 ${zero}cm예요. 부호를 포함해 ${second}cm를 더하면 ${zero + second}cm예요.`),
  ];
}
