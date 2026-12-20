// Habiro at the fork of Chonthae and Chilsong valleys. The unnamed
// roof w401759081 anchors the main hall. Terrace heights, the approach
// span and the spacing of the three outbuildings are photo estimates.
import {sin,cos,PI,TAU,DEG,mix,tint} from './model-kit.mjs';

const sides=[-1,1];
const fac=0xffffff,red=0xa54134,dark=0x692e27,beam=0x61744f,gold=0xe4be7a;
const lime=0xe5dfca,grey=0xa6a29a,granite=0xbcb5a6;
const abs=Math.abs,pow=Math.pow;
const jitter=n=>sin(342.84*n+16.2*cos(8329.65*n));
function texture(slot,x,y,r,b){
  const uv=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [slot,[uv(x,b),uv(r,b),uv(r,y),uv(x,y)]];
}
const dragon=texture(7,4,4,125,69),tiger=texture(7,130,4,252,69);
const panels=[5,43,81].map(x=>texture(7,x,73,x+34,146));
const signs=[72,121,170,213].map((y,i)=>texture(7,117,y,253,y+(i<2?45:39)));
const lattice=texture(7,5,151,36,250),small=texture(7,40,152,70,250);
const grille=texture(7,6,153,35,235),plaster=texture(7,76,152,111,250);
const tiles=texture(8,4,5,252,105),lotus=texture(8,5,109,250,135);
const bands=texture(8,5,140,93,175),caps=texture(8,99,140,133,175),painted=texture(8,137,139,252,176);
const wood=texture(8,4,181,71,251),coats=texture(8,77,181,144,251),ceiling=texture(8,150,179,203,232),green=texture(8,207,180,253,251);
const ashlar=texture(9,5,5,126,112),rock=texture(9,132,4,252,111),fir=texture(9,4,118,113,192);
const bark=texture(9,120,118,161,252),burn=texture(9,168,118,251,182),leaves=texture(9,168,190,251,251),sand=texture(9,4,199,114,251);

function skin(m,a,b,c,d,col,patch,cols=1,rows=1) {
  if(!m.near||cols<=1&&rows<=1)return m.face(a,b,c,d,col,...patch);
  for(let j=0;j<rows;j++){
    const u=j/rows,v=(j+1)/rows;
    const p=mix(a,d,u),q=mix(b,c,u),r=mix(b,c,v),s=mix(a,d,v);
    for(let i=0;i<cols;i++){
      const f=i/cols,g=(i+1)/cols;
      m.face(mix(p,q,f),mix(p,q,g),mix(s,r,g),mix(s,r,f),col,...patch);
    }
  }
}
function wall(m,x,z,w,y,t,col,patch=plaster,n=1){
  if(!(w>0&&t>y))return;
  const a=x-w/2,b=x+w/2;
  skin(m,[a,y,z],[b,y,z],[b,t,z],[a,t,z],col,patch,n);
}
function slab(m,x,z,w,d,y,t,color,side,top=rock,cap=color,repeat=4.5){
  const c=x-w/2,e=x+w/2,b=z-d/2,f=z+d/2;
  const p=[[c,y,f],[e,y,f],[e,y,b],[c,y,b]],q=p.map(([a,,u])=>[a,t,u]);
  const nx=Math.max(1,Math.round(w/repeat)),nz=Math.max(1,Math.round(d/repeat)),ny=Math.max(1,Math.round((t-y)/2.2));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    skin(m,p[i],p[j],q[j],q[i],i%2?tint(color,.94):color,side,i%2?nz:nx,ny);
  }
  if(top)skin(m,...q,cap,top,nx,nz);
}
function crossbar(m,x,z,w,d,y,h,col,patch=painted,n=1){
  m.box(x,z,w,d,y,y+h,col);
  wall(m,x,z+d*.5+.022,w,y,y+h,fac,patch,n);
}
function plaque(m,x,z,w,h,cy,i){
  m.box(x,z,w+.062,.08,cy-h/2-.032,cy+h/2+.032,0x603428);
  wall(m,x,z+.06,w,cy-h/2,cy+h/2,fac,signs[i]);
}
function col(m,x,z,y,t,w,round=false){
  slab(m,x,z,w*1.48,w*1.33,y-.04,y+.09,0xfaf2df,rock,rock,fac);
  if(round)m.disc(x,z,w*.53,y+.09,t,red,m.near?10:6);
  else slab(m,x,z,w,w,y+.09,t,0xeaccc6,coats,null);
  if(m.near){
    m.box(x,z,w+.07,w+.06,t-.1,t+.03,dark);
    for(let k=0;k<4;k++)m.frame(x,z,k*PI/2,()=>wall(m,0,w*.55+.035,w+.05,t-.235,t-.1,0xe8ded0,painted));
  }
}
function door(m,x,z,w,y,h,n,patch=lattice){
  m.box(x,z,w+.14,.094,y-.04,y+h+.06,dark);
  for(let i=0;i<n;i++){
    const cx=x-w/2+(i+.5)*w/n;
    wall(m,cx,z+.067,w/n-.016,y,y+h,fac,patch);
    if(m.near&&i<n-1)m.box(cx+w/n/2,z+.067,.04,.042,y,y+h,0x533d2c);
  }
  if(m.near&&n>=2){
    for(const s of sides){
      m.box(x+s*.055,z+.108,.055,.05,y+h*.43,y+h*.51,0x3f3326);
      m.box(x+s*.055,z+.136,.025,.032,y+h*.452,y+h*.49,0xb08d57);
    }
  }
}
function corbel(m,x,z,y,w,rich=false){
  const hue=rich?0x913e2e:0x617541;
  m.box(x,z+.06,w*.82,.37,y-.27,y+.09,hue);
  if(!m.near)return;
  const a=rich?.53:.41;
  for(const [u,v,r]of [[-.33,.39,.138],[-.165,.63,.153],[.02,.89,.132]]){
    if(!rich&&u<-.31)continue;
    const d=a*v;
    const t=y+u;
    m.box(x,z+d/2,w*.47,d,t,t+r,hue);
    m.face([x-w*.235,t,z+d],[x+w*.235,t,z+d],[x+w*.235,t+r+.054,z+d+.08],[x-w*.235,t+r+.054,z+d+.08],fac,...caps);
    for(const s of sides){
      const l=x+s*w*.235;
      m.face([l,t,z+d-.153],[l,t,z+d],[l,t+r+.054,z+d+.08],[l,t+r,z+d-.153],0xf1d8b0,...bands);
    }
  }
  m.box(x,z+.27,w*1.65,.14,y+.123,y+.22,red);
  wall(m,x,z+.36,w*1.65,y+.123,y+.22,fac,painted);
}

// A double eave has a lower row of painted round rafters and an upper
// course of flatter flying rafters. Both project beyond the lintel.
// h is the elevation of the tile lip, above the soffit and fascia.
function roof(m,W,D,h,rise,hip=false,narrow=false){
  const flare=hip?.52:narrow?.14:.203;
  const turn=hip?.49:0;
  const shoulder=hip?.53:1;
  const pitch=u=>rise*(.53*u+.47*u*u);
  const tWidth=u=>W-D*turn*Math.min(1,u/shoulder);
  const e=(u,r)=>h+pitch(u)+flare*(1-u)*pow(abs(r),3.2);
  const crest=tWidth(1);
  const roofCol=hip?0xaaaeb0:0xc0c3bc;
  function course(side){
    const c=side===0?1:side===2?-1:0,s=side===1?1:side===3?-1:0;
    const at=(x,y,z)=>[c*x-s*z,y,s*x+c*z];
    const len=side%2?D:W;
    const t=side%2?shoulder:1;
    const point=(q,u,offset=0)=>{
      const w=side%2?D*(1-u):tWidth(u);
      const z=side%2?tWidth(u):D*(1-u);
      return at(q*w,e(u,q)+offset,z);
    };
    // The ridge is capped separately, including the two upper gables.
    const nx=narrow?5:hip?7:11,ny=side%2?3:5;
    for(let i=0;i<nx;i++){
      const l=2*i/nx-1,r=2*(i+1)/nx-1;
      for(let j=0;j<ny;j++){
        const step=n=>hip&&!(side%2)?(n<=3?n*.53/3:.53+(n-3)*.47/2):t*n/ny;
        const u=step(j),v=step(j+1);
        const p=point(l,u),q=point(r,u),a=point(r,v),b=point(l,v);
        const low=ny>=5?j%2:0;
        const left=i%2*.482+.018;
        const right=left+.482;
        const y0=.595+low*.197,y1=ny>=5?y0+.195:.988;
        const skin=[[left,y0],[right,y0],[right,y1],[left,y1]];
        m.face(p,q,a,b,roofCol,8,skin);
        if(j<(side%2?3:2)){
          const u0=point(l,u,-.19),u1=point(r,u,-.19),v1=point(r,v,-.19),v0=point(l,v,-.19);
          m.face(u1,u0,v0,v1,hip?0x6b7250:0x668157);
        }
      }
      const a=point(l,0,-.204),b=point(r,0,-.204);
      m.face(a,b,point(r,0),point(l,0),0xf1e4d4,...lotus);
    }
    // Model the raised cap tiles and round half-pipe mouths at the eave.
    const nr=nx*4;
    for(let i=0;i<nr;i++){
      const l=2*(i+.5)/nr-1;
      const pointAt=(q,u,v)=>point(l+q/len,u,v);
      const shade=tint(0x9e9f9a,1+jitter(i*7+side)*.115);
      const p=pointAt(-.077,0,.001),q=pointAt(.077,0,.001),a=pointAt(0,0,.079);
      const v=Math.min(.18,t);
      m.tri(p,q,a,tint(shade,.63));
      m.face(p,a,pointAt(0,v,.086),pointAt(-.077,v,.007),shade);
      m.face(a,q,pointAt(.077,v,.007),pointAt(0,v,.086),tint(shade,.79));
      const tip=(x,h=.0,u=.041)=>{
        const r=point(l+x/len,u,-.335+h);
        return r;
      };
      const a1=tip(-.072,-.072),b1=tip(.072,-.072),c1=tip(.072,.072),d1=tip(-.072,.072);
      const bd=side%2?.43:hip?.438:narrow?.45:.302;
      const p1=tip(-.069,-.073,bd),p2=tip(.069,-.073,bd);
      m.face(a1,b1,c1,d1,fac,...caps);
      m.face(a1,p1,p2,b1,0xeee6d0,...bands);
      m.face(a1,d1,tip(-.069,.073,bd),p1,0x7d9462);
      m.face(b1,p2,tip(.069,.073,bd),c1,0x586d47);
      m.face(tip(-.087,.102,0),tip(-.083,.102,.12),tip(.083,.102,.12),tip(.087,.102,0),0xd4cfb5,...green);
    }
    // Each bracket at the four corners supports a carved diagonal arm.
    if(hip){
      const p=point(1,0,-.305),b=point(1,.44,-.315);
      m.beam(p,b,.195,0xa75b36);
      const start=point(1,0,-.37);
      m.face(start,point(1,.47,-.4),point(.955,.47,-.4),point(.96,0,-.37),fac,...bands);
    }
  }
  for(const side of hip?[0,1,2,3]:[0,2])course(side);
  function ridge(a,b,d,col){
    m.beam(a,b,d,col,6);
  }
  for(const s of sides){
    const C=crest*s;
    m.frame(C,0,-s*PI*.5,()=>{
      const g=hip?shoulder:0,hw=D*(1-g),low=e(g,1)-.16;
      const back=-.16;
      const width=hip?hw:hw-.25;
      wall(m,0,back,width*2,h+(hip?.48:-.44),low,fac,coats,hip?2:4);
      for(const side of sides){
        const to=(u,y=0)=>[side*(1-u)*D,e(u,1)+y,back];
        const n=4;
        for(let j=0;j<n;j++){
          const a=g+j*(1-g)/n,b=g+(j+1)*(1-g)/n;
          const p=to(a,-.036),q=to(b,-.036);
          m.face([p[0],low,back],[q[0],low,back],q,p,fac,...coats);
          m.face([p[0],p[1]-.2,.022],[q[0],q[1]-.2,.022],[q[0],q[1]+.04,.022],[p[0],p[1]+.04,.022],red);
          m.face([q[0],q[1]-.2,.022],[p[0],p[1]-.2,.022],[p[0],p[1]-.2,back],[q[0],q[1]-.2,back],dark);
          ridge([p[0],p[1]+.053,0],[q[0],q[1]+.053,0],.137,0x716d68);
        }
      }
      {
        const wy=h+(hip?.48:-.44);
        m.box(0,-.069,width*2,.144,wy-.091,wy+.011,dark);
        if(!hip){
          m.box(0,-.47,width*1.61,.688,wy-.06,wy+.015,0x674334);
          m.face([-width*.81,wy-.078,-.124],[-width*.81,wy-.078,-.812],[width*.81,wy-.078,-.812],[width*.81,wy-.078,-.124],0xe5d9b6,...plaster);
        }
      }
    });
    if(hip)for(const f of sides){
      const to=u=>[s*tWidth(u),e(u,1)+.078,f*D*(1-u)];
      const n=5;
      for(let i=0;i<n;i++)ridge(to(shoulder*i/n),to(shoulder*(i+1)/n),.155,0x6c6b66);
    }
    for(const t of sides){
      const p=[s*W,h+flare+.033,t*D];
      ridge(p,[s*(W+.071),h+flare+.221,t*(D+.092)],.17,0x66645f);
    }
  }
  if(hip){
    m.box(0,0,W*1.16,D*1.21,h-.324,h+.57,0x624332);
    m.box(0,0,W*1.29,D*1.23,h-.23,h+.17,0x783a27);
  }
  const r=h+rise;
  m.box(0,0,2*crest,.344,r-.092,r+.139,0x666660);
  for(const y of [.059,.139,.216])m.box(0,0,2*crest+.064,.36-y*.57,r+y,r+y+.061,y>.1?0x777770:0x969792);
  for(const s of sides){
    ridge([s*(crest-.62),r+.209,0],[s*(crest+.129),r+.338,0],.162,0x83817b);
    if(m.near)ridge([s*(crest-.048),r+.297,0],[s*(crest+.123),r+.444,0],.124,0x646360);
  }
}

function porch(m,x,z,w,d,y){
  slab(m,x,z,w,d,y-.169,y,0xe5d1b7,wood,wood,0xae937f,1.36);
  m.tread(x,z,w,d,y);
  if(m.near){
    for(let i=1;i<=4;i++){
      const s=z+d*(i/5-.5);
      m.face([x-w/2,y+.012,s+.011],[x+w/2,y+.012,s+.011],[x+w/2,y+.012,s-.011],[x-w/2,y+.012,s-.011],0x553c2d);
    }
  }
}
function mat(m,x,z,w,h,y){
  const a=x-w/2,b=x+w/2,c=z-h/2,d=z+h/2;
  skin(m,[a,y,c],[b,y,c],[b,y,d],[a,y,d],fac,ceiling,Math.max(1,Math.round(w/.49)),3);
}
function mainHall(m) {
  const floor=.46;
  // Four bays are deliberately unequal. The balcony stops one bay
  // short, at the front of the lower eastern service room.
  slab(m,0,0,12.9,8.12,-.061,.16,0xe4d8bf,ashlar,sand,fac);
  m.tread(0,0,12.90,8.12,.16);
  slab(m,-1.59,4.293,5.18,.476,-.053,.156,0xc7bda4,rock,rock);
  m.tread(-1.59,4.293,5.18,.476,.156);
  slab(m,-1.59,3.568,8.58,1.004,.15,.31,0xc8ad95,wood,wood);
  m.tread(-1.59,3.568,8.58,1.004,.31);
  porch(m,-1.59,2.90,8.57,1.52,floor);
  const xs=[-5.98,-3.37,.13,2.72,5.98];
  slab(m,0,-.621,11.93,5.74,.15,3.735,fac,plaster,null,fac,2.62);
  slab(m,4.34,2.89,3.23,1.34,.15,3.76,fac,plaster,null);
  m.rect(0,-.61,12.08,5.94,5.72);
  m.rect(0,0,14.275,9.91,5.68,2.838);
  m.rect(4.35,2.85,3.4,1.51,5.31);
  for(const x of xs)col(m,x,-3.48,.16,3.65,.22);
  for(const x of xs.slice(0,4))col(m,x,2.245,.22,3.56,.258);
  for(const x of [-5.98,2.72,5.98]){
    col(m,x,3.56,.16,3.53,.294,true);
    m.rect(x,3.56,.352,.352,3.54);
  }
  for(const [x,n]of[[-4.74,1],[-1.62,2],[.999,1]])door(m,x,2.288,.635*n,floor,1.63,n);
  door(m,1.842,2.288,.506,.753,1.37,1,grille);
  m.box(-1.635,2.32,8.76,.112,2.14,2.255,red);
  m.box(-1.635,2.32,8.75,.112,.402,.518,dark);
  door(m,3.53,3.61,.626,.203,1.81,1,small);
  m.box(4.414,3.638,3.15,.107,2.064,2.162,red);
  m.box(5.016,3.643,1.93,.12,1.302,1.39,red);
  m.box(3.986,3.64,.123,.124,.17,2.51,red);
  for(const s of sides)m.frame(5.967*s,0,-s*PI/2,()=>{
    const bx=s<0?-.62:0,w=s<0?5.77:7;
    m.box(bx,0,w,.12,2.15,2.257,red);
    m.box(0,.006,.153,.148,.16,2.461,red);
    m.box(bx,.022,w,.14,.159,.276,red);
    m.box(bx,.012,w,.127,2.792,2.96,red);
    if(s>0){
      door(m,-.43,.091,1.10,.211,1.61,2,small);
      door(m,.778,.091,.58,.923,.906,1,grille);
      if(m.near){
        const a=[-2.45,2.39,.82],b=[2.45,2.39,.82],c=[2.45,2.94,.028],d=[-2.45,2.94,.028];
        skin(m,a,b,c,d,0xb2b7bc,tiles,3);
        m.box(0,.821,4.9,.122,2.249,2.391,dark);
        for(let i=-6;i<=6;i++)m.beam([i*.37,2.32,.81],[i*.37,2.84,.01],.083,beam);
      }
    }else{
      slab(m,2.908,0,1.304,.12,.161,2.911,fac,plaster,null);
      door(m,2.92,.104,.99,.897,1.10,2,grille);
      door(m,2.92,-.188,1.04,.897,1.1,2,grille);
      m.rect(2.92,0,1.321,.164,3.31);
      m.box(2.91,.021,1.33,.15,.804,.898,dark);
    }
  });
  // The front passage has a plain flat board ceiling with narrow
  // transverse timbers. A line of cross members ends in painted caps.
  for(let j=0;j<9;j++){
    const x=-5.594+j*.96;
    m.box(x,2.949,.106,1.32,2.728,2.816,0x875039);
    m.box(x,3.335,.121,.595,2.625,2.744,0x73855c);
    wall(m,x,3.655,.121,2.625,2.737,fac,caps);
  }
  m.box(-1.63,3.517,8.94,.26,2.48,2.726,beam);
  m.box(4.368,3.517,3.28,.26,2.48,2.726,beam);
  m.box(0,0,12,7.12,2.852,3.56,beam);
  m.face([-6,2.803,3.58],[-6,2.803,2.31],[2.74,2.803,2.31],[2.74,2.803,3.58],0x84936b,...green);
  for(const s of sides)m.frame(0,3.49*s,s<0?PI:0,()=>{
    crossbar(m,0,.13,12.81,.248,2.675,.223,beam,green,8);
    crossbar(m,0,.243,12.98,.287,2.922,.247,beam,painted,10);
    crossbar(m,0,.735,13.11,.22,3.04,.195,dark,lotus,4);
    if(s<0){
      m.box(0,.061,11.88,.13,2.16,2.292,red);
      m.box(0,.032,11.88,.133,.167,.253,red);
      if(m.near)for(const x of [-4.24,-.7,3.9])door(m,x,.106,1.16,1.03,.83,2,grille);
    }
    for(const x of xs)corbel(m,x*s,.275,2.858,.287);
    if(m.near){
      for(let j=0;j<xs.length-1;j++){
        const cx=(xs[j+1]+xs[j])*.5*s;
        const w=xs[j+1]-xs[j];
        for(const u of sides){
          wall(m,cx+u*w*.314,.294,.63,2.595,2.875,fac,bands);
          m.box(cx+u*w*.214,.288,.105,.43,2.855,3.116,dark);
        }
      }
    }
  });
  plaque(m,-1.62,4.06,.975,.387,2.893,0);
  roof(m,7.14,4.932,3.53,1.696);
}

function boryon(m) {
  // The elevation facing the main hall has a crane at the veranda,
  // a separate central pilaster and the large dragon panel behind it.
  const base=1.36,y=base+.49;
  slab(m,0,0,5.73,5.7,base-.07,y,fac,ashlar,sand);
  m.tread(0,0,5.73,5.7,y);
  for(const [j,z]of [3.39,3.016].entries()){
    const top=base+.165*(j+1);
    slab(m,.036-j*.043,z,1.18+j*.28,.433,base-.067,top,granite,rock,rock,fac);
    m.tread(0,z,1.263+j*.28,.43,top);
  }
  slab(m,0,-.609,4.18,3.043,y,4.951,0xa2b689,plaster,null);
  m.rect(0,-.60,4.35,3.17,7.38);
  m.box(0,1.498,4.13,1.277,y-.025,y+.069,0x794631);
  porch(m,0,1.524,4.131,1.24,y+.113);
  door(m,.26,.965,2.31,y+.117,1.772,4);
  if(m.near){
    wall(m,-1.304,.962,.863,y+.146,y+1.755,fac,panels[2]);
    wall(m,1.729,.962,.405,y+.146,y+1.76,fac,panels[1]);
    m.box(-.995,.981,.134,.157,y,y+2.086,red);
  }
  for(const s of sides){
    for(const f of sides){
      const x=s*2.098,z=f*2.135;
      col(m,x,z,y,4.57,.31,true);
      m.rect(x,z,.323,.323,4.75);
    }
    m.frame(s*2.092,0,-s*PI/2,()=>{
      const x=-s*.919;
      col(m,x,0,y,4.498,.196,true);
      slab(m,-s*1.532,0,1.20,.185,y,4.373,0xbabf97,plaster,null);
      m.rect(-s*1.499,0,1.231,.244,4.58);
      const p=s===1?dragon:tiger;
      wall(m,s*.617,.127,2.77,y+.18,y+1.929,fac,p);
      wall(m,-s*1.524,.149,.827,y+.171,y+1.935,fac,panels[s>0?0:1]);
      // The paintings on the inside returns have flowers and rockwork.
      m.frame(-s*1.524,-.159,PI,()=>{
        wall(m,0,0,.879,y+.181,y+1.881,fac,panels[s>0?2:1]);
      });
      m.box(0,.081,4.216,.156,y+.071,y+.174,red);
    });
  }
  for(let k=0;k<4;k++)m.frame(0,0,k*PI/2,()=>{
    m.box(0,2.142,4.322,.167,y+1.984,y+2.119,dark);
    crossbar(m,0,2.168,4.79,.175,4.001,.283,red,painted,4);
    crossbar(m,0,2.284,4.971,.24,4.306,.262,beam,bands,5);
    crossbar(m,0,2.407,5.652,.234,4.578,.173,dark,lotus,3);
    for(const x of [-2.07,2.07])corbel(m,x,2.224,4.256,.362,true);
    if(m.near){
      for(const x of [-1.37,1.37])corbel(m,x,2.242,4.289,.235);
      m.box(0,2.76,5.74,.111,4.487,4.642,red);
      wall(m,0,2.831,5.74,4.491,4.637,fac,lotus,3);
    }
  });
  if(m.near){
    m.box(0,1.478,4.16,1.238,4.03,4.671,0x7e4830);
    mat(m,0,1.518,4.071,1.204,4.013);
    wall(m,0,1.089,4.026,3.92,4.022,fac,lotus,2);
  }
  plaque(m,.024,2.639,.794,.323,4.205,1);
  roof(m,3.898,3.804,4.984,1.99,true);
}

function upper(m,base,id){
  const a=id===2?1.811:1.634,d=id===2?1.375:1.331;
  const y=base+.152;
  slab(m,0,0,2*a+.83,2*d+.80,base-.086,y,0xfaf5e7,rock,sand);
  m.tread(0,0,2*a+.83,2*d+.80,y);
  slab(m,0,0,a*2,d*2,y,y+2.738,fac,plaster,null,fac,1.7);
  m.rect(0,0,2*a+.136,2*d+.148,y+4.128);
  for(const s of sides){
    for(const t of sides)col(m,s*a,d*t,y,y+2.483,.199);
    m.frame(0,d*s,s<0?PI:0,()=>{
      if(s>0)door(m,-.018,.071,1.278,y+.038,1.693,2,grille);
      m.box(0,.013,2*a,.144,y+.024,y+.126,red);
      m.box(0,.009,2*a,.137,y+1.845,y+1.961,red);
      crossbar(m,0,.028,2*a+.593,.229,y+2.073,.184,beam,green,5);
      crossbar(m,0,.192,2*a+.682,.268,y+2.268,.222,beam,bands,4);
      for(const k of sides)corbel(m,k*a,.158,y+2.26,.259);
      if(s>0)plaque(m,0,.38,.826,.314,y+2.31,id);
    });
    m.frame(s*a,0,-s*PI/2,()=>{
      m.box(0,.008,d*2,.083,y+.037,y+.126,red);
      m.box(s*.22,.015,.092,.125,y+.098,y+2.12,red);
      if(id===2)m.box(0,.013,2*d,.111,y+.928,y+1.034,red);
      m.box(0,.006,2*d,.127,y+1.983,y+2.098,red);
    });
  }
  m.box(0,0,2*a+.325,2*d+.294,y+2.493,y+3.061,beam);
  for(const s of sides)m.frame(0,s*d,s<0?PI:0,()=>{
    for(const q of sides){
      const x=q*a;
      m.box(x,.282,.144,.418,y+2.078,y+2.245,0x694b2d);
      m.face([x-.079,y+2.088,.459],[x+.079,y+2.088,.459],[x+.123,y+2.307,.675],[x-.123,y+2.307,.675],0xe3bd97,...bands);
      m.box(x,.592,.324,.163,y+2.296,y+2.476,red);
      wall(m,x,.691,.306,y+2.314,y+2.46,fac,painted);
    }
    m.box(0,.618,2*a+.683,.119,y+2.386,y+2.502,0x4e5739);
    wall(m,0,.692,2*a+.673,y+2.406,y+2.508,fac,lotus,3);
  });
  roof(m,a+.933,d+1.236,y+2.772,1.193,false,true);
}

function halls(m) {
  if(!m.near)return distantHalls(m);
  mainHall(m);
  m.frame(-13.79,-1.623,0,()=>boryon(m));
  m.frame(8.219,-11.185,23*DEG,()=>upper(m,3.32,2));
  m.frame(5.985,-18.004,23*DEG,()=>upper(m,6.04,3));
}

// Preserve the stepped upper ridge line and deep verandas at distance.
// All shafts, painted joints, tile mouths and wooden twigs load on approach.
function distantHalls(m){
  function shell(w,d,y,h,r,xs,hip=false){
    const z=d-.96,lip=y+h-.35,apex=y+h+r;
    slab(m,0,0,2*w-2,2*z,y,lip,0xf4efdc,plaster,null);
    const k=hip?w-d*.49:w;
    for(const s of sides){
      for(const t of sides){
        const p=(x,e,n)=>[s*x,e,t*n];
        m.face(p(0,y+h,d),p(w,y+h+(hip?.45:.17),d),p(k,apex,0),p(0,apex,0),0xaaaca7,...tiles);
        m.face(p(0,lip,d),p(w,lip+(hip?.45:.17),d),p(w,y+h+(hip?.45:.17),d),p(0,y+h,d),0xcebba0,...lotus);
      }
      if(hip)m.tri([s*w,y+h+.45,d],[s*w,y+h+.45,-d],[s*k,apex,0],0x929393,8,tiles[1]);
      m.tri([s*k,lip,z],[s*k,lip,-z],[s*k,apex,0],red);
      m.frame(0,s*z,s>0?0:PI,()=>{
        wall(m,0,.014,2*w-1.71,lip-.34,lip,0xb8b18c,painted);
        for(const x of xs)wall(m,x*s,.038,.24,y,lip,red,coats);
        if(s>0)wall(m,xs.length>3?-1.6:0,.062,xs.length>3?1.55:1.17,y+.16,lip-.54,fac,lattice);
      });
    }
    m.box(0,0,2*k+.16,.24,apex-.041,apex+.31,0x73736c);
  }
  shell(7.14,4.932,.12,3.41,1.696,[-5.98,-3.37,.13,2.72,5.98]);
  m.frame(-13.79,-1.623,0,()=>{
    slab(m,0,0,5.73,5.7,1.36,1.85,granite,ashlar,rock);
    shell(3.898,3.804,1.85,3.134,1.99,[-2.10,2.10],true);
  });
  for(const [x,z,y,w] of [[8.219,-11.185,3.32,2.744],[5.985,-18.004,6.04,2.567]])
    m.frame(x,z,23*DEG,()=>shell(w,2.579,y,2.924,1.193,[1.58,-1.58]));
}

// Split the south face into fieldstone terraces. The two upper ledges
// follow the rear slope. A small open landing separates each stair.
function shelf(m,a,b,c,d,y,base,tone=0xeee4ce,cover=sand){
  const x=(a+b)/2,z=(c+d)/2;
  slab(m,x,z,b-a,d-c,base,y,0xe5dfd0,ashlar,cover,tone,3.86);
  m.tread(x,z,b-a,d-c,y);
}
function ascent(m,x,z,w,d,bottom,top,n){
  if(!m.near){
    const l=x-w/2,r=x+w/2,b=z+d;
    m.face([l,bottom,b],[r,bottom,b],[r,top,z],[l,top,z],0xc9c2b3,...rock);
    for(const a of [l,r])m.tri([a,bottom,b],[a,bottom,z],[a,top,z],grey,9,rock[1]);
    return;
  }
  const run=d/n,rise=(top-bottom)/n;
  // Carry the sloping cheek in a continuous course. Only the risers
  // are repeated at stair pitch.
  for(const s of sides){
    const side=x+s*(w*.5-.026);
    const ledge=(t,h)=>[side,h,z+t*d];
    const pl=bottom-.238;
    skin(m,ledge(0,pl),ledge(1,pl),ledge(1,bottom),ledge(0,top),0xe8dfc9,ashlar,2,2);
  }
  wall(m,x,z+.017,w-.02,bottom-.242,top,0xe1d5bf,ashlar);
  wall(m,x,z+d-.012,w-.022,bottom-.239,bottom,0xc2bcaf,rock);
  for(let j=0;j<n;j++){
    const h=top-rise*j,c=z+(j+.5)*run;
    const tone=tint(0xb4aa9a,1+.075*jitter(16*x+j));
    slab(m,x,c,w,run,h-rise-.072,h,tone,rock,rock,0xe6decc);
    m.tread(x,c,w,run+.006,h);
    wall(m,x,c+run/2+.018,w,h-.105,h,tint(granite,.95),rock,2);
  }
}

function terraces(m){
  shelf(m,-9.36,8.32,-4.954,8.6,0,-3.16,0xf4e7d5);
  shelf(m,-17.84,-9.36,-5.324,4.54,1.36,-3.145);
  shelf(m,-9.36,-6.74,-.92,.72,1.36,-.079);
  ascent(m,-8.05,.72,2.62,3.03,0,1.36,8);
  ascent(m,-8.05,-6.12,2.62,5.2,1.36,3.32,13);
  // The far end of the second flight extends beyond the lower bank.
  slab(m,-8.05,-5.541,2.614,1.18,-2.07,1.169,0xd2c9b4,ashlar,null);
  shelf(m,-9.36,1.4,-8.7,-6.12,3.32,-2.077);
  shelf(m,1.4,11.8,-14.6,-6.12,3.32,-1.969);
  ascent(m,0,-14.6,2.8,5.90,3.32,6.04,17);
  slab(m,0,-11.649,2.782,5.9,-.634,3.16,0xd8d0be,ashlar,null);
  shelf(m,-1.74,10.25,-21.7,-14.6,6.04,.29);
  // Low tiers in front of the projecting service bay and the chimney.
  shelf(m,8.32,12.89,-2.88,8.595,-.85,-3.67,0xccc3ac);
  m.frame(8.32,5.358,-PI/2,()=>ascent(m,0,0,2.17,1.963,-.85,0,5));
  // Five small stones complete a playable descent to the natural
  // bank. Their position outside the photograph is inferred.
  m.frame(12.89,5.358,-PI/2,()=>ascent(m,0,0,1.805,1.935,-1.621,-.85,5));
  shelf(m,-.253,12.888,8.6,11.112,-1.12,-3.41,0xb8b096);
  shelf(m,2.181,13.87,11.125,14.75,-1.65,-4.23,0xa2a087);
  shelf(m,-12.107,-3.345,8.601,10.711,-.9,-3.093,0xb7b399);
  if(!m.near)return;
  for(const [a,b,z,y] of [[-.255,8.32,8.6,0],[-9.36,-3.35,8.6,0],[-17.8,-9.4,4.54,1.36],[2.18,13.88,14.75,-1.65],[-.25,12.88,11.113,-1.12]]){
    const n=Math.ceil((b-a)/.927);
    for(let i=0;i<n;i++){
      const x=a+(i+.5)*(b-a)/n;
      slab(m,x,z+.038,(b-a)/n-.02,.225,y-.176,y+.045,tint(0xc5b79d,1+.06*jitter(i+x)),rock,rock,0xe8e0d1);
    }
  }
  for(const [x,z,y,n] of [[-9.18,-5.84,3.32,13],[-6.92,-5.84,3.32,13],[1.17,-14.26,6.04,17],[-1.17,-14.26,6.04,17]]){
    const d=n===13?.4:.347;
    for(let i=0;i<n;i+=2){
      const h=y-i*(n===13?1.96/13:.16);
      slab(m,x,z+i*d,.298,d*1.88,h-.45,h+.115,0xbcb289,rock,rock,0xded4b0);
    }
  }
  // Pale gravel strips lie inside the drip line of the tile roofs.
  for(const [x,z,w,d,y] of [[-1.5,4.68,9.19,.26,.019],[-14.05,1.51,6.45,.22,1.38],[-10.71,-1.95,.236,5.41,1.38],[6.641,-.302,.256,7.4,.021]]){
    const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
    skin(m,[a,y,e],[b,y,e],[b,y,c],[a,y,c],0xc9c7b9,rock,Math.max(1,Math.ceil(w)),Math.max(1,Math.ceil(d)));
  }
}

// A masonry abutment supports a single concrete arch. The walked deck
// is terraced in ten-centimetre rises. Loft spans leave the bed below
// independent so that a passer-by in the gully cannot jump up onto it.
function trailRail(m,s,i,z0,top){
  const x=s*1.288;
  const p=(x0,y,z)=>[x+s*x0,top+y-z*.1/2.8,z0+z];
  const pole=(z,h)=>{
    const t=p(0,h,z);
    m.beam(p(0,.067,z),t,.145,0x693d30,6);
    m.disc(t[0],t[2],.104,t[1]-.066,t[1]+.035,0x6a4536,8);
  };
  pole(0,1.135);
  if(i===10)pole(2.8,1.12);
  m.beam(p(0,1.111,0),p(0,1.111,2.8),.151,0x784637,6);
  m.beam(p(.02,.398,0),p(.02,.398,2.8),.066,0x573322);
  // Leaf shapes here are permanent cast ornaments on the handrail.
  const stem=[[0,.65],[.33,.864],[.69,.773],[1.082,.615],[1.448,.523],[1.808,.579],[2.199,.834],[2.493,.877],[2.8,.612]];
  const branch=(a,b,r)=>m.beam(p(.006,a[1],a[0]),p(.006,b[1],b[0]),r,0x794831);
  for(let j=1;j<stem.length;j++)branch(stem[j-1],stem[j],.067);
  for(const j of [1,3,5,7]){
    const [z,y]=stem[j],h=j===1||j===7?.45:1.02;
    const n=j<4?.163:-.142;
    branch([z,y],[z+n,h],.051);
    for(const k of sides){
      const u=z+n*.46,v=.54*y+.46*h;
      const a=p(.013,v,u),b=p(.008,v-.251,u+k*.181);
      const c=p(.067,v-.108,u+k*.045),d=p(.053,v-.057,u+k*.188);
      m.face(a,c,b,d,tint(0x628355,.902+.19*jitter(i*s+j*k)));
    }
  }
}

function crossing(m){
  const x=-1.8,d=2.8,z0=8.6;
  const inside=19.8,end=36.6,mid=(inside+end)*.5;
  const arch=z=>-3.821+2.497*Math.sqrt(Math.max(0,1-((z-mid)/8.4)**2));
  const concrete=0xccccbb;
  if(!m.near){
    for(const s of sides){
      const a=x+s*1.48;
      m.face([a,.047,8.6],[a,-1.01,39.4],[a,-1.49,39.4],[a,-.41,8.6],concrete);
      m.beam([a,1.09,8.6],[a,.02,39.4],.127,0x682f22);
      for(let j=0;j<6;j++){
        const z=8.6+j*6.16,t=-j*.215;
        m.beam([a,t,z],[a,t+1.12,z],.135,dark);
      }
    }
    m.face([x-1.48,-1.01,39.4],[x+1.48,-1.01,39.4],[x+1.48,0,8.6],[x-1.48,0,8.6],concrete);
    for(const [c,e,t]of [[8.6,19.8,-.34],[36.6,41.595,-1.012]])slab(m,x,(c+e)/2,2.921,e-c,-5.84,t,0xc1bca8,rock,rock);
  }
  for(let j=0;j<(m.near?24:8);j++){
    const dz=(end-inside)/(m.near?24:8),a=inside+j*dz,b=a+dz;
    const lowA=arch(a),lowB=arch(b);
    const h=-.401-(a-inside)/28;
    for(const s of sides){
      const u=x+s*1.446;
      m.face([u,lowA,a],[u,lowB,b],[u,h-.17,b],[u,h-.138,a],0xd2d2c5,...rock);
      if(m.near)m.face([u+s*.018,lowA-.015,a],[u+s*.018,lowB-.015,b],[u+s*.018,lowB+.158,b],[u+s*.018,lowA+.158,a],0xe5dfd4,...rock);
    }
    m.face([x-1.446,lowA,a],[x+1.446,lowA,a],[x+1.446,lowB,b],[x-1.446,lowB,b],0x827c70,...rock);
    if(m.near){
      const height=Math.max(lowA,lowB);
      if(height<h-.292)m.rect(x,(a+b)/2,2.905,dz,h-.289,Math.min(lowA,lowB));
    }
  }
  if(!m.near)return;
  for(let i=0;i<11;i++){
    const z=z0+i*d,c=z+d*.5,y=-i*.1;
    const lintel=z>=inside-.01&&z<end-.01;
    const low=lintel?y-.321:-5.89;
    slab(m,x,c,2.956,d,low,y,concrete,rock,rock,0xf2eedb);
    if(lintel){
      m.loft(x,c,2.935,d+.012,y,y-.321);
      m.face([x-1.47,low,z],[x+1.47,low,z],[x+1.47,low,z+d],[x-1.47,low,z+d],0x9d958b,...rock);
    }else m.tread(x,c,2.935,d+.012,y);
    for(const s of sides){
      slab(m,x+s*1.308,c,.29,d,y-.036,y+.155,0xe7e4d3,rock,rock,0xf5ecdc);
      m.rect(x+s*1.308,c,.276,d+.016,y+1.128,y-.063);
      m.frame(x,0,0,()=>trailRail(m,s,i,z,y));
    }
  }
  shelf(m,x-1.695,x+1.695,39.401,41.613,-1,-4.8,0xe3d9c3,rock);
}

function fieldstone(m,x,z,r,d,b,y,tone,seed=0,n=7){
  const pts=(j,l)=>{
    const r0=jitter(x*51.4+z+seed+j*4.65);
    const a=(j+.14*r0)*TAU/n+seed*.073;
    const k=(l===0?.84:l===1?1:.61)+.139*jitter(j*2.34+seed);
    const top=l===0?0:l===1?.513+r0*.161:.94+r0*.072;
    return [x+cos(a)*r*k+l*d*.058,y*top+b*(1-top),z+sin(a)*d*k];
  };
  for(let j=0;j<n;j++){
    const a=pts(j,0),b0=pts((j+1)%n,0),c=pts(j,1),d0=pts((j+1)%n,1);
    const f=pts(j,2),g=pts((j+1)%n,2);
    const col=tint(tone,1.018+.133*jitter(j+seed*3));
    m.face(b0,a,c,d0,tint(col,.755),...rock);
    m.face(d0,c,f,g,col,...rock);
    m.tri([x+.12*r,y,z],g,f,tint(col,1.18),9,rock[1]);
  }
}

function baskets(m,x,z,y,r,n){
  for(let j=0;j<n;j++){
    const w=r+j*.018,h=y+j*.108,base=h+.115;
    const pt=(i,dr,dy)=>[x+(w+dr)*cos(i*TAU/12),base+dy,z+(w+dr)*sin(i*TAU/12)];
    for(let i=0;i<12;i++){
      const a=pt(i,-.122,-.115),b=pt(i+1,-.122,-.115),c=pt(i,0,.059),d=pt(i+1,0,.059);
      const c1=pt(i,-.049,.059),d1=pt(i+1,-.049,.059);
      m.face(b,a,c,d,i%2?0x976e48:0x855e3f,...wood);
      m.face(d,c,c1,d1,0x987759);
      m.face(c1,d1,pt(i+1,-.175,-.072),pt(i,-.175,-.072),0x4d3025);
      m.tri([x,base-.072,z],pt(i+1,-.175,-.072),pt(i,-.175,-.072),0x482e23);
      if(j===0)m.beam(pt(i,-.069,-.033),pt(i+1,-.069,-.033),.031,0x654530);
    }
  }
  m.rect(x,z,r*1.88,r*1.81,y+(n-1)*.108+.173);
}
function byTheDoors(m){
  // Woven baskets and billets beside the service room. West of the
  // hall a narrow round flue is visible in the view across the shrine.
  baskets(m,4.62,3.939,.16,.281,5);
  baskets(m,5.356,3.906,.16,.27,6);
  baskets(m,2.217,3.899,.16,.242,3);
  m.disc(-6.45,-3.31,.145,.028,4.681,0x85664b,9);
  for(const y of [.298,2.461,4.518])m.disc(-6.45,-3.31,.162,y,y+.082,0x5e4232,9);
  m.disc(-6.45,-3.31,.123,4.664,4.701,0x322b26,9);
  m.rect(-6.45,-3.31,.356,.356,4.709);
  for(let i=0;i<7;i++){
    const z=-3.003+Math.floor(i/2)*.29,y=.161+.208*(i%2);
    const p=[6.14,y,z],q=[7.09+.21*jitter(i+6),y-.033,z+.048];
    m.beam(p,q,.189,0x795037,6);
    m.frame(q[0],q[2],-PI/2,()=>wall(m,0,.012,.139,y-.103,y+.045,0xeee1be,wood));
  }
  m.rect(6.712,-2.639,1.171,1.204,.524);
  // At the uphill shrines the narrow drainage strips follow the eaves.
  for(const [x,z,h,r]of [[8.219,-11.185,3.32,1.81],[5.985,-18.004,6.04,1.63]])
    m.frame(x,z,23*DEG,()=>{
      for(const s of sides){
        const u=s*(r+.613);
        skin(m,[u-.18,h+.028,1.98],[u+.18,h+.028,1.98],[u+.18,h+.028,-1.96],[u-.18,h+.028,-1.96],0xd8d1bf,rock,1,5);
      }
    });
  m.frame(-5.616,4.694,-17*DEG,()=>{
    // The only legible text reproduced on the guide tablet is its title.
    slab(m,0,0,1.914,.577,-.046,.211,0x929285,rock,rock);
    slab(m,0,0,1.744,.491,.211,.446,0x909384,rock,rock);
    slab(m,0,0,1.828,.195,.446,1.482,0xecebe1,rock,rock);
    wall(m,0,.118,1.74,.482,1.444,0xf6f4e8,plaster);
    wall(m,0,.148,.86,1.196,1.377,fac,texture(8,149,235,204,252));
    for(let i=0;i<4;i++)for(let j=0;j<8;j++){
      const w=.083+.047*jitter(i*61+j);
      wall(m,-.691+.191*j,.141,w,.654+i*.139,.679+i*.139,0xc7beb2,rock);
    }
    m.rect(0,0,1.94,.584,1.493);
  });
}

// Dense firs remain green in winter. The shorter trees and scrub carry
// a separate, removable layer of leaves. Trunks and roots stay visible.
function crown(m,x,y,z,r,h,cloth,tone,j,n=8){
  const point=i=>{
    const a=(i%n)*TAU/n+j*.41;
    const rr=r*(1+.21*jitter(i%n+j));
    return [x+rr*cos(a),y+h*.25*jitter(j*13+i%n),z+.81*rr*sin(a)];
  };
  for(let i=0;i<n;i++){
    const p=point(i),q=point(i+1);
    const c=tint(tone,.989+.172*jitter(j*12+i));
    m.tri([x+.15*r,y+h,z+.07*r],q,p,c,cloth[0],[cloth[1][2],cloth[1][1],cloth[1][0]]);
    m.tri([x,y-h*.561,z],p,q,tint(c,.718),cloth[0],cloth[1]);
  }
}
function tree(m,x,z,y,h,lx,lz,seed,deciduous=false){
  const rate=h/11.6,r=.181*rate;
  const tip=f=>[x+f*lx+.201*rate*sin(f*PI)*cos(7*f+seed),y+h*f,z+f*lz+.272*rate*sin(f*PI)*sin(5*f+seed)];
  const paint=fn=>deciduous?m.foliage(fn):fn();
  if(!m.near){
    m.beam(tip(-.083),tip(.78),r*1.66,0x60402d,3);
    paint(()=>{
      const [x,y,z]=tip(.762);
      crown(m,x,y,z,h*.255,h*.247,deciduous?leaves:fir,0xacc193,seed,6);
    });
    return;
  }
  m.rect(x,z,Math.max(.143,r*2.25),Math.max(.143,r*2.25),y+h*.544);
  const shell=(f,j)=>{
    const [a,b,c]=tip(f);
    const w=Math.max(.045,r*(1.335-1.146*f)),v=j*TAU/5;
    return [a+w*cos(v),b,c+w*sin(v)];
  };
  const parts=[-.09,.181,.393,.618,.832,.951];
  for(let j=0;j<5;j++)for(let i=1;i<parts.length;i++){
    const a=parts[i-1],b=parts[i];
    m.face(shell(a,j+1),shell(a,j),shell(b,j),shell(b,j+1),j%2?0xb7b7ac:0x9e9f97,...bark);
  }
  const limbs=deciduous?7:9;
  for(let j=0;j<limbs;j++){
    const f=(j+.15)/limbs;
    const a=j*2.383+seed;
    const [p,b,c]=tip(.412+.471*f);
    const w=rate*(deciduous?1.78:2.43)*(1.08-.602*f)*(.973+.17*jitter(j+seed));
    const u=p+w*cos(a),v=c+w*sin(a),k=b+rate*(deciduous?1.388:.754+.403*jitter(j+seed));
    m.beam([p,b,c],[u,k,v],Math.max(.059,r*(.77-.383*f)),0x614935);
    const spread=(deciduous?1.49:2.22)*rate*(1-.211*f);
    const tint0=deciduous?0xb0ba83:j%2?0xa3ad96:0x9bad91;
    paint(()=>{
      crown(m,u,k,v,spread,spread*(deciduous?.67:.382),deciduous?leaves:fir,tint0,j+seed,6);
      if(j%2===0&&!deciduous)crown(m,u+spread*.44*cos(a+1.47),k+rate*.24,v+spread*.44*sin(a+1.47),spread*.695,spread*.298,fir,0xa5bd99,j+seed+3,5);
    });
    if(j<3){
      const q=tip(.259+.067*j),u=q[0]+w*.44*cos(a+1.33),v=q[2]+w*.44*sin(a+1.33);
      m.beam(q,[u,q[1]+.17,v],.069,0x725039);
      m.beam([u,q[1]+.17,v],[u+.17*cos(a),q[1]+.48,v+.17*sin(a)],.048,0x684b33);
    }
  }
  paint(()=>{
    const [x,y,z]=tip(.94);
    crown(m,x,y,z,1.62*rate,.991*rate,deciduous?leaves:fir,0xb4c092,seed+2);
  });
}

function grove(m){
  const pines=[
    [-4.13,7.89,0,12.31,-1.32,.93],[.561,9.79,-1.12,13.01,.86,-.16],
    [5.31,12.624,-1.65,12.48,1.06,.94],[10.37,10.13,-1.12,9.51,-.56,.88],
    [-12.54,7.673,-1.61,11.68,-.62,.92],[-17.45,8.312,-1.18,11.31,.46,-1.38],
    [-16.343,-12.792,1.277,11.817,-1.14,.472],[-18.868,-10.17,1.33,10.78,.82,-.98],
    [-8.73,-17.8,2.072,11.23,-1.11,.372],[3.82,-24.54,3.028,9.51,-1.053,.3],
    [13.151,-16.34,1.92,9.22,-.12,1.246],[15.13,-4.017,-1.071,11.21,1.37,-1.118],
    [7.27,20.521,-4.62,11.73,.64,-1.31],[-10.47,18.06,-3.5,10.96,-1.79,.09],
    [15.381,15.055,-3.958,10.04,1.16,1.91],[-14.15,39.102,-4.76,10.42,1.306,-.57]
  ];
  const broad=[
    [-17.043,13.658,-1.92,7.08,.893,.697],[18.758,-2.542,-.916,7.82,-.681,-.921],
    [13.868,-8.431,.185,6.77,1.311,-.814],[12.537,-22.133,3.016,7.36,1.319,.577],
    [-10.745,-20.726,2.481,8.51,.286,-.769],[-20.112,-.121,-1.244,7.02,-.312,-1.14],
    [18.889,8.967,-1.893,8.734,.071,2.047],[5.39,36.993,-3.206,8.224,1.18,1.04],
    [-7.351,37.149,-2.57,6.68,-1.366,1.21]
  ];
  for(const [i,p]of pines.entries())tree(m,...p,7+i);
  for(const [i,p]of broad.entries())tree(m,...p,42+i,true);

  // Tapered outcrops tie the rear stonework into the natural shoulder.
  for(const [j,[x,z,r,d,lo,hi]]of [
    [-12.9,5.85,2.97,1.82,-2.18,.938],[-17.7,3.23,1.8,2.42,-2.13,1.64],
    [-18.93,-4.41,2.19,4.56,-2.35,1.92],[-14.02,-6.279,3.78,2.214,-2.04,1.74],
    [-11.852,-10.97,2.39,1.86,-1.03,2.717],[-6.32,-10.38,3.505,2.218,-.692,3.748],
    [-4.89,-15.93,3.44,4.628,.671,4.907],[-3.119,-19.698,4.171,3.584,.586,6.402],
    [2.746,-23.966,4.087,3.527,1.25,6.262],[9.211,-22.911,4.937,3.967,1.068,6.447],
    [13.25,-19.31,3.52,3.19,.908,5.66],[11.98,-16.073,2.01,1.875,.749,3.49],
    [13.019,-11.71,2.01,3.458,-.832,3.744],[12.734,-7.498,2.623,2.863,-1.812,3.359],
    [10.872,-4.685,2.445,1.373,-2.055,1.37],[-10.874,10.891,2.942,2.285,-2.58,.28],
    [15.209,12.601,3.205,3.797,-4.85,-.463],[3.24,16.395,2.703,2.117,-4.062,-1.946],
    [-5.224,15.612,1.327,2.054,-3.46,-1.173],[.558,20.92,1.062,1.673,-5.879,-2.945],
    [12.151,17.899,3.081,4.106,-5.803,-2.046],[-17.173,23.392,3.79,4.604,-6.174,-2.597]
  ].entries()){
    if(m.near)fieldstone(m,x,z,r,d,lo,hi,j%2?0xc7b499:0xa7a598,23+j,8);
    else crown(m,x,lo+(hi-lo)*.409,z,r,(hi-lo)*.601,rock,0xb3b2ad,j,5);
    if(hi-lo>1.8)m.rect(x,z,r*1.144,d*(j===14?1.729:1.08),hi-.09);
    if(m.near){
      const n=2+j%2;
      for(let i=0;i<n;i++){
        const b=i*TAU/n+j,t=hi-.061*abs(hi-lo),u=x+r*.563*cos(b),v=z+.532*d*sin(b);
        fieldstone(m,u,v,r*.407,d*.437,lo,t-(hi-lo)*.12*jitter(i*41+j),0xb2aa8b,5*i+j,5);
      }
      m.foliage(()=>{
        const size=.86+.482*jitter(j);
        crown(m,x+.211*r,hi,z,.67*r,.679*size,leaves,0xb5b785,11*j,7);
        crown(m,x-.279*r,hi-.073,z-.361*d,.47*r,.917*size,leaves,0xc5b684,7*j+2,6);
      });
    }
  }
  gully(m);
}

function gully(m){
  // The photograph shows boulders and gravel, not a broad river. The
  // channel follows the mapped eastern branch. Its small wet hollows
  // stay within a few centimetres of the height mesh at the crossing.
  const bed=x=>29.54-.263*x+.36*sin(.47*x);
  const levels=[-5.38,-5.30,-5.26,-5.23,-5.19,-5.16,-5.13,-5.08,-5.01,-4.87,-4.72,-4.61,-4.53,-4.44,-4.51,-4.49,-4.41,-4.34,-4.26];
  for(let i=0;i<18;i++){
    const x=-17+i*2;
    const run=(j,s)=>{
      const a=x+2*j;
      return [a,levels[i+j]+.062,bed(a)+s*(1.31+.39*jitter(i+j))];
    };
    m.face(run(0,1),run(1,1),run(1,-1),run(0,-1),0xccd3cb,...burn);
    if(!m.near)continue;
    for(const s of sides){
      const a=run(0,s),b=run(1,s);
      const u=x+.452+jitter(i+s*.124)*.843;
      const k=bed(u)+s*(1.712+.682*jitter(i*41+s));
      const r=.42+.49*abs(jitter(i*35+s));
      const y=levels[i]+(s>0?.412:.088);
      m.face(a,b,[b[0],b[1]-.194,b[2]+s*1.22],[a[0],a[1]-.194,a[2]+s*1.22],0xb3b4a6,...rock);
      if(i%3||s>0)fieldstone(m,u,k,r,r*.731,y-.856,y+.424*r,0x9f9d8f,i+s,6);
      for(let t=0;t<3;t++){
        const w=a[0]+.614*t+.048*jitter(i+t),d=a[2]+s*.45*jitter(i+3*t);
        const h=.116+.086*jitter(i+s*24+t*9);
        const ring=j=>[w+.173*cos(j*PI/2),a[1]-.038,d+.109*sin(j*PI/2)];
        for(let j=0;j<4;j++)m.tri(ring(j),[w,a[1]+h,d],ring(j+1),0xb9b7aa,9,rock[1]);
      }
    }
  }
}

export function habiro(m) {
  terraces(m);
  crossing(m);
  halls(m);
  if(m.near)byTheDoors(m);
  grove(m);
}
