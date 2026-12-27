// Three apartment buildings on Chongbong Street. Keep the mapped outlines
// and floor counts. The sweep on the tallest block is visible from either
// approach to the bridge. See docs/NORTH_PHOTOS.md#chongbong.
import { withShops } from './north-fronts.js';
import homes from './north-homes.js';
export default withShops(Object.assign(draw,homes));

const {abs,min,max,round,hypot,sin,cos,PI,fround}=Math;
const sites=[
  // centre of packed bounds, corners, storeys, main entrance side
  [118445.16,-469604.95,12,13,-1],
  [118447.62,-469710.84,12,10, 1],
  [118486.48,-469739.90, 4,15, 1],
];
const rgb=c=>[c>>16,c>>8&255,c&255].map(t=>(t/255)**2.2);
const milk=rgb(0xf4f0e8),white=rgb(0xfdfbf2),bone=rgb(0xe8ded2),putty=rgb(0xbaafa4);
const ash=rgb(0x988f87),grey=rgb(0xbdb7ae),concrete=rgb(0x8d8881),iron=rgb(0x4e4c4a);
const shadow=rgb(0x494449),smoke=rgb(0x504e51),blue=rgb(0x53778b),haze=rgb(0x8297a0);
const red=rgb(0x984a3b),rose=rgb(0xb46751),wine=rgb(0x743830),rust=rgb(0x864735);
const apricot=rgb(0xefc89e),sand=rgb(0xd2a780),cream=rgb(0xf7e2c0),bronze=rgb(0x99785c);
const signs=[-1,1];

function draw(...args){
  const [b,W,D,coll,base,top,,box,quad,earcut]=args;
  const {pts,k,h}=b,n=pts.length/2;
  if(k!==1 || h<30 || (n!==4 && n!==12))return homes(...args);
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);
    z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const site=sites.find(([u,v,c])=>abs(u-x)<.4 && abs(v-z)<.4 && c===n);
  if(!site || abs(site[3]*3.1-h)>.35)return homes(...args);
  const rows=site[3],datum=top-h;
  const edges=[];
  let area=0,gate;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,u=pts[2*i],v=pts[2*i+1];
    const dx=pts[2*j]-u,dz=pts[2*j+1]-v,len=hypot(dx,dz);
    if(len<1.8)return homes(...args);
    area+=(u-x)*dz-(v-z)*dx;
    edges.push({u,v,len,tx:dx/len,tz:dz/len});
  }
  const orient=area>0?1:-1;
  for(const e of edges){
    e.nx=e.tz*orient;e.nz=-e.tx*orient;
    if(e.nz*site[4]>.93 && (!gate || gate.len<e.len))gate=e;
  }
  if(!gate || gate.len<10)return homes(...args);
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
