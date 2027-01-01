// Canted piers, a narrow shadow joint under the deck and shallow
// haunches at the ends of each bay are visible from the railway.
// The east edge and the bearings are interpretations.
import {spans,roadway,footway} from './north-spans.js';
import {slab,wall,stone} from './north-kilju-cement.js';
const {abs,PI,sin,cos,min}=Math;
const q=spans.kilju,L=q.span,sides=[-1,1];
export const deck=x=>roadway(q,x)-147;
export const path=(x,s)=>footway(q,x,s)-147;
const pale=0xfff7dc,plank=0xf1e6cf,lower=0xafa896,stained=0xb9a888;
const iron=0x5b5246,black=0x3e3d35;
const ring=7,edge=q.edge;
function bands(k,x,block){
  const cap=deck(x)-1.87;
  function lift(b,a,t,r,shade,grain){
    for(const s of sides){
      const arc=(i,y,w)=>{
        const h=PI*i/8;
        return [x+s*w*cos(h),y,s*(ring+w*sin(h))];
      };
      for(let i=0;i<8;i++){
        k.face(arc(i,b,a),arc(i+1,b,a),arc(i+1,t,r),arc(i,t,r),
          shade,grain,.81);
      }
      for(let i=-3;i<3;i++){
        const v=ring*i/3,w=ring*(i+1)/3;
        k.face([x+s*a,b,v],[x+s*a,b,w],[x+s*r,t,w],[x+s*r,t,v],shade,grain,.79);
      }
    }
  }
  lift(-6.31,1.06,-5.21,1.06,lower,wall);
  lift(-5.21,1.06,-5.09,.858,stained,slab);
  lift(-5.09,.858,cap-.33,.74,plank,wall);
  lift(cap-.33,.74,cap-.164,.89,lower);
  lift(cap-.164,.89,cap,.89,pale,slab);
  // Fill the long pier top and the two rounded ends.
  k.box(x,cap-.08,0,1.763,.164,ring*2,stained);
  for(const side of sides)for(let i=0;i<8;i++){
    const p=t=>[x+side*.89*cos(PI*t/8),cap,side*(ring+.89*sin(PI*t/8))];
    k.face([x,cap,side*ring],p(i),p(i+1),null,lower);
  }
  for(const v of [-6.81,-4.99,-2,2,4.99,6.81])for(const s of sides){
    k.box(x+s*.412,cap+.106,v,.53,.205,1.063,iron);
    k.box(x+s*.412,cap+.214,v,.58,.047,1.161,black);
  }
  block(x,0,1.78,14.46,cap+.27,-6.4);
  for(const s of sides)block(x,s*7.365,1.27,.86,cap,-6.4);
}

function endWall(k,s,block){
  // The land rises behind each abutment. A wing on the downstream
  // face keeps the footpath open below the bridge.
  const x=s*(L-2.65),top=deck(x)-.21;
  k.box(x,top-2.96,0,.962,5.92,15.41,lower);
  for(let j=-3;j<3;j++){
    const a=j*2.566,b=a+2.566;
    for(const y of [top-5.71,top-2.89]){
      const p=(h,z)=>[x-s*.494,h,z];
      k.face(p(y,a),p(y,b),p(y+2.83,b),p(y+2.83,a),plank,stone,.89);
    }
  }
  block(x,0,1.01,15.45,top,-6.52);
  for(const d of sides){
    const outer=d*(edge-.21);
    k.box(x+s*1.096,top-2.47,outer,3.147,4.91,.45,plank,stone);
    k.box(x+s*1.096,top-.12,outer,3.244,.252,.53,pale,slab);
    block(x+s*1.096,outer,3.147,.45,top,-6.45);
  }
}

export function* bridge(k,block){
  for(const s of sides){
    bands(k,s*L/3,block);
    endWall(k,s,block);
    yield;
  }
  for(const side of sides){
    const p=(x,h,z)=>[x,deck(x)+h,side*z];
    for(let bay=0;bay<3;bay++){
      const i=-L+2*bay*L/3;
      const y=t=>-.865-.868*min(1,((abs(t-.5)*2)**2.13));
      const h=2*L/3;
      for(let j=0;j<14;j++){
        const a=i+h*j/14+(j===0?.014:0),b=i+h*(j+1)/14-(j===13?.014:0);
        const u=y(j/14),v=y((j+1)/14);
        // Continuous soffit meets the road mesh between the two girders.
        k.face(p(a,-.47,edge-.19),p(b,-.47,edge-.19),p(b,-.47,5.87),p(a,-.47,5.87),lower);
        for(const z of [7.015,5.048]){
          const t=z+.36,r=z-.36;
          k.face(p(a,u,t),p(b,v,t),p(b,-.38,t),p(a,-.38,t),plank,slab,.76);
          k.face(p(a,u,r),p(b,v,r),p(b,-.38,r),p(a,-.38,r),lower,slab,.77);
          k.face(p(a,u,t),p(b,v,t),p(b,v,r),p(a,u,r),lower);
        }
        k.face(p(a,-.532,edge-.159),p(b,-.532,edge-.159),
          p(b,-.341,edge-.159),p(a,-.341,edge-.159),iron);
        k.face(p(a,-.401,edge),p(b,-.401,edge),
          [b,path(b,side),edge*side],[a,path(a,side),edge*side],pale,slab,.86);
        k.face(p(a,-.402,edge),p(b,-.402,edge),p(b,-.43,edge-.251),p(a,-.43,edge-.251),lower);
        // A thin kerb distinguishes the walk from the asphalt.
        const v0=side*6;
        k.face(p(a,-.072,6),p(b,-.072,6),[b,path(b,side),v0],[a,path(a,side),v0],plank);
      }
    }
    yield;
  }
}
