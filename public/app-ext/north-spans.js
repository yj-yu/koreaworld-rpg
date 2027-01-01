// The river crossings share a crown from bank to bank. Span is half
// the length on the game grid. Lip heights meet the four existing kerbs.
// The rises are estimates from river photographs. Edge is the distance
// to the outer footway. The mapped lane widths stay in the road records.
export const spans={
  taedongSpan:{span:315.72,west:8.83,east:10.49,rise:1.04,edge:6.08,kerb:[.09,-.08,.05,.02]},
  kilju:{road:0,apron:2.8,span:20.59,west:146.756,east:147.085,rise:.181,edge:7.85,kerb:[-.038,-.063,-.012,-.009]},
  okryuSpan:{span:364.57,west:12.06,east:12.82,rise:1.12,edge:14.35,kerb:[.03,.23,-.24,.25]}
};
const clamp=t=>Math.max(0,Math.min(1,t));
export function roadway(q,u) {
  const t=clamp((u/q.span+1)*.5);
  return q.west+(q.east-q.west)*t+4*q.rise*t*(1-t);
}
export function footway(q,u,side) {
  const h=q.kerb[(u>0?2:0)+(side>0?1:0)];
  return roadway(q,u)+.09+(h-.09)*clamp((Math.abs(u)-q.span+7)/7);
}

export function nearSpan(sites) {
  const catalog=sites.filter(p=>spans[p.key]).map(p=>{
    const a=p.angle*Math.PI/180;
    return {...spans[p.key],x:p.x,z:p.z,c:Math.cos(a),s:Math.sin(a)};
  });
  return (tx,tz)=>catalog.find(q=>Math.abs(tx*500+250-q.x)<710 && Math.abs(tz*500+250-q.z)<415);
}

// Workers present the same sampled axis for roads, collision and the
// two walking strips. The piers are part of the bridge models.
export function span(q,P,ys,r,ends,ribbon,stone) {
  if(!q?.span || r.c!==(q.road??1))return;
  const {x,z,c,s,edge}=q, hw=r.w*.5, width=edge-hw;
  if(width<1 || width>4.6)return;
  const u=P.map(([a,b])=>(a-x)*c+(b-z)*s);
  if(P.some(([a,b],i)=>Math.abs((b-z)*c-(a-x)*s)>2.7 || Math.abs(u[i])>q.span+.25))return;
  if(q.apron && Math.abs(u[0]-u.at(-1))<2*q.span-.25)return;
  r.piers=true;
  for(let i=0;i<P.length;i++)ys[i]=roadway(q,u[i]);
  // Two mapped ways meet in mid-stream. Overlap the end caps here
  // just as we do for a continuation across tile boundaries.
  if(Math.abs(u[0])<q.span-.3)ends[0][0]=true;
  if(Math.abs(u.at(-1))<q.span-.3)ends[1][0]=true;
  // The normal of the next way can differ at a map joint. Continue
  // the footway slightly past it to cover the outside corner.
  const path=P.slice();
  for(const k of [0,P.length-1]) {
    if(Math.abs(u[k])>=q.span-.3)continue;
    const [a,b]=P[k], [h,j]=P[k===0?1:k-1];
    const d=.31/Math.hypot(a-h,b-j);
    path[k]=[a+(a-h)*d,b+(b-j)*d];
    u[k]+=k===0?-.31:.31;
  }
  // The extra pavement carries the south path clear of the last
  // sloping terrain cell. Keep both lane ends on the mapped nodes.
  if(q.apron){
    const d=q.span+q.apron,p=[x-c*d,z-s*d];
    if(u[0]<0){path.unshift(p);u.unshift(-d);}
    else {path.push(p);u.push(-d);}
  }
  for(const side of [-1,1]) {
    const top=u.map(d=>footway(q,d,side));
    ribbon(path,width,top,stone,1,0,(hw+width*.5)*side,side);
  }
}
