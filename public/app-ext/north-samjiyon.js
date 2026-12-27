// Bespoke facades on Chongbong Street. Keep the mapped outlines and
// floor counts. The sweep on the tallest block is visible from either
// approach to the bridge. See docs/NORTH_PHOTOS.md#chongbong.
import { withShops } from './north-fronts.js';
import homes from './north-homes.js';
export default withShops(Object.assign(draw,homes));

const {abs,min,max,round,hypot,sin,cos,PI,fround}=Math;
const sites=[
  // centre of packed bounds, corners, storeys, entrance side, use (default 1)
  [118445.16,-469604.95,12,13,-1],
  [118447.62,-469710.84,12,10, 1],
  [118486.48,-469739.90, 4,15, 1],
  // Either side of the bridge approach. Most have a projecting
  // stairwell on one side and a shallow return on the opposite one.
  [118529.06,-469689.55,12, 4, 1,0],
  [118497.28,-469699.41,12, 4, 1,0],
  [118419.92,-469708.04,12, 4, 1,0],
  [118432.50,-469635.48, 4, 5,-1,1],
  [118405.06,-469646.98, 4, 4,-1,0],
  [118470.84,-469699.41,12, 3, 1,2],
  [118556.55,-469692.56,12, 2, 1,2],
  [118391.79,-469707.02, 8, 2, 1,2],
];
const rgb=c=>[c>>16,c>>8&255,c&255].map(t=>(t/255)**2.2);
const milk=rgb(0xf4f0e8),white=rgb(0xfdfbf2),bone=rgb(0xe8ded2),putty=rgb(0xbaafa4);
const ash=rgb(0x988f87),grey=rgb(0xbdb7ae),concrete=rgb(0x8d8881),iron=rgb(0x4e4c4a);
const shadow=rgb(0x494449),smoke=rgb(0x504e51),blue=rgb(0x53778b),haze=rgb(0x8297a0);
const red=rgb(0x984a3b),rose=rgb(0xb46751),wine=rgb(0x743830),rust=rgb(0x864735);
const apricot=rgb(0xefc89e),sand=rgb(0xd2a780),cream=rgb(0xf7e2c0),bronze=rgb(0x99785c);
const blush=rgb(0xf0d4c7),jade=rgb(0x729896),teal=rgb(0x426e71),mint=rgb(0xc5dbcf);
const tile=rgb(0xc4493c),brick=rgb(0xad392f),cap=rgb(0xde7360);
const signs=[-1,1];

function draw(...args){
  const [b,W,D,coll,base,top,,box,quad,earcut]=args;
  const {pts,k,h}=b,n=pts.length/2;
  if(k>2 || h<6 || (n!==4 && n!==8 && n!==12))return homes(...args);
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);
    z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const site=sites.find(([u,v,c])=>abs(u-x)<.4 && abs(v-z)<.4 && c===n);
  if(!site || k!==(site[5]??1) || abs(site[3]*3.1-h)>.35)return homes(...args);
  const rows=site[3],datum=top-h;
  const edges=[];
  let area=0,gate;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,u=pts[2*i],v=pts[2*i+1];
    const dx=pts[2*j]-u,dz=pts[2*j+1]-v,len=hypot(dx,dz);
    if(len<(rows<6 ? .72:1.8))return homes(...args);
    area+=(u-x)*dz-(v-z)*dx;
    edges.push({u,v,len,tx:dx/len,tz:dz/len});
  }
  const orient=area>0?1:-1;
  for(const e of edges){
    e.nx=e.tz*orient;e.nz=-e.tx*orient;
    if(e.nz*site[4]>.93 && (!gate || gate.len<e.len))gate=e;
  }
  if(!gate || gate.len<(n===8?5:10))return homes(...args);
  if(rows<6)return lowRow(args,edges,gate,n,rows,[x0,z0,x1,z1]);
  const roof=top-(rows===10?1.19:1.604);
  const lobby=datum+3.817,step=(roof-lobby)/(rows-1);
  const counter=args[17];
  if(counter)counter.storey=lobby-.272;
  const g={W,D,box,quad,base,datum,roof,lobby,step,top,rows,win:0};
  for(const e of edges){
    const side=elevation(g,e);
    podium(side,g,e===gate,edges[counter?.edge]===e);
    if(rows===15)sweep(side,g);
    else if(rows===13)terraces(side,g);
    else arch(side,g);
  }
  const tris=earcut(pts),lid=edges.map(e=>W.v(e.u,roof,e.v,0,1,0,grey,5000));
  for(let i=0;i<tris.length;i+=3)W.t(lid[tris[i]],lid[tris[i+1]],lid[tris[i+2]]);
  serviceRoof(g,x,z,gate.tx*site[4],gate.tz*site[4]);
  if(D)coll.push({pts,x0,z0,x1,z1,top,k,gw:false,win:g.win,proceduralFacade:0});
  return true;
}

// Work along the wall in metres. A positive offset faces the street.
// Window cells use the same day and night shader as the other KP flats.
function elevation(g,e){
  const {W,quad,box}=g;
  const {u,v,tx,tz,nx,nz,len}=e;
  const point=(a,y,d)=>[fround(u+a*tx+d*nx),y,fround(v+a*tz+d*nz)];
  function band(B,l,r,b,t,d,tone){
    quad(B,[point(l,b,d),point(r,b,d),point(r,t,d),point(l,t,d)],nx,0,nz,tone,5000);
  }
  function slab(B,l,r,b,t,d,p,tone){
    box(B,...point((l+r)*.5,b,(d+p)*.5),r-l,t-b,p-d,tone,tx,tz,5000,true);
  }
  function windows(l,r,b,t,d,count,levels,paint){
    const first=g.win,phase=(g.rows*2+1)*512+16;
    const V=(a,y,i,j)=>W.v(...point(a,y,d),nx,0,nz,paint,7020,first+i,phase+j);
    W.q(V(l,b,0,0),V(r,b,count,0),V(r,t,count,levels),V(l,t,0,levels));
    g.win+=count*levels;
  }
  // A sloping strip with thickness. End faces are buried in the
  // cornice and plinth or meet the next piece of the same strip.
  function rib(B,l,r,b,t,w,d,p,paint){
    const a=l-w*.5,c=l+w*.5,m=r-w*.5,q=r+w*.5;
    quad(B,[point(a,b,p),point(c,b,p),point(q,t,p),point(m,t,p)],nx,0,nz,paint,5000);
    const h=hypot(t-b,r-l),s=(t-b)/h,j=(l-r)/h;
    quad(B,[point(c,b,d),point(q,t,d),point(q,t,p),point(c,b,p)],s*tx,j,s*tz,bone,5000);
    quad(B,[point(a,b,d),point(m,t,d),point(m,t,p),point(a,b,p)],-s*tx,-j,-s*tz,grey,5000);
  }
  return {...e,band,slab,windows,rib,point};
}

function podium(e,g,gate,shop){
  const {W,D,base,lobby,datum}=g;
  const {band,slab,len:L}=e;
  // Follow the three surveyed approach grades. The northernmost
  // entrance lies just below the middle of its building footprint.
  const a=L/2,y=datum+(gate?(g.rows===13? .296:g.rows===15?-.168:.031):.22);
  band(W,0,L,base,y+.47,0,concrete);
  band(W,0,L,y+.47,lobby-.265,0,putty);
  band(W,0,L,lobby-.265,lobby,0,bone);
  if(shop)return;
  if(gate){
    slab(W,a-3.19,a+3.19,datum-1.32,y+3,-.09,.36,iron);
    slab(W,a-2.56,a+2.56,datum-1.21,y+.059,.13,.814,grey);
    slab(W,a-2.3,a+2.3,y+.056,y+.141,.328,.694,bone);
    if(D){
      slab(D,a-2.544,a+2.544,y-.107,y+.016,.388,1.069,concrete);
      band(D,a-.648,a+.648,y+2.779,y+2.922,.452,bronze);
      for(let j=-2;j<=2;j++){
        const u=a+j*.611;
        slab(D,u-.179,u+.179,y+2.824,y+2.914,.633,1.181,cream);
      }
    }
    slab(W,a-3.43,a+3.43,y+2.92,y+3.32,-.09,1.72,g.rows===15?rose:bronze);
    slab(W,a-3.48,a+3.48,y+3.31,y+3.49,-.19,1.81,white);
    for(const s of signs){
      slab(W,a+s*2.94-.27,a+s*2.94+.27,datum-1.14,y+2.94,.04,1.23,bone);
      band(W,a+s*.646-.575,a+s*.646+.575,y+.19,y+2.1,.45,blue);
      if(!D)continue;
      band(D,a+s*2.013-.495,a+s*2.013+.495,y+.355,y+2.215,.46,haze);
      band(D,a+s*2.94-.156,a+s*2.94+.156,datum-.6,y+.513,1.307,ash);
      slab(D,a+s*.207-.031,a+s*.207+.031,y+.86,y+1.374,.4,.564,cream);
      for(let i=0;i<3;i++){
        const u=a+s*(.433+i*.863);
        band(D,u-.38,u+.38,y+2.326,y+2.712,.486,i===1?haze:blue);
      }
    }
  }
  if(!D)return;
  const n=max(1,round(L/2.682));
  for(let i=0;i<n;i++){
    const m=L*(i+.5)/n,h=min(.935,L/n*.315);
    if(gate && abs(m-a)<3.5+h)continue;
    band(D,m-h-.12,m+h+.12,y+.716,y+2.607,.093,iron);
    for(const s of signs){
      const p=m+s*h*.51;
      band(D,p-h*.44,p+h*.44,y+.832,y+2.485,.169,blue);
    }
    slab(D,m-h-.196,m+h+.196,y+.597,y+.75,-.071,.29,bone);
  }
}

function serviceRoof({W,D,box,roof,top,rows},x,z,c,s){
  // Offset the stair head and the lift machinery from one another.
  const place=(B,u,v,y,t,w,d,color)=>box(B,fround(x+u*c-v*s),y,
    fround(z+u*s+v*c),w,t-y,d,color,c,s,5000,true);
  const wing=rows===15?5.486:-2.729;
  place(W,-.8,wing,roof-.18,top-.127,7.384,5.721,rows===10?red:putty);
  place(W,-.8,wing,top-.127,top,7.903,6.014,white);
  if(!D)return;
  place(D,4.016,-wing,roof-.17,roof+.693,4.046,2.639,concrete);
  place(D,4.016,-wing,roof+.693,roof+.83,4.377,2.926,milk);
  for(const dir of signs){
    place(D,-.8,wing+dir*2.907,roof+.183,top-.274,4.157,.105,iron);
    for(let j=0;j<8;j++){
      const u=j*.518-2.609;
      place(D,u,wing+dir*2.993,roof+.178,top-.252,.107,.098,putty);
    }
  }
}

// The fifteen-storey block has one broad white curve on each long
// face. Both start near the street and reach the roof at the far end.
function sweep(e,g){
  const {W,D,lobby:y,roof:t,step}=g;
  const {len:L,nz,tz,band,windows,rib,slab}=e;
  const end=abs(nz)>.8,facesStreet=nz>0;
  const n=g.rows-1;
  const edge=tz>0;
  const strip=(p,q,b,h,d,color,B=W)=>band(B,edge?p:L-q,edge?q:L-p,b,h,d,color);
  if(end){
    const tint=facesStreet?rose:cream;
    const a=facesStreet?3.582:1.306;
    band(W,0,L,y,t,0,tint);
    windows(a,L-a,y,t,.095,facesStreet?4:6,n,facesStreet?bone:putty);
    for(const s of signs){
      const m=L*.5+s*(L*.5-a*.7);
      slab(W,m-.268,m+.268,y-.21,t+.237,-.095,.515,white);
    }
    if(facesStreet){
      slab(W,L/2-1.172,L/2+1.172,y,t,-.187,.296,red);
      if(D)for(let j=0;j<n;j++){
        const m=y+step*j;
        band(D,L/2-.464,L/2+.464,m+.766,m+step-.388,.408,iron);
        band(D,L/2-.354,L/2+.354,m+.858,m+step-.479,.464,blue);
      }
    }
  }else{
    const a=L-6.179;
    const arc=q=>L-3.079-(L-5.168)*Math.pow(q,1.898);
    band(W,0,L,y,t,0,cream);
    windows(edge? .221:L-a,edge?a:L-.221,y,t,.095,7,n,smoke);
    strip(a,L-.676,y,t,.121,rose);
    strip(a,a+.758,y,t,.23,wine);
    for(let j=0;j<n;j++){
      const b=y+j*step;
      strip(.122,a,b,b+.487,.246,bone);
      strip(.136,a,b+.471,b+.643,.302,white);
      if(D){
        strip(a+1.633,L-1.535,b+.797,b+step-.304,.215,iron,D);
        strip(a+1.795,L-1.71,b+.899,b+step-.456,.333,haze,D);
        strip(a+2.949,a+3.07,b+.836,b+step-.392,.405,bone,D);
        const q=edge? .134:L-a;
        slab(D,q,q+a-.213,b+.237,b+.421,.067,.558,white);
        band(D,q,q+a-.213,b+1.014,b+1.133,.527,grey);
      }
    }
    for(const f of [.195,.518,.79]){
      const m=a*f;
      strip(m-.098,m+.098,y,t,.16,ash);
    }
    const k=28;
    for(let j=0;j<k;j++){
      const lo=arc(j/k),hi=arc((j+1)/k),b=y+j/k*(t-y),h=y+(j+1)/k*(t-y);
      rib(W,edge?lo:L-lo,edge?hi:L-hi,b,h,1.177,.067,.974,white);
      if(D)rib(D,edge?lo:L-lo,edge?hi:L-hi,b,h,.185,.977,1.076,milk);
    }
    const u=edge?arc(1):L-arc(1);
    slab(W,u-1.094,u+1.094,t-.073,t+.91,-.417,.906,white);
  }
  slab(W,0,L,t-.338,t+.168,-.185,.44,bone);
}

// Deep shadow below each balcony, a pale lip and translucent-looking
// blue-grey infill. The long rails stay visible when the uprights retire.
function balconies(e,g,l,r,paint){
  const {W,D,lobby:y,rows,step}=g;
  const {band,slab}=e;
  for(let i=0;i<rows-1;i++){
    const b=y+i*step;
    slab(W,l,r,b-.183,b+.114,-.031,1.04,paint);
    band(W,l+.164,r-.164,b+.106,b+.864,.957,blue);
    band(W,l+.164,r-.164,b+.866,b+.979,1.012,bone);
    if(!D)continue;
    const n=Math.ceil((r-l)/1.467);
    for(let j=0;j<=n;j++){
      const a=l+.148+(r-l-.296)*j/n;
      band(D,a-.044,a+.044,b+.085,b+.904,1.038,j===0||j===n?milk:grey);
    }
    for(const a of [l,r-.136])slab(D,a,a+.136,b+.087,b+.98,.186,1.032,putty);
    band(D,l+.086,r-.086,b+1.034,b+1.123,.985,iron);
  }
}

function terraces(e,g){
  const {W,D,lobby:y,roof:t,rows,step}=g;
  const {len:L,band,slab,windows,nx,nz}=e;
  const front=nz<-.82,wide=L>12,side=abs(nx)>.82;
  const tint=wide?(side?putty:cream):L<4?milk:apricot;
  if(L<4){
    band(W,0,L,y,t,0,L<2.94?bone:bronze);
    if(D)for(let i=0;i<rows-1;i++){
      const b=y+i*step;
      band(D,0,L,b-.01,b+.215,.082,putty);
    }
  }else if(wide && side){
    const back=nx>0;
    const a=back?1.14:L-6.648;
    const b=back?6.648:L-1.14;
    band(W,0,L,y,t,0,tint);
    windows(a,b,y,t,.109,2,rows-1,shadow);
    balconies(e,g,a-.31,b+.31,white);
    const l=back?b+.42:1.264,r=back?L-1.264:a-.42;
    windows(l,r,y,t,.119,3,rows-1,sand);
    for(const u of [l-.197,r+.197]){
      slab(W,u-.224,u+.224,y-.273,t+.407,-.11,.531,milk);
    }
    if(D)for(let i=0;i<rows-1;i++){
      const h=y+i*step;
      slab(D,l,r,h+.067,h+.237,.083,.46,cream);
    }
  }else if(wide){
    band(W,0,L,y,t,0,front?bronze:apricot);
    for(const s of signs){
      const a=s<0? .37:L-5.476;
      windows(a,a+5.106,y,t,.136,2,rows-1,front?smoke:bone);
      if(front)balconies(e,g,a-.247,a+5.353,milk);
    }
    const m=L/2;
    slab(W,m-1.337,m+1.337,y-.048,t+.881,-.117,.55,milk);
    band(W,m-.733,m+.733,y,t,.614,red);
    if(D)for(let i=0;i<rows-1;i++){
      const b=y+i*step;
      band(D,m-.642,m+.642,b+.562,b+step-.243,.692,shadow);
      band(D,m-.53,m+.53,b+.665,b+step-.347,.765,haze);
      band(D,m-.043,m+.043,b+.63,b+step-.266,.852,white);
    }
  }else{
    windows(0,L,y,t,0,max(1,round(L/2.87)),rows-1,tint);
    if(D)slab(D,.228,.807,y,t,-.24,.293,milk);
  }
  slab(W,0,L,t-.387,t+.108,-.209,.427,bone);
  if(wide)slab(W,.262,L-.262,t+.09,t+.343,-.316,.073,ash);
}

function arch(e,g){
  const {W,D,lobby:y,roof:t,rows,step}=g;
  const {len:L,band,point,windows,slab,nx,nz}=e;
  const storeys=rows-1,m=L*.5;
  if(abs(nx)>.82 && L>10){
    const width=2.368;
    band(W,0,L,y,t,0,rose);
    for(const s of signs){
      const l=s<0? .427:m+width,r=s<0?m-width:L-.427;
      windows(l,r,y,t,.089,2,storeys,bone);
      const a=s<0?m-width:m+width;
      slab(W,a-.185,a+.185,y,t-.083,-.097,.512,white);
    }
    windows(m-width+.225,m+width-.225,y,t-.032,.143,2,storeys,wine);
    // A small plaster arch over the two window columns.
    const height=j=>t-.123+.922*sin(j*PI/14);
    for(let i=0;i<14;i++){
      const a=m-width+2*width*i/14,b=a+2*width/14;
      const high=height(i+1),low=height(i);
      const slope=low-high,s=hypot(b-a,slope);
      g.quad(W,[point(a,low-.282,.515),point(b,high-.282,.515),point(b,high+.184,.515),point(a,low+.184,.515)],nx,0,nz,white,5000);
      for(const sign of signs){
        const h=sign<0?-.282:.184,q=sign*slope/s;
        g.quad(W,[point(a,low+h,-.314),point(a,low+h,.515),point(b,high+h,.515),point(b,high+h,-.314)],
          e.tx*q,sign*(b-a)/s,e.tz*q,sign<0?grey:milk,5000);
      }
    }
    if(D){
      for(let i=0;i<storeys;i++){
        const b=y+i*step;
        band(D,.138,L-.138,b+.017,b+.228,.245,white);
      }
    }
  }else if(nz>.8 && L>9){
    const w=L*.5-1.477;
    band(W,0,L,y,t,0,red);
    windows(m-w,m+w,y,t,.095,3,storeys,putty);
    balconies(e,g,m-w-.194,m+w+.194,bone);
    for(const s of signs){
      const a=m+s*(w+.315);
      slab(W,a-.192,a+.192,y,t+.394,-.092,.417,cream);
    }
  }else if(L>=5){
    windows(0,L,y,t,0,round(L/2.803),storeys,abs(nx)>.8?red:cream);
    if(D)for(let i=0;i<storeys;i++){
      const b=y+i*step;
      band(D,0,L,b,b+.216,.08,bone);
    }
  }else band(W,0,L,y,t,0,wine);
  slab(W,0,L,t-.235,t+.103,-.216,.466,milk);
}

function lowRow(args,edges,gate,corners,rows,limits){
  const [b,W,D,coll,base,top,height,box,quad]=args;
  const datum=top-b.h,oct=corners===8;
  const rise=oct?1.24:rows===2?1.06:rows===3?1.38:rows===4?1.592:1.805;
  const roof=top-rise,lobby=datum+(rows<3?2.95:3.236);
  const counter=args[17],step=(roof-lobby)/(rows-1);
  if(counter){
    counter.storey=lobby-.064;
    counter.ceiling=roof-.22;
  }
  const paint=oct?rose:rows<=3?cream:rows===5?blush:bone;
  const g={W,D,box,quad,base,datum,roof,lobby,step,top,rows,win:0,oct,paint};
  const sides=edges.map(e=>elevation(g,e));
  for(let i=0;i<sides.length;i++){
    const side=sides[i],door=edges[i]===gate;
    lowFacade(side,g,door,counter?.edge===i,height);
  }
  const ridge=oct?lanternRoof(g,sides):hipRoof(g,sides,gate);
  if(D){
    const [x0,z0,x1,z1]=limits;
    coll.push({pts:b.pts,x0,z0,x1,z1,top,k:b.k,ridge,gw:false,win:g.win,proceduralFacade:0});
  }
  return true;
}

// The narrow returns are solid plaster. Keep the recessed gallery and
// its main slab in the wall mesh. Mullions and railings fade with detail.
function lowFacade(e,g,door,shop,height){
  const {W,D,base,datum,lobby:y,step,roof:t,rows,oct,paint}=g;
  const {len:L,band,slab,windows,nz}=e,m=L*.5;
  const long=L>=10,s=rows-1,light=oct?cream:rows<4?jade:apricot;
  const tint=rows<4?teal:rust;
  band(W,0,L,base,datum+.57,0,ash);
  band(W,0,L,datum+.57,y,0,rows<4?mint:putty);
  if(L<2.61)band(W,0,L,y,t,0,paint);
  else if(door && long){
    const r=L>15?2.214:1.574;
    const slots=max(1,round((m-r)/2.7));
    windows(0,m-r,y,t,0,slots,s,paint);
    windows(m+r,L,y,t,0,slots,s,paint);
    band(W,m-r,m+r,y,t,0,tint);
    windows(m-r+.276,m+r-.276,y,t,.171,rows>=4?2:1,s,light);
    for(const side of signs){
      const a=m+side*(r-.123);
      slab(W,a-.142,a+.142,y,t,-.045,.363,white);
    }
    if(rows>=3){
      for(let j=0;j<s;j++){
        const b=y+step*j;
        for(const side of signs){
          const a=side<0?m-r+.054:m+r+.021;
          const l=side<0?a-(m-r)/slots:a,b1=l+(m-r)/slots-.093;
          slab(W,l-.07,b1+.07,b-.066,b+.091,-.08,.951,white);
          if(!D)continue;
          slab(D,l,b1,b+.092,b+.507,.788,.889,light);
          slab(D,l,b1,b+.768,b+.846,.772,.928,tint);
          for(let k=0;k<=4;k++){
            const u=l+.057+(b1-l-.114)*k/4;
            band(D,u-.026,u+.026,b+.477,b+.787,.869,iron);
          }
          for(const u of [l,b1])slab(D,u-.054,u+.054,b,b+.785,.163,.883,bone);
        }
      }
    }
  }else{
    windows(0,L,y,t,0,oct?2:max(1,round(L/2.825)),s,paint);
    if(oct || (long && abs(nz)<.33)){
      const a=min(.46,L*.12);
      for(const p of [a,L-a]){
        slab(W,p-.174,p+.174,y,t,-.028,.211,oct?cream:blush);
      }
    }
  }
  band(W,0,L,t-.135,t,.057,putty);
  slab(W,-.038,L+.038,t-.23,t-.076,-.039,.316,white);
  if(D){
    band(D,0,L,y-.173,y+.035,.082,cream);
    for(let j=1;j<s;j++){
      const b=y+step*j;
      band(D,0,L,b-.113,b+.072,.079,white);
    }
    if(oct){
      slab(D,-.081,L+.081,y-.211,y+.028,.025,.402,teal);
      band(D,-.065,L+.065,y-.184,y-.131,.453,cream);
      slab(D,-.043,L+.043,t-.427,t-.24,.05,.362,cream);
      for(let i=0;i<11;i++){
        const u=(i+.5)*L/11;
        band(D,u-.063,u+.063,t-.403,t-.291,.427,wine);
      }
      for(const p of [.456,L-.456]){
        slab(D,p-.229,p+.229,t-.705,t-.419,.04,.357,white);
        band(D,p-.122,p+.122,t-.628,t-.48,.405,teal);
      }
    }else if(long && abs(nz)>.87){
      // The upright downpipes pass through matching clips on the plaster.
      for(const u of [.246,L-.246]){
        slab(D,u-.071,u+.071,datum+.341,t-.132,.05,.216,grey);
        for(let j=0;j<s;j++){
          const b=y-.483+step*j;
          band(D,u-.117,u+.117,b,b+.085,.286,smoke);
        }
        slab(D,u-.079,u+.079,datum+.316,datum+.475,.104,.419,concrete);
      }
    }
    lowFront(e,g,door && !shop,shop,height);
  }
}

function lowFront(e,g,door,shop,height){
  const {D,base,datum,lobby,rows,oct}=g;
  const {len:L,band,slab,point}=e;
  if(L<2.575)return;
  const m=L*.5,t=lobby-.237,tint=rows<4?teal:wine;
  const [x,,z]=point(m,0,.673),y=min(t-2.181,height(x,z));
  // The existing sign and glazed counter can take up to 5.4 m either
  // side of the centre. Keep the outer bays of longer facades glazed too.
  const opening=shop?5.72:door?2.13:0;
  const bays=max(1,round(L/2.684));
  for(let i=0;i<bays;i++){
    const a=L*(i+.5)/bays,w=min(.974,L/bays*.347);
    if(opening && abs(a-m)<opening+w)continue;
    const bottom=max(datum+.596,y+.678);
    if(t-bottom<.768)continue;
    band(D,a-w-.136,a+w+.136,bottom,t-.12,.059,iron);
    for(const side of signs){
      const p=a+side*w*.526;
      band(D,p-.462*w,p+.462*w,bottom+.09,t-.248,.109,oct?blue:haze);
    }
    band(D,a-w,a+w,t-.59,t-.523,.148,white);
    slab(D,a-w-.189,a+w+.189,bottom-.113,bottom+.041,-.066,.217,cream);
  }
  if(!door)return;
  const mid=t-.571;
  slab(D,m-1.567,m+1.567,base,t,-.041,.248,iron);
  for(const side of signs){
    const a=m+side*.463;
    band(D,a-.406,a+.406,y+.166,mid,.316,blue);
    band(D,a-.406,a+.406,y+.182,y+.456,.362,tint);
    const l=m+side*1.182;
    band(D,l-.181,l+.181,y+.438,mid,.324,haze);
    const u=m+side*.217;
    slab(D,u-.031,u+.031,y+.79,y+1.234,.299,.403,bronze);
    const p=m+side*1.734;
    slab(D,p-.185,p+.185,base,t,-.094,.761,white);
    slab(D,p-.225,p+.225,base,y+.406,-.109,.826,concrete);
  }
  band(D,m-1.351,m+1.351,mid+.103,t-.093,.307,haze);
  slab(D,m-2.115,m+2.115,t-.117,t+.105,-.042,1.354,tint);
  slab(D,m-2.172,m+2.172,t+.105,t+.219,-.062,1.42,milk);
  slab(D,m-1.591,m+1.591,y-.451,y+.107,.119,1.117,grey);
  slab(D,m-1.463,m+1.463,y+.1,y+.167,.218,.782,bone);
}

// The metal roof panels meet the same ridge that the player walks on.
// Each upright seam follows the pitch of its panel up to a hip or ridge.
function hipRoof(g,sides,{tx:c,tz:s}){
  const {W,D,quad,box,roof:y,top,rows}=g;
  const rise=top-y;
  let a=Infinity,b=-Infinity,h=Infinity,k=-Infinity;
  for(const {u,v} of sides){
    const l=u*c+v*s,d=v*c-u*s;
    a=min(a,l);b=max(b,l);h=min(h,d);k=max(k,d);
  }
  const x=((a+b)*c-(h+k)*s)/2,z=((a+b)*s+(h+k)*c)/2;
  const U=(b-a)/2+.384,V=(k-h)/2+.384;
  const inset=min(U*.794,V*.79),r=U-inset;
  const pt=(l,t,d)=>[fround(x+l*c-d*s),t,fround(z+l*s+d*c)];
  const ledge=(B,l,b,d,w,h,t,color)=>box(B,...pt(l,b,d),w,h,t,color,c,s,5000,true);
  ledge(W,0,y-.188,0,2*U,.188,2*V,cream);
  ledge(W,0,y-.079,0,2*U+.093,.109,2*V+.093,wine);
  ledge(W,0,top-.026,0,2*r+.174,.146,.235,tile);
  for(const j of signs){
    const l=hypot(inset,rise),v=hypot(V,rise);
    const e=pt(j*U,y,-V),f=pt(j*U,y,V),peak=pt(j*r,top,0);
    const id=p=>W.v(...p,c*j*rise/l,inset/l,s*j*rise/l,brick,5000);
    W.t(id(e),id(j>0?peak:f),id(j>0?f:peak));
    quad(W,[pt(-U,y,j*V),pt(U,y,j*V),pt(r,top,0),pt(-r,top,0)],
      -s*j*rise/v,V/v,c*j*rise/v,tile,5000);
    if(rows>=4)for(const shift of j>0?signs:[0])dormer(g,pt,c,s,U*.373*shift,V,j);
    if(!D)continue;
    // Folded caps, standing seams, and a continuous snow guard.
    ledge(D,0,y+.062,j*(V-.276),U*2-.941,.104,.112,brick);
    for(const side of signs){
      const rib=(q,d,t,w)=>pt(j*(U-q),t,side*(d+w));
      quad(D,[rib(0,V,y+.05,-.126),rib(0,V,y+.05,.094),
        rib(inset,0,top+.063,.094),rib(inset,0,top+.063,-.126)],
        0,1,0,cap,5000);
    }
    const n=round(2*U/.9);
    for(let i=1;i<n;i++){
      const u=(i/n*2-1)*U,m=min(1,(U-abs(u)-.127)/inset);
      if(m<.046)continue;
      const d=j*V*(1-m),t=y+m*rise;
      quad(D,[pt(u-.033,y+.037,j*V),pt(u+.033,y+.037,j*V),
        pt(u+.033,t+.037,d),pt(u-.033,t+.037,d)],
        -s*j*rise/v,V/v,c*j*rise/v,cap,5000);
    }
    const nEnd=round(2*V/.938);
    for(let i=1;i<nEnd;i++){
      const d=(i/nEnd*2-1)*V,m=(V-abs(d)-.121)/V;
      const u=(U-inset*m)*j,t=y+m*rise;
      quad(D,[pt(j*U,y+.041,d-.034),pt(j*U,y+.041,d+.034),
        pt(u,t+.041,d+.034),pt(u,t+.041,d-.034)],
        c*j*rise/l,inset/l,s*j*rise/l,rose,5000);
    }
    if(rows<3 && j<0)continue;
    const u=j*(r-.632),d=V*.376;
    ledge(D,u,top-rise*.652,d,.857,rise*.584,.641,blush);
    ledge(D,u,top-rise*.074,d,.937,.117,.736,wine);
    for(let i=-1;i<=1;i++)ledge(D,u+i*.276,top-rise*.022,d,.095,.182,.583,concrete);
    ledge(D,u,top-rise*.022+.176,d,1.072,.114,.806,brick);
  }
  return [x-c*r,z-s*r,x+c*r,z+s*r,rise,V,inset,false];
}

// A short gable springs from the eaves and dies into the main pitch.
// The windows are recessed behind the front edge of the two roof leaves.
function dormer(g,pt,c,s,a,V,j){
  const {W,D,roof:y,top,quad}=g,rise=top-y;
  const w=1.252,lip=rise*.538,height=rise*.846,z=.882*V;
  const at=(x,h,d=z)=>pt(a+x,y+h,j*d);
  const nx=-s*j,nz=c*j;
  quad(W,[at(-w,.031),at(w,.031),at(w,lip),at(-w,lip)],nx,0,nz,blush,5000);
  const face=p=>W.v(...p,nx,0,nz,cream,5000);
  W.t(face(at(-w*j,lip)),face(at(w*j,lip)),face(at(0,height)));
  for(const side of signs){
    const x=side*w;
    const A=at(x,.055),B=at(x,lip),C=at(x,lip,V*.429);
    const cheek=p=>W.v(...p,c*side,0,s*side,bone,5000);
    if(side*j>0)W.t(cheek(A),cheek(C),cheek(B));
    else W.t(cheek(A),cheek(B),cheek(C));
    const h=height+.066,l=lip-.011,r=x*1.118;
    const len=hypot(r,h-l),q=side*(h-l)/len;
    quad(W,[at(0,h,z+.195),at(r,l,z+.195),at(r,l,V*.089),at(0,h,V*.089)],
      c*q,abs(r)/len,s*q,brick,5000);
    if(!D)continue;
    quad(D,[at(0,h-.117,z+.19),at(r,l-.117,z+.19),at(r,l,z+.19),at(0,h,z+.19)],
      nx,0,nz,white,5000);
    const left=side<0?-.86:.045;
    const pane=(x0,x1,y0,y1,depth,col)=>quad(D,[at(x0,y0,z+depth),at(x1,y0,z+depth),
      at(x1,y1,z+depth),at(x0,y1,z+depth)],nx,0,nz,col,5000);
    pane(left-.038,left+.841,rise*.164,lip-.042,.059,iron);
    pane(left+.04,left+.768,rise*.213,lip-.159,.114,blue);
  }
}

// The small octagonal corner building has an individual facet above
// each bay, with a folded edging around the outside and a cap at the apex.
function lanternRoof(g,sides){
  const {W,D,top,roof:y,box,quad}=g;
  const rise=top-y;
  let x=0,z=0;
  for(const {u,v} of sides){x+=u/8;z+=v/8;}
  const eaves=sides.map(({u,v})=>[fround(x+(u-x)*1.076),y,fround(z+(v-z)*1.076)]);
  const peak=[fround(x),top,fround(z)];
  let extent=0;
  for(let i=0;i<8;i++){
    const a=eaves[i],b=eaves[(i+1)%8],{nx,nz}=sides[i];
    const d=nx*(a[0]-x)+nz*(a[2]-z),l=hypot(d,rise);
    const id=p=>W.v(...p,nx*rise/l,d/l,nz*rise/l,i%2?brick:tile,5000);
    W.t(id(a),id(b),id(peak));
    extent+=d/8;
    const lower=p=>[p[0],y-.234,p[2]];
    quad(W,[a,b,lower(b),lower(a)],nx,0,nz,milk,5000);
    if(!D)continue;
    const run=hypot(a[0]-x,a[2]-z),c=(a[0]-x)/run,s=(a[2]-z)/run;
    const lip=(p,j)=>[fround(p[0]-j*.079*s),p[1]+.045,fround(p[2]+j*.079*c)];
    quad(D,[lip(a,-1),lip(a,1),lip(peak,1),lip(peak,-1)],0,1,0,cap,5000);
    const shelf=i=>[fround(i[0]-nx*.928),y-.232,fround(i[2]-nz*.928)];
    quad(D,[lower(a),lower(b),shelf(b),shelf(a)],0,-1,0,putty,5000);
  }
  box(W,x,top-.102,z,.715,.172,.715,wine,1,0,5000,true);
  box(W,x,top+.036,z,.478,.193,.478,cap,1,0,5000,true);
  return [x-.04,z,x+.04,z,rise,extent,extent,false];
}
