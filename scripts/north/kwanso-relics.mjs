// The reconstructed gate by Haeju's Puyong Pond and the hillside courtyards
// of Pobun Hermitage. The gate here is the modern single-storey replica.
// Roof heights, hidden elevations and paths between survey points are estimates.
import { PI, TAU, TEX, sin, cos, tint, mix } from './model-kit.mjs';

const both=[-1,1],white=0xffffff,ink=TEX.station,stone=0xc8bda6,granite=0xa49a87;
const jade=0x2b6352,green=0x237555,red=0x923b2c,oxide=0x79352a,cedar=0x673830;
const ochre=0xd3a05b,slate=0x595852,charcoal=0x363738,paper=0xeee6d6;
const noise=k=>{const x=sin(7.511*k+1.03)*19216.84;return x-Math.floor(x);};
const dy=([x,y,z],h)=>[x,y+h,z];
function region(x,y,w,h) {
  const p=(u,v)=>[(u/256-.009)/.982,1-(v/256-.009)/.982];
  return [p(x,y+h),p(x+w,y+h),p(x+w,y),p(x,y)];
}
const gateRibbon=region(4,95,119,26),beamRibbon=region(4,41,119,26),roundels=region(4,69,119,24);
const dragon=region(4,125,119,39),tiles=region(4,169,119,22),courses=region(4,196,119,55);
const plaque=region(4,4,148,33),script=region(157,4,94,33),grooves=region(186,42,65,89);
const grille=region(128,136,32,88),petals=region(128,229,32,22),rubble=region(165,136,86,53);

function image(m,x,z,w,y,h,art,c=white,lean=0) {
  m.face([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z+lean],[x-w/2,y+h,z+lean],c,ink,art);
}
function slab(m,x,z,w,d,y,h,c=stone,tex=TEX.paving) {
  m.box(x,z,w,d,y,h,c,0);
  m.tread(x,z,w,d,h);
  if(!m.near||!tex)return;
  const p=(u,v)=>[x+u*w/2,h+.024,z+v*d/2];
  m.wall(p(-1,1),p(1,1),p(-1,-1),p(1,-1),c,tex,w/.96,d/.79);
}
function stairs(m,x,z,w,len,n,b,h,bury=.26) {
  const step=len/n;
  if(!m.near) {
    const p=(s,r)=>[x+s*w/2,b+(h-b)*r,z+(1-r)*len];
    m.face(p(-1,0),p(1,0),p(1,1),p(-1,1),stone);
    for(const s of both)m.face(p(s,0),p(s,1),[x+s*w/2,b-bury,z],[x+s*w/2,b-bury,z+len],granite);
    m.face(p(-1,0),p(1,0),dy(p(1,0),-bury),dy(p(-1,0),-bury),granite);
    return;
  }
  for(let i=0;i<n;i++) {
    const y=h+(b-h)*i/n;
    slab(m,x,z+(i+.5)*step,w,step,b-bury,y,tint(stone,.95+.085*noise(i)),0);
  }
}
// Vertical relief courses. The upper lip remains a separate stone cap.
function masonry(m,x,z,w,h,d,b,c=white,pattern=courses) {
  m.box(x,z,w,d,b,h,pattern===courses?0xbab099:0x91846c);
  if(!m.near)return;
  for(let i=0;i<4;i++)m.frame(x,z,i*PI/2,()=>{
    const width=i%2?d:w,depth=i%2?w:d;
    const n=Math.max(1,Math.round(width/(pattern===courses?2.88:2.21)));
    const rows=Math.max(1,Math.round((h-b)/1.37));
    for(let j=0;j<n;j++)for(let k=0;k<rows;k++)
      image(m,width*((j+.5)/n-.5),depth/2+.024,width/n,b+(h-b)*k/rows,(h-b)/rows,pattern,c);
  });
}
function pine(m,x,z,y,h,k) {
  const a=[x,y-.72,z],b=[x-.34,y+h*.57,z+.32],d=[x+.42,y+h*.92,z-.07];
  m.beam(a,b,.39,0x674936,m.near?6:4);
  if(m.near)m.beam(b,d,.28,0x4d3a2d,5);
  m.rect(x-.12,z+.1,.71,.72,y+.8*h);
  if(!m.near){
    m.ring(x,z,h*.297,h*.235,y+h*.5,h*.106,h*.082,y+h*1.003,0x425e3b,5,0x5b704d,k);
    return;
  }
  const n=6;
  for(let j=0;j<=n;j++) {
    const t=j*2.427+k,r=j===n?0:h*.19*(1-j*.42/n),q=[x+cos(t)*r,y+h*(.61+.32*j/n),z+sin(t)*r];
    if(j<n)m.beam(mix(b,d,j/n*.64),q,.16,0x473628);
    const s=h*(.13+noise(k+j)*.093),c=j===n?0x537345:j%2?0x374c33:0x496139;
    const edge=i=>{
      const a=i*TAU/9+t,u=s*(.86+noise(i+19*k+j)*.22);
      return [q[0]+cos(a)*u,q[1]+.21*sin(a*3+k),q[2]+sin(a)*u*.84];
    };
    for(let i=0;i<9;i++){
      const p=edge(i),v=edge((i+1)%9);
      m.tri(p,v,dy(q,s*.53),tint(c,.9+.24*noise(k*3+i)));
      m.tri(v,p,dy(q,-s*.24),tint(c,.77));
    }
  }
}

// A flared lower hip shares its four boundary lines with the two upper
// pitches and their triangular gables. Tile rolls follow the cambered eave.
function tiledRoof(m,w,d,b,h,tip,small=false) {
  const a=w/2,r=d/2,g=a-r*.54,v=r*.438,neck=b+h*.42;
  const bend=tip*.32,depth=small ? .18 : .238,parts=small?2:3;
  if(!m.near){
    for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
      const low=x=>[a*x,b+tip*x*x,r],mid=x=>[g*x,neck+bend*x*x,v];
      const high=x=>[g*x,b+h+tip*.22*x*x,0];
      for(const i of [-1,0]){
        m.face(low(i),low(i+1),mid(i+1),mid(i),slate);
        m.face(mid(i),mid(i+1),high(i+1),high(i),0x66645f);
        m.face(low(i),dy(low(i),-.18),dy(low(i+1),-.18),low(i+1),cedar);
        m.face(high(i),high(i+1),dy(high(i+1),.202),dy(high(i),.202),slate);
      }
      m.face(low(1),mid(1),[g,neck+bend,-v],[a,b+tip,-r],0x535453);
      m.tri(mid(1),high(1),[g,neck+bend,-v],paper);
      m.tri(high(1),dy(high(1),.103+tip*.02+.24+(small?0:.15)),[g-.226,b+h+.112,0],slate);
      for(let i=-1;i<1;i++) {
        const p=x=>[a*x,b-.18,0];
        m.face(p(i),p(i+1),dy(low(i+1),-.18),dy(low(i),-.18),0x493c35);
      }
    });
    return;
  }
  function pitch(half,outer,Y,outerCurl,upper,inner,H,innerCurl,isEave,front) {
    const n=Math.max(4,2*Math.round(half/(small?1.13:.91)));
    const at=(i,j)=>{
      const p=i/n*2-1,t=j/parts;
      return [p*(half+(upper-half)*t),Y+(H-Y)*t*(.53+.47*t)+Math.abs(p)**2.85*(outerCurl+(innerCurl-outerCurl)*t),outer+(inner-outer)*t];
    };
    for(let i=0;i<n;i++) {
      for(let j=0;j<parts;j++) {
        const p=at(i,j),q=at(i+1,j),s=at(i,j+1),t=at(i+1,j+1);
        m.face(p,q,t,s,0xe4e1dd,ink,tiles);
        m.face(dy(p,-depth),dy(s,-depth),dy(t,-depth),dy(q,-depth),0x4a3d32);
      }
      if(!isEave)continue;
      const p=at(i,0),q=at(i+1,0);
      m.face(dy(p,-depth),dy(q,-depth),q,p,slate);
      const offset=([x,y,z],v)=>[x,y+v,z+.015];
      m.face(offset(p,-depth),offset(q,-depth),offset(q,-.035),offset(p,-.035),0xe4ded6,ink,roundels);
      m.beam(dy(p,-depth-.046),dy(q,-depth-.046),.092,oxide);
      if(small)continue;
      for(let j=0;j<4;j++){
        const t=i+(j+.5)/4;
        m.beam(dy(at(t,0),.02),dy(at(t,.82),.02),.075,tint(slate,.94+.17*noise(i*5+j)));
        // Twin lines of painted rafter tails visible from the porch below.
        if(j%2===0){
          const start=dy(at(t,0),-depth-.105),end=dy(at(t,1.68),-depth-.32);
          m.beam(start,end,.099,j===2?0x7b4830:jade);
        }
      }
    }
    if(!front)return;
    for(const i of [0,n])for(let j=0;j<parts;j++) {
      const p=at(i,j),q=at(i,j+1);
      m.beam(dy(p,.06),dy(q,.06),small ? .14 : .196,0x6b645b);
      m.beam(dy(p,.138),dy(q,.138),small ? .08 : .116,charcoal);
    }
  }
  for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    pitch(a,r,b,tip,g,v,neck,bend,true,true);
    pitch(g,v,neck,bend,g,0,b+h,tip*.22,false,true);
    if(!small){
      const length=Math.round(w/.41);
      for(let i=1;i<length;i++){
        const x=w*(i/length-.5),u=x/a;
        m.beam([x,b-depth-.19+Math.abs(u)**2.85*tip,r-.32],[x*.72,b+.28+Math.abs(u)**2.8*bend,r*.58],.097,i%3===0?red:jade);
      }
    }
  });
  for(const s of both)m.frame(0,0,-s*PI/2,()=>{
    pitch(r,a,b,tip,v,g,neck,bend,true,false);
    const p=[-v,neck+bend-depth,g-.04],q=[v,neck+bend-depth,g-.04],t=[0,b+h+tip*.22,g-.04];
    m.tri(p,q,t,paper);
    m.beam(p,q,.136,oxide);
    for(const e of [p,q])m.beam(e,t,.18,cedar);
    m.beam([0,neck+bend-depth,g-.04],t,.118,red);
    for(const e of both) {
      const corner=[e*r,b+tip,a];
      m.beam(corner,dy(corner,small ? .22 : .35),.17,slate,6);
    }
  });
  const n=8,top=i=>[g*(2*i/n-1),b+h+.103+Math.abs(2*i/n-1)**3*tip*.22,0];
  for(let i=0;i<n;i++){
    const p=top(i),q=top(i+1);
    m.beam(p,q,.24,0x77736b);
    m.beam(dy(p,.134),dy(q,.134),.138,charcoal,6);
  }
  for(const e of [0,n]){
    const p=top(e);
    m.beam(p,dy(p,small ? .24 : .39),.18,slate,6);
    m.disc(p[0],0,.132,p[1]+.11,p[1]+.2,0x89827b,7);
  }
}
function column(m,x,z,b,top,r,c=red) {
  if(m.near) {
    m.disc(x,z,r+.084,b,b+.116,granite,9);
    m.ring(x,z,r+.067,r+.067,b+.131,r+.016,r+.016,b+.192,stone,9);
    m.disc(x,z,r+.023,top-.135,top,oxide,8);
    m.disc(x,z,r,b+.18,top-.115,c,10);
  } else m.box(x,z,2*r,2*r,b,top,c);
  m.rect(x,z,2*r+.043,2*r+.043,top,b>4?b-.01:undefined);
}
function bracket(m,x,y,large) {
  const n=large?3:2;
  for(let j=0;j<n;j++){
    const z=.173+j*.126,h=y+j*.141,w=.51+j*.243;
    m.box(x,z,w,.21,h,h+.108,j%2?jade:green);
    m.box(x,z,.174,.73+j*.19,h-.104,h+.025,oxide);
    for(const s of both){
      m.beam([x+s*w*.24,h-.047,z+.135],[x+s*(w*.49+.07),h+.15,z+.18],.096,j%2?0x57826b:0x884136);
      m.box(x+s*w*.388,z+.046,.107,.143,h+.11,h+.167,ochre);
    }
    m.beam([x,h-.16,z+.3],[x,h+.035,z+.485+j*.082],.113,tint(red,1.17));
  }
}
function cornice(m,xs,depth,b,temple) {
  const w=xs.at(-1)-xs[0],ribbon=temple?beamRibbon:gateRibbon;
  const d=depth/2;
  m.box(0,0,w+.46,depth+.39,b+.35,b+.71,jade);
  for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    const v=side%2?w/2:d,span=side%2?[-d,0,d]:xs;
    m.frame(0,v,0,()=>{
      const length=span.at(-1)-span[0];
      m.box(0,.23,length+.62,.31,b+.09,b+.436,temple?green:0x4a6959);
      if(!m.near)return;
      m.box(0,.38,length+.716,.18,b+.46,b+.546,red);
      m.box(0,.42,length+.76,.21,b+.56,b+.72,jade);
      for(let i=1;i<span.length;i++) {
        const x=(span[i-1]+span[i])/2,r=span[i]-span[i-1];
        image(m,x,.407,r,b+.112,.287,ribbon);
        image(m,x,.552,r,b+.566,.143,roundels,0xd6cfba);
      }
      for(const x of span)bracket(m,x,b-.12,temple);
    });
  });
}

// Haeju. The front photograph shows a small, open, three-bay pavilion,
// an inscribed lintel slab and an arch lined with dressed sandstone.
const spring=1.75,radius=1.57,ringRadius=1.89,pier=3.59,depth=2.05,deck=4.29;
function archway(m) {
  const n=m.near?17:7,h=4.115;
  const point=(i,r,z)=>[r*cos(i*PI/n),spring+r*sin(i*PI/n),z];
  const material=i=>tint(stone,.89+.16*noise(i+.5));
  for(let i=0;i<n;i++) {
    for(const s of both) {
      const z=s*depth;
      const p=point(i,ringRadius,z),q=point(i+1,ringRadius,z);
      m.face(p,q,[q[0],h,z],[p[0],h,z],material(i+7));
      const a=point(i,radius,z),b=point(i+1,radius,z);
      if(!m.near) {
        m.face(a,b,q,p,stone);
        continue;
      }
      const thick=s*.094,j=i===8 ? .04 : 0;
      const u=point(i+.022,radius,z+thick+s*j),v=point(i+.978,radius,z+thick+s*j);
      const A=point(i+.022,ringRadius,z+thick+s*j),B=point(i+.978,ringRadius,z+thick+s*j);
      m.face(a,b,q,p,0x736b60);
      m.face(u,v,B,A,material(i));
      m.face(a,u,A,p,0x877d6e);m.face(v,b,q,B,0x908571);
      m.face(a,b,v,u,granite);m.face(A,B,q,p,stone);
    }
    const bands=m.near?7:1;
    for(let j=0;j<bands;j++){
      const a=depth*(2*j/bands-1),b=depth*(2*(j+1)/bands-1);
      m.face(point(i,radius,a),point(i+1,radius,a),point(i+1,radius,b),point(i,radius,b),
        tint(0x978a76,.85+.15*noise(i+71*j)));
    }
  }
  for(const s of both) {
    const x=s*(radius+pier)*.5;
    m.rect(x,0,pier-radius,depth*2,deck);
    m.box(x,0,pier-radius,depth*2,-.2,spring,granite);
    m.box(s*(ringRadius+pier)*.5,0,pier-ringRadius,depth*2,spring,h,0xb6ab96);
    if(!m.near)continue;
    for(const f of both)m.frame(0,0,f>0?0:PI,()=>{
      // Each ashlar course meets the arch on a different joint. Keep the
      // vertical seams plumb even along the last nearly horizontal wedge.
      const count=12;
      const edge=y=>Math.sqrt(Math.max(0,ringRadius**2-Math.max(0,y-spring)**2));
      for(let j=0;j<count;j++) {
        const lo=.031+(h-.031)*j/count,hi=.031+(h-.031)*(j+1)/count;
        const p=(l,y)=>[s*l,y,depth+.022];
        m.face(p(edge(lo),lo),p(pier,lo),p(pier,hi),p(edge(hi),hi),0x8a816f);
        const width=pier/5;
        for(let k=0;k<=5;k++){
          const left=Math.max(.009,width*(k-(j%2)*.5)+.018);
          const right=Math.min(pier,width*(k+1-(j%2)*.5)-.009);
          if(right-left<.044||edge(hi-.015)>right-.051)continue;
          const y0=Math.max(lo+.015,right<ringRadius?spring+Math.sqrt(ringRadius**2-right**2):0);
          const y1=hi-.014;
          if(y1-y0<.045)continue;
          const at=(x,y)=>[s*x,y,depth+.045];
          const a=at(Math.max(left,edge(y0)),y0),c=at(right,y1);
          const t=at(right,y0),q=at(Math.max(left,edge(y1)),y1);
          const uv=region(5.16+((j+k)%4)*29.75,197.26+(j%4)*13.75,26.1,11.22);
          const hue=tint(white,.959+.052*noise(k+j*11+f));
          if(Math.abs(a[0]-t[0])<.047)m.tri(t,c,q,hue,ink,uv.slice(1));
          else m.face(a,t,c,q,hue,ink,uv);
        }
      }
      for(let i=0;i<4;i++)m.box(s*(radius+.163),depth+.043,.325,.077,i*.4375,(i+1)*.4375-.015,material(i+17));
    });
    // The open leaves sit against the inner faces. There is no collider
    // across the arch, just the stone abutments and the two wooden leaves.
    const dx=radius-.072;
    m.box(s*dx,-.28,.112,1.55,.128,2.417,oxide);
    m.rect(s*dx,-.28,.14,1.55,2.417);
    m.frame(s*dx,-.28,s*PI/2,()=>{
      for(let i=0;i<7;i++)m.box((i-3)*.21,.06,.195,.055,.156,2.39,tint(red,.79+.16*noise(i)));
      for(const y of [.41,1.06,1.74,2.18]) {
        m.box(0,.1,1.52,.053,y,y+.087,0x47352c);
        for(const x of [-.634,-.23,.235,.6])m.box(x,.137,.055,.055,y+.017,y+.074,0xae8d59);
      }
      m.box(.38,.14,.06,.072,.929,1.17,0x332c25);
    });
  }
  m.rect(0,0,2*radius,2*depth,deck,2.63);
  m.box(0,0,7.28,4.2,h,deck,stone);
  m.box(0,0,7.4,4.32,deck,deck+.069,0xa99f8b);
  if(!m.near)return;
  // A single panel of dressed masonry keeps the two side joints clear.
  for(const s of both)m.frame(0,0,s*PI/2,()=>{
    for(let i=0;i<3;i++)image(m,0,pier+.027,2*depth,i*h/3,h/3,courses);
  });
  m.box(0,depth+.085,1.58,.136,3.714,4.079,0x716a5f);
  image(m,0,depth+.172,1.542,3.726,.338,plaque);
}
function gateHall(m) {
  const xs=[-2.82,-1.34,1.34,2.82];
  for(const x of xs)for(const z of [-1.47,1.47])column(m,x,z,deck+.069,5.711,.134,0x7d392e);
  cornice(m,xs,2.94,5.64,false);
  if(m.near)for(const s of both)m.frame(0,0,s>0?0:PI,()=>{
    m.box(0,1.47,5.9,.241,5.174,5.342,cedar);
    for(let i=1;i<xs.length;i++){
      const x=(xs[i]+xs[i-1])/2,w=xs[i]-xs[i-1]-.245;
      m.box(x,1.47,w,.176,5.345,5.845,0x425e53);
      image(m,x,1.579,w,5.36,.405,gateRibbon);
    }
    for(let i=-6;i<=6;i++)m.box(i*.41,.72,.102,1.76,5.972,6.088,i%2?red:jade);
  });
  tiledRoof(m,8.53,5.63,6.16,1.36,.594);
}
function wall(m,x,z,w,b,h,tilesOnTop=false) {
  masonry(m,x,z,w,h,.598,b,tilesOnTop?0xd2c9bb:white);
  const t=tilesOnTop?h+.26:h+.103;
  m.rect(x,z,w,.62,t);
  if(!m.near)return;
  m.box(x,z,w+.044,.714,h,h+.078,tilesOnTop?oxide:granite);
  const n=Math.ceil(w/(tilesOnTop ? .98 : 1.39));
  for(let i=0;i<n;i++) {
    const d=w/n,a=x-w/2+i*d;
    if(!tilesOnTop){
      m.box(a+d/2,z,d-.032,.768,h+.079,t+.064,stone);
      continue;
    }
    for(const s of both){
      m.face([a,h+.095,z+s*.428],[a+d,h+.095,z+s*.428],[a+d,t,z],[a,t,z],white,ink,tiles);
      m.box(a+d/2,z+s*.402,d,.094,h+.016,h+.107,slate);
    }
  }
  if(tilesOnTop)m.box(x,z,w,.125,t,t+.107,0x70716b);
}
// The 1748 stone rests on a rectangular base. Its
// turned-up stone cap and the low lozenge fence are visible in close-up.
function gateStele(m) {
  const b=.229;
  m.box(0,0,2.02,1.03,b,b+.18,granite);
  m.box(0,0,1.074,.527,b+.18,b+3.019,0x9d9080);
  m.rect(0,0,2.021,1.027,b+3.91);
  if(m.near)image(m,0,.285,1.044,b+.24,2.734,grooves);
  for(const s of both) {
    const n=m.near?10:4;
    for(let i=0;i<n;i++){
      const at=(j,r)=>{
        const a=j/n*2-1;
        return [a*(1.015-.209*r),b+2.98+.47*r+Math.abs(a)**2.86*(.19-.077*r),s*(.59-.493*r)];
      };
      const p=at(i,0),q=at(i+1,0),u=at(i,1),v=at(i+1,1);
      m.face(p,q,v,u,0x887e71);m.face(dy(p,-.122),dy(q,-.122),q,p,0x9f9484);
      m.face(dy(q,-.122),dy(p,-.122),[p[0],b+2.962,0],[q[0],b+2.962,0],granite);
      m.face(u,v,dy(v,.168),dy(u,.168),0x9e9485);
      const edge=j=>{const a=at(j,1);return [a[0],a[1]+.168,0];};
      m.face(dy(u,.168),dy(v,.168),edge(i+1),edge(i),0xafa497);
    }
    for(const t of both){
      const a=[t*1.015,b+3.17,s*.59],q=[t*.806,b+3.563,s*.097];
      m.face(dy(a,-.122),[a[0],b+2.962,0],[q[0],q[1],0],q,0x8b8074);
      m.tri(dy(a,-.122),q,a,0x9e9489);
      m.beam(a,q,.123,granite);
    }
  }
  for(const s of both){
    const w=5.67,d=2.9;
    m.rect(0,s*d/2,w,.095,b+.76);m.rect(s*w/2,0,.094,d,b+.76);
    if(!m.near)continue;
    for(let j=0;j<2;j++)m.frame(0,0,(s>0?0:PI)+j*PI/2,()=>{
      const l=j?d:w,z=(j?w:d)/2,n=j?4:8,c=0x373832;
      for(const y of [.074,.681])m.box(0,z,l,.044,b+y,b+y+.043,c);
      for(let i=0;i<n;i++) {
        const x=l*(i/n-.5),a=l/n;
        if(i%2===0)m.box(x,z,.051,.051,b,b+.8,c);
        for(const k of both)m.beam([x,b+.385,z],[x+a/2,b+.385+k*.28,z],.033,c);
        for(const k of both)m.beam([x+a/2,b+.385+k*.28,z],[x+a,b+.385,z],.033,c);
      }
    });
  }
  if(!m.near)return;
  m.box(-1.34,.76,.302,.224,b,b+1.37,stone);
  m.rect(-1.34,.76,.302,.224,b+1.45);
  m.beam([-1.34,b+1.37,.646],[-1.34,b+1.37,.874],.296,stone,10);
  image(m,-1.34,.894,.261,b+.084,1.281,region(128,42,17,89));
  m.box(1.617,.45,.81,.15,b,b+1.524,paper);m.rect(1.617,.45,.81,.15,b+1.524);
  image(m,1.617,.55,.733,b+.236,1.196,region(152,42,29,89));
}
export function haejuSouthGate(m) {
  // The west end meets the existing Puyong bank at absolute height 57.05.
  slab(m,0,-4.27,3.22,13.28,-1.316,.075,0xbbb29f);
  slab(m,1.42,4.495,11.78,4.25,-.82,.075,0xcfc8b6);
  slab(m,10.63,-7.21,18.04,7.42,-.95,.112,0xc7beac);
  slab(m,13.1,-12.45,7.23,3.07,-.95,.16,0xb5ae9e);
  slab(m,13.1,-12.45,6.51,3.01,.16,.229,0x9f9d6d,0);
  wall(m,-9.59,0,12,-.75,1.98);
  wall(m,13.61,0,20.04,-.68,1.97);
  wall(m,13.11,-14.72,14.27,-.71,2.59,true);
  gateHall(m);archway(m);
  m.frame(13.1,-12.45,0,()=>gateStele(m));
  // Rear retaining cheek and low parapet along the approach.
  for(const s of both){
    const z=s<0?-6.682:-2.866,len=s<0?8.92:1.28;
    masonry(m,s*1.742,z,.317,.544,len,-.49);
    m.box(s*1.742,z,.39,len+.01,.544,.636,stone);
    m.rect(s*1.742,z,.378,len,.636);
  }
  m.box(1.91,-14.68,4.32,.31,-.57,2.012,0xa49e90);
  m.rect(1.91,-14.68,4.32,.31,2.012);
  if(m.near){
    image(m,1.91,-14.49,3.91,.59,1.301,region(165,194,86,57));
    m.box(1.91,-14.68,4.46,.452,2.012,2.131,stone);
  }
  pine(m,5.43,-12.61,.19,6.34,1);
  pine(m,20.82,-12.4,.22,5.84,2);
}

// Pobun. The measured five-bay hall is set behind a shallow stone terrace.
// The open wooden veranda turns past the six round, vermilion posts.
const bays=[-5.135,-3.336,-1.324,1.324,3.336,5.135],base=.628,floor=.842;
function lattice(m,x,z,w,y,h,door) {
  const n=door?2:3,d=w/n;
  m.box(x,z,w+.125,.112,y-.058,y+h+.069,cedar);
  for(let i=0;i<n;i++){
    const u=x+(i+.5)*d-w*.5,l=door ? .34 : .032;
    m.box(u,z+.067,d-.025,.087,y,y+h,green);
    image(m,u,z+.135,d-.116,y+l,h-l-.059,grille);
    if(!door)continue;
    image(m,u,z+.135,d-.089,y+.045,.229,petals);
    for(const v of [l+.19,h-.175])m.box(u,z+.144,d-.074,.026,y+v,y+v+.033,0x449769);
    m.box(u+(i ? .075 : -.075),z+.169,.046,.041,y+.818,y+.916,0x382f22);
  }
}
function mainHall(m) {
  masonry(m,0,0,11.86,base-.108,7.73,-.035);
  slab(m,0,0,12.016,7.89,base-.108,base,stone);
  stairs(m,0,3.945,2.265,1.092,3,0,base);
  // Main walls finish at the recessed timber screen, 1.5 m behind the outer row.
  m.box(0,-.762,10.246,4.68,base,3.89,paper);
  m.rect(0,-.72,10.655,5.06,5.6);
  slab(m,0,2.318,10.28,1.481,.754,floor,0x805337,0);
  for(const x of bays)column(m,x,3.1,base,3.67,.163);
  if(!m.near)m.box(0,1.625,9.69,.127,floor,3.2,green);
  if(m.near){
    for(let i=0;i<7;i++) {
      const z=1.589+(i+.5)*.207;
      m.box(0,z,10.18,.196,floor+.005,floor+.025,tint(0x825537,.87+.16*noise(i)));
    }
    for(const x of bays){
      m.box(x,1.612,.145,.16,base,3.835,oxide);
      m.box(x,-3.105,.146,.126,base,3.801,oxide);
      m.box(x,2.33,.135,1.352,base,.769,cedar);
      m.box(x,2.419,.136,2.21,3.398,3.596,jade);
    }
    for(let i=1;i<bays.length;i++) {
      const x=(bays[i]+bays[i-1])*.5,w=bays[i]-bays[i-1];
      lattice(m,x,1.623,w-.314,floor+.061,2.04,true);
      image(m,x,1.675,w-.17,3.165,.308,beamRibbon);
      m.frame(x,-3.163,PI,()=>{
        if(i%2)lattice(m,0,0,w*.684,1.546,.766,false);
        m.box(0,.018,w,.079,2.783,2.871,oxide);
        image(m,0,.085,w-.158,2.929,.479,dragon,0xc1b9ac);
      });
    }
    for(const s of both)m.frame(5.129*s,-.762,-s*PI/2,()=>{
      const w=4.68;
      m.box(0,.028,w,.086,.67,.815,oxide);
      m.box(0,.028,w,.086,1.444,1.553,oxide);
      m.box(0,.028,w,.086,2.494,2.603,oxide);
      m.box(0,.028,w,.086,3.408,3.527,oxide);
      for(const x of [-2.34,-.679,2.34])m.box(x,.027,.147,.137,base,3.771,oxide);
      lattice(m,.831,.081,1.34,1.602,.846,false);
      image(m,.827,.082,2.852,2.641,.716,dragon);
    });
    for(const v of [-1,1])m.box(0,v*3.1,10.49,.194,3.078,3.235,oxide);
    for(let i=1;i<bays.length;i++) {
      const x=(bays[i]+bays[i-1])*.5,w=bays[i]-bays[i-1];
      m.box(x,3.1,w,.2,3.235,3.707,jade);
      image(m,x,3.226,w-.156,3.251,.38,beamRibbon);
    }
    m.box(0,3.286,1.715,.116,3.196,3.794,cedar);
    image(m,0,3.369,1.636,3.23,.516,script,white,.108);
  }
  cornice(m,bays,6.2,3.558,true);
  tiledRoof(m,13.29,9.22,4.078,2.014,.692);
}
function chapel(m,x,z,b,w,d,c) {
  m.frame(x,z,0,()=>{
    masonry(m,0,0,w+.74,b+.306,d+.72,b-.05,white,rubble);
    m.box(0,0,w+.87,d+.82,b+.302,b+.406,stone);
    m.box(0,0,w,d,b+.406,b+2.375,c);
    m.rect(0,0,w+.81,d+.77,b+3.798);
    for(const s of both)m.box(w*.5*s,d*.5,.143,.173,b+.4,b+2.613,oxide);
    if(!m.near) {
      m.box(0,d/2,.57*w,.06,b+.426,b+2.22,green);
    } else {
      m.box(0,0,w+.477,d+.458,b+2.326,b+2.534,jade);
      lattice(m,0,d*.5+.024,w*.516,b+.486,1.611,true);
      for(const s of both){
        m.box(s*.314*w,d*.5,.114,.133,b+.412,b+2.3,red);
        m.box(s*.501*w,-d*.5,.151,.156,b+.406,b+2.306,oxide);
        m.box(s*w*.502,0,.127,d,b+.733,b+.809,oxide);
      }
      image(m,0,d*.5+.25,w+.36,b+2.334,.208,beamRibbon);
      m.box(0,d*.5+.622,1.049,.407,b,b+.171,granite);
    }
    tiledRoof(m,w+1.493,d+1.391,b+2.354,1.129,.304,true);
  });
}
function fiveStoreys(m) {
  m.box(0,0,1.019,.989,0,.11,granite);
  m.box(0,0,.818,.82,.11,.452,0x827661);
  m.rect(0,0,1.008,.973,2.17);
  if(m.near) {
    m.box(0,0,.912,.915,.123,.195,0x766955);
    m.box(0,0,.957,.954,.331,.407,0xa29780);
  }
  let y=.529;
  for(let i=0;i<5;i++){
    const a=.638-.068*i,b=a*.5,h=.117-.006*i,t=.186-.013*i;
    for(let j=0;j<4;j++)m.frame(0,0,j*PI*.5,()=>{
      const p=(x,u,v)=>[x,y+u,v];
      const n=m.near?4:2;
      for(let k=0;k<n;k++) {
        const u=k/n*2-1,v=(k+1)/n*2-1;
        const edge=s=>p(s*a,Math.abs(s)**3*.055,a);
        const A=edge(u),B=edge(v),C=p(v*b,h,b),D=p(u*b,h,b);
        m.face(A,B,C,D,0x918372);
        m.face(dy(A,-.089),dy(B,-.089),B,A,0xa0927d);
        m.face(dy(A,-.087),dy(B,-.087),dy(C,-h-.065),dy(D,-h-.065),0x706659);
      }
    });
    if(m.near) {
      const v=a*1.51;
      m.box(0,0,v,v,y-.118,y-.058,0x6f614f);
    }
    const w=b*1.91;
    m.box(0,0,w,w,y+h-.007,y+h+t+.016,tint(0x877966,1+.04*i));
    y+=h+t;
  }
  m.ring(0,0,.237,.237,y,.08,.08,y+.156,0x9e917f,4,stone,PI/4);
}
function hillStair(m,x,z,len,n,b,h,w=2.69) {
  stairs(m,x,z,w,len,n,b,h,2.72);
  const k=Math.ceil(len/2.025);
  for(const s of both){
    const u=x+s*(w/2+.093);
    const at=t=>[u,h+(b-h)*t-.076,z+len*t];
    m.beam(at(0),at(1),.239,granite);
    if(!m.near)continue;
    for(let i=0;i<k;i++) {
      const a=at(i/k),v=at((i+1)/k);
      m.beam(dy(a,.076),dy(v,.076),.136,stone);
      m.face(a,v,[v[0],b-2.74,v[2]],[a[0],b-2.74,a[2]],0xa99a84,ink,rubble);
    }
  }
}
// Three flights connect the platform to the low bend in the hiking path.
// Their bearings and the rest landings between them are inferred.
function forestApproach(m) {
  hillStair(m,15.36,19.2,8.8,23,-4.28,0);
  slab(m,15.36,29.4,2.84,2.8,-7.28,-4.28,granite);
  m.frame(16.78,29.4,-PI/2,()=>hillStair(m,0,0,17.8,31,-9.9,-4.28));
  slab(m,36,29.4,2.84,2.8,-12.98,-9.9,granite);
  hillStair(m,36,30.8,18.5,42,-17.74,-9.9);
  slab(m,36,50.82,2.84,3.04,-19.12,-17.74,granite);
}
export function pobunHermitage(m) {
  forestApproach(m);
  m.frame(6.94,8.56,0,()=>{
    masonry(m,-.82,2.546,22.763,-.13,16.037,-6.17,0xd5cdc4,rubble);
    slab(m,-.82,2.6,22.98,16.08,-.138,0,0xc8b38d,0);
    masonry(m,-.82,-8.282,22.8,1.84,5.563,-2.681,0xe2decb,rubble);
    slab(m,-.82,-8.305,22.98,5.73,1.84,1.944,0xc4b087,0);
    stairs(m,-8.88,-5.44,1.735,4.27,11,0,1.944);
    stairs(m,8.88,-5.44,1.735,4.27,11,0,1.944);
    wall(m,-2.629,10.432,19.432,-.061,.627,true);
    wall(m,10.345,10.432,.721,-.043,.624,true);
    m.frame(10.423,2.52,PI/2,()=>wall(m,0,0,15.31,-.052,.64,true));
    m.frame(-12.063,2.52,-PI/2,()=>wall(m,0,0,15.31,-.052,.64,true));
    wall(m,-.82,-10.983,22.904,1.62,2.525,true);
    chapel(m,-6.244,-8.653,1.944,3.34,2.486,0xe0d5c4);
    chapel(m,.04,-8.634,1.944,3.765,2.462,0xe3dace);
    chapel(m,6.341,-8.688,1.944,3.11,2.57,0xded5ca);
    mainHall(m);
    m.frame(0,9.4,0,()=>fiveStoreys(m));
    if(m.near) {
      for(const [x,z,r]of [[-2.94,7.55,.554],[3.15,8.938,.346],[-8.851,2.13,.759]]) {
        m.ring(x,z,r,.76*r,-.042,r*.47,r*.53,r*.268,0x9f9277,7,0xb7a183,x);
      }
      for(let i=0;i<19;i++){
        const x=-8+noise(419+i)*16,z=5.86+noise(i+51)*3.937;
        m.disc(x,z,.08+noise(i+7)*.164,-.017,.021,0xb7a482,6);
      }
    }
  });
  for(const [x,z,y,h,k]of [[-7.03,14.25,-.49,6.8,1],[-6.89,3.42,-.66,7.78,2],[15.39,-4.95,-.32,7.85,3],
    [20.2,7.56,-.82,7.4,4],[20.7,20.5,-5.12,7.93,5],[31.29,24.7,-9.86,6.95,6],[41.22,31.39,-12.26,6.17,7],
    [-6.12,-5.16,-.622,7.16,8],[2.21,-6.32,-.21,7.59,9],[23.35,9.1,-.94,6.29,10],
    [6.64,22.216,-2.37,7.82,11],[11.18,24.15,-3.61,6.53,12],[39.33,42.99,-16.8,7.6,13]])
    pine(m,x,z,y,h,k);
}
