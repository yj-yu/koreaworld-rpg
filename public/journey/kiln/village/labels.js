import { projects, resources, kinds } from './year.js';

const tasks = {
  clay: ['흙 캐기', 'Dig clay'], water: ['물 긷기', 'Draw water'], wood: ['땔감 모으기', 'Gather wood'],
  market: ['재료 사기', 'Buy supplies'], dry: ['불로 말리기', 'Heat dry'], deliver: ['주문 납품', 'Deliver order'],
  shape: ['빚기', 'Shape'], fire: ['먼저 굽기', 'Fire first'], sell: ['장터에 팔기', 'Sell one'],
  rest: ['품팔이', 'Odd jobs'],
};

const errors = {
  closed: ['한 해를 마쳤습니다.', 'The year is over.'],
  clay: ['찰흙 두 덩이가 필요합니다.', 'You need two clay.'],
  water: ['물을 먼저 길어 오세요.', 'Fetch water first.'],
  wood: ['장작이 부족합니다.', 'Not enough wood.'],
  coins: ['엽전이 부족합니다.', 'Not enough coins.'],
  wet: ['말릴 그릇이 없습니다.', 'No damp pieces.'],
  dry: ['이 모양으로 말린 그릇이 없습니다.', 'No dry pieces of this shape.'],
  finished: ['팔 수 있는 완성품이 없습니다.', 'No finished piece of this shape.'],
  sent: ['열린 주문을 모두 보냈습니다.', 'All open orders delivered.'],
  short: ['완성품 수량을 주문과 맞춰 주세요.', 'Finish all pieces for an open order.'],
  built: ['이미 세운 건물입니다.', 'Already built.'],
};

const reasons = {
  ready: ['가장 오래된 납품 가능 주문부터 보냅니다.', 'Send the oldest order you can fill.'],
  improve: ['다음 주문 전에 시설을 준비할 여유가 있습니다.', 'There is time for a building before the next order.'],
  supplies: ['다음 반죽에 쓸 재료를 확보하세요.', 'Stock up for your next batch.'],
  shape: ['만드는 중인 그릇까지 세어도 이 모양이 모자랍니다.', 'Even counting work in progress, you need more of this shape.'],
  fuel: ['지금 가마를 때기에는 장작이 부족합니다.', 'You need more wood for this firing.'],
  fire: ['마른 그릇 중 주문에 필요한 모양부터 구우세요.', 'Give a dry shape needed for an order first place in the kiln.'],
  weather: ['처마를 달면 비 오는 달에도 그릇이 마릅니다.', 'Eaves let pieces dry even in rainy months.'],
  urgent: ['달이 바뀔 때까지 기다리면 늦습니다. 장작으로 말리세요.', 'No time to wait for month end. Heat dry your pieces.'],
  stock: ['자연 건조를 기다리며 재료를 모으세요.', 'Gather supplies while the pieces air dry.'],
  surplus: ['남은 모든 주문을 채우고도 여분이 있는 모양입니다.', 'There is a spare of this shape after all remaining orders.'],
  income: ['남은 일손으로 엽전을 모으세요.', 'Earn coins with a spare shift.'],
};

export function labels(t, plan) {
  const shape = i => t(...plan.orders[i].form.title);
  function date(month) {
    return month === 12 ? t('연말 결산', 'Year in review') : t('달력 ', 'Month ') + (month + 1) + '/12';
  }
  function job(action) {
    if (action.startsWith('trip-')) return t('장터 교역', 'Market round');
    if (projects[action]) return t(...projects[action].name);
    if (tasks[action]) return t(...tasks[action]);
    return shape(Number(action.at(-1))) + ' / ' + t(...tasks[action.slice(0, -1)]);
  }
  function pieces(counts) {
    return kinds.filter(i => counts[i]).map(i => shape(i) + ' ×' + counts[i]).join(', ');
  }
  function diff(from, to) {
    const lines = [];
    function add(title, amount) {
      if (amount) lines.push(title + (amount > 0 ? ' +' : ' ') + amount);
    }
    for (const key of Object.keys(resources)) add(t(...resources[key]), to[key] - from[key]);
    for (const [key, label] of [
      ['wet', t('젖음', 'Damp')], ['dry', t('건조', 'Dry')], ['finished', t('완성', 'Ready')],
    ]) {
      for (const i of kinds) add(shape(i) + ' ' + label, to[key][i] - from[key][i]);
    }
    return lines.join(' / ');
  }
  function explain(action, state, report) {
    if (report.reason) return t(...errors[report.reason]);
    const extra = [];
    if (projects[action]) extra.push(t(...projects[action].benefit));
    if (report.trade) extra.push(t('거래한 그릇 ', 'Pieces traded ') + report.trade.cargo.length);
    if (report.delivery) extra.push(report.delivery.timely ? t('정시 납품', 'On time') : t('늦은 납품', 'Late delivery'));
    if (report.load) extra.push(t('가마에 넣을 그릇 ', 'Kiln load ') + pieces(report.load));
    if (report.dried) extra.push(t('달이 끝나며 마른 그릇 ', 'Air dried at month end ') + report.dried);
    return [diff(state, report.next), ...extra].filter(Boolean).join(' / ');
  }
  return { shape, date, job, pieces, diff, explain, reason: key => t(...reasons[key]) };
}
