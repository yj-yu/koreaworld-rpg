import {footprint,plotHeight} from './north-display-kit.js';
import {stairs,landing,foot,wing} from './north-mart-form.js';

// The apron falls by two metres to the west. Sample the two ends
// and split each run into panels, keeping the last riser low even
// where the grade changes between the stamped terrain vertices.
export function street(site,tile,hits){
  const {x,y,z,angle}=site,t=angle*Math.PI/180,c=Math.cos(t),s=Math.sin(t);
  const read=plotHeight(294,-520,tile);
  const ground=(u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y;
  const panels=[];
  for(const [a,b,n]of stairs){
    const count=Math.ceil((b-a)/4.5);
    const edge=i=>a+(b-a)*i/count;
    for(let j=0;j<count;j++){
      const l=edge(j),r=edge(j+1);
      panels.push({l,r,n,h:ground(l,foot),k:ground(r,foot)});
    }
  }
  const contact=list=>(u,v,w,d,lo,hi,turn=0)=>{
    const at={x:x+c*u-s*v,z:z+s*u+c*v,angle:angle+turn,y:y+lo};
    list.push(footprint(at,w/2,-d/2,d/2,hi-lo));
  };
  function floor(u,v){
    if(v< -24||v>=foot||Math.abs(u)>55.85)return;
    if(v<0&&Math.abs(u)>16)return;
    if(v<=landing)return v>.268&&stairs.some(([x])=>Math.abs(u-x)<.159) ? .115 : .016;
    const p=panels.find(t=>u>=t.l&&u<=t.r);
    if(!p)return;
    const {l,r,n,h,k}=p,a=(v-landing)/(foot-landing),b=h+(k-h)*(u-l)/(r-l);
    if(stairs.some(([x])=>Math.abs(u-x)<.159)||u>55.69)return .115+a*b;
    return .016+Math.min(n-1,Math.floor(n*a))*b/n;
  }
  return {ground,panels,stop:contact(hits),floor,contacts:list=>({ground,stop:contact(list)}),deck(enabled){
    return {...footprint(site,wing,-24.01,foot,4.4),floor(X,Z){
      if(!enabled())return;
      const h=floor(c*(X-x)+s*(Z-z),c*(Z-z)-s*(X-x));
      if(h!=null)return h+y;
    }};
  }};
}

export function* apron({box,face},{panels,ground,stop}){
  const rock=0xac9f92;
  box(0,-1.494,1.247,111.7,3.02,2.27,0xc4b8ad);
  for(const [j,{l,r,n,h,k}]of panels.entries()){
    for(let i=0;i<n;i++){
      const edge=u=>landing+(foot-landing)*u/n;
      const a=edge(i),b=edge(i+1);
      const A=.016+i*h/n,B=.016+i*k/n;
      const color=[0xcdc5bc,0xd3c9bf,0xd1c8bc,0xc8beb4][(i*3+j*7)%4];
      face([l,A,b],[r,B,b],[r,B,a],[l,A,a],color);
      const extra=i===n-1?.174:0;
      face([l,A+h/n-extra,b],[r,B+k/n-extra,b],[r,B,b],[l,A,b],rock,null,.68);
      face([l,A-.037,b+.006],[r,B-.037,b+.006],[r,B,b+.006],[l,A,b+.006],0xe1d9cd);
      if(i>0)face([l,A+.004,b],[l+.017,A+.004,b],[l+.017,A+.004,a],[l,A+.004,a],rock);
    }
    if(j%3===1)yield;
  }
  for(const x of [...stairs.map(([l])=>l),55.85]){
    const h=ground(x,foot)+.115,l=x-.159,r=x+.159;
    face([l,h,foot],[r,h,foot],[r,.115,landing],[l,.115,landing],0xede3d4);
    face([l,-3,foot],[r,-3,foot],[r,h,foot],[l,h,foot],rock);
    for(const u of [l,r])face([u,-3,foot],[u,h,foot],[u,.115,landing],[u,-3,landing],rock);
    box(x,.067,1.327,.317,.096,2.116,0xede3d4);
  }
  for(const s of [-1,1]){
    const u=s*55.85;
    box(u,.332,1.396,.318,.659,2.653,rock);
    box(u,.704,1.396,.39,.079,2.722,0xebe3d6);
    stop(u,1.396,.318,2.653,-3,.749);
  }
}
