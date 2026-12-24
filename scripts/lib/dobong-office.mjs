// Dobong-gu Office in fine detail. The outline is mapped, the tower is placed by its roof on open satellite
// imagery (10 m pixels), and the shape follows one photograph of the west side on Wikimedia Commons (looked at,
// never copied): stone tower with paired windows and glass corners, the open frame at its head, the council wing
// with its long terrace opening and dark slatted hall, the round glass hall and the porch between them.
// Heights of the low parts, the north, east and south walls, planting and lit rooms are estimates. No emblem.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair, width } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';
import { heightAt } from '../bake-props.mjs';

const {floor,round,min,max,cos,sin,PI,hypot}=Math;
const dull=c=>pair(c,[5,5,5]);

export async function dobongOffice(site) {
  const k=civicKit(site,[['trim',[180,174,170]],['frame',[120,132,140]],['slat',[104,108,114]],['steel',[158,162,164]],['black',[32,34,38]],['zinc',[74,78,84]],
    ['white',[228,226,222]],['name',[40,92,150],[96,170,236]],['board',[196,206,196],[90,100,88]],['lit',[236,232,214],[240,226,188]]],{glass:0x93aebc});
  const {cell,uv,png,strip,roof,face,put,tiled,write,world,detail,pane,beam,box,office,glassy,hedge,drum}=k;
  // Rosy grey granite, 12 m by 5 m, and dark slats, 12 m by 6 m.
  cell('stone',252,516,248,104,(u,v,i,j)=>dull([178,167,161].map(c=>c*(i%20.6<.9||j%13<.9?.87:.95+.08*hash(floor(i/20.6),floor(j/13)+3)))));
  cell('dark slats',0,608,248,124,(u,v,i,j)=>dull((j%7<2?[52,56,62]:mix([88,92,98],[102,106,112],hash(floor(i/62),floor(j/7)))).map(c=>c*(i%62<1?.8:1))));
  const {ground,wing,mid,south,drum:round0,tower,crown,top,rows}=site.levels3, G=(x,z)=>heightAt(x,z)-site.dem;
  const each=(q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i)), tops=uv('deck').slice(0,3), foot=ground-.6;
  const stone=(s,l,r,y,Y,d=0)=>{if(r-l>.02&&Y-y>.02)tiled(s,l,r,y,Y,d,'stone',12,5);};
  // Stone wall from l to r with one row of openings between p and q, rooms or shade behind them.
  function pierced(s,l,r,y,Y,p,q,holes,{back=.4,seed=0,room='room',bars=2,rail=.72,glass=true}={}) {
    stone(s,l,r,y,p); stone(s,l,r,q,Y);
    let a=l; for(const [b,c] of holes){stone(s,a,b,p,q);a=c;} stone(s,a,r,p,q);
    if(!holes.length)return;
    const lo=holes[0][0],hi=holes.at(-1)[1];
    for(let b=lo,i=0;b<hi-.02;b+=12,i++)put(s,b,min(hi,b+12),p,q,-back,room==='room'?'room'+floor(hash(seed+i,floor(p)+7)*8):room,0,(min(hi,b+12)-b)/12,.06,.8);
    if(glass)pane([s.p(lo,p,-.2),s.p(lo,q,-.2),s.p(hi,q,-.2),s.p(hi,p,-.2)],'glass');
    detail(()=>holes.forEach(([b,c])=>{                // sills above eye level are never seen
      if(p<ground+12)s.cap(b,c,p,-back,0,uv('trim')); s.cap(b,c,q,0,-back,uv('grey')); s.end(b,p,q,0,-back,uv('grey')); s.end(c,p,q,-back,0,uv('grey'));
      for(let i=1;i<bars;i++){const m=b+(c-b)*i/bars;s.surface(m-.04,m+.04,p,q,-.14,uv('frame'));}
      if(rail)s.surface(b,c,p+(q-p)*rail-.035,p+(q-p)*rail+.035,-.14,uv('frame'));
    }));
  }
  const rim=(q,Y,h=.9)=>{each(q,s=>{s.extrusion(0,s.length,Y-h,Y,-.35,.12,uv('trim'));});roof(q,Y-.4,tops);}, base=s=>s.surface(0,s.length,ground-4,foot,0,uv('concrete'));

  // ---- tower -----------------------------------------------------------------------------------------------------
  const T=site.tower.map(world), h=(crown-tower)/rows;
  each(T,(s,i)=>{
    const l=s.length, g=3.2, c=i%2?1.2:g, m=round((l-c-g)/2.75), w=(l-c-g)/m;
    stone(s,0,l,ground-4,tower);
    for(let j=0;j<rows;j++) {
      const y=tower+j*h;
      pierced(s,c,l-g,y,y+h,y+.95,y+3.3,Array.from({length:m},(_,a)=>[c+a*w+.42,c+(a+1)*w-.42]),{back:.38,seed:i*31+j*3,rail:i<2?0:.72});
      for(const [a,b] of [[0,c],[l-g,l]]) {     // glass corners with a pale band at every floor
        put(s,a,b,y,y+.95,-.04,'concrete',0,.4,0,.4); put(s,a,b,y+.95,y+h,-.5,'room'+floor(hash(i*5+j,a)*8),0,(b-a)/12,.05,.85); s.cap(a,b,y+.95,-.5,-.04,uv('trim'));
        pane([s.p(a,y+.95,-.06),s.p(a,y+h,-.06),s.p(b,y+h,-.06),s.p(b,y+.95,-.06)],'glass');
        detail(()=>{s.extrusion(a,b,y+.9,y+1.02,-.06,.06,uv('trim'));s.surface(a,b,y+2.6,y+2.66,0,uv('frame'));{const e=(a+b)/2;s.surface(e-.03,e+.03,y+.95,y+h,0,uv('frame'));}});
      }
    }
    // Tall floor under the frame: columns before glass, then the parapet with the name.
    glassy(s,0,l,crown,3.4,{seed:i+60,rails:2,sash:2.7,back:1.1,deep:.05}); s.cap(0,l,crown+3.4,.02,-1.1,uv('soffit'));
    for(let a=c;a<=l-g+.1;a+=w*2)s.extrusion(a-.3,a+.3,crown,crown+3.4,0,.22,uv('trim'));
    stone(s,0,l,crown+3.4,top); s.cap(0,l,top,-.4,0,uv('trim')); detail(()=>s.extrusion(0,l,crown-.18,crown+.05,0,.16,uv('trim')));
    if(!site.frame.includes(i))return;
    // Open frame that stands out from the head on the west and south sides.
    const y=crown+3.1, D=3.6, L=l+D;
    for(const [d,e,t] of [[D-.55,D,.75],[D/2-.12,D/2+.12,.3],[0,.4,.45]])s.extrusion(-.2,d?L:l,y,y+t,d,e,uv('trim'));
    for(let a=.4,n=0;a<l+.1;a+=w,n++) {
      s.extrusion(a-.15,a+.15,y+.08,y+.55,.4,D-.55,uv('trim'));
      if(n%2===0){beam(s.p(a,y-3.2,.1),s.p(a,y+.1,D-.7),.2,'trim');}
    }
  });
  roof(T,top-1,tops); each([...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('grey')));
  { const q=site.plant.map(world);each(q,s=>{stone(s,0,s.length,top-1,top+3.2);});roof(q,top+3.2,tops);
    const c=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2];beam([c[0],top+3.2,c[1]],[c[0],top+11,c[1]],.16,'steel');detail(()=>{for(const y of [5,7,9])beam([c[0]-1,top+y,c[1]],[c[0]+1,top+y,c[1]],.08,'steel');}); }
  { const text='도봉구청',K=.27,s=strip(T[3],T[0]);write((m,y)=>s.p(s.length/2+width(text,K)/2-m,y,.14),text,K,top-4,'name'); }

  // ---- council wing ------------------------------------------------------------------------------------------------
  const [W,M,B]=[site.wing,site.mid,site.southBody].map(q=>q.map(world)), a0=ground, y1=ground+4.9, y2=ground+8.2, y3=ground+11.4;
  each(W,(s,i)=>{
    const l=s.length, end=i===2?l-8:l; s.surface(0,l,ground-4,a0,0,uv('concrete'));
    const wide=i===3?[[2,9.5],[12,19.5]]:Array.from({length:floor((l-4)/7.2)},(_,n)=>[2.4+n*7.2,6.8+n*7.2]);
    pierced(s,0,l,a0,y1,a0+.1,a0+4,wide,{back:1.6,seed:i*7,room:'lobby',bars:3,rail:.66});
    const small=[]; for(let a=i===2?l-26:3;a<l-3;a+=4)small.push([a,a+1.5]);
    pierced(s,0,l,y1,y2,y1+.6,y1+2.8,small,{seed:i*7+1});
    if(i!==2){ pierced(s,0,l,y2,wing-1.2,y2+.6,y2+2.8,i===3?[]:Array.from({length:floor((l-4)/4)},(_,n)=>[3+n*4,5.4+n*4]),{seed:i*7+2}); }
    else {
      stone(s,end,l,y2,wing-1.2);
      // Long ribbon of glass that stands a little out of the wall.
      s.extrusion(0,end,y2,y2+.45,-.1,.55,uv('trim')); s.extrusion(0,end,y3-.35,y3,-.1,.55,uv('trim')); s.end(end,y2+.45,y3-.35,-.1,.55,uv('trim'));
      glassy(s,0,end,y2+.45,y3-y2-.8,{seed:9,rails:2,sash:1.35,back:.6,deep:.1});
      // Terrace under the roof beam: posts, a glass wall at the back, a rail and planting.
      const Y=wing-1.2,D=-3.2; s.cap(0,end,y3,D,.55,uv('deck')); s.cap(0,end,Y,0,D,uv('soffit')); s.end(end,y3,Y,0,D,uv('trim')); s.end(0,y3,Y,D,0,uv('trim'));
      put(s,0,end,y3,Y,D,'room4',0,3.4); for(let a=1;a<end;a+=6)s.extrusion(a-.35,a+.35,y3,Y,-.8,-.1,uv('trim'));
      detail(()=>{for(const r of [.45,.95])s.extrusion(0,end,y3+r,y3+r+.05,-.06,0,uv('steel'));for(let a=0;a<end;a+=12)put(s,a,min(end,a+12),y3,y3+.7,-1.3,'leaves');});
    }
    stone(s,0,l,wing-1.2,wing,.1); s.cap(0,l,wing,-.4,.1,uv('trim')); s.cap(0,l,wing-1.2,.1,0,uv('soffit'));
  });
  roof(W,wing-.4,tops);
  { const s=strip(W[2],W[3]),t='도봉구의회',K=.062;write((m,y)=>s.p(s.length-29+width(t,K)-m,y,.08),t,K,y1-.75,'black'); }
  // Dark slatted hall behind the corner of the wing. Its walls lean out, with a strip of glass under a thin roof.
  { const q=site.slats.map(world), c=[(q[0][0]+q[2][0])/2,(q[0][1]+q[2][1])/2], out=(p,t)=>p.map((v,i)=>v+(v-c[i])*t), y=ground+9, Y=wing+3.6, up=(p,h)=>[p[0],h,p[1]];
    q.forEach((p,i)=>{ const n=q[(i+1)%4],a=out(p,-.02),b=out(n,-.02),A=out(p,.1),B2=out(n,.1);
      for(const [t,T0] of [[0,.5],[.5,1]]){const at=(e,f,v)=>e.map((w,j)=>w+(f[j]-w)*v),r=y+(Y-y)*t,R2=y+(Y-y)*T0;face([up(at(a,A,t),r),up(at(a,A,T0),R2),up(at(b,B2,T0),R2),up(at(b,B2,t),r)],uv('dark slats'));}
      detail(()=>{for(let j=1;j<18;j++){const t=j/18,at=(e,f)=>e.map((w,m)=>w+(f[m]-w)*t),h0=y+(Y-y)*t,v=strip(at(a,A),at(b,B2));v.surface(0,v.length,h0,h0+.16,.14,uv('slat'));v.cap(0,v.length,h0,.14,0,uv('black'));v.cap(0,v.length,h0+.16,0,.14,uv('slat'));}});
      const s=strip(A,B2);glassy(s,0,s.length,Y,1,{seed:i,rails:1,sash:2.4,back:.5});s.extrusion(-.5,s.length+.5,Y+1,Y+1.35,-.5,.5,uv('zinc')); });
    roof(q.map(p=>out(p,.1)),Y+1.34,uv('zinc').slice(0,3)); }

  // ---- lower bodies: bands of stone and glass, a full glass wall behind the porch -------------------------------------
  const bands=(q,Y,glass)=>{ each(q,(s,i)=>{const l=s.length,n=3,e=(Y-.9-foot)/n;base(s);for(let j=0;j<n;j++)if(glass===i)glassy(s,0,l,foot+j*e,e,{seed:j+i*4,rails:3,sash:1.9,back:1.4,room:j?'room':'lobby'});else office(s,0,l,foot+j*e,e,{band:2.1,skin:'stone',slats:0,seed:i*3+j,sash:1.7});}); rim(q,Y); };
  bands(M,mid,7); bands(B,south,-1);
  // ---- round hall: tall glass, a dark clerestory set back, and a broad flat ring ---------------------------------------
  const R=site.drum.map(world), rc=site.drum.reduce((a,p)=>[a[0]+p[0]/site.drum.length,a[1]+p[1]/site.drum.length],[0,0]), C=world(rc), Rin=R.map(p=>[p[0]+(C[0]-p[0])*.09,p[1]+(C[1]-p[1])*.09]);
  each(R,(s,i)=>{const l=s.length,n=3,e=(round0-3.4-foot)/n;base(s);for(let j=0;j<n;j++)glassy(s,0,l,foot+j*e,e,{seed:i*3+j,rails:3,sash:2.2,back:.9,room:j?'room':'lobby',deep:.14});s.extrusion(0,l,round0-3.4,round0-3,-1.4,.2,uv('trim'));});
  each(Rin,s=>{put(s,0,s.length,round0-3,round0-1.5,0,'room7',0,.36,.1,.7);detail(()=>{for(const a of [.02,.5])s.surface(s.length*a,s.length*a+.12,round0-3,round0-1.5,.06,uv('steel'));});});
  each(R,s=>{s.extrusion(-.3,s.length+.3,round0-1.5,round0-.2,-1.5,1.5,uv('zinc'),uv('zinc'),uv('soffit'));}); roof(R,round0-.2,uv('zinc').slice(0,3));

  // ---- porch -----------------------------------------------------------------------------------------------------------
  { const q=site.porch.map(world),y=G(...q[0]);
    each(q,s=>{s.extrusion(0,s.length,y+5.6,y+7.4,-.4,.12,uv('trim'));s.surface(.8,s.length-.8,y+5.85,y+7.15,.16,uv('board'));}); roof(q,y+7.3,tops); face(q.map(([x,z])=>[x,y+5.7,z]),uv('soffit'));
    const w=strip(q[3],q[0]),t='도봉구청',K=.078;write((m,h2)=>w.p(w.length/2+width(t,K)/2-m,h2,.2),t,K,y+5.75,'name');
    const pts=[]; for(let i=0;i<4;i++){const [a,b]=[q[i],q[(i+1)%4]];pts.push(a);if(i%2)pts.push([a[0]+(b[0]-a[0])*.36,a[1]+(b[1]-a[1])*.36],[a[0]+(b[0]-a[0])*.64,a[1]+(b[1]-a[1])*.64]);}
    for(const [x,z] of pts){const p=[[-.42,-.42],[.42,-.42],[.42,.42],[-.42,.42]].map(([a,b])=>[x+a,z+b]);box(p,y-1.5,y+5.7,'trim');detail(()=>each(p,s=>s.extrusion(-.08,s.length+.08,y,y+.8,0,.08,uv('stone',0,.06,.2,0))));}
    { const s=strip(M[7],M[0]),m=s.length-33,e=G(...s.p(m,0,2).filter((_,i)=>i!==1))+.05;for(let i=0;i<=6;i++)s.extrusion(m-5+i*1.7-.05,m-5+i*1.7+.05,e,e+2.8,.2,.5,uv('steel'));s.extrusion(m-5.1,m+5.3,e+2.8,e+3.1,.2,1.6,uv('steel'));put(s,m-5,m+5.2,e,e+2.8,.19,'lobby',0,.85,.3,1); }
  }

  // ---- forecourt: granite on the lie of the ground, bowls, stone posts, flags, two rings and a carved rock ------------------
  const yard=site.yard.map(world), inYard=(a,b)=>{let hit=false;for(let i=0,j=yard.length-1;i<yard.length;j=i++){const [c,d]=yard[i],[e,f]=yard[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
  const step=10/3,r3=v=>round(v*1e3)/1e3,at=(x,z)=>[x,G(x,z)+.05,z],xs=yard.map(p=>p[0]),zs=yard.map(p=>p[1]);
  for(let i=floor(min(...xs)/10)*3;i*step<max(...xs);i++)for(let j=floor(min(...zs)/10)*3;j*step<max(...zs);j++) {
    const x=r3(i*step),z=r3(j*step),X=r3((i+1)*step),Z=r3((j+1)*step);if(![[x,z],[X,z],[x,Z],[X,Z]].every(p=>inYard(...p)))continue;
    const c=uv('granite',0,.55,.55,0),p=at(x,z),q=at(X,z),r=at(x,Z),s=at(X,Z);face([p,r,q],[c[1],c[0],c[2]]);face([q,r,s],[c[2],c[0],c[3]]);
  }
  const spot=(p,fn)=>{const [x,z]=world(p);fn(x,z,G(x,z));};
  site.bowls.forEach(p=>spot(p,(x,z,y)=>{drum(x,z,y-.1,y+.6,.35,.75,'batten','',10);drum(x,z,y+.6,y+1,.7,.3,'flowers','flowers',10);}));
  site.posts.forEach(p=>spot(p,(x,z,y)=>box([[-.25,-.25],[.25,-.25],[.25,.25],[-.25,.25]].map(([a,b])=>[x+a,z+b]),y-.2,y+.75,'concrete')));
  site.flags.forEach((p,i)=>spot(p,(x,z,y)=>{drum(x,z,y-.2,y+9,.06,.04,'trim','',6);drum(x,z,y-.2,y+.4,.25,.2,'steel','steel',8);const Y=y+7.5,f=[[0,0],[.55,.16],[1.1,-.04],[1.6,.12]],c=uv(['white','name','white','board'][i]);for(let q=0;q<3;q++){const [a,b]=[f[q],f[q+1]],v=[[x+a[0],Y,z+a[1]],[x+a[0],Y+1.1,z+a[1]],[x+b[0],Y+1.05,z+b[1]],[x+b[0],Y-.05,z+b[1]]];face(v,c);face([...v].reverse(),c);}}));
  const ring=(x,z,y,R1,R0,w,t,name)=>{const n=20,p=(i,q,d)=>{const f=2*PI*i/n,a=q*cos(f);return [x+a*cos(t)-d*sin(t),y+R1+q*sin(f),z+a*sin(t)+d*cos(t)];},c=uv(name,.1,.3,.3,.1);for(let i=0;i<n;i++){face([p(i,R0,w),p(i,R1,w),p(i+1,R1,w),p(i+1,R0,w)].reverse(),c);face([p(i,R0,-w),p(i,R1,-w),p(i+1,R1,-w),p(i+1,R0,-w)],c);face([p(i,R1,-w),p(i,R1,w),p(i+1,R1,w),p(i+1,R1,-w)],c);face([p(i,R0,w),p(i,R0,-w),p(i+1,R0,-w),p(i+1,R0,w)],c);}};
  spot(site.rings,(x,z,y)=>{ring(x,z+1.7,y,1.6,.95,.3,1.35,'stone');ring(x+.4,z-1.7,y+.1,1.7,1.15,.25,1.9,'steel');for(let i=0;i<9;i++)drum(x+.1,z,y+i*.55,y+i*.55+.4,.34-.025*i,.3-.025*i,'zinc','steel',8);});
  spot(site.rock,(x,z,y)=>{const n=9,p=(i,j)=>{const f=2*PI*(i%n)/n,t=j/3,r=(1-t*t*.55)*(.85+.3*hash(i%n,j+4));return [x+cos(f)*.9*r,y-.2+t*2.1*(j===3?.9+.15*hash(i%n,1):1),z+sin(f)*2.3*r];},c=uv('concrete',0,.4,.6,0);for(let i=0;i<n;i++){for(let j=0;j<3;j++)face([p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j)],c);face([[x,y+2,z],p(i+1,3),p(i,3)],c.slice(0,3));}
    const t='도봉구청',K=.036;write((m,h2)=>[x-.98+.3*(h2-y-.7),h2,z-width(t,K)/2+m],t,K,y+.62,'black');
    const q=[[-1.6,-3.2],[1.6,-3.2],[1.6,3.2],[-1.6,3.2]].map(([a,b])=>[x+a,z+b]);box(q,y-.6,y+.2,'stone','leaves');});
  for(const [a,b,c,d] of site.beds)(()=>{const q=[a,b,c,d].map(world),y=max(...q.map(p=>G(...p)));box(q,y-1,y+.4,'stone','concrete');hedge(q.map((p,i)=>p.map((v,j)=>v+(q[(i+2)%4][j]-v)*.05)),y+.38,.6,round(a[0]));})();
  const asset=await pack(k,()=>png({colours:256,dither:.6})), under=ground-4;
  return {asset,coll:[{pts:site.tower,low:under,h:top},{pts:site.wing,low:under,h:wing},{pts:site.mid,low:under,h:mid},{pts:site.southBody,low:under,h:south},{pts:site.drum.filter((_,i)=>i%2===0),low:under,h:round0}]};
}
