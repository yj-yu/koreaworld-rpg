// The white and pied flock below the straw stack is a local detail.
// Neck lengths and the timing of the feeding bouts are estimates.
import {workshop} from './north-display-kit.js';
import {skinned} from './north-pedestrian.js';
import {rod} from './north-moorings.js';

const {PI,cos,sin,floor,asin,min,max}=Math;
const tau=2*PI,degree=PI/180,sides=[-1,1];
const cream=0xfbf8ee,white=0xfffdf7,dove=0x928e88,smoke=0x686569;
const web=0xd86b3e,bill=0xfd933b,tip=0xffbd76,rust=0xbe5426;
const gold=0xf4bb62,pupil=0x161717;

// Long axes point down the body from tail to bill, or up the neck.
// One colour on the breast and another on the mantle.
function sweep(kit,rows,n,axis=0){
  const j=(axis+1)%3,k=(axis+2)%3;
  let prev;
  for(const [i,[x,y,z,r,h,color,coat]]of rows.entries()){
    const next=[];
    for(let l=0;l<n;l++){
      const t=l*tau/n,p=[x,y,z];
      p[j]+=r*cos(t);p[k]+=h*sin(t);
      next.push(p);
    }
    for(let l=0;l<n;l++){
      const q=(l+1)%n;
      const upper=axis?sin((l+.5)*tau/n)<-.26:cos((l+.5)*tau/n)>.03;
      const hue=coat&&upper?coat:color;
      if(prev&&axis===0&&(n===6||n===9)){
        kit.face(prev[l],prev[q],next[q],null,hue,null,.903);
        kit.face(prev[l],next[q],next[l],null,hue,null,.941);
      }else if(prev)kit.face(prev[l],prev[q],next[q],next[l],hue,null,.903);
      else kit.face([x,y,z],next[q],next[l],null,hue);
      if(i+1===rows.length)kit.face([x,y,z],next[l],next[q],null,hue);
    }
    prev=next;
  }
}

const hip=-.041,root=.251,front=.144,breast=.356,span=.169;
function tail(kit,pied){
  const grey=pied?dove:cream,pin=pied?smoke:0xe0ded7;
  sweep(kit,[
    [-.393,.338,0,.017,.026,white],
    [-.304,.315,0,.068,.091,white,pin],
    [-.197,.278,0,.124,.141,cream,grey],
    [-.048,.274,0,.146,.149,cream,grey],
    [.082,.287,0,.127,.118,white,grey],
    [.16,.314,0,.077,.077,cream],
    [.188,.331,0,.031,.034,cream]
  ],9);
  for(const d of sides){
    sweep(kit,[
      [-.359,.334,.064*d,.014,.011,pin],
      [-.22,.323,.113*d,.052,.026,pin],
      [-.091,.336,.13*d,.069,.03,grey],
      [.053,.362,.085*d,.031,.026,cream,grey]
    ],6);
    for(let i=0;i<4;i++){
      const u=-.29+i*.041,k=.12+i*.013,h=.313-.003*i;
      const a=[u,h,k*d],b=[u+.067,h-.02,(k+.022)*d],c=[u+.145,h+.035,(k+.025)*d];
      const e=[u+.094,h+.049,(k+.016)*d],hue=i===0?pin:grey;
      kit.face(a,b,c,null,hue,null,.65);
      kit.face(a,c,e,null,hue,null,.82);
    }
  }
}

function feet(kit,part){
  for(const d of sides){
    part(d<0?'left':'right',0,0);
    const z=.063*d,k=-.061+.044*d;
    rod(kit,[k,.018,z],[k-.031,.099,z],.011,web);
    rod(kit,[k-.032,.094,z],[k+.026,.223,z*.94],.017,rust);
    for(const i of sides){
      const a=[k-.023,.026,z],b=[k+.112,.011,z],c=[k+.081,.008,z+.061*i];
      kit.face(a,b,c,null,web);
      kit.face(a,c,[k+.012,.013,z+.018*i],null,rust);
    }
  }
}

function neck(kit,pied,upper){
  const grey=pied?dove:cream;
  sweep(kit,[
    [front,breast-.035,0,.026,.031,cream],
    [front,breast+.019,0,upper?.044:.061,upper?.044:.067,white,grey],
    [front,breast+.121,0,.035,.036,cream,grey],
    [front,breast+span,0,.042,.043,cream,grey],
    [front,breast+span+.031,0,.023,.019,white,grey]
  ],7,1);
}

function head(kit,pied){
  const grey=pied?smoke:cream;
  sweep(kit,[
    [-.043,.016,0,.024,.027,cream],
    [-.021,.013,0,.046,.044,white,grey],
    [.03,.007,0,.056,.05,cream,grey],
    [.066,.009,0,.04,.039,cream,grey],
    [.085,.002,0,.022,.028,white]
  ],8);
  sweep(kit,[
    [.06,-.009,0,.025,.033,rust],
    [.086,-.016,0,.023,.031,bill],
    [.143,-.032,0,.014,.024,rust,bill],
    [.168,-.04,0,.01,.017,tip]
  ],6);
  for(const d of sides){
    const dot=(x,y,z,w,r,col)=>kit.front(x,y,z*d,w,r,col);
    dot(.038,.018,.05,.023,.019,gold);
    dot(.038,.018,.052,.016,.015,pupil);
    dot(.04,.021,.053,.004,.004,cream);
    dot(.098,-.009,.03,.012,.005,rust);
  }
}

const flock=[
  [-45.46,-3.94,37,true],[-44.31,-3.53,28,false],
  [-43.43,-2.94,79,true],[-44.58,-2.12,163,false],
  [-42.309,-3.226,63,false],[-41.51,-3.21,137,true],
  [-40.09,-4.37,111,false],[-38.84,-3.397,-16,true],
  [-42.14,-1.757,166,false]
];
export function* geese(T,ground,map){
  const kit=workshop(T,128,[510,2,0,0]);
  const groups=[],birds=[],vertical=new T.Vector3(0,1,0);
  for(const [i,[x,z,angle,pied]]of flock.entries()){
    const y=ground(x,z)-.009,a=angle*degree,c=cos(a),s=sin(a);
    const point=(u,h)=>[x+c*u,y+h,z+s*u];
    const part=(id,u,h)=>groups.push([id+i,point(u,h),kit.count]);
    kit.place(x,y,z,angle);
    feet(kit,part);
    part('back',hip,root);
    tail(kit,pied);
    part('lower',front,breast);
    neck(kit,pied,false);
    kit.place(x,y+span,z,angle);
    part('upper',front,breast+span);
    neck(kit,pied,true);
    kit.place(...point(front,breast+2*span),angle);
    part('bill',front,breast+2*span);
    head(kit,pied);
    birds.push({x,z,a,c,s,walk:0,look:0,undo:new T.Quaternion().setFromAxisAngle(vertical,a)});
    yield;
  }
  const rig=skinned(T,kit,groups,map,'KP Namyang geese',new T.Vector3(-42.48,.39,-3.11),4.78);
  const {root:frame,joints}=rig;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const ramp=q=>(1-cos(PI*min(1,max(0,q))))*.5;
  let fixed=false,previous;
  function move(u,v,now){
    const still=reduced?.matches||!Number.isFinite(u+v)||(u+42)**2+(v+3)**2>36**2;
    if(still&&fixed)return;
    fixed=still;
    const dt=still?0:min(.145,max(0,(now-(previous??now))*.001));
    previous=now;
    for(const [i,bird]of birds.entries()){
      const {x:ox,z:oz,a,c,s,undo}=bird;
      const dist=Math.hypot(u-ox,v-oz);
      const alert=still?0:ramp((3.76-dist)*.594);
      bird.look+=still?-bird.look:(alert-bird.look)*min(1,dt*6.8);
      // Raise the head first. A foot stays planted until the other
      // has landed. The same tracks take the birds back to the grain.
      if(still)bird.walk=0;
      else if(dist>3.71)bird.walk=max(0,bird.walk-dt*2.49);
      else if(bird.walk>0||dist<2.11&&bird.look>.79)
        bird.walk=min(6,bird.walk+dt*(4.43+.167*i));
      const step=min(5,floor(bird.walk)),part=bird.walk-step;
      let x=ox,z=oz;
      for(let j=0;j<2;j++){
        const swing=step%2===j;
        const last=max(0,step-1),end=min(5,step+1);
        const stride=.119*(swing?last+(end-last)*ramp(part):step);
        const foot=joints[(j?'left':'right')+i];
        const p=ox-c*stride,q=oz-s*stride;
        foot.position.set(p,ground(p,q)-.009+(swing?.051*sin(PI*part):0),q);
        x-=.5*c*stride;z-=.5*s*stride;
      }
      const y=ground(x,z)-.009+.012*sin(PI*part);
      joints['back'+i].position.set(x+hip*c,y+root,z+hip*s);
      const t=((still?0:now*.001)*(1+.032*i)+3.679*i)%11;
      const pick=(1-bird.look)*(ramp((t-.96)*1.6)*ramp((4.87-t)*1.63)+ramp((t-7)*1.7)*ramp((8.96-t)*1.7));
      const turn=a+(.185-.146*pick)*sin(2*tau*t/11+i);
      const pulse=.5+.5*sin(tau*16*t/11);
      const bend=-.393*pick+.018*(1-pick)*pulse;
      const roll=(joint,heading,angle)=>{
        joint.rotation.set(0,-heading,angle,'YXZ');
        joint.quaternion.multiply(undo);
      };
      roll(joints['back'+i],a,bend);
      const p=(front-hip)*cos(bend)-(breast-root)*sin(bend)+hip;
      let k=root+(front-hip)*sin(bend)+(breast-root)*cos(bend);
      let r=x+p*c,l=z+p*s;
      const lower=joints['lower'+i],upper=joints['upper'+i],bill=joints['bill'+i];
      function tilt(bone,angle){
        bone.position.set(r,y+k,l);
        roll(bone,turn,angle-PI/2);
        k+=span*sin(angle);
        r+=span*cos(angle)*cos(turn);
        l+=span*cos(angle)*sin(turn);
      }
      tilt(lower,1.47-1.496*pick+.047*sin(4*tau*t/11));
      tilt(upper,1.396-2.416*pick+.12*(1-pick)*cos(7*tau*t/11));
      // The tip follows the relief at the grain, not the height at the feet.
      const side=still?0:(v-z)*c-(u-x)*s;
      const yaw=turn+.35*(1-pick)*sin(3*tau*t/11+i)+.41*bird.look*min(1,max(-1,side));
      const soil=ground(r+.144*cos(yaw),l+.144*sin(yaw));
      const peck=asin(max(-.946,min(.4,(soil+.015+.056*pulse-y-k)/.173)))+.234;
      bill.position.set(r,y+k,l);
      roll(bill,yaw,pick*peck+.055*(1-pick)*sin(5*tau*t/11));
    }
    frame.updateMatrixWorld(true);
  }
  return {mesh:rig.mesh,move};
}
