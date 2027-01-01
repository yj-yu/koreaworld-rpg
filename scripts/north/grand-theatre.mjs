// Pyongyang Grand Theatre. The centre, angle and changes in the plan follow
// OSM w473628214 and its thirteen parts w473628215 through w473628227.
// The public facade faces local -Z. References include AKS E0059957 and
// Commons 131747362, 31723442, 31721031, 31721034, 141043990, 141043991,
// 141034253 and 20898278. Heights, back walls and garden positions are
// estimates. The little mosaics are original scenes for this model.
import { PI, TAU, TEX, sin, cos, abs, min, max, round, hypot, mix, tint } from './model-kit.mjs';

const sides=[-1,1], stone=0xd3cdbf, chalk=0xf2ecdc, ash=0xaba89e, ivory=0xe3dece;
const shadow=0x7b776d, reveal=0x746958, grille=0xac9675, bronze=0x73513b;
const pine=0x284540, roofGreen=0x36716b, tile=0x284e4c, coral=0xbf8467;
const lift=([x,y,z],v)=>[x,y+v,z];
const centre=(i,n)=>(i+(1-n)*.5);
const terrace=1.14;
// The capital already contains floodlit stone, moulded flowers and an
// unlettered white lamp. Sampling those patches keeps the same draw call.
const texel=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
const patch=(x,y,w,h)=>[texel(x,y+h),texel(x+w,y+h),texel(x+w,y),texel(x,y)];
const wash=patch(151,184.45,25.37,32.4),beamLight=patch(151,184.54,25.36,7.21);
const azalea=patch(132,4,52,51),petal=patch(190,4,37,36.6);
const lightUV=[[.404,.26],[.458,.26],[.458,.73],[.404,.73]];
const toFront=(m,x,z,fn)=>m.frame(x,z,PI,fn);
const edge=(m,s,x,z,fn)=>m.frame(x,z,-s*PI/2,fn);

function panel(m,x,z,w,y,t,c,tex=0,n=1,r=1) {
  const a=x-w*.5,b=x+w*.5;
  m.wall([a,y,z],[b,y,z],[a,t,z],[b,t,z],c,tex,n,r);
}

function lamp(m,x,z,w,y,t,c=chalk) {
  const a=x-w*.5,b=x+w*.5;
  m.face([a,y,z],[b,y,z],[b,t,z],[a,t,z],c,TEX.flame,lightUV);
}

function bed(m,x,z,w,d,y,c,tex=0,bay=1) {
  const a=x-w*.5,b=x+w*.5,u=z+d*.5,v=z-d*.5;
  m.wall([a,y,u],[b,y,u],[a,y,v],[b,y,v],c,tex,w/bay,d/bay);
}

// Thin square stock between two courses. Caps are hidden.
function post(m,x,z,w,d,y,t,c) {
  const a=x-w*.5,b=x+w*.5,u=z+d*.5,v=z-d*.5;
  for(const s of [a,b])m.face([s,y,v],[s,y,u],[s,t,u],[s,t,v],tint(c,.97));
  panel(m,x,u,w,y,t,c);
  panel(m,x,v,w,y,t,c);
}

function rosette(m,x,y,z,r,c,inner) {
  for(let i=0;i<8;i++) {
    const xy=(a,t)=>[x+sin(a)*r*t,y+cos(a)*r*t,z];
    const a=PI*i/4;
    m.face(xy(a,.08),xy(a-.32,.62),xy(a,1),xy(a+.32,.62),i%2?c:inner);
  }
}

// Two hooked jaws, notched brow and a curved back on the terminal of
// each tall ridge. Its dark outline is also visible from the far bank.
function hook(m,x,y,s,h) {
  const point=(u,v,w=0)=>[x+s*h*u,y+h*v,h*w];
  if(!m.near) {
    for(const r of sides)m.face(point(-.44,.04,.19*r),point(.29,-.28,.19*r),
      point(.22,.88,.18*r),point(-.46,.99,.18*r),pine);
    return;
  }
  const profile=[[-.39,-.06],[.23,-.19],[.32,.44],[.19,.78],[-.08,.99],
    [-.42,1.04],[-.72,.9],[-.47,.82],[-.21,.55],[-.55,.48],[-.47,.31],[-.18,.26]];
  const middle=[.02,.41];
  for(let i=0;i<profile.length;i++){
    const a=profile[i],b=profile[(i+1)%profile.length];
    const P=(xy,w)=>point(...xy,w*.23);
    m.face(P(a,-1),P(b,-1),P(b,1),P(a,1),i<6?tile:pine);
    for(const r of sides)m.tri(P(a,r),P(b,r),P(middle,r),i%2?pine:0x345752);
  }
  for(const r of sides) {
    const p=(u,v)=>point(u,v,.252*r);
    m.face(p(-.23,.72),p(-.12,.82),p(.04,.73),p(-.12,.65),0x77918a);
  }
}

// Each gable ends in a pierced, terracotta coloured triangular panel.
// The bottom follows the upswing at the two ends of the short slope.
function gable(m,point,s,n,cut,top,large) {
  const low=point(0,cut),a=point(-1,cut),b=point(1,cut);
  const w=b[2],h=top[1]-low[1];
  const uv=(u,v,d)=>[top[0]+s*d,low[1]+h*v,w*u];
  if(!m.near) {
    m.tri(a,b,top,ivory);
    m.tri(b,a,low,stone);
    m.tri(uv(-.63,.14,.08),uv(.63,.14,.08),uv(0,.75,.08),coral);
    return;
  }
  for(let i=0;i<n;i++)m.tri(point(i*2/n-1,cut),point((i+1)*2/n-1,cut),top,ivory);
  const inset=(t,y,d,c)=>m.tri(uv(-t,y,d),uv(t,y,d),uv(0,y+t*.86,d),c);
  inset(.79,.056,.07,grille);
  inset(.747,.065,.11,chalk);
  inset(.685,.08,.15,coral);
  inset(.605,.104,.19,0xd79f80);
  if(!large)return;
  for(let j=0;j<6;j++)for(let i=0;i<11-j*2;i++){
    const u=(i-5+j)*.099,v=.142+j*.075;
    m.face(uv(u-.039,v,.24),uv(u,v+.028,.24),uv(u+.039,v,.24),uv(u,v-.028,.24),
      (i+j)%2?0x975946:0xa46951);
  }
}

function ridge(m,a,b,thick,colour,lowCap=true) {
  const v=lift(a,thick),w=lift(b,thick);
  m.face(a,b,w,v,colour);
  if(!m.near)return;
  const dx=b[0]-a[0],dz=b[2]-a[2],r=.44*thick/hypot(dx,dz);
  const off=p=>[p[0]+r*dz,p[1],p[2]-r*dx];
  m.face(off(a),off(b),off(w),off(v),colour);
  const d=thick*(lowCap?.36:.54);
  m.face(v,w,lift(off(w),d),lift(off(v),d),pine);
  m.face(off(v),off(w),lift(off(w),d),lift(off(v),d),tile);
}

// A Korean hip and gable roof. The end slope meets the long slope along
// one shared curve. Above that line the long roof keeps its full ridge.
// A pavilion has only one apex and a separate, stemmed finial.
function canopy(m,x,z,angle,w,d,y,rise,type='wing') {
  const main=type==='main',kiosk=type==='kiosk',medium=type==='hall';
  const a=w/2,b=d/2,cut=kiosk?1:.379,frac=kiosk?0:main?.586:.615;
  const n=m.near?(main?16:medium?12:8):4;
  const rows=m.near?(kiosk?[0,.32,.65,1]:main?[0,.19,cut,.585,.818,1]:[0,cut,.706,1]):kiosk?[0,.5,1]:[0,cut,1];
  const lip=main?.57:kiosk?.32:.42,cap=main?.58:kiosk?.28:.37;
  const light=type==='main'||type==='kiosk';
  const high=main?1.35:kiosk?.90:.74;
  function point(s,end,u,t) {
    const p=min(1,t/cut),f=a*(1-p*(1-frac)),g=b*(1-t);
    const h=y+rise*(.42*t+.58*t*t)+
      (high*(1-t)**2+(kiosk?0:rise*.052*t*t))*u**6;
    return end?[s*f,h,g*u]:[f*u,h,s*g];
  }
  const soffit=y-lip-(main?.72:.36);
  m.frame(x,z,angle,()=>{
    bed(m,0,0,w*.765,d*.765,soffit,0xa39782);
    for(const s of sides)for(const end of [false,true]){
      const p=(u,t)=>point(s,end,u,t);
      const last=end?rows.indexOf(cut):rows.length-1;
      for(let i=0;i<n;i++) {
        const u=2*i/n-1,v=2*(i+1)/n-1,A=p(u,0),B=p(v,0);
        const into=([x,,z])=>[x*.765,soffit,z*.765];
        const C=into(B),D=into(A),U=lift(A,-lip),V=lift(B,-lip);
        if(light)m.face(U,V,B,A,0xf4eeee,TEX.clock,beamLight);
        else m.face(A,B,V,U,ash);
        if(m.near) {
          m.face(U,V,C,D,light?0x857868:0x796e60);
          m.face(A,B,lift(B,.103),lift(A,.103),tile);
          if(light||medium) {
            const num=max(2,round((end?d:w)/(n*(main?.53:.6))));
            for(let k=0;k<num;k++) {
              const f=(k+.14)/num,g=(k+.62)/num;
              m.face(lift(mix(U,V,f),-.04),lift(mix(U,V,g),-.04),
                lift(mix(D,C,g),-.04),lift(mix(D,C,f),-.04),light?0xeae4d9:0xc5bea9,light?TEX.clock:0,beamLight);
            }
          }
        }else m.face(U,V,C,D,shadow);
        for(let j=0;j<last;j++){
          const t=rows[j],q=rows[j+1];
          const P=p(u,t),Q=p(v,t),R=p(v,q),S=p(u,q);
          const c=tint(roofGreen,.89+.17*t+(i%2)*.027);
          if(kiosk&&q===1)m.tri(P,Q,R,c,TEX.tile,[[0,0],[.62,0],[.31,.71]]);
          else if(m.near) {
            const span=hypot(P[0]-Q[0],P[2]-Q[2]);
            m.wall(P,Q,S,R,c,TEX.tile,max(1,round(span/.326)),min(8,max(2,round((q-t)*b/.6))));
          }else m.face(P,Q,R,S,c,TEX.tile);
        }
      }
      if(end) {
        for(const k of sides) {
          for(let i=0;i<last;i++)ridge(m,p(k,rows[i]),p(k,rows[i+1]),cap,ivory);
          if(main&&m.near)for(let i=0;i<4;i++){
            const [x,t,z]=p(k,.075+i*.055);
            m.ring(x,z,.153,.153,t+cap*.85,.075,.075,t+cap+.394,pine,5,null);
          }
        }
        if(!kiosk) {
          const top=point(1,false,s,1);
          gable(m,p,s,n,cut,top,main||medium);
          if(main||medium||m.near)hook(m,top[0],top[1]+cap*.58,s,main?1.56:.82);
          if(m.near)for(const k of sides)for(let i=last;i<rows.length-1;i++){
            const a=point(k,false,s,rows[i]),b=point(k,false,s,rows[i+1]);
            const off=(p,h)=>[p[0]+s*.31,p[1]+h,p[2]];
            m.face(off(a,.15),off(b,.15),off(b,-.18),off(a,-.18),tile);
            m.face(a,b,off(b,.15),off(a,.15),pine);
          }
        }
      }
    }
    if(!kiosk){
      for(let i=0;i<n;i++)ridge(m,point(1,false,i*2/n-1,1),
        point(1,false,(i+1)*2/n-1,1),cap,ivory);
    }else{
      const h=y+rise;
      m.ring(0,0,.44,.44,h-.12,.25,.25,h+.39,pine,8);
      m.ring(0,0,.18,.18,h+.33,.24,.24,h+.91,tile,8);
    }
  });
}

// Borrow only glazing, stone and the plain light strip already in the
// capital atlas. The timber, transoms and stone reliefs have real depth.
function windowBay(m,x,z,w,y,t,style='side',seed=0) {
  const big=style==='large',small=style==='small',door=style==='door';
  if(!m.near){
    panel(m,x,z+.044,w,y,t,door?bronze:0x4c6067);
    return;
  }
  const b=x-w*.5,a=x+w*.5;
  panel(m,x,z+.04,w+.21,y-.07,t+.12,door?0x514334:reveal);
  const p=z+.09;
  if(door) {
    panel(m,x,p,w,y,t,0x8f4831);
    panel(m,x,p+.04,w-.16,t-.79,t-.13,0x343f43);
    for(const s of sides){
      const u=x+s*w*.235;
      panel(m,u,p+.061,w*.437,y+.12,t-.94,0x6f352c);
      panel(m,u,p+.095,w*.364,y+.22,t-1.03,0x955138);
      panel(m,u,p+.14,w*.293,y+.32,y+.86,0x7c3b2d);
      panel(m,u,p+.18,w*.273,y+.96,t-1.18,0x3b4343);
      post(m,x+s*.19,p+.21,.095,.12,y+1.1,y+1.73,0xe3b96c);
      panel(m,x+s*w*.174,p+.12,.09,t-.79,t-.13,bronze);
    }
    return;
  }
  const k=(seed*7+25)%64;
  const u0=((k%8)*32+3.3)/256, v0=1-(Math.floor(k/8)*32+26)/256;
  const uv=[[u0,v0],[u0+.098,v0],[u0+.098,v0+.088],[u0,v0+.088]];
  m.face([b,y,p],[a,y,p],[a,t,p],[b,t,p],big?0x96a0a3:0x859298,TEX.glass,uv);
  const r=big?.12:.086,c=big?0xb19368:0x887b63;
  if(!small) {
    const y1=t-(t-y)*(big?.29:.24);
    panel(m,x,p+.065,w,y1-.058,y1+.059,c);
    for(const s of sides)panel(m,x+s*w/6,p+.098,r,y,t,c);
    if(big) {
      panel(m,x,p+.12,w+.2,y1-.297,y1-.095,ash);
      panel(m,x,p+.13,w,y1-1.22,y1-1.13,c);
      for(const s of sides)post(m,x+s*(w/2+.07),p+.10,.15,.19,y,t+.16,stone);
      m.box(x,p+.13,w+.34,.34,y-.16,y-.046,ivory);
    }
  }else panel(m,x,p+.06,r,y,t,c);
  if(!big)panel(m,x,p+.084,w+.17,y-.11,y-.038,ivory);
}

function tablet(m,x,z,w,y,front) {
  const r=w/2;
  panel(m,x,z+.046,w,y-r,y+r,0xb0a392);
  panel(m,x,z+.09,w-.19,y-r+.09,y+r-.09,stone);
  panel(m,x,z+.13,w-.38,y-r+.18,y+r-.18,0xc7b79a);
  if(!front) {
    const q=w*.393;
    m.face([x-q,y-q,z+.17],[x+q,y-q,z+.17],[x+q,y+q,z+.17],[x-q,y+q,z+.17],0xf7ede0,TEX.arch,petal);
  }else {
    const q=w*.422;
    m.face([x-q,y-q,z+.179],[x+q,y-q,z+.179],[x+q,y+q,z+.179],[x-q,y+q,z+.179],0xede0c4,TEX.arch,azalea);
  }
}

function lowerBay(m,x,z,kind,i,entry=false) {
  const wide=kind==='wide',w=wide?4.92:kind==='door'?2.0:entry?2.49:1.98;
  windowBay(m,x,z,w,kind==='door'?terrace+.01:2.24,4.96,kind==='door'?'door':wide?'side':entry?'side':'small',i);
  windowBay(m,x,z,kind==='door'?2.39:w,7.11,9.79,wide||entry?'side':'small',i+2);
  if(!m.near)return;
  const n=wide?2:1;
  for(let j=0;j<n;j++)tablet(m,x+centre(j,n)*2.48,z,entry&&abs(x)<.02?1.19:1.93,entry&&abs(x)<.02?6.403:6.04,entry);
  for(const s of sides)panel(m,x+s*(w*.5+.22),z+.095,.139,2.06,9.94,stone);
}

// In the side elevations these are narrow pierced circles and diamonds
// between the posts of a white parapet, above the glazed tile drip.
function border(m,w,z,y,n,pierced) {
  const bay=w/n;
  if(!m.near) {
    panel(m,0,z,w,y,y+1.02,ivory);
    panel(m,0,z+.09,w,y+.42,y+.79,pierced?shadow:grille);
    return;
  }
  m.box(0,z,w,.38,y,y+.32,stone);
  m.box(0,z+.025,w+.05,.39,y+.87,y+1.06,ivory);
  for(let i=0;i<=n;i++)post(m,(i-n*.5)*bay,z,.29,.47,y-.09,y+1.16,ivory);
  for(let i=0;i<n;i++) {
    const x=centre(i,n)*bay,q=max(2,round(bay/(pierced?.776:1.46)));
    if(pierced){
      panel(m,x,z,bay-.15,y+.31,y+.88,0x938d7b);
      for(let j=0;j<q;j++) {
        const u=x+centre(j,q)*bay/q,r=bay/q*.52;
        m.face([u-r,y+.594,z+.05],[u,y+.279,z+.05],[u+r,y+.594,z+.05],
          [u,y+.909,z+.05],stone);
        const t=min(.207,r*.58);
        m.face([u-t,y+.594,z+.097],[u,y+.405,z+.097],[u+t,y+.594,z+.097],
          [u,y+.783,z+.097],0x5e5e52);
      }
    }else{
      for(let j=1;j<q;j++)panel(m,x+(j/q-.5)*bay,z+.025,.18,y+.29,y+.91,ivory);
      panel(m,x,z+.033,bay-.23,y+.59,y+.71,ash);
    }
  }
}

// The facade uses pale stone versions of timber brackets. Thin blue-green
// and ochre lines sit under the grey paint. The main beam has three arms
// per bay. Secondary wings have one short corbel per window.
function brackets(m,z,rise,w,n,large=false) {
  const y=rise;
  if(!m.near) {
    panel(m,0,z,w,y-1.08,y+.1,ash);
    return;
  }
  panel(m,0,z,w,y-1.6,y+.28,0xa59783);
  panel(m,0,z+.03,w,y-1.44,y-1.32,0x726853);
  panel(m,0,z+.08,w,y-1.23,y-1.13,0x859283);
  panel(m,0,z+.054,w,y-.98,y-.82,0xb09a71);
  panel(m,0,z+.116,w,y-.52,y-.36,0x485c54);
  const span=w/n;
  if(large)m.face([-w/2,y-1.52,z+.038],[w/2,y-1.52,z+.038],[w/2,y+.09,z+.038],[-w/2,y+.09,z+.038],0xaca18e,TEX.clock,beamLight);
  for(let i=0;i<=n;i++) {
    const x=(i-n*.5)*span;
    panel(m,x,z+.27,.38,y-1.6,y,stone);
    if(!large){
      m.face([x-.224,y-.91,z+.2],[x+.224,y-.91,z+.2],[x+.224,y+.02,z+1.1],
        [x-.224,y+.02,z+1.1],ivory);
      continue;
    }
    for(const s of sides) {
      const u=x+s*.154;
      m.face([u,y-.06,z+1.59],[u,y+.11,z+.02],[u,y-1.24,z+.02],[u,y-.71,z+.93],ash);
    }
    m.face([x-.15,y-.71,z+.93],[x+.15,y-.71,z+.93],[x+.15,y-.05,z+1.59],
      [x-.15,y-.05,z+1.59],ivory);
    for(let j=0;j<2;j++) {
      const t=y-.94+.57*j,b=.48+j*.25,v=z+.75+j*.58;
      m.face([x-b*.38,t-.21,v],[x+b*.38,t-.21,v],[x+b*.75,t+.06,v],[x-b*.75,t+.06,v],stone);
      m.face([x-b*.38,t-.21,v],[x-b*.75,t+.06,v],[x-b*.75,t+.06,z+.04],[x-.12,t-.43,z+.04],ash);
      m.face([x+b*.38,t-.21,v],[x+b*.75,t+.06,v],[x+b*.75,t+.06,z+.04],[x+.12,t-.43,z+.04],ash);
      panel(m,x,v+.07,.31,t-.11,t+.18,ivory);
    }
    if(i%3!==0)continue;
    rosette(m,x,y-1.4,z+.34,.191,grille,shadow);
  }
}

// Framed stage art uses hills, flowers, fans and a rising moon. No
// photographic cutouts are shipped. Each panel keeps its own palette.
function picture(m,x,z,w,y,h,scene) {
  const sky=[0xe39371,0xdaa36d,0xacb39c,0x7187a0,0x7fa8c1,0xb7d2d4,0xa69592,0x6897b4];
  const horizon=[0xedd199,0xf5ce72,0xf4dcc0,0xc9794f,0xeab776,0xe9b174,0xf5d78a,0xffcd85];
  const k=scene%8;
  const p=(u,v,r=0)=>[x+u*w,y+v*h,z+r*.038];
  const quad=(v,t,r,c)=>m.face(p(-.5,v,r),p(.5,v,r),p(.5,t,r),p(-.5,t,r),c);
  const disk=(a,b,r,d,c,n=14)=>{
    const point=i=>p(a+sin(i*TAU/n)*r,b+cos(i*TAU/n)*r*w/h,d);
    for(let i=0;i<n;i++)m.tri(p(a,b,d),point(i),point(i+1),c);
  };
  const strip=(pts,l,c,f=.025)=>{
    for(let i=1;i<pts.length;i++){
      const [u,v]=pts[i-1],[a,b]=pts[i];
      m.face(p(u-f,v,l),p(u+f,v,l),p(a+f,b,l),p(a-f,b,l),c);
    }
  };
  quad(0,1,0,sky[k]);
  quad(.026,.426,1,0xd98e5b);
  const a=k%2===0?-.125:.12;
  disk(a,.647,k<2?.327:.237,2,horizon[k],m.near?16:7);
  for(let j=0;j<(m.near?3:1);j++) {
    const count=m.near?9:4,colour=[k===0?0x657b62:k%2?0x9b5b43:0x62788e,
      k%2?0x7e4943:0x465759,k%2?0x563d35:0x334746][j];
    const q=(i,base)=>{
      const t=i/count,ht=base?.014:max(.048,.49-j*.126+.127*sin(t*8+k+j)+.041*cos(t*21+k));
      return p(t-.5,ht,3+j);
    };
    for(let i=0;i<count;i++)m.face(q(i,true),q(i+1,true),q(i+1,false),q(i,false),colour);
  }
  if(!m.near)return;
  if(k===0||k===2||k===3) {
    for(let j=0;j<(k===0?5:3);j++){
      const bx=.46*sin(k+7*j),r=.11+(.48-.06*j)*.16;
      const cx=.32*sin(j*3+k),cy=.198+.136*j;
      strip([[bx,.023],[bx*.935,cy*.64],[cx,cy]],6,0x496443,.019);
      for(const s of sides) {
        const px=bx*.935;
        m.face(p(px,cy*.59,7),p(px+.072*s,cy*.77,7),p(px+.135*s,cy*.8,7),
          p(px+.088*s,cy*.666,7),s===1?0x9baf65:0x6f824e);
      }
      for(let i=0;i<7;i++){
        const pt=(a,t)=>p(cx+r*t*sin(a),cy+r*w/h*t*cos(a),8);
        const f=i*TAU/7;
        m.face(pt(f,.086),pt(f-.39,.65),pt(f,1),pt(f+.39,.65),i%2?0xffdcd2:0xd95256);
      }
      disk(cx,cy,r*.29,9,0xf7bd5a,7);
    }
  }else if(k===1||k===4||k===7) {
    const pivot=[k===4?.17:-.19,.14];
    const pt=(i,t,d=7)=>{
      const a=(i-6)/5.98+.49*(k===4?-1:1);
      return p(pivot[0]+.672*t*sin(a),pivot[1]+.672*t*w/h*cos(a),d);
    };
    for(let i=0;i<12;i++){
      m.face(pt(i,.295),pt(i+1,.295),pt(i+1,1),pt(i,1),i%2?0xe7ce98:0xf5e7c8);
      m.face(pt(i,.89,8),pt(i+1,.89,8),pt(i+1,1,8),pt(i,1,8),i%2?0xb43433:0xc85142);
      m.tri(p(...pivot,6),pt(i,.38,6),pt(i+.59,.38,6),0xf3c37b);
    }
    disk(...pivot,.051,8,0xc7904c,7);
  }else{
    for(let i=0;i<3;i++){
      const u=.21-.163*i,v=.8-.091*i;
      for(const s of sides)m.tri(p(u,v,6),p(u+.117*s,v+.063,6),p(u+.031*s,v-.03,6),0x40515a);
    }
    for(let i=0;i<4;i++){
      const u=-.361+.21*i,v=.13+(i%2)*.066;
      m.tri(p(u-.112,v,7),p(u+.11,v,7),p(u+.024,v+.338-.027*i,7),0xe3d2a0);
    }
  }
}

function frameArt(m,x,z,w,y,h,id) {
  panel(m,x,z,w+.64,y-.32,y+h+.31,0x96775e);
  panel(m,x,z+.065,w+.48,y-.22,y+h+.23,ivory);
  if(m.near){
    for(const s of sides)post(m,x+s*(w*.5+.18),z+.143,.19,.34,y-.27,y+h+.28,stone);
    m.box(x,z+.142,w+.72,.43,y-.31,y-.15,chalk);
    m.box(x,z+.125,w+.66,.38,y+h+.125,y+h+.24,ivory);
  }
  picture(m,x,z+.188,w,y,h,id);
}

function slab(m,x,z,w,d,y,h,c=stone) {
  m.box(x,z,w,d,y,h,c,m.near?TEX.stone:0,1.88,.6);
  const parts=d>3.23?Math.ceil(d/.547):1;
  for(let i=0;i<parts;i++)m.tread(x,z+centre(i,parts)*d/parts,w,d/parts,h);
}

function stair(m,x,z,w,n=7,h=terrace,d=.434,first=.025) {
  for(let j=0;j<n;j++) {
    const y=first+(j+1)*(h-first)/n;
    const v=z-d*(n-j-.5);
    m.box(x,v,w,d,-.21,y,j%2?0xc7c4ba:stone);
    m.tread(x,v,w,d,y);
    if(m.near) {
      panel(m,x,v-d*.5-.032,w,y-.068,y-.017,ivory);
      const sp=round(w/1.664);
      for(let i=1;i<sp;i++) {
        const u=x+(i/sp-.5)*w;
        m.face([u,y+.022,v-.19],[u+.042,y+.022,v-.19],[u+.042,y+.022,v+.17],
          [u,y+.022,v+.17],ash);
      }
    }
  }
}

// Eight dressed octagonal pillars on the long front, two shorter
// returns and two pairs at the recessed side doors.
function pier(m,x,z,base=terrace,top=10.03,r=.864) {
  const n=m.near?8:6;
  const ring=(a,y,b,t,c,cap=null)=>m.ring(x,z,a,a,y,b,b,t,c,n,cap,PI/8);
  if(!m.near) {
    ring(r,base,r,top,stone);
    return;
  }
  const d=r*1.33;
  ring(d,base,d,base+.644,ash);
  ring(d,base+.644,r*1.13,base+.835,stone,stone);
  const pt=(i,y)=>[x+r*cos(PI/8+i*PI/4),y,z+r*sin(PI/8+i*PI/4)];
  const uv=wash;
  for(let i=0;i<8;i++){
    const a=pt(i,base+.795),b=pt(i+1,base+.795);
    const c=pt(i,top-.354),d=pt(i+1,top-.354);
    m.face(a,b,d,c,0xeee9e6,TEX.clock,uv);
  }
  ring(r*1.041,top-.4,r*1.24,top-.198,0xc4ae8e);
  ring(r*1.25,top-.196,r*1.25,top,ivory);
  m.block(Array.from({length:8},(_,i)=>[x+d*cos(PI/8+i*PI/4),z+d*sin(PI/8+i*PI/4)]),top);
  // The base is wider than the stem. Use a second ring only for the camera.
  m.rect(x,z,r*1.79,r*1.79,top,base+.92);
}

function flowerpot(m,x,z) {
  m.box(x,z,1.56,3.17,-.24,terrace+.1,0xbeb7ab,TEX.stone,1.21,.64);
  m.box(x,z,1.7,3.242,terrace+.08,terrace+.24,ivory);
  m.rect(x,z,1.71,3.25,terrace+1.34);
  m.ring(x,z,.514,.514,terrace+.22,.774,.774,terrace+.815,stone,8,0x4d5240,PI/8);
  if(!m.near)return;
  for(let i=0;i<8;i++){
    const a=i*TAU/8;
    const p=(r,h,t=a)=>[x+r*cos(t),terrace+.82+h,z+r*sin(t)];
    m.face(p(.11,0),p(.48,.36,a-.4),p(.759,.42+.42*(i%3)),
      p(.342,.29,a+.4),i%2?0x6a7d39:0x455c36);
  }
}

function drum(m,s) {
  const x=s*33.21,z=-61.27,a=s===1?5.62:5.97,b=5.91;
  const d=2*b,w=2*a;
  m.box(x,z,w+.38,d+.38,-1,2.13,ash,m.near?TEX.stone:0,1.63,.69);
  m.rect(x,z,w+.38,d+.38,12.92);
  m.box(x,z,w,d,2.14,11.87,stone,m.near?TEX.paving:0,2.31,2.19);
  m.box(x,z,w+.49,d+.49,2.02,2.32,ivory);
  m.box(x,z,w+.68,d+.67,11.48,11.83,ivory);
  m.box(x,z,w+1.42,d+1.37,11.82,12.34,stone);
  toFront(m,x,z-b,()=>{
    frameArt(m,0,.084,5.65,2.72,8.33,s===1?1:0);
    if(!m.near)return;
    for(const u of sides) {
      post(m,u*(a-.186),.031,.35,.175,2.31,11.47,0xc9c1b3);
      lamp(m,u*1.19,.54,.369,11.54,11.704);
    }
  });
  const top=12.692;
  for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
    const r=i%2?a:b,k=i%2?d:w;
    panel(m,0,r+.694,k+1.42,12.26,12.67,roofGreen,TEX.tile,round(k/.4),1);
    border(m,k+.284,r+.15,top,3,true);
    if(!m.near)return;
    panel(m,0,r+.708,k+1.42,12.645,12.761,ivory);
    for(let j=-1;j<=1;j++)lamp(m,3.33*j,r+.27,.188,13.76,13.85);
  });
  m.box(x,z,w+.52,d+.52,12.21,top,ivory);
  const span=8.35;
  for(let i=0;i<4;i++)for(let j=0;j<4;j++){
    if(i>0&&i<3&&j>0&&j<3)continue;
    const u=x+centre(i,4)*span/3,v=z+centre(j,4)*span/3;
    const P=(a,y)=>[u+.397*cos(PI*.5*a+PI/4),y,v+.397*sin(PI*.5*a+PI/4)];
    for(let k=0;k<4;k++)m.face(P(k,top-.09),P(k+1,top-.09),P(k+1,16.91),P(k,16.91),
      0xf2eee1,TEX.clock,beamLight);
    if(m.near){
      post(m,u,v,.75,.75,16.474,16.854,0xbcb198);
      post(m,u,v,.683,.683,13.23,13.5,ash);
    }
  }
  m.box(x,z,9.43,9.43,16.766,17.52,ash);
  if(m.near) {
    for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
      panel(m,0,4.753,9.47,16.832,17,grille);
      lamp(m,0,4.825,7.87,17.083,17.197);
      for(let j=-3;j<=3;j++) {
        const u=j*1.393;
        m.beam([u,16.64,4.35],[u,17.354,5.853],.333,stone);
      }
    });
    bed(m,x,z,8.21,8.21,16.722,0x9d907a);
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)
      bed(m,x+i*2.63,z+j*2.63,2.17,2.17,16.674,0xb8b096);
  }
  canopy(m,x,z,0,15.76,15.76,17.86,3.13,'kiosk');
}

function lintel(m,x,z,w,d,flashing=true) {
  m.box(x,z,w,d,9.98,10.888,stone);
  m.rect(x,z,w,d,11.83,9.98);
  m.box(x,z,w+.46,d+.44,10.876,11.327,ivory);
  if(!flashing)return;
  const front=z-d*.5;
  panel(m,x,front-.284,w+.424,11.324,11.83,roofGreen,TEX.tile,round(w/.36),1);
  if(m.near) {
    panel(m,x,front-.328,w+.505,11.279,11.398,tile);
    for(const s of sides) {
      edge(m,s,x+s*(w*.5+.248),z,()=>{
        panel(m,0,0,d+.51,11.29,11.78,roofGreen,TEX.tile,round(d/.395),1);
      });
    }
  }
  m.box(x,z,w+.32,d+.34,11.295,12.233,stone);
}

function portico(m) {
  const w=54.72;
  const bay=5.628,axis=-56.481;
  slab(m,0,-54.961,w,5.642,-.41,terrace);
  stair(m,0,-57.782,33.16);
  for(const s of sides) {
    const cx=s*24.077;
    slab(m,cx,-60.52,6.566,5.476,-.44,terrace);
    flowerpot(m,s*17.347,-59.381);
    stair(m,s*19.124,-57.782,1.872);
    // Extra tread between the flight and the return's end block.
    slab(m,s*20.438,-59.335,.706,3.106,-.33,terrace);
    const xpos=s*22.342;
    for(const x of [xpos,26.121*s])pier(m,x,-61.317,terrace,10.03,.771);
    pier(m,xpos,-56.891,terrace,10.03,.764);
    lintel(m,s*24.274,-57.712,7.179,11.397,false);
    panel(m,s*24.291,-63.675,7.651,11.308,11.751,roofGreen,TEX.tile,22,1);
    edge(m,-s,s*20.432,-60.515,()=>{
      panel(m,0,0,6.145,11.298,11.753,roofGreen,TEX.tile,16,1);
    });
    m.box(s*24.276,-57.712,7.196,11.519,11.226,12.186,stone);
    if(m.near)for(const x of [xpos,s*26.121])lamp(m,x,-63.72,.218,10.932,11.062);
  }
  for(let i=0;i<8;i++) {
    const x=centre(i,8)*bay;
    pier(m,x,axis);
    if(!m.near)continue;
    panel(m,x,-57.79,.304,10.957,11.14,shadow);
    lamp(m,x,-57.835,.227,10.999,11.109,chalk);
    lamp(m,x,axis-.912,.611,9.565,9.697,0xc6b196);
    bed(m,x,-55.83,1.153,1.32,9.905,ivory);
  }
  lintel(m,0,-54.961,41.38,5.346);
  if(!m.near)return;
  bed(m,0,-54.994,w,5.408,terrace+.023,0xc2b9a7,TEX.paving,1.136);
  for(let i=0;i<9;i++) {
    const x=centre(i,9)*bay;
    bed(m,x,-54.398,3.033,2.474,9.933,0xc9b998);
    bed(m,x,-54.398,2.73,2.17,9.893,0x968b76);
    m.ring(x,-54.398,.254,.254,9.831,.275,.275,9.911,ivory,8);
  }
  // The free-standing poster in the 2019 views doubles as the plinth
  // in front of the second western column.
  const x=-bay*1.5,z=-57.446;
  m.box(x,z,1.893,.58,terrace,terrace+.42,0x6a7473);
  m.box(x,z,1.80,.242,terrace+.41,4.462,0x415266);
  toFront(m,x,z-.204,()=>picture(m,0,0,1.67,terrace+.564,2.645,7));
  m.rect(x,z-.188,1.91,.85,4.46);
  m.beam([0,11.94,-57.357],[0,17.725,-57.357],.072,0xc3c4ba);
}

function entrance(m) {
  m.box(0,-40.016,54.72,24.492,-.75,12.458,0xaba497);
  m.rect(0,-40.016,54.72,24.492,24.71);
  toFront(m,0,-52.262,()=>{
    for(let j=-4;j<=4;j++)lowerBay(m,j*5.628,0,abs(j)<2?'door':'window',j+4,true);
    if(!m.near)return;
    panel(m,0,.17,2.38,5.087,5.683,0x9e4936);
    for(let i=-2;i<=2;i++) {
      const x=i*.408;
      m.face([x-.135,5.395,.224],[x,5.256,.224],[x+.135,5.395,.224],[x,5.537,.224],0xd9ad61);
    }
    for(let j=-5;j<=5;j++) {
      const x=centre(j+5,11)*5.628;
      if(abs(x)>27)continue;
      for(const s of sides)panel(m,x+s*1.595,.06,.133,terrace,9.947,0xbdb5a6);
    }
  });
  for(const s of sides) {
    const x=s*32.322;
    m.box(x,-45.415,10.018,35.206,-.627,12.594,stone,TEX.paving,2.42,2.56);
    m.rect(x,-45.415,10.018,35.206,14.17);
    m.box(x,-41.502,10.41,27.78,-.715,2.047,ash,TEX.stone,1.56,.69);
    m.rect(x,-41.502,10.41,27.78,2.047);
    edge(m,-s,s*27.289,-56.477,()=>{
      lowerBay(m,0,0,'door',2,true);
      if(m.near)panel(m,0,.072,5.637,1.11,1.268,ash);
    });
    edge(m,s,s*37.367,-41.415,()=>{
      for(const [i,v] of [-10.26,-5.53,-1.52,2.29,6.38,10.51].entries())
        lowerBay(m,v,0,i===0||i===4?'wide':'slim',i,false);
      panel(m,0,.243,27.52,2.035,2.242,ash);
      m.box(0,0,28.28,1.63,11.301,12.231,ivory);
      panel(m,0,.863,28.278,12.212,12.745,roofGreen,TEX.tile,round(28/.38),1);
      border(m,27.515,.25,12.74,6,true);
    });
    drum(m,s);
  }
  portico(m);
}

function frontGallery(m) {
  const z=-48.364;
  m.box(0,-33.125,31.298,30.478,12.387,23.958,stone,TEX.paving,2.62,2.37);
  m.box(0,-49.018,34.366,3.224,14.844,15.393,ash);
  m.box(0,-49.235,34.628,2.873,15.193,15.496,ivory);
  toFront(m,0,z,()=>{
    for(let j=-2;j<=2;j++) {
      const x=j*5.991;
      windowBay(m,x,.031,2.34,12.838,14.202,'side',j+2);
      windowBay(m,x,.067,4.35,16.056,20.622,'large',j+6);
    }
    for(let i=0;i<6;i++){
      const u=centre(i,6)*5.991;
      const n=m.near?10:6;
      const col=(a,y)=>[u+.489*cos(TAU*a/n),y,.397+.489*sin(TAU*a/n)];
      for(let j=0;j<n;j++)m.face(col(j,15.42),col(j+1,15.42),col(j+1,22.124),col(j,22.124),
        0xf3eee1,TEX.clock,beamLight);
      if(!m.near)continue;
      m.ring(u,.397,.487,.487,21.365,.783,.783,21.926,stone,8);
      m.box(u,.381,1.314,1.171,21.895,22.123,0xb4a58c);
    }
    border(m,34.086,2.135,15.432,6,false);
    brackets(m,.644,23.1,29.955,15,true);
    if(!m.near)return;
    panel(m,0,.337,31.286,21.102,21.259,grille);
    for(let i=0;i<5;i++){
      const x=centre(i,5)*5.991;
      lamp(m,x,.428,4.365,20.623,20.693);
      lamp(m,x,2.362,2.872,15.392,15.499);
    }
  });
  for(const s of sides) {
    edge(m,s,s*15.671,-33.125,()=>{
      for(let i=0;i<5;i++)windowBay(m,centre(i,5)*5.91,.066,3.92,16.175,20.57,'large',i+1);
      brackets(m,.383,23.10,29.54,14);
    });
    m.box(16.116*s,-33.93,3.052,32.55,14.886,15.483,ivory);
    edge(m,s,s*17.446,-33.82,()=>border(m,31.992,0,15.441,6,false));
  }
  m.box(0,-33.036,32.6,31.109,22.987,23.815,0x96856c);
  canopy(m,0,-32.932,0,41.46,36.584,24.312,7.815,'main');
  // The two lower wings project above the stone parapet on the short side.
  for(const s of sides) {
    const x=s*25.173;
    m.box(x,-38.946,19.114,17.935,12.535,16.694,stone);
    toFront(m,x,-47.925,()=>{
      for(let i=-1;i<=1;i++)windowBay(m,i*4.603,0,3.43,13.114,15.781,'side',4+i);
      brackets(m,.091,16.66,15.741,6);
    });
    edge(m,s,s*34.758,-38.878,()=>{
      for(let i=0;i<4;i++)windowBay(m,centre(i,4)*4.07,0,2.283,13.104,15.462,'small',i);
    });
    canopy(m,x,-38.917,0,21.764,21.808,17.398,3.54,'hall');
  }
}

function serviceRows(m,w,n,h,y=1.692,levels=2,service=false) {
  const pitch=w/n;
  const wall=(h-y)/levels;
  const door=service&&n%2===1;
  if(!m.near){
    panel(m,0,.074,w,y,h,ivory,TEX.screen,n,levels);
    return;
  }
  for(let j=0;j<levels;j++)for(let i=0;i<n;i++){
    const centreBay=i===Math.floor(n/2),x=centre(i,n)*pitch,t=y+j*wall;
    const first=j===0&&door&&centreBay;
    windowBay(m,x,.057,pitch*(first?.635:.47),first?.22:t+.548,t+wall-.65,first?'door':'small',i+j*n);
    if(j===0&&i%2===0)post(m,x-pitch/2,.038,.274,.235,y-.566,h+.515,ivory);
  }
  for(let i=1;i<levels;i++)panel(m,0,.089,w,y+i*wall-.166,y+i*wall+.042,0xc1b6a4);
  panel(m,0,.149,w+.024,h+.115,h+.422,ivory);
  panel(m,0,.19,w,1.02,1.282,ash);
  if(door)m.box(0,.451,pitch*.949,.929,-.31,.207,ash);
}

function sideHalls(m) {
  m.box(0,-4.432,38.403,48.43,-1,20.391,0xcfc8b8);
  m.rect(0,-5.28,38.403,46.61,24.84);
  m.box(0,7.674,49.829,19.04,14.166,23.621,stone,TEX.paving,3.44,2.84);
  for(const s of sides) {
    const side=s===1?32.562:34.542;
    const x=s*(side+19.018)/2;
    m.box(x,-5.275,side-19.018,45.096,-.793,13.496,stone,TEX.paving,2.69,2.723);
    m.rect(x,-5.275,side-19.018,45.096,16.933);
    edge(m,s,s*side,-5.257,()=>{
      serviceRows(m,44.627,11,12.044,1.45,3,true);
      m.box(0,.218,44.992,.784,12.71,13.254,ivory);
      m.box(0,.067,45.145,.798,13.236,13.722,ash);
    });
    edge(m,s,s*19.238,-15.421,()=>{
      for(let i=0;i<6;i++)windowBay(m,centre(i,6)*4.29,0,2.415,15.735,18.345,'small',i);
    });
    edge(m,s,s*24.971,7.632,()=>{
      for(let i=0;i<5;i++)windowBay(m,centre(i,5)*3.665,0,1.634,17.608,19.079,'small',i);
      serviceRows(m,17.47,5,22.617,19.866,1);
    });
    canopy(m,s*(side*.5+8.94),-5.54,PI/2,48.146,side-14.366,14.528,4.39,'wing');
  }
  canopy(m,0,-10.647,0,41.372,23.182,21.136,4.914,'hall');
  canopy(m,0,7.643,0,53.153,21.609,24.462,5.324,'hall');
}

// The tower of the stage is visible over the front ridge. The east
// gallery has an open colonnade. The opposite gable overlooks the
// picture wall, with a horizontal artwork below its upper windows.
function stage(m) {
  const z=31.024;
  m.box(-2.295,z,75.815,27.538,-.729,14.586,stone,TEX.paving,3.125,2.66);
  m.rect(-2.295,z,75.815,27.538,16.33);
  m.box(-.812,z,79.812,27.98,10.697,15.477,stone,TEX.paving,2.62,2.51);
  m.rect(-.812,z,79.812,27.98,16.05,10.69);
  edge(m,1,35.649,z,()=>{
    for(let i=0;i<5;i++)lowerBay(m,centre(i,5)*5.244,0,i===2?'door':'side',i,true);
    for(let i=0;i<6;i++)pier(m,centre(i,6)*5.255,2.50,terrace,10.725,.71);
    for(let i=0;i<6;i++){
      const x=centre(i,6)*4.214;
      windowBay(m,x,3.47,2.24,12.541,14.366,'small',i);
    }
    border(m,27.54,3.495,10.957,6,false);
  });
  m.frame(39.268,z,PI/2,()=>{
    slab(m,0,1.847,27.33,3.694,-.41,terrace);
    stair(m,0,0,19.77,7,terrace,.339,.026);
    for(const s of sides){
      m.box(s*10.351,-1.15,.914,2.3,-.48,terrace+.046,0xb6b0a4);
      m.rect(s*10.351,-1.15,.914,2.3,terrace+.046);
    }
  });
  edge(m,-1,-40.236,z,()=>{
    if(m.near) {
      panel(m,0,.31,20.346,2.067,7.408,ash);
      for(let i=0;i<4;i++)picture(m,centre(i,4)*4.914,.406,4.864,2.253,4.943,2+i);
      m.box(0,.449,20.58,.596,2.009,2.227,stone);
      m.rect(0,.449,20.58,.596,7.457);
      for(const s of sides)windowBay(m,s*11.873,0,2.628,2.186,7.304,'side',3);
    }else panel(m,0,.126,19.875,2.203,7.212,0x9f8769);
    serviceRows(m,25.631,7,13.394,8.066,1);
  });
  for(const s of sides){
    const x=s===1?30.972:-31.749;
    m.box(x,z,16.56,26.98,15.373,16.424,0xc5bcab);
    canopy(m,x,z,PI/2,30.639,20.63,17.19,4.509,'wing');
    for(const d of sides)m.frame(x-(s>0?2.139:0),z+d*13.844,d===1?0:PI,()=>{
      const w=s>0?12.881:16.157;
      panel(m,0,.016,w,1.612,14.553,ivory,TEX.screen,4,3);
      if(m.near)panel(m,0,.09,w+.159,14.023,14.46,ivory);
    });
  }
  m.box(-.526,34.378,43.735,34.347,14.377,32.629,0xcac4b8,TEX.paving,3.971,3.657);
  m.rect(-.526,34.378,43.735,34.347,38.31,14.826);
  for(const s of sides) {
    edge(m,s,-.526+21.916*s,34.35,()=>{
      for(let i=0;i<=6;i++)post(m,(i-3)*5.264,.075,.521,.329,21.698,31.775,ivory);
      if(m.near)for(let i=0;i<6;i++) {
        const x=centre(i,6)*5.264;
        panel(m,x,.087,4.594,22.415,30.219,ash);
        panel(m,x,.146,4.238,22.732,29.902,0xd1cbbd);
      }
      brackets(m,.243,32.422,31.972,12);
    });
    m.frame(-.526,34.378+17.198*s,s===1?0:PI,()=>{
      if(m.near)for(let i=-4;i<=4;i++)post(m,i*4.933,.069,.487,.299,24.83,31.859,stone);
      brackets(m,.225,32.422,41.725,16);
    });
  }
  m.box(-.526,34.378,44.213,34.939,32.27,32.984,0x9f9280);
  canopy(m,-.526,34.378,0,49.156,39.38,33.583,8.718,'main');
}

function dressingRooms(m) {
  const x=-.961;
  m.box(x,48.183,61.933,6.859,-.61,17.995,0xcac3b1);
  m.rect(x,48.183,61.933,6.859,19.67);
  m.box(x,59.864,65.22,16.569,-.419,13.826,stone,TEX.paving,2.456,2.587);
  m.rect(x,59.864,65.22,16.569,14.79);
  m.box(x,70.378,39.75,4.536,-.56,15.413,stone,TEX.paving,2.167,2.34);
  m.rect(x,70.509,39.75,4.798,17.46);
  for(const s of sides) {
    edge(m,s,x+s*31.011,48.161,()=>serviceRows(m,6.462,2,16.409,1.58,4));
    edge(m,s,x+s*32.676,59.864,()=>serviceRows(m,15.96,4,12.86,1.039,3));
    edge(m,s,x+s*19.923,70.399,()=>serviceRows(m,4.033,1,14.684,1.403,3));
    m.frame(x+s*26.154,68.19,0,()=>{
      serviceRows(m,12.087,3,13.157,1.379,3,true);
      m.box(0,.516,12.543,1.224,13.362,13.858,ivory);
    });
  }
  m.frame(x,72.69,0,()=>{
    serviceRows(m,38.363,9,14.446,1.229,3,true);
    m.box(0,.349,39.93,1.12,14.879,15.517,ivory);
    m.box(0,.742,6.23,1.712,4.651,5.022,ivory);
    m.rect(0,.742,6.23,1.712,5.022,4.58);
    if(m.near)lamp(m,0,1.621,3.983,4.937,5.012);
  });
  m.frame(x,51.646,0,()=>serviceRows(m,60.539,14,17.428,13.88,1));
  canopy(m,x,49.1,0,64.005,20.155,18.479,4.778,'hall');
  canopy(m,x,60.194,0,67.374,19.715,14.1,3.966,'wing');
  canopy(m,x,62.181,0,42.751,23.142,15.964,4.918,'hall');
}

// The low display wall faces the junction across the small western lawn.
// Its position and angle are estimates from two lines of sight in the
// January 2014 photographs. Keep the lane and the back walk open.
function notices(m) {
  m.frame(-84.062,-54.541,PI-.271,()=>{
    m.box(0,0,22.43,2.16,-1.166,1.276,ash,TEX.stone,1.569,.633);
    m.rect(0,0,22.43,2.16,8.413);
    m.box(0,0,21.29,1.44,1.229,7.607,stone);
    m.box(0,0,21.962,1.905,1.236,1.436,ivory);
    m.box(0,0,22.029,2.14,7.451,7.797,ivory);
    for(const s of sides) {
      m.box(10.266*s,0,.741,1.84,1.409,7.489,stone);
      m.box(10.488*s,0,1.334,2.703,-.644,1.583,ash);
      panel(m,0,1.137*s,22.866,7.71,7.918,0x978675);
      const a=11.64,b=10.448;
      m.wall([-a,7.921,1.57*s],[a,7.921,1.57*s],[-b,8.499,0],[b,8.499,0],
        roofGreen,TEX.tile,m.near?86:24,3);
      panel(m,0,1.571*s,23.32,7.775,7.939,pine,TEX.tile,m.near?86:24,1);
      m.tri([a*s,7.911,1.568],[a*s,7.911,-1.568],[b*s,8.493,0],ivory);
      if(m.near)m.box(s*10.273,0,.858,2.015,7.022,7.185,ivory);
    }
    if(m.near)for(let i=-4;i<=4;i++)panel(m,i*2,-.762,.17,1.66,7.082,ash);
    m.box(0,0,21.141,.427,8.41,8.681,tile);
    for(let j=0;j<5;j++){
      const x=centre(j,5)*3.812;
      frameArt(m,x,.753,3.055,1.803,5.023,j+2);
      if(m.near)lamp(m,x,1.175,.353,7.289,7.395);
    }
  });
}

// Slender pergola visible past the right-hand tower. The open canopy is
// divided for the walk camera so it can shorten under any of the rafters.
function arbor(m) {
  const x=-82.353,z=-39.036,w=21.7,h=3.62;
  m.frame(x,z,0,()=>{
    for(const s of sides) {
      for(let i=-3;i<=3;i++){
        const u=i*3.42;
        post(m,u,1.68*s,.266,.266,-.77,h,0xc6bba4);
        m.rect(u,1.68*s,.414,.414,h);
        if(m.near) {
          m.box(u,1.68*s,.424,.424,-.56,.64,0x998b77);
          m.box(u,1.68*s,.507,.507,h-.482,h-.286,0xcfb990);
        }
      }
      m.box(0,s*1.68,w,.264,h-.291,h+.116,0x9b8666);
    }
    if(m.near) {
      for(let i=-15;i<=15;i++)m.box(i*.712,0,.165,4.382,h+.069,h+.312,0xcebb97);
      for(let i=-4;i<=4;i++)m.box(0,i*.465,w+.144,.107,h+.298,h+.413,0x97896b);
      for(let i=0;i<16;i++)for(let j=0;j<3;j++)
        m.rect(centre(i,16)*w/16,centre(j,3)*1.558,w/16,1.558,h+.46,h-.683);
    }else bed(m,0,0,w,4.292,h+.147,0xbcac93);
  });
}

function globe(m,x,y,z,r) {
  const n=6;
  const p=(i,s)=>[x+cos(i*TAU/n)*r,y+s*.46*r,z+sin(i*TAU/n)*r];
  for(let i=0;i<n;i++){
    m.face(p(i,-1),p(i+1,-1),p(i+1,1),p(i,1),0xe5ce96,TEX.flame,lightUV);
    for(const s of sides)m.tri(p(i,s),p(i+1,s),[x,y+r*s,z],0xdbc691,TEX.flame,lightUV);
  }
}

function streetLamp(m,x,z) {
  if(!m.near)return;
  const aged=0x766346;
  m.disc(x,z,.264,-.39,.719,shadow,6);
  m.ring(x,z,.144,.144,.682,.098,.098,4.26,aged,6,null);
  m.rect(x,z,.51,.51,4.583);
  for(const s of sides)for(const axis of [0,1]){
    const a=x+s*.635*axis,b=z+s*.635*(1-axis);
    m.beam([x,3.531,z],[a,3.704,b],.094,aged);
    globe(m,a,3.877,b,.236);
  }
  globe(m,x,4.445,z,.273);
}

function leaves(m,x,z,y,r,h,shade) {
  const n=7;
  const pt=(i,k,t,a)=>[x+k*r*cos(i*TAU/n+a),y+t*h,z+k*r*sin(i*TAU/n+a)];
  for(let i=0;i<n;i++) {
    const a=pt(i,.85,-.322,.3),b=pt(i+1,.85,-.322,.3),q=pt(i,1,.141,0),u=pt(i+1,1,.141,0);
    m.tri(a,b,[x,y-h*.5,z],tint(shade,.722));
    m.face(a,b,u,q,tint(shade,i%3?.873:.962));
    m.tri(q,u,[x-.21*r,y+h*.542,z],tint(shade,i%2?1.05:1.108));
  }
}

function linden(m,x,z,h,i) {
  const dark=0x685442;
  // Leave headroom over the walk and the long camera arm in summer.
  const dy=5.28-h*.395;
  const crown=()=>leaves(m,x,z,dy+h*.713,h*.315,h*.566,i%2?0x788750:0x6d8044);
  m.ring(x,z,.206,.206,-.68,.124,.124,dy+h*.678,dark,6,null);
  m.rect(x,z,.437,.437,dy+h*.545);
  if(!m.near) {
    m.foliage(crown);
    return;
  }
  for(let j=0;j<5;j++){
    const a=j*2.414+i*1.48;
    const u=x+(j%2?.14:.222)*h*cos(a),v=z+(j%2?.14:.222)*h*sin(a);
    m.beam([x,4.637+j*.118,z],[u,dy+h*.682,v],.121,dark);
    m.beam([u,dy+h*.66,v],[u+.422*cos(a),dy+h*.828,v+.422*sin(a)],.072,dark);
    m.foliage(()=>leaves(m,u,v,dy+h*(.581+.043*j),h*.176,h*.353,j%2?0x80905a:0x647d41));
  }
  m.foliage(crown);
}

function forecourt(m) {
  // Stay inside the service loop. The next paving band across the lane
  // ends before the edge of the mapped parking strip.
  const y=.046;
  bed(m,-2.118,-68.082,53.462,14.522,y,0xb9b2a5,m.near?TEX.paving:0,1.363);
  if(m.near) {
    for(const s of sides) {
      bed(m,-2.118+s*16.342,-68.091,.368,14.482,.072,0x89837c);
      bed(m,-2.118+s*16.67,-68.091,.094,14.479,.073,0xe4dac9);
    }
    bed(m,-2.118,-73.51,53.44,.488,.074,0xa59889);
    for(let j=-4;j<=4;j++) {
      const x=-2.118+j*3.603;
      const p=(dx,dz,r)=>[x+dx*r,.074,-68.83+dz*r];
      for(const s of sides){
        const u=p(-1,0,1.244),v=p(1,0,1.244),w=p(0,s,1.244);
        m.tri(u,v,w,0xa69a8a);
      }
      const a=(dx,dz)=>lift(p(dx,dz,.996),.026);
      m.face(a(-1,0),a(0,-1),a(1,0),a(0,1),0xc7bcaa);
    }
  }
  // The north apron descends by over half a metre towards the river.
  // These centimetre offsets are sampled from the existing terrain tiles.
  // The parking row aligns with w443986752, clear of the service loop.
  const z=[-82,-88,-94,-100,-104,-110,-116,-122,-128,-134];
  const grade=[
    [0,0,0,0,0,-1,0,-6,-6,-5,-3],
    [0,0,0,0,0,-3,-5,-7,-12,-11,-9],
    [0,0,0,0,0,-5,-11,-10,-15,-16,-15],
    [0,0,0,0,0,-6,-13,-15,-20,-25,-21],
    [0,0,0,0,0,-7,-14,-20,-25,-30,-29],
    [6,4,0,0,-2,-8,-15,-24,-32,-38,-40],
    [10,8,0,0,-3,-10,-17,-27,-40,-45,-46],
    [11,10,4,0,-4,-11,-18,-30,-42,-48,-50],
    [15,10,8,0,-6,-12,-19,-32,-43,-50,-50],
    [20,12,7,0,-7,-14,-21,-35,-44,-50,-50]
  ];
  const pt=(i,j)=>[-35+7*i,.054+grade[j][i]*.01,z[j]];
  for(let i=0;i<10;i++)for(let j=0;j<z.length-1;j++){
    const park=j===4,c=park?0xaaa7a0:j<4?0xb99781:0xc4b6a6;
    m.wall(pt(i,j),pt(i+1,j),pt(i,j+1),pt(i+1,j+1),c,m.near?TEX.paving:0,8,7);
    if(!park||!m.near)continue;
    const a=pt(i,j),b=pt(i+1,j),p=pt(i,j+1),q=pt(i+1,j+1);
    for(const start of [0,.5]){
      const stripe=(l,r,t)=>lift(mix(l,r,t),.041);
      m.face(stripe(a,b,start),stripe(a,b,start+.022),stripe(p,q,start+.022),stripe(p,q,start),ivory);
    }
    for(const [l,r,u,v] of [[a,b,p,q],[p,q,a,b]])m.face(lift(l,.029),lift(r,.029),
      lift(mix(r,v,.02),.029),lift(mix(l,u,.02),.029),ivory);
  }
  for(const [x,z] of [[-47.42,-67.12],[42.25,-67.09],[-47.45,-22.117],[44.879,-29.911],
    [-73.916,-67.357],[-94.967,-59.854],[45.662,43.085],[-51.611,43.679]]) streetLamp(m,x,z);
  notices(m);
  arbor(m);
  const trees=[[-99.08,-51.8,8.96],[-96.19,-37.14,8.38],[-70.08,-45.18,7.84],
    [-103.78,-57.1,9.52],[44.41,-55.32,8.763],[43.43,-47.6,8.204],
    [44.36,-38.35,7.64],[46.63,52.42,7.6],[-52.732,32.273,8.595]];
  for(const [i,[x,z,h]] of trees.entries())linden(m,x,z,h,i);
}

export function theatre(m) {
  forecourt(m);
  m.frame(-2.118,0,0,()=>{
    entrance(m);
    frontGallery(m);
    sideHalls(m);
    stage(m);
    dressingRooms(m);
  });
}
