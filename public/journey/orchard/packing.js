import { customers } from './years.js';

export const channels = [
  { name:'선물 상자', value:4 },
  { name:'장터 바구니', value:3 },
  { name:'가공용 상자', value:2 },
];

export const upgrades = {
  store:{
    name:'저온 보관함',
    effect:'보관 가능한 기간이 나흘 늘어요.',
  },
  crew:{
    name:'공동 작업반',
    effect:'해마다 작업비를 두 칸 더 써요.',
  },
  liner:{
    name:'완충 포장재',
    effect:'운송 중 고운 과일 하나가 등급을 잃지 않아요.',
  },
};

export const total = amounts => amounts.reduce((n,value)=>n+value,0);
export const income = amounts => amounts.reduce((n,value,i)=>n+value*channels[i].value,0);

// Each unit stands for one tray of fruit. All trays need packing, including
// produce from the processing club. The club can use either fresh grade.
export function lot(orchard,plan,state,equipment,marketDay,pickDay) {
  if (state.work.length !== 4 || !plan.dates.includes(marketDay) ||
      !Number.isInteger(pickDay) || pickDay < plan.from || pickDay > marketDay) return null;
  const age = marketDay-pickDay;
  const holding = orchard.hold + (equipment.includes('store') ? 4 : 0);
  const offset = pickDay-plan.from;
  const early = offset < 4 ? 2 : offset < 6 ? 1 : 0;
  const late = offset <= 10 ? 0 : offset <= 13 ? 1 : 2;
  const stored = Math.max(0,age-holding);
  const losses = Math.min(state.count,late+stored);
  const stock = state.count-losses;
  const transit = Number(!equipment.includes('liner'));
  const premium = Math.max(0,Math.min(stock,state.grade-early-transit));
  const demand = [...customers[plan.order].demand];
  // Later markets get a different mix of visitors without changing the
  // published opening cycle. This is a fictional order book.
  const position = plan.dates.indexOf(marketDay);
  if (position === 0) demand[0]++;
  else if (position === plan.dates.length-1) demand[2]++;
  else demand[1]++;
  return { stock,premium,marketDay,pickDay,holding,age,early,late,stored,transit,demand };
}

export function shipments(batch,amounts) {
  if (!Array.isArray(amounts) || amounts.length !== channels.length) return null;
  for (const i of [0,1,2]) {
    const n = amounts[i];
    if (!Number.isInteger(n) || n < 0 || n > batch.demand[i]) return null;
  }
  if (amounts[0] > batch.premium || total(amounts) > batch.stock) return null;
  const filled = total(amounts);
  const leftover = batch.stock-filled;
  const complete = amounts.filter((n,i)=>n === batch.demand[i]).length;
  const value = income(amounts);
  const maximum = income(batch.demand);
  // The main contract must be filled first. Other orders earn extra
  // points, with a modest bonus for filling every order in a channel.
  const points = value + complete*2;
  return { amounts:[...amounts], filled, leftover, complete, value, maximum, points };
}

export const mainOrder = { gifts:0, fair:1, juice:2 };

export function gradeShipment(order,batch,amounts) {
  const result = shipments(batch,amounts);
  if (!result) return null;
  const i = mainOrder[order];
  const contract = amounts[i] === batch.demand[i];
  const threshold = total(batch.demand)-2;
  return { ...result, contract, threshold, met:contract && result.filled >= threshold };
}

export function suggestion(order,batch) {
  // Compare the small set of allocations exactly. A revenue-only greedy
  // fill can leave the processing club short of its primary request.
  let best;
  const [gift,basket,crate] = batch.demand;
  for (let a=0;a<=Math.min(batch.premium,gift);a++) {
    for (let b=0;b<=Math.min(batch.stock-a,basket);b++) {
      const c = Math.min(batch.stock-a-b,crate);
      const candidate = gradeShipment(order,batch,[a,b,c]);
      const rank = candidate.points + 100*Number(candidate.contract) + 200*Number(candidate.met);
      if (!best || rank > best.rank) best = { rank, ...candidate };
    }
  }
  return best;
}

// Find the best possible packing for each departure. Use it in the
// post-mortem, so a missed order can be traced to packing, timing or field
// work. For equal outcomes prefer a short hold and a later picking day.
export function compareDates(orchard,plan,state,equipment) {
  return plan.dates.map(day=>{
    let best;
    for (let pick=plan.from;pick<=day;pick++) {
      const batch = lot(orchard,plan,state,equipment,day,pick);
      const offer = suggestion(plan.order,batch);
      if (!best || offer.rank >= best.offer.rank) best = { batch,offer };
    }
    return best;
  });
}

export function retryAt(orchard,row,equipment) {
  const { plan,batch,state } = row;
  if (suggestion(plan.order,batch).met) return { step:'pack',batch };
  const alternatives = compareDates(orchard,plan,state,equipment);
  const option = alternatives.find(c=>c.offer.met);
  if (option) return { step:'pick',batch:option.batch };
  return { step:'work' };
}
