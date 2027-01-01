import {mix} from './seedlings.js';
import {gate} from './picking.js';

// Split nine harvest bundles among three neighbours. Each household needs
// three bundles, a target weight and at least one of its preferred crop.
// Packing multiple trips together costs one handling token per extra trip.
export const destinations=[
  ['마을 공부방','Neighbourhood classroom'],
  ['작은 도서관','Community library'],
  ['동네 사랑방','Meeting room'],
  ['주민 밥상','Community table'],
  ['골목 책방','Corner bookshop'],
  ['공방 쉼터','Workshop lounge'],
  ['공원 안내소','Park information desk'],
];
export function parcels(rand,plots,route) {
  const items=[];
  let trip=1;
  for (const i of route) {
    if (i===gate) trip++;
    else items.push({...plots[i],trip});
  }
  const shuffled=mix(items,rand);
  const recipients=mix(destinations,rand).slice(0,3).map((name,i)=>{
    const row=shuffled.slice(3*i,3*i+3);
    return {name,weight:row.reduce((n,item)=>n+item.weight,0),favourite:row[0].crop};
  });
  const puzzle={items,recipients};
  return {...puzzle,...solveParcels(puzzle)};
}

export function checkParcel(recipient,items) {
  const weight=items.reduce((n,item)=>n+item.weight,0);
  const included=items.some(item=>item.crop===recipient.favourite);
  const cost=Math.max(0,new Set(items.map(item=>item.trip)).size-1);
  const full=items.length===3;
  return {weight,included,cost,full,ok:full && included && weight===recipient.weight};
}

export function delivery(puzzle,assignment) {
  const boxes=puzzle.recipients.map((recipient,i)=>{
    const contents=puzzle.items.filter((_,j)=>assignment[j]===i);
    return {...checkParcel(recipient,contents),contents};
  });
  const complete=boxes.every(box=>box.ok);
  const cost=boxes.reduce((n,box)=>n+box.cost,0);
  return {boxes,complete,cost};
}

export function solveParcels(puzzle) {
  let best=Infinity;
  const bins=[[],[],[]], path=[], solutions=[];
  function visit() {
    const item=puzzle.items[path.length];
    if (!item) {
      const outcome=delivery(puzzle,path);
      if (!outcome.complete || outcome.cost>best) return;
      if (outcome.cost<best) solutions.length=0;
      best=outcome.cost;
      solutions.push(path.slice());
      return;
    }
    for (const [i,bin] of bins.entries()) {
      if (bin.length===3) continue;
      bin.push(item);
      const result=checkParcel(puzzle.recipients[i],bin);
      if (result.ok || (!result.full && result.weight<puzzle.recipients[i].weight)) {
        path.push(i);
        visit();
        path.pop();
      }
      bin.pop();
    }
  }
  visit();
  return {best,solutions};
}

export function basketHint(game,assignment) {
  const choice=game.solutions.find(solution=>assignment.every((bin,i)=>solution[i]===bin));
  if (!choice) return 'undo';
  return choice[assignment.length];
}
