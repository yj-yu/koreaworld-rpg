import {seats} from './cabin.js';

// The three classes have different row widths. Find a row without
// keeping another index alongside the cabin geometry.
export function rowStart(row) {
  let lo=0,hi=seats.length;
  while(lo<hi){
    const mid=(lo+hi)>>>1;
    if(seats[mid].row<row)lo=mid+1;
    else hi=mid;
  }
  return lo;
}

// Compare the full string so malformed tickets cannot select another seat.
export function seatByLabel(label) {
  if(typeof label!=='string'||label.length<2||label.length>3)return;
  const row=parseInt(label,10)-1;
  for(let i=rowStart(row);i<seats.length&&seats[i].row===row;i++){
    if(seats[i].label===label)return seats[i];
  }
}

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

// An occupied seat gets the same replacement whether the other passenger's
// bid arrives before or after pushback. Read only the current snapshot.
export function replacementSeat(plan,requested) {
  // The mirror seat is the best possible alternative. Try it before
  // ranking other rows when only a pair of passengers chose the same seat.
  const index=seats.indexOf(requested);
  const opposite=seats[index+requested.side*requested.cls.seats.length];
  if(!plan.busy(opposite))return opposite;
  const preferred=kind(requested.letter);
  let best, distance=Infinity;
  for(const seat of seats) {
    if(seat.cls!==requested.cls||plan.busy(seat))continue;
    const d=(kind(seat.letter)===preferred?0:seats.length)
      +Math.abs(seat.row-requested.row)*2+(seat.side===requested.side?0:1);
    if(d<distance){best=seat;distance=d;}
  }
  return best;
}

// Only for a standing passenger at departure. An explicit seat choice wins.
export function settleTicket(plan,label) {
  if(!plan||plan.mine||!label)return;
  return plan.assignTicket(seatByLabel(label));
}
