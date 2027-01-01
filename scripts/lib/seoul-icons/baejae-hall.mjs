// Baejae Hakdang East Building in Jeong-dong, finished in 1916, now the museum
// of the school.
// Sources: OpenStreetMap (roof outline, dormers, ridge), the Encyclopedia of
// Korean Culture (316.68 m2 a floor) and four photographs, three of the west
// front and one of the street side, from which the heights, windows, dormers,
// chimneys and the portico were measured.
// Estimates: both gable ends and the lit rooms. The carving in the pediment is
// left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor}=Math;
// u runs from the north to the south corner of the west front, v out to the lawn.
const O=[-482.37,267.02], U=[.1757,.9844], V=[-.9844,.1757];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const W=22.6, D=14.25, E=.95, G=44.1;          // walls, eaves, level of the forecourt
const TOP=8.9, EAVE=9.4, PITCH=.48, RUN=D/2+E, RIDGE=EAVE+RUN*PITCH, M=11.4;

export function place(heightAt) {
  const [x,z]=P(W/2,-D/2), g=heightAt(x,z), pin=P(M,-1);
  return {
    id:'baejae-hall',near:700,name:'배재학당역사박물관',english:'Appenzeller Noble Memorial Museum',gu:'중구',x,z,h:fix(G+15.35-g),r:17,
    base:fix(G-g),
    tile:'-1_0',
    // The elevation grid dips by 1.7 m under the north end and humps on the lawn.
    // Photographs show one level forecourt.
    levels:[[-490,260,42.7,43.5],[-480,260,42.4,43.4],[-470,260,42.4,43.4],[-490,270,43.6,44],[-480,270,43.4,44],[-470,270,43.4,43.9],[-500,270,44.9,44.2],[-500,280,45.7,44.4],[-490,280,44.6,44.1],[-480,280,44.4,44.1]],
    parcels:[{index:209,was:7,h:6.5,tint:[112,84,75],at:[-475.1,276.9],
      pts:rect(2,-D+2,W-2,-2).map(p=>p.map(fix)).reverse(),key:'5c6c22c2dcb8174992accd1d00940e85349d5e5e618ee432f2c9444729fe5c5e'}],
    bare:[['-1_0',[209]]],
    pins:[{x:fix(pin[0]),z:fix(pin[1]),h:15,name:'배재학당역사박물관',english:'Appenzeller Noble Memorial Museum'}],
  };
}

const glyphs={
  배:'11 19 69 61/15 65/a1 ab/d0 db/a5 d5',재:'11 71/41 09/41 79/a1 ab/d0 db/a5 d5',학:'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/18 b8 bb',
  당:'71 11 15 75/b0 b6/b3 d3/57 87 99 8b 5b 49 57',역:'31 51 62 64 55 35 24 22 31/b0 b6/82 b2/84 b4/18 b8 bb',사:'41 08/44 79/a1 ab/a5 d5',
  박:'11 15 65 61/13 63/b0 b6/b3 d3/18 b8 bb',물:'31 91 93 33 31/05 c5/65 67/18 a8 aa 1a 1c ac',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
};

export async function build(site) {
  const k=kit(site,[['stone',[168,160,146]],['dim',[112,106,96]],['frame',[138,143,144]],['shade',[97,101,102]],['roofline',[62,56,54]],['jamb',[96,64,55]],
    ['board',[36,33,31]],['letters',[214,210,200],[150,146,136]],['step',[152,146,133]],['brown',[84,56,46]],['copper',[70,58,54]]],.85,512);
  const {cell,uv,png,box,put,detail}=k, {x,z,base:B}=site;
  const m=masonry(k,P,B), {at,dir,side,plane,area,wall,ring,slope,cap,block,turned,line,sheet,flat}=m;

  // Red brick, 3 by 3 m: courses of 7.5 cm, headers now and then, pale lime joints.
  cell('brick',0,0,252,252,(u,v,i,j)=>{
    const row=floor(j/6)%40, shift=row%2?10:0, col=floor((i+shift)/20)%12, half=hash(col,row+90)>.72&&(i+shift)%20===10, joint=j%6===5||(i+shift)%20===0||half;
    const old=hash(col+(half?40:0),row), tone=old>.95?[104,71,62]:mix([131,87,75],[118,79,68],hash(col+31,row));
    return pair(joint?[129,107,97]:tone.map(c=>c*(.95+.07*old+.03*hash(i,j))),[4,3,3]);
  });
  // Grey sashes: two over two panes above and below, inside a broad frame.
  for(let n=0;n<4;n++)cell('sash'+n,254+n*62,0,60,124,(u,v,i,j)=>{
    if(i<5||i>50||j<5||j>113)return pair(i<2||i>53||j<2?[108,113,115]:[140,146,147],[7,8,8]);
    if(j===58||j===59||j===60)return pair(j===60?[88,96,101]:[142,152,158],[8,9,9]);
    if(i===27||i===28||j===31||j===32||j===86||j===87)return pair([128,138,144],[7,8,8]);
    const blind=hash(n,3)>.35?.35+.6*hash(n,6):0;
    let day=mix([82,92,96],[42,48,50],v+.1*hash(i>>3,n)); if(v<blind)day=mix(day,[160,164,160],.6);
    return pair(day,n===2?mix([206,184,136],[134,112,74],v):[8,10,13]);
  });
  // Six small panes of the cellar and the attic, 0.95 by 0.95 m.
  for(let n=0;n<3;n++)cell('low'+n,254+n*62,126,60,60,(u,v,i,j)=>{
    if(i<4||i>51||j<4||j>51)return pair([138,143,144],[7,8,8]);
    if(j===27||j===28)return pair([124,133,139],[7,8,8]);
    if(i===27||i===28||j===15||j===40)return pair([128,138,144],[7,8,8]);
    return pair(mix([76,86,90],[44,50,52],v),n===1?[176,150,102]:[8,10,13]);
  });
  // Round headed window with a fan of glazing bars, 0.8 by 1.3 m.
  cell('round',440,126,60,92,(u,v,i,j)=>{
    const X=(i-27.5)/55*.8, Y=.95-j/87*1.35, r=Math.hypot(X,Math.max(0,Y-.55)), a=Math.atan2(Y-.55,X);
    if(r>.33||j>82)return pair([140,146,147],[7,8,8]);
    if(Y>.55?(Math.abs(r-.16)<.012||r>.16&&Math.abs(((a/Math.PI*4)+.5)%1-.5)<.07):i===27||i===28||j===45||j===64||Math.abs(Y-.55)<.02)return pair([140,150,156],[7,8,8]);
    return pair(mix([66,76,80],[44,50,52],v),[150,130,92]);
  });
  const flecks=(tone,a=.1)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.4*hash(i,j)+.06*hash(i>>3,j>>4))),[4,4,4]);
  cell('granite',254,190,124,124,flecks([166,157,142]));
  // Standing seams every 0.6 m, sheets of different lengths. 3.6 by 4 m.
  cell('metal',0,254,244,120,(u,v,i,j)=>{
    const q=floor(i/40), t=(j+q%3*36)%116;
    return pair([90,83,80].map(c=>c*(i%40<2?.5:i%40===2?1.2:t===0?.78:.95+.07*hash(q,floor((j+q%3*36)/116)))),[3,3,4]);
  });
  cell('slats',254,318,124,60,(u,v,i,j)=>pair([132,138,139].map(c=>c*(j%7===6?.74:.98)),[4,5,5]));
  cell('louvre',254,382,60,60,(u,v,i,j)=>pair([92,60,50].map(c=>c*(i<3||i>52?1:j%5<2?.55:1)),[3,2,2]));
  // Moulded bricks under the string course, 1.2 by 0.2 m.
  cell('teeth',380,222,124,20,(u,v,i,j)=>pair(j<3?[122,78,67]:i%12<6?[126,78,66]:[58,40,36],[3,2,2]));
  cell('soffit2',380,246,124,60,(u,v,i,j)=>pair([176,180,176].map(c=>c*(j%14===0?.84:1)),[5,5,5]));
  // Glazed doors, 1.6 by 2.65 m with the light above.
  cell('door',380,310,90,130,(u,v,i,j)=>{
    const a=i<43?i:85-i, frame=a<3||a>39||j<4||j>122||j>24&&j<31, bar=!frame&&(j>74&&j<77);
    return pair(frame?[133,138,140]:bar?[92,98,100]:mix([56,62,64],[30,33,34],v),frame?[9,9,9]:mix([210,184,136],[132,108,72],v));
  });
  cell('leaf',472,310,38,130,(u,v,i,j)=>{ // open leaf: six panes over a panel
    const pane=i>5&&i<28&&j>8&&j<62&&i!==16&&i!==17&&j%18!==8;
    return pair(pane?[62,68,70]:i>5&&i<28&&j>72&&j<116&&(i===6||i===27||j===73||j===115)?[100,108,114]:[136,142,143],pane?[20,18,15]:[6,7,7]);
  });

  const BRICK=['brick',3,3,.25,.15,4/248], SEAM=['metal',3.6,4], GRAN=['granite',2.4,2.4];
  let seed=0;
  // A sash window that stands back in its opening, over a granite sill.
  const sash=(s,{a,b,f,h,rise,d,face:e})=>{
    const n=['sash0','sash2','sash3','sash1','sash2','sash3'][floor(hash(++seed,7)*6)], mid=(f+h)/2;
    put(s,a,b,B+f,B+h,d,n);
    box(s,a-.13,b+.13,B+f-.17,B+f,-.02,e+.1,'stone');
    detail(()=>{
      // The upper sash stands in front of the lower one.
      s.surface(a+.05,b-.05,B+mid-.03,B+mid+.03,d+.045,uv('frame')); s.cap(a+.05,b-.05,B+mid-.03,d+.045,d,uv('shade'));
      for(const [l,r] of [[a,a+.055],[b-.055,b]]){s.surface(l,r,B+f,B+h-rise,d+.06,uv('frame'));}
      s.end(a+.055,B+f,B+h-rise,d+.06,d,uv('shade')); s.end(b-.055,B+f,B+h-rise,d,d+.06,uv('shade'));
      s.cap(a,b,B+f+.05,d,d+.09,uv('frame')); s.surface(a,b,B+f,B+f+.05,d+.09,uv('frame'));
    });
  };
  const cellar=(s,{a,b,f,h,d,face:e})=>{
    put(s,a,b,B+f,B+h,d,'low'+floor(hash(++seed,5)*3)); box(s,a-.13,b+.13,B+f-.16,B+f,-.02,e+.09,'stone');
  };
  const col=(c,{low=true,one=true,two=true}={})=>[
    ...low?[{c,w:1,f:.38,h:1.32,rise:.05,n:2,q:.2,draw:cellar}]:[],
    ...one?[{c,w:1,f:2.78,h:4.85,rise:.1,q:.22,draw:sash}]:[],
    ...two?[{c,w:1,f:6.48,h:8.48,rise:.1,q:.22,draw:sash}]:[]];
  const south=c=>W-c;                            // from u to metres along the west wall

  // Bands that run round the whole house.
  const bands=(s,l,r,gap)=>{
    s.surface(l,r,B-5,B+.02,0,uv('jamb'));
    for(const [a,b] of gap?[[l,gap[0]],[gap[1],r]]:[[l,r]])box(s,a,b,B+1.62,B+1.86,0,.06,'stone');
    box(s,l,r,B+5.72,B+5.8,0,.17,'dim'); box(s,l,r,B+5.62,B+5.72,0,.12,'jamb');
    for(let a=l;a<r-.01;a+=1.2){const b=Math.min(r,a+1.2);put(s,a,b,B+5.44,B+5.62,.06,'teeth',0,(b-a)/1.2);}
    s.cap(l,r,B+5.44,.06,0,uv('jamb'));
  };

  // West front.
  {
    const s=side(W,0,0,0), L=W, c=south(M);
    const pairs=[1.62,3.1,5.9,7.4,15.4,16.88,19.62,21.05].map(south).flatMap(v=>col(v));
    const round=[-1.5,0,1.5].map(q=>({c:c+q,w:.8,f:6.48,h:7.83,rise:.4,n:8,q:.2,draw:(s,{a,b,f,h,d,c:v})=>{
      put(s,a,b,B+f,B+h,d,'round');
      box(s,a-.13,b+.13,B+f-.16,B+f,-.02,.1,'stone');
      // Hood of granite with a keystone and two short feet.
      ring(s,v,7.43,.56,.72,0,.08,'stone',10);
      for(const e of [-1,1])box(s,v+e*.64-.1,v+e*.64+.1,B+7.3,B+7.43,0,.1,'stone');
      box(s,v-.09,v+.09,B+7.97,B+8.26,0,.13,'stone');
    }}));
    const side2=[-1.5,1.5].map(q=>({c:c+q,w:.82,f:2.2,h:4.1,rise:.08,q:.22,draw:sash}));
    const door={c,w:1.7,f:1.3,h:4.05,q:.3,floor:'stone',draw:(s,{a,b,f,h,d})=>{
      put(s,a,b,B+f,B+h,d,'door');
      detail(()=>{for(const q of [-.1,.1])box(s,c+q-.02,c+q+.02,B+2.1,B+2.75,d,d+.07,'stone');});
      // The old wooden leaves stand open against the wall.
      for(const [l,r] of [[a-.56,a],[b,b+.56]]){put(s,l,r,B+1.34,B+3.55,.17,'leaf'); // clear of the window sills
        s.end(l,B+1.34,B+3.55,.17,.115,uv('shade'));s.end(r,B+1.34,B+3.55,.115,.17,uv('shade'));s.cap(l,r,B+3.55,.115,.17,uv('frame'));
        s.end(l<c?r:l,B+1.34,B+3.55,...(l<c?[0,.115]:[.115,0]),uv('jamb'));}
    }};
    wall(s,0,L,0,TOP,[...pairs,...round,...side2,door],BRICK,'jamb'); bands(s,0,L,[c-3.1,c+3.1]);
    // Foundation stone near the north corner.
    detail(()=>{s.surface(L-1.1,L-.35,B+1.24,B+1.56,.012,uv('stone'));});
  }
  // Street side: five even pairs, a small pediment on brackets over the middle.
  {
    const s=side(0,-D,W,-D), pairs=[2.35,6.75,11.3,15.95,20.3].flatMap(c=>[-.74,.74].flatMap(q=>col(c+q,{low:Math.abs(c-11.3)>1})));
    wall(s,0,W,0,TOP,pairs,BRICK,'jamb'); bands(s,0,W);
    const c=11.3, half=1.62, y=5.02;
    for(const q of [-1.33,-.13,.13,1.33]){box(s,c+q-.1,c+q+.1,B+y-.3,B+y+.02,0,.2,'stone');detail(()=>box(s,c+q-.08,c+q+.08,B+y-.5,B+y-.3,0,.1,'stone'));}
    box(s,c-half,c+half,B+y,B+y+.16,0,.34,'stone');
    sheet(flat(s,.06),[[c-half+.1,y+.16],[c,y+.78],[c+half-.1,y+.16]],...GRAN);
    for(const q of [-1,1]){
      const p=(t,h,d)=>s.p(c+q*t,B+y+.86-t*.42+h,d), out=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);
      plane([p(0,-.14,.34),p(half,-.14,.34),p(half,0,.34),p(0,0,.34)],'stone',out);
      plane([p(0,0,0),p(half,0,0),p(half,0,.36),p(0,0,.36)],'dim'); plane([p(0,-.14,0),p(half,-.14,0),p(half,-.14,.34),p(0,-.14,.34)],'dim',[0,-1,0]);
    }
  }
  // Gable ends. Their windows repeat the pairs of the long sides.
  for(const [s,q] of [[side(0,0,0,-D),-1],[side(W,-D,W,0),1]]){
    const c=[3.4,10.85].flatMap(c=>[-.74,.74].flatMap(e=>col(c+e,{low:q<0?c>5:c<5})));
    wall(s,0,D,0,TOP,c,BRICK,'jamb'); bands(s,0,D);
    const attic=[-.62,.62].map(e=>({c:D/2+e,w:.95,f:9.7,h:11.1,q:.2,draw:(s,o)=>{put(s,o.a,o.b,B+o.f,B+o.h,o.d,'low'+(e<0?0:1));box(s,o.a-.12,o.b+.12,B+o.f-.15,B+o.f,-.02,.1,'stone');}}));
    const y=v=>EAVE-.06+(v+E)*PITCH, a=D/2-1.1, b=D/2+1.1;
    sheet(flat(s),[[0,TOP],[0,y(0)],[a,y(a)],[a,TOP]],...BRICK); sheet(flat(s),[[b,TOP],[b,y(a)],[D,y(0)],[D,TOP]],...BRICK);
    wall(s,a,b,TOP,11.3,attic,BRICK,'jamb'); sheet(flat(s),[[a,11.3],[a,y(a)],[D/2,y(D/2)],[b,y(a)],[b,11.3]],...BRICK);
    // Louvred housing over the cellar stairs.
    const [l,r]=q<0?[-1.55,0]:[W,W+1.55], v0=-4.7, v1=-2.2;
    { const c=[[r,v1],[l,v1],[l,v0],[r,v0]];
      c.forEach((p,i)=>{const t=side(...p,...c[(i+1)%4]);if((i===1&&q>0)||(i===3&&q<0))return;
        for(let a=0;a<t.length-.01;a+=1.25){const e=Math.min(t.length,a+1.25);put(t,a,e,B+.05,B+1.95,0,'louvre',0,(e-a)/1.25);}
        t.surface(0,t.length,B-4,B+.05,0,uv('dim'));});
      const o=q<0?l-.2:r+.2, i=q<0?r:l;
      const f=[at(o,v0-.2,1.9),at(o,v1+.2,1.9),at(i,v1+.2,2.75),at(i,v0-.2,2.75)];
      plane(f,uv('metal',0,.8,.45,0)); plane(f.map(([a,b,c])=>[a,b-.07,c]),'brown',[0,-1,0]);
      for(const v of [v0-.2,v1+.2])plane([at(o,v,1.83),at(o,v,1.9),at(i,v,2.75),at(i,v,1.83)],'brown',dir(0,v>v1?1:-1));
      plane([at(o,v0-.2,1.83),at(o,v1+.2,1.83),at(o,v1+.2,1.9),at(o,v0-.2,1.9)],'brown',dir(q,0)); }
  }

  // Broad gabled roof, the ends cut back a little at the top.
  const J=1.05, jy=RIDGE-J*1.05;                  // small hips of the ends
  const west=side(W+E,E,-E,E), east=side(-E,-D-E,W+E,-D-E), Lr=west.length, jr=(jy-EAVE)/PITCH;
  for(const s of [west,east])slope(s,[[0,0],[0,jr],[J,RUN],[Lr-J,RUN],[Lr,jr],[Lr,0]],EAVE,PITCH,SEAM);
  for(const [u,q] of [[-E,-1],[W+E,1]]){
    const v0=E-jr, v1=-D-E+jr, mid=-D/2, i=u-q*J;
    plane([at(u,v0,jy),at(u,v1,jy),at(i,mid,RIDGE)],uv('metal',.1,.7,.4,0).slice(0,3));
    // Boards along the verge, and the soffit behind them.
    const edge=[[E,EAVE],[v0,jy],[v1,jy],[-D-E,EAVE]];
    for(let n=0;n<3;n++){const [a,h]=edge[n],[b,g]=edge[n+1];
      plane([at(u,a,h-.1),at(u,a,h+.01),at(u,b,g+.01),at(u,b,g-.1)],'copper',dir(q,0)); plane([at(u,a,h-.36),at(u,a,h-.1),at(u,b,g-.1),at(u,b,g-.36)],'frame',dir(q,0));
      const w=q<0?0:W; plane([at(u,a,h-.36),at(u,b,g-.36),at(w,b,g-.36),at(w,a,h-.36)],n===1?'shade':'soffit',[0,-1,0]);}
  }
  for(const s of [west,east]){
    // Gutter, two fasciae and a boarded soffit.
    box(s,-.03,Lr+.03,B+EAVE-.16,B+EAVE+.02,-.1,.1,'copper'); box(s,0,Lr,B+EAVE-.34,B+EAVE-.16,-.1,.02,'frame');
    s.surface(0,Lr,B+TOP+.02,B+EAVE-.34,-.06,uv('shade')); s.cap(0,Lr,B+EAVE-.34,.02,-.06,uv('shade'));
    for(let a=0;a<Lr-.01;a+=4){const b=Math.min(Lr,a+4), c=uv('soffit2');s.cap(a,b,B+TOP+.02,-.06,-E-.02,c);}
    s.end(0,B+TOP+.02,B+EAVE-.16,-.06,-E,uv('frame')); s.end(Lr,B+TOP+.02,B+EAVE-.16,-E,-.06,uv('frame'));
  }
  detail(()=>{cap([-E+J,-D/2,RIDGE],[W+E-J,-D/2,RIDGE],'roofline',.16);
    for(const [u,q] of [[-E,1],[W+E,-1]])for(const v of [E-jr,-D-E+jr])cap([u,v,jy],[u+q*J,-D/2,RIDGE],'roofline',.12);});

  // Three dormers on each long side.
  const dormer=(o,s,c,half,n,apex)=>{ // o: +1 front, -1 street side; c: metres along the eave strip
    const t=2.05, y=EAVE+t*PITCH, y0=y-.02, sill=y+.12, top=11.72, e=11.78, w=half-.45, d=-t, slopeOf=(apex-e-.38)/half;
    const run=h=>(h-EAVE)/PITCH;                  // where the main roof reaches a height
    const p=(m,h,r)=>s.p(c+m,B+h,-r);
    box(s,c-w,c+w,B+y0,B+sill,d-.05,d+.07,'frame');
    // Corner posts and the row of small sashes.
    const step=(2*w-.3)/n;
    for(let i=0;i<n;i++){const a=c-w+.15+i*step;put(s,a+.05,a+step-.05,B+sill,B+top,d-.07,'low'+floor(hash(++seed,9)*3));}
    for(let i=0;i<=n;i++){const a=c-w+.15+i*step;box(s,a-.06,a+.06,B+sill,B+top,d-.08,d+.02,'frame');}
    for(const q of [-1,1])box(s,c+q*w-(q>0?.16:0),c+q*w+(q<0?.16:0),B+y0,B+top,d-.08,d+.05,'frame');
    // Dark metal cheeks that die into the roof.
    for(const q of [-1,1])plane([p(q*w,y0,t),p(q*w,top,t),p(q*w,top,run(top))],uv('metal',.1,.5,.6,.1).slice(0,3),p(q,0,0).map((v,i)=>v-p(0,0,0)[i]));
    // Cornice, returned along the sides.
    const f=t-.45;
    s.surface(c-half,c+half,B+e,B+e+.3,-f,uv('frame')); s.surface(c-half,c+half,B+e+.3,B+e+.38,-f+.05,uv('copper'));
    s.cap(c-half,c+half,B+e+.3,-f+.05,-f,uv('copper')); s.cap(c-half,c+half,B+e,-f,-t-.1,uv('soffit')); s.surface(c-w,c+w,B+top,B+e,-t,uv('shade'));
    for(const q of [-1,1]){
      const out=p(q,0,0).map((v,i)=>v-p(0,0,0)[i]), h=q*half;
      plane([p(h,e,f),p(h,e+.38,f),p(h,e+.38,run(e+.38)),p(h,e,run(e))],'frame',out);
      plane([p(h,e,f),p(q*w,e,f),p(q*w,e,run(e)),p(h,e,run(e))],'shade',[0,-1,0]);
      const H=m=>apex-Math.abs(m)*slopeOf, face1=p(0,0,-1).map((v,i)=>v-p(0,0,0)[i]);
      // Raking boards of the little pediment.
      for(const [lo,hi,g,name] of [[-.2,-.04,0,'frame'],[-.04,.04,.05,'copper']])
        plane([p(0,H(0)+lo,f-g),p(h,H(half)+lo,f-g),p(h,H(half)+hi,f-g),p(0,H(0)+hi,f-g)],name,face1);
      plane([p(0,H(0)-.2,f),p(h,H(half)-.2,f),p(h,H(half)-.2,f+.4),p(0,H(0)-.2,f+.4)],'shade',[0,-1,0]);
      const back=Math.min(run(H(0)+.04),RUN), roofUv=(a,b)=>uv('metal',a,a,b,b)[0];
      plane([p(h*1.02,H(half)+.04,f-.05),p(0,H(0)+.04,f-.05),p(0,H(0)+.04,back),p(h*1.02,H(half)+.04,run(H(half)+.04))],[roofUv(0,1),roofUv(0,.45),roofUv(1,.45),roofUv(.3,1)]);
    }
    const ty=e+.38;
    { const a=[c-half+.1,ty], b=[c,apex-.05], g=[c+half-.1,ty]; k.face([a,b,g].map(([m,h])=>s.p(m,B+h,-f-.32)),[uv('slats',1,1,1,1)[0],uv('slats',.5,.5,0,0)[0],uv('slats',0,0,1,1)[0]]); s.cap(c-half,c+half,B+ty,-f-.34,-f+.05,uv('copper')); }
    void o;
  };
  for(const [c,h,n,a] of [[3.95,2.12,3,13],[M,2.62,4,13.2],[18.85,2.12,3,13]]){dormer(1,west,W+E-c,h,n,a);dormer(-1,east,c+E,h,n,a);}

  // Two chimneys on the ridge, with an open cap of stone.
  for(const c of [8.25,14.45]){
    const h=.66, v=-D/2, q=[[c+h,v+h],[c-h,v+h],[c-h,v-h],[c+h,v-h]];
    q.forEach((p,i)=>{const s=side(...p,...q[(i+1)%4]);area(s,0,2*h,RIDGE-.6,14.75,0,BRICK);box(s,-.05,2*h+.05,B+14.5,B+14.66,0,.05,'jamb');
      s.surface(.1,2*h-.1,B+14.75,B+15.1,-.12,uv('board'));for(const e of [0,h-.09,2*h-.18])box(s,e,e+.18,B+14.75,B+15.1,-.18,0,'stone');});
    plane(q.map(p=>at(...p,14.75)),'dim'); block(c-h-.1,v-h-.1,c+h+.1,v+h+.1,15.1,15.27,'stone',{under:'dim'});
  }

  // Rain pipes at the corners and beside the middle.
  const pipe=(s,g,from=.1)=>detail(()=>{box(s,g-.06,g+.06,B+from,B+TOP-.45,.17,.29,'copper');box(s,g-.11,g+.11,B+TOP-.5,B+TOP-.25,.14,.34,'copper');
    for(const y of [1.2,4.4,7.2])if(y>from)box(s,g-.09,g+.09,B+y,B+y+.05,0,.31,'copper');
    // Swan neck to the gutter.
    const a=(y,d,e)=>s.p(g+e,B+y,d), o=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]), r=s.p(1,0,0).map((v,i)=>v-s.p(0,0,0)[i]), y=TOP-.27, Y=EAVE-.2;
    plane([a(y,.3,-.06),a(y,.3,.06),a(Y,1.02,.06),a(Y,1.02,-.06)],'copper',o.map((v,i)=>i===1?-1:v)); plane([a(y,.16,-.06),a(y,.16,.06),a(Y+.1,.98,.06),a(Y+.1,.98,-.06)],'copper',o.map((v,i)=>i===1?1:-v));
    for(const q of [-1,1])plane([a(y,.16,q*.06),a(y,.3,q*.06),a(Y,1.02,q*.06),a(Y+.1,.98,q*.06)],'copper',r.map(v=>v*q));
    box(s,g-.09,g+.09,B+EAVE-.26,B+EAVE+.02,E+.02,E+.16,'copper');});
  {const s=side(W,0,0,0), t=side(0,-D,W,-D);for(const g of [.12,W-.12])pipe(s,g);pipe(s,south(12.17),6.3);for(const g of [.12,8.9,W-.12])pipe(t,g);}

  // Portico: brick podium, three granite columns on either side.
  {
    const F=1.3, dep=2.6, w=3.08, front=side(M+w,dep,M-w,dep), c=w;
    for(const s of [front,side(M-w,dep,M-w,0),side(M+w,0,M+w,dep)]){
      area(s,0,s.length,.12,F-.18,0,BRICK); s.surface(0,s.length,B-4,B+.12,.03,uv('dim')); s.cap(0,s.length,B+.12,0,.03,uv('stone'));
      box(s,-.04,s.length+.04,B+F-.18,B+F,0,.05,'stone');
    }
    for(let a=-w;a<w-.01;a+=w/2)plane([at(M+a,0,F),at(M+a,dep,F),at(M+a+w/2,dep,F),at(M+a+w/2,0,F)],uv('granite',0,.64,1,0));
    // Columns swell in the middle and stand on square blocks.
    const pr=[[.205,1.98],[.195,2.06],[.166,2.1],[.187,2.7],[.186,3.1],[.143,3.97],[.17,4.0],[.155,4.07],[.21,4.18]];
    for(const q of [-1,1])for(const [u,v] of [[2.78,dep-.29],[2.14,dep-.29],[2.78,dep-1.15]]){
      block(M+q*u-.23,v-.23,M+q*u+.23,v+.23,F,1.9,'stone'); block(M+q*u-.21,v-.21,M+q*u+.21,v+.21,1.9,1.98,'stone');
      turned(M+q*u,v,pr,'granite',12); block(M+q*u-.235,v-.235,M+q*u+.235,v+.235,4.18,4.32,'stone',{under:'dim'});
    }
    // Low stone rails.
    const rail=(u,v,a,b)=>{block(Math.min(u,a),Math.min(v,b),Math.max(u,a),Math.max(v,b),F+.42,F+.53,'stone',{under:'dim'});};
    for(const q of [-1,1]){
      rail(M+q*1.18,dep-.36,M+q*1.91,dep-.22); rail(M+q*2.37,dep-.36,M+q*2.55,dep-.22); rail(M+q*2.71,dep-.92,M+q*2.85,dep-.52); rail(M+q*2.71,0,M+q*2.85,dep-1.38);
      detail(()=>block(M+q*1.55-.05,dep-.34,M+q*1.55+.05,dep-.24,F,F+.42,'stone')); detail(()=>block(M+q*2.78-.05,.6,M+q*2.78+.05,.7,F,F+.42,'stone'));
      // Posts at the head of the steps, chamfered.
      const u=M+q*1.18, v=dep-.02, h=.13; block(u-h,v-h,u+h,v+h,F-.2,F+.6,'stone');
      const c=[[u+h,v+h],[u-h,v+h],[u-h,v-h],[u+h,v-h]], i=c.map(([a,b])=>[u+(a-u)*.55,v+(b-v)*.55]);
      c.forEach((p,n)=>{const g=c[(n+1)%4],j=i[n],l=i[(n+1)%4];plane([at(...p,F+.6),at(...g,F+.6),at(...l,F+.69),at(...j,F+.69)],'stone',dir((p[0]+g[0])/2-u,(p[1]+g[1])/2-v,.1));}); plane(i.map(p=>at(...p,F+.69)),'stone');
    }
    // Six steps between sloping walls that end in a block.
    const n=6, run=.3, r=F/(n+.0);
    for(let i=1;i<n;i++){const y=F-i*r, v=dep+i*run, s=side(M+1.05,v,M-1.05,v);s.surface(0,2.1,B+y-(i===n-1?r+3:r),B+y,0,uv(i%2?'step':'stone'));s.cap(0,2.1,B+y,-run-.02,0,uv('granite',0,.8,.2,.05));}
    { const s=side(M+1.05,dep+.055,M-1.05,dep+.055); s.surface(0,2.1,B+F-r,B+F,0,uv('stone')); s.cap(0,2.1,B+F,-.06,0,uv('stone')); }
    for(const q of [-1,1]){
      const a=M+q*1.05,b=M+q*1.31, f=t=>F-.02-(F-.36)*(t<.12?0:(t-.12)/.88), v=t=>dep+.1+t*1.42;
      const T=[0,.12,1]; for(let i=0;i<2;i++){const [g,h]=[T[i],T[i+1]];
        plane([at(a,v(g),f(g)),at(b,v(g),f(g)),at(b,v(h),f(h)),at(a,v(h),f(h))],'stone');
        for(const [e,d] of [[a,-q],[b,q]])plane([at(e,v(g),-3),at(e,v(g),f(g)),at(e,v(h),f(h)),at(e,v(h),-3)],'step',dir(d,0));}
      block(Math.min(a,b+q*.12),v(1)-.02,Math.max(a,b+q*.12),v(1)+.36,-3,.38,'stone');
    }
    // Beams, ceiling and pediment.
    const y=4.32, Y=4.8, hw=2.98, bd=dep-.03, s=side(M+hw,bd,M-hw,bd), l=side(M-hw,bd,M-hw,0), g=side(M+hw,0,M+hw,bd);
    for(const t of [s,l,g])t.surface(0,t.length,B+y,B+Y,0,uv('soffit2',.02,.1,.12,.05));
    const T=.42;
    side(M-hw+T,bd-T,M+hw-T,bd-T).surface(0,2*(hw-T),B+y,B+Y,0,uv('shade')); side(M-hw+T,0,M-hw+T,bd-T).surface(0,bd-T,B+y,B+Y,0,uv('shade')); side(M+hw-T,bd-T,M+hw-T,0).surface(0,bd-T,B+y,B+Y,0,uv('shade'));
    s.cap(0,2*hw,B+y,0,-T,uv('soffit')); l.cap(T,bd,B+y,0,-T,uv('soffit')); g.cap(0,bd-T,B+y,0,-T,uv('soffit'));
    plane([at(M-hw+T,0,Y-.1),at(M+hw-T,0,Y-.1),at(M+hw-T,bd-T,Y-.1),at(M-hw+T,bd-T,Y-.1)],'soffit2',[0,-1,0]);
    const ov=3.5, fv=dep+.42, y1=4.98, apex=6.5, kk=(apex-y1-.06)/ov;
    const e=side(M+ov,fv,M-ov,fv), el=side(M-ov,fv,M-ov,0), er=side(M+ov,0,M+ov,fv);
    for(const t of [e,el,er]){t.surface(0,t.length,B+Y,B+y1-.05,0,uv('frame'));t.surface(0,t.length,B+y1-.05,B+y1+.03,.03,uv('copper'));t.cap(0,t.length,B+y1-.05,.03,0,uv('copper'));}
    plane([at(M-ov,0,Y),at(M+ov,0,Y),at(M+ov,fv,Y),at(M-ov,fv,Y)],'soffit',[0,-1,0]);
    e.cap(0,2*ov,B+y1+.03,-.46,.03,uv('copper'));
    const pt=(q,t,h,d)=>e.p(ov+q*t,B+apex-t*kk+h,d), out=e.p(0,0,1).map((v,i)=>v-e.p(0,0,0)[i]);
    sheet(flat(e,-.45),[[.2,y1+.03],[ov,apex-.1],[2*ov-.2,y1+.03]],...GRAN);
    // Moulded triangle inside the gable.
    detail(()=>{const a=1.95,h=y1+.3;box(e,ov-a,ov+a,B+h,B+h+.05,-.45,-.4,'stone');box(e,ov-2.35,ov+2.35,B+y1+.16,B+y1+.2,-.45,-.4,'stone');
      for(const q of [-1,1]){const u=(t,g)=>e.p(ov+q*t,B+h+(a-t)*kk*.98+g,-.4);plane([u(0,0),u(a,0),u(a,.06),u(0,.06)],'stone',out);}});
    for(const q of [-1,1]){
      for(const [lo,hi,d,name] of [[-.24,-.05,0,'frame'],[-.05,.05,.05,'copper']])plane([pt(q,0,lo,d),pt(q,ov,lo,d),pt(q,ov,hi,d),pt(q,0,hi,d)],name,out);
      plane([pt(q,0,-.24,0),pt(q,ov,-.24,0),pt(q,ov,-.24,-.45),pt(q,0,-.24,-.45)],'shade',[0,-1,0]);
      const t=(a,b)=>uv('metal',a,a,b,b)[0], o=(u,v,h)=>at(M+q*u,v,h);
      plane([o(ov+.06,fv+.05,apex-(ov+.06)*kk+.05),o(0,fv+.05,apex+.05),o(0,0,apex+.05),o(ov+.06,0,apex-(ov+.06)*kk+.05)],[t(0,1),t(0,.1),t(.84,.1),t(.84,1)]);
    }
    detail(()=>cap([M,0,apex+.05],[M,fv+.05,apex+.05],'copper',.12));
    // Name board that hangs from the beam.
    box(front,c-1.18,c+1.18,B+3.84,B+4.34,-.36,-.28,'board');
    detail(()=>line(front,'배재학당역사박물관',c,.236,.0165,4.23,'letters',-.265,glyphs,.86));
  }

  const asset=await pack(k,png), local=r=>r.map(([a,b])=>[a-x,b-z]);
  const body=(u,v,a,b,h,low=-4.5)=>({pts:local(rect(u,v,a,b)),low:B+low,h:B+h});
  const coll=[body(0,-D,W,0,TOP),body(-E,-D-E,W+E,E,EAVE,TOP),body(-E,-11.8,W+E,-2.4,11.2,EAVE),body(-.2,-9.2,W+.2,-5,12.9,11.2),
    body(-1.55,-4.7,0,-2.2,2.3),body(W,-4.7,W+1.55,-2.2,2.3),
    body(M-3.08,0,M+3.08,2.6,1.3),body(M-1.31,2.6,M+1.31,3.3,.85),body(M-1.31,3.3,M+1.31,4.1,.42),body(M-3.5,0,M+3.5,3,5.4,4.32),
    ...[-1,1].flatMap(q=>[body(M+q*2.46-.6,2.05,M+q*2.46+.6,2.55,4.32),body(M+q*1.55-.4,2.24,M+q*1.55+.4,2.4,1.83)]),
    ...[8.25,14.45].map(c=>body(c-.7,-D/2-.7,c+.7,-D/2+.7,15.27,12))];
  const far=[farBlock(local(rect(0,-D,W,0)),B+EAVE,0x744f45),farBlock(local(rect(0,-11,W,-3.2)),B+12.6,0x5a5452),farBlock(local(rect(7.6,-D/2-.7,15.1,-D/2+.7)),B+14.6,0x6a4c44)];
  return {asset,coll,far};
}
