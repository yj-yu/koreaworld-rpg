// Nam-Seoul Museum of Art near Sadang station: the Belgian Consulate of 1905,
// taken down in Hoehyeon-dong and rebuilt here in 1983 (Historic Site 254).
// Sources: the outline of the game lot (it agrees with OpenStreetMap way
// 1173194150 but for a shift of 2 m), five photographs of the north front on
// Wikimedia Commons, and the Encyclopedia of Korean Culture (two storeys and a
// basement, brick with granite). One photograph taken square to the front, on
// the width of the lot, gives all heights, the openings, the columns of the
// verandas and the chimneys, to about 0.4 m.
// Estimates: the east, west and south walls beyond the verandas and their
// openings, the roof planes, the depth of the porch, the lit rooms.
// The real plot is flatter than the elevation grid, which buries the foot of
// the back wall. Banners, lamps, sculptures and the cafe lettering are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,cos,sin,PI,hypot,round,abs}=Math;
// The front looks north. u runs along it from the left as seen, v towards the viewer.
const P=(u,v)=>[144.5-u,10048.2-v], AT=[14.45,13];
const PLINTH=1.75, DADO=2.65, FRIEZE=7.15, LEVEL=8.05, SILL=8.9, FASCIA=12.95, BRICK=13.25, TOP=14.2, EAVE=14.42, OVER=1.1, PITCH=.3;
const V=25.2, C=14.45;
// Outline of the roofed house, clockwise on the map, verandas included.
const OUT=[[23.5,V],[5.4,V],[5.4,23.1],[0,23.1],[0,5],[6.8,5],[6.8,0],[13.7,0],[13.7,1.3],[23.7,1.3],[23.7,10.6],[26.3,10.6],[26.3,13],[29.3,13],[29.3,24.4],[23.5,24.4]];
// Largest rectangles inside it. Their hipped roofs together make the roof.
const RECTS=[[5.4,5,23.5,V],[0,5,23.5,23.1],[5.4,13,29.3,24.4],[6.8,1.3,23.5,V],[0,10.6,26.3,23.1],[6.8,0,13.7,V]];
// Columns of the verandas as (u, v, which way the scrolls look).
const COLS=[[4.45,22.72,0],[1.72,22.72,0],[.38,22.72,0],[.38,21.3,1],[.38,18.9,1],[.38,16.6,1],[.38,14.75,1],[28.92,24.02,0],[27.3,24.02,0],[24.7,24.02,0],[28.92,22.7,1]];

export function place(heightAt) {
  const [x,z]=P(...AT), g=heightAt(x,z), base=fix(26.82-g);
  return {
    id:'nam-seoul-museum',near:700,name:'서울시립 남서울미술관',english:'Nam-Seoul Museum of Art',gu:'관악구',x,z,h:fix(base+19.6),r:24,
    levels3:{base},
    tile:'0_20',
    parcels:[{index:213,was:12,h:10,tint:[112,92,84],at:[0,0],
      key:'2a35185fa4004111a19a8edf513ead88415fe736b9ecff1759c4436865bfd99f',
      pts:[[8.5,8],[20.5,8],[20.5,21.5],[8.5,21.5]].map(p=>P(...p).map(fix))}],
    pins:[{x:fix(P(C,18)[0]),z:fix(P(C,18)[1]),h:19,name:'서울시립 남서울미술관',english:'Nam-Seoul Museum of Art'}],
  };
}

const glyphs={
  서:'41 17/41 77/d0 db/94 d4',울:'50 70 81 82 73 53 42 41 50/05 c5/65 67/18 a8 aa 1a 1c ac',시:'41 08/41 79/b0 bb',
  립:'11 61 63 13 15 65/b0 b6/37 3b bb b7/39 b9',남:'11 15 75/a0 a6/a3 d3/37 b7 bb 3b 37',미:'11 61 69 19 11/b0 bb',
  술:'61 24/61 a4/05 c5/65 67/18 a8 aa 1a 1c ac',관:'11 71 74/43 46/16 86/b0 b8/b4 d4/28 2b bb',
};

export async function build(site) {
  const k=kit(site,[['stone',[142,140,133]],['trim',[152,150,143]],['dim',[104,102,97]],['frame',[63,70,78],[8,9,11]],['deep',[50,58,58],[5,5,5]],
    ['copper',[70,104,109]],['copper2',[92,126,128]],['slot',[36,36,36]],['gold',[186,154,92],[96,78,44]],['plaster',[150,148,142],[34,29,22]],['step',[150,148,141]],['tread',[164,162,155]],['brown',[92,68,60]],['rafter',[98,106,102]]],.82,512);
  const {cell,uv,png,face,put,tiled,detail}=k, {x,z}=site, B=site.levels3.base;
  const m=masonry(k,P,B), {at,side,area,wall,turned,plane,hip,line}=m;
  // Granite with its flecks at true size on small faces, one plain tone on long ones.
  let turnup=0;
  const skin=(name,w,h)=>{
    if(name!=='stone'&&name!=='trim'&&name!=='step'||w*h<.05||max(w,h)>5)return uv(name);
    if(h>w){const [a,b,c,d]=skin(name,h,w);return [b,c,d,a];}
    const a=min(1,w/2),b=min(1,h),u=hash(++turnup,3)*(1-a),v=hash(turnup,8)*(1-b);return uv((name==='stone'?name:'trim')+'+',u,u+a,v,v+b);
  };
  const box=(s,l,r,y,Y,d,D,name)=>{const e=uv(name);s.surface(l,r,y,Y,D,skin(name,r-l,Y-y));s.cap(l,r,Y,d,D,e);s.cap(l,r,y,D,d,e);s.end(l,y,Y,d,D,e);s.end(r,y,Y,D,d,e);};
  const block=(u,v,U,V,y,Y,name,{top=name,under}={})=>{
    const c=[[U,V],[u,V],[u,v],[U,v]];
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]);s.surface(0,s.length,B+y,B+Y,0,skin(name,s.length,Y-y));});
    plane(c.map(p=>at(...p,Y)),uv(top)); if(under)plane(c.map(p=>at(...p,y)),uv(under),[0,-1,0]);
  };

  // Red brick, 4 by 3.2 m: courses of 8 cm with pale joints and a few burnt headers.
  cell('brick',0,0,252,204,(u,v,i,j)=>{
    const row=floor(j/5), shift=row%2?7:0, col=floor((i+shift)/14), joint=j%5===4||(i+shift)%14===0, a=hash(col%18,row), b=hash(col%18+31,row+5);
    const tone=b>.93?[92,66,61]:mix([141,97,83],[120,83,73],a);
    return pair(joint?[134,111,99]:tone.map(c=>c*(.93+.13*hash(col%18+7,row+3))),[4,3,3]);
  });
  // Sash of 1.5 m with a light of two panes over two casements of three panes.
  for(let n=0;n<4;n++)cell('win'+n,254+n*62,0,60,132,(u,v,i,j)=>{
    const h=i<30?i:59-i, bar=h<4||j<4||j>127||j>37&&j<43, low=j>42, mid=h>26&&(low||h>28), sash=low&&(h<8||j<47||j>122), cross=low&&(j===73||j===74||j===98||j===99);
    if(bar||mid||sash||cross)return pair(bar?[60,67,75]:[69,77,86],[7,8,10]);
    const blind=[.55,0,.3,0][n], lit=n===2;
    let day=mix([92,106,118],[34,40,44],min(1,v*1.25+.1*hash(floor(i/14)+n*3,floor(j/25))));
    if(v<blind)day=mix(day,[172,172,164],.6);
    return pair(day,lit?mix([214,188,134],[124,100,64],v):[8,9,12]);
  });
  const flecks=(tone,a=.1)=>(u,v,i,j)=>pair(tone.map(c=>c*(1-a+a*1.3*hash(i,j)+.05*hash(i>>3,j>>4))),[4,4,4]);
  cell('granite',0,206,124,110,flecks([150,148,140]));
  // Dressed granite for small parts, 2 by 1 m, in the tones of the plain cells.
  for(const [name,x,y,tone] of [['stone',126,206,[143,141,134]],['trim',126,260,[153,151,144]]])cell(name+'+',x,y,124,52,flecks(tone,.09));
  // Ashlar, 4.8 by 2 m.
  cell('blocks',254,322,248,104,(u,v,i,j)=>{const row=floor(j/26), a=(i+row*31+floor(row/2)*17)%248, c=floor(a/62), [d,n]=flecks([143,141,133])(u,v,i,j);
    return [d.map(q=>round(q*(j%26===25||a%62===0?.76:.94+.1*hash(c+row*3,row+4)))),n];});
  // One course of the frieze and of the parapet, and a pale one between the bricks, 4.8 m.
  const course1=(tone,step,seed)=>(u,v,i,j)=>{const c=floor(i/step), [d,n]=flecks(tone,.08)(u,v,i,j);return [d.map(q=>round(q*(i%step===0?.8:.95+.08*hash(c,seed)))),n];};
  cell('frieze',254,430,248,32,course1([145,143,135],62,1)); cell('band',0,470,248,16,course1([170,164,151],50,2));
  // Boarded underside of the eaves, dark.
  cell('boards',388,286,100,34,(u,v,i,j)=>pair([84,94,92].map(c=>c*(i%10===0?.7:.95+.1*hash(floor(i/10),4))),[4,4,4]));
  // Sheet copper with standing seams, 6 by 4 m.
  cell('roof',0,318,250,150,(u,v,i,j)=>pair([91,113,108].map(c=>c*(i%25===0?.74:i%25===1?1.12:.94+.09*hash(floor(i/25),floor(j/75))+.03*hash(i>>2,j>>3))),[3,4,4]));
  // Shaft: twenty flutes that start above a plain third.
  cell('shaft',352,134,140,150,(u,v,i,j)=>{
    const f=(i%7+.5)/7, cup=v<.64&&v>.012, end=v<.02||v>.62, tone=cup?(f<.16||f>.86?1.06:.7+.3*abs(f-.45)*2):1;
    return pair([150,148,140].map(c=>c*(cup&&end?(tone+1)/2:tone)*(.94+.1*hash(i>>1,j>>1))),[4,4,4]);
  });
  cell('volute',352,286,34,34,(u,v)=>{const X=u*2-1,Y=v*2-1,r=hypot(X,Y),a=Math.atan2(Y,X), t=(r*3-a/(2*PI)+4)%1;
    return pair([148,146,138].map(c=>c*(r<.16?1.05:t<.32?.62:1)),[4,4,4]);});
  // Two leaves with a tall pane each under a light, 2.5 by 4.8 m.
  cell('door',254,134,96,184,(u,v,i,j)=>{
    const h=i<48?i:95-i;
    if(j>14&&j<44&&h>9)return pair(mix([96,106,112],[62,66,64],(j-14)/30),mix([226,196,132],[176,146,92],(j-14)/30));
    if(j>78&&j<136&&h>14&&h<37)return pair(mix([76,84,88],[34,38,40],(j-78)/58),mix([190,160,106],[120,98,62],(j-78)/58));
    const line=j===48||j===52||j===66||h===47&&j>48||h===5||j===146||j===170||(j>74&&j<140&&(h===11||h===40));
    return pair(line?[42,47,53]:[66,73,80],[8,8,9]);
  });

  const brick=['brick',4,3.2], n=OUT.length;
  const segs=OUT.map((p,i)=>side(...p,...OUT[(i+1)%n]));
  const convex=OUT.map((p,i)=>{const a=OUT[(i+n-1)%n],b=OUT[(i+1)%n];return (p[0]-a[0])*(b[1]-p[1])-(p[1]-a[1])*(b[0]-p[0]);});
  const turn=Math.sign(convex[0]), out=convex.map(c=>c*turn>0?1:0);
  // Courses round the whole house. Ends reach round the outer corners.
  const round_=(fn,D)=>segs.forEach((s,i)=>fn(s,-out[i]*D,s.length+out[(i+1)%n]*D,i));
  const course=(y,Y,D,name,d=0)=>round_((s,l,r)=>box(s,l,r,B+y,B+Y,d,D,name),D);
  round_((s,l,r)=>{area(s,l,r,-1,1.6,.12,['blocks',4.8,2]);s.surface(l,r,B-4,B-1,.12,uv('dim'));},.12);
  course(1.58,PLINTH+.02,.21,'trim');
  round_((s,l,r)=>tiled(s,l,r,B+FRIEZE,B+7.76,.05,'frieze',4.8,.61),.05);
  detail(()=>round_((s,l,r,i)=>{if(i<4||i>12)s.surface(l,r,B+7.4,B+7.44,.056,uv('dim'));},.056));
  course(7.74,7.88,.18,'stone'); course(7.88,LEVEL+.03,.42,'trim');
  round_((s,l,r)=>tiled(s,l,r,B+LEVEL,B+SILL-.1,.05,'frieze',4.8,.75),.05);
  course(SILL-.13,SILL,.16,'trim');
  round_((s,l,r)=>tiled(s,l,r,B+FASCIA,B+BRICK,.05,'band',4.8,BRICK-FASCIA),.05);
  detail(()=>course(BRICK-.06,BRICK+.01,.09,'trim',.04));
  round_((s,l,r)=>area(s,0,s.length,BRICK,TOP,0,brick),0);

  // Eaves: boarded soffit on brackets, a deep copper gutter, a low hipped roof.
  const way=(p,q)=>{const l=hypot(q[0]-p[0],q[1]-p[1]);return [(q[1]-p[1])/l,(p[0]-q[0])/l];};
  const spread=e=>OUT.map((p,i)=>{const a=way(OUT[(i+n-1)%n],p),b=way(p,OUT[(i+1)%n]);return [p[0]+(a[0]+b[0])*e,p[1]+(a[1]+b[1])*e];});
  const rim=spread(OVER), lip=spread(OVER+.13);
  rim.forEach((p,i)=>{
    const j=(i+1)%n, q=rim[j], s=side(...p,...q), L=s.length, a=OUT[i], b=OUT[j];
    const c=uv('boards',0,min(1,L/8));
    plane([at(...a,TOP),at(...p,TOP),at(...q,TOP),at(...b,TOP)],c,[0,-1,0]);
    s.surface(0,L,B+TOP-.12,B+TOP+.08,0,uv('copper2'));
    const g=side(...lip[i],...lip[j]);
    g.surface(0,g.length,B+TOP+.08,B+EAVE+.05,0,uv('copper'));
    plane([at(...p,TOP+.08),at(...lip[i],TOP+.08),at(...lip[j],TOP+.08),at(...q,TOP+.08)],'deep',[0,-1,0]);
    plane([at(...p,EAVE+.05),at(...lip[i],EAVE+.05),at(...lip[j],EAVE+.05),at(...q,EAVE+.05)],'copper');
  });
  detail(()=>segs.forEach((s,i)=>{
    const L=s.length, count=max(1,round(L/.95)); box(s,0,L,B+TOP-.2,B+TOP,0,.08,'deep');
    for(let j=0;j<count;j++){const c=(j+.5)*L/count; for(const [a,b,y,d] of [[.07,-.07,.17,.98]]){
      s.surface(c+b,c+a,B+TOP-y,B+TOP,d,uv('rafter')); s.end(c+b,B+TOP-y,B+TOP,0,d,uv('deep')); s.end(c+a,B+TOP-y,B+TOP,d,0,uv('deep')); s.cap(c+b,c+a,B+TOP-y,d,0,uv('rafter'));}}
  }));
  RECTS.forEach(([a,b,c,d],i)=>hip(a-OVER,b-OVER,c+OVER,d+OVER,EAVE-i*.02,PITCH,['roof',6,4]));

  // Openings. A formal frame stands on the front, plain keystones elsewhere.
  let seed=3; const pick=()=>'win'+floor(hash(++seed,11)*4);
  const sash=(s,o,fine=true)=>{
    const {a,b,c,f,h,d}=o, name=o.name??pick(), t=B+h-(h-f)*.3; put(s,a,b,B+f,B+h,d,name);
    detail(()=>{const e=uv('frame'); s.surface(c-.06,c+.06,B+f,t,d+.07,e); s.end(c-.06,B+f,t,d,d+.07,e); s.end(c+.06,B+f,t,d+.07,d,e);
      s.surface(a,b,t-.08,t+.06,d+.1,e); s.cap(a,b,t+.06,d,d+.1,e); s.cap(a,b,t-.08,d+.1,d,e);
      if(fine)for(const [q,r] of [[a,a+.1],[b-.1,b]]){s.surface(q,r,B+f,B+h,d+.05,e);s.end(q===a?r:q,B+f,B+h,...(q===a?[d+.05,d]:[d,d+.05]),e);};});
  };
  const disc=(s,c,y,r,d,name)=>{const p=Array.from({length:8},(_,i)=>s.p(c+r*cos(i*PI/4),B+y+r*sin(i*PI/4),d)), w=s.p(0,0,1).map((v,i)=>v-s.p(0,0,0)[i]);
    for(const q of [[0,1,2,3],[0,3,4,7],[4,5,6,7]])plane(q.map(i=>p[i]),name,w);};
  const formal=(s,o,upper)=>{
    const {c,w,f,h}=o, e=w/2, J=.38, top=h+.42;
    for(const q of [-1,1]){
      const [a,b]=[c+q*e,c+q*(e+J)].sort((a,b)=>a-b); box(s,a,b,B+f-.1,B+top,0,.11,'stone');
      detail(()=>{const [i,j]=[c+q*(e+J-.12),c+q*(e+J+.03)].sort((a,b)=>a-b); box(s,i,j,B+f-.1,B+h-.1,.1,.16,'trim'); box(s,i-.05,j+.05,B+h-.1,B+h+.02,.1,.19,'trim');
        const [r,t]=[c+q*(e+.02),c+q*(e+.1)].sort((a,b)=>a-b); s.surface(r,t,B+f,B+h,.118,uv('dim'));});
    }
    box(s,c-e,c+e,B+h,B+top,0,.11,'stone');
    detail(()=>{for(const q of [-1,0,1])disc(s,c+q*.88,h+.22,.085,.122,'dim'); box(s,c-e-J-.02,c+e+J+.02,B+h+.02,B+h+.08,.1,.14,'trim');});
    box(s,c-e-J-.06,c+e+J+.06,B+top,B+top+.12,0,.2,'stone'); box(s,c-e-J-.24,c+e+J+.24,B+top+.12,B+top+.3,0,.38,'trim');
    // Apron under the sill, between two blocks.
    const [y,Y]=upper?[LEVEL+.03,SILL]:[PLINTH,f-.2];
    box(s,c-e-J-.12,c+e+J+.12,B+(upper?SILL-.02:f-.2),B+f+.01,0,.24,'trim');
    if(!upper)box(s,c-e-J-.05,c+e+J+.05,B+y,B+Y,0,.07,'stone');
    for(const q of [-1,1])box(s,c+q*(e+J/2)-.2,c+q*(e+J/2)+.2,B+y,B+Y,.04,.15,'stone');
    detail(()=>{const a=c-e+.1,b=c+e-.1,d=upper?.058:.078; for(const [l,r,p,t] of [[a,b,y+.16,y+.2],[a,b,Y-.2,Y-.16],[a,a+.04,y+.2,Y-.2],[b-.04,b,y+.2,Y-.2]])s.surface(l,r,B+p,B+t,d,uv('dim'));});
  };
  const plain=(s,o,sill)=>{
    const {c,w,f,h}=o, e=w/2, D=.035, st=uv('trim');
    const wedge=(a,b,A,E,y,Y)=>{const q=[s.p(a,B+y,D),s.p(A,B+Y,D),s.p(E,B+Y,D),s.p(b,B+y,D)];face(q,st);};
    wedge(c-.13,c+.13,c-.2,c+.2,h,h+.52); for(const q of [-1,1]){
      const [a,b,A,E]=q>0?[c+e-.06,c+e+.14,c+e+.12,c+e+.36]:[c-e-.14,c-e+.06,c-e-.36,c-e-.12]; wedge(a,b,A,E,h,h+.4);
      const [l,r]=q>0?[c+e,c+e+.34]:[c-e-.34,c-e]; for(const y of [h-1.15,f+.9])s.surface(l,r,B+y,B+y+.24,.02,uv('band',.03,.1));}
    if(sill)box(s,c-e-.14,c+e+.14,B+f-.18,B+f,0,.13,'trim');
  };
  // Pale courses of a wall, broken by the frames of the openings.
  const courses=(s,l,r,rows,holes,half,ends)=>rows.forEach(([y,Y])=>{
    let a=l; const cut=holes.filter(o=>y<o.h+(o.up??0)&&Y>o.f-.3).sort((p,q)=>p.c-q.c);
    for(const o of [...cut,null]){const e=o?o.c-half(o):r; if(e-a>.05)tiled(s,a,e,B+y,B+Y,.02,'band',4.8,Y-y); if(o)a=o.c+half(o);}
  });
  const LOW=[[1.76,1.98],[2.62,2.88],[3.4,3.68],[5.32,5.6],[6.86,FRIEZE]], HIGH=[[9.82,10.08],[12.12,12.38]];
  const quoins=(s,L)=>detail(()=>{for(const [a,b] of [[.0,.36],[L-.36,L]])for(const y of [4.35,6.2,10.75,11.55])s.surface(a,b,B+y,B+y+.24,.02,uv('band',.03,.1));});
  // Wall of both storeys. cs are the centres of its openings; inside a veranda they reach the floor.
  const storeys=(p,q,cs,{style='plain',porch=null,w=1.3}={})=>{
    const s=side(...p,...q), L=s.length;
    for(const [y,Y,f,h,rows] of [[porch!==null?PLINTH:1.7,porch!==null?7.66:FRIEZE+.05,porch!==null?PLINTH+.02:3.1,5.95,LOW],[porch!==null?LEVEL:SILL-.05,porch!==null?13.54:FASCIA+.05,porch!==null?LEVEL+.02:9.2,11.6,HIGH]]){
      const holes=cs.map(c=>({c,w,f,h,q:.26,floor:'stone',up:0,draw:(t,o)=>{sash(t,o,porch!==null);plain(t,o,porch===null);}}));
      wall(s,0,L,y,Y,holes,brick,'brown'); courses(s,0,L,porch===null?rows:rows.slice(1),holes,o=>o.w/2);
    }
    if(porch===null){if(L>3)quoins(s,L);}
    else for(const y of [PLINTH,LEVEL])box(s,0,L,B+y,B+y+.22,0,.04,'stone');
    return s;
  };

  // North front.
  {
    const s=segs[0], L=s.length, c0=L/2, w=1.65, D=5.7, far_=[c0-D,c0+D];
    const low=[...far_.map(c=>({c,w,f:2.85,h:6.1,q:.24,floor:'stone',up:.6,draw:(t,o)=>{sash(t,{...o,name:o.c<c0?'win0':'win2'});formal(t,o,false);}})),
      {c:c0,w:2.5,f:PLINTH,h:6.55,q:.5,floor:'step',up:0,draw:(t,o)=>{
        put(t,o.a,o.b,B+o.f,B+o.h,o.d,'door');
        detail(()=>{const d=o.d,e=uv('frame'),y=B+5.3; box(t,o.a,o.b,y,y+.16,d,d+.14,'frame'); box(t,o.a,o.a+.13,B+o.f,B+o.h,d,d+.1,'frame'); box(t,o.b-.13,o.b,B+o.f,B+o.h,d,d+.1,'frame');
          for(const q of [-1,1]){const m=c0+q*.6; box(t,m-.42,m+.42,B+4.85,B+4.95,d,d+.06,'frame'); for(const [a,b] of [[m-.4,m-.32],[m+.32,m+.4]])box(t,a,b,B+3,B+4.78,d,d+.04,'frame'); box(t,m-.4,m+.4,B+2.92,B+3,d,d+.05,'frame'); box(t,m-.38,m+.38,B+2.05,B+2.7,d,d+.03,'frame');
            box(t,c0+q*.12-.02,c0+q*.12+.02,B+2.75,B+3.35,d+.03,d+.09,'gold');}
          t.surface(c0-.03,c0+.03,B+o.f,y,d+.03,e);});
      }}];
    const high=[c0-D,c0,c0+D].map(c=>({c,w:1.52,f:9.05,h:11.75,q:.24,floor:'stone',up:.7,draw:(t,o)=>{sash(t,{...o,name:o.c===c0?'win1':o.c<c0?'win2':'win0'});formal(t,o,true);}}));
    wall(s,0,L,1.7,FRIEZE+.05,low,brick,'dim'); wall(s,0,L,SILL-.05,FASCIA+.05,high,brick,'dim');
    courses(s,0,L,LOW,low,o=>o.c===c0?1.7:o.w/2+.38); courses(s,0,L,HIGH,high,o=>o.w/2+.38); quoins(s,L);
    // Frame of the door, piers behind the columns, the empty tablet at the top.
    for(const q of [-1,1]){const [a,b]=[c0+q*1.25,c0+q*1.62].sort((a,b)=>a-b); box(s,a,b,B+PLINTH,B+6.9,-.02,.12,'stone');
      detail(()=>{const [i,j]=[c0+q*1.32,c0+q*1.5].sort((a,b)=>a-b);s.surface(i,j,B+2.2,B+6.5,.128,uv('dim'));});
      box(s,c0+q*2-.27,c0+q*2+.27,B+PLINTH,B+7,0,.2,'stone'); detail(()=>{box(s,c0+q*2-.33,c0+q*2+.33,B+6.72,B+6.9,.1,.26,'trim');box(s,c0+q*2-.35,c0+q*2+.35,B+PLINTH,B+2.1,.1,.28,'trim');});}
    box(s,c0-1.25,c0+1.25,B+6.55,B+6.92,-.02,.12,'stone'); detail(()=>{box(s,c0-1.7,c0+1.7,B+6.9,B+7,0,.24,'trim');s.surface(c0-1.1,c0+1.1,B+6.63,B+6.82,.128,uv('dim'));});
    box(s,c0-1.25,c0+1.25,B+12.45,B+TOP-.1,0,.12,'stone');
    detail(()=>{for(const q of [-2.9,2.9])s.surface(c0+q-.17,c0+q+.17,B+11.1,B+11.42,.02,uv('band',.03,.1));});
  }
  // The other walls, clockwise. Two sides of the front block run on into the verandas.
  const EV=14.1, WV=22.3, IN={porch:0};
  storeys([5.4,V],[5.4,EV],[4.7,8.7],IN);
  storeys([5.4,EV],[0,EV],[2.7],IN); storeys([0,EV],[0,5],[2.5,6.6]);
  storeys([0,5],[6.8,5],[1.9,4.9]); storeys([6.8,5],[6.8,0],[2.5]); storeys([6.8,0],[13.7,0],[1.9,5]); storeys([13.7,0],[13.7,1.3],[]);
  storeys([13.7,1.3],[23.7,1.3],[1.9,5,8.1]); storeys([23.7,1.3],[23.7,10.6],[2.4,6.9]); storeys([23.7,10.6],[26.3,10.6],[]); storeys([26.3,10.6],[26.3,13],[]); storeys([26.3,13],[29.3,13],[]);
  storeys([29.3,13],[29.3,WV],[2.4,6.9]); storeys([29.3,WV],[23.5,WV],[3.2],IN); storeys([23.5,WV],[23.5,V],[],IN);

  // Verandas: floors, ceilings, beams, solid parapets with a pier under each column.
  for(const [a,b,c,d,runs] of [[0,EV,5.4,23.1,[[0,22.45,5.4,23.1],[0,EV,.65,22.45]]],[23.5,WV,29.3,24.4,[[23.5,23.75,29.3,24.4],[28.65,WV,29.3,23.75]]]]){
    for(const [y,name] of [[PLINTH,'tread'],[LEVEL,'step']])plane([at(a,b,y+.004),at(c,b,y+.004),at(c,d,y+.004),at(a,d,y+.004)],name);
    for(const y of [7.62,13.5])plane([at(a,b,y),at(c,b,y),at(c,d,y),at(a,d,y)],'plaster',[0,-1,0]);
    for(const [u,v,U,V_] of runs){
      block(u,v,U,V_,FRIEZE,7.66,'stone',{under:'stone'}); block(u,v,U,V_,FASCIA,13.54,'stone',{under:'stone'});
      const along=U-u>V_-v, lo=along?[u,V_-.5,U,V_-.17]:u<1?[u+.17,v,u+.5,V_]:[U-.5,v,U-.17,V_];
      block(...lo,PLINTH,DADO-.12,'stone'); const [p,q,r,t]=lo; block(p-(along?0:.1),q-(along?.1:0),r+(along?0:.1),t+(along?.1:0),DADO-.12,DADO,'trim',{under:'dim'});
      block(...lo,LEVEL,SILL-.02,'stone',{top:'trim'});
    }
  }
  const pier=(u,v)=>{for(const [y,Y,h] of [[PLINTH,DADO,.41],[LEVEL,SILL,.47]]){block(u-h,v-h,u+h,v+h,y,Y-.12,'stone');block(u-h-.06,v-h-.06,u+h+.06,v+h+.06,Y-.13,Y+.02,'trim',{under:'dim'});}};
  // Round columns. The lower order is plain, the upper one has scrolls.
  let N=12;
  const base=(u,v,y,r)=>{block(u-r*1.35,v-r*1.35,u+r*1.35,v+r*1.35,y,y+.1,'stone');detail(()=>turned(u,v,[[r*1.34,y+.1],[r*1.3,y+.2],[r*1.03,y+.27]],'granite',N));};
  const shaft=(u,v,y,Y,r)=>turned(u,v,[[r*1.03,y+.1],[r*1.01,y+(Y-y)*.36],[r*.85,Y]],'shaft',N);
  const tuscan=(u,v,y,Y,r)=>{
    base(u,v,y,r); shaft(u,v,y,Y-.36,r); const t=r*.85, h=r*1.2;
    turned(u,v,[[t*1.02,Y-.36],[t*1.04,Y-.24],[h*1.05,Y-.12],[h*1.05,Y]],'granite',N);
    plane([at(u-h,v-h,Y-.004),at(u+h,v-h,Y-.004),at(u+h,v+h,Y-.004),at(u-h,v+h,Y-.004)],'stone');
  };
  const ionic=(u,v,y,Y,r,way)=>{
    base(u,v,y,r); shaft(u,v,y,Y-.3,r); const t=r*.85, h=r*1.12, R=.145, D=r*1.02;
    turned(u,v,[[t,Y-.3],[t*1.18,Y-.2]],'granite',N); block(u-h-.03,v-h-.03,u+h+.03,v+h+.03,Y-.08,Y,'trim',{under:'dim'});
    const q=(a,b)=>way?[u+b,v+a]:[u+a,v+b]; { const [a,b]=q(-h,-D),[c,d]=q(h,D); block(min(a,c),min(b,d),max(a,c),max(b,d),Y-.2,Y-.08,'stone',{under:'dim'}); }
    detail(()=>{for(const e of [-1,1]){
      const p=i=>{const f=i*PI/4+PI/8;return [e*(h-.02)+R*cos(f),Y-.21+R*sin(f)];};
      for(let i=0;i<8;i++){const [a,b]=p(i),[c,d]=p(i+1), f=(i+1)*PI/4, m_=way?[0,cos(f)]:[cos(f),0];
        plane([at(...q(a,-D-.03),b),at(...q(a,D+.03),b),at(...q(c,D+.03),d),at(...q(c,-D-.03),d)],'stone',m.dir(...m_,sin(f)));}
      for(const g of [-1,1]){const w=i=>{const [a,b]=p(i);return at(...q(a,g*(D+.03)),b);}, t=i=>{const f=i*PI/4+PI/8;const X=.5+.5*cos(f)*g*-e, Z=.5-.5*sin(f);return uv('volute',X,X,Z,Z)[0];}, l=m.dir(...(way?[g,0]:[0,g]));
        for(const f of [[0,1,2,3],[0,3,4,7],[4,5,6,7]])plane(f.map(w),f.map(t),l);}
    }});
  };
  for(const [u,v,way] of COLS){pier(u,v);tuscan(u,v,DADO+.02,FRIEZE,.31);ionic(u,v,SILL+.02,FASCIA,.28,way);}
  // Flat piers where the verandas meet the front block.
  for(const [s,l] of [[side(5.4,V,5.4,EV),2.1],[side(23.5,WV,23.5,V),1.4]])for(const [y,Y] of [[PLINTH,FRIEZE],[LEVEL,FASCIA]]){
    box(s,l+.02,l+.62,B+y,B+Y,0,.16,'stone'); detail(()=>{box(s,l,l+.68,B+Y-.3,B+Y-.12,.1,.22,'trim');});}

  // Porch.
  {
    const by=(a,b,v,w,y,Y,name,o)=>block(C+a,v,C+b,w,y,Y,name,o), F=26.3, R=PLINTH/11, T=.31;
    by(-2.62,2.62,V,F,-3,PLINTH,'step',{top:'tread'});
    for(let i=1;i<=10;i++){const wide=i>7, h=wide?3.3:1.44, v=F+i*T; by(-h,h,v-T-(wide?.3:.02),v,i===10?-3:PLINTH-(i+1)*R-.03,PLINTH-i*R,'step',{top:'tread'});}
    for(const q of [-1,1]){
      const e=(a,b)=>q>0?[a,b]:[-b,-a], [a,b]=e(1.43,2.75), [c,d]=e(1.43,2.6), [f,g]=e(2.79,3.42);
      const w=[...[[a,V+.1],[b,28.42]]]; by(a,b,w[0][1],w[1][1],-3,1.02,'stone'); by(a-.05,b+.05,w[0][1],w[1][1]+.05,1.02,1.16,'trim',{under:'dim'});
      by(c,d,25.95,27.12,1.16,1.98,'stone'); by(c-.05,d+.05,25.9,27.17,1.98,2.1,'trim',{under:'dim'}); by(f,g,28.3,28.95,-3,.62,'trim');
      detail(()=>{by(c+.2,d-.2,27.12,27.3,1.16,1.72,'tread');});
      N=14; tuscan(C+q*2,26.55,2.1,7,.33);
      by(...e(1.93,2.47),26.5,27.04,8.2,9.2,'stone'); by(...e(1.86,2.54),26.43,27.11,9.2,9.36,'trim',{under:'dim'});
      const [i,j]=e(2.06,2.36); by(i,j,V,26.5,8.2,8.36,'stone'); by(i-.04,j+.04,V,26.5,9.08,9.2,'trim',{under:'dim'});
    }
    by(-2.45,2.45,V,27.02,7,7.8,'stone',{under:'plaster'}); by(-2.55,2.55,V,27.12,7.8,7.92,'stone',{under:'dim'}); by(-2.72,2.72,V,27.29,7.92,8.04,'trim',{under:'dim'}); by(-2.85,2.85,V,27.42,8.04,8.2,'trim',{under:'dim'});
    by(-1.93,1.93,26.6,26.94,8.2,8.36,'stone'); by(-1.93,1.93,26.56,26.98,9.08,9.2,'trim',{under:'dim'});
    const post=(u,v)=>turned(u,v,[[.05,8.36],[.09,8.6],[.05,9.08]],'stone',5);
    detail(()=>{for(let i=0;i<15;i++)post(C-1.75+i*.25,26.77);for(const q of [-1,1])for(let i=0;i<4;i++)post(C+q*2.21,25.42+i*.27);
      const s=side(C+2.45,27.02,C-2.45,27.02); s.surface(0,s.length,B+7.17,B+7.2,.006,uv('dim'));
      line(s,'서울시립 남서울미술관',s.length/2,.245,.0175,7.59,'gold',.03,glyphs,.8);
      // Lantern on its chain.
      const u=C,v=26.1; block(u-.015,v-.015,u+.015,v+.015,6.62,7,'frame'); turned(u,v,[[.05,6.2],[.13,6.32],[.13,6.52],[.03,6.64]],'frame',6);});
  }
  // Chimneys behind the front, brick with granite caps and slots.
  for(const [u,v,w,d,h] of [[C-5,20.7,1.9,.95,19.6],[C+4.9,18.6,1.8,.9,19],[C+8.4,18.4,1.25,.95,19.6]]){
    const c=[[u+w/2,v+d/2],[u-w/2,v+d/2],[u-w/2,v-d/2],[u+w/2,v-d/2]];
    c.forEach((p,i)=>{const s=side(...p,...c[(i+1)%4]),L=s.length; area(s,0,L,EAVE,h-.7,0,brick); tiled(s,0,L,B+h-1.35,B+h-1.15,.02,'band',4.8,.2);
      detail(()=>{const t=max(2,round(L/.3));for(let j=0;j<t;j++)s.surface((j+.22)*L/t,(j+.78)*L/t,B+h-.42,B+h-.17,.012,uv('slot'));});});
    const slab=(e,y,Y,n_)=>block(u-w/2-e,v-d/2-e,u+w/2+e,v+d/2+e,y,Y,n_,{under:'dim'}); slab(.08,h-.72,h-.5,'trim'); slab(0,h-.5,h-.14,'stone'); slab(.14,h-.14,h,'trim');
  }
  // Louvres of the basement and the rainwater pipes.
  detail(()=>{
    const vent=(s,c,front)=>{box(s,c-.62,c+.62,B+.98,B+1.14,.1,.17,'trim');s.surface(c-.48,c+.48,B+.38,B+.98,.126,uv('slot'));if(front)for(let i=0;i<5;i++)s.surface(c-.48,c+.48,B+.42+i*.115,B+.48+i*.115,.14,uv('dim'));};
    const f=segs[0]; for(const c of [1.95,4.25,13.85,16.15])vent(f,c,true); vent(segs[14],2.4,true); vent(segs[2],2.6); for(const c of [3,7,12])vent(segs[3],c); for(const c of [3,8])vent(segs[13],c);
    const pipe=(s,c,y,d)=>{box(s,c-.055,c+.055,B+y,B+FRIEZE+.5,d,d+.11,'copper');box(s,c-.055,c+.055,B+SILL,B+TOP-.1,.06,.17,'copper');box(s,c-.075,c+.075,B+FRIEZE+.4,B+SILL+.1,.4,.52,'copper');for(const Y of [FRIEZE+.4,SILL])box(s,c-.055,c+.055,B+Y,B+Y+.1,.06,.5,'copper');box(s,c-.14,c+.14,B+TOP-.5,B+TOP-.15,.03,.3,'copper');};
    pipe(f,.3,-.3,.2); pipe(segs[8],.5,1,.2); pipe(segs[4],6.3,1,.2);
  });

  const asset=await pack(k,png), local=r=>r.map(p=>P(...p)).map(([a,b])=>[a-x,b-z]);
  const rect=(a,b,c,d)=>[[c,d],[a,d],[a,b],[c,b]], body=(a,b,c,d,h,low=-4)=>({pts:local(rect(a,b,c,d)),low:B+low,h:B+h});
  const coll=[body(5.4,5,23.5,V,EAVE),body(6.8,1.3,23.7,5,EAVE),body(6.8,0,13.7,1.3,EAVE),body(0,5,5.4,EV,EAVE),body(23.5,10.6,26.3,13,EAVE),body(23.5,13,29.3,WV,EAVE),body(9,9,20,21,17),
    body(0,EV,5.4,23.1,PLINTH),body(23.5,WV,29.3,24.4,PLINTH),
    ...[[0,22.45,5.4,23.1],[0,EV,.65,22.45],[23.5,23.75,29.3,24.4],[28.65,WV,29.3,23.75]].map(r=>body(...r,DADO)),
    body(0,EV,5.4,23.1,SILL,FRIEZE),body(23.5,WV,29.3,24.4,SILL,FRIEZE),body(0,EV,5.4,23.1,EAVE,FASCIA),body(23.5,WV,29.3,24.4,EAVE,FASCIA),
    ...COLS.map(([u,v])=>body(u-.3,v-.3,u+.3,v+.3,FASCIA)),
    body(C-2.6,V,C+2.6,26.4,PLINTH),body(C-2.75,V,C-1.43,28.4,1.1),body(C+1.43,V,C+2.75,28.4,1.1),body(C-2.5,25.9,C-1.5,27.1,7),body(C+1.5,25.9,C+2.5,27.1,7),body(C-2.8,V,C+2.8,27.4,9.2,7),
    ...[1,2,3,4,5,6,7,8,9,10].map(i=>body(C-(i>7?3.3:1.44),26.2+(i-1)*.31,C+(i>7?3.3:1.44),26.3+i*.31,PLINTH-i*PLINTH/11))];
  const red=0x74584f, far_=[farBlock(local(rect(5.4,1.3,23.6,V)),B+15.6,red),farBlock(local(rect(0,5,5.4,23.1)),B+14.4,red),farBlock(local(rect(23.6,12,29.3,24.4)),B+14.4,red)];
  return {asset,coll,far:far_};
}
