// Ryugyong Hotel. The measured origin is the finial (OSM w1279878058).
// The forecourt is on local +Z. All three wings use the same section,
// with +X down the spine and +Z towards the following wing.
// OSM parts w1279085926-5979, w1279878053-8059, w1280177877 ff.
// Commons 141044501/502/510/511, 47777315 and 31722966 for the details.
// Panel spacing, reflections, entrance levels and light pattern are estimates.
import { ShapeUtils, Vector2 } from 'three';
import { sin, cos, PI, TAU, DEG, abs, max, min, round, hypot, tint, TEX } from './model-kit.mjs';

const signs=[-1,1], steel=0xb9cad1, metal=0xe4e8e6, slate=0x536575;
const stone=0xe3e2db, white=0xf8f7ef, dark=0x223847, sill=0x84929a;
const half=9.08, root=half/Math.sqrt(3), rib=4.08, valley=1.03, spire=5.25;
const polar=(a,r,y)=>[r*cos(a),y,r*sin(a)];
const at=([x,z],y)=>[x,y,z];
const hex=(x,z,r)=>Array.from({length:6},(_,i)=>[x+r*cos(i*PI/3),z+r*sin(i*PI/3)]);
const frame=(m,x,z,a,draw)=>m.frame(x,z,a*DEG,draw);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
// Unlettered materials already shared in the capital atlas. The blue
// lamp is the illuminated pane at column 1, row 1 of the curtain wall.
// A small UV footprint keeps the same lamp in the distant mip levels.
const blue=[TEX.glass,patch(46,43,1,2)], glow=[TEX.clock,patch(191,240,1,2)];
const gold=[TEX.clock,patch(116,193,1,1.4)], dim=[TEX.clock,patch(191,220,2,2)];
const wash=[TEX.clock,patch(107,251,2,-67)], pearl=[TEX.clock,patch(154,184,2,67)];
const fascia=[TEX.clock,patch(108,197,2,41)];
const light=(m,a,b,c,d,color,[tex,coords])=>m.face(a,b,c,d,color,tex,coords);

// Give the LED strips the daylight colour of the adjacent glass. Both
// the tinted substrate and the renderer's small daytime glow contribute.
function backing(c,material) {
  const factors=material===blue?[1.28,1.1,1]:material===glow?[.65,.9,1.15]:[.79,.96,1.14];
  const channel=(shift,f)=>min(255,round(((c>>shift)&255)*f));
  return channel(16,factors[0])<<16|channel(8,factors[1])<<8|channel(0,factors[2]);
}

// The lower roofline changes slope three times at the tip of each wing.
// These knots are [distance down the spine, height]. The two raised rails
// are separate from the recessed channel all the way to the antenna deck.
const rail=[[114.2,0],[91.7,88],[88.4,88],[83.96,76],[77.55,76],[spire,311]];
const flank=[[112.5,0],[91.7,82],[88.4,82],[83.96,72],[77.55,72],[22.65,250]];
const slot=[...flank.slice(0,5),[spire,307]];
const reach=(y,line=flank,i=y<=72?0:4)=>{
  const [x,a]=line[i],[z,b]=line[i+1];
  return x+(z-x)*(y-a)/(b-a);
};

function curtain(m,k,s) {
  const p=(x,y,d=0)=>[x,y,(half+d)*s];
  const color=(x,y)=>{
    const ridge=max(0,1-abs(x-root-5)/10), h=min(1,(y-12)/176);
    const tone=(k===2?.93:1)*(s===1?1:.93);
    return tint(0x8fb9d6,tone*(.58+.43*h+.13*ridge+.047*cos(.132*x+.38*k)));
  };
  // Clip the aluminium grid to the inclined edge. Each bay keeps a
  // vertical mullion and the same pane width through the whole elevation.
  function section(y,t,l,r,a,b) {
    const step=m.near?13.12:83, pitch=m.near?15.36:44;
    const edges=v=>[l+(a-l)*v,r+(b-r)*v];
    for(let h=y;h<t;h+=step){
      const top=min(h+step,t);
      const [L,R]=edges((h-y)/(t-y)),[A,B]=edges((top-y)/(t-y));
      for(let u=root+Math.floor((min(L,A)-root)/pitch)*pitch;u<max(R,B);u+=pitch) {
        let poly=[[L,h],[R,h],[B,top],[A,top]];
        for(const [x,sign] of [[u,1],[u+pitch,-1]]) {
          const clipped=[];
          for(let i=0;i<poly.length;i++) {
            const [v,d]=poly[i],[w,e]=poly[(i+1)%poly.length];
            if((v-x)*sign>=0)clipped.push([v,d]);
            if((v-x)*(w-x)<0)clipped.push([x,d+(e-d)*(x-v)/(w-v)]);
          }
          poly=clipped;
        }
        for(let j=2;j<poly.length;j++)for(const [x,v] of [poly[0],poly[j-1],poly[j]])
          m.vertex(p(x,v),color(x,v),m.near?TEX.panel:0,[(x-u)/pitch,(v-h)/step]);
      }
    }
  }
  section(9.9,72,root,reach(9.9),root,reach(72));
  section(72,82,83.96,reach(72),88.4,91.7);
  section(72,250,root,77.55,root,22.65);

  // A pair of wide silver reveals bounds the re-entrant blue strip.
  for(const [x,w,d,c] of [[.07,2.25,.095,0x638ba3],[2.32,1.35,.37,metal],[3.67,.52,.16,steel]]){
    const a=root+x,b=a+w;
    m.wall(p(a,15,d),p(b,15,d),p(a,249.8,d),p(b,249.8,d),c,m.near?TEX.panel:0,1,139);
    if(d>.3)for(const u of [a,b])
      m.face(p(u,15),p(u,15,d),p(u,250,d),p(u,250),sill);
  }
  // The paired service slots are visible even from across the river.
  for(const [y,n] of [[17.1,2],[77,2],[147,2],[211,1],[231,1]]) {
    if(!m.near&&(n===1||y<20))continue;
    for(let j=0;j<(m.near?n:1);j++) {
      const h=y+j*3.14, end=reach(h+1.66)-3.46;
      for(let x=root+1.26;x<end;x+=4.37) {
        const d=x<root+2?.25:.12,t=h+(m.near?1.62:3.13);
        m.face(p(x-1.01,h,d),p(x+1.01,h,d),p(x+1.01,t,d),p(x-1.01,t,d),dark);
        if(m.near)m.face(p(x-1.01,h,d),p(x+1.01,h,d),p(x+.79,h+.19,d+.04),p(x-.79,h+.19,d+.04),sill);
      }
    }
  }
  m.wall(p(root+4.32,240,.11),p(reach(240),240,.11),p(root+4.32,250,.11),p(22.65,250,.11),steel,m.near?TEX.panel:0,7,5);
  for(const [x,w,y] of [[root+5,2.36,246],[root+9,3.9,245.36]])
    m.face(p(x,y,.26),p(x+w,y,.26),p(x+w,249.52,.26),p(x,249.52,.26),dark);
  light(m,p(11.34,249.13,.32),p(13.45,249.13,.32),p(13.45,249.59,.32),p(11.34,249.59,.32),metal,glow);

  // Only the two faces towards the approach carry the large arrays.
  // An unlettered sweep of white and cool light sits on the vertical rails.
  if((k===0&&s===1)||(k===1&&s===-1)) {
    const stride=m.near?1:2;
    for(let i=0;i<54;i+=stride) {
      const x=root+(i+.5*stride)*1.92;
      const y=x<82?15:k===0?12:10;
      const h=x<77.55?min(240.5,reachHeight(x,4)-.9):x<83.96?70.9:
        x<88.4?reachHeight(x,2)-.8:x<91.7?81:reachHeight(x,0)-.9;
      if(h<y+.4)continue;
      const w=m.near?.46:.936,d=i<=1?.48:.32;
      const phase=.052*i*s;
      const mid=119+37*sin(phase+.5),low=54-16*cos(1.5*phase);
      const spans=m.near?
        [[low-3,blue],[low+2,glow],[mid-10,blue],[mid-6,glow],[mid+4,blue],[mid+11,gold],[h,blue]]:
        [[low-3,blue],[low+2,glow],[mid-5,blue],[mid+9,gold],[h,blue]];
      let v=y;
      for(const [end,mat] of spans) {
        const t=min(h,end);
        if(t-v<.12)continue;
        const q=[p(x-w,v,d),p(x+w,v,d),p(x+w,t,d),p(x-w,t,d)];
        const base=backing(color(x,v),mat),top=backing(color(x,t),mat);
        for(const u of [0,1,3,1,2,3])m.vertex(q[u],u<2?base:top,mat[0],mat[1][u]);
        v=t;
      }
    }
  }
}

function reachHeight(x,i) {
  const [a,y]=flank[i],[b,t]=flank[i+1];
  return y+(x-a)*(t-y)/(b-a);
}

// Slab edges step up above a notch and drop outwards to the podium.
// Separate skins on the lips, the webs and the sunken gutter let the
// profile read from a side street as well as along the boulevard.
function spine(m,k) {
  for(const s of signs) {
    curtain(m,k,s);
    for(let i=0;i<5;i++) {
      const edge=(line,z,j)=>[...line[i+j],s*z];
      const strip=(line,z,w,color,cols)=>{
        const [x,y]=line[i],[u,h]=line[i+1];
        m.wall(edge(line,z,0),edge(line,w,0),edge(line,z,1),edge(line,w,1),
          color,m.near?TEX.panel:0,cols,hypot(x-u,y-h)/1.64);
      };
      strip(flank,rib,half,0xcbd8df,3);
      strip(rail,valley,rib,0xabc0cd,2);
      if(s===1)strip(slot,-valley,valley,slate,1);
      const tip=i===4?[reach(250,rail),250,s*rib]:edge(rail,rib,1);
      m.face(edge(flank,rib,0),edge(rail,rib,0),tip,edge(flank,rib,1),0x657c90);
      m.face(edge(rail,valley,0),edge(slot,valley,0),edge(slot,valley,1),edge(rail,valley,1),0x324659);
      if(m.near&&i===4)m.beam(edge(flank,rib,0),edge(flank,rib,1),.186,steel);
      for(const [line,z,w] of [[flank,half,.42],[rail,rib,.33],[rail,valley,.28]]) {
        // Keep the continuous outer ridge in both levels. Its overlap
        // hides the quantised joint where the cone meets the long rail.
        if(m.near||(line===rail&&z===rib&&i===4))m.beam(edge(line,z,0),edge(line,z,1),w,metal);
        else if(line===flank) {
          const border=j=>[line[i+j][0]-.7,line[i+j][1]-.5,s*(half+.04)];
          m.face(edge(line,z,0),edge(line,z,1),border(1),border(0),metal);
        }
      }
    }
    const lip=(x,y)=>[x,y,s*rib];
    // The inner edge follows the cone, including its changes of slope.
    for(let j=1;j<courses.length;j++) {
      const [y,r]=courses[j-1],[t,q]=courses[j];
      m.face(lip(Math.sqrt(r*r-rib*rib),y),lip(reach(y,rail),y),
        lip(reach(t,rail),t),lip(Math.sqrt(q*q-rib*rib),t),slate);
    }
    m.tri(lip(11.95,286),lip(reach(286,rail),286),lip(spire,311),slate);
    if(m.near){
      m.beam(lip(11.95,286),lip(spire,311),.186,metal);
      m.face([77.73,70.61,s*half],[79.04,70.61,s*half],[79.04,71.69,s*(half+.11)],[77.73,71.69,s*(half+.11)],dark);
      for(const [a,b] of [[9,24],[24,49],[49,73]]) {
        const led=(y,z)=>[reach(y,rail,0)+.052,y,s*z];
        light(m,led(a,2.85),led(a,3.87),led(b,3.87),led(b,2.85),steel,a===9?wash:pearl);
      }
    }
  }
  m.face([spire,307,-valley],[spire,307,valley],[spire,311,valley],[spire,311,-valley],slate);
  m.tri([0,311,0],[spire,311,rib],[spire,311,-rib],sill);
  // Approximate the narrowing wing with a stack of collision heights.
  for(const [a,b] of [[0,14],[14,26],[26,39],[39,52],[52,65],[65,77.55],[77.55,91.7],[91.7,103],[103,111]]){
    m.rect((a+b)/2,0,b-a,half*2,a<14?311:a<77.55?76+(77.55-a)*235/(77.55-spire):a<=91.7?88:(114.2-a)*88/22.5);
  }
}

// The banded cone stops at 286 m. Three flat panes continue above it.
// Cut each course back to the raised spine, rather than wrapping a
// cylinder right through the paired rails.
const courses=[[250,hypot(22.65,rib)],[254,21.87],[256.5,21.15],[259.5,20.28],
  [262,19.56],[265,18.69],[267.5,17.96],[270.5,17.09],[273,16.37],
  [276,15.5],[278.5,14.77],[286,hypot(11.95,rib)]];
function crown(m,k) {
  const n=m.near?17:7;
  const arc=([y,r],t)=>{
    const a=Math.asin(rib/r);
    return polar(a+(TAU/3-2*a)*t,r,y);
  };
  for(let j=1;j<courses.length;j++){
    const low=courses[j-1],high=courses[j],silver=j%2===1;
    for(let i=0;i<n;i++) {
      const p=t=>arc(low,t),q=t=>arc(high,t);
      const a=i/n,b=(i+1)/n;
      const spec=1-abs((a+b)/2-[.32,.58,.44][k]);
      const color=tint(silver?0xeff5fb:0x729cb7,.6+.51*spec**3);
      if(m.near)m.wall(p(a),p(b),q(a),q(b),color,TEX.panel,1,(high[0]-low[0])/1.62);
      else if(i%2===1)light(m,p(a),p(b),q(b),q(a),silver?tint(0xd7eeff,.68+.36*spec**3):backing(color,blue),silver?glow:blue);
      else m.face(p(a),p(b),q(b),q(a),color);
      if(j===1) {
        m.tri([0,250,0],p(a),p(b),slate);
        // The square shoulders just project beyond the circular skirt.
        // Cap the two short ledges to close the skin seen from above.
        const [x,,z]=p(a),[u,,v]=p(b);
        if(z<half)for(const s of signs) {
          const f=min(1,(half-z)/(v-z));
          m.tri([22.65,250,s*half],[x,250,s*z],[x+f*(u-x),250,s*(z+f*(v-z))],sill);
        }
      }
      if(m.near&&silver)m.beam(p(a),p(b),.12,0x6f8190);
    }
    if(!m.near)continue;
    const led=(course,t)=>{
      const [x,y,z]=arc(course,t);
      return [x*1.012,y,z*1.012];
    };
    for(let i=0;i<16;i++) {
      const a=(i+.31)/16,b=(i+.69)/16;
      const mat=silver?glow:blue;
      const spec=1-abs((a+b)/2-[.32,.58,.44][k]);
      const color=tint(silver?0xcde2ff:0x7fabc6,.68+.36*spec**3);
      light(m,led(low,a),led(low,b),led(high,b),led(high,a),silver?color:backing(color,blue),mat);
    }
  }
  const lo=courses.at(-1),hi=[311,hypot(spire,rib)];
  const a=arc(lo,0),b=arc(lo,1),c=arc(hi,1),d=arc(hi,0);
  m.wall(a,b,d,c,0x50748b,m.near?TEX.panel:0,8,15);
  m.tri([0,311,0],d,c,sill);
  for(let i=0;i<n;i++)m.tri([0,286,0],arc(lo,i/n),arc(lo,(i+1)/n),slate);
  if(m.near) {
    const p=(t,y)=>[a[0]+(b[0]-a[0])*t+.23,y,a[2]+(b[2]-a[2])*t+.39];
    m.face(p(.1,286.08),p(.9,286.08),p(.9,287.3),p(.1,287.3),dark);
    for(const t of [.11,.32,.51,.69,.88])m.beam(p(t,286),p(t,287.42),.16,sill);
    m.beam(p(.1,287.31),p(.9,287.31),.18,metal);
  }
}

function finial(m) {
  const n=m.near?22:7;
  m.disc(0,0,1.02,310.94,326,slate,n);
  if(m.near){
    for(let i=0;i<6;i++){
      const a=i*TAU/6;
      m.beam(polar(a,1.15,311),polar(a,1.15,325),.137,metal);
      for(let j=0;j<4;j++)m.beam(polar(a,1.11,311+j*3),polar(a+TAU/6,1.11,314+j*3),.14,sill);
    }
    m.box(-2.81,.71,4.4,1.92,312.24,313.73,slate);
    m.box(-4.87,.69,1.49,1.4,312.51,313.46,sill);
    m.beam([-4.7,312.24,.71],[-.75,311.13,.71],.26,steel);
  }
  for(let j=0;j<3;j++) {
    const h=316+4*j,r=4.08-1.02*j;
    m.ring(0,0,r,r,h,r-.34,r-.34,h+2,slate,n);
    for(let i=0;i<n;i++){
      const a=i*TAU/n,b=(i+1)*TAU/n;
      light(m,polar(a,r+.06,h+.19),polar(b,r+.06,h+.19),polar(b,r-.21,h+1.86),polar(a,r-.21,h+1.86),metal,gold);
      if(m.near&&i%2===0)m.beam(polar(a,r-.44,h+1.9),polar(a,r-.44,h+2.74),.09,sill);
    }
    if(m.near)m.ring(0,0,r-.44,r-.44,h+2.68,r-.44,r-.44,h+2.77,steel,n,null);
  }
  m.disc(0,0,.24,325.97,329.83,steel,m.near?8:4);
  m.disc(0,0,.83,329.38,330,0xbc4231,m.near?10:5);
}

// The pedestal is not radial. Its scalloped back, twin rear projections
// and flanking wings follow w1279085950 in the finial-centred frame.
const pedestal=[[-176.7,-72.5],[-182.1,-63.2],[-150.8,-9.1],[-94.2,-6.9],
  [-23.94,112.6],[28.66,112.6],[97.4,-5.7],[155.7,-4.9],[186.4,-57.8],
  [181.3,-67.7],[149.7,-68.1],[116.6,-125.1],[100.2,-125.4],[67,-69.2],
  [26.1,-69.8],[25.8,-98.8],[23.7,-108.4],[17.8,-116.4],[9.2,-121.5],
  [2,-122.7],[-5.4,-121.7],[-13.9,-116.9],[-19.6,-109],[-21.6,-99.4],
  [-21.3,-70.4],[-62.3,-71],[-95.4,-128],[-111.4,-128.2],[-144.3,-72.1]];
const west=[[-139.1,51.9],[-110.2,100.8],[-52.8,68],[-81.7,19]];
const east=[[82.5,23.4],[55.3,70.3],[104.1,99.2],[131.3,52.3]];
const shoulders=[
  [[-120.6,-84.9],[-136,-58.8],[-115.9,-23.9],[-85.5,-23.1],[-65.4,-57.1],[-80.8,-84]],
  [[94.2,-86.2],[84.9,-68.8],[80.3,-68.8],[71.1,-50.7],[91.7,-16.3],[121.6,-16.4],
    [140.5,-50.9],[130.3,-68.9],[125.6,-68.9],[115.4,-86.3]]
];
const overhang=[[-182,-63.5],[-151,-7],[-93.9,-6.5],[-23.66,111.8],[28.49,111.8],
  [97,-6.1],[155.5,-5.4],[186.1,-58.8],[189.2,-57.7],[156.8,-2],[97.6,-2.8],
  [29.1,115.4],[21.6,128.9],[-16.88,128.9],[-24.4,116.1],[-94.9,-3.3],[-152.2,-5.5],[-185.6,-63.3]];

function lid(m,p,y,color) {
  for(const [a,b,c] of ShapeUtils.triangulateShape(p.map(q=>new Vector2(...q)),[]))
    m.tri(at(p[a],y),at(p[b],y),at(p[c],y),color);
}
function frontage(m,p,draw) {
  for(let i=0;i<p.length;i++) {
    const [x,z]=p[i],[u,v]=p[(i+1)%p.length];
    m.frame(x,z,Math.atan2(v-z,u-x),()=>draw(hypot(u-x,v-z),i));
  }
}
function panel(m,w,y,t,color,z=0,tex=TEX.panel,dx=2.3,dy=1.46) {
  m.wall([0,y,z],[w,y,z],[0,t,z],[w,t,z],color,m.near?tex:0,w/dx,(t-y)/dy);
}
function base(m,p,h,main=false) {
  const shoulder=h===20;
  const floor=shoulder?14:-2;
  m.block(p,h);
  lid(m,p,h,sill);
  frontage(m,p,(w,i)=>{
    const front=main&&i===4, lobby=main&&i>=3&&i<=5;
    const belt=main?9.65:h-5.04,ledge=main?11.72:h-2.2;
    if(front)panel(m,w,floor,belt,dark);
    else if(shoulder)panel(m,w,floor,belt,stone);
    else {
      const railY=main?6.95:belt-.78;
      panel(m,w,floor,1.46,0xa6aba9,0,TEX.stone);
      panel(m,w,1.46,railY,main?0x425d6a:0x577488);
      panel(m,w,railY,belt,stone);
      if(m.near){
        const n=max(1,round(w/(lobby?8:5.27)));
        for(let j=0;j<n;j++){
          const x=(j+.5)*w/n,r=lobby?.29:.43;
          m.face([x-r,1.42,.14],[x+r,1.42,.14],[x+r,railY,.14],[x-r,railY,.14],j%3?metal:stone);
        }
      }
    }
    panel(m,w,belt,ledge,0x7792a1);
    if(lobby)light(m,[0,ledge,0],[w,ledge,0],[w,h,0],[0,h,0],0xe1eefa,fascia);
    else panel(m,w,ledge,h,stone);
    if(m.near){
      for(const y of [ledge,h-.21])panel(m,w,y,y+.16,white,.09,0);
      if(!shoulder)panel(m,w,1.21,1.44,sill,.09,0);
    }
  });
}

function awning(m) {
  const bottom=7.38,top=9.97;
  m.block(overhang,top,bottom);
  lid(m,overhang,top,0xaeb6b8);
  lid(m,overhang,bottom,0xbabbb0);
  frontage(m,overhang,(w,i)=>{
    panel(m,w,bottom,top,0xf2f0ea,0,0);
    if(!m.near)return;
    panel(m,w,top-.25,top-.11,0xb2b6b6,-.07,0);
    if(i>=8)for(let x=2.7;x<w-.4;x+=3.22)
      m.face([x,bottom,-.05],[x+.043,bottom,-.05],[x+.043,top,-.05],[x,top,-.05],0xc6c8c7);
    if(i>=10&&i<=14){
      const t=bottom+(i===12?.37:.16);
      light(m,[0,bottom,-.08],[w,bottom,-.08],[w,t,-.08],[0,t,-.08],metal,i===12?glow:dim);
      const n=round(w/3.16);
      for(let j=0;j<n;j++) {
        const x=(j+.5)*w/n;
        m.face([x-.23,bottom-.04,.87],[x+.23,bottom-.04,.87],[x+.23,bottom-.04,1.33],[x-.23,bottom-.04,1.33],slate);
        light(m,[x-.16,bottom-.08,.94],[x+.16,bottom-.08,.94],[x+.16,bottom-.08,1.26],[x-.16,bottom-.08,1.26],white,glow);
      }
    }
  });
}

// Two inclined six-sided pavilions close the outer ends of the pedestal.
// Their roofs have a sunken centre, as mapped on w1279085931 and 5940.
function pavilion(m,x,z) {
  const levels=[[0,25.14],[2.6,24.27],[21.25,17.86],[25,16.56]];
  const outer=hex(x,z,25.14),inner=hex(x,z,16.56);
  m.block(outer,25);
  lid(m,inner,20.2,sill);
  for(let i=0;i<6;i++) {
    const j=(i+1)%6;
    const q=(k,[y,r])=>[x+r*cos(k*PI/3),y,z+r*sin(k*PI/3)];
    for(let l=1;l<levels.length;l++){
      const a=levels[l-1],b=levels[l];
      m.wall(q(i,a),q(j,a),q(i,b),q(j,b),l===2?0xaabfc7:stone,m.near?TEX.panel:0,10,(b[0]-a[0])/1.9);
    }
    m.face(at(inner[i],20.2),at(inner[j],20.2),at(inner[j],25),at(inner[i],25),sill);
    if(m.near)m.beam(at(outer[i],.07),at(inner[i],25),1.23,white);
    if(m.near) {
      m.beam(at(inner[i],25),at(inner[j],25),.37,stone);
      m.face(at(outer[i],-1.2),at(outer[j],-1.2),at(outer[j],0),at(outer[i],0),sill);
      for(const h of [2.66,8.6,14.8,21.2]){
        const v=[h,25.25-h*.343];
        m.beam(q(i,v),q(j,v),.28,metal);
      }
    }
  }
}

// Four projecting fasciae catch the light on the hexagonal glass skylight.
function skylight(m) {
  const x=1.7,z=71.42;
  const hoops=[[15.81,23],[19.41,19.62],[22.46,15.64],[25.51,11.44],[28.57,6.76]];
  for(let i=1;i<hoops.length;i++) {
    const [y,r]=hoops[i-1],[h,b]=hoops[i];
    const outer=hex(x,z,r),inner=hex(x,z,b);
    for(let j=0;j<6;j++){
      const a=outer[j],c=outer[(j+1)%6],u=inner[j],v=inner[(j+1)%6];
      m.wall(at(a,y),at(c,y),at(u,h-1.16),at(v,h-1.16),0x476675,m.near?TEX.panel:0,7,2);
      light(m,at(u,h-1.16),at(v,h-1.16),at(v,h),at(u,h),white,glow);
      if(m.near){
        m.beam(at(u,h-.06),at(v,h-.06),.2,metal);
        m.beam(at(a,y),at(u,h-1.16),.19,sill);
      }
      if(i===4)m.tri(at(u,h),at(v,h),[x,30,z],0x385362);
    }
  }
  m.block(hex(x,z,23),30,15);
}

const landing=1.32;

function column(m,x,z,r) {
  const n=m.near?20:7;
  const point=(i,y,dr)=>[x+(r+dr)*cos(i*TAU/n),y,z+(r+dr)*sin(i*TAU/n)];
  const outer=r>1;
  m.block(Array.from({length:n},(_,i)=>{
    const [u,,v]=point(i,0,.14);
    return [u,v];
  }),outer?9.98:7.43);
  for(let i=0;i<n;i++){
    light(m,point(i,landing,0),point(i+1,landing,0),point(i+1,7.75,0),point(i,7.75,0),0xe5f3ff,outer?wash:pearl);
    if(outer)light(m,point(i,7.75,0),point(i+1,7.75,0),point(i+1,9.97,0),point(i,9.97,0),white,dim);
  }
  if(outer&&m.near)m.disc(x,z,r+.09,9.91,10,stone,n);
  if(m.near) {
    m.disc(x,z,r+.16,landing-.04,landing+.26,sill,n);
    m.ring(x,z,r+.14,r+.14,landing+.26,r,r,landing+.49,stone,n,null);
    m.ring(x,z,r,r,7.09,r+.21,r+.21,7.39,metal,n,null);
  }
}

function entrance(m) {
  for(const s of signs) {
    column(m,16.85*s,128.9,1.88);
    column(m,12.68*s,116.1,.86);
  }
  m.rect(0,112.98,41.8,.96,7.34);
  if(!m.near)return;
  // Dark glass in the shade of the porte-cochere. These are closed
  // exterior doors. No lobby floor or interior view is implied.
  const glass=(x,y,z)=>[x,y,112.76+z];
  // Broad muted reflections remain opaque at oblique angles.
  const paneBand=(a,b,y,h,lower,upper)=>{
    const q=[glass(a,y,0),glass(b,y,0),glass(b,h,0),glass(a,h,0)];
    for(const i of [0,1,3,1,2,3])m.vertex(q[i],i<2?lower:upper,0,[.5,.5]);
  };
  for(let i=0;i<20;i++){
    const a=-21+i*2.1,b=a+2.1;
    const fixed=i<6||i>13;
    const pane=tint(fixed?0x384d59:0x3e535b,.94+.1*cos(i*.78));
    paneBand(a,b,landing,2.74,0x505c5a,tint(pane,.89));
    paneBand(a,b,2.74,5.23,tint(pane,.83),tint(pane,1.31));
    paneBand(a,b,5.23,7.38,0x32454c,0x213039);
    m.face(glass(a,4.82,.04),glass(b,4.82,.04),glass(b,5.12,.04),glass(a,5.12,.04),0x596a6c);
    m.box(a,112.89,.1,.18,landing-.04,7.39,sill);
    if(fixed)continue;
    const x=i%2?a+.23:b-.23;
    m.beam(glass(x,2.2,.28),glass(x,3.36,.28),.063,0xd7ccb0);
    for(const y of [2.28,3.27]) {
      m.beam(glass(x,y,0),glass(x,y,.29),.059,steel);
      m.face(glass(x-.064,y-.092,.023),glass(x+.064,y-.092,.023),glass(x+.064,y+.092,.023),glass(x-.064,y+.092,.023),sill);
    }
  }
  m.box(21,112.89,.1,.18,landing-.04,7.39,sill);
  for(const y of [landing+.14,5.19,6.98])m.box(0,113,42.2,.17,y,y+.13,steel);
  for(const x of [-8.4,-4.2,0,4.2,8.4])m.box(x,113,.23,.21,landing,5.23,metal);
  for(const z of [114.8,117.3,119.8,122.3,124.8,127.3]){
    const w=z<121?37:33;
    m.face([-w/2,7.34,z],[w/2,7.34,z],[w/2,7.34,z+.09],[-w/2,7.34,z+.09],sill);
    if(z<127)for(let j=-3;j<=3;j++){
      const x=j*4.29;
      light(m,[x-.71,7.31,z+.81],[x+.71,7.31,z+.81],[x+.71,7.31,z+1.1],[x-.71,7.31,z+1.1],metal,glow);
    }
  }
  // Small three-facet mark visible above the central doors.
  const sign=(x,y,z=112.93)=>[x,y+13.94,z];
  for(let i=0;i<30;i++) {
    const a=TAU*i/30,b=TAU*(i+1)/30;
    m.beam(sign(1.29*cos(a),1.29*sin(a)),sign(1.29*cos(b),1.29*sin(b)),.087,0x9a8359);
  }
  for(const s of signs)m.tri(sign(0,1.66),sign(1.56*s,-.67),sign(.76*s,-.58),0x544932);
  m.tri(sign(0,.82,113),sign(-.58,-.69,113),sign(.58,-.69,113),0xb69657);
}

function step(m,x,z,w,d,h) {
  m.tread(x,z,w,d,h);
  m.box(x,z,w,d,-.63,h,0xb6b5ac,0,1,1,0xd3d1c8);
  if(m.near){
    const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2;
    const paving=z>139?0xbdc1bf:d>15?0xcacbc5:0xdddcd5;
    m.wall([a,h+.024,v],[b,h+.024,v],[a,h+.024,u],[b,h+.024,u],paving,TEX.paving,w/1.25,d/1.05);
  }
}

// Round planted beds, OSM w1449655981 and 5982. The planting and
// paving are inferred from the street views, not surveyed species.
function garden(m,x,z) {
  const corners=[];
  for(let i=0;i<18;i++) {
    const a=i*TAU/18;
    corners.push([x+5.91*cos(a),z+5.91*sin(a)]);
  }
  m.block(corners,1.33);
  m.ring(x,z,5.83,5.83,-.12,5.83,5.83,.84,0xb1b3a8,18,null);
  m.ring(x,z,5.93,5.93,.84,5.93,5.93,.96,stone,18);
  m.ring(x,z,5.54,5.54,.89,5.24,5.24,1.33,0x537049,18);
  m.disc(x,z,2.16,1.28,1.48,0x6b8551,13);
  m.ring(x,z,1.78,1.78,1.45,.67,.67,1.82,0x475e36,13);
  for(let i=0;i<12;i++){
    const a=i*TAU/12,u=x+4.2*cos(a),v=z+4.2*sin(a);
    m.ring(u,v,.84,.84,1.26,.48,.48,1.69,i%2?0x718653:0x617e4c,6);
  }
}

function forecourt(m) {
  step(m,0,123.1,42,21.8,landing);
  if(!m.near) {
    m.box(0,136.65,42,5.3,-.4,1.19,stone);
    return;
  }
  // The 10 m height mesh rises towards the flanking lanes. Meet it
  // independently at the two side stairs and at the head of the walk.
  step(m,0,143.1,20.8,7.4,.362);
  step(m,-3.28,158.5,15.32,23.4,.389);
  step(m,-24.08,145.3,27.36,3.1,.444);
  step(m,21.16,145.3,21.52,3.1,.535);
  garden(m,-54.27,142.76);
  garden(m,48.93,143.66);
  for(let j=0;j<6;j++) {
    step(m,0,134.45+j*.9,20.8,.9,landing-(j+1)*.137);
    for(const s of signs)step(m,s*(21.27+.54*j),123.4,.54,8.8,landing-(j+1)*(s===1?.156:.184));
  }
  for(const s of signs) {
    const x=s*15.7;
    m.box(x,136.71,10.47,5.4,-.41,1.17,0xb5b1a8,m.near?TEX.stone:0,1.2,.52);
    m.box(x,136.71,10.55,5.5,1.14,1.3,stone);
    m.box(x,136.48,10.21,4.78,1.27,1.97,0x53704a);
    m.rect(x,136.71,10.56,5.5,2);
    for(const [z,d] of [[115.79,6.32],[130.9,6.13]]){
      m.box(s*20.86,z,.62,d,-.25,1.94,sill);
      m.box(s*20.86,z,.69,d+.02,1.92,2.06,stone);
      m.rect(s*20.86,z,.69,d,2.06);
    }
    // Granite stringers prevent stepping sideways off the open ends.
    for(const z of [118.81,127.99]) {
      const edge=(u,v,h)=>[s*(20.92+3.57*u),h,z+v];
      const slope=(u,v,d=0)=>edge(u,v,1.73-u*(s>0?.94:1.11)+d);
      for(const v of [-.25,.25])m.face(edge(0,v,-.2),edge(1,v,-.2),slope(1,v),slope(0,v),sill);
      for(const u of [0,1])m.face(edge(u,-.25,-.2),edge(u,.25,-.2),slope(u,.25),slope(u,-.25),stone);
      m.face(slope(0,-.25),slope(0,.25),slope(1,.25),slope(1,-.25),stone);
      m.beam(slope(0,0,.64),slope(1,0,.64),.09,metal);
      for(const u of [.06,.5,.94])m.beam(slope(u,0),slope(u,0,.64),.086,steel);
      m.rect(s*22.705,z,3.57,.5,2.4);
    }
    // Clipped evergreens on the raised beds flanking the central stair.
    for(let i=0;i<7;i++) {
      const u=x+(i-3)*1.39,v=137.08+.23*sin(i*2.84);
      m.ring(u,v,.94,1.51,1.86,.6,1.15,2.16+.1*sin(i),i%2?0x547146:0x5e794d,7);
    }
    for(const u of [12.54,17.86]){
      m.disc(u*s,133.14,.65,1.35,1.87,0x979083,9);
      m.ring(u*s,133.14,.55,.55,1.86,.79,.79,2.48,0x496941,9,null);
      m.ring(u*s,133.14,.79,.79,2.48,.51,.51,2.91,0x5c754e,9);
      m.rect(u*s,133.14,1.4,1.4,2.89);
    }
    for(const y of [7.36,7.29]) {
      const u=s*18.04;
      m.face([u-.15,y,113],[u+.15,y,113],[u+.15,y,127],[u-.15,y,127],sill);
    }
  }
  for(const z of [116.42,123.8,130.98])m.box(0,z,40.8,.146,landing+.014,landing+.052,0x98958c);
}

export function ryugyong(m) {
  // Keep the registered w407995274 bounds centre for streaming. The
  // actual finial is offset 19.298 m east and 13.347 m south of it.
  frame(m,0,0,-m.site.angle,()=>frame(m,19.298,13.347,-42.71,()=>{
    base(m,pedestal,15.96,true);
    base(m,west,10);
    base(m,east,12);
    for(const p of shoulders)base(m,p,20);
    pavilion(m,-165.85,-44.25);
    pavilion(m,167.6,-38.9);
    awning(m);
    skylight(m);
    frame(m,2.36,0,0,()=>{
      forecourt(m);
      entrance(m);
    });
    for(let k=0;k<3;k++)frame(m,0,0,30+k*120,()=>{
      spine(m,k);
      crown(m,k);
    });
    finial(m);
  }));
}
