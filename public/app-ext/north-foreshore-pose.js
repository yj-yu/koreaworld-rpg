import {head,coat,leg,boot,sleeve,hand} from './north-foreshore-clothes.js';
import {rake,needle} from './north-foreshore-tools.js';
import {shaft} from './north-pegae-tube.js';
import {sand} from './north-foreshore-stones.js';
import {point} from './north-foreshore-floats.js';
const {sin,cos}=Math;

const seat=[1.244,sand(-3.167),-3.167],yaw=-1.198;
function lead(j){
  const [u,h,v]=point(0,j),slope=Math.atan(.14180145);
  const x=u-1.148-seat[0],z=-1.388+v*cos(slope)+h*sin(slope)-seat[2];
  const y=sand(-1.388)+h*cos(slope)-v*sin(slope)-seat[1];
  return [x*cos(yaw)-z*sin(yaw),y,z*cos(yaw)+x*sin(yaw)];
}
function knotPoint(k){
  const a=lead(8),b=lead(7),c=lead(6),f=k<=4?a:b,t=k<=4?b:c;
  return f.map((v,i)=>v+(t[i]-v)*(k<=4?k:k-4)*.25);
}


// Both sets of limbs share a single draw. Position the joints in a
// shoulder-width frame so boots stay planted as the back bends.
export function worker(T,k,part,blue){
  const origin=new T.Object3D(),arm=[],up=new T.Vector3(0,1,0),axis=new T.Vector3();
  const bone=fn=>part(origin,fn);
  const jacket=bone(()=>coat(k,blue)),cap=bone(()=>head(k,blue));
  function between(node,x,y,z,a,b,c,length){
    node.position.set(x,y,z);
    axis.set(a-x,b-y,c-z);
    node.scale.y=axis.length()/length;
    node.quaternion.setFromUnitVectors(up,axis.normalize());
  }
  for(const f of [-1,1]){
    const top=bone(()=>leg(k,blue,false)),shin=bone(()=>leg(k,blue,true));
    const shoe=bone(()=>boot(k,blue));
    const u=bone(()=>sleeve(k,blue,false)),v=bone(()=>sleeve(k,blue,true));
    const palm=bone(()=>hand(k,f,blue));
    arm.push({f,top,shin,shoe,u,v,palm});
  }
  const tool=bone(()=>blue?needle(k):rake(k));
  const cord=blue?bone(()=>shaft(k,[0,0,0],[0,1,0],.003,0xb89e61)):null;
  // Nine pairs of diagonals tie the two hands to the outer seam.
  const join=blue?Array.from({length:18},(_,i)=>({
    joint:bone(()=>shaft(k,[0,0,0],[0,1,0],i<2?.0042:.0028,i%2?0xf5c867:0xc99441)),
    f:i%2===0?1:-1,end:knotPoint(Math.floor(i/2))
  })):null;
  function pose(t){
    const pick=.5-.5*cos(t*1.443),reach=sin(t*2.89);
    const knot=sin(t*2.214),tug=.5-.5*cos(t*1.107);
    const hip=blue?.377:.834-.126*pick,lean=blue?.436+.051*knot:.529+.737*pick;
    const rear=blue?-.24:-.154-.04*pick;
    jacket.position.set(0,hip,rear);jacket.rotation.x=lean;
    cap.position.set(0,hip+.598*cos(lean),rear+.61*sin(lean));
    cap.rotation.set(blue?.712+.093*knot:.49+.617*pick,.168*sin(t*.92),0);
    const shoulder=hip+.398*cos(lean),front=rear+.398*sin(lean);
    for(const {f,top,shin,shoe,u,v,palm} of arm){
      const sole=blue?-.028*f-.016:0,z=blue?.026:f*.096;
      const knee=blue?.426:hip*.482+.087,step=blue?.182:.043+.065*pick+z*.54;
      const spread=blue?.258:.158;
      shoe.position.set(f*.166,sole,z);shoe.rotation.y=.28*f;
      between(top,.092*f,hip,rear,spread*f,knee,step,.424);
      between(shin,spread*f,knee,step,.166*f,sole+.096,z,.392);
      const a=blue?.292:.236+.038*pick;
      const b=blue?.532+.041*knot:shoulder-.262+(f<0?.069*pick:.019*reach);
      const c=blue?.151:.084+front;
      between(u,f*.194,shoulder,front,f*a,b,c,.296);
      const hx=blue?f*(.074+.092*tug):f*(.181+(f<0?.071*pick:.045*reach));
      const hy=blue?.392+.089*knot*f+.033*tug:b-.132-.069*pick+(f<0?.106*pick:0);
      const hz=blue?.372+.027*sin(t*5.2):c+.189+.046*reach*f;
      between(v,f*a,b,c,hx,hy,hz,.245);
      palm.position.set(hx,hy,hz);palm.rotation.x=2.18;
      if(f===1){
        tool.position.set(hx,hy-.067,hz+.043);
        tool.rotation.z=blue?-.251+.413*knot:.184*reach;
      }
      if(blue&&f===1){
        between(cord,-hx,.392-.089*knot+.033*tug-.067,hz+.043,
          hx,hy-.067,hz+.043,1);
        for(const {joint,f:side,end} of join){
          const h=.325+.089*knot*side+.033*tug;
          between(joint,hx*side,h,hz+.043,end[0],end[1],end[2],1);
        }
      }
    }
  }
  return {origin,pose,place(){
    if(blue){
      origin.position.set(...seat);origin.rotation.y=yaw;
    }else{
      origin.position.set(1.89,-.268,1.623);origin.rotation.y=.287;
    }
  }};
}
