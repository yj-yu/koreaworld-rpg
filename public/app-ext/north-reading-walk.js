// Open-air lending shelf in Haeju. The photo shows the rack, stacks,
// books and a large tree. The position on this walk is approximate.
// The book jackets and lettering are original illustrations.
import { footprint, plotHeight, workshop } from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';

const {PI,cos,sin,abs,max,min,floor,round,sqrt,hypot}=Math;
const warm=0xe9e3cf,steel=0x64716a,iron=0x515147,paper=0xe3d9b8;
const white=0xffffff,timber=0x786455,dirt=0x544736;
const height=188;
const pages=[5,134,94,49],stone=[108,135,107,48],bark=[224,135,65,48];
const boards=[297,135,64,48],spray=[371,135,112,48];
const jacket=i=>[6+(i%8)*43,5+65*floor(i/8),34,56];
const rib=i=>[350+(i%8)*20,5+65*floor(i/8),12,56];
const sides=[-1,1],spines=[0x684534,0x3e644d,0x897653,0x408484,0x9c4439,0x354753,0xbca163];
const trees=[[4.191,9.171],[-4.56,8.49],[4.6,19.483],[-4.381,18.65],
  [4.368,-9.19],[-4.694,-10.58],[-4.217,-20.132],[4.676,-20.391]];
const seating=[[-3.08,12.872],[3.02,-14.45],[-3.172,-15.79],[3.083,16.281]];

function sheet(T){
  const data=new Uint8Array(512*height*4).fill(255);
  const at=(i,j)=>(height-1-j)*2048+i*4;
  function fill([x,y,w,h],paint){
    for(let j=-3;j<h+3;j++)for(let i=-3;i<w+3;i++){
      const g=((i*73+j*257+i*j*41+61123)%87-43)*.384;
      const col=paint((i+.5)/w,(j+.5)/h,g),k=at(x+i,y+j);
      for(let a=0;a<3;a++)data[k+a]=max(0,min(255,round(col[a])));
    }
  }
  const worn=([r,g,b],t)=>[r+t,g+t,b+t];
  const groove=t=>abs(round(t)-t);
  fill(stone,(u,v,g)=>{
    const i=u*5,j=v*4;
    const f=min(groove(i),groove(j));
    const d=sin(19*floor(i)+36*floor(j))*10;
    return worn([174,167,149],g+d-(f<.035?55:f<.082?11:0));
  });
  fill(bark,(u,v,g)=>{
    const k=41*u+sin(21*v+21*u)*.583+sin(v*7+61*u)*.246;
    const l=7*sin(15*u-13*v)+sin(43*u+4*v)*7;
    const t=groove(k);
    return worn([103,92,79],g+l+(t<.133?-31:sin(k)*12));
  });
  fill(boards,(u,v,g)=>worn([147,124,95],g+sin(50*v+2*u)*11+cos(109*v)*12));
  fill(pages,(u,v,g)=>{
    // Illustrated spread. The outer margins follow the page curl.
    const x=2*u-floor(2*u);
    let col=[231,218,188];
    if(u<.5&&v<.583&&v>.111&&x>.095&&x<.886){
      col=v<.39+.09*sin(13*x)?[150,184,193]:[81,100,119];
      if(v>.493+.055*cos(7*x))col=[56,90,69];
      if(hypot(x-.605,1.22*(v-.218))<.072)col=[218,155,83];
    }else if(v>.119&&v<.899&&x>.096&&x<.89){
      const i=floor(v*22),j=floor(x*18);
      if(v<.216&&u>.5){
        if(x>.231&&x<.759&&groove(x*7)<.396)col=[131,70,49];
      }else if(x<.88-.019*((3*i+21)%7)&&groove(v*22+.5)<.224&&
        groove(18*x)<.426&&(i*j+11*j+7)%11!==0)col=[88,79,71];
    }
    return worn(col,g*.541-52*max(0,1-18*abs(u-.5)));
  });
  covers(fill,worn);
  foliage(data,at);
  const map=new T.DataTexture(data,512,height);
  map.colorSpace=T.SRGBColorSpace;
  map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;
  map.magFilter=T.LinearFilter;map.needsUpdate=true;
  return map;
}

// Nine-unit pen strokes for the short titles on the covers.
function covers(fill,worn){
  const pen={
    바:['00064640','0343','6068','6383'],
    다:['40000646','6068','6383'],
    산:['202114','2144','6065','6282','161878'],
    길:['004044','7074','056566161878'],
    별:['00034340','0242','7074','4171','4373','056566161878'],
    기:['004047','7078'],
    차:['1030','0242','222306','2346','6068','6383']
  };
  // These are strokes on the physical covers. Each pair shares one stamp.
  const stamps=[[pen.바,pen.다],[pen.산,pen.길],[pen.별],[pen.기,pen.차]];
  const ink=stamps.map(title=>title.flatMap((strokes,i)=>{
    const dx=i*10+(2-title.length)*5;
    return strokes.flatMap(line=>{
      const dots=[];
      for(let j=2;j<line.length;j+=2){
        const a=+line[j-2],b=+line[j-1],c=+line[j],d=+line[j+1];
        const n=max(abs(c-a),abs(d-b));
        for(let k=0;k<=n;k++)dots.push([dx+a+(c-a)*k/n,b+(d-b)*k/n]);
      }
      return dots;
    });
  }));
  const sky=[[108,178,182],[224,186,122],[59,81,126],[183,208,196]];
  const band=[[49,99,128],[163,76,49],[136,54,63],[53,96,81]];
  const lemon=[250,216,130],milk=[247,237,211],dark=[45,53,61];
  for(let i=0;i<16;i++){
    const k=i%4,s=floor(i/4),p=(i+1)%4;
    const cloth=s===0?band[k]:s===1?band[p]:s===2?sky[k]:dark;
    const hue=s===2?dark:milk;
    const off=sin(i*17)*.111;
    fill(jacket(i),(u,v,g)=>{
      const x=u*24-2.88,y=v*39-3.68;
      const stamped=x>=-1&&x<20&&y>=-1&&y<=9&&ink[k].some(([a,b])=>abs(x-a)<.531&&abs(y-b)<.557);
      let col=sky[k];
      if(v<.36||v>.935)col=stamped?hue:cloth;
      else if(v<.384||v>.914)col=lemon;
      else if(hypot(u-.68-off,(v-.518)*1.61)<.107)col=k===2?milk:lemon;
      else if(k===0){
        const a=u-.422-off;
        if(v>.731+.021*sin(u*15))col=sin(v*131+13*u)>-.85?band[k]:sky[0];
        if(v>.711&&v<.794-.09*abs(a)&&abs(a)<.321)col=dark;
        if(a>0&&a<.248&&v<.697&&v>.43+a)col=milk;
        if(a<-.027&&v<.683&&v>.457-a*1.34)col=band[1];
      }else if(k===1){
        if(v>.578-.103*sin(6*u+off))col=sky[0];
        if(v>.648+.081*cos(8*u+off))col=band[3];
        if(v>.769+.069*sin(u*5))col=dark;
        if(v>.674&&abs(u-.345-.173*sin(v*21))<.263*(v-.635))col=lemon;
      }else if(k===2){
        const r=hypot(u-.454,(v-.69)*1.61);
        if(r<.197)col=v>.73?band[1]:sky[1];
        if(abs(v-.686+.233*(u-.45))<.014&&abs(u-.45)<.347)col=lemon;
        if(sin(u*178+v*29+21*s)+cos(313*v-u*24)>1.93)col=milk;
      }else{
        if(v>.65+.092*cos(8*u))col=sky[0];
        if(v>.784)col=v<.82?dark:band[3];
        if(v>.615&&v<.764&&u<.921&&u>.101){
          col=v<.689&&abs(round(u*7)-u*7)<.31?milk:band[1];
        }
        if(v>.75&&v<.805&&abs(round(u*4)-u*4)<.184)col=dark;
      }
      return worn(col,g*.54+(u<.081?-36:0));
    });
    fill(rib(i),(u,v,g)=>{
      let col=cloth;
      if(abs(v-.1)<.02||abs(v-.897)<.025)col=lemon;
      else if(v>.561&&v<.82){
        col=v<.72+.087*sin(8*u)?sky[p]:band[k];
        if(abs(u-.39)<.127&&v<.669)col=lemon;
      }else if(v>.172&&v<.488&&abs(u-.5)<.316){
        const a=abs(round(v*(6+i%6))-v*(6+i%6));
        if(k===1&&a<.423&&u>.312&&u<.632)col=hue;
        if(k===2&&abs(u-.358)<.136&&v>.31)col=hue;
        if((a>.164&&a<.307)||(a<.397&&abs(u-.34-.102*sin(i+v*43))<.136))col=hue;
      }
      return worn(col,g*1.1+38*(.273-abs(u-.5)));
    });
  }
}

function shelf({face}){
  // The shelf leans back against the trunk. Rotate boards and their
  // contents together to keep even the thin spines on the boards.
  const a=.149,c=cos(a),s=sin(a);
  const p=(x,y,z)=>[x,y*c+z*s+.041,z*c-y*s];
  function box(x,y,z,w,h,d,col,art,back=true){
    const l=x-w/2,r=x+w/2,t=y+h/2,b=y-h/2,f=z+d/2,k=z-d/2;
    const A=p(l,b,f),B=p(r,b,f),C=p(r,t,f),D=p(l,t,f);
    const E=p(l,b,k),F=p(r,b,k),G=p(r,t,k),H=p(l,t,k);
    face(A,B,C,D,col,art,.869);
    face(D,C,G,H,col);
    face(E,A,D,H,col,null,.694);
    face(B,F,G,C,col,null,.749);
    if(back){
      face(F,E,H,G,col,null,.81);
      face(E,F,B,A,col);
    }
  }
  const row=.211;
  for(const k of sides){
    box(.65*k,.743,0,.022,1.653,.189,warm);
    box(.644*k,-.028,.012,.044,.088,.203,steel);
    box(.638*k,.756,-.093,.022,1.564,.027,steel);
  }
  box(0,.785,-.098,1.264,1.536,.019,0x8f8370);
  for(let j=0;j<=7;j++){
    const y=.071+row*j;
    box(0,y,0,1.28,j===7? .03:.018,.191,warm);
    if(j===7)continue;
    const bottom=y+.0092;
    const cover=j===0? .63:(j%2===0?-.571:.561);
    let l=-.638,r=.638;
    if(j>0){
      const x=cover,w=.114,h=.181;
      if(x>0)r=x-w/2-.007;else l=x+w/2+.007;
      box(x,bottom+h/2,.058,w,h,.038,paper,null,false);
      face(p(x-w/2,bottom,.0778),p(x+w/2,bottom,.0778),
        p(x+w/2,bottom+h,.0778),p(x-w/2,bottom+h,.0778),white,jacket((j*5+2)%16));
    }
    for(let i=0;l<r-.011;i++){
      const pick=(j*223+i*13+i*i*5+floor(i/3))%29;
      const w=min(r-l,j===0? .011+.00052*pick:.021+.000989*pick);
      const h=(j===0? .152:.188)-.00086*pick;
      const f=.075-.00082*((i*17+j*53)%23);
      const lean=pick%7===3? .00121:0,x=l+w-.0018;
      face(p(l,bottom,f),p(x,bottom,f),p(x+lean,bottom+h,f),p(l+lean,bottom+h,f),
        j===0?spines[pick%7]:white,j===0?null:rib((pick+j*2+i)%16),.672);
      if(j>0){
        face(p(l+lean,bottom+h,f),p(x+lean,bottom+h,f),p(x+lean,bottom+h,-.078),
          p(l+lean,bottom+h,-.078),paper);
        for(const k of sides){
          const a=k===1?x:l;
          const A=p(a,bottom,f),B=p(a,bottom,-.077);
          const C=p(a+lean,bottom+h,-.077),D=p(a+lean,bottom+h,f);
          face(k===1?A:B,k===1?B:A,k===1?C:D,k===1?D:C,spines[(i+j)%7]);
        }
      }
      l+=w;
    }
  }
  // Short display shelf. A ledge catches the lower row of jackets.
  box(0,.093,.231,1.412,.085,.324,0x958673);
  box(0,.157,.382,1.418,.048,.021,steel);
  for(const k of sides)box(.632*k,.019,.243,.029,.161,.214,steel);
  for(let i=0;i<10;i++){
    const x=(i-4.5)*.137,y=.137,z=.327-.004*(i%3);
    const w=.063,h=.186+(i%4)*.009;
    const a=p(x-w,y,z),b=p(x+w,y,z),d=p(x-w,y+h,z-.082),c=p(x+w,y+h,z-.082);
    const rear=([u,v,t])=>[u,v-.015,t-.04];
    face(a,b,c,d,white,jacket((7*i+4)%16));
    face(d,c,rear(c),rear(d),paper);
    face(a,d,rear(d),rear(a),spines[i%7]);
    face(c,b,rear(b),rear(c),paper);
    face(rear(b),rear(a),rear(d),rear(c),spines[(i+1)%7]);
  }
}

function foliage(data,at){
  const [x,y,w,h]=spray;
  for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
    const k=at(x+i,y+j);
    const shade=231-35*j/h-((53*i+13*j+43*i*j+12982)%43);
    data[k]=data[k+1]=data[k+2]=shade;data[k+3]=0;
  }
  // Offset each spray so the outer leaves cast a broken shadow.
  for(let i=0;i<426;i++){
    const t=i*2.4,r=sqrt((i+.5)/426)*(1+.087*sin(7*t));
    const px=x+w*.5+r*44*cos(t),py=y+h*.5+r*18*sin(t);
    const a=t+i*.71,c=cos(a),s=sin(a);
    const n=1.934+.623*sin(17*i);
    for(let u=floor(px-4);u<px+4;u++)for(let v=floor(py-4);v<py+4;v++){
      const m=(u-px)*c+(v-py)*s,l=(v-py)*c-(u-px)*s;
      if(abs(m)+l*l*.763<n){
        const b=at(u,v);
        data[b+3]=255;
        if(l>0)for(let j=0;j<3;j++)data[b+j]+=23;
      }
    }
  }
}

function tree(kit,buds,i){
  function limb(p,q,r,l,n,tone,paint=false){
    const [x,y,z]=p,u=q[0]-x,v=q[1]-y,w=q[2]-z;
    const d=hypot(u,w),h=hypot(u,v,w),a=d?w/d:1,b=d?-u/d:0;
    function point([x,y,z],r,j){
      const t=j*2*PI/n,c=r*cos(t),s=r*sin(t);
      return [x+c*a+s*v*b/h,y+(w*a-u*b)*s/h,z+c*b-s*a*v/h];
    }
    for(let j=0;j<n;j++){
      const art=paint?[bark[0]+2+5*j,bark[1]+1,15,bark[3]-2]:null;
      kit.face(point(p,r,j),point(p,r,j+1),point(q,l,j+1),point(q,l,j),tone,art,.79);
    }
  }
  // Low forks on a broad trunk, and lighter twigs above the path.
  const a=i*1.617,h=2.528+.681*cos(i*5.4),d=.181+.023*(i%4);
  const root=[0,-.141,0],mid=[.041*cos(a),1.267,.032*sin(a)];
  const fork=[.209*cos(a),h,.198*sin(a)];
  limb(root,mid,d+.129,d+.021,10,white,true);
  limb(mid,fork,d+.025,d-.029,10,white,true);
  for(let j=0;j<7;j++){
    const k=a+j*2.4,c=cos(k),s=sin(k);
    limb([0,.255,0],[c*.65,-.083,s*.65],.128,.032,5,dirt);
  }
  for(let j=0;j<9;j++){
    const t=a+j*2.4,c=cos(t),s=sin(t);
    const len=.956+.316*sin(t*3.71);
    const y=h+.74+j*.358+.214*sin(t*.6);
    const knee=[fork[0]+c*len,y,fork[2]+s*len];
    const base=[fork[0],h-.139,fork[2]];
    const join=[fork[0]+c*len*.409-.193*s,h+(y-h)*.552,fork[2]+s*len*.426+.243*c];
    limb(base,join,.137,.096,6,white,true);
    limb([join[0],join[1]-.064,join[2]],knee,.094,.067,6,white,true);
    for(let k=-1;k<=1;k++){
      const f=t+k*(.458+.303*sin(j*5.48))+.231;
      const dx=cos(f),dz=sin(f),w=1.184+.488*cos(3*t+2*k);
      const tip=[knee[0]+w*dx,y+1.486+k*.56,knee[2]+w*dz];
      const elbow=[knee[0]+.56*w*dx+.153*dz,knee[1]+.554+k*.262,knee[2]+.514*w*dz-.173*dx];
      limb(knee,elbow,.062,.044,5,dirt);
      limb([elbow[0],elbow[1]-.03,elbow[2]],tip,.045,.024,4,dirt);
      for(let m=-1;m<=1;m+=2){
        const p=[tip[0]+.418*dx+m*.61*dz,tip[1]+.74+m*.125,tip[2]+.418*dz-m*.61*dx];
        limb(tip,p,.024,.008,3,timber);
        limb(p,[p[0]+m*.394*dx,p[1]+.503,p[2]-.33*dz],.009,.002,3,dirt);
      }
      buds.push([i,tip,t+k*3.71]);
    }
  }
}

const shades=[0x9bb173,0x728e55,0xacc87d,0x657f4d];
function leaves({face},[,p,t]){
  const [x,y,z]=p;
  for(let j=0;j<9;j++){
    const a=t+j*2.412,c=cos(a),s=sin(a),r=j===8?0:.836;
    const b=x+r*c,d=z+r*s,h=y+j*.182-.452;
    const w=.962+.284*sin(3*t+j);
    const q=cos(j*8+t)*.92;
    const mark=(l,v)=>[b+c*l+s*v*q,h+v,d+s*l-c*v*q];
    face(mark(-w,-.94),mark(w,-.94),mark(w,.946),mark(-w,.946),shades[j%4],spray,.739);
  }
}

function bench({box,face},open){
  for(const k of sides){
    box(.722*k,.174,0,.18,.469,.49,0xb3af9f);
    box(.722*k,.334,0,.064,.267,.373,steel);
    box(.722*k,.723,-.211,.053,.614,.063,iron);
  }
  for(let j=0;j<4;j++){
    const z=-.18+j*.121;
    box(0,.449,z,2.014,.065,.109,0xbea98c);
    face([-1.007,.4823,z+.054],[1.007,.4823,z+.054],
      [1.007,.4823,z-.054],[-1.007,.4823,z-.054],white,boards);
  }
  for(let j=0;j<3;j++){
    box(0,.665+j*.126,-.196,2.015,.116,.065,white,boards);
    for(const k of sides)box(k*.718,.665+j*.126,-.163,.022,.022,.009,steel);
  }
  if(!open)return;
  // Open book on a slat. Bend each side of the spread over its spine.
  for(const k of sides){
    box(.41+k*.078,.489,.057,.149,.014,.209,0x3e625e);
    for(let i=0;i<6;i++){
      const p=t=>[.41+k*.024*t,.498+.024*sin(.49*t),.057];
      const A=p(i),B=p(i+1);
      const offset=([x,y,z],v)=>[x,y,z+v];
      const l=k===1?A:B,r=k===1?B:A;
      face(offset(l,.102),offset(r,.102),offset(r,-.102),offset(l,-.102),
        white,[pages[0]+(k===1?6+i:5-i)*47/6,pages[1],47/6,pages[3]]);
      for(const v of [-.101,.101]){
        face(offset(A,v),offset(B,v),[B[0],.495,B[2]+v],[A[0],.495,A[2]+v],paper);
      }
    }
  }
}

// Short panels follow the gentle grade on each side of the stone court.
function walk(kit,y){
  for(const k of sides){
    const mark=(u,v)=>[u,y(u,v)+.047,v];
    for(let j=0;j<14;j++){
      const a=(4.831+1.521*j)*k,b=a+1.521*k;
      const lo=min(a,b),hi=max(a,b);
      for(const s of sides){
        const l=min(s*1.87,0),r=max(s*1.87,0);
        kit.face(mark(l,hi),mark(r,hi),mark(r,lo),mark(l,lo),white,stone);
        const t=s*1.87;
        kit.face(mark(t,hi),mark(t,lo),[t,y(t,lo)-.031,lo],[t,y(t,hi)-.031,hi],0x877d70);
      }
      if(j===13){
        for(const s of sides){
          const u=1.87*s;
          kit.face(mark(0,b),mark(u,b),[u,y(u,b)-.04,b],[0,y(0,b)-.04,b],0x988f84);
        }
      }
    }
  }
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,tx=floor(x/1000),tz=floor(z/1000);
  const a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  let mesh,cut,job,first,season,day,gone=false,stage='summer';
  function watch(read,now=Date.now()){
    if(!mesh||!read)return;
    const today=floor((now+32400000)/86400000);
    if(today===day&&season===read)return;
    season=read;day=today;
    const {k}=read(now,site.lat,y);
    if(k===stage)return;
    stage=k;
    const g=mesh.geometry;
    g.setDrawRange(0,k==='bare'?cut:g.index.count);
    if(k==='bare')return;
    const rgb=g.attributes.color;
    const tone=new T.Color(k==='autumn'?0xd99449:0xadc965);
    const palette=shades.map(v=>new T.Color(v));
    for(let j=first;j<rgb.count;j++){
      const cluster=floor((j-first)/4)%9;
      const hue=k==='summer'?palette[cluster%4]:tone;
      const shade=(j-first)%4<2? .739:1;
      const light=k==='summer'?shade:shade*(.93+.066*sin(cluster*13));
      rgb.setXYZ(j,light*hue.r,light*hue.g,light*hue.b);
    }
    rgb.clearUpdateRanges();
    rgb.addUpdateRange(first*3,(rgb.count-first)*3);
    rgb.needsUpdate=true;
  }
  function* build(tile){
    const kit=workshop(T,height,[498,167,0,0]),buds=[];
    const read=plotHeight(tx,tz,tile);
    function place(u,v,turn=0,w=0,d=0,h=0){
      const ox=u*c-v*s,oz=u*s+v*c,level=read(x+ox,z+oz);
      kit.place(ox,level-y,oz,angle+turn);
      if(w){
        const p={x:x+ox,z:z+oz,angle:angle+turn,y:level};
        bounds.push(footprint(p,w*.5,-d*.5,d*.5,h));
      }
    }
    kit.place(0,0,0,angle);
    walk(kit,(u,v)=>read(x+c*u-s*v,z+s*u+c*v)-y);
    place(3.609,9.183,90,1.411,.824,1.664);
    shelf(kit);yield;
    for(const [i,[u,v]]of seating.entries()){
      place(u,v,u<0?-90:90,2.017,.49,1.02);
      bench(kit,i===0);
    }
    yield;
    for(const [i,[u,v]]of trees.entries()){
      place(u,v,0,.57,.57,3.05);
      tree(kit,buds,i);yield;
    }
    first=kit.count;
    for(const b of buds){
      place(...trees[b[0]]);
      leaves(kit,b);
    }
    const g=kit.finish();
    cut=g.index.array.indexOf(first);
    g.setDrawRange(0,g.index.count);
    const model=yield* parkMesh(T,g,first);
    first=model.first;
    mesh=model.mesh;
    mesh.material.map=sheet(T);mesh.material.alphaTest=.383;
    mesh.name='KP Haeju reading walk';
    mesh.position.set(x,y,z);mesh.castShadow=true;mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
