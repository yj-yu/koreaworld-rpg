// Songdowon camp. Local axes run down the pitch (+X) and towards the
// indoor gym (+Z). Position the south stand by its mapped centroid.
import { PI, sin, cos, tint, mix } from './model-kit.mjs';
import { white, rim, steel, dark, pair, panel, patch, door, rail, football } from './sport-kit.mjs';

const line=0xf6f1e0,red=0x9b3935,blue=0x388ca6,sky=0x88cde0;
const fascia=0xedeade,trim=0xa8b6b6,glass=0x294757,grass=0x597239;
const h=.11,solid=Array(4).fill([.5,.5]);
function flat(m,x,z,w,d,y,c,k=0,uv=k?undefined:solid){
  m.face([x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2],c,k,uv);
}
function arc(m,x,z,r,a,b,n,c=line,y=h+.042,w=.145){
  const p=(i,s)=>[x+(r+s*w/2)*cos(i),y,z+(r+s*w/2)*sin(i)];
  for(let i=0;i<n;i++){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    m.face(p(u,1),p(u,-1),p(v,-1),p(v,1),c,0,solid);
  }
}

// Straights, bends and the apron share one set of boundaries. The two
// small courts occupy opposite red semicircles beyond the goal lines.
function lanes(m){
  const l=31.44,r=29.22,w=1.185,o=r+8*w,n=m.near?20:6;
  const a=38.21,b=27.75,xmax=70.65;
  const layer=(p,q,c)=>[p,q,c];
  const bands=m.near?Array.from({length:8},(_,i)=>{
    const start=r+w*i,stop=start+w;
    return [layer(start,start+.039,line),layer(start+.039,stop-.039,i%2?red:0x923633),layer(stop-.039,stop,line)];
  }).flat():[[r,o,red]];
  for(const t of pair){
    flat(m,0,t*(r+b)/2,l*2,r-b,h,grass);
    for(const [d,e,c] of bands)flat(m,0,t*(d+e)/2,l*2,e-d,h,c);
    for(const s of pair){
      const point=(x,z)=>[s*x,h,t*z],corner=point(a,b),outer=point(xmax,o);
      const at=(j,d)=>point(l+d*cos(j*PI/2/n),d*sin(j*PI/2/n));
      m.tri(corner,point(a,0),at(0,r),red,0,solid);
      m.tri(corner,point(l,b),at(n,r),grass,0,solid);
      m.tri(outer,at(0,o),point(xmax,0),0x93857e,0,solid);
      for(let i=0;i<n;i++){
        m.tri(corner,at(i,r),at(i+1,r),i===n-1?grass:red,0,solid);
        for(const [d,e,c] of bands)m.face(at(i,d),at(i,e),at(i+1,e),at(i+1,d),c,0,solid);
        m.tri(outer,at(i,o),at(i+1,o),0x93857e,0,solid);
      }
    }
    m.face([t*xmax,h,-o],[t*xmax,h,o],[t*xmax,-1.41,o],[t*xmax,-1.41,-o],trim);
    // The mapped home straight has a wider apron than the far one.
    if(t>0)flat(m,0,(o+46)/2,74,46-o,h,red);
    if(!m.near)continue;
    for(let i=0;i<8;i++){
      const z=t*(r+w*(i+.5));
      const lo=i/8,hi=(i+1)/8;
      const uv=t===1?[[1,lo],[1,hi],[0,hi],[0,lo]]:[[0,hi],[0,lo],[1,lo],[1,hi]];
      flat(m,t*27.93,z,1.31,1.02,h+.039,white,7,uv);
      flat(m,-t*(30-i*1.44),z,.13,.94,h+.035,line);
    }
    for(const x of [26.91,29.04])flat(m,t*x,t*(r+4*w),.11,w*8,h+.04,line);
  }
  m.tread(0,0,xmax*2,o*2,h);
  m.tread(0,(o+46)/2,74,46-o,h);
  // A level strip and six low steps give a route up from the lane
  // behind the northern seats. Both ends leave the footpath open.
  for(const t of pair){
    const base=t===1?46:o,run=.525,total=t===1?3:6;
    for(const s of pair){
      const width=xmax-37,centre=s*(xmax+37)*.5;
      if(t===1){
        flat(m,centre,(o+base)/2,width,base-o,h,0x93857e);
        m.tread(centre,(o+base)/2,width,base-o,h);
      }
      // The path curves uphill at the eastern corner. Drop two
      // steps at the middle joint and one very shallow one at the tip.
      const flights=t>0&&s>0?[[37,54,2,.161],[54,65.6,1,.178],[65.6,xmax,1,.064]]:[[37,xmax,total,.166]];
      for(const [a,b,count,rise] of flights)for(let j=0;j<count;j++){
        const z=t*(base+run*(j+.5)),top=h-(j+1)*rise,x=s*(a+b)/2;
        m.box(x,z,b-a,run,-1.37,top,j%2?trim:0xbebeba);
        m.tread(x,z,b-a,run,top);
      }
      m.face([s*37,h,t*base],[s*xmax,h,t*base],[s*xmax,-1.34,t*base],[s*37,-1.34,t*base],trim);
    }
  }
}

// School-sized goals. Crossbar, two sloping stays and the sag of the net
// remain open at the mouth. Opaque thread strips avoid alpha ordering.
function goal(m){
  const a=3.13,y=h+2.14;
  for(const s of pair){
    const x=s*a;
    m.beam([x,h,0],[x,y,0],.11,line);
    m.beam([x,y,0],[x,y,.76],.074,line);
    m.beam([x,y,.76],[x,h,1.95],.073,line);
    m.beam([x,h,0],[x,h,1.95],.07,line);
    m.rect(x,0,.13,.14,y);
  }
  m.beam([-a,y,0],[a,y,0],.11,line);
  m.beam([-a,h,1.95],[a,h,1.95],.08,line);
  m.rect(0,1.53,6.3,.11,y);
  if(!m.near)return;
  const rope=0xd1d1bd;
  for(let i=0;i<=30;i++){
    const x=(i-15)*a/15;
    const p=(u,v)=>[x+u,h+v*2.14,1.95-v*1.19+.15*sin(v*PI)];
    m.face(p(-.015,0),p(.015,0),p(.015,.5),p(-.015,.5),rope);
    m.face(p(-.015,.5),p(.015,.5),p(.015,1),p(-.015,1),rope);
    m.face(p(-.015,1),p(.015,1),[x+.015,y,0],[x-.015,y,0],rope);
  }
  for(let i=1;i<=12;i++){
    const v=i/12,z=1.95-v*1.19+.15*sin(v*PI),b=h+2.14*v;
    m.face([-a,b,z],[a,b,z],[a,b+.028,z-.017],[-a,b+.028,z-.017],rope);
    for(const x of [-a,a])m.face([x,b,0],[x,b,z],[x,b+.028,z-.017],[x,b+.028,0],rope);
  }
}
function footballField(m){
  const a=38.21,b=27.75;
  for(let i=0;i<12;i++)flat(m,(i-5.5)*a/6,0,a/6,2*b,h,i%2?0x52753a:0x4c6e38,m.near?15:0);
  const mark=(x,z,w,d)=>flat(m,x,z,w,d,h+.043,line);
  mark(0,0,.149,2*b);
  arc(m,0,0,7.32,0,2*PI,m.near?44:16);
  for(const s of pair){
    m.frame(s*a,0,-s*PI/2,()=>goal(m));
    mark(s*a,0,.15,2*b);
    mark(0,b*s,2*a,.15);
    for(const [d,r] of [[13,16.1],[4.4,7.51]]){
      mark(s*(a-d),0,.151,2*r);
      for(const t of pair)mark(s*(a-d/2),r*t,d,.15);
    }
    const q=s*(a-9),theta=Math.acos(4/7.32),dir=s===1?PI:0;
    arc(m,q,0,7.32,dir-theta,dir+theta,m.near?18:6);
    if(!m.near)continue;
    mark(q,0,.27,.27);
    for(const t of pair){
      const start=Math.atan2(-t,-s)-PI/4;
      arc(m,s*a,t*b,.91,start,start+PI/2,8);
      const x=s*(a+.23),z=t*(b+.21);
      m.disc(x,z,.027,h,1.62,line,5);
      m.tri([x,1.62,z],[x+s*.51,1.42,z+.12],[x,1.22,z],0xeb9742);
    }
  }
  if(m.near){
    mark(0,0,.27,.27);
    football(m,.63,h+.122,-.26,.115);
  }
}

// Small multi-use courts beyond the goal lines. Place a pair of movable
// hoops on one, a low net and its sideline posts on the other.
function court(m,hoops){
  const w=hoops?12.18:8.58,d=hoops?23.38:17.8;
  const paint=(x,z,a,b,c=line,y=.076)=>flat(m,x,z,a,b,h+y,c);
  paint(0,0,w+.9,d+.91,hoops?0x377d72:0x458477,.03);
  paint(0,0,w-.15,d-.15,hoops?0x538e80:0xbd7350,.05);
  if(!m.near)return;
  paint(0,0,w,.11);
  for(const s of pair){
    paint(s*w/2,0,.117,d);
    paint(0,s*d/2,w,.117);
    if(!hoops){
      paint(0,s*2.91,w,.099);
      m.disc(s*4.97,0,.068,h,2.55,line,8);
      m.rect(s*4.97,0,.13,.13,2.55);
      continue;
    }
    m.frame(0,s*d/2,s===1?0:PI,()=>{
      for(const t of pair)paint(1.87*t,-2.42,.114,4.84);
      paint(0,-4.84,3.74,.107);
      arc(m,0,-4.84,1.56,PI,2*PI,19,line,h+.084,.11);
      m.box(0,1.09,1.12,1.12,h,.61,0x257358);
      m.rect(0,1.09,1.12,1.12,.61);
      m.beam([0,.42,1.13],[0,3.51,.51],.143,0x427e62);
      m.beam([0,3.51,.51],[0,3.51,-.83],.137,0x427e62);
      m.rect(0,.71,.167,.69,3.58);
      m.box(0,-.83,1.792,.104,2.96,4.051,rim);
      m.frame(0,-.899,PI,()=>{
        panel(m,0,.015,1.75,2.98,4.025,white,9);
        arc(m,0,.294,.213,0,2*PI,16,0xbc4c2b,3.165,.047);
        for(let j=0;j<8;j++){
          const a=j*PI/4;
          m.beam([.216*cos(a),3.16,.294+.216*sin(a)],[.131*cos(a+.31),2.83,.294+.131*sin(a+.31)],.023,line,3);
        }
      });
    });
  }
  if(hoops)arc(m,0,0,1.56,0,2*PI,22,line,h+.082,.104);
  else{
    m.box(0,0,9.94,.041,2.32,2.398,line);
    for(let i=0;i<10;i++)m.face([-4.95,1.36+i*.1,0],[4.95,1.36+i*.1,0],[4.95,1.38+i*.1,0],[-4.95,1.38+i*.1,0],dark);
    for(let i=-25;i<=25;i++)m.face([i*.196,1.36,0],[i*.196+.018,1.36,0],[i*.196+.018,2.35,0],[i*.196,2.35,0],dark);
    m.rect(0,0,9.94,.073,2.398,1.36);
  }
}

// Each peak is built from the same arc on the front and rear rail.
// Give the valley its own downpipe. Keep the height of the landing
// within a step of the crest, including at the ends of both stands.
const wave=7.32;
function canopy(m){
  const segments=m.near?12:4;
  for(let k=-5;k<5;k++){
    const crest=u=>7.32+3.76*u*(1-u);
    const point=(u,z)=>[(k+u)*wave,crest(u),z];
    for(let j=0;j<segments;j++){
      const a=j/segments,b=(j+1)/segments;
      const A=point(a,.62),B=point(b,.62),C=point(b,-9.86),D=point(a,-9.86);
      m.face(A,B,C,D,white,4,[[a,0],[b,0],[b,1],[a,1]]);
      if(!m.near)continue;
      const y=(A[1]+B[1])*.5;
      m.loft((A[0]+B[0])*.5,-4.62,wave/segments,10.48,y+.044,y-.272);
      for(const d of [0,.47,1]){
        const p=mix(A,D,d),q=mix(B,C,d);
        m.face(p,q,[q[0],q[1]-.159,q[2]],[p[0],p[1]-.159,p[2]],blue);
      }
      if(j%2===0)m.beam(A,D,.068,0x317c98);
    }
  }
  for(let k=-5;k<=5;k++){
    const x=k*wave;
    m.box(x,-8.06,.443,.605,2.787,7.37,0x81b7c7);
    m.rect(x,-8.06,.443,.605,7.42);
    if(!m.near)continue;
    m.beam([x,5.53,-8.02],[x,7.26,-3.12],.181,blue);
    m.beam([x,7.22,-9.86],[x,7.22,.66],.192,0x2a7087);
    m.beam([x,7.15,-9.55],[x,5.58,-8.2],.144,blue);
    m.box(x,-8.45,.112,.134,2.817,7.28,trim);
    if(k<5){
      m.box(x+wave/2,-6.17,1.762,.284,7.98,8.144,trim);
      flat(m,x+wave/2,-6.17,1.594,.252,7.962,white,8);
    }
  }
}
const baseRise=.169;
function gallery(m,home){
  // An aisle on each side of a block of seats. Use the same step
  // pitch for the full stairs, the front wall and the chair feet.
  const at=i=>h+baseRise*i;
  const y=at(6),top=at(16);
  const chair=home?0xe04d42:0x97cfcd,back=home?0xb93737:0x78b4be;
  m.box(0,-6.415,73.6,8.93,-1.33,y,fascia);
  m.box(0,-.975,73.6,1.95,-1.326,h,trim);
  if(!m.near){
    m.box(0,-.975,73.6,1.95,h,y,fascia);
    m.face([-36,y,-2],[36,y,-2],[36,top+.55,-6.37],[-36,top+.55,-6.37],chair);
    m.box(0,-8.38,73.6,5,y,top,trim);
  }else{
    // The central, end and four intermediate flights climb from
    // track level. No invisible blocks across the front walk.
    const gates=[-35.72,-25.62,-10.98,0,10.98,25.62,35.72];
    for(let i=0;i<gates.length-1;i++){
      const a=gates[i]+1.012,b=gates[i+1]-1.012,x=(a+b)/2,w=b-a;
      m.box(x,-.977,w,1.961,h,y+.01,fascia);
      panel(m,x,.018,w,h,y,white,5);
      m.rect(x,-.986,w,1.976,y);
      const seats=Math.floor(w/.562),gap=w/seats;
      for(let j=0;j<5;j++){
        const z=-3.21-.814*j,bottom=at(8+j*2);
        m.box(x,z,w,.811,bottom-.356,bottom+.019,trim);
        m.rect(x,z-.08,w,.75,bottom+.625);
        for(let i=0;i<seats;i++){
          const cx=a+(i+.5)*gap,r=gap*.436,l=cx-r,u=cx+r;
          const high=bottom+.615,low=bottom+.196;
          m.face([l,low,z+.21],[u,low,z+.21],[u,low+.02,z-.184],[l,low+.02,z-.184],chair);
          m.face([l,low+.02,z-.184],[u,low+.02,z-.184],[u-.017,high,z-.271],[l+.017,high,z-.271],chair);
          m.face([l,bottom,z+.163],[u,bottom,z+.163],[u,low,z+.21],[l,low,z+.21],back);
        }
      }
    }
    // The back rail spans the full landing behind the seats and stairs.
    const edge=36.72,rear=-10.73;
    rail(m,0,rear,edge*2,top);
    // Place the first six shallow blocks in front of the wall.
    for(let j=0;j<16;j++){
      const z=j<6?-(j+.5)*.325:-2.546-(j-5.5)*.407;
      const d=j<6?.325:.407;
      m.tread(0,z,73.6,d,at(j+1));
      for(const x of gates)m.box(x,z,2.008,d,j<6?h:y,at(j+1),j%2?fascia:0xc1c7c6);
    }
    m.tread(0,-2.248,73.6,.598,y);
    m.box(0,-8.746,73.6,4.267,y,top,trim);
    m.tread(0,-8.746,73.6,4.267,top);
    for(const s of pair){
      const x=s*edge,start=-2.398,crest=-6.772,end=rear,run=(start-crest)/5;
      m.beam([x,y+1.062,start],[x,top+1.062,crest],.081,red);
      m.beam([x,top+1.062,crest],[x,top+1.062,end],.081,red);
      // Return the side rail into the shorter rear post. Keep the
      // intermediate bar level with the one across the landing.
      m.beam([x,top+.414,crest],[x,top+.414,end],.053,red);
      for(const j of [1,2]){
        const z=crest+(end-crest)*j/3;
        m.beam([x,top,z],[x,top+1.062,z],.075,red);
      }
      m.box(x,end,.077,.081,top+.89,top+1.101,red);
      m.rect(x,(crest+end)/2,.081,crest-end,top+1.062,top-.03);
      for(let j=0;j<=5;j++){
        const z=start-run*j,b=at(6+j*2);
        m.box(x,z,.077,.081,b,b+1.061,red);
        // Follow each sloping section between consecutive uprights.
        if(j)m.rect(x,z+run/2,.081,run,b+1.062,at(4+j*2)-.03);
      }
    }
    if(!home){
      m.frame(0,-10.936,PI,()=>{
        patch(m,0,0,73.51,-.43,2.21,white,2,27,1);
        for(const x of [-28,-4,25])door(m,x,.039,2.19,-.88,2.23);
      });
    }
  }
  canopy(m);
}

// Long horizontal windows and two round end caps behind the red seats.
// The upright gold hoops are a separate profile from the roof sheets.
function gymnasium(m){
  const roof=11.82,rad=5.36,centre=51.02;
  m.box(0,0,101.98,38.52,-.86,roof,fascia,0,1,1,0x729b9a);
  m.loft(0,0,102.04,38.61,roof,-.86);
  for(const s of pair){
    const n=m.near?14:6;
    const arc=(a,z,r)=>[s*(centre+r*cos(a)),roof-rad+r*sin(a),z];
    for(let j=0;j<n;j++){
      const a=PI*(j/n-.5),b=a+PI/n,x=arc(a,0,rad),v=arc(b,0,rad);
      m.face(arc(a,-19.26,rad),arc(b,-19.26,rad),arc(b,19.26,rad),arc(a,19.26,rad),j%2?0x98b4ae:0xa3c0b9);
      if(j>=n/2)m.rect((x[0]+v[0])/2,0,Math.abs(v[0]-x[0]),38.52,(x[1]+v[1])/2+.076);
      for(const side of pair){
        const z=side*19.26;
        m.tri([s*centre,roof-rad,z],arc(a,z,rad),arc(b,z,rad),0x7caac0);
        if(m.near)m.face(arc(a,z,rad),arc(b,z,rad),arc(b,z,rad-.723),arc(a,z,rad-.723),rim);
      }
    }
    m.box(s*51.74,0,1.57,38.52,-.94,3.982,0xa7aca6);
    m.rect(s*51.74,0,1.57,38.52,3.982);
    m.frame(0,0,s===1?0:PI,()=>{
      panel(m,0,19.284,102,5.041,9.744,0x305068);
      m.box(0,19.358,103.37,.537,9.655,10.063,white);
      m.box(0,19.329,102.14,.597,4.693,5.109,0x87bdd1);
      if(!m.near)return;
      patch(m,0,19.317,101.726,5.123,9.613,white,1,42,2);
      patch(m,0,19.304,98.06,.41,4.273,white,2,26,1);
      for(const x of [-47.39,-36.312,-12.17,12.17,36.312,47.39])
        m.box(x,19.43,.74,.411,-.57,10.919,rim);
      if(s<0)for(const x of [-41,0,41]){
        m.frame(x,19.512,0,()=>{
          m.box(0,.022,7.51,.612,-.51,4.91,fascia);
          m.box(0,1.627,9.69,3.51,3.23,3.649,0x72a8b5);
          m.loft(0,1.627,9.69,3.51,3.649,3.23);
          for(const t of pair)door(m,t*1.407,.359,2.459,-.341,3.039);
          panel(m,0,.372,4.688,3.714,4.752,white,11);
        });
      }
      for(const t of pair){
        m.frame(t*51.898,19.582,0,()=>{
          const p=a=>[1.376*cos(a),6.427+1.376*sin(a),0];
          for(let j=0;j<20;j++)m.tri([0,6.427,0],p(j*PI/10),p((j+1)*PI/10),rim);
          panel(m,0,.035,1.89,5.495,7.369,white,12);
        });
      }
    });
    for(let i=0;i<3;i++){
      const x=s*(31.85+8.37*i);
      m.box(x,0,.218,38.96,11.864,12.228,trim);
      m.rect(x,0,.218,38.96,12.228);
    }
  }
  // Clasp at centre. The landing joins the rear walkway of the stand.
  m.box(1.379,22.954,9.321,8.201,-.9,5.364,rim);
  m.loft(1.379,22.96,9.33,8.22,5.364,-.9);
  panel(m,1.379,27.079,8.77,2.811,5.369,0x824e35);
  if(m.near)for(let j=0;j<14;j++)m.box(1.379+(j-6.5)*.622,27.122,.043,.091,2.824,5.349,0xab755e);
  for(const x of [-15.46,15.46]){
    const p=(a,d)=>[x+d,9.728+5.363*sin(a),15.69+5.363*cos(a)];
    for(let j=0,n=m.near?16:5;j<n;j++){
      const a=PI*j/n,b=PI*(j+1)/n;
      for(const t of pair){
        const v=t*1.92;
        m.face(p(a,v-.442),p(b,v-.442),p(b,v+.442),p(a,v+.442),0xf3b054);
        if(m.near){
          m.beam(p(a,v),p(b,v),.627,0xe69b4e);
          if(j>=3 && j<=12)m.rect(x+v,(p(a,0)[2]+p(b,0)[2])/2,.88,Math.abs(p(a,0)[2]-p(b,0)[2]),p((a+b)*.5,0)[1]+.304,11.84);
        }
      }
    }
  }
  if(!m.near)return;
  for(const x of [-3.87,0,3.87]){
    m.box(x,-5.173,3.284,12.691,roof,roof+.63,trim);
    m.loft(x,-5.173,3.284,12.691,roof+.63,roof);
    for(let j=-5;j<=5;j++)m.box(x,-5.17+j*1.094,3.193,.07,roof+.611,roof+.705,steel);
  }
}

// Low outdoor stage in the short return at the end of the track.
function stage(m){
  const front=10.26,top=h+8*.158;
  m.box(0,-3.54,19.5,9.31,-1.281,8.23,0xdee0cd,0,1,1,0x497e78);
  m.loft(0,-3.54,19.5,9.31,8.23,-1.281);
  m.box(0,4.43,22.31,6.69,-1.28,top,0xedddd2);
  m.tread(0,4.43,22.31,6.69,top);
  for(const s of pair){
    m.box(s*9.997,4.231,2.221,6.34,top,8.488,0x448c99);
    m.rect(s*9.997,4.231,2.221,6.34,8.488);
    m.box(s*12.654,-1.26,3.442,11.639,-1.28,4.041,fascia);
    m.loft(s*12.654,-1.26,3.442,11.639,4.041,-1.28);
    m.box(s*10.231,-2.255,2.189,10.276,-1.28,6.1,0xd2d0bd);
    m.rect(s*10.231,-2.255,2.189,10.276,6.1);
    m.box(s*7.967,9.027,6.374,2.508,-1.28,top,0xe6d2c0);
    m.tread(s*7.967,9.027,6.374,2.508,top);
    if(m.near)panel(m,s*9.997,7.427,2.132,top+.02,8.262,white,13);
  }
  m.box(0,3.731,25.217,9.324,8.484,8.907,0x496c70);
  m.loft(0,3.731,25.217,9.324,8.907,8.484);
  m.box(0,7.787,24.701,.777,8.172,8.574,0x85b68c);
  panel(m,0,1.147,17.709,top+.091,8.43,white,6);
  if(!m.near)return;
  for(let j=0;j<8;j++){
    const z=front-(j+.5)*.312,t=h+(j+1)*.158;
    m.box(0,z,9.56,.312,-1.29,t,j%2?fascia:0xd4c8bd);
    m.tread(0,z,9.56,.312,t);
  }
  for(let j=-5;j<=5;j++){
    m.box(j*1.99,7.02,.47,.39,8.03,8.497,dark);
    panel(m,j*1.99,7.227,.367,8.09,8.394,white,8);
  }
  for(const s of pair){
    const x=7.78*s;
    m.box(x,5.73,.995,.817,top,top+1.728,0x30353a);
    m.rect(x,5.73,.995,.817,top+1.728);
    panel(m,x,6.153,.934,top+.06,top+1.669,white,14);
  }
}
function floodlight(m){
  const base=19.41;
  m.box(0,0,1.492,1.492,h,.552,trim);
  m.rect(0,0,1.366,1.366,base);
  m.box(0,0,2.525,2.15,base-.326,base,0xbec2ba);
  m.loft(0,0,2.525,2.15,base,base-.326);
  m.box(0,.11,3.142,.706,base,21.672,0xa6b6ae);
  m.rect(0,.11,3.142,.706,21.672,base);
  panel(m,0,.493,3.057,base+.079,21.62,white,3);
  if(!m.near){
    m.box(0,0,.66,.66,.55,base,steel);
    return;
  }
  for(let i=0;i<4;i++){
    const a=PI/2*i;
    m.frame(0,0,a,()=>{
      const p=i=>[i%2===0?.562:-.562,.506+i*1.879,.562];
      m.beam([.562,.55,.562],[.562,base,.562],.115,trim);
      for(let j=0;j<10;j++)m.beam(p(j),p(j+1),.092,0xbdc9c3);
      m.beam([-1.02,19.846,1.01],[1.02,19.846,1.01],.074,steel);
    });
  }
  for(let j=0;j<6;j++)m.box(0,0,1.226,1.226,.512+3.751*j,.591+3.751*j,trim);
}


// Short belts break up the gap between the track and surrounding blocks.
// Keep the road and the two exits at the end of each stand unobstructed.
function pines(m){
  const line=[[-74.1,-34.4,8.37],[-75.6,-28.3,9.64],[-73.97,-22.19,8.36],[-76.14,-16,11.05],
    [-75.43,-8.31,10.23],[-74.48,29,9.49],[-75.426,34.82,10.17],[-74.119,41.14,9.367],
    [-68.31,54.753,8.4],[-67.18,61.47,10.7],[-63.143,69.395,9.74],[-63.194,78.68,8.932],
    [-63.1,87.705,9.761],[-63.765,95.86,8.245],[61.7,70.49,10.39],[63.4,77.21,9.181],
    [62.98,83.537,10.37],[63.18,90.64,9.722],[63.111,98.149,9.23]];
  for(const [x,z,height] of line){
    const r=height*.23;
    if(!m.near){
      m.ring(x,z,.104,.104,-1.37,.104,.104,height*.54,0x5f4731,4,null);
      const pt=i=>[x+cos(i*PI*.4)*r,height*.244,z+sin(i*PI*.4)*r];
      for(let i=0;i<5;i++)m.tri(pt(i),pt(i+1),[x,height,z],0x375842);
      continue;
    }
    m.ring(x,z,.203,.203,-1.364,.107,.107,height*.835,0x654734,6);
    m.rect(x,z,.284,.284,height*.821);
    for(let j=0;j<4;j++){
      const s=1-j*.16,z0=height*(.293+j*.145),a=x+z*.78+j*1.5;
      const tone=[0x284431,0x33533c,0x3b6349,0x4e7451][j];
      const q=i=>[x+cos(i*PI*.2+a)*r*s*(1-i%2*.27),z0+i%2*.451,z+sin(i*PI*.2+a)*r*s*(.94-i%2*.247)];
      for(let i=0;i<10;i++){
        const p=q(i),b=q(i+1);
        m.tri(p,b,[x,z0+height*.271,z],i%2?tone:tint(tone,1.09));
        m.tri(p,b,[x,z0+.109,z],tint(tone,.67));
      }
    }
  }
}

export function songdowonField(m){
  m.frame(0,-52,0,()=>{
    lanes(m);
    pines(m);
    footballField(m);
    m.frame(-47.91,1.01,0,()=>court(m,false));
    m.frame(47.86,2.311,0,()=>court(m,true));
    m.frame(0,-38.7,0,()=>gallery(m,false));
    m.frame(0,46,PI,()=>gallery(m,true));
    m.frame(-1.06,83.9,PI,()=>gymnasium(m));
    m.frame(-80.91,10.647,-PI/2,()=>stage(m));
    for(const s of pair)for(const t of pair)m.frame(45.91*s,t>0?41.41:-37.331,Math.atan2(s,-t),()=>floodlight(m));
  });
}
