import {seats} from './cabin.js';

// The kiosk prints a preference. Spread a group boarding the same departure
// over both sides and 14 rows without locking seats or sending a new packet.
// Someone offline retains the original layout. Reprinting stays deterministic.
export function kioskSeat(slot, window, traveller) {
  let offset=0;
  if(traveller!=null) {
    const key=String(traveller);
    for(let i=0;i<key.length;i++)offset=(offset*31+key.charCodeAt(i))%28;
  }
  const row=8+(Math.abs(slot%14)+offset%14)%14;
  const right=offset>=14;
  return row+(window?(right?'F':'A'):(right?'D':'C'));
}

const kind=letter=>letter==='A'||letter==='F'?'window':
  letter==='C'||letter==='D'?'aisle':'middle';

// Only for a standing passenger at departure. An explicit seat choice wins.
// A replacement keeps the printed class and prefers the same kind of seat,
// then the nearest row, then the original side. Use the existing conflict
// resolver if another passenger moves while the aircraft is pushing back.
export function settleTicket(plan,label) {
  if(!plan||plan.mine||!label)return;
  const requested=seats.find(seat=>seat.label===label);
  if(!requested)return;
  plan.refresh();
  if(!plan.busy(requested))return plan.choose(requested)?requested:undefined;
  let best, distance=Infinity;
  for(const seat of seats) {
    if(seat.cls!==requested.cls||plan.busy(seat))continue;
    const d=(kind(seat.letter)===kind(requested.letter)?0:seats.length)
      +Math.abs(seat.row-requested.row)*2+(seat.side===requested.side?0:1);
    if(d<distance){best=seat;distance=d;}
  }
  if(best&&plan.choose(best))return best;
}
