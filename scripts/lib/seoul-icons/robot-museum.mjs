// Seoul Robot and AI Museum in Chang-dong, opened in 2024.
// Sources: the OpenStreetMap lot, three photographs from the far side of the
// Jungnangcheon that show the egg with its net of dark joints, two close
// photographs of the arch and of the glass beside it, and published notes: 22 m
// high (competition design), four storeys, more than 3,300 curved white metal
// panels, a glass strip round the ground floor, a gate of glass fibre concrete.
// Estimates: the long side of the egg (only its short side is seen), which way
// the gate looks (the street in the south), which joints are missing, the back
// wall, the planting and the lit rooms.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,abs,min,max,sin,cos,tan,sqrt,hypot,round,PI}=Math, RAD=PI/180;
// Middle of the egg, level of the forecourt, half axes in metres.
const AT=[6304,-9878.5], GROUND=27.1, A=25.5, C=20.5, MID=10.5, UP=11.5, DOWN=13;
// The long axis follows the street. V points to it.
const U=[.972,-.234], V=[.234,.972];
const plan=([a,b])=>[U[0]*a+V[0]*b,U[1]*a+V[1]*b];
const oval=(k,n,from=0)=>Array.from({length:n},(_,i)=>{const t=from+i*2*PI/n;return plan([A*k*cos(t),C*k*sin(t)]).map(fix);});

export function place(heightAt) {
  const [x,z]=AT, base=fix(GROUND-heightAt(x,z));
  return {
    id:'robot-museum',name:'서울로봇인공지능과학관',english:'Seoul Robot & AI Museum',gu:'도봉구',x,z,h:fix(base+MID+UP),r:33,
    levels3:{base},
    // Mounds of the elevation grid in the flat forecourt, left from the years of building.
    levels:[[6280,-9860,29.7,27],[6280,-9850,27.8,26.8],[6290,-9860,29.2,27],[6290,-9850,27,26.9],[6300,-9860,28.7,27]],
    tile:'12_-20',
    // The old lot carries a baked facade record, so it is retired whole. The model collides by itself.
    hidden:[{index:140,key:'13b86dbc8b44a50dcf872cf2dee658e9c59a43a79e013bfd94be967a3176d886'}],
    pins:[{x,z,h:22,name:'서울로봇인공지능과학관',english:'Seoul Robot & AI Museum'}],
  };
}

const glyphs={
  서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',로:'21 a1 a4 24 27 a7/67 6a/0a ca',
  봇:'21 25 a5 a1/23 a3/65 67/07 c7/68 2c/68 ac',인:'31 51 62 64 55 35 24 22 31/b0 b7/28 2b bb',공:'21 a1 a4/63 66/06 c6/57 87 99 8b 5b 49 57',
  지:'11 81/41 43 0a/43 8a/c0 cb',능:'21 25 a5/07 c7/57 87 99 8b 5b 49 57',과:'11 71 74/43 48/08 88/b0 bb/b5 d5',
  학:'21 61/03 83/34 54 65 56 36 25 34/b0 b6/b3 d3/18 b8 bb',관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};
// Free-standing letters as convex plates, nine units high: [width, plates].
const bar=(x,y,X,Y)=>[[x,y],[x,Y],[X,Y],[X,y]];
const plates={
  R:[7.6,[bar(0,0,2,9),bar(2,7.2,4.4,9),bar(2,3.3,4.4,5),[[4.4,5],[4.4,7.2],[6.5,7.4],[6.5,4.8]],[[4.4,7.2],[4.4,9],[5.4,9],[6.5,7.4]],[[4.4,3.3],[4.4,5],[6.5,4.8],[5.4,3.3]],[[2.5,3.3],[4.7,3.3],[6.8,0],[4.5,0]]]],
  A:[8,[[[0,0],[2.6,9],[3.6,9],[3.6,5.6],[2.1,0]],[[3.6,5.6],[3.6,9],[4.6,9],[7.2,0],[5.1,0]],bar(2,1.9,5.2,3.5)]],
  I:[2.9,[bar(0,0,2,9)]],
  M:[8.4,[bar(0,0,2,9),bar(6.4,0,8.4,9),[[2,5.6],[2,9],[4.2,4.6],[4.2,1.8]],[[4.2,1.8],[4.2,4.6],[6.4,9],[6.4,5.6]]]],
};

export async function build(site) {
  const k=kit(site,[['joint',[46,49,55]],['sign',[226,228,230],[235,240,250]],['cut',[96,96,98]],['kerb',[150,148,143]],['rail',[150,154,158]],['bar',[52,58,72]],['letter',[206,205,198],[70,68,62]],['lip',[176,173,167],[96,82,56]]],.4,512);
  const {cell,uv,png,strip,face,put,detail}=k, {x,z}=site, B=site.levels3.base;
  const W=(a,y,b)=>{const [e,s]=plan([a,b]);return [x+e,B+y,z+s];};

  // One panel of about 1.2 m. The four bits say which sides lie on a wide joint.
  const skin=(name,i,bits,tone=1)=>cell(name,(i%8)*60,floor(i/8)*60,60,60,(u,v,p,q)=>{
    const d=[bits&1?p:99,bits&2?55-p:99,bits&4?q:99,bits&8?55-q:99], wide=5;
    const near=min(...d), h=min(d[0],d[1]), w=min(d[2],d[3]);
    // Black fill where two wide joints meet: the panels have round corners.
    const corner=h<17&&w<17&&hypot(17-h,17-w)>12;
    if(near<wide||corner)return pair([46,49,55],[3,3,4]);
    if(p<1||q<1||p>54||q>54)return pair([122,127,132],[4,5,6]);
    return pair([199,203,207].map(c=>c*tone*(.985+.02*hash(p>>3,q>>3))),[7,8,10]);
  });
  for(let i=0;i<16;i++)skin('p'+i,i,i);
  skin('q1',16,0,.965); skin('q2',17,0,1.025); skin('q3',18,0,.985);
  cell('vent',180,120,60,60,(u,v,p,q)=>pair(p<3||q<3||p>52||q>52?[150,155,160]:q%6<2?[112,116,122]:[62,66,72],[4,5,6]));
  // Glass of the ground floor: one leaning bay of 2.4 m by 3.5 m, five rooms.
  for(let n=0;n<5;n++)cell('glass'+n,n*76,184,76,112,(u,v,p,q)=>{
    if(p<5)return pair([40,43,48],[6,6,6]);
    if(q>103)return pair([78,82,88],[8,8,8]);
    let day=mix([70,86,96],[38,48,54],v), night=mix([206,206,198],[92,92,86],v);
    if(q<24){day=mix(day,[176,184,186],.45);night=[222,220,208];if((p+q*2+n*20)%60<5&&q>8)night=[250,248,238];}       // pale ceiling
    if(q>=24&&n===1&&p>20&&p<34){day=mix(day,[170,174,174],.5);night=[176,176,170];}  // column
    if(q>30&&n===2){day=mix(day,[130,132,130],.4);night=[142,140,132];}               // inner wall
    if(q>66&&n===3&&p>24&&p<60){day=mix(day,[24,28,32],.6);night=[44,44,44];}         // counter
    if(n===4)night=[14,18,22];
    if(hash(n,p>>3)>.8)day=mix(day,[150,168,176],.25);
    return pair(day,night);
  });
  // Dark metal wall of the back, 2.4 m.
  cell('back',380,184,76,112,(u,v,p,q)=>pair([92,96,102].map(c=>c*(p%36<1||q%36<1?.7:.96+.06*hash(p>>4,q>>4))),[4,4,5]));
  cell('grille',456,120,56,80,(u,v,p,q)=>pair(p<2||p>49||q<2?[86,90,96]:q%5<2?[104,108,114]:[36,39,44],[4,4,5]));
  // Front of the gate, 10.6 m by 3.9 m: doors under a dark transom.
  cell('entry',0,300,260,100,(u,v,p,q)=>{
    const m=abs(u-.5)*10.6, y=3.9*(1-v);
    if(y>2.75&&y<2.9||y<.06)return pair([58,62,68],[10,10,10]);
    const s=m%1.18; if(s<.07||m<.03)return pair([58,62,68],[10,10,10]);
    if(m<1.18&&s>.12&&s<.2&&y>.8&&y<2)return pair([196,200,202],[230,232,236]);  // handles
    const lit=y>2.9?[120,112,90]:mix([232,214,172],[120,108,84],v);
    return pair(mix([64,78,86],[32,40,46],v),lit);
  });
  // Concrete panels of the gate.
  cell('gfrc',264,300,124,124,(u,v,p,q)=>{
    if(p<2)return pair([104,102,99],[8,8,8]);
    return pair([166,163,157].map(c=>c*(.96+.05*hash(p>>4,q>>4)+.03*hash(p,q))),[13,12,11]);
  });
  cell('arch',392,300,120,60,(u,v,p,q)=>pair(p<2||q<2?[120,112,98]:[184,174,155],p<2||q<2?[90,70,40]:mix([238,196,124],[150,112,62],v)));
  cell('bush',392,364,120,60,(u,v,p,q)=>{const h=hash(p,q),g=hash(p>>2,(q>>2)+7), c=mix([66,78,46],[96,60,50],g>.55?.25+.75*h:.2*h);return pair(c.map(w=>w*(.72+.5*hash(p>>1,(q>>1)+3))),[5,6,4]);});
  cell('mat',0,404,120,60,(u,v,p,q)=>pair([150,148,143].map(c=>c*(p%29<1||q%27<1?.86:.96+.06*hash(p>>2,q>>2))),[8,8,8]));

  // Any quad with its texture, turned so that it looks away from "from".
  const quad=(pts,t,from)=>{
    const [a,b,c]=pts, n=[0,1,2].map(i=>{const [p,q]=[(i+1)%3,(i+2)%3];return (b[p]-a[p])*(c[q]-a[q])-(b[q]-a[q])*(c[p]-a[p]);});
    const s=n.reduce((r,v,i)=>r+v*(a[i]-from[i]),0);
    s<0?face([...pts].reverse(),[...t].reverse()):face(pts,t);
  };
  const heart=W(0,MID,0);

  // The shell is a cube blown up to an egg: no poles, and three joints meet at its corners.
  const N=7, SUB=4, ROWS=[45,21.5,-2,-27.5];
  const egg=([a,h,b])=>{const l=hypot(a,h,b);return [A*a/l,MID+(h>0?UP:DOWN)*h/l,C*b/l];};
  const side=(f,p,t)=>{ // side f, angle across, angle up
    const turn=f*PI/2, q=t<0?[cos(p),tan(t),sin(p)]:[1,tan(t),tan(p)];
    return egg([q[0]*cos(turn)-q[2]*sin(turn),q[1],q[0]*sin(turn)+q[2]*cos(turn)]);
  };
  const top=(s,t)=>egg([tan(s),1,tan(t)]);
  const open=new Set(['t3_1_6','t3_2_9','t4_3_1','t4_3_9']);
  const edge=(p,q)=>{const m=p.map((v,i)=>(v+q[i])/2);
    // Joints that end at one of the eight corners are always there.
    const near=[p,q].some(([a,h,b])=>abs(h-MID)>6&&abs(abs(a)/A-.577)<.03&&abs(abs(b)/C-.577)<.03);
    return near||hash(round(m[0]*2)+91,round(m[2]*2)+round(m[1]*3)*57)>.24;};
  const patch=(fn,us,vs,name)=>{
    for(let i=0;i<us.length-1;i++)for(let j=0;j<vs.length-1;j++){
      const [a,b,c,d]=[fn(us[i],vs[j]),fn(us[i+1],vs[j]),fn(us[i+1],vs[j+1]),fn(us[i],vs[j+1])];
      const e={l:edge(a,d),r:edge(b,c),t:edge(a,b),b:edge(d,c)};
      for(let p=0;p<SUB;p++)for(let q=0;q<SUB;q++){
        const g=(m,n)=>W(...fn(us[i]+(us[i+1]-us[i])*m/SUB,vs[j]+(vs[j+1]-vs[j])*n/SUB));
        const bits=(p===0&&e.l?1:0)|(p===SUB-1&&e.r?2:0)|(q===0&&e.t?4:0)|(q===SUB-1&&e.b?8:0);
        const r=hash(i*4+p+j*31,q+name.charCodeAt(1)*7+j), key=`${name}${i}_${j}_${q*4+p}`;
        const u=uv(open.has(key)||name==='s0'&&(key==='s01_0_6'||key==='s02_1_6')?'vent':bits?'p'+bits:r>.75?'q1':r>.5?'q2':r>.25?'q3':'p0');
        quad([g(p,q+1),g(p,q),g(p+1,q),g(p+1,q+1)],u,heart);
      }
    }
  };
  const across=Array.from({length:N+1},(_,i)=>(-45+90*i/N)*RAD);
  patch(top,across,across,'t');
  for(let f=0;f<4;f++)patch((p,t)=>side(f,p,t),across,ROWS.map(v=>v*RAD),'s'+f);

  // Ground floor: a black band under the shell, then leaning glass; a dark wall in the north.
  const RIM=cos(-27.5*RAD), RIMY=MID+DOWN*sin(-27.5*RAD), HEAD=3.6;
  const wide=y=>y>=RIMY?cos(Math.asin((y-MID)/DOWN)):y>HEAD?.845+(RIM-.845)*(y-HEAD)/(RIMY-HEAD):.8+.045*max(0,y)/HEAD;
  const ring=(t,s,y,m=0)=>{ // angle, share of the egg, height, metres further out
    const p=[A*s*cos(t),C*s*sin(t)], n=[cos(t)/A,sin(t)/C], l=hypot(...n); return W(p[0]+n[0]/l*m,y,p[1]+n[1]/l*m);};
  const START=-45*RAD, seg=2*PI/56;
  for(let i=0;i<56;i++){
    const a=START+i*seg,b=a+seg, deg=((a+seg/2)/RAD+360)%360, back=deg>205&&deg<340;
    // Twice as many steps above, one for each panel of the shell.
    for(const [c,d] of [[a,a+seg/2],[a+seg/2,b]])quad([ring(c,.845,HEAD-.05),ring(c,RIM,RIMY),ring(d,RIM,RIMY),ring(d,.845,HEAD-.05)],uv('joint'),W(0,9,0));
    const name=back?(i%5===2?'grille':'back'):'glass'+(i%3===1&&hash(i,8)>.4?1:floor(hash(i,3)*5));
    quad([ring(a,.8,0),ring(a,.845,HEAD),ring(b,.845,HEAD),ring(b,.8,0)],uv(name),W(0,1,0));
    quad([ring(a,.8,-3.4,.12),ring(a,.8,.12,.12),ring(b,.8,.12,.12),ring(b,.8,-3.4,.12)],uv('kerb'),W(0,-1,0));
    quad([ring(a,.8,.12,.12),ring(a,.8,.12,-.1),ring(b,.8,.12,-.1),ring(b,.8,.12,.12)],uv('kerb'),W(0,-9,0));
    if(!back)detail(()=>{ // mullion stands out of the glass
      const h=.05/19, p=[a-h,a+h];
      for(const [m,n] of [[[p[0],.12],[p[1],.12]],[[p[0],0],[p[0],.12]],[[p[1],.12],[p[1],0]]])
        face([ring(n[0],.8,.1,n[1]),ring(n[0],.845,HEAD,n[1]),ring(m[0],.845,HEAD,m[1]),ring(m[0],.8,.1,m[1])],uv('joint'));
    });
  }
  // Shrubs in front of the glass, on both sides of the gate.
  const GATE=105*RAD, REACH=38*RAD;
  const bed=(from,to,n)=>{
    for(let i=0;i<n;i++){
      const a=from+(to-from)*i/n,b=from+(to-from)*(i+1)/n, prof=t=>[[.3,.5+.3*hash(round(t*40),1)],[1.2,.55+.4*hash(round(t*40),2)],[2.1,.3+.25*hash(round(t*40),3)],[2.5,-1.5]];
      const lo=prof(a),hi=prof(b); lo.slice(1).forEach(([m,y],q)=>{const [M,Y]=lo[q],[n0,z0]=hi[q+1],[N0,Z0]=hi[q];
        quad([ring(a,.8,y,m),ring(a,.8,Y,M),ring(b,.8,Z0,N0),ring(b,.8,z0,n0)],uv('bush',i%2*.5,i%2*.5+.5,q===2?1:.5,q===2?0:0),W(0,-20,0));});
      for(const [e,t] of [[a,i===0],[b,i===n-1]])if(t)quad([ring(e,.8,-1,.1),ring(e,.8,.62,.3),ring(e,.8,.6,2),ring(e,.8,-1,2.5)],uv('bush'),ring((a+b)/2,.8,0,1));
    }
  };
  bed(GATE+REACH+.03,196*RAD,18); bed(-14*RAD,GATE-REACH-.03,26);

  // The gate flows out of the wall: a hood over the doors, aprons down to the ground.
  const DOOR=.4, SIDE=12, LEN=(t=>C*.82*t)(REACH)*1.13;
  const steps=[]; for(let i=0;i<=SIDE;i++)steps.push(-1+(1-DOOR)*i/SIDE); for(let i=1;i<=16;i++)steps.push(DOOR*sin((-90+180*i/16)*RAD)); for(let i=1;i<=SIDE;i++)steps.push(DOOR+(1-DOOR)*i/SIDE);
  const upper=u=>5.35*(1-abs(u)**1.7)-.12, reach=u=>4.9*(1-abs(u)**2.2)+.1;
  const arch=u=>abs(u)<DOOR?-.35+4.15*sqrt(1-(u/DOOR)**2):-.35;
  const hood=(u,v)=>{
    const t=GATE+u*REACH, y0=upper(u), y1=arch(u), y=y0+(y1-y0)*v-.55*sin(PI*v)*(1-abs(u))*min(1,(y0-y1)/3), m=reach(u)*v;
    return ring(t,wide(y0)*(1-v)+.8*v,y,m+.06+.9*(wide(y0)-.8)*20*v*(1-v));
  };
  const under=ring(GATE,.8,-30,0);
  for(let i=0;i<steps.length-1;i++){
    const a=steps[i],b=steps[i+1], n=8, flank=i<SIDE||i>=SIDE+16, w=flank?i%3/3:(i-SIDE)%4*.25, W2=flank?1/3:.25;
    for(let q=0;q<n;q++)quad([hood(a,(q+1)/n),hood(a,q/n),hood(b,q/n),hood(b,(q+1)/n)],uv('gfrc',w,w+W2,(q+1)/n,q/n),under);
    if(flank)continue;
    // Edge of the arch and the lit soffit back to the doors.
    const e=(u,v,d)=>{const t=GATE+u*REACH, y=arch(u);return ring(t,.8,max(-.35,y-.28*d)-v*.12*max(0,y),reach(u)*(1-v)+.06-.05*d);};
    const out=(u)=>hood(u,1), mid=ring(GATE,.8,.5,3);
    const inside=(pts,t)=>{ // looks towards the middle of the arch
      const [p,q,r]=pts, nrm=[0,1,2].map(i=>{const [c,d]=[(i+1)%3,(i+2)%3];return (q[c]-p[c])*(r[d]-p[d])-(q[d]-p[d])*(r[c]-p[c]);});
      const s=nrm.reduce((v,c,i)=>v+c*(mid[i]-p[i]),0); s<0?face([...pts].reverse(),[...t].reverse()):face(pts,t);};
    const far2=ring(GATE,.8,2,0);
    if(hypot(...out(a).map((v,i)=>v-e(a,0,1)[i]))>.05&&hypot(...out(b).map((v,i)=>v-e(b,0,1)[i]))>.05)quad([e(a,0,1),out(a),out(b),e(b,0,1)],uv('lip'),far2);
    inside([e(a,1,1),e(a,0,1),e(b,0,1),e(b,1,1)],uv('arch',w*2%1,w*2%1+.5));
    // Doors, cut by the arch.
    const back=u=>GATE+u*REACH, ya=e(a,1,1)[1]-B, yb=e(b,1,1)[1]-B, at=(u,y)=>{const [o,,p]=uv('entry');return [p[0]+(o[0]-p[0])*(.5+u/DOOR/2),o[1]+(p[1]-o[1])*max(0,y)/3.9];};
    if(ya>-.3&&yb>-.3)quad([ring(back(a),.8,-.4,1.05),ring(back(a),.8,ya+.05,1.05),ring(back(b),.8,yb+.05,1.05),ring(back(b),.8,-.4,1.05)],[at(a,0),at(a,ya),at(b,yb),at(b,0)],ring(GATE,.8,1,-9));
  }
  // Paving of the porch.
  for(let i=0;i<8;i++){const a=-DOOR+DOOR*i/4,b=a+DOOR/4,T=u=>GATE+u*REACH;
    quad([ring(T(a),.8,.05,6.4),ring(T(a),.8,.05,.1),ring(T(b),.8,.05,.1),ring(T(b),.8,.05,6.4)],uv('mat',i%2*.5,i%2*.5+.5),under);
    quad([ring(T(a),.8,-1.5,6.4),ring(T(a),.8,.05,6.4),ring(T(b),.8,.05,6.4),ring(T(b),.8,-1.5,6.4)],uv('kerb'),ring(GATE,.8,-1,0));}

  // Lit name standing on the hood, 11 letters on a flat curve.
  const size=.066, pitch=.86, name=[...'서울로봇인공지능과학관'];
  name.forEach((c,q)=>{
    const s=(q-(name.length-1)/2)*pitch, p=u=>hood(u,.42);
    // As seen from outside the letters run from west to east, against the angle.
    const L=p(-(s-pitch/2)/LEN),R=p(-(s+pitch/2)/LEN), D=hypot(...R.map((v,i)=>v-L[i])), d=R.map((v,i)=>(v-L[i])/D);
    // The letters turn with the curve and stand at right angles to it.
    const l=hypot(d[0],d[2]), rise=[-d[0]*d[1]/l,l,-d[2]*d[1]/l], out=[-d[2]/l,0,d[0]/l], M=L.map((v,i)=>(v+R[i])/2);
    for(const [deep,ink,b] of [[-.1,'joint',.9],[0,'sign',.78]])for(const line of glyphs[c].split('/'))for(const f of signStrips(line,b))
      face(f.map(([a,h])=>{const m=(a-6.8)*size,t=.12+(11+h)*size;return M.map((v,i)=>v+d[i]*m+rise[i]*t+out[i]*deep);}),uv(ink));
  });
  // Free-standing letters on the lawn west of the gate.
  {
    const [cx,,cz]=ring(158*RAD,.8,0,4.6), yaw=-28*RAD, X=[cos(yaw),-sin(yaw)], F=[-X[1],X[0]], g=.155, T=.42;
    const P=(m,y,d)=>[cx+X[0]*m+F[0]*d,B+y,cz+X[1]*m+F[1]*d];
    let m=-2.05; const solid=(l,r,y,Y,d,D,c)=>{
      const q=[[l,d],[r,d],[r,D],[l,D]].map(([a,b])=>{const v=P(a,0,b);return [v[0],v[2]];}), S=q.map((p,i)=>strip(p,q[(i+1)%4]));
      S.forEach(s=>s.surface(0,s.length,B+y,B+Y,0,uv(c))); face([q[0],q[3],q[2],q[1]].map(([a,b])=>[a,B+Y,b]),uv(c));};
    solid(-2.3,2.3,-1.2,.42,-.3,.3,'bar');
    for(const c of 'RAIM'){
      const [w,list]=plates[c], key=(p,q)=>[p,q].map(v=>v.join()).sort().join('|'), seen=new Map();
      for(const f of list)f.forEach((p,i)=>{const n=key(p,f[(i+1)%f.length]);seen.set(n,(seen.get(n)??0)+1);});
      for(const f of list){
        const at=(p,d)=>P(m+p[0]*g,.42+p[1]*g,d), mid=[0,1].map(i=>f.reduce((v,p)=>v+p[i],0)/f.length);
        for(let i=1;i<f.length-1;i+=2){
          const q=[f[0],f[i],f[i+1],f[i+2]].filter(Boolean), t=n=>uv(n).slice(0,q.length);
          quad(q.map(p=>at(p,T/2)),t('letter'),at(mid,-9)); quad(q.map(p=>at(p,-T/2)),t('cut'),at(mid,9));
        }
        f.forEach((p,i)=>{const q=f[(i+1)%f.length];if(seen.get(key(p,q))<2)quad([at(p,T/2),at(p,-T/2),at(q,-T/2),at(q,T/2)],uv('kerb'),at(mid,0));});
      }
      m+=w*g;
    }
  }
  // Rail round the hatch on the crown.
  detail(()=>{
    const q=[[-2,-1.2],[2,-1.2],[2,1.2],[-2,1.2]].map(([a,b])=>{const v=W(a+3,0,b);return [v[0],v[2]];});
    q.forEach((p,i)=>{const s=strip(p,q[(i+1)%4]);for(const y of [.35,.75])for(const [d,D] of [[0,.04]])s.extrusion(0,s.length,B+21.85+y,B+21.9+y,d,D,uv('rail'));s.extrusion(-.03,.03,B+21.7,B+22.62,0,.05,uv('rail'));});
  });

  const asset=await pack(k,png);
  const flank=(from,to)=>{const n=4,T=i=>GATE+(from+(to-from)*i/n)*REACH, L=p=>[fix(p[0]-x),fix(p[2]-z)];
    return [...Array.from({length:n+1},(_,i)=>L(ring(T(i),.8,0,reach(from+(to-from)*i/n)*.8))),...Array.from({length:n+1},(_,i)=>L(ring(T(n-i),.79,0)))];};
  const coll=[{pts:oval(.83,28),low:B-4,h:B+4.6},{pts:oval(.97,28),low:B+4.6,h:B+15.6},{pts:oval(.8,24),low:B+14,h:B+17.4},{pts:oval(.6,20),low:B+16,h:B+19.6},{pts:oval(.35,16),low:B+18,h:B+21.3},
    {pts:flank(.42,.95),low:B-4,h:B+2.4},{pts:flank(-.95,-.42),low:B-4,h:B+2.4}];
  const box=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]].map(plan), white=0xaeb3b8;
  const far=[farBlock(box(23.5,12.5),B+16,white),farBlock(box(16,18.5),B+16,white),farBlock(box(15.5,12),B+20.6,white)];
  return {asset,coll,far};
}
