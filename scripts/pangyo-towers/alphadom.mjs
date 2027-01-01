// Krafton Tower and Alphadom Tower south of the station square, and the ring of footbridge that ties the four blocks.
// Plans, 67 and 68 m, 15 storeys and the outline of the ring: OpenStreetMap (ODbL). Rounded corners, level bands of blue
// glass and pale metal, the circles of light on the front and the silver tube of the bridge follow photographs that were
// looked at, never copied. Storey heights, height of the bridge, columns, rooms and lights are estimates.
import { hash, pair, pack, rect, rounded, shrink, towerKit } from './kit.mjs';

const {floor,round,max,min,hypot,cos,sin,PI}=Math;
export const site={id:'pangyo-alphadom',name:'판교 알파돔타워와 크래프톤타워',title:'Alphadom Tower and Krafton Tower',asset:'Two office towers and a ring footbridge, Pangyo Station (판교역 업무 타워와 원형 보행교)',origin:[11757,19090],h:68,seed:15,
  // Walks without cars [x0, z0, x1, z1]: the yard layer would paint parking stalls on them.
  walks:[[11700,19035,11820,19160]]};
const T=pts=>pts.map(([x,z])=>[x-site.origin[0],z-site.origin[1]]);
const KRAFTON=T([[11879.8,19149.6],[11796.4,19132.6],[11805.6,19085.2],[11880,19085.5]]),ALPHA=T([[11640.9,19154.4],[11640.7,19086.8],[11705.6,19086.5],[11713.4,19134.5]]);
const BLOCKS=[{ring:rounded(KRAFTON,{0:3.4,1:3.4,2:3.4,3:3.4},4),h:67,id:'pangyo-krafton-tower',name:'크래프톤타워',title:'Krafton Tower'},{ring:rounded(ALPHA,{0:3.4,1:3.4,2:3.4,3:3.4},4),h:68,id:'pangyo-alphadom-tower',name:'알파돔타워',title:'Alphadom Tower'}];
const LOW=11, F=4.2, N=12, TOP=LOW+N*F;
// Middle line of the ring, closed.
const PATH=T([[11711,19024],[11706,19040],[11705.6,19062],[11709,19081],[11721,19097],[11738,19102.5],[11758,19102.8],[11775,19100.5],[11786,19089],[11787.4,19068],[11787,19050],[11789,19030],[11785,19016.5],[11767,19012.8],[11748,19014.2],[11728,19017.6]]);
const WIDE=8.4, DECK=6.6, HEAD=11;

export async function build(at,G) {
  const k=towerKit(at,[['silver',[174,180,184]],['steel',[128,134,138]],['orange',[150,118,84],[255,150,52]],['solar',[30,38,58]],['concrete',[150,149,144]],['name',[190,194,196],[244,244,232]],['glow',[206,204,190],[255,236,196]]],
    {glass:0x7ea3bb,opacity:.44,mirror:.75,lit:.42,units:220,room:[100,118,130]});
  const {cell,uv,png,strip,put,face,pane,rooms,glazing,bars,line,flat,ribbon,soffit,parapet,sides,detail,pave,beam,box,hedge,drum,write,world}=k;
  cell('band',0,190,248,30,(u,v,i,j)=>pair([172,179,184].map(c=>c*(i%62<1?.72:j<2?1.06:j>27?.8:.97+.04*hash(floor(i/62),4))),[7,8,9]));
  cell('vent',252,190,248,40,(u,v,i,j)=>pair([120,126,131].map(c=>c*(j%4<1.4?.55:1)*(i%62<1?.7:1)),[4,4,5]));
  cell('deck',0,224,124,36,(u,v,i,j)=>{const d=(i%62-31)**2+(j-18)**2<9;return pair(d?[238,232,212]:[150,154,156].map(c=>c*(i%31<1?.8:1)),d?[255,240,206]:[40,34,26]);});
  const W=ring=>ring.map(world), wall=(s,l,r,y,Y,name,d=0,w=12)=>{for(let a=l;a<r-.05;a+=w)put(s,a,min(r,a+w),y,Y,d,name,0,(min(r,a+w)-a)/w);};
  BLOCKS.forEach((b,q)=>{
    const ring=W(b.ring), foot=shrink(ring,2.2);
    sides(ring).forEach(s=>{const L=s.length,small=L<3;
      for(let j=0;j<N;j++){const y=LOW+j*F,m=y+1.35,Y=y+F;
        wall(s,0,L,y,m,'band',.12); s.cap(0,L,m,0,.12,uv('silver')); s.cap(0,L,y,.12,0,uv('steel'));
        rooms(s,0,L,m,Y,small?.3:.9); if(!small)s.cap(0,L,m,-.9,0,uv('silver')); if(small)k.skin(s,0,L,m,Y); else glazing(s,0,L,m,Y,9);}
      wall(s,0,L,TOP,b.h-1.4,'vent',.05); s.surface(0,L,b.h-1.4,b.h,.12,uv('silver')); s.cap(0,L,b.h-1.4,.12,0,uv('steel'));
      detail(()=>{if(!small)bars(s,0,L,LOW,TOP,1.5,{w:.055,d:.05});});
      // The two lower storeys of shops, glazed behind a light frame.
      line(s,0,L,LOW-.5,LOW,.35,'silver'); });
    flat(shrink(ring,.4),b.h-1.4); parapet(ring,b.h-1.4,b.h,'silver',.4);
    ribbon(ring,shrink(ring,3.2),LOW-.5,'deck',12);
    sides(foot).forEach(s=>{const L=s.length;wall(s,0,L,0,5,'lobby',-1);rooms(s,0,L,5.4,LOW-.5,1);k.skin(s,0,L,0,LOW-.5);line(s,0,L,4.95,5.45,.25,'silver');detail(()=>{if(L>2)bars(s,0,L,0,LOW-.5,2,{w:.07});});});
    const col=shrink(ring,.9);sides(col).forEach(s=>{if(s.length<12)return;const n=round(s.length/9);for(let i=0;i<=n;i++){const [x,,z]=s.p(s.length*i/n,0);drum(x,z,-.5,LOW-.45,.5,.5,'silver','',10);}});
    const [cx,cz]=[0,1].map(i=>b.ring.reduce((s,p)=>s+p[i],0)/b.ring.length), y=b.h-1.4;
    box(W(rect(cx-16,cx+12,cz-10,cz+8)),y,y+3.2,'vent','roof'); box(W(rect(cx+15,cx+22,cz-8,cz+6)),y,y+2.2,'steel','roof');
    for(let i=0;i<4;i++){const r=[[cx-30+i*3.4,y+.4,cz-12],[cx-27.6+i*3.4,y+1.3,cz-12],[cx-27.6+i*3.4,y+1.3,cz+10],[cx-30+i*3.4,y+.4,cz+10]].map(([u,h,v])=>[u+at.x,h,v+at.z]);if(i<3){face([r[0],r[3],r[2],r[1]],uv('solar'));face(r,uv('steel'));}}
  });
  // Circles of light on the north front of the Krafton Tower, drawn as thin arcs that run over several storeys.
  { const s=sides(W(KRAFTON))[2],L=s.length;
    for(const [a,y,r] of [[L*.24,33,9.5],[L*.52,42,13.5],[L*.79,28,8]]){const n=40,p=(t,q)=>s.p(a+q*cos(t),y+q*sin(t),.2);
      for(let i=0;i<n;i++){if(hash(i,floor(r))<.2)continue;const t=2*PI*i/n,e=t+2*PI/n*.86;face([p(t,r-.28),p(e,r-.28),p(e,r+.28),p(t,r+.28)],uv('orange'));}} }
  for(const [q,text] of [[1,'ALPHADOM']]){const s=sides(W([KRAFTON,ALPHA][q]))[q?1:2],K=.2;write((a,y)=>s.p(s.length-6-a,y,.3),text,K,BLOCKS[q].h-1.2-K*11-.3,'name',1.4);}

  // The ring: a silver tube, glazed on both sides, on slanted columns. Deck 6.6 m above the square.
  { const n=PATH.length,off=(i,d)=>{const a=PATH[(i+n-1)%n],p=PATH[i],c=PATH[(i+1)%n],u=[c[0]-a[0],c[1]-a[1]],l=hypot(...u);return world([p[0]-u[1]/l*d,p[1]+u[0]/l*d]);};
    const H=WIDE/2; // PATH runs with the open square on its left
    for(let i=0;i<n;i++){const j=(i+1)%n,a=off(i,-H),b=off(j,-H),c=off(j,H),d=off(i,H);
      const up=(q,y)=>[q[0],y,q[1]], S=[[a,b],[c,d]];
      face([up(d,DECK-.7),up(c,DECK-.7),up(b,DECK-.7),up(a,DECK-.7)],uv('deck')); face([up(a,HEAD+.5),up(b,HEAD+.5),up(c,HEAD+.5),up(d,HEAD+.5)],uv('silver'));
      face([up(a,DECK),up(b,DECK),up(c,DECK),up(d,DECK)],uv('concrete')); face([up(d,HEAD),up(c,HEAD),up(b,HEAD),up(a,HEAD)],uv('deck'));
      for(const [p,q] of S)for(const s of [strip(p,q),strip(q,p)]){const L=s.length,back=s.dx*(q[0]-p[0])+s.dz*(q[1]-p[1])<0;
        s.surface(0,L,DECK-.7,DECK+.25,back?-.02:.02,uv('silver'));s.surface(0,L,HEAD,HEAD+.5,back?-.02:.02,uv('silver'));s.surface(0,L,HEAD-.16,HEAD,back?-.02:.03,uv('glow'));
        pane([s.p(0,DECK+.25,0),s.p(0,HEAD,0),s.p(L,HEAD,0),s.p(L,DECK+.25,0)],'skin'); detail(()=>bars(s,0,L,DECK,HEAD,2.2,{w:.09,d:back?-.01:.05,name:'silver',ends:false})); s.surface(0,.16,DECK,HEAD,back?-.01:.05,uv('silver'));}
      if(i%2===0){const m=PATH[i],g=G(m[0],m[1]),o=off(i,-H*.72),e=off(i,H*.72),f=world(m);beam([f[0],g-.4,f[1]],up(o,DECK-.6),.5,'silver',8);beam([f[0],g-.4,f[1]],up(e,DECK-.6),.5,'silver',8);}
    } }
  // Square between the towers.
  const inside=(q,x,z)=>{let hit=false;for(let i=0,j=q.length-1;i<q.length;j=i++){const [a,b]=q[i],[c,d]=q[j];if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)hit=!hit;}return hit;};
  const cover=BLOCKS.map(b=>shrink(b.ring,3)); for(const area of [[-120,-42,-8,66],[38,126,-8,62]])pave(area,G,(x,z)=>cover.some(q=>inside(q,x,z)));
  const asset=await pack(k,()=>png({colours:256,dither:.6})), abs=r=>r.map(([x,z])=>[x+site.origin[0],z+site.origin[1]]);
  const plain=[KRAFTON,ALPHA].map((q,i)=>[q,BLOCKS[i].h]), legs=PATH.filter((_,i)=>i%2===0).map(([x,z])=>rect(x-.6,x+.6,z-.6,z+.6));
  const decks=PATH.map((p,i)=>{const c=PATH[(i+1)%PATH.length],l=hypot(c[0]-p[0],c[1]-p[1]),u=[(c[0]-p[0])/l*WIDE/2,(c[1]-p[1])/l*WIDE/2];return [[p[0]+u[1],p[1]-u[0]],[c[0]+u[1],c[1]-u[0]],[c[0]-u[1],c[1]+u[0]],[p[0]-u[1],p[1]+u[0]]];});
  const boxed=q=>rect(min(...q.map(p=>p[0])),max(...q.map(p=>p[0])),min(...q.map(p=>p[1])),max(...q.map(p=>p[1])));
  return {asset,
    coll:[...plain.map(([q,h])=>({pts:shrink(q,2.2),h})),...plain.map(([q,h])=>({pts:q,low:LOW-.5,h})),...decks.map(pts=>({pts,low:DECK-.7,h:HEAD+.5})),...legs.map(pts=>({pts,h:DECK-.7}))],
    far:plain.map(([q,h])=>[shrink(boxed(q),3),h,0x7d929f,2]),
    buildings:BLOCKS.map((b,i)=>({id:b.id,name:b.name,title:b.title,h:b.h,lot:abs(shrink([KRAFTON,ALPHA][i],-2))})),
    notes:'Original procedural model of two towers and the ring of footbridge between four blocks. Plans, 67 and 68 m, 15 storeys and the outline of the bridge follow OpenStreetMap (OpenStreetMap contributors, ODbL). Rounded corners, bands of glass and metal, circles of light and the silver tube follow published photographs, looked at only. Storey heights, height and columns of the bridge, roof gear, rooms and lights are estimates. Names are set in plain block letters, no emblem.'};
}
