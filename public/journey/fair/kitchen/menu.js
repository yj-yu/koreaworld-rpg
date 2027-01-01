import {draw,recipes,shuffle} from './pantry.js';

export function bill(cards) {
  const tools = new Set();
  let cost=0, prep=0, local=0;
  for (const card of cards) {
    cost += card.cost;
    prep += card.prep;
    local += Number(card.special);
    tools.add(card.station);
  }
  return { cost, prep, local, tools:tools.size };
}

export function meets(plan, cards) {
  if (cards.length !== plan.pairs.length ||
      !plan.pairs.every((pair,i) => pair.includes(cards[i]))) return false;
  const {cost,prep,local,tools} = bill(cards);
  return cost<=plan.budget && prep<=plan.time && local>=plan.fresh && tools>=plan.variety;
}

// Always offer two alternatives per course. One is in season. The other is
// cheaper on average, occasionally faster, and may unlock another station.
export function market(seed, level, month) {
  const season = Math.floor((month%12)/3+3)%4;
  const rand = draw(seed ^ 0x2ea4b7);
  const courseIds = [0,1,...shuffle([2,3,4],rand).slice(0,level)].sort();
  const pairs = courseIds.map(c => {
    const row = recipes[c];
    const local = shuffle(row.filter(r=>r.season===season),rand)[0];
    const regular = shuffle(row.filter(r=>r.season!==season),rand)[0];
    return shuffle([
      {...local,special:true,cost:local.cost+1},
      {...regular,special:false}
    ],rand);
  });

  let menus=[[]];
  for (const pair of pairs) menus = menus.flatMap(menu=>pair.map(card=>[...menu,card]));
  const fresh = level===1 ? 1 : 2;
  const stats=menus.map(bill);
  const variety=Math.min(level+1,Math.max(...stats.filter(s=>s.local>=fresh).map(s=>s.tools)));
  const viable = stats.filter(s=>s.local>=fresh && s.tools>=variety);
  // A feasible menu fixes both caps. Tighten the caps at higher levels but
  // retain more than one good solution when there is a genuine trade-off.
  const candidate = shuffle(viable,rand).sort((a,b)=>a.cost+a.prep-b.cost-b.prep)[0];
  const budget=candidate.cost+3-level, time=candidate.prep+Number(level===1);
  const plan={pairs,season,budget,time,variety,fresh};
  const legal=menus.filter(cards=>meets(plan,cards));
  const minimum=Math.min(...legal.map(cards=>bill(cards).cost));
  return {...plan,legal,minimum};
}

// Preserve as much of the player's selection as possible, even if several
// choices must be corrected to leave room for the last course.
export function menuAdvice(plan, chosen) {
  let nearest, distance=Infinity;
  for (const option of plan.legal) {
    if (bill(option).cost!==plan.minimum) continue;
    const edits=option.filter((card,i)=>chosen[i] && chosen[i]!==card).length;
    if (edits<distance) {
      nearest=option;
      distance=edits;
    }
  }
  for (const replacing of [true,false]) {
    const row=nearest.findIndex((card,i)=>Boolean(chosen[i])===replacing && chosen[i]!==card);
    if (row>=0) return {row, card:nearest[row], replacing};
  }
  return null;
}
