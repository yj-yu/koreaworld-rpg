// A pair of unnamed visitors play catch beside the steps. A free
// throw and the two short catch motions share position and velocity
// at both contacts. Times in seconds, heights above the dirt yard.
export const ends=[[1.319,9.723],[5.554,12.096]];
const [a,b]=ends,span=Math.hypot(b[0]-a[0],b[1]-a[1]);
const run=.894,control=.122,hold=1.398;
export const half=run+hold;
const lift=9.81*run*.5,reach=.454,high=.984,pace=(span-2*reach)/run;
const hand=f=>f*f*(3-2*f);
const clamp=x=>Math.max(0,Math.min(1,x));
export const bearing=Math.atan2(b[0]-a[0],b[1]-a[1]);

export function pass(t,o){
  t=(t%(half*2)+half*2)%(half*2);
  const from=t<half?0:1,time=t-from*half;
  const air=time<run;
  let along,y,rate;
  if(air){
    along=reach+pace*time;
    y=high+time*(lift-4.905*time);
    rate=pace;
  }else{
    const soon=Math.min(time-run,half-time);
    const f=clamp(soon/control),s=f*(2-f)*control*.5;
    along=span-reach+pace*s;
    y=high-lift*s;
    rate=pace*(1-f)*(time<run+hold/2?1:-1);
  }
  o.flight=air;o.from=from;o.time=time;
  o.d=from?span-along:along;
  o.x=a[0]+(b[0]-a[0])*o.d/span;
  o.z=a[1]+(b[1]-a[1])*o.d/span;
  o.y=y;o.rate=from?-rate:rate;
  return o;
}

export function pose(o,index,p){
  const tossing=o.from===index;
  const d=index?span-o.d:o.d;
  const interval=tossing?o.time:run-o.time;
  // Hands stay under the ball while it is held. After release, the
  // elbows relax and the palms turn up again for the next catch.
  const contact=!o.flight&&!tossing;
  const ease=contact?0:hand(clamp(interval/(tossing?.423:.348)));
  const ready=1-ease;
  p.z=contact?d-.054:.4-.184*ease;
  p.y=contact?o.y-.053:.931-.167*ease;
  p.width=.123+.114*ease;
  const low=contact?clamp((.856-o.y)/.134):0;
  p.dip=low*.082+.032*ready;
  p.tilt=.087+low*.16+.052*ready;
  p.look=Math.atan2(o.y-(1.157-p.dip),Math.max(.34,d));
  return p;
}
