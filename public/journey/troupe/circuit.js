import { inspectTextile, textileHonours } from './textile-tour.js';
import { collectStamp, residencyBadges } from './residence-book.js';
import { concert } from './prompt-book.js';
import { practice } from './ensemble.js';
import { stageRevue, companyAwards } from './revues.js';
import { admission, galleryAwards } from './gallery-ticket.js';
import { commission } from './dispatch.js';
import { restoreGala } from './gala.js';
import { premiere } from './review.js';
import { connections, days, lookup, opens, weather } from './venues.js';
import { restorePerformance } from './season.js';

export const kit = [
  { id: 'awning', price: 34, name: ['덧천막', 'Canopy'],
    note: ['비와 돌풍에도 실내처럼 관객이 모입니다.', 'Protect outdoor attendance against rain and gusts.'] },
  { id: 'case', price: 26, name: ['완충 상자', 'Padded case'],
    note: ['이동할 때마다 장비 마모가 1 줄어듭니다.', 'Prevent one point of wear on each ride.'] },
  { id: 'lamp', price: 49, name: ['겹등', 'Twin lantern'],
    note: ['정식 공연에 손님이 최대 8명 더 옵니다.', 'Draw up to eight more guests per full performance.'] },
  { id: 'press', price: 39, name: ['전단 인쇄기', 'Flyer press'],
    note: ['거리 공연의 수입과 입소문이 늘어납니다.', 'Increase street earnings and word of mouth.'] },
];

export function departure(origin, month) {
  if (!lookup.has(origin) || !Number.isInteger(month) || month < 1 || month > 12) return null;
  return {
    origin, month, at: origin, day: 1, coins: 55, wear: 0, fame: 0, guests: 0,
    items: [], visits: [origin], shows: [], log: [],
  };
}

export function ride(state, edge) {
  const gusts = weather(lookup.get(state.at), state.month, state.day) === 'wind';
  const delay = Number(edge.mode === 'ship' && gusts);
  const wear = Math.max(0, edge.wear - Number(state.items.includes('case')));
  return { ...edge, delay, days: edge.days + delay, wear };
}

export function favourites(house) {
  if (house.id === 'pier') return [house.favourite, 4];
  if (house.id === 'loom') return [house.favourite, 5];
  return [house.favourite];
}

export function boxOffice(state, run) {
  const here = lookup.get(state.at);
  const sky = weather(here, state.month, state.day);
  const repeat = state.shows.filter(show => show.at === state.at && show.index === run.index).length;
  const regulars = state.shows.filter(show => show.at === state.at).length - repeat;
  const favourite = favourites(here).includes(run.index);
  const { stars, requests, ending } = run.report;
  const exposed = here.kind !== 'hall' && !state.items.includes('awning');
  const losses = exposed && (sky === 'rain' || sky === 'wind') ? (here.kind === 'yard' ? 14 : 8) : 0;
  const factors = {
    base: 5, quality: stars + requests * 2, fans: Math.min(14, state.fame),
    favourite: favourite ? 11 : 0, regulars: Math.min(6, regulars * 3),
    lamp: state.items.includes('lamp') ? 8 : 0, repeat: -repeat * 8,
    sky: sky === 'bright' ? 4 : sky === 'frost' ? -3 : -losses,
  };
  const guests = Math.min(here.seats, Math.max(2, Object.values(factors).reduce((a, b) => a + b)));
  const fame = Number(repeat === 0) + Number(guests === here.seats) + Number(requests >= 3);
  return {
    factors, guests, fame, income: guests - 6, wear: 3, days: 1,
    show: { at: state.at, day: state.day, index: run.index, ending, guests, stars, favourite },
  };
}

export const maxWear = 9;
export function preview(state, action) {
  const fail = error => ({ error });
  if (state.day > days) return fail('closed');
  if (typeof action !== 'string') return fail('unknown');
  const [type, arg, extra] = action.split(':');
  if (extra !== undefined) return fail('unknown');
  const here = lookup.get(state.at);
  let result;
  if (type === 'go') {
    const edge = connections(state.at).find(row => row.to === arg);
    if (!edge) return fail('route');
    const trip = ride(state, edge);
    result = { ...trip, income: -trip.cost };
    if (state.day + trip.days > days) return fail('late');
  } else if (type === 'kit') {
    const item = kit.find(row => row.id === arg);
    if (!item || state.items.includes(arg)) return fail('owned');
    result = { item: arg, income: -item.price };
  } else if (type === 'textile') {
    result = inspectTextile(state, arg);
    if (result.error) return result;
  } else if (type === 'stamp') {
    result = collectStamp(state, arg);
    if (result.error) return result;
  } else if (type === 'concert') {
    result = concert(state, arg);
    if (result.error) return result;
  } else if (type === 'crew' || type === 'revue') {
    result = type === 'crew' ? practice(state, arg) : stageRevue(state, arg);
    if (result.error) return result;
  } else if (type === 'exhibit') {
    result = admission(state, arg);
    if (result.error) return result;
  } else if (type === 'letter') {
    result = commission(state, arg);
    if (!result) return fail('unknown');
    if (result.error) return result;
  } else if (type === 'play') {
    const run = restorePerformance(arg);
    if (!run?.report.complete) return fail('unfinished');
    if (!opens(here, state.day)) return fail('dark');
    result = boxOffice(state, run);
  } else if (type === 'gala') {
    const run = restoreGala(arg);
    if (!run?.stats.complete) return fail('unfinished');
    if (!opens(here, state.day)) return fail('dark');
    const local = run.call.home === state.at;
    const stars = run.stats.stars;
    const index = 'gala/' + run.call.id;
    const losses = state.shows.filter(row => row.at === state.at && row.index === index).length * 7;
    const evening = weather(here, state.month, state.day);
    const extra = evening === 'mild' || evening === 'frost' ? 6 : 0;
    const tickets = 14 + stars * 6 + (local ? 12 : 0) + extra + Math.min(state.fame, 9) - losses;
    const guests = Math.min(here.seats, Math.max(3, tickets));
    result = {
      guests, income: guests - 8, fame: losses ? 0 : 3, wear: state.items.includes('case') ? 2 : 4,
      show: { at: state.at, day: state.day, index, guests, stars, favourite: local },
    };
  } else if (type === 'guest') {
    const [id, code, tail] = (arg || '').split('~');
    const work = premiere(id, code);
    if (tail !== undefined || !work) return fail('unfinished');
    if (!opens(here, state.day)) return fail('dark');
    const local = work.call.house === state.at;
    const repeat = state.shows.filter(row => row.at === state.at && row.index === id).length;
    const seats = 12 + work.stars * 5 + Math.min(state.fame, 10) + (local ? 15 : 0) +
      (state.items.includes('lamp') ? 8 : 0) - 8 * repeat;
    const guests = Math.min(here.seats, Math.max(3, seats));
    result = {
      guests, income: guests - 6, fame: repeat ? 0 : local ? 4 : 2, wear: 2,
      show: { at: state.at, day: state.day, index: id, guests, stars: work.stars, favourite: local },
    };
  } else if (action === 'street') {
    const print = state.items.includes('press');
    const guests = (print ? 12 : 6) + Math.min(5, Math.floor(state.fame / 3));
    result = { guests, income: guests, wear: 2, fame: print ? 2 : 1 };
  } else if (action === 'mend') {
    result = { wear: -Math.min(5, state.wear) };
  } else return fail('unknown');
  if (state.coins + (result.income || 0) < 0) return fail('funds');
  if (state.wear + (result.wear || 0) > maxWear) return fail('wear');
  return { days: 1, income: 0, wear: 0, fame: 0, guests: 0, ...result };
}

export function advance(state, action) {
  const step = preview(state, action);
  if (step.error) return null;
  const at = step.to || state.at;
  const entry = { ...step, action, from: state.at, day: state.day, balance: state.coins + step.income };
  return {
    ...state, at, day: state.day + step.days, coins: entry.balance,
    wear: state.wear + step.wear, fame: state.fame + step.fame, guests: state.guests + step.guests,
    items: step.item ? [...state.items, step.item] : state.items,
    visits: state.visits.includes(at) ? state.visits : [...state.visits, at],
    shows: step.show ? [...state.shows, step.show] : state.shows,
    log: [...state.log, entry],
  };
}

export function ticket(state) {
  return ['STT1', state.origin, state.month, ...state.log.map(row => row.action)].join('|');
}

export function resumeTour(code) {
  if (typeof code !== 'string' || code.length > 38000) return null;
  const [tag, origin, month, ...actions] = code.split('|');
  if (tag !== 'STT1' || actions.length > days) return null;
  let state = departure(origin, Number(month));
  if (!state) return null;
  for (const action of actions) {
    state = advance(state, action);
    if (!state) return null;
  }
  return ticket(state) === code ? state : null;
}

export function distinctions(state) {
  const destinations = new Set(state.shows.map(show => show.at));
  const stories = new Set(state.shows.map(show => show.index));
  const matches = new Set(state.shows.filter(show => show.favourite).map(show => show.at));
  const full = state.shows.filter(show => lookup.get(show.at).seats === show.guests);
  return [
    { title: ['팔도 유랑단', 'Wandering players'], value: destinations.size, target: 5 },
    { title: ['네 편의 밤', 'Four nights of stories'], value: stories.size, target: 4 },
    { title: ['동네의 초청장', 'Local invitations'], value: matches.size, target: 3 },
    { title: ['매진 행렬', 'Sold out'], value: full.length, target: 3 },
    { title: ['객석의 물결', 'Sea of faces'], value: state.guests, target: 260 },
    ...galleryAwards(state),
    ...textileHonours(state),
    ...companyAwards(state),
    ...residencyBadges(state),
  ];
}
