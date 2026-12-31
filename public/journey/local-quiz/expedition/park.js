import { fmt, int, pick } from './kit.js';
import { count, measure } from './outdoors.js';

// Simulate a paper plan. No assumption that a particular shape, use or
// facility exists on site. Keep fractional survey areas until rounding.
function plots(area, en, random) {
  const part = pick([4, 5, 8], random);
  const budget = Math.floor(area / part);
  const side = int(2, 4, random);
  const plot = side ** 2;
  const n = Math.floor(budget / plot);
  const spare = budget % plot;
  return [
    count(en
      ? `Design a paper survey. The park covers ${fmt(area)} m². Allocate at most 1/${part} to sampling. How many whole m² can you use?`
      : `지도 위에서 식생 조사를 설계해요. 공원 ${fmt(area)}㎡의 ${part}분의 1까지 조사한다면 정수로 몇 ㎡까지 쓸 수 있을까요?`,
    budget, [budget + 1, Math.floor(area / (part + 1))], en
      ? `Divide by ${part} and drop the fraction. That leaves ${fmt(budget)} whole square metres.`
      : `${part}로 나누고 소수점 아래를 버리면 ${fmt(budget)}㎡예요.`),
    count(en
      ? `Each sample plot is a square with ${side} m sides. How many m² does one cover?`
      : `조사구 한 곳은 한 변이 ${side}m인 정사각형이에요. 한 곳의 넓이는 몇 ㎡일까요?`,
    plot, [side, 4 * side], en
      ? `Multiply side by side. ${side} × ${side} = ${plot} m².`
      : `가로와 세로를 곱해요. ${side} × ${side} = ${plot}㎡예요.`),
    count(en
      ? `Counting area alone, how many complete ${plot} m² plots can you assign within ${fmt(budget)} m²?`
      : `면적만 따져서 ${fmt(budget)}㎡ 안에 ${plot}㎡짜리 조사구를 최대 몇 곳까지 배정할 수 있을까요?`,
    n, [n + 1, Math.floor(budget / side)], en
      ? `${fmt(n)} plots use ${fmt(plot * n)} m². One more would exceed the allocation.`
      : `${fmt(n)}곳에 ${fmt(plot * n)}㎡가 필요하고 한 곳 더 늘리면 한도를 넘어요.`),
    count(en
      ? `How many m² of the ${fmt(budget)} m² allocation remain after assigning ${fmt(n)} plots of ${plot} m²?`
      : `${fmt(budget)}㎡에서 ${plot}㎡씩 ${fmt(n)}곳을 배정했어요. 남은 면적은 몇 ㎡일까요?`,
    spare, [plot - spare, plot], en
      ? `The unused area is ${fmt(budget)} - ${fmt(n * plot)} = ${spare} m².`
      : `배정한 넓이를 빼면 ${fmt(budget)} - ${fmt(n * plot)} = ${spare}㎡가 남아요.`),
  ];
}

function rain(area, en, random) {
  const section = pick([5, 10, 20], random);
  const roof = Math.floor(area / section);
  const depth = int(3, 12, random);
  const liters = roof * depth;
  const tank = pick([10, 20, 25], random);
  const full = Math.floor(liters / tank);
  const extra = liters % tank;
  return [
    count(en
      ? `Try a rainwater model. A collection surface may cover 1/${section} of the recorded ${fmt(area)} m². What is the largest whole number of m² allowed?`
      : `가상 빗물 모으기 실험이에요. 공원 ${fmt(area)}㎡의 ${section}분의 1까지 물받이로 쓴다면 정수로 최대 몇 ㎡일까요?`,
    roof, [roof + 1, Math.floor(area / (section - 1))], en
      ? `Round down after dividing by ${section}. Use ${fmt(roof)} m².`
      : `${section}으로 나눈 뒤 소수점 아래를 버려 ${fmt(roof)}㎡로 잡아요.`),
    count(en
      ? `Each mm of rain yields 1 litre per m². With ${depth} mm on ${fmt(roof)} m² and no losses, how many litres collect?`
      : `비가 1mm 오면 1㎡에 1L가 모여요. ${fmt(roof)}㎡에 ${depth}mm가 내리고 손실이 없다면 몇 L일까요?`,
    liters, [roof, roof + depth], en
      ? `${fmt(roof)} × ${depth} gives ${fmt(liters)} litres.`
      : `${fmt(roof)} × ${depth} = ${fmt(liters)}L예요.`),
    count(en
      ? `How many ${tank} litre containers can you fill completely with ${fmt(liters)} litres?`
      : `빗물 ${fmt(liters)}L로 ${tank}L 통을 몇 개까지 가득 채울 수 있을까요?`,
    full, [full + 1, extra], en
      ? `Count full containers only. ${fmt(full)} hold ${fmt(full * tank)} litres.`
      : `가득 찬 통만 세면 ${fmt(full)}개에 ${fmt(full * tank)}L가 담겨요.`),
    count(en
      ? `You have ${fmt(liters)} litres and ${fmt(full)} full ${tank} litre containers. How many litres are left outside them?`
      : `${fmt(liters)}L 중 ${tank}L 통 ${fmt(full)}개를 가득 채우고 나면 몇 L가 남을까요?`,
    extra, [tank, tank - extra], en
      ? `Subtract the water already stored. ${fmt(liters)} - ${fmt(full * tank)} = ${extra} litres.`
      : `이미 담은 양을 빼요. ${fmt(liters)} - ${fmt(full * tank)} = ${extra}L예요.`),
  ];
}

function census(area, en, random) {
  const scale = 10 ** Math.max(0, Math.floor(Math.log10(area)) - 2);
  const block = pick([10, 20, 25], random) * scale;
  const units = Math.ceil(area / block);
  const teams = int(2, 5, random);
  const base = Math.floor(units / teams);
  const extra = units % teams;
  const minutes = int(3, 7, random);
  const longest = base + Number(extra > 0);
  return [
    count(en
      ? `Plan a bird count on paper. Split ${fmt(area)} m² into sectors of up to ${block} m² by area alone. Including a partial sector, what is the minimum number?`
      : `지도 위에서 새 조사를 계획해요. ${fmt(area)}㎡를 넓이만 따져 한 구역당 최대 ${block}㎡로 나눠요. 자투리도 넣으면 최소 몇 구역일까요?`,
    units, [units - 1, units + 1], en
      ? `Round up to cover the whole park. ${fmt(units)} sectors cover up to ${fmt(units * block)} m².`
      : `빠지는 곳이 없도록 올림해요. ${fmt(units)}구역으로 최대 ${fmt(units * block)}㎡를 조사해요.`),
    count(en
      ? `Divide ${fmt(units)} sectors evenly among ${teams} teams. How many can each team take before distributing leftovers?`
      : `${fmt(units)}구역을 ${teams}팀에 골고루 나눠요. 남는 몫을 배정하기 전에 팀마다 몇 구역씩 가질까요?`,
    base, [base + 1, extra], en
      ? `The equal share is ${fmt(base)} sectors for every team.`
      : `나눗셈의 몫인 ${fmt(base)}구역씩 먼저 맡아요.`),
    count(en
      ? `After assigning ${fmt(base)} of the ${fmt(units)} sectors to each of ${teams} teams, how many teams get one extra sector?`
      : `${fmt(units)}구역 중 ${teams}팀이 ${fmt(base)}구역씩 맡았어요. 몇 팀이 한 구역씩 더 맡아야 할까요?`,
    extra, [teams, teams - extra], en
      ? `${fmt(units)} - ${fmt(base * teams)} = ${extra} sectors still need a team.`
      : `${fmt(units)} - ${fmt(base * teams)} = ${extra}구역이 남아 ${extra}팀에 나눠 줘요.`),
    count(en
      ? `Teams start together. The busiest has ${fmt(longest)} sectors. At ${minutes} minutes each, with no travel time, how many minutes until all finish?`
      : `동시에 시작하고 가장 바쁜 팀은 ${fmt(longest)}구역을 맡아요. 한 구역에 ${minutes}분씩 걸리면 이동 시간을 빼고 몇 분 뒤에 모두 끝날까요?`,
    longest * minutes, [units * minutes, longest], en
      ? `Use the longest shift. ${fmt(longest)} × ${minutes} = ${fmt(longest * minutes)} minutes.`
      : `가장 긴 시간을 기준으로 ${fmt(longest)} × ${minutes} = ${fmt(longest * minutes)}분이에요.`),
  ];
}

export function build({row, en, random}) {
  const area = measure(row, 'park');
  return area >= 150 ? pick([plots, rain, census], random)(area, en, random) : [];
}
