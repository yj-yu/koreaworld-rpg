// Mapo-gu Office in fine detail. Outlines are mapped, the shape follows nine photographs of the south and
// west sides on Wikimedia Commons (looked at, never copied): white fins before bands of windows, the clear
// glass point, the glass hall, the folded stone frame of the council and the stone wing with its louvres.
// Heights of the low parts, the north wall, planting and lit rooms are estimates. The emblem is left out.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,hypot,cos,sin,PI}=Math;

const dull=c=>pair(c,[5,5,5]);

export async function mapoOffice(site) {
  const k=civicKit(site,[['trim',[168,172,172]],['frame',[132,142,146]],['slat',[190,188,182]],['steel',[150,154,156]],['dim',[70,92,98]],['black',[30,33,36]],
    ['white',[192,192,188]],['fin',[168,166,162]],['name',[36,104,152],[110,206,232]],['louvre',[62,64,66]],['solar',[30,40,56]],['lit',[236,232,214],[240,226,188]]],{glass:0xa8bcc4});
  const {cell,uv,png,strip,roof,face,put,tiled,write,world,detail,pane,beam,box,office,glassy,hedge,drum}=k;
  // Beige granite, 12 m by 5 m, and the red brick of the forecourt, 6 m square.
  cell('stone',252,516,248,104,(u,v,i,j)=>dull([166,158,148].map(c=>c*(i%20.6<.9||j%12.8<.9?.86:.94+.09*hash(floor(i/20.6),floor(j/12.8)+3)))));
  cell('brick',0,608,124,124,(u,v,i,j)=>{const row=floor(j/3),line=j%3<.6||(i+row%2*3)%6<.7;return pair(mix([146,104,90],[120,86,76],hash(floor((i+row%2*3)/6),row)).map(c=>c*(line?.8:1)),[5,4,4]);});
  // White glass panel under each window, 12 m by 1.6 m, and perforated metal of the west end.
  cell('panel',252,624,248,34,(u,v,i,j)=>dull((j<2||i%27.9<1?[112,126,128]:[146,170,166]).map(c=>c*(.96+.06*hash(floor(i/27.9),2)))));
  cell('mesh',128,608,120,120,(u,v,i,j)=>dull(i%20<1||j%20<1?[132,136,138]:i%5>1&&i%5<4&&j%5>1&&j%5<4?[112,118,122]:[166,170,170]));
  const tops=uv('deck').slice(0,3), {ground,deck,top,floors}=site.levels3, H=top-deck, h=H/floors, [A,P,B]=[site.south,site.tip,site.north].map(world);
  const G=(x,z)=>heightAt(x,z)-site.dem, lean=10, back=12, tail=4;   // metres: west end, south and north foot of the point
  const S=strip(P,A), N=strip(B,P), Ls=S.length, Ln=N.length, up=y=>(y-deck)/H;
  // Long walls. from and to give the ends at a height, so the leaning ends stay plane.
  function wall(side,from,to,seed) {
    const quad=(a,b,y,Y,d,name,wide,tall,s0=0)=>{     // from the left end a to the right end b, ends as functions of height
      const q=uv(name), at=(s,e)=>[q[2][0]+(q[0][0]-q[2][0])*min(1,max(0,(s-s0)/wide)),q[0][1]+(q[1][1]-q[0][1])*min(1,(e-y)/tall)];
      face([side.p(a(y),y,d),side.p(a(Y),Y,d),side.p(b(Y),Y,d),side.p(b(y),y,d)],[at(a(y),y),at(a(Y),Y),at(b(Y),Y),at(b(y),y)]);
    };
    for(let j=0;j<floors;j++) {
      const y=deck+j*h, Y=y+h, m=y+h*.36, e=Y-.05, cuts=[], lo=Math.ceil(max(from(y),from(Y))/2.7+.2)*2.7, hi=floor(min(to(y),to(Y))/2.7-.2)*2.7;
      for(let s=lo;s<hi-.1;s+=10.8)cuts.push(s); cuts.push(hi);
      const spans=[[from,()=>lo,lo-12],...cuts.slice(1).map((c,i)=>[()=>cuts[i],()=>c,cuts[i]]),[()=>hi,to,hi]];
      spans.forEach(([a,b,s0],i)=>{ quad(a,b,y,m,0,'panel',12,m-y,s0); quad(a,b,m,Y,-.45,'room'+floor(hash(seed+i,j)*8),12,(Y-m)/.8,s0); });
      side.cap(from(m),to(m),m,-.45,0,uv('trim')); side.cap(from(Y),to(Y),Y,0,-.45,uv('grey'));
      pane([side.p(from(m),m,-.06),side.p(from(Y),Y,-.06),side.p(to(Y),Y,-.06),side.p(to(m),m,-.06)],'glass');
      detail(()=>{
        for(const r of [m,m+.62,e-.08])side.extrusion(from(r)+.05,to(r)-.05,r,r+.07,-.06,.05,uv('frame'));
        for(let s=lo;s<=hi+.1;s+=1.35)side.surface(s-.03,s+.03,m,Y,.03,uv('frame'));
        // A few sashes stand open at the top.
        for(let s=lo;s<hi-1.5;s+=2.7)if(hash(round(s)+seed,j*7)>.93){const c=uv('dim'),q=[side.p(s+.15,m+.7,.5),side.p(s+.15,m+1.7,.06),side.p(s+1.25,m+1.7,.06),side.p(s+1.25,m+.7,.5)];face(q,c);face([...q].reverse(),c);}
      });
    }
  }
  const s0=y=>back*(1-up(y)), s1=y=>Ls-lean*up(y), n0=y=>lean*up(y), n1=y=>Ln-tail*(1-up(y));
  wall(S,s0,s1,1); wall(N,n0,n1,37);
  // Upright fins pass the roof line. Towards the point they end higher and higher.
  const fins=(side,from,to,short)=>{
    for(let s=2.7;s<side.length-1;s+=2.7) {
      let y=deck,Y=top+1.1;
      if(s<from(deck)||s>to(deck)){const over=s<from(deck)?(back-s)/back:(s-to(deck))/tail;y=deck+H*min(1,max(0,over));}
      if(short&&s<29)y=max(y,deck+H*(.97-s/29*.97));
      if(s>to(top)&&side===S)Y=deck+H*(Ls-s)/lean; if(s<from(top)&&side===N)Y=deck+H*s/lean;
      if(Y-y<1.5)continue;
      side.extrusion(s-.17,s+.17,y,Y,.12,.72,uv('fin'));
      detail(()=>{ for(let b=y+.3;b<Y-.4;b+=h)side.extrusion(s-.06,s+.06,b,b+.12,0,.14,uv('steel')); side.extrusion(s-.24,s+.24,y-.1,y+.28,0,.8,uv('steel')); });
    }
  };
  fins(S,s0,s1,true); fins(N,n0,n1,false);
  // Clear triangle of the point: rooms, floors and bars behind one sheet of glass.
  {
    const foot=[N.p(Ln-tail,deck),S.p(back,deck)], tip=S.p(0,top), edge=(i,y)=>foot[i].map((c,a)=>c+(tip[a]-c)*up(y)), inner=(i,y)=>{const p=edge(i,y),c=edge(1-i,y),l=hypot(c[0]-p[0],c[2]-p[2])||1;return [p[0]-.7*(P[0]-B[0])/Ln+(c[0]-p[0])/l*.02,p[1],p[2]-.7*(P[1]-B[1])/Ln+(c[2]-p[2])/l*.02];};
    const wide=hypot(foot[0][0]-foot[1][0],foot[0][2]-foot[1][2]);
    for(let j=0;j<floors;j++) {
      const y=deck+j*h, Y=min(y+h,top-.15), w=1-up(y), W=1-up(Y), q=uv('room'+j%8,0,min(1,wide/12)), u=t=>q[0][0]+(q[2][0]-q[0][0])*t;
      face([inner(0,y),inner(0,Y),inner(1,Y),inner(1,y)],[[u(.5-w/2),q[0][1]],[u(.5-W/2),q[1][1]],[u(.5+W/2),q[1][1]],[u(.5+w/2),q[0][1]]]);
      if(j)beam(edge(0,y),edge(1,y),.14,'trim');
      detail(()=>{ for(const t of [.33,.66]){const r=y+h*t;if(up(r)<.97)beam(edge(0,r),edge(1,r),.05,'frame');} });
    }
    pane([foot[0],tip,foot[1]],'glass');
    detail(()=>{ for(let i=1;i<7;i++){const t=i/7, low=foot[0].map((c,a)=>c+(foot[1][a]-c)*t), end=t<.5?edge(0,deck+H*t*1.9):edge(1,deck+H*(1-t)*1.9);beam(low,end,.05,'frame');} });
    beam(foot[1],tip,.36,'trim'); beam(foot[0],tip,.3,'trim');
  }
  const wb=[N.p(0,deck),N.p(lean,top),S.p(Ls-lean,top),S.p(Ls,deck)], on=(u,v)=>{const lo=wb[3].map((c,i)=>c+(wb[0][i]-c)*u),hi=wb[2].map((c,i)=>c+(wb[1][i]-c)*u);return lo.map((c,i)=>c+(hi[i]-c)*v);};
  for(let q=0;q<4;q++)for(let e=0;e<8;e++)face([on(q/4,e/8),on(q/4,(e+1)/8),on((q+1)/4,(e+1)/8),on((q+1)/4,e/8)],uv('mesh'));
  const plan=([x,,z])=>[x,z], T=[plan(N.p(lean,0)),P,plan(S.p(Ls-lean,0))];
  roof(T,top-.02,tops);
  for(const [a,b] of [[T[0],T[1]],[T[1],T[2]],[T[2],T[0]]]){const s=strip(a,b);s.extrusion(0,s.length,top-.02,top+.45,-.35,.06,uv('trim'));}
  // Solar frames, tilted to the south.
  for(const t of [.25,.45,.62]) {
    const c=T[0].map((v,i)=>(v+T[2][i])/2+(P[i]-(v+T[2][i])/2)*t), d=[(P[0]-B[0])/Ln,(P[1]-B[1])/Ln], at=(a,b)=>[c[0]+d[0]*a-d[1]*b,c[1]+d[1]*a+d[0]*b], q=[[-4,-3],[4,-3],[4,3],[-4,3]].map(p=>at(...p)), Y=[2.6,2.6,1,1].map(v=>top+v);
    const p=q.map((v,i)=>[v[0],Y[i],v[1]]); face([p[3],p[2],p[1],p[0]],uv('solar')); face(p,uv('dark')); p.forEach((v,i)=>{beam([v[0],top,v[2]],v,.12,'steel');beam(v,p[(i+1)%4],.1,'steel');});
    detail(()=>{for(let i=1;i<6;i++)beam(p[0].map((v,a)=>v+(p[1][a]-v)*i/6),p[3].map((v,a)=>v+(p[2][a]-v)*i/6),.04,'frame');});
  }
  { const text='마포구청',K=.17,w=width(text,K),at=(m,y)=>S.p(17+w-m,y,1); write(at,text,K,top-4.6,'name'); detail(()=>{for(const y of [top-3.9,top-2.9])S.extrusion(16.8,17.2+w,y,y+.08,.72,.92,uv('steel'));}); }

  // Foot of the bar and its shadow gap.
  const {hall:hy,council:cy,east:ey,youth:yy}=site.levels3, foot=[B,plan(N.p(Ln-tail,0)),plan(S.p(back,0)),A], each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
  const base=(s)=>s.surface(0,s.length,ground-4,ground-.6,0,uv('concrete'));
  each(foot,(s,i)=>{const l=s.length;base(s);for(let j=0,y=ground-.6,n=4,e=(deck-y)/n;j<n;j++)glassy(s,0,l,y+j*e,e,{seed:i*9+j,rails:2,sash:2,back:1.2,deep:.1});s.cap(0,l,deck,1.2,-.5,uv('soffit'));});
  const low=(q,Y,cap,draw)=>{ each(q,(s,i)=>{base(s);draw(s,i);tiled(s,0,s.length,Y-cap,Y,.35,'stone',12,5);s.cap(0,s.length,Y-cap,.35,-.3,uv('soffit'));s.cap(0,s.length,Y,-.35,.35,uv('trim'));}); roof(q,Y-.5,tops); each([...q].reverse(),s=>s.surface(0,s.length,Y-.5,Y,.35,uv('grey'))); };
  const [hall,council,east,youth]=[site.hall,site.council,site.east,site.youth].map(q=>q.map(world));
  // Glass hall: tall sheets and a sloping glass edge under the roof.
  each(hall,(s,i)=>{
    const l=s.length,y=ground-.6,n=3,e=(hy-2.2-y)/n; base(s);
    for(let j=0;j<n;j++)glassy(s,0,l,y+j*e,e,{seed:i*5+j,rails:3,sash:2.1,back:1.6,room:j?'room':'lobby',deep:.12});
    const q=[s.p(0,hy-2.2,0),s.p(0,hy,-2.6),s.p(l,hy,-2.6),s.p(l,hy-2.2,0)]; face(q.map(([x,Y,z])=>[x,Y-.12,z]),uv('room6',1,0,.5,0)); pane(q,'glass');
    detail(()=>{const m=round(l/2.1);for(let a=0;a<=m;a++)beam(s.p(l*a/m,hy-2.2,.05),s.p(l*a/m,hy+.05,-2.6),.07,'trim');}); beam(s.p(0,hy,-2.6),s.p(l,hy,-2.6),.2,'trim');
  });
  roof(hall,hy-.02,tops);
  // Entrance: a white canopy on two broad stone piers, glass doors behind.
  {
    const s=strip(hall[3],hall[4]),m=s.length,a=m*.22,b=m*.74,y=G(...plan(s.p(m/2,0,3)))+.08;
    s.extrusion(a,b,y+4.1,y+5.6,.1,3.6,uv('white'),uv('white'),uv('soffit')); s.surface(a+.3,b-.3,y+4.05,y+4.12,2.4,uv('lit'));
    for(const t of [a+1.4,b-1.4])s.extrusion(t-.45,t+.45,y-1,y+4.1,2,2.9,uv('stone',0,.08,.4,0));
    for(let t=a+3;t<b-2.5;t+=1.2)s.extrusion(t-.05,t+.05,y,y+2.7,.2,.5,uv('steel')); s.extrusion(a+3,b-2.5,y+2.7,y+2.95,.2,.6,uv('steel'));
    s.surface(a+3,b-2.5,y,y+2.7,.18,uv('lobby',.9,.1,1,.35));
  }
  // Council wing: bands of glass and white panels under a folded stone frame.
  low(council,cy,2.4,(s,i)=>{
    const l=s.length,y=ground-.6,n=3,e=(cy-2.4-y)/n;
    if(i<2){tiled(s,0,l,y,cy-2.4,0,'stone',12,5);return;}
    const leg=i===4?1.6:0; for(let j=0;j<n;j++)office(s,0,l-leg,y+j*e,e,{band:1.25,skin:'panel',slats:0,seed:i*7+j,sash:1.9});
    if(leg)s.extrusion(l-leg,l,y,cy-2.4,-.4,.35,uv('stone',0,.13,1,0));
  });
  // Stone wing: a deep opening filled with dark louvres and three upright slots.
  low(east,ey,1.1,(s,i)=>{
    const l=s.length,y=ground-.6,Y=ey-1.1;
    if(i!==3){tiled(s,0,l,y,Y,0,'stone',12,5);if(i===4)for(let j=0;j<2;j++)glassy(s,1.5,l-1.5,y+1+j*4,4,{seed:j+3,rails:2,back:-.05});return;}
    const a=l*.36,b=l-2,p=y+4.6,q=Y-.9;
    tiled(s,0,a,y,Y,0,'stone',12,5); tiled(s,b,l,y,Y,0,'stone',12,5); tiled(s,a,b,y,p,0,'stone',12,5); tiled(s,a,b,q,Y,0,'stone',12,5);
    s.surface(a,b,p,q,-1.4,uv('black')); s.cap(a,b,p,-1.4,0,uv('trim')); s.cap(a,b,q,0,-1.4,uv('soffit')); s.end(a,p,q,0,-1.4,uv('grey')); s.end(b,p,q,-1.4,0,uv('grey'));
    detail(()=>{for(let r=p+.1;r<q-.1;r+=.32)s.extrusion(a,b,r,r+.1,-1.3,-1.05,uv('louvre'));});
    for(const t of [2.4,4,5.6]){put(s,t,t+.6,p+.6,q,.03,'room1',.1,.2);s.extrusion(t-.06,t,p+.6,q,0,.1,uv('trim'));s.extrusion(t+.6,t+.66,p+.6,q,0,.1,uv('trim'));pane([s.p(t,p+.6,.06),s.p(t,q,.06),s.p(t+.6,q,.06),s.p(t+.6,p+.6,.06)],'glass');}
  });
  low(youth,yy,1.2,(s,i)=>{const l=s.length,y=ground-.6,n=4,e=(yy-1.2-y)/n;for(let j=0;j<n;j++)office(s,0,l,y+j*e,e,{band:1.2,skin:'panel',slats:0,seed:i*3+j+50,sash:1.9});});

  // Forecourt: red brick on the lie of the ground, planters of chrysanthemums, flags and a guide stone.
  const yard=site.yard.map(world), inYard=(a,b)=>{let hit=false;for(let i=0,j=yard.length-1;i<yard.length;j=i++){const [c,d]=yard[i],[e,f]=yard[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
  const step=10/3, at=(x,z)=>[x,G(x,z)+.05,z], r3=v=>round(v*1e3)/1e3;
  for(let i=floor(min(...yard.map(p=>p[0]))/10)*3;i*step<max(...yard.map(p=>p[0]));i++)for(let j=floor(min(...yard.map(p=>p[1]))/10)*3;j*step<max(...yard.map(p=>p[1]));j++) {
    const x=r3(i*step),z=r3(j*step),X=r3((i+1)*step),Z=r3((j+1)*step); if(![[x,z],[X,z],[x,Z],[X,Z]].every(p=>inYard(...p)))continue;
    const c=uv('brick',0,.55,.55,0),p=at(x,z),q=at(X,z),r=at(x,Z),s=at(X,Z); face([p,r,q],[c[1],c[0],c[2]]); face([q,r,s],[c[2],c[0],c[3]]);
  }
  const square=(x,z,w,d,t=0)=>[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>[x+(a*cos(t)-b*sin(t))/2,z+(a*sin(t)+b*cos(t))/2]);
  site.pots.map(world).forEach(([x,z],i)=>{const y=G(x,z),q=square(x,z,1.7,1.1,.35);box(q,y-.2,y+.75,'batten','leaves');hedge(square(x,z,1.6,1,.35),y+.72,.5,i+2,i%3?'flowers':'leaves');});
  site.flags.map(world).forEach(([x,z],i)=>{const y=G(x,z);drum(x,z,y-.2,y+10,.07,.045,'trim','',6);drum(x,z,y-.2,y+.4,.28,.24,'steel','steel',8);const Y=y+8.3,f=[[0,0],[.55,.16],[1.1,-.04],[1.7,.12]],c=uv(['white','name','white'][i]);for(let q=0;q<3;q++){const [a,b]=[f[q],f[q+1]],v=[[x+a[0],Y,z+a[1]],[x+a[0],Y+1.15,z+a[1]],[x+b[0],Y+1.1,z+b[1]],[x+b[0],Y-.05,z+b[1]]];face(v,c);face([...v].reverse(),c);}});
  {const [x,z]=world(site.stone),y=G(x,z),q=square(x,z,1.3,.3,.42);box(q,y-.3,y+2.7,'slat');const s=strip(q[2],q[3]),t='마포구청',K=.02;write((m,Y)=>s.p(s.length/2+width(t,K)/2-m,Y,.02),t,K,y+1.7,'ink');}
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=ground-4;
  return {asset,coll:[{pts:site.bar,low:under,h:top},{pts:site.hall,low:under,h:hy},{pts:site.council,low:under,h:cy},{pts:site.east,low:under,h:ey},{pts:site.youth,low:under,h:yy}]};
}
