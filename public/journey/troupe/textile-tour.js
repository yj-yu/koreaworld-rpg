import { checkMarch } from './parade-log.js';
import { readSampler } from './loom-register.js';
import { curtainOf } from './cloth-book.js';
import { weaveOrders } from './weave-orders.js';
import { lookup, weather } from './venues.js';

// Two kinds of textile work can travel together. Each city hosts one
// event. An earlier gallery or stage show gives the makers an audience.
export function textiles(state) {
  return state.log.filter(row => row.textile).map(row => row.textile);
}

export function showTextile(method, strip, quilt, slip) {
  const fields = [method, strip || '-', quilt || '-'];
  if (slip) fields.push(slip);
  return 'textile:' + fields.join('~');
}

export const methods = [
  { id: 'lesson', name: ['관객과 함께 짜기', 'Weave with visitors'],
    brief: ['직물이 필요합니다. 장비를 쓰지 않고 평판을 얻습니다.', 'Needs woven cloth. Earn reputation with no wear.'] },
  { id: 'market', name: ['조각보 장터', 'Patchwork sale'],
    brief: ['조각보가 필요합니다. 관객이 적어도 판매 수입을 얻습니다.', 'Needs patchwork. Sales support small audiences.'] },
  { id: 'parade', name: ['두 천의 행렬', 'Procession of two fabrics'],
    brief: ['두 작품으로 가장 많은 관객을 부릅니다. 악천후에는 장비 마모가 커집니다.',
      'Display both works for a large crowd. Rough weather increases wear.'] },
];

export function inspectTextile(state, text) {
  if (typeof text !== 'string' || text.length > 160) return { error: 'unknown' };
  const [type, a, b, slip, extra] = text.split('~');
  if (extra !== undefined || !methods.some(m => m.id === type)) return { error: 'unknown' };
  const march = slip ? checkMarch(slip) : null;
  if (slip !== undefined && (!march?.stars || type !== 'parade' || march.scene.town !== state.at)) return { error: 'unknown' };
  const woven = a === '-' ? null : readSampler(a);
  const quilt = b === '-' ? null : curtainOf(b);
  if ((a !== '-' && !woven?.state.complete) || (b !== '-' && !quilt)) return { error: 'unknown' };
  if (type !== 'market' && !woven) return { error: 'clothMissing' };
  if (type !== 'lesson' && !quilt) return { error: 'quiltMissing' };
  if ((woven && woven.order.town !== state.at) || (quilt && quilt.order.town !== state.at)) return { error: 'wrongTown' };
  const previous = textiles(state);
  if (previous.some(row => row.town === state.at)) return { error: 'clothDone' };
  const house = lookup.get(state.at);
  const sky = weather(house, state.month, state.day);
  const rough = house.kind !== 'hall' && ['wind', 'rain'].includes(sky) && !state.items.includes('awning');
  const both = Boolean(woven && quilt);
  const lesson = type === 'lesson';
  const market = type === 'market';
  const reunion = state.log.some(row => row.from === state.at && (row.gallery || row.show));
  const mix = previous.length > 0 && previous.at(-1).type !== type;
  const factors = {
    flags: march ? march.stars * 3 : 0,
    opening: lesson ? 12 : market ? 10 : 24,
    double: both ? 5 : 0,
    local: reunion ? 6 : 0,
    variety: mix ? 4 : 0,
    word: Math.min(9, state.fame),
    weather: rough ? -6 : sky === 'bright' ? 3 : 0,
  };
  const guests = Math.min(house.seats, Object.values(factors).reduce((a, b) => a + b, 0));
  const income = market ? 15 + Math.floor(guests / 2) : lesson ? Math.floor(guests / 2) : guests - 10;
  const wear = lesson ? 0 : market ? 1 : rough ? 4 : 2;
  const fame = (march?.stars || 0) + (lesson ? 3 : 1) + Number(mix) + Number(guests === house.seats);
  const textile = {
    ...(march ? { slip, stars: march.stars } : {}),
    town: state.at, type, day: state.day, guests, both, mix, reunion,
    weave: woven ? a : null, quilt: quilt ? b : null,
  };
  return { guests, income, wear, fame, factors, textile };
}

export function textileHonours(state) {
  const acts = textiles(state);
  return [
    { title: ['세 가지 직물 행사', 'All three textile events'], value: new Set(acts.map(a => a.type)).size, target: 3 },
    { title: ['공방의 단골', 'Workshop regulars'], value: acts.filter(a => a.reunion).length, target: 2 },
    { title: ['겹으로 엮은 길', 'Double weave trail'], value: acts.filter(a => a.both).length, target: 4 },
    { title: ['깃발의 달인', 'Master of flags'], value: acts.filter(a => a.stars === 3).length, target: 2 },
  ];
}

export function orderAt(town) {
  return weaveOrders.findIndex(item => item.town === town);
}
