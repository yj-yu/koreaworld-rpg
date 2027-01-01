// Fictional courier exercise. The client already holds a province pack and
// tour anchors. Use one origin and two different points in the receiving
// municipality, so even a two-city province can play the whole round.
import { townName } from '../towns.js';
import { fmt, int, pick, step } from './kit.js';
import { survey } from './survey.js';

function kilometres(a, b) {
  const mean = (a.lat + b.lat) * Math.PI / 360;
  return Math.ceil(111 * Math.hypot(a.lat - b.lat, (a.lon - b.lon) * Math.cos(mean)));
}

function itinerary(cityId, rows, en, random) {
  if (typeof cityId !== 'string' || !Array.isArray(rows) || !cityId.includes(' ')) return null;
  const province = cityId.split(' ')[0] + ' ';
  const towns = new Set();
  for (const row of rows) {
    if (Array.isArray(row) && typeof row[0] === 'string' && row[0].startsWith(province))
      towns.add(row[0]);
  }
  if (!towns.delete(cityId) || !towns.size) return null;
  const from = survey(cityId, en, random);
  if (!from) return null;
  const candidates = [...towns];
  const start = int(0, candidates.length - 1, random);
  for (let i = 0; i < candidates.length; i++) {
    const id = candidates[(start + i) % candidates.length];
    const to = survey(id, en, random);
    if (!to) continue;
    const [origin] = from.points;
    // Skip a repeated location if a future circuit revisits its starting pin.
    for (let j = 0; j < to.points.length; j++) {
      const hub = to.points[j], end = to.points[(j + 1) % to.points.length];
      const first = kilometres(origin, hub), second = kilometres(hub, end);
      const direct = kilometres(origin, end);
      if (first > 0 && second > 0 && direct > 0) {
        return { from: townName(cityId, en), to: townName(id, en), first, second, direct };
      }
    }
  }
  return null;
}

export function build({ cityId, rows, en, random }) {
  const route = itinerary(cityId, rows, en, random);
  if (!route) return [];
  const { from, to, first, second, direct } = route;
  const t = (ko, english) => en ? english : ko;
  const minutes = n => fmt(n) + t('분', ' min');
  const tokens = n => fmt(n) + t('점', ' pts');
  const handling = pick([6, 8, 12], random);
  const relay = first + handling + second;
  const express = Math.ceil(direct / 2);
  const duration = step(
    t(`${from} → ${to} 가상 배송 게임이에요. 투어 지점을 잇는 두 직선 구간을 km 단위로 올리면 ${first} km와 ${second} km예요. 구간마다 1 km에 1분씩 걸리고 중간에 분류 ${minutes(handling)}을 더하면 총 얼마인가요?`,
      `Simulated dispatch, ${from} → ${to}. Round each straight leg up to a whole km. The legs measure ${first} km and ${second} km. Allow one minute per km plus ${minutes(handling)} for sorting in between. How long in total?`),
    minutes(relay), [minutes(first + second), minutes(relay + handling)],
    t(`첫 구간 ${minutes(first)}, 분류 ${minutes(handling)}, 마지막 구간 ${minutes(second)}을 더해요.`,
      `Add the first ${minutes(first)}, sorting time of ${minutes(handling)} and the last ${minutes(second)}.`));

  const saved = relay - express;
  const shortcut = step(
    t(`중계 배송은 ${minutes(relay)}이에요. 급행은 km 단위로 올린 ${direct} km를 분당 2 km씩 직행해요. 급행 시간을 분 단위로 올리면 중계보다 몇 분 빠른가요?`,
      `The relay takes ${minutes(relay)}. After rounding distance up, express covers ${direct} km directly at 2 km per minute. Round express time up to whole minutes. How much time does it save?`),
    minutes(saved), [minutes(saved - 1), minutes(saved + 1)],
    t(`급행 시간은 ${minutes(express)}이에요. 중계 시간에서 빼면 ${minutes(saved)}을 아껴요.`,
      `Express takes ${minutes(express)}. Subtract that from relay time to save ${minutes(saved)}.`));

  // The sorting hub can pool parcels. It always has a lower per-item cost,
  // but carries a fixed dispatch charge. Avoid a tie at the chosen volume.
  const lower = int(2, 5, random), premium = int(2, 4, random);
  const volume = int(3, 9, random);
  const fee = premium * volume + pick([-1, 1], random);
  const normalCost = fee + volume * lower;
  const fastCost = volume * (lower + premium);
  const cost = step(
    t(`소포 ${volume}개를 한 번에 보내요. 중계는 기본 ${tokens(fee)}에 개당 ${tokens(lower)}을 더하고 급행은 기본료 없이 개당 ${tokens(lower + premium)}이에요. 중계 비용은 얼마인가요?`,
      `Send ${volume} parcels together. Relay costs ${tokens(fee)} per batch plus ${tokens(lower)} per item. Express costs ${tokens(lower + premium)} per item without a batch fee. What does relay cost?`),
    tokens(normalCost), [tokens(fastCost), tokens(normalCost - fee)],
    t(`기본료는 한 번만 내요. 소포 비용 ${tokens(volume * lower)}에 ${tokens(fee)}을 더해요.`,
      `Charge the fee just once. Add ${tokens(volume * lower)} for the parcels and ${tokens(fee)} for dispatch.`));

  const limit = pick([express - 1, express, relay - 1, relay], random);
  const methods = [t('중계 배송', 'Relay'), t('급행 배송', 'Express'), t('기한 내 배송 불가', 'Neither meets the deadline')];
  const winner = limit < express ? 2 : limit >= relay && normalCost < fastCost ? 0 : 1;
  const decide = step(
    t(`중계는 ${minutes(relay)}에 ${tokens(normalCost)}, 급행은 ${minutes(express)}에 ${tokens(fastCost)}이에요. 지금 보내서 ${minutes(limit)} 안에 도착하는 가장 저렴한 방법은 무엇인가요? 마감 시각 도착도 인정해요.`,
      `Relay takes ${minutes(relay)} for ${tokens(normalCost)}, express ${minutes(express)} for ${tokens(fastCost)}. Which is cheapest if sent now and due within ${minutes(limit)}? Arrival at the deadline counts.`),
    methods[winner], methods.filter((_, i) => i !== winner),
    limit < express ? t('더 빠른 급행도 늦어요.', 'Even express arrives too late.') :
      limit < relay ? t('기한에 맞는 방법은 급행뿐이에요.', 'Only express is on time.') :
        t('둘 다 가능하니 총비용이 적은 쪽을 골라요.', 'Both meet the deadline. Compare the two total charges.'));

  const threshold = Math.floor(fee / premium) + 1;
  const scale = step(
    t(`다음에는 기한이 넉넉해요. 중계는 기본 ${tokens(fee)}을 내지만 급행보다 개당 ${tokens(premium)} 저렴해요. 소포 몇 개부터 중계 총비용이 더 낮을까요?`,
      `The next delivery has no time pressure. Relay has a ${tokens(fee)} batch fee but saves ${tokens(premium)} per parcel against express. What is the smallest parcel count that makes relay strictly cheaper?`),
    fmt(threshold), [fmt(threshold - 1), fmt(threshold + 1)],
    t(`${threshold - 1}개면 ${tokens((threshold - 1) * premium)}, ${threshold}개면 ${tokens(threshold * premium)}을 절약해요. 절약액이 기본료를 넘어야 해요.`,
      `At ${threshold - 1} parcels the saving is ${tokens((threshold - 1) * premium)}. At ${threshold} it is ${tokens(threshold * premium)}. The saving must exceed the fee.`));
  return [duration, shortcut, cost, decide, scale];
}
