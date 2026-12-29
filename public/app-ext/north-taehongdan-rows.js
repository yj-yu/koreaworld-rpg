// The field occupies one corner of the large plots south of the farm
// road. Ridges and grooves follow the unmodified 10 m triangles.
import {mud,track,randomSource} from './north-taehongdan-paint.js';

const {PI,cos,sin}=Math;
const colors=[0xf1e8c8,0xe8eacb,0xe1d9b8,0xe8dfc5];

function ridge(x,first,step,ground,seed,sections){
  const rows=[];
  for(let j=0;j<=sections;j++){
    const z=first+j*step;
    const u=x+.043*sin(x*.844+z*.947)+.026*sin(z*1.87+seed);
    const h=ground(u,z),y=.599+seed*.13+.067*cos(.58*z+seed*33.1);
    const high=(j===0||j===sections) ? .783 : 1;
    rows.push([
      [u-.448,ground(u-.448,z)+.021,z],
      [u-.239,h+y*1.04*high,z],
      [u+.205,h+y*1.228*high,z],
      [u+.447,ground(u+.447,z)+.022,z],
      [u,h+(j===0||j===sections ? .052 : .159)+.014*cos(z*1.436),z],
      [u-.262,h+y*.78*high,z],
      [u+.286,h+y*.839*high,z]
    ]);
  }
  return rows;
}

// Soil below the leaves also shows through the gaps at each turn.
function earth(kit,a,b,tint){
  kit.face(a[0],b[0],b[4],a[4],tint,mud,.826);
  kit.face(a[4],b[4],b[3],a[3],tint,mud,.913);
}

function foliage(kit,a,b,tint,n){
  const u=3+(n*79)%91;
  const pair=n%2===0;
  const tip=[pair?u:510,2,pair?509-u:u-510,112];
  kit.face(a[0],b[0],b[1],a[1],tint,tip,.614);
  kit.face(b[3],a[3],a[2],b[2],tint,[u+16,3,485-u,111],.645);
  kit.face(a[5],b[5],b[6],a[6],tint,[501,29,-422,61]);
}

function flower(kit,origin,t,white){
  const [x,y,z]=origin;
  for(let i=0;i<5;i++){
    const angle=t+i*2*PI/5;
    const p=(r,w,h)=>[x+r*cos(angle)-w*sin(angle),y+h,z+r*sin(angle)+w*cos(angle)];
    kit.face(origin,p(.022,.013,.006),p(.032,.002,.01),p(.019,-.013,.004),white);
  }
  kit.face([x-.009,y+.009,z],[x+.006,y+.011,z+.008],[x+.006,y+.011,z-.008],null,0xffc43d);
}

// Raised sprays on the nearest crowns break up the silhouette when
// viewed along the furrows. Their roots sit inside the folded surface.
function spray(kit,a,b,t,rnd){
  const x=a[1][0]+(b[1][0]-a[1][0])*t+.237;
  const z=a[1][2]+(b[1][2]-a[1][2])*t;
  const y=a[2][1]+(b[2][1]-a[2][1])*t-.219;
  const turn=rnd()*6;
  for(let i=0;i<4;i++){
    const angle=turn+i*1.539,n=.169+.112*rnd(),h=.098+.127*rnd();
    const p=(u,v,height)=>[x+u*cos(angle)-v*sin(angle),y+height,z+u*sin(angle)+v*cos(angle)];
    const tip=p(n,0,h*.84),base=p(0,0,.011),mid=p(.67*n,0,h);
    const a=p(.59*n,.073,h*.646),b=p(.54*n,-.074,h*.823);
    kit.face(base,a,mid,null,0x719441,null,.686);
    kit.face(a,tip,mid,null,0x80a04b,null,.809);
    kit.face(base,mid,b,null,0x5c863b,null,.687);
    kit.face(b,mid,tip,null,0x64883c,null,.892);
    if(i===0)flower(kit,[mid[0],mid[1]+.005,mid[2]],turn,0xfffbf0);
  }
}

export function* potatoRows(kit,ground){
  const rand=randomSource(74191),rows=[];
  for(let i=-38;i<39;i++){
    const x=.929*i,tall=rand();
    const first=(i>=-7&&i<=3?15.568:-5.863)+.742*rand()+.36*cos(.8*i);
    const sections=i>=-17&&i<=13 ? 9 : 7;
    const step=(47.86-first+rand()*4.873)/sections;
    const line=ridge(x,first,step,ground,tall,sections);
    const tint=colors[(i+100)%4];
    for(let j=0;j<sections;j++)earth(kit,line[j],line[j+1],tint);
    rows.push({line,tint,i});
    if(i%6===0)yield;
  }
  const crest=kit.count;
  for(const {line,tint,i} of rows){
    const sections=line.length-1;
    const [start,end]=[line[0],line[sections]];
    const front=[6+(i+72)*127%382,2,103,111];
    kit.face(start[3],start[0],start[1],start[2],tint,front,.684);
    kit.face(end[0],end[3],end[2],end[1],tint,front,.684);
    for(let j=0;j<sections;j++){
      const a=line[j],b=line[j+1];
      foliage(kit,a,b,tint,(i+53)*19+j);
      if(i>=-17&&i<=13&&j<6){
        const mid=.085+rand()*.83;
        const st=(left,right)=>left.map((v,k)=>v+(right[k]-v)*mid);
        const base=st(a[0],b[0]),p=st(a[3],b[3]);
        const up=(q,h)=>[q[0],q[1]+h,q[2]+.221];
        const art=[20+rand()*365,1,112,114];
        kit.face(p,base,up(base,.776+rand()*.256),up(p,.91),tint,art,.688);
      }
      if(i>=-14&&i<=10&&a[0][2]<11){
        spray(kit,a,b,.075+rand()*.368,rand);
        if(j===0)spray(kit,a,b,.527+rand()*.394,rand);
      }
    }
    if(i%6===0)yield;
  }
  return crest;
}

function stubble(kit,ground,x,z,rnd){
  for(let j=0;j<3;j++){
    const t=j*2.119+rnd()*.91,u=.083*cos(t),v=.083*sin(t);
    const y=ground(x,z)-.018,h=.111+rnd()*.189;
    const a=[x+v*.245,y,z-u*.245],b=[x-v*.245,y,z+u*.245];
    const leaf=[x+u,y+h,z+v];
    kit.face(a,b,leaf,null,j%2?0xb6a362:0x968651,null,.408);
    kit.face(b,a,leaf,null,0xb2a564,null,.439);
  }
}

export function turning(kit,ground){
  const path=(x,z,w)=>[x,ground(x,z)+w,z];
  // Let the headland run up to the first uncut ridges. Shallow
  // scallops at the ends follow the wheel turns at the farm road.
  const edge=(i,j)=>{
    const x=-6.974+i*1.276+.04*sin(j*2.2+i*.4);
    const k=j===0||j===7;
    const z=-7.536+j*3.373+(k ? .413 : .09)*sin(1.843*i-.41*j);
    return path(x,z,k ? .012 : .024);
  };
  const rnd=randomSource(314);
  for(let i=0;i<8;i++){
    for(let j=0;j<7;j++){
      const a=edge(i,j),b=edge(i,j+1),c=edge(i+1,j+1),d=edge(i+1,j);
      kit.face(a,b,c,d,colors[(i+j)%4],mud);
    }
  }
  for(let j=0;j<23;j++){
    const x=-7.26+10.982*rnd(),z=-7.382-.655*rnd();
    if(![-5.235,-3.407,-.836,.836].some(u=>Math.abs(x-u)<.28))stubble(kit,ground,x,z,rnd);
  }
  const dirt=0xb5aa99;
  for(const u of [-5.235,-3.407,-.836,.836]){
    const arc=j=>u+.11*Math.max(0,2-j)**2;
    for(let j=0;j<7;j++){
      const z=-7.06+j*3.212,p=j===0 ? .02 : .044,q=j===6 ? .031 : .044;
      kit.face(path(arc(j)-.237,z,p),path(arc(j+1)-.237,z+3.212,q),
        path(arc(j+1)+.237,z+3.212,q),path(arc(j)+.237,z,p),dirt,track);
    }
  }
}
