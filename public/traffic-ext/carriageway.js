// RPL1 on directed motorways, two bits per end. A lone lane has
// 1 m more shoulder, so 7.8 m becomes 5.4 m instead of 4.4 m.
const reduction=[0,3.4,6.8,2.4];

// Share the longitudinal profile between the worker and the traffic graph.
// Only the wider side of a connection changes. Keep the derivative zero
// at both ends even when two transitions share one short section.
export function taperLoss(code,length) {
  const start=reduction[code&3],end=reduction[code>>2];
  const reach=Math.min(18,length/(start+end));
  function ease(d,w) {
    if(!w)return 0;
    const t=Math.max(0,1-d/(reach*w));
    return w*t*t*(3-2*t);
  }
  return s=>ease(s,start)+ease(length-s,end);
}

export function motorwayBounds(e,code) {
  // Never infer a second lane from the shoulder or from another deck.
  e.krLanes=Math.max(1,Math.round((e.w-1)/3.4));
  e.cr=e.cl=e.w/2;
  if(!code)return;
  const loss=taperLoss(code,e.L),n=Math.ceil(e.L/3);
  const side=new Float32Array(n+1);
  for(let i=0;i<=n;i++)side[i]=(e.w-loss(i*e.L/n))/2;
  e.crA=e.clA=side;
  e.fitted=1;
}
