import { head, lip, tail } from './north-manpo-tray.js';
import { deep, sides, iron } from './north-manpo-parts.js';
import { rod } from './north-moorings.js';

const burlap=[0xe6e2ce,0xd3c9b2,0xdddcca,0xefedda,0xc4bfa9,0xb5c7bb,0xe2decc];
const seam=0xb3a792,lace=0x8e7653;
const {sin,cos,PI}=Math;

// Filled sacks sag around their long axes. The folded ends turn
// alternately towards the centre and towards the side boards.
function sack(k,x,y,z,id,sign,path){
  const tone=burlap[id%burlap.length];
  const w=.981+.051*sin(31*id),r=.983+.039*cos(5.79*id);
  const twist=.094*sin(id*1.59),lift=.037*cos(id*7.43);
  const profile=[[-.433,.053],[-.369,.82],[-.217,1],[.194,.965],
    [.337,.814],[.394,.367],[.416,.162],[.459,.269]];
  const at=(j,i)=>{
    const [a,b]=profile[j],ang=(i+.5)*PI/4;
    const bulge=b*(1+.044*sin(i*17+j*5+id));
    const u=a*w,v=.277*r*cos(ang)*bulge;
    return [x+sign*u+twist*v,y+.176*sin(ang)*bulge+u*lift+v*twist,z+v-twist*u];
  };
  section(path,at);
  for(let j=1;j<profile.length;j++){
    const colour=j===6?seam:tone;
    for(let i=0;i<8;i++){
      const a=at(j-1,i),b=at(j,i),c=at(j,i+1),d=at(j-1,i+1);
      k.face(a,b,c,d,colour,null,i===1?.96:.79);
    }
  }
  for(const j of [0,7]){
    const a=profile[j][0]*w;
    const end=[x+sign*a,y+a*lift,z-twist*a];
    for(let i=0;i<8;i++)k.face(at(j,i+1),at(j,i),end,null,tone);
  }
  if(id%3===2)for(const i of [0,4]){
    rod(k,at(2,i),at(3,i),.009,id%2?0x6d9487:seam);
  }
}

// Every strap crosses the middle two rings in one column of sacks.
// Collect the intersections with the longitudinal edges and the
// diagonal of each quad. Tension follows the upper convex hull.
function section(path,at){
  const x=path[0][0];
  for(let i=0;i<8;i++){
    const a=at(2,i);
    for(const b of [at(3,i),at(3,i+1)]){
      const t=(x-a[0])/(b[0]-a[0]);
      path.push([x,a[1]+(b[1]-a[1])*t+.009,a[2]+(b[2]-a[2])*t]);
    }
  }
}

function strap(k,path){
  const x=path[0][0];
  for(const s of sides){
    path.push([x,1.943,s*1.222]);
    const z=1.238*s;
    k.box(x,lip+.094,z,.096,.071,.078,iron);
    k.box(x,lip+.102,z+s*.044,.06,.04,.024,deep);
    rod(k,[x,lip+.091,z],[x,lip+.253,z+s*.039],.016,lace);
    rod(k,[x,lip+.253,z+s*.039],[x+.083,lip+.182,z+s*.04],.011,lace);
    rod(k,[x+.083,lip+.182,z+s*.04],[x+.094,lip-.025,z+s*.03],.011,lace);
  }
  const line=[];
  for(const p of path.sort((a,b)=>a[2]-b[2])){
    while(line.length>1){
      const a=line[line.length-2],b=line[line.length-1];
      if((b[1]-a[1])*(p[2]-b[2])>(p[1]-b[1])*(b[2]-a[2]))break;
      line.pop();
    }
    line.push(p);
  }
  for(let i=1;i<line.length;i++)rod(k,line[i-1],line[i],.014,lace);
}

function firewood(k){
  // Cut ends and a loop of cord in the narrow gap at the front.
  for(let j=0;j<3;j++)for(let i=0;i<3-j;i++){
    const y=lip+.396+j*.196,z=.39+.211*i+.104*j;
    const a=[head-.682,y-.031,z],b=[head-.108,y,z+.027*sin(i*7)];
    rod(k,a,b,.094,i%2?0x7b6350:0x664c3b);
    rod(k,[a[0]-.023,a[1],z],a,.074,0xd3ad74);
  }
  for(const s of sides)rod(k,[-.227,lip+.107,.607+.355*s],[-.24,lip+.935,.604],.014,lace);
}

export function* loadBed(k){
  // A dark sheet under the top layers closes the shadow at the tail.
  k.box(-2.201,lip+.252,0,2.847,.487,2.174,deep);
  firewood(k);
  const paths=[0,1,2].map(i=>{
    const x=tail+.614+.945*i;
    return sides.map(s=>[x,lip+.253,1.277*s]);
  });
  let id=0;
  for(let j=0;j<4;j++){
    const top=j===3;
    for(let i=0;i<3;i++){
      const n=top?[1,2,1][i]:4;
      for(let h=0;h<n;h++){
        const x=tail+.566+.945*i+.046*sin(j*13+i*7+h)+(j%2)*.096;
        const y=lip+.635+j*.292+.021*sin(3.18*id)+i*.019;
        const z=(h-(n-1)/2)*.545+.026*sin(id*3.73)+(top?.095:0);
        sack(k,x,y,z,id++,((h+j)&1)?1:-1,paths[i]);
      }
      yield;
    }
  }
  for(const path of paths)strap(k,path);
}
