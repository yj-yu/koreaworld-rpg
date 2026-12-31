// Province-wide outdoor exercises use real published measurements.
// A and B are independent sites. We have no coordinates for these records
// and make no claim about their distance or actual availability.
import { townName } from '../towns.js';
import { fmt, int, pick, step } from './kit.js';
import { count, measure } from './outdoors.js';

function compare(question, a, b, why) {
  const labels = ['A', 'B', 'A = B'];
  const answer = a === b ? labels[2] : a > b ? labels[0] : labels[1];
  return step(question, answer, labels.filter(s => s !== answer), why);
}

function habitats(a, b, en, random) {
  // Plot budgets in units of 10 m². Division by 2 or 4 preserves the
  // quarter-area constraint even when the register includes decimals.
  const share = pick([2, 4], random);
  const other = share === 2 ? 4 : 2;
  const plotsA = Math.floor(a.value / (10 * share));
  const plotsB = Math.floor(b.value / (10 * other));
  const paired = Math.min(plotsA, plotsB);
  const spare = Math.abs(plotsA - plotsB);
  const kits = int(2, Math.min(12, paired), random);
  const days = Math.ceil(paired / kits);
  return [
    count(en
      ? `Model a habitat survey. Park A, ${a.label}, covers ${fmt(a.value)} m². Use at most 1/${share} and protect the rest. By area alone, how many whole 10 m² plots fit?`
      : `가상 서식지 조사예요. A 공원 ${a.label}의 면적은 ${fmt(a.value)}㎡예요. ${share}분의 1까지만 조사하고 나머지는 보호해요. 면적만 따져 10㎡씩 최대 몇 곳을 조사할까요?`,
    plotsA, [Math.floor(a.value / 10), plotsA + 1], en
      ? `Divide ${fmt(a.value)} by ${share}, then by 10. Round down to ${fmt(plotsA)} plots.`
      : `${fmt(a.value)} ÷ ${share} ÷ 10으로 계산해요. 소수점 아래를 버리면 ${fmt(plotsA)}곳이에요.`),
    count(en
      ? `Park B, ${b.label}, covers ${fmt(b.value)} m². Its survey share is 1/${other}. How many whole 10 m² plots fit by area?`
      : `B 공원 ${b.label}의 면적은 ${fmt(b.value)}㎡예요. 여기서는 ${other}분의 1까지 조사해요. 면적만 따져 10㎡씩 최대 몇 곳일까요?`,
    plotsB, [Math.floor(b.value / (10 * share)), plotsB + 1], en
      ? `Here the divisor is ${other} × 10. Keep ${fmt(plotsB)} whole plots.`
      : `이번에는 ${other} × 10으로 나누고 온전한 ${fmt(plotsB)}곳만 세요.`),
    compare(en
      ? `To compare habitats, each pair needs one plot at each park. A has ${fmt(plotsA)} and B has ${fmt(plotsB)}. Where are more plots left over after making as many pairs as possible?`
      : `서식지를 비교하려고 A의 ${fmt(plotsA)}곳과 B의 ${fmt(plotsB)}곳을 하나씩 짝지어요. 최대한 짝지은 뒤 어느 쪽에 더 많이 남을까요?`,
    plotsA, plotsB, en
      ? `The smaller allowance limits the survey to ${fmt(paired)} pairs. The difference is ${fmt(spare)} plots.`
      : `적은 쪽에 맞추면 ${fmt(paired)}쌍이에요. 두 곳의 차이는 ${fmt(spare)}곳이에요.`),
    count(en
      ? `Each park has ${kits} reusable kits. A kit samples one plot per day. Working in parallel, how many days do the two teams need for ${fmt(paired)} pairs?`
      : `두 공원에 재사용 장비가 각각 ${kits}세트 있어요. 한 세트로 하루 한 곳을 조사해요. 두 팀이 동시에 ${fmt(paired)}쌍을 조사하려면 최소 며칠 걸릴까요?`,
    days, [Math.ceil(paired / (2 * kits)), days * 2], en
      ? `Both sites work on the same ${kits} pairs per day. Divide ${fmt(paired)} by ${kits} and round up to ${fmt(days)} days.`
      : `하루 ${kits}쌍씩 조사해요. ${fmt(paired)} ÷ ${kits}의 결과를 올리면 ${fmt(days)}일이에요.`),
  ];
}

function workshops(a, b, en, random) {
  const size = int(5, 10, random);
  const teamsA = Math.floor(a.value / size);
  const teamsB = Math.floor(b.value / size);
  // The mock event competes with other programmes for guide time. On
  // different days, either venue or both may need extra staff.
  const staffA = teamsA + int(-3, 1, random);
  const staffB = teamsB + int(-3, 1, random);
  const openA = Math.min(teamsA, staffA);
  const openB = Math.min(teamsB, staffB);
  const gainA = Math.min(teamsA, staffA + 1) - openA;
  const gainB = Math.min(teamsB, staffB + 1) - openB;
  const total = openA + openB + Math.max(gainA, gainB);
  return [
    count(en
      ? `Plan a mock forest event. A, ${a.label}, has ${fmt(a.value)} visitor places. Staff are exempt. Each team needs ${size} places and one guide. With ${staffA} guides, how many complete teams can start?`
      : `가상 숲 행사를 열어요. A ${a.label}의 정원은 ${fmt(a.value)}명이에요. 직원은 정원에서 제외해요. 팀마다 방문객 ${size}명과 해설사 한 명이 필요해요. 해설사 ${staffA}명으로 최대 몇 팀을 받을까요?`,
    openA, [Math.max(teamsA, staffA), openA + 1], en
      ? `Space for ${teamsA} teams and ${staffA} guides allow ${openA} teams. Staff do not use visitor places.`
      : `직원은 방문객 수에서 빼요. 정원상 ${teamsA}팀과 해설사 ${staffA}명 중 적은 쪽인 ${openA}팀이에요.`),
    count(en
      ? `B, ${b.label}, has ${fmt(b.value)} visitor places and ${staffB} staff guides. Each team needs ${size} places and one guide. How many whole teams can start here?`
      : `B ${b.label}의 정원은 방문객 ${fmt(b.value)}명이고 직원 해설사는 ${staffB}명이에요. 방문객 ${size}명과 해설사 한 명씩 최대 몇 팀이 출발할까요?`,
    openB, [Math.max(teamsB, staffB), openB - 1], en
      ? `The visitor limit allows ${teamsB} teams. With ${staffB} guides, the maximum is ${openB}.`
      : `정원상 ${teamsB}팀까지 가능하지만 해설사 ${staffB}명을 고려하면 최대 ${openB}팀이에요.`),
    compare(en
      ? `A can fit ${teamsA} teams and has ${staffA} guides. B can fit ${teamsB} and has ${staffB}. One guide leads one team. Where would a single extra guide add more teams?`
      : `A는 ${teamsA}팀 공간에 해설사 ${staffA}명, B는 ${teamsB}팀 공간에 ${staffB}명이에요. 한 명이 한 팀씩 맡을 때 해설사 한 명을 추가하면 어느 쪽이 더 많은 팀을 늘릴까요?`,
    gainA, gainB, en
      ? `An extra guide helps only if space remains. A gains ${gainA}, B gains ${gainB}.`
      : `공간이 남아야 추가 인력이 효과가 있어요. A는 ${gainA}팀, B는 ${gainB}팀 늘어요.`),
    count(en
      ? `A starts with ${openA} teams and B with ${openB}. One extra guide can add ${gainA} at A or ${gainB} at B. At ${size} visitors per team, what is the largest total visitor count?`
      : `A는 ${openA}팀, B는 ${openB}팀으로 시작해요. 해설사 한 명으로 A에서 ${gainA}팀 또는 B에서 ${gainB}팀을 늘려요. 팀당 방문객 ${size}명이면 합쳐서 최대 몇 명일까요?`,
    total * size, [total, (total + 1) * size], en
      ? `Assign the guide only once. ${total} teams × ${size} visitors = ${fmt(total * size)} visitors.`
      : `추가 인력은 한 곳에만 배치해요. ${total}팀 × ${size}명 = ${fmt(total * size)}명이에요.`),
  ];
}

export function build({rows, cityId, en, random}) {
  if (!Array.isArray(rows) || typeof cityId !== 'string' || !cityId) return [];
  const province = cityId.split(' ')[0];
  const available = [];
  for (const kind of ['park', 'forest']) {
    const local = [], partner = [];
    for (const row of rows) {
      if (!Array.isArray(row) || row[1] !== kind || typeof row[0] !== 'string' || !row[0].startsWith(province + ' ')) continue;
      if (!row[2] || !row[3]) continue;
      const value = measure(row, kind);
      if (value < (kind === 'park' ? 150 : 60)) continue;
      const label = townName(row[0], en) + ' / ' + row[en ? 3 : 2];
      (row[0] === cityId ? local : partner).push({value, label});
    }
    if (local.length && partner.length) {
      available.push({local, partner, run: kind === 'park' ? habitats : workshops});
    }
  }
  if (!available.length) return [];
  const {local, partner, run} = pick(available, random);
  return run(pick(local, random), pick(partner, random), en, random);
}
