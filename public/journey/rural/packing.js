import { goods, season } from './products.js';

// A lot is measured in source crates. Processing yield and the price of
// ice are reflected in the buyer's rate per source crate, not bonus goods.
export const methods = {
  plain: { label: '일반 출하', rate: 1, delay: 0, quota: 0, ice: 0 },
  chill: { label: '보냉 포장', rate: .93, delay: 0, quota: 4, ice: 1 },
  cure: { label: '산지 가공', rate: .80, delay: 1, quota: 3, ice: 0 },
};

const recipes = {
  anchovy: '마른멸치', kelp: '건다시마', laver: '마른김', squid: '마른오징어',
  mustard: '건미역', oyster: '건굴', octopus: '자숙 문어', webfoot: '냉동 주꾸미',
  apple: '사과즙', pear: '배즙', peach: '복숭아 병조림', grape: '포도즙',
  chili: '고춧가루', ginseng: '홍삼', tea: '덖음차', yuja: '유자청',
  tangerine: '감귤 가공품', corn: '냉동 옥수수', plum: '자두청', strawberry: '딸기잼',
  cabbage: '절임배추', chestnut: '깐밤', nut: '깐밤', jujube: '건대추',
  persimmon: '말린 단감', watermelon: '수박즙', chamoe: '참외장아찌',
};

export const methodOf = lot => lot.pack === undefined ? 'plain' : lot.pack;

// Carrying limits and pickup previews include ice. Receipts and the
// regional production history count the product delivered, excluding ice.
export function crateKg(crop, pack = 'plain') {
  return goods[crop].kg + methods[pack].ice;
}

export function permitted(crop, month, pack) {
  if (pack === 'plain') return true;
  if (!season(goods[crop], month)) return false;
  if (pack === 'chill') return goods[crop].life <= 5;
  return pack === 'cure' && Object.prototype.hasOwnProperty.call(recipes, crop);
}

export function withinShift(pack, hour) {
  return pack !== 'cure' || hour >= 9 && hour < 16;
}

export function packable(crop, day, slot, pack) {
  return typeof pack === 'string' && Object.prototype.hasOwnProperty.call(methods, pack) &&
    permitted(crop, new Date(day * 86400000).getUTCMonth() + 1, pack) &&
    withinShift(pack, Math.floor(slot / 4));
}

export function supplies(state, day, pack) {
  if (pack === 'plain') return Infinity;
  const used = state.day === day ? state.packing?.[pack] || 0 : 0;
  return methods[pack].quota - used;
}

export function validSupplies(state) {
  const counts = state.packing;
  if (counts === undefined) return true;
  if (!counts || typeof counts !== 'object' || Array.isArray(counts)) return false;
  let used = 0;
  for (const [pack, n] of Object.entries(counts)) {
    if (!['chill', 'cure'].includes(pack) ||
        !Number.isSafeInteger(n) || n <= 0 || n > methods[pack].quota) return false;
    used += n;
  }
  return used <= Object.values(state.claimed).reduce((sum, n) => sum + n, 0);
}

export function cargoName(lot, fresh) {
  const product = goods[lot.crop];
  return lot.pack === 'cure' ? recipes[lot.crop] : fresh ? product.name : product.reserve;
}

export function readyDay(lot) {
  return lot.day + methods[methodOf(lot)].delay;
}

// All durations and effects are game estimates. Ice extends the original
// deadline by two dates. Processing ties up a lot through the pickup date
// and the finished goods can be sold for seven days after release.
export function storage(lot, life, day) {
  const pack = methodOf(lot);
  const ready = readyDay(lot);
  const span = pack === 'cure' ? 7 : pack === 'chill' ? life + 2 : life;
  const decay = pack === 'cure' ? .12 : pack === 'chill' ? .28 : .45;
  return {
    ready, due: ready + span, rate: methods[pack].rate,
    quality: Math.max(0, 1 - decay * Math.max(0, day - ready) / span),
  };
}
