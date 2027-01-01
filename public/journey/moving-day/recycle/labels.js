import { itemName, recipes } from './workshop.js';

export function items(stock, t) {
  return Object.entries(stock).map(([id, n]) => t(itemName(id)) + (n > 1 ? ' ×' + n : '')).join(' + ');
}

export function donorLabel(id, index, t) {
  return String.fromCharCode(65 + index) + '  ' + t(recipes[id].donor);
}

const verbs = {
  fix: ['수리', 'Repair'],
  take: ['분해', 'Dismantle'],
  make: ['제작', 'Make'],
  give: ['전달', 'Deliver'],
  share: ['재료 나눔', 'Share part'],
  charge: ['충전', 'Charge']
};

export function cost(job, t) {
  const ticks = job.time + t(['칸', ' ticks']);
  const power = job.power ? ' / ⚡' + (job.power > 0 ? '−' : '+') + Math.abs(job.power) : '';
  return ticks + power;
}

export function verb(job, t) {
  return t(verbs[job.kind]);
}

export function describe(day, job, t) {
  const name = verb(job, t);
  if (job.kind === 'charge') return name;
  if (job.kind === 'give') return name + ' → ' + t(day.orders[job.index].destination);
  if (job.kind === 'share' || job.kind === 'make') return name + ' / ' + t(itemName(job.id));
  const label = String.fromCharCode(65 + job.index);
  return name + ' ' + label + ' → ' + items(job.output, t);
}

export function failure(result, t) {
  if (result.error === 'power') return t(['전력이 부족해요. 충전하거나 주문을 전달하세요.', 'Low power. Recharge or deliver an order.']);
  if (result.error === 'closed') return t(['남은 시간이 짧아요. 되돌려서 작업 순서를 바꿔 보세요.',
    'Not enough time. Undo and try a different sequence.']);
  if (result.error === 'short') return t(['부족한 재료', 'Missing']) + ' / ' + items(result.shortage, t);
  if (result.error === 'full') return t(['창고에서 더 비워야 할 칸', 'Storage slots to free']) + ' / ' + result.over;
  return t(['지금 할 수 없는 작업이에요.', 'This action is unavailable.']);
}

export function help(t) {
  return [
    ['기증품을 빠짐없이 분류하고 모든 주문을 마치세요. 시계는 작업을 할 때만 움직여요.',
      'Sort every donation and deliver all orders. The clock advances only when you act.'],
    ['수리는 재료를 써서 기증품을 바로 완성해요. 분해하면 대신 부품을 얻어요. 주문에 필요한 물건만 수리할 수 있어요.',
      'Repair spends parts to restore a requested item. Dismantle gives materials instead. Only requested products can be repaired.'],
    ['작업대에는 아직 필요한 제작법만 나타나요. 안감이나 골조를 만든 뒤에 완성품을 제작하세요.',
      'The bench shows only recipes still needed. Build intermediate pieces like lining or frames before assembling products.'],
    ['창고 한 칸에는 재료나 완성품 하나가 들어가요. 남는 재료는 창고에서 이웃에게 나눌 수 있어요.',
      'Every part and product takes one storage slot. Give spare parts to neighbours from Storage.'],
    ['전달하거나 충전하면 전력을 두 칸까지 채워요. 전력은 네 칸을 넘지 않아요.',
      'Delivery or charging restores up to two power units. The battery holds four.'],
    ['약속을 넘겨도 마감 전에는 전달할 수 있어요. 늦은 주문은 5점, 힌트는 2점, 되돌리기는 1점씩 줄어요. 100점에서 시작해 최저 10점이에요.',
      'Deliveries after the due time count until closing. Start at 100 and lose 5 per late order, 2 per hint and 1 per undo. Minimum 10.']
  ].map(t);
}
