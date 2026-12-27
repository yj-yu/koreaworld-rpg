// The existing paving and both sets of steps remain part of folkstreet.
import { footprint, workshop } from './north-display-kit.js';
import { rod } from './north-moorings.js';

const {sin,cos,abs,PI,hypot,max,min,floor,round}=Math;
const tau=2*PI,sides=[-1,1];
const chalk=0xf4e3bd,bark=0x6a5242,ash=0x846c52,soil=0x644d36;
const grey=0xcbbca6,stone=0xb3a490,iron=0x393934,steel=0x746f65;
const white=0xffffff,wood=0x945040,red=0xb46053,brass=0xc9aa59;
const blank=[510,2,0,0],grain=[6,6,116,185],floral=[133,6,167,167];
const mat=[6,204,116,43],leaf=[313,6,187,188];
const narrow=[136,188,92,60],trim=[241,204,255,42];
const poles=[[-5.979,2.796],[6.138,2.826]];
const table=[3.43,2.912];

function sequence(seed){
  return ()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
}

// A small fabric swatch, striated bark, end grain and a cutout from
// branching sprays. The canopy changes tint without repainting the wood.
function* paint(T){
  const data=new Uint8Array(512*256*4).fill(255);
  const rand=sequence(17352);
  const index=(x,y)=>((255-y)*512+x)*4;
  const byte=a=>max(0,min(255,round(a)));
  function paint([x,y,w,h],fn){
    for(let i=-4;i<=w+4;i++)for(let j=-4;j<=h+4;j++){
      const k=index(x+i,y+j),p=fn(max(0,min(1,i/w)),max(0,min(1,j/h)),i,j);
      for(let n=0;n<3;n++)data[k+n]=byte(p[n]);
    }
  }
  for(const tex of [grain,narrow,mat]){
    paint(tex,(u,v,i,j)=>{
      const a=19*u+.53*sin(8*v+11*u)+.396*cos(9*v-u)+.084*cos(24*v+5*u);
      const n=a-floor(a);
      const m=10*(rand()-.5)+3*cos(7*j+3*i);
      if(tex===mat){
        const d=abs(9*v-round(9*v)),e=abs(15*u-round(15*u));
        const q=211+m-31*(d<.16||e<.13)+17*sin(i+j);
        return [q,q-9,q-18];
      }
      const fissure=n<.115&&cos(19*v+a)>.15;
      const b=208+m+19*sin(21*u-v)+19*cos(a*tau)+(fissure?-62:0);
      if(tex===grain){
        const fleck=sin(i*.289+1.19*sin(j*.183))+.37*cos(i*1.432+j*.54)+.15*sin(j);
        const t=b+24*cos(a*PI*4+6*v)+16*rand();
        return fleck>1.16?[t+4,t+27,t+24]:[t,t-3,t-5];
      }
      const t=227+.4*(b-202)+m;
      return [t,t-5,t-8];
    });
    yield;
  }
  paint(floral,(u,v,i,j)=>{
    const x=u*5.46+v*.83,y=v*5.46-.93*u;
    const a=x-round(x),b=y-round(y),r=hypot(a,b),angle=Math.atan2(b,a);
    const t=7*(rand()-.5)+6*cos(i*2.867+j)+9*cos(9*u+5*v);
    const petal=r<.254+.068*cos(5*angle+r*2);
    const centre=r<.051+.01*sin(8*angle);
    const bud=hypot(a-.361,b-.331)<.071;
    const leaf=abs(b+.71*a-.108*sin(9*a))<.044&&r>.21;
    if(centre)return [225+t,181+t,121+t];
    if(bud||leaf)return [86+t,67+t,65+t];
    if(petal){
      const q=218+t-146*r+13*sin(7*angle+8*r);
      return [q-5,q-96,q-72];
    }
    const line=abs(.136*cos(x*PI)-b)<.019||abs(a-.146*sin(y*PI))<.016;
    return line?[116+t,65+t,60+t]:[164+t,111+t,122+t];
  });
  yield;
  paint(trim,(u,v,i,j)=>{
    const x=u*13-round(13*u),y=v-.5;
    const r=hypot(x,y),p=Math.atan2(y,x),w=7*(rand()-.5)+4*sin(3*i-j);
    const band=abs(abs(y)-.38)<.021||abs(abs(x)+abs(y)-.51)<.034;
    if(band||r<.061||r<.227+.087*cos(6*p)&&r>.12)return [221+w,179+w,97+w];
    return [132+w,52+w,67+w];
  });
  yield;
  {
    const patch=leaf;
    const [u,v,w,h]=patch;
    for(let x=-4;x<=w+4;x++)for(let y=-4;y<=h+4;y++)
      data[index(u+x,v+y)+3]=0;
    function stroke(x,y,a,r,t,value){
      const c=cos(a),s=sin(a),span=Math.ceil(r+t);
      for(let i=max(0,floor(x-span));i<=min(w,x+span);i++)
        for(let j=max(0,floor(y-span));j<=min(h,y+span);j++){
          const dx=i-x,dy=j-y,p=(dx*c+dy*s)/r,q=(-dx*s+dy*c)/t;
          if(p*p+q*q>1)continue;
          const k=index(u+i,v+j),light=byte(value*(1+.104*q));
          data[k]=light;data[k+1]=light;data[k+2]=light;data[k+3]=255;
        }
    }
    function stick(x,y,a,length,thick,tint){
      stroke(x+.5*length*cos(a),y+.5*length*sin(a),a,.54*length,thick,tint);
    }
    for(let j=0;j<8;j++){
      const a=-PI+.283+j*(PI-.566)/7+(rand()-.5)*.19;
      const m=(.68+.179*rand())/hypot(cos(a)/(.47*w),sin(a)/(.97*h));
      const ox=w*.5,oy=h-1;
      stick(ox,oy,a,m,1.54,128);
      for(let k=0;k<9;k++){
        const l=m*(.23+.081*k);
        const x=ox+l*cos(a),y=oy+l*sin(a);
        const turn=a+(k%2?-1:1)*(.31+rand()*.84);
        const d=(.271+.127*rand())*m;
        stick(x,y,turn,d,1.06,157);
        for(let i=0;i<13;i++){
          const e=rand(),g=turn+(i%2?-1:1)*(.36+rand()*1.02);
          const u=x+e*d*cos(turn)+7*cos(g),v=y+e*d*sin(turn)+8*sin(g);
          const light=134+76*rand()+39*(1-v/h);
          stroke(u,v,g,5+6*rand(),2.5+2.71*rand(),light);
        }
      }
      yield;
    }
  }
  const map=new T.DataTexture(data,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;
  return map;
}

const add=([x,y,z],[a,b,c])=>[x+a,y+b,z+c];
function limb(kit,a,b,r,t,n,col,tip=false){
  const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
  const h=hypot(dx,dz),l=hypot(dx,dy,dz);
  const u=h?dz/h:1,v=h?-dx/h:0;
  const point=(i,root)=>{
    const q=tau*i/n,x=cos(q),z=sin(q),m=root?r:t;
    return add(root?a:b,[m*(u*x+v*dy*z/l),m*(dz*u-dx*v)*z/l,m*(v*x-u*dy*z/l)]);
  };
  for(let i=0;i<n;i++){
    const p=i=>point(i,true),q=i=>point(i,false);
    const [x,y,w,d]=grain;
    kit.face(p(i),p(i+1),q(i+1),q(i),col,[x+w*i/n,y,w/n,d],.779);
    if(tip)kit.face(b,q(i),q(i+1),null,ash);
  }
}

function treeBed(kit,x,z){
  kit.barrel(x,z,[[-.038,.546,stone],[.014,.535,grey],[.025,.483,soil],[.017,.446]],28);
  const p=i=>[x+.463*cos(tau*i/17),.022,z+.463*sin(tau*i/17)];
  for(let i=0;i<17;i++)rod(kit,p(i),p(i+1),.016,i%3?iron:steel);
  for(let i=0;i<17;i++){
    const a=tau*i/17;
    rod(kit,[x+.353*cos(a),.023,z+.353*sin(a)],p(i),.011,steel);
  }
}

function spray(kit,[x,y,z],a,length,rise,w,tex,col){
  const u=w*sin(a),v=-w*cos(a),m=x+length*cos(a),n=z+length*sin(a);
  kit.face([x-u,y,z-v],[x+u,y,z+v],[m+u,y+rise,n+v],[m-u,y+rise,n-v],col,tex,.805);
}

// Small tapering forks leave a continuous silhouette against the sky
// after the leaves have gone. Each offshoot starts on its parent.
function crownTwigs(kit,p,a,r){
  const q=add(p,[r*cos(a),.21+.33*r,r*sin(a)]);
  const wood=(u,v,w,col)=>{
    const d=[sin(a)*w,.73*w,-cos(a)*w];
    const pt=(p,r)=>add(p,[r*d[0],r*d[1],r*d[2]]);
    kit.face(pt(u,-1),pt(u,1),pt(v,.29),pt(v,-.29),col,null,.77);
  };
  const other=add(q,[.242*cos(a+1.271),.353,.242*sin(a+1.271)]);
  wood(p,q,.019,bark);
  wood(q,other,.011,ash);
  for(const k of sides){
    const l=k>0?.39:.739;
    const start=p.map((v,i)=>v+(q[i]-v)*l);
    const h=a+k*.697;
    const end=add(start,[.427*cos(h),.391,.427*sin(h)]);
    wood(start,end,.014,bark);
    wood(end,add(end,[.177*cos(h-.511),.175,.177*sin(h-.511)]),.01,ash);
    const mid=end.map((v,i)=>v+(start[i]-v)*.419);
    wood(mid,add(mid,[.198*cos(h+k*.788),.295,.198*sin(h+k*.788)]),.009,ash);
  }
}

function* planeTree(kit,tree,rand,leaves){
  const [x,z]=poles[tree],hand=tree?-1:1;
  treeBed(kit,x,z);
  const base=[x,-.042,z],crotch=[x+.078*hand,3.185,z-.046];
  limb(kit,base,[x,.655,z],.361,.271,14,bark);
  limb(kit,[x,.529,z],crotch,.284,.204,14,bark,true);
  for(let i=0;i<9;i++){
    const a=i*2.394;
    const p=[x+.213*sin(a),.095,z+.224*cos(a)];
    limb(kit,p,[x+.451*sin(a),.018,z+.451*cos(a)],.111,.016,6,bark);
    limb(kit,p,[x+.163*sin(a),.962+rand()*.533,z+.162*cos(a)],.099,.01,6,bark);
  }
  yield;
  for(let i=0;i<7;i++){
    const a=i*2.418+.628*tree,k=rand(),h=sin(a),w=cos(a);
    const rise=1.24+rand()*.686+.173*i;
    const mid=add(crotch,[w*(.659+.42*k),rise*.57-.264,h*(.72+.44*k)]);
    const outer=add(mid,[(1.147+.134*k)*w,rise*.46,h*(1.053+.126*k)]);
    limb(kit,add(crotch,[0,-.342+rand()*.328,0]),mid,.122,.086,8,i%2?bark:ash);
    limb(kit,mid,outer,.091,.053,7,bark,true);
    for(let j=0;j<4;j++){
      const angle=a+(j-1.5)*(.57+.15*k);
      const start=j===0||j===3?mid:outer;
      const reach=.487+.496*rand();
      const tip=add(start,[reach*cos(angle),.239+.747*rand(),reach*sin(angle)]);
      limb(kit,start,tip,.057,.017,5,ash,true);
      crownTwigs(kit,tip,angle,.561+.163*cos(i+j));
      for(const sign of sides){
        const b=angle+sign*(.514+rand()*.578);
        const elbow=add(tip,[.396*cos(b),.142+rand()*.51,.396*sin(b)]);
        rod(kit,tip,elbow,.016,bark);
        crownTwigs(kit,elbow,b,.532+.181*sin(i-j));
        leaves.push([elbow,b,.79+.242*rand()]);
      }
      leaves.push([tip,angle,.926+rand()*.34]);
    }
    yield;
  }
  // A few high forks shade the space directly above each trunk.
  const fork=add(crotch,[.254*hand,2.307,-.399]);
  limb(kit,add(crotch,[0,-.164,0]),fork,.153,.082,8,bark,true);
  for(let j=0;j<6;j++){
    const a=1.047*j;
    const p=add(fork,[.95*cos(a),.687+.647*rand(),.95*sin(a)]);
    limb(kit,fork,p,.081,.022,6,ash,true);
    crownTwigs(kit,p,a,.669);
    leaves.push([p,a,1.302],[fork,a,.846]);
  }
  yield;
}

function* foliage(kit,leaves,rand){
  for(const [i,[p,a,m]] of leaves.entries()){
    // Several shallow sprays around a darker upright centre. Their
    // edges break up the profile as the camera passes under the tree.
    const centre=add(p,[-.207*cos(a),-.18*m,-.207*sin(a)]);
    for(let j=0;j<5;j++){
      const b=a+(j-2)*1.26+.27*rand();
      const tilt=j%2?-.318+rand()*.526:.569+rand()*.44;
      spray(kit,centre,b,(.673+.528*rand())*m,tilt*m,(.697+.173*rand())*m,leaf,white);
    }
    if(i%16===15)yield;
  }
}

function* pennants(kit){
  const [a,b]=poles[0],[c,d]=poles[1];
  const line=t=>[a+(c-a)*t,3.538-.109*t-.396*sin(t*PI),b+(d-b)*t+.141*sin(t*PI)];
  for(let i=0;i<44;i++)rod(kit,line(i/44),line((i+1)/44),.009,steel);
  for(const n of [0,1]){
    const p=line(n);
    for(let i=0;i<12;i++){
      const pt=j=>add(p,[.158*cos(j*tau/12),0,.158*sin(j*tau/12)]);
      rod(kit,pt(i),pt(i+1),.016,ash);
    }
  }
  const flags=[0x95c395,0xefba50,0x7ba5be,0xd87269,0xceddd1,0x967faa,0xdb976a];
  for(let i=0;i<25;i++){
    const u=.045+i*.038,w=.226+.035*cos(i*.83);
    const f=(j,k)=>{
      const t=k/4,off=j/4-.5;
      return add(line(u+w*off/(c-a)),[
        .021*t+.016*off*t*sin(i),
        -.016-(.312+.028*sin(i))*t+.023*t*t*cos(i+4*off),
        t*(.068+.077*sin(4*t+i*1.7))+.033*sin(5*off+i*7)*t
      ]);
    };
    for(let j=0;j<4;j++){
      for(let k=0;k<4;k++){
        const A=f(j,k),B=f(j+1,k),C=f(j+1,k+1),D=f(j,k+1),col=flags[i%7];
        kit.face(A,B,C,null,col,null,k===0?.865:.947);
        kit.face(C,D,A,null,col);
      }
      rod(kit,f(j,0),f(j+1,0),.009,flags[i%7]);
    }
    for(const j of [0,4]){
      const [x,y,z]=f(j,0);
      kit.box(x,y+.011,z,.022,.059,.024,brass);
    }
    if(i%5===4)yield;
  }
}

function bench(kit,x,z,w){
  const {box}=kit;
  for(const s of sides){
    const a=x+s*(w*.5-.151);
    for(const k of sides){
      box(a,.211,z+.111*k,.054,.438,.044,steel);
      box(a,.02,z+.111*k,.089,.051,.081,iron);
    }
    box(a,.39,z,.06,.048,.368,iron);
    box(a,.119,z,.048,.037,.266,steel);
    rod(kit,[a,.155,z],[a-.268*s,.382,z],.018,steel);
  }
  box(x,.149,z,w-.248,.037,.044,iron);
  for(let j=-1;j<=1;j++){
    const b=z+j*.119;
    box(x,.437,b,w,.051,.107,j?red:wood,narrow);
    for(const k of sides){
      const a=x+k*(w*.5-.151);
      kit.barrel(a,b,[[.459,.011,iron],[.464,.011]],7);
    }
  }
}

// Low round table with four folding supports and the woven piping
// around the edge of a printed flower cloth.
function roundTable(kit,x,z){
  const {box,face}=kit;
  for(const i of sides)for(const j of sides){
    const dx=x+i*.253,dz=z+j*.147;
    const foot=[dx+.075*i,.029,dz+.061*j];
    rod(kit,foot,[dx,.683,dz],.019,steel);
    box(foot[0],.023,foot[2],.065,.048,.061,iron);
    rod(kit,[dx,.638,dz],[x,.462,z],.015,iron);
    box(dx,.65,dz,.104,.08,.088,steel);
    box(dx+.054*i,.654,dz,.016,.026,.028,brass);
  }
  kit.barrel(x,z,[[.433,.072,wood],[.493,.072,iron],[.679,.059,steel],
    [.689,.549,wood],[.745,.549,red],[.748,.529]],32);
  const r=.569,y=.755;
  const p=(i,r,h)=>[x+r*cos(i*tau/40),h,z+r*sin(i*tau/40)];
  const rim=(i,j)=>{
    const a=i*tau/40;
    const w=.012*sin(a*10)+.006*cos(4*a);
    const f=(j-1)*.5;
    const height=[y,.741,.633,.626][j];
    return p(i,[r,r+.007,r+.016+w,r+.019+w][j],
      height+(j>1?f*(.018*cos(6*a)+.013*sin(11*a)):0));
  };
  const first=kit.count;
  for(let i=0;i<40;i++)face([x,y,z],p(i+1,r,y),p(i,r,y),null,white);
  const last=kit.count;
  const [a,b,w,h]=floral;
  for(let i=0;i<40;i++){
    for(let j=0;j<3;j++){
      const tile=[a+i%10*w/10,b,w/10,h*.286];
      const A=rim(i,j),B=rim(i+1,j),C=rim(i+1,j+1),D=rim(i,j+1);
      const col=j===0?wood:j===2?chalk:white;
      const [u,v,du,dv]=j===1?tile:blank;
      face(A,B,C,null,col,[u,v,du,dv]);
      face(C,D,A,null,col,[u+du,v+dv,-du,-dv]);
    }
  }
  // Project a single square swatch onto the tabletop, so the pattern
  // doesn't pinch in the middle or split at the seams between wedges.
  return g=>{
    const {position,uv}=g.attributes;
    for(let i=first;i<last;i++){
      const u=.5+(position.getX(i)-x)/(2*r),v=.5+(position.getZ(i)-z)/(2*r);
      uv.setXY(i,(a+u*w)/512,1-(b+v*h)/256);
    }
  };
}

// An open packing box and the folded spare clothes seen at the foot
// of the display. Turning back the top flap reveals the corrugation.
function folded(kit,x,y,z,w,d,h,col,accent){
  const {box}=kit;
  box(x,y+h*.48,z,w-.019,h*.915,d,col,mat);
  const edge=[[-.465,0],[-.514,.132],[-.531,.53],[-.504,.848],
    [-.432,.977],[-.33,1.033],[.322,1.027],[.435,.983],[.493,.816],
    [.518,.49],[.501,.146],[.462,0]];
  const p=(j,k)=>[x+w*edge[j][0],y+h*edge[j][1],z+k*d*.497];
  for(let j=0;j<edge.length-1;j++){
    const a=([x,y,z])=>[x,y,z-d*.308];
    const b=([x,y,z])=>[x,y,z-d*.196];
    const q=p(j,1),r=p(j+1,1);
    kit.face(p(j,-1),a(q),a(r),p(j+1,-1),col,mat,.9);
    kit.face(a(q),b(q),b(r),a(r),white,[trim[0]+j*trim[2]/11,trim[1],trim[2]/11,trim[3]]);
    kit.face(b(q),q,r,b(r),col,mat,.921);
    for(const k of sides)kit.face(p(j,k),p(j+1,k),[x,y+.47*h,z+k*d*.497],null,col);
  }
  box(x+.191*w,y+1.037*h,z,.032,.008,d+.004,accent);
  box(x+.191*w,y+.541*h,z+.504*d,.032,h,.009,accent);
}

function trunk(kit,x,z){
  const {box,face}=kit;
  const paper=0xcca278,rim=0xe7c396;
  box(x,.174,z,.738,.365,.562,paper,mat);
  for(const s of sides){
    const p=(a,b)=>[x+s*(.361+.164*b),.36-.104*b,z+a*.267];
    face(p(-1,0),p(1,0),p(1,1),p(-1,1),rim,mat);
    rod(kit,p(-1,1),p(1,1),.009,paper);
    const q=(a,b)=>[x+.367*a,.362-.184*b,z+s*(.282+.128*b)];
    face(q(-1,0),q(1,0),q(1,1),q(-1,1),rim,mat);
    rod(kit,q(-1,1),q(1,1),.009,paper);
    for(let j=0;j<17;j++){
      const t=j/8-.992;
      rod(kit,q(t,.929),q(t,1),.004,paper);
    }
  }
  folded(kit,x,.346,z,.69,.482,.17,0xd5d3ba,0xca5141);
  folded(kit,x-.021,.494,z-.008,.654,.421,.106,0xbb3456,chalk);
  folded(kit,x+.035,.592,z,.596,.347,.113,0x579284,0xf5ca73);
  folded(kit,x-.037,.701,z+.029,.533,.336,.101,0xefac69,wood);
}

export function createScenery({T,scene,collider,sites:[site]}){
  const {x,y,z,angle}=site,t=angle*PI/180,c=cos(t),s=sin(t);
  const blocks=[];
  function block(u,v,r,d,h){
    blocks.push(footprint({x:x+c*u-s*v,z:z+s*u+c*v,y,angle},r,-d,d,h));
  }
  let gone=false,mesh,cut,first,season='summer',reader,day;
  function change(){
    const g=mesh.geometry;
    g.setDrawRange(0,season==='bare'?cut:g.index.count);
    if(season==='bare')return;
    const tint=new T.Color(season==='autumn'?0xcf9144:season==='spring'?0xa7bc69:0x719849);
    const colors=g.attributes.color;
    for(let j=first;j<colors.count;j++){
      const q=.733+.267*((floor(j/4)*13)%23)/22;
      colors.setXYZ(j,tint.r*q,tint.g*q,tint.b*(1.16-.16*q)*q);
    }
    colors.needsUpdate=true;
  }
  function watch(read,now=Date.now()){
    if(gone||!read)return;
    const d=floor((now+32400000)/86400000);
    if(day===d&&read===reader)return;
    reader=read;day=d;
    const k=read(now,site.lat,y).k;
    if(k!==season){season=k;if(mesh)change();}
  }
  function* build(){
    const kit=workshop(T,256,blank),rand=sequence(73531),leaves=[];
    const mapTop=roundTable(kit,...table);
    // Follow the circular rim, including the diagonal approach from
    // the gate. A square around the cloth catches the player's feet.
    block(...table,.603,.603,.76);
    const edge=blocks.at(-1);
    edge.pts.length=0;
    for(let i=0;i<16;i++){
      const a=i*tau/16,u=table[0]+.602*cos(a),v=table[1]+.602*sin(a);
      edge.pts.push(x+c*u-s*v,z+s*u+c*v);
    }
    bench(kit,3.289,2.222,1.979);
    block(3.289,2.222,.989,.181,.47);
    bench(kit,-3.394,2.615,2.028);
    block(-3.394,2.615,1.014,.181,.47);
    yield;
    trunk(kit,-1.712,2.675);
    block(-1.712,2.675,.472,.35,.816);
    yield;
    for(const [i,[u,v]] of poles.entries()){
      yield* planeTree(kit,i,rand,leaves);
      block(u,v,.31,.31,3.18);
    }
    yield* pennants(kit);
    first=kit.count;
    yield* foliage(kit,leaves,rand);
    const map=yield* paint(T);
    const g=kit.finish();
    mapTop(g);
    cut=g.index.array.indexOf(first);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,alphaTest:.433,side:T.DoubleSide});
    mesh=new T.Mesh(g,mat);
    mesh.name='KP Sariwon courtyard trees';
    mesh.position.set(x,y,z);mesh.rotation.y=-t;
    mesh.castShadow=mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    change();
    scene.add(mesh);
    collider?.addExtra(blocks);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,get furnished(){return !!mesh&&!gone;},dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(blocks);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
