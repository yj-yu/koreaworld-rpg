// National Aviation Museum of Korea, 177 Haneul-gil, opened in 2020.
// Sources: OpenStreetMap way 264039950 (name, address 177, four floors, a circle
// of 44.4 m radius) and way 1185563283 (the two storey block beside it), the
// architect's notes (round exhibition hall after a jet turbine, square block for
// offices and stores, a roof garden, a hall and an observation deck on the fourth
// floor) and one free photograph from the ring road, north-north-east of it.
// Measured on that photograph with the mapped outlines (about 5 %): rim 19.6 m and
// block 12.2 m above the car park, 108 fins, their lean, the flare of the wall,
// the bands, the place and size of the name.
// Estimates: everything south and west, all of the roof, the glass towards the
// airfield, doors, lit rooms. The museum's mark beside the name is left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,sin,cos,sqrt,hypot,PI}=Math;
const polar=(deg,r)=>[r*sin(deg*PI/180),-r*cos(deg*PI/180)];
const ringOf=(r,n)=>Array.from({length:n},(_,i)=>polar(i*360/n,r).map(fix));
const X=-14959.4, Z=1093.3;
// Corners of the block, local metres. The west and south ends run on into the round hall.
const N=[47.1,-50.6], E=[71.8,-27.5], S=[44.3,-1.7], W=[28.1,-33.9];
const on=([a,b],[c,d],s)=>{const l=hypot(c-a,d-b);return [a+(c-a)*s/l,b+(d-b)*s/l];};
const WI=on(W,N,-7), SI=on(S,E,-6);
const TOP=12.7, ROOF=12.2, FOOT=6, HEAD=18.4, DECK=17.9, CROWN=21.7;
const COUNT=108, LEAN=14.2;

export function place(heightAt) {
  const x=X,z=Z;
  return {
    id:'aviation-museum',name:'국립항공박물관',english:'National Aviation Museum of Korea',gu:'강서구',x,z,h:CROWN,r:78,
    levels3:{foot:FOOT,rim:20.2,top:CROWN,floor:fix(heightAt(x+58,z-41)-heightAt(x,z)+.45)},
    tile:'-30_2',
    // A building that made way for the museum. It stood 40 m further east.
    // Two booths older than the museum, one of them inside the round wall. The map has neither.
    hidden:[{index:263,key:'12de473dd3d96688976f6f382bc634db53f44799ef024a41b53bfb09a563eb62'},{index:264,key:'fd47f93834871abf7ec41dd46735bf4a8b3f209b8c83b5d8262b5ba3b473eec8'}],
    parcels:[{index:266,was:18.5,h:3,tint:[96,100,106],at:[-14922.1,1068.22],
      key:'1424fa575d61cbb391a9ce422583ac021026c2f74a02d550ac2990c751189161',
      pts:ringOf(30,16).map(([a,b])=>[fix(a+x),fix(b+z)])}],
    pins:[{x,z,h:CROWN,name:'국립항공박물관',english:'National Aviation Museum of Korea'}],
  };
}

// Block letters on the 16 unit grid of kit().
const glyphs={
  국:[14,'21 a1 a4/06 c6/66 68/29 a9 ac'],립:[14,'11 71 74 14 17 77/b0 b7/28 2c bc b8/2a ba'],항:[15,'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/57 87 99 8b 5b 49 57'],
  공:[14,'21 a1 a4/63 66/06 c6/57 87 99 8b 5b 49 57'],박:[15,'11 15 65 61/13 63/b0 b6/b3 d3/28 b8 bc'],물:[14,'21 24 a4 a1 21/05 c5/65 67/18 a8 aa 1a 1c ac'],
  관:[15,'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb'],
  N:[11,'1a 11 9a 91'],A:[11,'1a 51 9a/27 77'],T:[11,'11 91/51 5a'],I:[5,'21 2a'],O:[11,'21 71 82 89 7a 2a 19 12 21'],L:[10,'11 1a 9a'],V:[11,'11 5a 91'],
  M:[13,'1a 11 65 b1 ba'],U:[11,'11 18 2a 7a 88 81'],S:[11,'81 21 12 14 25 75 86 89 7a 1a'],E:[10,'91 11 1a 9a/15 75'],F:[10,'1a 11 91/15 75'],K:[11,'11 1a/91 15 9a'],R:[11,'1a 11 71 82 84 75 15/55 9a'],' ':[6,''],
};
const span=text=>[...text].reduce((s,c)=>s+glyphs[c][0],0);

export async function build(site) {
  const k=kit(site,[['fascia',[172,166,158]],['nose',[184,188,193]],['slot',[44,47,52]],['coal',[84,87,93]],['step',[150,148,143]],['sign',[214,216,214],[206,206,196]],['frame',[142,145,149]]],.45,512);
  const {cell,uv,png,strip,face,roof,put,box,detail}=k, {x,z}=site;
  const P=(a,r,y)=>{const [u,v]=polar(a,r);return [x+u,y,z+v];};
  const Q=(a,r)=>{const [u,v]=polar(a,r);return [x+u,z+v];};
  const G=([a,b])=>[x+a,z+b];

  // Fins: aluminium sheets, one joint about every 1.35 m.
  for(let n=0;n<4;n++)cell('fin'+n,n*34,0,32,220,(u,v,i,j)=>{
    const row=floor(j/24), joint=j%24===0;
    const t=[165,165,167].map(c=>c*(joint?.74:.975+.05*hash(row,n+4))*(i<1||i>26?.93:1));
    return pair(t,[5,5,6]);
  });
  // Between the fins: mirror panels that show the ground, dark glass, a little sky.
  for(let n=0;n<3;n++)cell('mirror'+n,136+n*50,0,48,220,(u,v,i,j)=>{
    const row=floor(j/24), h=j%24, pane=floor((i+row*7)/15), q=hash(row*3+n*17,pane);
    const shard=floor((i*.5+h+hash(row,n+pane)*30)/6);
    if(h===0)return pair([70,66,62],[4,4,4]);
    let day;
    if(q>.66)day=mix([64,72,84],[36,42,52],h/24);
    else{day=mix([152,137,116],[122,109,92],h/24*.7+.3*hash(pane,row+n));if(hash(shard+9,row+n*5)>.93)day=[178,173,162];if(hash(shard+5,row+n*5)>.9)day=[84,82,78];}
    return pair(day,q>.66&&hash(row+pane,n+8)>.4?mix([176,160,122],[118,106,82],h/24):[8,9,12]);
  });
  // Clear glass of the exhibition hall, with its floors behind.
  for(let n=0;n<2;n++)cell('clear'+n,288+n*50,0,48,220,(u,v,i,j)=>{
    const slab=[62,132].some(q=>j>=q&&j<q+6);
    if(i===22||j%36===0)return pair([98,104,110],[14,14,14]);
    if(slab)return pair([104,108,110],[60,56,46]);
    const day=mix([76,96,112],[40,50,60],(j%36)/36+.15*hash(floor(i/11),floor(j/36)+n));
    return pair(day,hash(floor(j/36)+n*3,floor(i/22)+2)>.58?mix([176,162,126],[104,94,74],(j%36)/36):[13,14,15]);
  });
  cell('stone',0,224,248,76,(u,v,i,j)=>{ // 11 m by 4.6 m
    const r=floor(j/8), a=i+(r%2)*10+floor(hash(r,2)*8), c=floor(a/21);
    if(j%8===0||a%21===0)return pair([134,114,97],[4,3,3]);
    const t=mix([158,131,108],[182,159,136],hash(c+31,r));
    return pair(t.map(q=>q*(.97+.05*hash(i,j))),[5,4,4]);
  });
  cell('band',0,304,248,20,(u,v,i,j)=>pair([92,95,101].map(c=>c*(i%41===0?.74:.97+.05*hash(floor(i/41),1))*(j<1?1.18:1)),[4,4,5]));
  cell('louvre',0,328,124,40,(u,v,i,j)=>pair(i%40===0?[96,99,104]:j%5<2?[100,103,109]:[54,57,63],[4,4,5]));
  // Office glass behind upright blades: 6 m by 3.3 m.
  for(let n=0;n<2;n++)cell('office'+n,252,224+n*50,124,46,(u,v,i,j)=>{
    const bay=floor(i/20);
    if(i%20===0||j===0||j===30)return pair([84,90,96],[9,9,9]);
    let day=mix([72,86,100],[34,42,52],v); if(hash(bay+n*5,j<30?1:2)>.66)day=mix(day,[136,146,152],.45);
    return pair(day,hash(bay+n*9,5)>.6?mix([188,178,146],[124,114,90],v):[8,10,13]);
  });
  cell('door',380,224,124,60,(u,v,i,j)=>{ // 6 m by 2.9 m, four leaves in the middle
    if(i%20===0||j<1||j===13)return pair([110,116,120],[22,20,16]);
    if(i>40&&i<80&&i%20>13&&i%20<16&&j>26&&j<42)return pair([184,186,186],[70,66,56]);
    return pair(mix([70,84,92],[36,44,50],v),mix([190,178,144],[124,112,86],v));
  });
  cell('sheet',380,288,124,30,(u,v,i,j)=>pair([168,171,172].map(c=>c*(i%20===0?.7:.97+.05*hash(floor(i/20),7))),[5,5,5]));
  cell('strip',128,328,120,40,(u,v,i,j)=>{ // ribbon window, 6 m by 1.4 m
    if(i%19===0||j<2||j>33)return pair([132,136,140],[10,10,10]);
    return pair(mix([80,96,110],[40,50,60],v),hash(floor(i/19),9)>.55?mix([186,176,142],[122,112,88],v):[8,10,13]);
  });
  // Roofs.
  cell('blade',0,372,92,92,(u,v,i,j)=>pair([96,101,108].map(c=>c*(j%22===0?.8:i%29===0?1.16:.97+.05*hash(floor(i/29),floor(j/22)))),[3,3,4]));
  cell('gravel',96,372,60,60,(u,v,i,j)=>pair([128,127,123].map(c=>c*(i%14===0||j%14===0?.88:.95+.08*hash(i,j))),[4,4,4]));
  cell('wood',160,372,60,60,(u,v,i,j)=>pair([128,112,94].map(c=>c*(j%5===0?.7:.94+.1*hash(floor(i/20)+j%3,floor(j/5)))),[5,4,3]));
  cell('garden',224,372,60,60,(u,v,i,j)=>{const g=hash(i>>1,j>>1);return pair(mix([70,82,50],[96,104,64],g),[3,4,2]);});
  cell('hall',288,372,124,60,(u,v,i,j)=>{ // glass wall of the top hall, 6 m by 2.6 m
    if(i%20===0||j<2||j>52)return pair([140,144,148],[14,14,13]);
    return pair(mix([84,104,120],[44,56,66],v),mix([196,184,148],[126,114,88],v));
  });
  cell('oculus',416,372,92,60,(u,v,i,j)=>i%22===0||j%28===0?pair([160,164,168],[20,20,18]):pair(mix([98,124,142],[62,82,98],v),mix([176,166,134],[120,112,90],v)));

  // Ring surface from [r,y] to [R,Y], ground side first. a < A are bearings.
  const sweep=(a,A,[r,y],[R,Y],name,l=0,q=1,b=0,t=1)=>face([P(a,r,y),P(a,R,Y),P(A,R,Y),P(A,r,y)],uv(name,q,l,1-b,1-t));

  // Mean face of the leaning wall and the turn of the fins at a share t of their height.
  const R=t=>39.9+2.9*t+.75*t**6, yAt=t=>FOOT+(HEAD-FOOT)*t, STEP=360/COUNT;
  const rows=[0,.36,.7,.9,1], wide=t=>.41+.36*t;
  const low=a=>{const b=(a%360+360)%360;return b>45&&b<82;};   // stands inside the block
  const open=a=>{const b=(a%360+360)%360;return b>118&&b<232;};  // towards the airfield
  for(let i=0;i<COUNT;i++){
    const c=i*STEP;
    rows.slice(1).forEach((T,q)=>{
      const t=rows[q], [y,Y]=[yAt(t),yAt(T)], b=c-LEAN*t, B=c-LEAN*T;
      if(Y<ROOF&&low(b)&&low(B)&&low(b+STEP)&&low(B-STEP))return;
      // Turbine blade: the leading edge stands further out than the trailing one.
      const [a0,a1]=[b-STEP*wide(t)/2,B-STEP*wide(T)/2], [e0,e1]=[b+STEP*wide(t)/2,B+STEP*wide(T)/2];
      const r=R(t),r1=R(T), In=-.45, p=[P(a0,r+.5,y),P(a1,r1+.5,Y),P(e1,r1+.12,Y),P(e0,r+.12,y)];
      face(p,uv('fin'+i%4,1,0,1-t,1-T));
      face([P(a0,r+In,y),P(a1,r1+In,Y),p[1],p[0]],uv('fin'+i%4,.15,0,1-t,1-T));
      face([p[3],p[2],P(e1,r1+In,Y),P(e0,r+In,y)],uv('fin'+i%4,.15,0,1-t,1-T));
    });
  }

  // One skin of glass and mirror behind them, two fins wide a part.
  for(let i=0;i<COUNT/2;i++){
    const a=i*2*STEP, A=a+2*STEP, m=(a+A)/2, name=open(m)?'clear'+i%2:'mirror'+i%3;
    rows.slice(1).forEach((T,q)=>{
      const t=rows[q]; if(yAt(T)<ROOF&&low(a-2)&&low(A+2))return;
      sweep(a,A,[R(t)-.45,yAt(t)],[R(T)-.45,yAt(T)],name,0,1,t,T);
    });
  }

  // Foot, ledge, rim and parapet, in 60 parts.
  const ledge=[[39.95,4.5],[40.75,4.55],[40.95,5.75],[39.3,6.05]];
  const rim=[[42.9,HEAD-.02],[44.2,HEAD+.12],[44.55,19.35],[44.42,19.85],[44,20.18],[43.3,20.1],[43.2,DECK]];
  const skin=['soffit','fascia','nose','nose','nose','frame'];
  for(let i=0;i<60;i++){
    const a=i*6,A=a+6, s=strip(Q(a,39.95),Q(A,39.95)), l=s.length;
    if(!(a>=48&&A<=84)){
     
      put(s,0,l,.4,4.5,0,'stone',(i%5)*.12,(i%5)*.12+l/11,0,4.1/4.6); s.surface(0,l,-3.2,.4,0,uv('stone',.02,.3,.98,.9));
      if(a===30||a===96){const y=.1;box(s,.45,l-.35,y,y+3.1,0,.1,'slot');put(s,.55,l-.45,y,y+3,.12,'door',.33,.67);}
      ledge.slice(1).forEach((p,q)=>sweep(a,A,ledge[q],p,q===0?'soffit':q===2?'frame':'nose'));
    }
    rim.slice(1).forEach((p,q)=>sweep(a,A,rim[q],p,skin[q]));
    detail(()=>sweep(a,a+.05,[44.22,HEAD+.13],[44.57,19.34],'grey'));
    // Roof: a walk, radial metal blades and, on the airfield side, the deck.
    const deck=a>=150&&a<252;
    face([P(a,43.2,DECK),P(a,39.2,DECK),P(A,39.2,DECK),P(A,43.2,DECK)],uv('gravel'));
    if(deck){
      face([P(a,39.2,DECK),P(a,20,DECK),P(A,20,DECK),P(A,39.2,DECK)],uv('wood'));
      detail(()=>{const e=strip(Q(a,42.9),Q(A,42.9));box(e,0,e.length,20.62,20.68,-.05,.01,'nose');box(e,0,.05,20,20.62,-.05,0,'nose');});
    }else{
      // Tilted like vanes: one edge of each blade is raised.
      const r=38.8,o=22.2,H=DECK+.75,m=a+5.4;
      face([P(a,r,DECK+.1),P(a,o,DECK+.1),P(m,o,H),P(m,r,H)],uv('blade'));
      face([P(m,r,DECK),P(m,r,H),P(m,o,H),P(m,o,DECK)],uv('coal'));
      face([P(a,r,DECK),P(a,r,DECK+.1),P(m,r,H),P(m,r,DECK)],uv('coal'));
      face([P(m,o,DECK),P(m,o,H),P(a,o,DECK+.1),P(a,o,DECK)],uv('coal'));
      face([P(a,39.2,DECK),P(a,20,DECK),P(A,20,DECK),P(A,39.2,DECK)],uv('gravel'));
    }
    if(a===144||a===246){const e=a===144?A:A;const f=[P(e,43.1,DECK),P(e,43.1,DECK+1.1),P(e,20,DECK+1.1),P(e,20,DECK)];face(f,uv('frame'));face([...f].reverse(),uv('frame'));}
  }
  // Hall on the fourth floor, its flat cone and round rooflight.
  for(let i=0;i<30;i++){
    const a=i*12,A=a+12, s=strip(Q(a,19.4),Q(A,19.4));
    put(s,0,s.length,DECK,20.45,0,'hall',(i%3)*.15,(i%3)*.15+.67);
    sweep(a,A,[19.4,20.45],[20.7,20.45],'soffit'); sweep(a,A,[20.7,20.45],[20.7,20.85],'nose');
    sweep(a,A,[20.7,20.85],[8,21.35],'blade',0,.95);
    sweep(a,A,[8,21.35],[8,21.5],'nose');
    face([P(a,8,21.5),P(a,.02,CROWN),P(A,8,21.5)],uv('oculus').slice(0,3));
    detail(()=>{const f=(r,y)=>P(a,r,y),e=.35,h=[P(a-e,20.6,20.86),P(a-e*2.5,8,21.36)];face([f(20.6,21.15),h[0],h[1],f(8,21.65)].reverse(),uv('nose'));face([f(20.6,20.86),f(20.6,21.15),f(8,21.65),f(8,21.36)].reverse(),uv('nose'));});
  }

  // The square block: charcoal metal in bands with dark slots between them.
  const ne=strip(G(N),G(E)), nw=strip(G(WI),G(N)), se=strip(G(E),G(SI)), long=ne.length, F=site.levels3.floor;
  const upper=[[11.62,TOP],[10.32,11.17],[9.19,9.94],[7.95,8.77]];
  const bandRow=(s,l,r,y,Y)=>{
    for(let a=l;a<r-.02;a+=12){const e=min(r,a+12);put(s,a,e,y,Y,0,'band',0,(e-a)/12);}
    s.cap(l,r,Y,-.17,0,uv('coal')); s.cap(l,r,y,0,-.17,uv('slot'));
  };
  for(const [s,lower] of [[ne,false],[nw,true],[se,true]]){
    const l=s.length;
    for(const [y,Y] of upper)bandRow(s,0,l,y,Y);
    s.surface(0,l,lower?.3:7.95,TOP-.1,-.17,uv('slot'));   // one dark sheet behind all bands
    if(lower){
      // The bands run on to the ground. Window strips lie in them.
      const rowsL=[[6.7,7.5],[5.35,6.25],[4.05,4.9]];
      for(const [y,Y] of rowsL)bandRow(s,0,l,y,Y);
      for(let a=0;a<l-.02;a+=6){const e=min(l,a+6);put(s,a,e,.3,3.6,0,'louvre',0,(e-a)/6);}
      s.cap(0,l,3.6,-.16,0,uv('coal')); s.surface(0,l,-3.2,.3,0,uv('slot'));
      const wins=s===nw?[[9,12.6],[14.6,16.4]]:[[4,10],[12,18],[20,26],[28,34]];
      for(const [a,b] of wins){
        const [y,Y]=s===nw?[6.35,7.5]:[5.45,7.35];
        box(s,a,b,y-.08,Y+.08,-.16,.05,'frame'); put(s,a+.08,b-.08,y,Y,.06,'strip',0,(b-a)/6);
      }
      // Store door and a side door.
      const g=s===nw?[[17.5,21.6,3.1,'sheet'],[25,26.4,2.4,'door']]:[[14,20,3.1,'sheet'],[30,31.4,2.4,'door']];
      for(const [a,b,h,n] of g){const y=.35;box(s,a-.12,b+.12,y,y+h+.12,-.1,.06,'slot');put(s,a,b,y,y+h,.08,n,n==='door'?.34:0,n==='door'?.5:.7);}
    }
  }
  {
    // Front to the forecourt: blades and glass set back under the bands.
    const s=ne, l=long, D=-1, a=.9, b=l-2.4, sole=7.95;
    s.cap(0,l,sole,0,D,uv('soffit'));
    for(const [p,q] of [[0,a],[b,l]]){s.surface(p,q,F,sole,p?D:0,uv('coal'));}
    s.end(a,F,sole,0,D,uv('coal')); 
    s.surface(b,l,F,sole,D+.01,uv('slot')); box(s,l-.35,l,F,sole,D,0,'coal');
    s.surface(0,l,-3.2,F,0,uv('step')); s.cap(0,l,F,D,0,uv('step'));
    const n=6, w=(b-a)/n;
    for(let i=0;i<n;i++){
      const p=a+i*w,q=p+w;
      put(s,p,q,4.75,sole,D,'office'+i%2); put(s,p,q,3.55,4.75,D+.05,'sheet');
      put(s,p,q,F,3.55,D,i>=1&&i<=3?'door':'office'+(i+1)%2);
    }
    s.cap(a,b,4.75,D,D+.05,uv('light'));
    // Upright blades, closer and wider here and there.
    const m=30;
    for(let i=0;i<m;i++){
      const c=a+(i+.5)*(b-a)/m+.18*(hash(i,3)-.5), h=.07+.13*(hash(i,6)>.55), door=c>a+w&&c<a+4*w;
      box(s,c-h,c+h,door?3.6:F,sole,D,D+.32+.2*(h>.1),h>.1?'pale':'frame');
    }
    // Thin canopy over the doors, on two slim rods each side, and the steps.
    const [c,d]=[8.6,22.6];
    box(s,c,d,3.55,3.75,D,1.9,'nose'); s.cap(c+.3,d-.3,3.545,1.7,D+.3,uv('light'));
    for(const r of [c+.4,(c+d)/2,d-.4])box(s,r-.05,r+.05,F,3.55,1.6,1.7,'frame');
    for(let i=0;i<3;i++){const y=F-i*.15;box(s,c-1.2-i*.35,d+1.2+i*.35,i===2?-3:y-.16,y,0,2.4+i*.35,'step');}
    detail(()=>{for(const r of [c-.9,d+.9]){box(s,r-.03,r+.03,F+.9,F+.96,.1,2.35,'nose');for(const e of [.15,2.25])box(s,r-.03,r+.03,F,F+.9,e,e+.06,'nose');}});
  }
  // Roof garden behind the parapet.
  const edge=[WI,N,E,SI].map(G);
  for(const s of [ne,nw,se]){const l=s.length;s.cap(0,l,TOP,-.35,0,uv('coal'));}
  for(const [p,q] of [[N,WI],[E,N],[SI,E]]){const s=strip(G(p),G(q));s.surface(0,s.length,ROOF,TOP,.35,uv('coal'));}
  {
    // Roof plan in the frame of the front: s from N towards E, d inwards.
    const at=(s,d,y)=>ne.p(s,y,-d), quad=(s,S1,d,D1,y,name,u=1,v=1)=>face([at(s,d,y),at(s,D1,y),at(S1,D1,y),at(S1,d,y)],uv(name,0,u,v,0));
    roof([WI,N,E,SI,[34,-12],[27,-24]].map(G),ROOF,uv('coal').slice(0,3));
    const tile=(s,S1,d,D1,y,name,m)=>{for(let a=s;a<S1-.05;a+=m)for(let b=d;b<D1-.05;b+=m){const e=min(S1,a+m),f=min(D1,b+m);quad(a,e,b,f,y,name,(e-a)/m,(f-b)/m);}};
    tile(1.2,long-1.2,1.2,14.5,ROOF+.04,'gravel',7);
    tile(17,long-1.2,14.5,31,ROOF+.04,'gravel',7);
    for(const [a,b,c,d] of [[3,13,3,7.5],[16,30,3,6.5],[25,31,10,28],[17.5,22,16,28]]){
      box({extrusion:(l,r,y,Y,p,q,t)=>{const pts=[at(l,c,0),at(r,c,0),at(r,d,0),at(l,d,0)].map(p=>[p[0],p[2]]);pts.forEach((p,i)=>{const s=strip(p,pts[(i+1)%4]);s.surface(0,s.length,y,Y,0,t);});}},a,b,ROOF,ROOF+.4,0,0,'frame');
      tile(a,b,c,d,ROOF+.4,'garden',4);
    }
  }
  {
    // Glazed link from the roof garden into the round hall, flush with the north wall.
    const s=nw, H=TOP+2.7, a=4.2, b=12.2;
    put(s,a,b,TOP,H-.4,-.25,'strip'); box(s,a,b,H-.4,H,-7,.05,'frame'); box(s,a,b,TOP,TOP+.18,-.35,.05,'frame'); box(s,b-.2,b,TOP,H-.4,-.35,.05,'frame');
    s.end(b,ROOF,H-.4,-7,-.25,uv('coal')); s.end(b+.02,TOP+.2,H-.6,-6.6,-.6,uv('strip'));
    const back=strip(s.p(b,0,-7).filter((_,i)=>i!==1),s.p(a,0,-7).filter((_,i)=>i!==1)); back.surface(0,back.length,ROOF,H-.4,0,uv('strip'));
    // Pale edge where the leaning fins meet the wall of the block.
    const cut=y=>{const t=(y-FOOT)/(HEAD-FOOT),q=R(max(0,t))+.62;let v=0;for(let i=0;i<26;i+=.02){const p=s.p(i,0);if(hypot(p[0]-x,p[2]-z)<=q)v=i;}return v;};
    const ys=[4.5,7,9.5,12,H-.05];
    ys.slice(1).forEach((Y,i)=>{const y=ys[i],[l,r]=[cut(y),cut(Y)],w=.42;
      face([s.p(l-w,y,.3),s.p(r-w,Y,.3),s.p(r,Y,.3),s.p(l,y,.3)],uv('frame'));
      face([s.p(l,y,.3),s.p(r,Y,.3),s.p(r,Y,-.2),s.p(l,y,-.2)],uv('frame'));
      face([s.p(l-w,y,-.6),s.p(r-w,Y,-.6),s.p(r-w,Y,.3),s.p(l-w,y,.3)],uv('frame'));});
  }

  // The name on the front, in raised letters.
  const word=(text,size,from,y,d)=>{
    let u=0;
    for(const c of text){
      const [step,lines]=glyphs[c];
      if(lines)for(const l of lines.split('/'))for(const q of signStrips(l,.84))
        face(q.map(([a,b])=>ne.p(from-(u+a)*size,y+(11+b)*size,d)),uv('sign'));
      u+=step;
    }
  };
  const wideK=8.3, left=12.2;
  word('국립항공박물관',wideK/span('국립항공박물관'),left,10.42,.1);
  const en='NATIONAL AVIATION MUSEUM OF KOREA'; word(en,wideK/span(en),left,9.96,.1);

  const asset=await pack(k,png);
  const coll=[
    {pts:ringOf(40.6,30),low:-4,h:DECK},{pts:ringOf(43.9,30),low:15.5,h:20.2},{pts:ringOf(19.4,20),low:14,h:21},
    {pts:[WI,N,E,SI].map(p=>p.map(fix)),low:-4,h:ROOF},
  ];
  const square=(c,turn)=>[-45,45,135,225].map(b=>polar(b+turn,c));
  const far=[farBlock(square(45.6,0),19.6,0x83868a),farBlock(square(45.6,45),19.5,0x83868a),farBlock([W,N,E,[52.7,-10.4]],TOP,0x474b52),farBlock(square(20.5,20),21.1,0x666b72,18)];
  return {asset,coll,far};
}
