// Field coordinates [u towards centre, v towards first, metres up].
// A fixed time step is shared by the scorekeeper and every viewing client.
import { BAGS, FIELD, MOUND } from '../baseball.js';
export { BAGS, FIELD, MOUND };
export const clamp = (x, a=0, b=1) => Math.max(a, Math.min(b,x));
export const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
export const lerp = (a,b,f) => a.map((x,i) => x+(b[i]-x)*clamp(f));
export const stride = 3.95;
const dt = 1/60, radius = .037;
const cross = (a,b) => a[0]*b[1]-a[1]*b[0];
const minus = (a,b) => [a[0]-b[0],a[1]-b[1]];
export const dirt = (u,v,dome) => (dome ? .254 : .251)*clamp((2.74-Math.hypot(u-MOUND-(dome?.46:0),v))/(dome?2.1:1.9));

// Each wall is the actual render segment, including Daegu's straight
// panels and the tall right field section in Daejeon. Test the swept ball.
export function wallCrossing(a,b,walls) {
  const step=minus(b,a);
  for(const [p,q,height] of walls){
    const line=minus(q,p), det=cross(step,line);
    if(Math.abs(det)<1e-9)continue;
    const d=minus(p,a), t=cross(d,line)/det;
    if(t<0||t>1)continue;
    const i=cross(d,step)/det;
    if(i < -1e-7 || i > 1.0000001)continue;
    const len=Math.hypot(...line);
    return { point:lerp(a,b,t), normal:[line[1]/len,-line[0]/len], height };
  }
}

// Intercept only when the glove can actually reach the ball. Chase times,
// surface restitution and air drag are estimates, not player statistics.
export function trace(park, velocity, height=.87,excluded=0) {
  let [du,dv,dy]=velocity, p=[0,0,height], ground=false, wall=false;
  const foul=Math.abs(dv)>du, path=[p];
  let bounce=Infinity;
  let i=0, glove=-1, caught=false, homeRun=false;
  for(i=1;i<=660;i++) {
    const drag=1-.004*Math.hypot(du,dv,dy)*dt;
    du*=drag;dv*=drag;dy=dy*drag-9.81*dt;
    let q=[p[0]+dt*du,p[1]+dt*dv,p[2]+dt*dy];
    if(!foul&&!wall&&q[0]>48){
      const impact=wallCrossing(p,q,park.walls);
      if(impact){
        const {point,normal:[nu,nv]}=impact;
        if(!ground && point[2]-radius>impact.height)homeRun=true;
        else {
          const dot=du*nu+dv*nv;
          du=(du-2*dot*nu)*.39;dv=(dv-2*dot*nv)*.39;dy*=.52;
          q=point;wall=true;bounce=Math.min(bounce,i*dt);
        }
      }
    }
    const floor=radius+dirt(q[0],q[1],park.dome);
    if(q[2]<=floor) {
      q[2]=floor;bounce=Math.min(bounce,i*dt);
      if(dy<0)dy=dy< -1 ? -dy*.37 : 0;
      const slow=ground?Math.max(0,1-4.2*dt/Math.max(.01,Math.hypot(du,dv))):.74;
      du*=slow;dv*=slow;ground=true;
    }
    path.push(q);p=q;
    if(foul && (ground||i*dt>=1.05))break;
    if(homeRun)break;
    if(foul||p[2]>2.45||i<16)continue;
    let best=Infinity;
    FIELD.forEach((a,j)=>{
      if(excluded&(1<<j))return;
      const d=distance(a,p);
      if(d<best && d<=.76+Math.max(0,i*dt-.45)*(j<2?4.4:j<6?5.2:6.3)) {
        glove=j;best=d;
      }
    });
    if(glove!==-1){ caught=!ground&&!wall; break; }
  }
  const pickup=(path.length-1)*dt;
  const ball=t=>{
    const k=clamp(t/dt,0,path.length-1), n=Math.floor(k);
    const xyz=lerp(path[n],path[n+1]||path[n],k-n);
    if(homeRun && t>pickup){
      const more=clamp(t-pickup,0,.39);
      xyz[0]+=more*du;xyz[1]+=more*dv;xyz[2]+=more*(dy-4.9*more);
    }
    return xyz;
  };
  if(foul || homeRun)return {ball,pickup,wall,glove:-1,kind:foul?'foul':'homer',bases:foul?0:4};
  if(glove<0)glove=FIELD.reduce((best,a,j)=>distance(a,p)<distance(FIELD[best],p)?j:best,0);
  const raw=ball;
  return possession(park,{raw,bounce,wall},glove,pickup);
}
export function possession(park,{raw:ball,bounce,wall},glove,pickup) {
  const p=ball(pickup),caught=pickup<bounce;
  // Run through first on a grounder. On a ball to the gap the outfield
  // throws ahead of the batter. Never count a throw after the runner as an out.
  const release=pickup+(caught?.64:.43);
  const arrives=i=>release+distance(p,BAGS[i])/33;
  const out=caught||arrives(1)<stride;
  const bases=out?0:arrives(3)>stride*3+.3?3:arrives(2)>stride*2-.25?2:1;
  const bag=caught?0:Math.min(3,bases+1), receiver=bag===0?0:bag===1?(glove===2?0:2):bag===2?(glove===3?4:3):(glove===5?4:5);
  const target=caught?FIELD[0]:BAGS[bag];
  const arrival=release+Math.max(.2,distance(p,target)/33);
  const to=[...target,1.12+dirt(...target,park.dome)];
  const flight=t=>{
    if(t<pickup)return ball(t);
    const hand=[p[0],p[1],1.48];
    if(t<release)return lerp(p,hand,(t-pickup)/(release-pickup));
    const f=clamp((t-release)/(arrival-release)), q=lerp(hand,to,f);
    q[2]+=4.9*(arrival-release)**2*f*(1-f);
    return q;
  };
  return {raw:ball,bounce,ball:flight,pickup,release,arrival,glove,receiver,target,point:p,wall,bases,
    kind:caught?'fly':out?'ground':['','single','double','triple'][bases]};
}

// Bag numbers run 1..4 with 4 for home. A covering infielder has to
// arrive too, even when a hard grounder gets to the glove very early.
export function relay(field,bags) {
  let point=field.point,from=field.glove,time=field.pickup;
  const legs=[];
  function toss(receiver,target,bag){
    const span=distance(point,target);
    const transfer=legs.length?(legs[0].bag?.38:.58):field.kind==='fly'?.78:field.steal?.7:.43;
    const release=Math.max(time+transfer,!legs.length&&field.sendAt||0);
    const arrival=Math.max(release+Math.max(.14,span/33),.18+distance(FIELD[receiver],target)/7.8);
    legs.push({from,point,time,receiver,target,release,arrival,bag});
    time=arrival;point=[...target,1.12];from=receiver;
  }
  for(const bag of bags){
    const target=BAGS[bag%4];
    // On a deep drive the middle infielder meets the outfielder's throw
    // part way in. Bag zero is the cut-off, never an out at a base.
    if(from>=6&&distance(point,target)>80){
      const cut=point[1]>0?3:4;
      toss(cut,lerp(target,point,.52),0);
    }
    const receiver=bag===4?(from===1?0:1):bag===1?(from===2||field.glove===2?0:2):bag===2?
      (from===3||from!==4&&point[1]>0?4:3):(from===5?4:5);
    toss(receiver,target,bag);
  }
  const ball=t=>{
    if(t<field.pickup)return field.ball(t);
    const leg=legs.find(l=>t<l.arrival)||legs[legs.length-1];
    const {point,time,target,release,arrival}=leg, hand=[point[0],point[1],1.48];
    if(t<release)return lerp(point,hand,(t-time)/(release-time));
    const f=clamp((t-release)/(arrival-release)),q=lerp(hand,[...target,1.12],f);
    q[2]+=4.9*(arrival-release)**2*f*(1-f);
    return q;
  };
  const {target,receiver,arrival}=legs[legs.length-1];
  return {...field,legs,release:legs[0].release,arrival,target,receiver,ball};
}

export function defense(i,play,t) {
  const a=FIELD[i], d=play.field;
  if(play.position?.[i])return play.position[i];
  if(!d || d.glove<0 || t<=0&&!play.pick)return a;
  const taking=i===d.glove;
  const cover=d.legs?.find(l=>i===l.receiver) || (i===d.receiver?d:null);
  if(!taking&&!cover){
    // Back up a throw or shade towards the batted ball.
    const shade=i>=6?12:i>=2?4:1.5;
    return lerp(a,d.point,Math.min(.31,shade/Math.max(1,distance(a,d.point)))*
      clamp((t-.35)/1.9)*(1-clamp((t-d.arrival)/2)));
  }
  const b=taking?d.point:cover.target;
  const stop=taking?d.pickup:cover.arrival;
  const start=play.pick?-.7:.18;
  const f=clamp((t-start)/Math.max(.04,stop-start));
  return lerp(a,b,f*(1-clamp((t-d.arrival-.25)/Math.max(.6,distance(a,b)/7))));
}
