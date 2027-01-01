// Juso TL_SPRD_MANAGE has a 22 m centreline in Suwoncheon itself.
// Fit just this span to the west bank, retaining both ends. No NGII
// A2 coverage here. Positions, access class and widths are estimates.
export function fitHwahongmun(slots){
  const west=slots.get('6,61')?.roads,east=slots.get('7,61')?.roads;
  if(!west||!east)return false;
  const matches=(p,q)=>p.length===q.length&&q.every((x,i)=>p[i]===x);
  const bank=west.find(r=>r.c===2&&r.w10===220&&matches(r.pts,[3494.9,30984.7,3499.5,30890.2]));
  const deck=west.find(r=>matches(r.pts,[3479.5,30949.5,3485.6,30949.8,3485.5,30954.4,3514,30954.1]));
  const lane=west.find(r=>matches(r.pts.slice(-4),[3479.4,30939,3479.5,30949.5]));
  const exit=east.find(r=>matches(r.pts.slice(0,4),[3514,30954.1,3517.1,30959.3]));
  if(!bank||!lane||!deck||!exit||[bank,lane,deck,exit].some(r=>r.fl))return false;
  bank.c=4;bank.w10=56;
  bank.pts=[3494.9,30984.7,3484.4,30976.2,3476,30970.6,3470.5,30964.3,
    3469.2,30956.4,3469.2,30938.7,3472.2,30920.6,3478.5,30907.8,3499.5,30890.2];
  lane.pts.splice(-4,4,3469.2,30938.7);
  deck.c=6;deck.w10=16;
  deck.pts=[3469.2,30956.4,3513,30956.4,3517.1,30959.3];
  exit.pts.splice(0,2);
  return true;
}
