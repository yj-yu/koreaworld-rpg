// Photography Seoul Museum of Art in Chang-dong, opened in 2025.
// Sources: the OpenStreetMap outline, three photographs from the far side of the
// Jungnangcheon that show the upper cube and its roof, and published notes: thin
// dark grey concrete panels laid flat on each other over four storeys, square
// at the top, the lower ones turned step by step like the blades of a shutter,
// drawn out into a stepped canopy over a glazed entrance 2.4 m high with a
// stepped square; no windows to be seen; steel mesh in the gaps lets light out;
// an open court on the top floor.
// Estimates: the height (level with the neighbour in the photographs), the
// number of layers, how far they turn, and the corner of the entrance, taken
// from the notch in the south-east of the mapped outline. No photograph of the
// foot could be opened, so the lower third is a reading of the notes.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,hypot,abs,PI}=Math;
const AT=[6251.5,-9877.7], GROUND=27.1, HW=14, HL=16.8, TOP=23;
// Rows of panels: pitch, height of a panel, and depth of the gap between them.
const P=.5, RIB=.41, GAP=.26, N=TOP/P;
const E=[.9675,-.253], S=[.253,.9675];
const plan=([a,b])=>[E[0]*a+S[0]*b,E[1]*a+S[1]*b];
// How the plan changes with height: the turn of the square and the open corner.
const FLOOR=.9, DOOR=3.5, REST=11.5, CANOPY=10;
const turn=y=>{const t=1-min(1,max(0,(y-DOOR)/(REST-DOOR)));return -10*PI/180*(t*t*(3-2*t));};
const cut=y=>y>=CANOPY?0:y<=DOOR?1:1-((y-DOOR)/(CANOPY-DOOR))**1.9;
const SOUTH=17.5, EAST=13.5;
// Outline at a height, clockwise from the north-east corner, in local metres.
const outline=y=>{
  const t=turn(y), c=cut(y), r=([a,b])=>[a*cos(t)-b*sin(t),a*sin(t)+b*cos(t)];
  const list=[[HW,-HL],...(c>.02?[[HW,HL-EAST*c],[HW-SOUTH*c,HL]]:[[HW,HL]]),[-HW,HL],[-HW,-HL]];
  return {ring:list.map(r).map(plan),open:c>.02};
};

export function place(heightAt) {
  const [x,z]=AT, base=fix(GROUND-heightAt(x,z));
  const old=[[-6,-9],[6,-9],[6,3],[-6,3]].map(plan).map(([a,b])=>[fix(a+x),fix(b+z)]);
  return {
    id:'photography-museum',name:'서울시립 사진미술관',english:'Photography Seoul Museum of Art',gu:'도봉구',x,z,h:fix(base+TOP),r:28,
    levels3:{base},
    // The bank of the neighbour reaches too far in the elevation grid.
    levels:[[6240,-9860,30,27.2],[6240,-9870,27.8,27.1]],
    tile:'12_-20',
    parcels:[{index:4,was:12,h:8,tint:[62,64,68],at:[6250.2,-9882.825],
      key:'37623d12980f9099760b676809b79022738f90ac9bcc892352ae4aa8e44a4ee5',pts:old}],
    // Two small lots of the car park that stood here.
    hidden:[{index:5,key:'826ea85dea84bb9afe2fcc858b2b6c38f0e1242eb554a5aa02a2bbe356fa9d9d'},
      {index:6,key:'9a0b93e4a570de669a7cfa51ccd43e73b5c16232ebc370d6171d031ef0deeea7'}],
    pins:[{x,z,h:23,name:'서울시립 사진미술관',english:'Photography Seoul Museum of Art'}],
  };
}

const glyphs={
  서:[15,'41 17/41 77/d0 db/94 d4'],울:[14,'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac'],시:[15,'41 17/41 77/c0 cb'],립:[14,'11 71 74 14 17 77/c0 c6/28 2c bc b8/2a ba'],
  사:[15,'41 17/41 77/b0 bb/b5 d5'],진:[14,'11 81/41 43 06/43 86/c0 c7/29 2b bb'],미:[15,'11 61 69 19 11/b0 bb'],술:[14,'61 14/61 b4/05 c5/65 67/18 a8 aa 1a 1c ac'],
  관:[15,'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb'],' ':[6,''],
};

export async function build(site) {
  const k=kit(site,[['step',[142,141,138]],['riser',[112,111,109]],['under',[50,51,54],[30,26,19]],['cap',[66,68,71]],['green',[96,104,62]],['white',[204,207,208]],['unit',[128,140,148]],['steel',[70,73,78]],['bright',[206,205,200],[190,184,166]],['lamp',[214,206,186],[255,226,170]]],.62,512);
  const {cell,uv,png,strip,roof,face,put,detail}=k, {x,z}=site, B=site.levels3.base;
  const W=([a,b])=>[x+a,z+b];

  // One row of dark concrete panels, 8 m by .41 m: joints and cloudy tones.
  for(let n=0;n<8;n++)cell('rib'+n,0,n*26,508,24,(u,v,i,j)=>{
    const at=i/63, c=floor(at/2.7+hash(n,4)), f=(at/2.7+hash(n,4))%1;
    const tone=.91+.13*hash(c+3,n)+.07*hash(i>>4,n+20)+.05*hash(i,j)+.05*hash(i>>1,9), edge=j<1?1.16:j>18?.82:1;
    return pair([74,76,80].map(q=>q*tone*edge*(f<.008?.55:1)),[4,4,5]);
  });
  // Gap with its steel mesh. Light seeps out in the lower part at night.
  for(let n=0;n<3;n++)cell('gap'+n,0,212+n*14,508,12,(u,v,i,j)=>pair((i+j)%4<1?[44,46,49]:[27,28,31],mix([10,9,7],[232,196,130],[.05,.18+.3*hash(i>>6,n),.42+.3*hash(i>>6,7)][n])));
  // Glass front of the entrance, 6.4 m by 2.6 m.
  cell('front',0,256,256,108,(u,v,i,j)=>{
    const a=i%63, bar=a<2||j<2||j>101;
    if(bar)return pair([48,50,54],[12,11,10]);
    if(i>63&&i<189&&j<10)return pair([56,58,62],[14,13,12]);
    if(i>63&&i<189&&((i>118&&i<122)||(i>130&&i<134))&&j>36&&j<76)return pair([176,180,184],[210,206,196]);
    let day=mix([72,82,88],[38,44,48],v), night=mix([226,212,178],[128,112,84],v);
    if(hash(i>>4,3)>.72){day=mix(day,[120,124,122],.3);night=mix(night,[150,140,120],.5);}
    if(j>78&&hash(i>>5,8)>.6)night=[70,62,48];
    return pair(day,night);
  });
  // Pale paving of the square, 4 m by 1.2 m a step.
  cell('pave',260,256,248,76,(u,v,i,j)=>pair([146,145,141].map(c=>c*(i%61<1||j%36<1?.84:.95+.07*hash(floor(i/61),floor(j/36)+2)+.04*hash(i,j))),[8,8,7]));
  cell('roof',260,336,124,60,(u,v,i,j)=>pair([118,119,118].map(c=>c*(i%30<1||j%29<1?.88:.95+.07*hash(i>>2,j>>2))),[4,4,4]));
  cell('garden',388,336,120,60,(u,v,i,j)=>{const g=hash(i>>1,j>>1);return pair([86+34*g,94+26*g,58+10*g],[4,5,4]);});
  cell('steeldoor',0,368,60,76,(u,v,i,j)=>pair(i<2||j<2||i===28?[40,42,45]:[78,81,86].map(c=>c*(.97+.04*hash(i>>3,j>>4))),[4,4,5]));
  cell('court',64,368,124,60,(u,v,i,j)=>pair(i%24<2||j<2?[60,62,66]:mix([92,108,118],[50,60,68],v),i%24<2?[10,10,10]:hash(floor(i/24),6)>.5?mix([210,192,150],[120,106,80],v):[10,12,14]));
  cell('sky',192,368,60,60,(u,v,i,j)=>pair(i%14<1?[150,156,160]:[206,211,213],i%14<1?[20,20,18]:[74,68,54]));

  // The rows. Every row is a flat ring; its underside shows where it stands out.
  const ribs=(s,l,r,y,i,m)=>{
    for(let a=l,q=0;a<r-.02;a+=8,q++){const b=min(r,a+8);put(s,a,b,B+y,B+y+RIB,0,'rib'+floor(hash(i*3+m,q+5)*8),0,(b-a)/8);}
  };
  const rings=Array.from({length:N},(_,i)=>outline(i*P+P/2));
  rings.forEach(({ring,open},i)=>{
    const y=i*P, n=ring.length, last=i===N-1, glow=y<CANOPY?2:y<REST+2?1:0;
    const below=i?rings[i-1]:null;
    ring.forEach((p,m)=>{
      const s=strip(W(p),W(ring[(m+1)%n])), l=s.length, slant=open&&m===1;
      if(slant&&y<DOOR-.1)return;                       // glass there
      const low=i?B+y:B-4;
      if(!i)put(s,0,l,low,B+.02,0,'rib2',0,min(1,l/8));
      ribs(s,0,l,y,i,m);
      // Mesh in the gap, then the top and the underside of the row.
      if(!last){
        for(let a=0;a<l-.02;a+=16){const b=min(l,a+16);put(s,a,b,B+y+RIB,B+y+P,-GAP,'gap'+(slant?2:glow===2&&m===3?1:glow),0,(b-a)/16);}
        // Rows that turn away let more of the one below be seen.
        s.cap(0,l,B+y+RIB,-(y<REST?.75:GAP+.02),0,uv('cap'));
      }
      let deep=y<REST+P?.75:GAP+.02;
      if(slant&&below){const h=v=>{const [a,b]=[v.ring[1],v.ring[2]],c=v.ring[0];return abs((b[0]-a[0])*(a[1]-c[1])-(a[0]-c[0])*(b[1]-a[1]))/hypot(b[0]-a[0],b[1]-a[1]);};
        deep=below.open?abs(h(rings[i])-h(below))+.9:3;}
      if(!slant&&below?.open&&!open&&(m===0||m===1))deep=3.2;     // the first full row closes the corner
      if(i)s.cap(0,l,B+y,0,-deep,uv(slant||deep>1?'under':'cap'));
    });
    // The whole step of the canopy, to the edge of the longer row below.
    if(below?.open&&y>DOOR-.1){
      const V=([e,q])=>[x+e,B+y+.004,z+q], g=below.ring, u=uv('under');
      // Two metres further along both walls, so that no gap opens over the row below.
      const on=(p,q)=>{const f=2/hypot(q[0]-p[0],q[1]-p[1]);return p.map((v,j)=>v+(q[j]-v)*f);}, a=on(g[1],g[0]), b=on(g[2],g[3]);
      open?face([V(ring[1]),V(ring[2]),V(b),V(a)],u):face([V(ring[1]),V(b),V(a)],u.slice(0,3));
    }
  });

  // Entrance in the cut corner: glass set back, lamps in the soffit, a stepped square.
  const G=outline(1), [,p1,p2]=G.ring, front=strip(W(p1),W(p2)), L=front.length, back=-.9;
  {
    // The jambs stand square to the walls, so the glass is a little shorter.
    const l=-back*SOUTH/EAST, r=L+back*EAST/SOUTH, w=(r-l)/3;
    for(let q=0;q<3;q++)put(front,l+q*w,l+(q+1)*w,B+FLOOR,B+DOOR,back,'front');
    const east=strip(W(G.ring[0]),W(p1)), south=strip(W(p2),W(G.ring[3]));
    east.end(east.length+.004,B-1,B+DOOR,0,-1.6,uv('steel')); south.end(-.004,B-1,B+DOOR,-1.6,0,uv('steel'));
    front.cap(0,L,B+DOOR,.02,back-.1,uv('under'));
    front.cap(0,L,B+FLOOR,back,0,uv('step'));
    detail(()=>{for(let q=1;q<12;q++){const m=l+q*(r-l)/12;front.surface(m-.03,m+.03,B+FLOOR,B+DOOR,back+.1,uv('steel'));front.end(m-.03,B+FLOOR,B+DOOR,back,back+.1,uv('steel'));front.end(m+.03,B+FLOOR,B+DOOR,back+.1,back,uv('steel'));}});
  }
  // Corner that the plan would have without the cut.
  const full=(()=>{const t=turn(0);return plan([HW*cos(t)-HL*sin(t),HW*sin(t)+HL*cos(t)]);})();
  // Distances from the glass to the corner, along the middle of the square.
  const high=((full[0]-p1[0])*front.dz-(full[1]-p1[1])*front.dx), mark=[0,3.6,4.75,5.9,7.05,8.2,high-.02];
  const eastSide=strip(W(p1),W(full)), southSide=strip(W(full),W(p2));
  {
    const chord=d=>{const f=d/high;return [[0,1].map(i=>p1[i]+(full[i]-p1[i])*f),[0,1].map(i=>p2[i]+(full[i]-p2[i])*f)];};
    const tiles=(s,l,r,d,D,y)=>{ // paving between two chords of the square
      for(let a=l;a<r-.02;a+=8){const b=min(r,a+8),[o,,t]=uv('pave',(b-a)/8,0,1,0);
        face([s.p(a,B+y,d),s.p(b,B+y,d),s.p(b,B+y,D),s.p(a,B+y,D)],[[t[0],o[1]],[o[0],o[1]],[o[0],t[1]],[t[0],t[1]]]);}
    };
    for(let q=0;q<mark.length-1;q++){
      const y=FLOOR-q*.18, [a,b]=chord(mark[q]), [c,d]=chord(mark[q+1]), V=([e,s],h=y)=>[x+e,B+h,z+s];
      // Middle part paved in tiles, the two ends in plain stone.
      const s=strip(W(a),W(b)), [l,r]=[(c[0]-a[0])*s.dx+(c[1]-a[1])*s.dz,(d[0]-a[0])*s.dx+(d[1]-a[1])*s.dz], w=mark[q+1]-mark[q];
      if(r-l>.3)tiles(s,l,r,0,w,y);
      face([V(a),s.p(l,B+y,w),s.p(l+.001,B+y,0)],uv('step').slice(0,3));
      face([s.p(r-.001,B+y,0),s.p(r,B+y,w),V(b)],uv('step').slice(0,3));
      if(q<mark.length-2){const e=strip(W(c),W(d));e.surface(0,e.length,B+y-.18,B+y,0,uv('riser'));}
      for(const [g,f,F] of [[eastSide,mark[q]/high,mark[q+1]/high],[southSide,1-mark[q+1]/high,1-mark[q]/high]])
        g.surface(g.length*f,g.length*F,B-4,B+y,0,uv('riser'));
    }
    detail(()=>{ // two handrails down the steps
      for(const f of [.36,.64]){const m=L*f;let last=null;
        for(const [d,y] of [[3.3,FLOOR],[5.3,FLOOR-.36],[7.6,FLOOR-.72]]){
          front.extrusion(m-.03,m+.03,B+y-.3,B+y+.9,d-.03,d+.03,uv('steel'));
          if(last)for(const o of [-.03,.03]){const [e,g]=last;
            const quad=[front.p(m+o,B+g+.84,e),front.p(m+o,B+g+.92,e),front.p(m+o,B+y+.92,d),front.p(m+o,B+y+.84,d)];face(o>0?quad.reverse():quad,uv('steel'));}
          if(last){const [e,g]=last;face([front.p(m-.03,B+g+.92,e),front.p(m+.03,B+g+.92,e),front.p(m+.03,B+y+.92,d),front.p(m-.03,B+y+.92,d)],uv('steel'));}
          last=[d,y];}
      }
      for(let q=0;q<6;q++){const m=L*(q+.7)/6.4;front.cap(m-.12,m+.12,B+DOOR-.02,-.25,-.5,uv('lamp'));}
    });
  }
  // Low wall with the name beside the steps, on the south side.
  {
    const s=southSide, l=s.length, size=.036, text='서울시립 사진미술관', w=[...text].reduce((v,c)=>v+glyphs[c][0],0)*size;
    const q=[l-w-1.1,l-.5]; s.extrusion(...q,B-1.5,B+1.05,1.6,2,uv('under'),uv('cap'));
    let u=0; for(const c of text){const [step,lines]=glyphs[c];
      if(lines)for(const line of lines.split('/'))for(const f of signStrips(line,.72))face(f.map(([a,b])=>s.p(q[1]-.3-(u+a)*size,B+.45+(11+b)*size,2.02)),uv('bright'));
      u+=step;}
  }
  // Service doors in the north wall.
  {
    const {ring}=outline(1), s=strip(W(ring.at(-1)),W(ring[0]));
    for(const [m,w,h] of [[6,1.9,2.4],[15,4.4,3]]){s.extrusion(m-.12,m+w+.12,B-.5,B+h+.12,-.2,.05,uv('steel'));put(s,m,m+w,B-.3,B+h,.07,'steeldoor');}
  }

  // Roof: a white coping, planting along two sides, roof lights, the court and the lift house.
  const top=rings.at(-1).ring, T=TOP-P+RIB, R=(a,b,c,d)=>[[c,b],[c,d],[a,d],[a,b]].map(plan);
  top.forEach((p,m)=>{const s=strip(W(p),W(top[(m+1)%4]));s.cap(0,s.length,B+T,-.5,0,uv('white'));});
  const inner=R(-HW+.5,-HL+.5,HW-.5,HL-.5), deck=TOP-1.5;
  inner.forEach((p,m)=>{const s=strip(W(inner[(m+1)%4]),W(p));s.surface(0,s.length,B+deck,B+T,0,uv('cap'));});
  const flat=(a,b,c,d,y,name)=>{ // tiled deck
    const w=name==='garden'?6:10,h=name==='garden'?3:5;
    for(let i=a;i<c-.01;i+=w)for(let j=b;j<d-.01;j+=h){const I=min(c,i+w),J=min(d,j+h),[o,,t]=uv(name,0,(I-i)/w,(J-j)/h,0);
      const q=[[i,j],[i,J],[I,J],[I,j]].map(plan);face(q.map(([e,s])=>[x+e,B+y,z+s]),[[o[0],t[1]],[o[0],o[1]],[t[0],o[1]],[t[0],t[1]]]);}
  };
  const block=(a,b,c,d,y,Y,side,lid)=>{const q=R(a,b,c,d);q.forEach((p,m)=>{const s=strip(W(p),W(q[(m+1)%4]));s.surface(0,s.length,B+y,B+Y,0,uv(side));});face([q[0],q[3],q[2],q[1]].map(([e,s])=>[x+e,B+Y,z+s]),uv(lid));};
  const [X,Z]=[HW-.5,HL-.5], C=[-9,3.5,-2.5,10];          // the court
  flat(-X,-Z,X,C[1],deck,'roof'); flat(-X,C[3],X,Z-2.2,deck,'roof'); flat(-X,C[1],C[0],C[3],deck,'roof'); flat(C[2],C[1],X-2.2,C[3],deck,'roof');
  flat(-X,Z-2.2,X,Z,deck+.25,'garden'); flat(X-2.2,-Z+9,X,Z-2.2,deck+.25,'garden');
  {const g=R(-X,Z-2.2,X,Z), s=strip(W(g[3]),W(g[0]));s.surface(0,s.length,B+deck,B+deck+.26,0,uv('white'));
    const e=R(X-2.2,-Z+9,X,Z-2.2);for(const [a,b] of [[2,3],[3,0]]){const t=strip(W(e[a]),W(e[b]));t.surface(0,t.length,B+deck,B+deck+.26,0,uv('white'));}}
  {const q=R(...C);q.forEach((p,m)=>{const s=strip(W(q[(m+1)%4]),W(p));put(s,0,s.length,B+deck-4.2,B+deck-.6,0,'court');s.surface(0,s.length,B+deck-.6,B+deck,0,uv('white'));
      const r=strip(W(p),W(q[(m+1)%4]));r.extrusion(0,r.length,B+deck,B+deck+.3,-.2,0,uv('white'));});
    flat(...C,deck-4.2,'roof');}
  // Roof lights: white glazed sheds, seen from across the stream.
  for(const [a,b] of [[1.5,-10.5],[1.5,-4.5],[1.5,1.5]]){
    const q=R(a,b,a+7.5,b+3.6), V=([e,s],y)=>[x+e,B+y,z+s], y=deck, h=.5, H=1.35;   // q: north-east, south-east, south-west, north-west
    face([V(q[0],y+H),V(q[3],y+H),V(q[2],y+h),V(q[1],y+h)],uv('sky'));
    const [,s,,n]=q.map((p,m)=>strip(W(p),W(q[(m+1)%4]))); s.surface(0,s.length,B+y,B+y+h,0,uv('white')); n.surface(0,n.length,B+y,B+y+H,0,uv('white'));
    face([V(q[0],y),V(q[0],y+H),V(q[1],y+h),V(q[1],y)],uv('white')); face([V(q[2],y),V(q[2],y+h),V(q[3],y+H),V(q[3],y)],uv('white')); 
  }
  block(-10.5,-13.5,-4.5,-5.5,deck,TOP+1.5,'unit','white');
  detail(()=>{for(const [a,b] of [[-3.2,-13],[-3.2,-10.6],[-3.2,-8.2]])block(a,b,a+1.8,b+1.7,deck,deck+1.3,'white','unit');});

  const asset=await pack(k,png);
  const at=y=>outline(y).ring.map(([a,b])=>[fix(a),fix(b)]);
  const step=(d,h)=>({pts:[p1,...[p1,p2].map(p=>[0,1].map(i=>p[i]+(full[i]-p[i])*d)),p2].map(([a,b])=>[fix(a),fix(b)]),low:B-4,h:B+h});
  const coll=[{pts:at(1),low:B-4,h:B+DOOR},{pts:at(5.2),low:B+DOOR+.1,h:B+7},{pts:at(8.4),low:B+7,h:B+10},{pts:at(12),low:B+10,h:B+TOP-.1},
    ...mark.slice(1,-1).map((d,q)=>step(d/high,FLOOR-q*.18))];
  const dark=0x46484c, far=[farBlock([[-HW,-HL],[HW,-HL],[HW,HL],[-HW,HL]].map(plan),B+TOP,dark)];
  return {asset,coll,far};
}
