import { mud } from './north-paddy-enamel.js';

// The entrance is off the 3.2 m track. Two worn bands turn ninety
// degrees before the furrows, following the ground on the inside bend.
export function furrows(k,ground){
  let seed=329;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)*2**-32);
  const {PI,sin,cos}=Math;
  const mark=(u,v,h=0)=>[u,ground(u,v)+h,v];
  function step(t){
    const a=t<30.5?0:Math.min(PI/2,(t-30.5)/12);
    const u=t<30.5?t-42.5:12*sin(a)-12;
    const v=t<30.5?-18:Math.max(-6,-6+t-30.5-6*PI)-12*cos(a);
    return {u,v,p:(d,b,h)=>mark(u+b*cos(a)-d*sin(a),v+b*sin(a)+d*cos(a),h)};
  }
  function row(i){
    const {p}=step(i);
    const wander=.093*sin(.41*i)+.047*sin(i*1.67);
    const end=i===58,join=i===0;
    const heights=[.008,.037,.033,.044,.042,.036,.034,.008];
    return [-1.438,-1.138,-.686,-.33,.335,.683,1.138,1.432].map((d,j)=>{
      const side=!j||j===7,field=j===3||j===4;
      const w=(side?.407:field?.24:.124)*(rnd()-.5);
      const drift=end?[-.04,.298,.254,.009,-.089,.269,.336,-.05][j]:join?rnd()*.36:side?rnd()*.51-.22:rnd()*.16;
      return p(wander+d+w,drift,end?.007:heights[j]);
    });
  }
  const coats=[0xb5a266,0x816146,0xa78959,0x9c9558,0x9c8555,0x845f40,0xb7a168];
  let old=row(0);
  for(let i=1;i<=58;i++){
    const next=row(i);
    for(let j=0;j<7;j++){
      const col=i>45&&j>=2&&j<=4?0x917655:coats[j];
      const worn=i===58?[392,35,49,25]:j===0?[392,3,49,25]:j===6?[441,3,-49,25]:mud;
      k.face(old[j],old[j+1],next[j+1],next[j],col,worn,.78+rnd()*.21);
    }
    old=next;
  }
  // Each pair of tread marks is about one blade pitch apart.
  for(let i=0;i<89;i++){
    const t=2+i*.573,{p}=step(t);
    for(const s of [-1,1]){
      const d=.915*s+.093*sin(.41*t)+.024*(rnd()-.5);
      k.face(p(d-.19,-.037,.05),p(d+.19,-.039,.05),p(d+.18,.043,.05),p(d-.174,.051,.05),
        rnd()<.67?0x614931:0x967650);
    }
  }
  // The upper surface breaks into irregular wet clods under the tines.
  for(let i=0;i<64;i++){
    const x=rnd()*2.67-1.337,y=-2.309-rnd()*3.58,r=.045+rnd()*.098;
    const m=mark(x,y,.054+rnd()*.096),col=i%3?0x745438:0x987653;
    const a=mark(x-r,y-r,.023),b=mark(x-r*.76,y+r,.023);
    const c=mark(x+r*1.29,y+r,.023),d=mark(x+r,y-r,.023);
    k.face(a,b,m,null,col);k.face(b,c,m,null,col);
    k.face(c,d,m,null,col);k.face(d,a,m,null,col);
  }
  // Thin blades break up the transition into the field. Leave both
  // wheel lines and the freshly combed earth free of grass.
  for(let i=0;i<71;i++){
    const t=1.1+49*rnd(),{p}=step(t),s=i%2?1:-1;
    const d=i%6?1.43*s+s*.428*(rnd()-.3):.151*s;
    const [u,y,v]=p(d,0,.015);
    for(let j=0;j<4;j++){
      const w=.013+.035*rnd(),h=.061+rnd()*.191;
      const dx=(rnd()-.5)*.49,dz=(rnd()-.5)*.36;
      const a=[u+.36*dx+w,y,v+.35*dz],b=[u+.36*dx-w,y,v+.35*dz-w],c=[u+dx,y+h,v+dz];
      const col=[0x8e8c43,0xacaa51,0x7d843b,0xc1ad5b][(i+j)%4];
      k.face(a,b,c,null,col,null,.62);k.face(b,a,c,null,col,null,.62);
    }
  }
}
