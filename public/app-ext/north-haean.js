// The entrance on the north edge of Haean Park in Rajin. The eaves
// follow the three offsets of OSM way 1159666901. The roof profiles
// and the backs of the brackets are estimates from the park view.
import { footprint, workshop, plotHeight } from './north-display-kit.js';

const {PI,abs,round,min,max,sin,cos}=Math;
const cream=0xfff9e9,stone=0xc8c4b6,warm=0xe3d7c2,edge=0xe4ebeb;
const blue=0x206680,teal=0x1c526a,dark=0x173f4f,wood=0xac8060;
const chestnut=0x815941,ash=0xe5e0d5,white=0xffffff,pearl=0xf2eada;
const roof=[5,5,202,116],soffit=[216,5,117,116];
const spray=[342,5,77,53],granite=[428,5,29,53];
const boulder=[465,5,33,53],rafters=[342,67,57,54];

const pavers=[471,67,36,37];
const tint=i=>[408+(i%2)*31,67+(i>>1)*30,23,23];
const needles=tint(0),foliage=tint(1),leaf=tint(2),light=tint(3);

// Four tile rolls per repeat with staggered overlaps. The channels
// continue down the hips. The white drip edges have real depth.
function sheet(T){
  const data=new Uint8Array(512*128*4).fill(255);
  function paint([x,y,w,h],draw){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=(i+.5)/w,v=(j+.5)/h;
      const grain=((17*i*j+3198*i+731*j+103409)%59-29)*.29;
      const col=draw(u,v,grain);
      const k=((127-y-j)*512+x+i)*4;
      for(let a=0;a<3;a++)data[k+a]=min(255,max(0,col[a]));
    }
  }
  const seam=t=>abs(t-round(t));
  paint(roof,(u,v,g)=>{
    const a=u*4-round(u*4),b=seam(14*v+(abs(a)<.28?0:.45));
    const rim=abs(a)<.29;
    const tint=33*cos(8*(a+.058))-(rim?0:9)+g*(rim?.38:.63);
    const s=tint+(b<.098?(b<.056?-41:18):0)+.6*round(6*cos(13*u+21*v));
    return [31+.64*s,96+s,120+1.15*s];
  });
  paint(soffit,(u,v,g)=>{
    const s=sin(211*u+cos(23*v))*.7+g*.37+(seam(u*4)<.055?-21:0);
    return [197+s,156+s,117+s];
  });
  paint(granite,(u,v,g)=>{
    const s=sin(u*13+v*15)+g;
    return [246+s,243+s,234+s];
  });
  paint(boulder,(u,v,g)=>{
    const a=v*10+7*u+.74*sin(v*15+7*u)+.15*sin(v*37);
    const s=197+32*cos(a*.8)+g*2.2-(seam(a*.42)<.041?23:0);
    return [s,s+2,s];
  });
  paint(rafters,(u,v,g)=>{
    const r=seam(u*6),s=seam(v*3);
    const x=r<.107||s<.052?103:r<.16||s<.082?154:214;
    return [x+g,x-32+g,x-66+g];
  });
  paint(pavers,(u,v,g)=>{
    const a=u*4+(Math.floor(v*7)&1)*.5,b=v*7;
    const s=3*sin(17*Math.floor(a)+33*Math.floor(b))+g*.764-(seam(a)<.073||seam(b)<.104?41:0);
    return [212+s,195+s,174+s];
  });
  const tex=new T.DataTexture(data,512,128);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}


// Draw one small clump at a time of year. A narrow transparent margin
// keeps cut leaves away from the stone texture on the same sheet.
function annuals(data,k){
  const [x,y,w,h]=spray;
  const colors=k==='spring'?[0xe96985,0xfcd5cc,0xf6bd54]:k==='autumn'?
    [0xc14824,0xe99333,0xf3ce5a]:[0xe64d32,0xee9755,0xffdb8b];
  function dot(i,j,rgb,alpha=255){
    if(i<-3||j<-3||i>=w+3||j>=h+3)return;
    const p=((127-j-y)*512+x+i)*4;
    data[p]=rgb>>16;data[p+1]=rgb>>8;data[p+2]=rgb;data[p+3]=alpha;
  }
  for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++)dot(i,j,0x526930,0);
  for(let i=0;i<13;i++){
    const x0=6+i*5.38,y0=round(18+9*cos(i*4)+4*sin(i*.54));
    for(let j=h+2;j>=y0;j--){
      const u=round(x0+(w*.5-x0)*(j-y0)*.011);
      dot(u,j,0x5f752f);dot(u+1,j,0x415323);
      if((j+i)%6===0){
        const s=(j+i)%12?1:-1;
        for(let a=1;a<=5;a++){
          const col=[0x637d29,0x849b44,0x3d6326][(a+i+j)%3];
          const v=j-round(a*.69);
          dot(u+a*s,v,col);dot(u+a*s,v+1,0x527026);
          if(a<5)dot(u+a*s,v-1,col);
        }
      }
    }
    const c=colors[i%3],b=round(x0);
    for(let j=0;j<7;j++){
      const u=b+round(2.8*sin(j*2*PI/7)),v=y0+round(2.5*cos(j*2*PI/7));
      for(let a=-1;a<=1;a++)for(let t=-1;t<=1;t++)dot(u+a,v+t,c);
    }
    for(let a=-2;a<=2;a++)for(let t=-2;t<=2;t++)if(a*a+t*t<=5)
      dot(b+a,y0+t,t<0?0xffca4a:0xaf5516);
  }
}

// A straight gable sits above each half hip. The four eaves lift near
// the ends, independently of the shallow dip in the ridge.
function roofSet(kit,x,wide){
  const {box,face}=kit;
  const radius=wide?8.71:4.76,half=wide?4.69:3.69;
  const ridge=wide?6.22:3.09,rise=wide?3.34:2.83,eaves=wide?6.43:5.62;
  const hip=.5,step=wide?13:7,across=wide?7:6;
  const reach=t=>ridge+(radius-ridge)*max(0,(t-hip)*2);
  const along=(q,t)=>x+q*(ridge+(reach(t)-ridge)*(q*x<0?.42:1));
  const level=(q,t)=>eaves+rise*(1-t)*(1-t*.494)+q**6*(.39-.19*t+.435*t**3);
  const raised=([a,b,c],h)=>[a,b+h,c];
  function band(a,b,dx,dz,depth,col,cap,stop=false){
    const at=([u,v,w],f)=>[u+f*dx,v,w+f*dz];
    const p=at(a,-1),q=at(b,-1),r=at(b,1),s=at(a,1);
    const A=raised(p,-depth),B=raised(q,-depth),C=raised(r,-depth),D=raised(s,-depth);
    face(A,B,q,p,col,null,.76);face(C,D,s,r,col,null,.76);
    if(stop)face(B,C,r,q,col);
    face(p,q,r,s,cap||col);face(A,B,C,D,col,null,.63);
  }
  // The hips bend in two directions at the corners. Use a normal
  // per triangle there. Reverse the texture bounds for the second
  // half so that all of the channels still meet across the diagonal.
  function skin(a,b,c,d,color,uv,corner){
    if(!corner){face(a,b,c,d,color,uv);return;}
    const [u,v,w,h]=uv;
    face(a,b,c,null,color,uv);
    face(c,d,a,null,color,[u+w,v+h,-w,-h]);
  }
  // Each run of four rolls meets a painted fascia and four short
  // round tails. The soffit uses the same corner points as the tiles.
  function slope(n,top,f,p,out){
    const [dx,dz]=out;
    for(let j=0;j<n;j++){
      const l=j/n*2-1,r=(j+1)/n*2-1;
      const a=p(l,1),b=p(r,1);
      const lower=raised(a,-.154),upper=raised(b,-.154);
      face(lower,upper,b,a,pearl,null,.71);
      const L=raised(lower,-.108),R=raised(upper,-.108);
      face(L,R,upper,lower,stone,null,.7);
      for(let i=0;i<4;i++){
        const m=(i+.5)*.25;
        const u=a[0]+m*(b[0]-a[0]),v=a[1]+m*(b[1]-a[1]),w=a[2]+m*(b[2]-a[2]);
        const tail=.079;
        const point=k=>[u+dz*tail*k,v+tail*(1-k*k)-.014,w-dx*tail*k];
        const A=point(-1),B=point(0),C=point(1);
        const D=[u-.113*dx,v-.037,w-.113*dz];
        face(A,B,C,null,dark);face(A,B,D,null,blue);face(B,C,D,null,teal);
      }
      for(let i=top;i<8;i++){
        const a=p(l,i/8),b=p(r,i/8),c=p(r,(i+1)/8),d=p(l,(i+1)/8);
        const v=roof[1]+(i-top)*roof[3]/(8-top);
        const tile=[roof[0],v,roof[2],roof[3]/(8-top)];
        const lip=raised(d,.047),next=raised(c,.047);
        face(d,c,next,lip,teal,null,.76);
        const corner=i>=4&&(j<2||j>=n-2);
        skin(lip,next,b,a,white,tile,corner);
        skin(raised(d,-.26),raised(c,-.26),raised(b,-.26),raised(a,-.26),f,soffit,corner);
      }
    }
  }
  for(const s of [-1,1]){
    const long=(q,t)=>[along(q,t),level(q,t),s*half*t];
    const end=(q,t)=>[along(s,t),level(1,t)-(.22+.39*(1-t))*(1-q**6),q*half*t];
    slope(step,0,cream,long,[0,s]);
    slope(across,4,pearl,end,[s,0]);
    const gable=q=>[x+s*ridge,level(1,abs(q)*hip),half*q*hip];
    // Gable wall behind the turned-up side ridge. Close the lower
    // edge down to the tops of the beams, also when seen from below.
    for(let i=0;i<8;i++){
      const l=i/4-1,r=l+.25;
      const a=gable(l),b=gable(r),c=end(r,hip),d=end(l,hip);
      if(i===0)face(d,c,b,null,cream,granite,.75);
      else if(i===7)face(d,b,a,null,cream,granite,.75);
      else face(d,c,b,a,cream,granite,.75);
      band(raised(a,.08),raised(b,.08),.107,0,.251,stone,edge);
      band(raised(c,.116),raised(d,.116),.11,0,.189,teal,blue);
      const foot=([u,v,w])=>[u,eaves-.22,w];
      face(foot(c),foot(d),d,c,warm,rafters,.64);
    }
    for(let i=4;i<8;i++){
      const a=long(s,i/8),b=long(s,(i+1)/8);
      band(raised(a,.128),raised(b,.128),.075,-.057,.247,teal,blue,i===7);
      const c=long(-s,i/8),d=long(-s,(i+1)/8);
      band(raised(c,.128),raised(d,.128),.075,.057,.247,teal,blue,i===7);
    }
    const fin=raised(gable(0),.18);
    box(fin[0],fin[1]+.239,0,.264,.456,.286,blue);
    box(fin[0]-s*.128,fin[1]+.429,0,.437,.153,.365,teal);
  }
  for(let i=0;i<16;i++){
    const crown=q=>[x+ridge*q,level(q,0)+.233,0];
    const a=crown(i/8-1),b=crown((i+1)/8-1);
    band(a,b,0,.14,.292,ash,edge);
  }
}

function pier(kit,block,x,z,wide){
  const {box,barrel}=kit;
  const h=wide?5.06:4.35,r=wide?.418:.355,w=2*r+.256;
  block(x,z,w+.04,w+.04,h);
  box(x,.21,z,w,1.2,w,stone,granite);
  box(x,.838,z,w+.049,.123,w+.049,pearl);
  box(x,.939,z,w-.031,.079,w-.031,warm);
  barrel(x,z,[
    [.959,r+.061,ash],[1.089,r+.061,stone],[1.197,r,cream],
    [h-.124,r-.021,ash],[h,r+.04,warm],[h+.088,r+.04]
  ],12);
  box(x,h+.1,z,w+.102,.27,w+.102,cream,granite);
  box(x,h+.234,z,w+.204,.092,w+.204,ash);
}

function frame(kit,block){
  const {box}=kit;
  for(const s of [-1,1]){
    for(const p of [-1,1]){
      pier(kit,block,6.335*s,p*2.224,true);
      pier(kit,block,12.85*s,p*2.04,false);
    }
    box(6.335*s,5.307,0,.807,.491,5.684,pearl,granite);
    box(12.85*s,4.593,0,.731,.454,4.972,pearl,granite);
    box(6.335*s,5.883,0,.594,.681,6.852,chestnut,soffit);
    box(12.85*s,5.014,0,.516,.357,5.52,chestnut);
    box(0,5.307,s*2.224,13.41,.517,.604,cream,granite);
    box(0,5.598,s*2.224,13.826,.099,.727,warm);
    for(const side of [-1,1]){
      box(side*9.613,4.597,s*2.04,6.541,.462,.593,cream,granite);
      box(side*9.613,4.861,s*2.04,6.68,.093,.682,warm);
      box(side*9.766,5.197,s*2.57,7.417,.271,.317,wood);
      box(side*9.62,5.33,s*2.946,7.87,.091,.181,chestnut);
    }
    box(0,6.031,s*2.762,14.131,.292,.411,wood);
    box(0,6.121,s*3.354,14.504,.183,.285,chestnut);
  }
  function brackets(x,z,y,size,s){
    const w=size;
    for(let j=0;j<3;j++){
      const t=(.444+j*.275)*w,h=y+(.097+.149*j)*w;
      box(x,h,z+s*(.066+j*.247)*w,t,.186*w,(.682+j*.108)*w,j===2?wood:chestnut);
      box(x,h+.071*w,z+s*(.424+j*.247)*w,t+.077,.11*w,.184*w,j===0?warm:wood);
    }
  }
  for(const s of [-1,1]){
    for(let i=-4;i<=4;i++)brackets(1.584*i,s*2.224,5.61,1,s);
    for(let i=0;i<4;i++)for(const side of [-1,1])brackets(side*(7.73+i*1.70),s*2.04,4.856,.847,s);
    for(let i=-17;i<=17;i++){
      box(i*.406,6.257,s*3.506,.206,.216,1.26,wood,soffit);
    }
    for(let i=0;i<15;i++)for(const side of [-1,1])
      box(side*(7.349+i*.455),5.404,s*2.982,.184,.182,1.302,wood,soffit);
  }
  // Coffers on the underside of each bay close the hollow roof.
  for(const [x,y,w,d,n] of [[0,6.216,12.73,5.862,8],[-9.7,5.336,6.754,4.938,4],[9.7,5.336,6.754,4.938,4]]){
    box(x,y,0,w,.26,d,cream,rafters);
    for(let i=1;i<n;i++)box(x+w*(i/n-.5),y-.185,0,.16,.146,d,wood);
    for(let s=-1;s<=1;s++)box(x,y-.184,s*d/4,w,.13,.166,wood);
  }
}

// Stations from the covered footway towards the sea. At the fork
// the middle two offsets separate around the boulders and parterres.
// Keep the visible pavers and the walking surface on the same edges.
const walks=[
  [5.14,-5.64,.66,.66,7.34],[13,-6.44,1,1,8.62],
  [21,-7.47,1.57,1.57,10.68],[25,-9.36,1.69,1.69,12.86],
  [30,-9.73,-3.68,8.16,14.36],[36,-9.94,-4.93,8.94,14.62],
  [44,-10.22,-5.22,9.38,14.83],[68,-10.47,-5.47,9.43,14.65],
  [92,-10.7,-5.73,9.29,14.52]
];
function edges(i,v){
  const a=walks[i-1],b=walks[i],t=(v-a[0])/(b[0]-a[0]);
  return [1,2,3,4].map(k=>a[k]+(b[k]-a[k])*t);
}
function paved(u,v){
  if(v<walks[0][0])return false;
  for(let i=1;i<walks.length;i++)if(v<=walks[i][0]){
    const [a,b,c,d]=edges(i,v);
    return a<=u && u<=b || c<=u && u<=d;
  }
  return false;
}
const lift=.113;
function* paving(kit,level){
  function row(i,k,v,j){
    const e=edges(i,v),u=e[k]+(e[k+1]-e[k])*j;
    return [u,level(u,v)+lift,v];
  }
  for(let i=1;i<walks.length;i++){
    const a=walks[i-1][0],b=walks[i][0],n=Math.ceil((b-a)/2.2);
    for(const k of [0,2]){
      const parts=i<6?4:3;
      for(let j=0;j<n;j++){
        const t=a+(b-a)*j/n,r=t+(b-a)/n;
        for(let l=0;l<parts;l++){
          const A=row(i,k,t,l/parts),B=row(i,k,t,(l+1)/parts);
          const C=row(i,k,r,(l+1)/parts),D=row(i,k,r,l/parts);
          kit.face(D,C,B,A,white,pavers);
        }
        for(const outer of [0,1]){
          if(i<=3&&Boolean(k)!==Boolean(outer))continue;
          const A=row(i,k,t,outer),B=row(i,k,r,outer);
          const foot=([x,y,z])=>[x,y-.166,z];
          kit.face(foot(A),foot(B),B,A,stone,null,.73);
        }
      }
    }
    yield;
  }
}

// Pale kerbs and clipped planting in the three diamonds of
// w1159666850. The first island holds the rocks in the gate view.
const islands=[
  [[1.77,27.47],[6.22,31.27],[7.49,37.88],[2.12,42.94],[-3.71,37.18],[-2.33,31.21]],
  [[1.818,44.254],[8.272,53.836],[3.711,60.06],[-.418,60.152],[-4.932,53.454]],
  [[-.418,60.33],[3.711,60.24],[8.226,66.757],[3.737,72.879],[-.626,72.823],[-4.979,66.376]],
  [[-.626,73.0],[3.737,73.06],[8.08,79.325],[1.33,88.515],[-5.114,78.935]]
];
function island(kit,level,block,points,j,flowers){
  const x=points.reduce((a,p)=>a+p[0],0)/points.length;
  const z=points.reduce((a,p)=>a+p[1],0)/points.length;
  const at=(u,v,h)=>[u,level(u,v)+h,v];
  const p=(k,r,y)=>{
    const [u,v]=points[k%points.length];
    return at(x+(u-x)*r,z+(v-z)*r,y);
  };
  block(points,1.18);
  for(let k=0;k<points.length;k++){
    kit.face(p(k,1,-.12),p(k+1,1,-.12),p(k+1,1,.233),p(k,1,.233),ash,null,.73);
    kit.face(p(k,1,.233),p(k+1,1,.233),p(k+1,.961,.221),p(k,.961,.221),cream);
    kit.face(p(k,.961,.221),p(k+1,.961,.221),p(k+1,.961,.171),p(k,.961,.171),stone);
    kit.face(p(k,.965,.19),p(k+1,.965,.19),at(x,z,.19),null,0x846744);
    for(const r of [.726,.545])hedge(k,r,r-.19,r>.61?.83:.634,r>.61?foliage:leaf);
    if(j){
      const A=p(k,.891,.219),B=p(k+1,.891,.219);
      for(let l=0;l<12;l++){
        const u=(l+.46)/12;
        flowers.push([A[0]+(B[0]-A[0])*u,A[2]+(B[2]-A[2])*u,j+l+k]);
      }
    }
  }
  function hedge(k,l,r,h,map){
    const [a,,b]=p(k,l,0),[c,,d]=p(k+1,l,0);
    const n=Math.ceil(Math.hypot(c-a,d-b)/1.08);
    const row=t=>{
      const u=a+(c-a)*t/n,v=b+(d-b)*t/n;
      const pt=(m,y)=>at(x+(u-x)*m,z+(v-z)*m,y);
      const top=h+.043*sin(u*15+v*24);
      return [pt(1,.177),pt(.964,top-.161),pt(.882,top),pt(r/l+.048,top-.042),pt(r/l,.177)];
    };
    let prev=row(0);
    for(let t=1;t<=n;t++){
      const next=row(t);
      for(let q=0;q<4;q++){
        const shade=q===1?white:q===2?0xe0efda:0xb4c79a;
        kit.face(prev[q],next[q],next[q+1],null,shade,map);
        kit.face(prev[q],next[q+1],prev[q+1],null,shade,map);
      }
      prev=next;
    }
  }
  if(j){
    for(let k=0;k<8;k++){
      const a=k*PI/4;
      cluster(kit,level,x+1.31*cos(a),z+1.46*sin(a),1.14,.997,.83+.215*cos(j+2*k),light,k);
    }
    cluster(kit,level,x,z,1.28,1.112,1.31,foliage,19+j);
  }
}

// Halves of each irregular face get separate normals on the rounded
// tops. Use a few flatter profiles for the rough grey boulders.
function cluster(kit,level,x,z,w,d,h,map,k){
  const y=level(x,z),n=7;
  const ring=(q,f,b)=>{
    const a=2*PI*q/n+.23*k,r=f*(1+.153*cos(q*5+k*.79+b));
    return [x+r*w*cos(a)+.182*b*w,y+h*(b+.084*sin(q*9+k)),z+r*d*sin(a)];
  };
  const top=[x+.148*w,y+h,z+.16*d],rock=!map;
  if(rock)map=boulder;
  const col=rock?[0xbcb19d,0x928775,0xb3b1a1,0xada59b][k%4]:white;
  for(let i=0;i<n;i++){
    const j=(i+1)%n;
    const a=ring(i,1,-.08),b=ring(j,1,-.08);
    const c=ring(i,.927,.48),d=ring(j,.927,.48);
    const e=ring(i,rock?.47:.66,.857),f=ring(j,rock?.47:.66,.857);
    kit.face(a,b,d,null,col,map,.615);kit.face(a,d,c,null,col,map,.65);
    kit.face(c,d,f,null,col,map,.81);kit.face(c,f,e,null,col,map,.842);
    kit.face(e,f,top,null,col,map);
  }
}
function blossom(kit,level,u,v,k){
  const angle=(k+.35)*2.71,h=level(u,v)+.147;
  const cap=h+.458+.061*sin(k),stem=k%3===0?0xffe9d9:white;
  for(const a of [angle,angle+PI/2]){
    const x=.357*cos(a),z=.357*sin(a);
    kit.face([u-x,h,v-z],[u+x,h,v+z],[u+x,cap,v+z],[u-x,cap,v-z],stem,spray,.75);
  }
}

function rocks(kit,level){
  const stones=[
    [1.36,35.891,2.198,1.453,2.933],[2.792,34.294,1.592,1.602,1.864],
    [-.631,35.03,.744,.938,.718],[-.29,37.461,1.21,.893,1.57],
    [2.078,37.409,1.423,1.062,1.041],[3.936,36.931,1.219,.938,1.351],
    [.041,33.348,1.046,.834,.84],[1.71,31.762,.73,1.112,1.37],
    [3.08,51.827,1.411,1.61,2.079],[2.158,51.812,.861,1.371,1.415]
  ];
  for(const [i,row] of stones.entries())cluster(kit,level,...row,null,i);
  for(const [i,[u,v]] of [[-1.32,33.81],[4.819,35.3],[3.056,38.434],[-.372,38.722]].entries())
    cluster(kit,level,u,v,.739,.64,.866,light,i+7);
}
function cypress(kit,level,x,z,height){
  const y=level(x,z);
  kit.barrel(x,z,[[y-.23,.176,chestnut],[y+1,.12]],7);
  cluster(kit,level,x,z,.854,.812,height*.788,needles,34);
  cluster(kit,level,x+.067,z,.51,.487,height,needles,37);
}
function lamp(kit,level,block,x,z,s){
  const y=level(x,z),grey=0x868981;
  block(x,z,.542,.542,4.9);
  kit.barrel(x,z,[[y-.214,.261,dark],[y+.115,.261,teal],[y+.186,.199,dark],
    [y+.372,.157,grey],[y+.483,.079,ash],[y+4.592,.058]],8);
  function arm(start,end,rise,tip,d,h,col){
    const p=(a,b,r,t)=>[x+a*s,y+b+t*h*.5,z+r*d*.5];
    const pt=(r,t)=>p(start,rise,r,t),endPt=(r,t)=>p(end,tip,r,t);
    for(const j of [-1,1]){
      kit.face(pt(j,-1),endPt(j,-1),endPt(j,1),pt(j,1),col,null,.76);
      kit.face(pt(-1,j),endPt(-1,j),endPt(1,j),pt(1,j),col);
      const at=j<0?pt:endPt;
      kit.face(at(-1,-1),at(1,-1),at(1,1),at(-1,1),col);
    }
  }
  arm(.01,1.43,4.206,4.631,.068,.071,grey);
  arm(.01,1.17,4.493,4.584,.051,.047,dark);
  arm(1.14,1.95,4.555,4.688,.341,.081,pearl);
  arm(1.04,2.06,4.636,4.807,.376,.105,teal);
  arm(1.17,1.938,4.722,4.851,.265,.067,blue);
}

function palette(T){
  const map=sheet(T);
  const leaves={spring:[158,186,95],summer:[97,141,62],autumn:[198,161,58],bare:[153,126,91]};
  function tintRows(k){
    const colors=[[61,89,62],leaves[k],k==='autumn'?[208,111,59]:k==='bare'?[122,107,72]:[76,115,44],
      k==='autumn'?[217,174,73]:k==='bare'?[164,129,82]:[140,169,63]];
    for(const [i,col] of colors.entries()){
      const [x,y,w,h]=tint(i);
      for(let u=x-3;u<x+w+3;u++)for(let v=y-3;v<y+h+3;v++){
        const p=((127-v)*512+u)*4;
        const grain=(u*113+v*431+u*v*7)%57-28;
        const shade=grain+17*cos(2.72*u+v*.93);
        for(let j=0;j<3;j++)map.image.data[p+j]=max(0,col[j]+shade);
      }
    }
    if(k!=='bare')annuals(map.image.data,k);
    map.needsUpdate=true;
  }
  return {map,tintRows};
}

export function createScenery({T,scene,terrain,sites:[site],collider}){
  const {x,z,y,angle}=site,tx=Math.floor(x/1000),tz=Math.floor(z/1000);
  const a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  const xy=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  let gone=false,mesh,level,job,season,lastDay,tintRows,firstFlower;
  let stage='summer';
  const surface=footprint(site,16,5,93,1);
  surface.floor=(p,q)=>{
    if(!mesh)return;
    const u=(p-x)*c+(q-z)*s,v=(q-z)*c-(p-x)*s;
    if(paved(u,v))return y+level(u,v)+lift;
  };
  function block(u,v,w,d,h){
    bounds.push(footprint({x:x+u*c-v*s,z:z+u*s+v*c,y,angle},w/2,-d/2,d/2,h));
  }
  function border(points,h){
    const pts=points.flatMap(([u,v])=>xy(u,v));
    const xs=pts.filter((_,i)=>i%2===0),zs=pts.filter((_,i)=>i%2);
    bounds.push({pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),low:y-.36,top:y+h});
  }
  function seasonChange(){
    const g=mesh.geometry;
    g.setDrawRange(0,stage==='bare'?firstFlower:g.index.count);
    tintRows(stage);
  }
  function watch(read,now=Date.now()){
    if(!read||gone)return;
    const day=Math.floor((now+32400000)/86400000);
    if(read===season&&lastDay===day)return;
    season=read;lastDay=day;
    const k=read(now,42.244,y).k;
    if(k!==stage){stage=k;if(mesh)seasonChange();}
  }
  function* build(ground){
    const kit=workshop(T,128,[505,12,0,0]);
    kit.place(0,0,0,angle);
    frame(kit,block);yield;
    roofSet(kit,0,true);yield;
    for(const side of [-1,1]){roofSet(kit,side*10.337,false);yield;}
    level=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c)-y;
    yield* paving(kit,level);
    const flowers=[];
    for(const [i,p] of islands.entries()){
      island(kit,level,border,p,i,flowers);yield;
    }
    rocks(kit,level);
    for(const s of [-1,1]){
      const u=s<0?-10.21:13.12;
      cypress(kit,level,u,22.6,3.58);
      block(u,22.6,1.28,1.28,3.71);
      for(const v of [18.86,31,47,63,79,92]){
        const u=v===18.86?(s<0?-9.38:12.48):(s<0?-11.938:16.153);
        lamp(kit,level,block,u,v,-s);
      }
      yield;
    }
    const cut=kit.count;
    for(const row of flowers)blossom(kit,level,...row);
    const geo=kit.finish(),art=palette(T);
    firstFlower=geo.index.array.indexOf(cut);tintRows=art.tintRows;
    const mat=new T.MeshLambertMaterial({vertexColors:true,map:art.map,side:T.DoubleSide,alphaTest:.37});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Haean Park gate';
    mesh.position.set(x,y,z);
    mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    seasonChange();
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=job=tintRows=level=null;
  }};
}
