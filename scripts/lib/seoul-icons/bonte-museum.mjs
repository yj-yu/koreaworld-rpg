// Bonte Museum in Sangcheon-ri, Andeok-myeon, Jeju: two galleries of exposed
// concrete, opened in 2012, on both sides of a long shallow water court.
// Sources: OpenStreetMap ways 645842838 (Gallery 1), 645842840 (Gallery 2) and
// 645842843 (an unnamed building behind them); three photographs on Wikimedia
// Commons, all of the water court; written descriptions (two storeys each, one
// storey apart in height, low windows of Gallery 1 to a gravel court, deep
// eaves and a glazed side of Gallery 2 to its square court).
// Measured from the photographs with the plan as scale, to about 10 %: the open
// frame over the walkway and its pier in the water, the eave and its columns,
// the glazing line, the tiled wall, the walkway, the bridge, the top of the
// Gallery 1 wall and its end. The distances across the court fit the map
// within half a metre.
// Estimates: every front away from the water court (plain concrete with a few
// small openings), the lower storey of the glazing, the whole wedge building
// behind (only its plan is known), the garden wall that closes the triangle of
// Gallery 1, the steps into the square court, the south-west rim of the pool,
// roofs and lit rooms. The map draws the long arm of Gallery 1 15 m longer than
// the tall wall in the photographs: that part is a low terrace here.
// Simplified: the ground of the game climbs 3 m along the court, which is level
// in reality. The court stands at the height of its upper end, so at the lower
// end the walls go down a storey, as Gallery 1 does by the descriptions.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,hypot,sin,cos,PI,abs}=Math;
// u runs south-east along the water from the north corner of Gallery 1, v from its wall to the south-west.
const O=[-51667.7,472937.1], U=[.677,.736], V=[-.736,.677];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const C=[6,-12];
const LEVEL=389.15;              // floor of the court and the walkway, metres above the sea
const GROUND=387.03;             // ground of the game at C
const WEDGE=[[68.7,-24.1],[92.9,1.3],[97.4,-2.8],[92.4,-7.1],[85.9,-24.5],[77.9,-32.8]].map(([a,b])=>[a-51711.5,b+472923.3]);

export function place() {
  const [x,z]=P(...C), B=LEVEL-GROUND;
  return {
    id:'bonte-museum',near:500,name:'본태박물관',english:'Bonte Museum',gu:'제주 서귀포시',x,z,ground:GROUND,h:fix(B+7.9),r:52,levels3:{base:fix(B)},
    outline:[P(-15,-28.5),P(-15,1),P(-.5,1),P(-.5,24.8),P(8.5,24.8),P(39,7.2),P(39,-1),P(24.5,-28.5),WEDGE[1],WEDGE[2],WEDGE[3],WEDGE[4],WEDGE[5],WEDGE[0]],
    clear:[[...P(2,-12),21],[...P(22,-6),20],[...P(12,8),16],[...P(4,20),9],[...P(34,-10),13],[-51711.5+83,472923.3-14,19]],
    // Grass inside the mapped site east of the drive, an estimate: the land cover data has bare paving
    lawn:[[20,-14],[64,-46],[104,-52],[105,30],[41,85],[24,71],[18,40]].map(([a,b])=>[-51711.5+a,472923.3+b]),
  };
}

export async function build(site) {
  const k=kit(site,[['bare',[146,143,136]],['shade',[104,102,98]],['granite',[158,158,155]],['kerb',[172,170,162]],['steel',[112,122,128]],['frame',[50,54,58],[8,8,9]],['tilecap',[78,79,82]],['ends',[196,196,190]],
    ['gap',[26,28,30]],['bridge',[84,81,78]],['column',[150,146,136]],['ceiling',[118,115,108],[26,23,18]]],.8,256,420);
  const {cell,uv,png,put,detail}=k, {x,z}=site, B=site.levels3.base;
  const m=masonry(k,P,B), {at,side,plane,sheet,flat,area,wall,block}=m;
  const box=(s,l,r,y,Y,d,D,c)=>s.extrusion(l,r,B+y,B+Y,d,D,uv(c));

  // ---- drawings
  // Exposed concrete: boards of 1.8 by 0.9 m, six tie holes each, 5.4 by 2.7 m.
  const noise=(i,j,s,q)=>{const a=i/s,b=j/s,f=floor(a),g=floor(b),t=a-f,w=b-g,h=(p,r)=>hash(p+q*31,r+q*17);return (h(f,g)*(1-t)+h(f+1,g)*t)*(1-w)+(h(f,g+1)*(1-t)+h(f+1,g+1)*t)*w;};
  for(let n=0;n<2;n++)cell('conc'+n,n*254,0,252,126,(u,v,i,j)=>{
    const p=floor(i/83), r=floor(j/41.4), a=i%83, b=j-r*41.4;
    const joint=a<1||b<1, hx=[14,41,69].some(q=>abs(a-q)<1), hy=[10,31].some(q=>abs(b-q)<1);
    const streak=noise(i,0,7,n+4)*.6+noise(i,j,40,n)*.4, tone=mix([133,130,123],[158,154,145],.25+.5*streak+.25*hash(p+n*5,r));
    return pair(tone.map(c=>c*(hx&&hy?.76:joint?.84:.97+.05*hash(i,j))),[4,4,4]);
  });
  // Wall of thin dark tiles laid in pale mortar, 5 by 1.25 m.
  cell('tiles',0,128,252,62,(u,v,i,j)=>{
    const r=floor(j/3), t=(i+floor(hash(r,3)*24)), q=floor(t/24), h=hash(q,r);
    if(j%3===2)return pair([150,147,140].map(c=>c*(.9+.12*hash(i,j))),[4,4,4]);
    return pair((t%24===0?[78,77,76]:h>.88?[88,77,71]:mix([66,65,67],[92,90,89],h)).map(c=>c*(j%3===0?1.06:.94)),[3,3,3]);
  });
  // Paving of the walkway: long slabs across, 3.6 by 2.4 m.
  cell('pave',0,192,124,46,(u,v,i,j)=>{const q=floor(i/30);return pair((i%30===0?[66,63,61]:mix([106,101,96],[120,114,108],hash(q,5))).map(c=>c*(.95+.08*hash(i,j))),[4,4,4]);});
  cell('gravel',126,192,60,46,(u,v,i,j)=>pair(mix([112,111,106],[150,148,141],hash(i,j)*.6+.4*hash(i>>1,(j>>1)+9)),[4,4,4]));
  cell('water',188,192,60,46,(u,v,i,j)=>pair(mix([33,41,47],[45,54,60],noise(i,j*2,12,3)),[7,9,13]));
  cell('roofing',254,192,60,46,(u,v,i,j)=>pair(mix([122,121,116],[138,137,131],.6*noise(i,j,10,2)+.4*hash(i,j)),[4,4,4]));
  // Tall panes of the glazed side, two bays of 1.1 by 2.8 m.
  for(let n=0;n<3;n++)cell('pane'+n,254+n*52,128,50,62,(u,v,i,j)=>{
    const f=i%23<2||i>44||j<2||j>56, bay=floor(i/23), sky=.5*noise(i+j,j,16,n+7);
    return pair(f?[60,64,67]:mix([104,118,124],[44,52,56],min(1,v*.75+sky)),f?[9,9,9]:n===2?[9,11,14]:mix([196,176,134],[104,86,58],v+.1*bay));
  });
  cell('win',410,128,40,40,(u,v,i,j)=>pair(i<2||j<2||i>31||j>31?[60,64,67]:mix([92,106,112],[46,54,58],v),i<2||j<2||i>31||j>31?[8,8,8]:[126,108,76]));

  const CONC=n=>['conc'+n,5.4,2.7,1.8,.9,1/250], TILES=['tiles',5,1.25,5,1.25,1/250], LOW=-5.4;
  const coll=[], far=[], loc=r=>r.map(([a,b])=>[a-x,b-z]);
  const solid=(pts,Y,low=-6.4)=>coll.push({pts:loc(pts).map(p=>p.map(fix)),h:fix(B+Y),low:fix(B+low)});
  const body=(u,v,a,b,Y,low)=>solid(rect(u,v,a,b),Y,low);
  const shape=(u,v,a,b,Y,color,low=-5.8)=>far.push(farBlock(loc(rect(u,v,a,b)),fix(B+Y),color,fix(B+low)));
  let seed=0;
  const concrete=(s,y,Y,holes=[],l=0,r=s.length,d=0)=>wall(s,l,r,y,Y,holes,CONC(++seed%2),'shade',d);
  const floorOf=(u,v,a,b,y,name,w,h,gw=w,gh=h)=>sheet((p,q)=>at(p,q,y),[[u,v],[u,b],[a,b],[a,v]],name,w,h,gw,gh,1/60);
  // Flat roof a little under a plain concrete rim.
  const roof=(u,v,a,b,Y)=>{ const e=.25,t=.3;
    floorOf(u+e,v+e,a-e,b-e,Y-t,'roofing',4,3);
    for(const [s,q] of [[side(a,b,u,b),side(u+e,b-e,a-e,b-e)],[side(u,b,u,v),side(u+e,v+e,u+e,b-e)],[side(u,v,a,v),side(a-e,v+e,u+e,v+e)],[side(a,v,a,b),side(a-e,b-e,a-e,v+e)]]){
      s.cap(0,s.length,B+Y,-e,0,uv('kerb')); q.surface(0,q.length,B+Y-t,B+Y,0,uv('bare')); }
  };
  const W=(c,f,h,w,name='win')=>({c,w,f,h,q:.28,draw:(s,{a,b,d})=>put(s,a,b,B+f,B+h,d,name)});
  const strip=(from,to,f,h,w,gap)=>{const o=[];for(let c=from+w/2;c+w/2<=to+.01;c+=w+gap)o.push(W(c,f,h,w));return o;};

  // ==== Gallery 2, north-east of the water: wing with the open frame ====
  const [Fu,Fa,PIER,END,GLASS,BACK,TOP,SOFFIT]=[-14.1,-6.8,-2.5,-8.5,-18.6,-27.4,7.9,7.45];
  {
    // Pier in the water and the slab over the walkway.
    const q=PIER-.55;
    concrete(side(Fa,PIER,Fu,PIER),-.9,TOP); concrete(side(Fu,q,Fa,q),-.9,SOFFIT);
    for(const s of [side(Fu,PIER,Fu,q),side(Fa,q,Fa,PIER)])concrete(s,-.9,TOP);
    for(const s of [side(Fu,q,Fu,END),side(Fa,END,Fa,q)])concrete(s,SOFFIT,TOP);
    sheet((a,b)=>at(a,b,SOFFIT),[[Fu,END],[Fa,END],[Fa,q],[Fu,q]],'conc0',5.4,2.7,1.8,.9,1/250);
    // The end of the wing behind it is glass between two jambs.
    const g=side(Fa,END,Fu,END), L=g.length;
    concrete(g,LOW,0); for(const [l,r] of [[0,.3],[L-.45,L]])concrete(g,0,SOFFIT,[],l,r);
    g.end(.3,B,B+SOFFIT,0,-.3,uv('shade')); g.end(L-.45,B,B+SOFFIT,-.3,0,uv('shade')); g.cap(.3,L-.45,B,-.3,0,uv('granite'));
    const n=3, w=(L-.75)/n;
    for(let i=0;i<n;i++)for(const [y,Y] of [[0,3.75],[3.95,SOFFIT]])put(g,.3+i*w,.3+(i+1)*w,B+y,B+Y,-.3,'pane'+(y?i%2:2),.04,.46);
    box(g,.3,L-.45,3.75,3.95,-.3,-.14,'frame'); detail(()=>{for(let i=0;i<=n;i++)box(g,max(.3,.26+i*w),min(L-.45,.34+i*w),0,SOFFIT,-.3,-.16,'frame');});
    plane([at(Fu,END,SOFFIT),at(Fa,END,SOFFIT),at(Fa,END-.3,SOFFIT),at(Fu,END-.3,SOFFIT)],'shade',[0,-1,0]);
    // Court side with its pair of rain pipes, and the plain outer side.
    const s=side(Fa,BACK,Fa,END); concrete(s,LOW,TOP);
    detail(()=>{for(const o of [-.11,.11])box(s,s.length-2.2+o-.06,s.length-2.2+o+.06,-.2,TOP-.05,.02,.14,'steel');});
    const t=side(Fu,END,Fu,BACK); concrete(t,LOW,TOP,[W(12.6,1,3,1.2),W(12.6,4.4,6.2,1.2)]);
    concrete(side(Fu,BACK,Fa,BACK),LOW,TOP);
    roof(Fu,BACK,Fa,PIER,TOP);
    body(Fu,BACK,Fa,END,TOP); body(Fu,q,Fa,PIER,TOP); body(Fu,END,Fa,q,TOP,SOFFIT);
    shape(Fu,BACK,Fa,END,TOP,0x96938b); shape(Fu,q,Fa,PIER,TOP,0x96938b); shape(Fu,END,Fa,q,TOP,0x96938b,SOFFIT);
  }
  // ==== Gallery 2: glazed wing under the deep eave ====
  const E=23.5, EAVE=-13.3, RT=6.65, RS=6.25;
  {
    const g=side(E-.4,GLASS,Fa,GLASS), L=g.length, n=24, w=L/n;
    concrete(g,LOW,0);
    for(let i=0;i<n;i+=2)for(const [y,Y,f] of [[0,3.3,0],[3.6,RS,1]]){const h=hash(i,f+3);put(g,i*w,(i+2)*w,B+y,B+Y,0,'pane'+(h>.42?2:h>.2?1:0),.02,.94);}
    box(g,0,L,3.3,3.6,0,.1,'frame'); box(g,0,L,0,.12,0,.08,'frame'); detail(()=>{for(let i=0;i<=n;i++)box(g,max(0,i*w-.035),min(L,i*w+.035),0,RS,0,.1,'frame');});
    // End wall, back, and the slab of the roof.
    const e=side(E,BACK,E,GLASS); concrete(e,LOW,RS); const r=side(E,GLASS,E-.4,GLASS); concrete(r,LOW,RS);
    const b=side(Fa,BACK,E,BACK); concrete(b,LOW,RS,[4,11.5,19,26.5].flatMap(c=>[W(c,4.5,5.6,2.4)]));
    const s1=side(E,EAVE,Fa,EAVE), s2=side(E,BACK,E,EAVE), s3=side(Fa,BACK,E,BACK);
    for(const s of [s1,s2,s3]){const l=s.length;s.surface(0,l,B+RS,B+RT-.1,0,uv('column'));box(s,0,l,RT-.1,RT,-.3,.05,'steel');}
    plane([at(Fa,EAVE,RS),at(E,EAVE,RS),at(E,GLASS,RS),at(Fa,GLASS,RS)],'ceiling',[0,-1,0]);
    floorOf(Fa,BACK,E,EAVE,RT-.02,'roofing',4,3);
    const cols=[]; for(let u=Fa+3.3;u<E-.5;u+=3.3)cols.push(u);
    for(const u of cols){ m.turned(u,-15.5,[[.2,0],[.2,RS]],'bare',10); body(u-.18,-15.68,u+.18,-15.32,RS,-.1); }
    body(Fa,BACK,E,GLASS,RT); body(Fa,GLASS,E,EAVE,RT,RS);
    shape(Fa,BACK,E,GLASS,RT,0x86857f); shape(Fa,GLASS,E,EAVE,RT,0x96938b,RS-.1);
  }
  // Floor of the square court, with steps down to the lawn.
  {
    floorOf(Fa,GLASS,E,-7.45,0,'gravel',2.6,2); floorOf(Fu,END,Fa,-6.85,0,'gravel',2.6,2);
    const s=side(E,GLASS,E,-7.45), L=s.length; box(s,0,L,-2.6,.02,-.3,0,'granite');
    for(let i=1;i<6;i++)box(s,L-6,L-2.5,-2.6,-.2*i,0,.34*i,'granite');
    body(Fa,GLASS,E,-7.45,0,-3); body(Fu,END,Fa,-6.85,0,-3); for(let i=1;i<6;i++)body(E,GLASS+2.5,E+.34*i,GLASS+6,-.2*i,-4);
  }

  // ==== Water, walkway and the wall of tiles ====
  const FARW=36, K=-4.5, HW=-6.85, Y0=-.35;     // far end of the water, edge of the walkway, front of the wall
  {
    floorOf(Fu,-5,FARW,0,Y0,'water',12,9);
    // Slab with a pale kerb over a dark gap.
    floorOf(Fu,HW,FARW,K-.3,0,'pave',3.7,2.4); const s=side(FARW,K,Fu,K), L=s.length;
    s.surface(0,L,B-.24,B,0,uv('kerb')); s.cap(0,L,B,-.3,0,uv('kerb')); s.cap(0,L,B-.24,0,-.4,uv('gap')); s.surface(0,L,B+Y0-.1,B-.24,-.4,uv('gap'));
    body(Fu,HW,FARW,K,0,-3); body(Fu,K,FARW,0,Y0,-3);
    // Bridge to Gallery 1 and the fence of steel bars.
    block(13,K,14.9,.1,-.2,.005,'bridge',{under:'gap'}); block(14.62,K,14.9,0,-.2,.03,'kerb',{under:'gap'}); body(13,K,14.9,.1,0,-.3);
    detail(()=>{const n=36; block(14.74,K+.02,14.8,-.02,1.06,1.1,'steel',{under:'steel'}); block(14.74,K+.02,14.8,-.02,.08,.12,'steel',{under:'steel'});
      for(let i=0;i<=n;i++){const v=K+.04+i*(-K-.1)/n;block(14.745,v-.014,14.795,v+.014,.03,1.08,'steel');}});
    body(14.72,K,14.82,0,1.1,0);
    // Low concrete wall at the head of the pool, and the plain rim beside it.
    const h=2.7;
    { const u0=Fu-.4, inner=side(Fu,END,Fu,.3), outer=side(u0,.3,u0,END);
      concrete(inner,-.9,h); concrete(outer,LOW,h); concrete(side(Fu,.3,u0,.3),LOW,h); concrete(side(u0,END,Fu,END),LOW,h);
      plane([at(u0,END,h),at(Fu,END,h),at(Fu,.3,h),at(u0,.3,h)],'kerb'); body(u0,END,Fu,.3,h); }
    block(Fu,0,0,.3,LOW,.3,'bare',{top:'kerb'}); body(Fu,0,0,.3,.3);
  }
  // Tiled wall on a granite foot. Heights from y0: foot .42, tiles to 1.67, cap to 2.1.
  const tiled=(u,v,a,b,y0,ends=[1,1],foot=LOW)=>{ // axis from (u,v) to (a,b), .56 m thick
    const l=hypot(a-u,b-v), d=[(a-u)/l,(b-v)/l], n=[-d[1],d[0]], T=.28, q=(p,o)=>[u+d[0]*p+n[0]*o,v+d[1]*p+n[1]*o];
    const faces=[side(...q(l,T),...q(0,T)),side(...q(0,-T),...q(l,-T))], yE=y0+1.7, yR=y0+2.06;
    for(const s of faces){
      s.surface(0,l,B+foot,B+y0+.42,.04,uv('granite')); s.cap(0,l,B+y0+.42,0,.04,uv('granite'));
      area(s,0,l,y0+.42,y0+1.67,0,['tiles',5,1.25,5,1.25,1/250]);
      s.cap(0,l,B+yE-.03,.2,0,uv('shade')); s.surface(0,l,B+yE-.03,B+yE+.05,.2,uv('tilecap'));
      // Sloping tiles with their round covers and whitened ends.
      face4(s,l,yE+.05,.2,yR,-T);
      detail(()=>{
        for(let c=.14;c<l-.08;c+=.215){
          const p=(o,t,h)=>s.p(c+o,B+yE+.05+(yR-yE-.05)*t+h,.2-(.2+T)*t), r=.062;
          k.face([p(-r,0,0),p(-r,.94,0),p(0,.94,.07),p(0,0,.07)],uv('tilecap')); k.face([p(0,0,.07),p(0,.94,.07),p(r,.94,0),p(r,0,0)],uv('tilecap'));
          const f=(i)=>s.p(c-.07*cos(PI/4*i),B+yE+.045+.07*sin(PI/4*i),.225);
          k.face([f(0),f(1),f(2),f(3)],uv('ends')); k.face([f(4),f(5),f(6),f(7)],uv('ends')); k.face([f(0),f(3),f(4),f(7)],uv('ends'));
        }
        // Round white inlays, in three heights.
        for(let i=0,c=.9;c<l-.4;c+=1.25+.5*hash(i,8),i++){
          const y=y0+[.72,1.36,1.02,1.5,.8][i%5], f=t=>s.p(c-.095*cos(PI/4*t),B+y+.095*sin(PI/4*t),.035);
          k.face([f(0),f(1),f(2),f(3)],uv('ends')); k.face([f(4),f(5),f(6),f(7)],uv('ends')); k.face([f(0),f(3),f(4),f(7)],uv('ends'));
        }
      });
    }
    // Ridge roll and closed ends.
    const R=(p,o,y)=>{const [e,f]=q(p,o);return at(e,f,y);}, up=[0,1,0];
    for(const e of [-1,1]){const w=[n[0]*e*U[0]+n[1]*e*V[0],.5,n[0]*e*U[1]+n[1]*e*V[1]];plane([R(0,e*.1,yR-.05),R(l,e*.1,yR-.05),R(l,e*.045,yR+.08),R(0,e*.045,yR+.08)],'tilecap',w);}
    plane([R(0,-.045,yR+.08),R(l,-.045,yR+.08),R(l,.045,yR+.08),R(0,.045,yR+.08)],'tilecap',up);
    [[0,-1],[l,1]].forEach(([p,e],i)=>{ if(!ends[i])return; const w=[e*(d[0]*U[0]+d[1]*V[0]),0,e*(d[0]*U[1]+d[1]*V[1])];
      plane([R(p,-T,foot),R(p,T,foot),R(p,T,yE),R(p,-T,yE)],'granite',w); plane([R(p,-T-.2,yE+.02),R(p,T+.2,yE+.02),R(p,0,yR+.06)],'tilecap',w); });
    const c=[q(l,T),q(0,T),q(0,-T),q(l,-T)].map(p=>P(...p)); solid(c,y0+2,foot-.3);
  };
  function face4(s,l,y,d,Y,D){ const a=[s.p(0,B+y,d),s.p(l,B+y,d),s.p(l,B+Y,D),s.p(0,B+Y,D)]; plane(a,'tilecap',[0,1,0]); }
  tiled(-12.6,HW-.28,FARW+.56,HW-.28,0);
  // Across the far end it steps down to the south-west.
  tiled(FARW+.28,HW,FARW+.28,1.85,0); tiled(FARW+.28,1.85,FARW+.28,5.6,-.6); tiled(FARW+.28,5.6,FARW+.28,8.6,-1.05);
  shape(-12.6,HW-.56,FARW+.56,HW,1.9,0x4b4b4d,-1); shape(FARW,HW,FARW+.56,1.85,1.9,0x4b4b4d,-1);

  // ==== Gallery 1, south-west of the water, one storey lower ====
  {
    const H=3.4, L1=23, w=7.8, d=6.8, c=24.2, low=-2.3;   // low: floor of its lower storey, near the ground of the gravel court
    // Wall in the water, with the door at the bridge.
    concrete(side(L1,-0,L1,d),LOW,H);
    const n=side(0,0,L1,0); concrete(n,LOW,H,[{c:13.95,w:1.5,f:0,h:2.45,q:.45,floor:'granite',draw:(s,{a,b,d:e})=>put(s,a,b,B,B+2.45,e,'pane0',.04,.92)}]);
    concrete(side(0,c,0,0),LOW,H,[W(16.5,1.1,2.1,1.8),W(7.5,1.1,2.1,1.8)]);                            // north-west side
    concrete(side(w,c,0,c),LOW,H);
    // Court sides: long low windows by the gravel.
    concrete(side(w,d,w,c),LOW,H,strip(2,15.2,low+.15,low+1.05,2.1,.12)); concrete(side(L1,d,w,d),LOW,H,strip(1.6,13.4,low+.5,low+1.4,2.1,.12));
    roof(0,0,w,c,H); roof(w,0,L1,d,H);
    body(0,0,w,c,H); body(w,0,L1,d,H); shape(0,0,w,c,H,0x96938b); shape(w,0,L1,d,H,0x96938b);
    // Low rest of the long arm, and the granite rim of the pool.
    block(L1,.3,FARW,d,LOW,-.12,'granite',{top:'granite'}); floorOf(L1,.3,FARW,d,-.1,'pave',3.7,2.4); block(L1,0,FARW,.3,LOW,.12,'granite'); body(L1,0,FARW,d,-.1);
    // Garden wall along the open side of the triangle.
    const a=[w+1.7,c-1], b=[FARW-.4,d+.6], l=hypot(b[0]-a[0],b[1]-a[1]), t=[(b[0]-a[0])/l,(b[1]-a[1])/l], o=[-t[1]*.3,t[0]*.3], a2=[a[0]-o[0],a[1]-o[1]], b2=[b[0]-o[0],b[1]-o[1]], y=1;
    for(const [p,q] of [[b,a],[a,a2],[a2,b2],[b2,b]])concrete(side(...p,...q),LOW,y);
    plane([a,b,b2,a2].map(p=>at(...p,y)),'kerb'); solid([b,a,a2,b2].map(p=>P(...p)),y);
  }
  // ==== Wedge building behind, known from its plan alone ====
  {
    const H=7.4, r=WEDGE, area2=r.reduce((s,p,i)=>{const q=r[(i+1)%r.length];return s+p[0]*q[1]-q[0]*p[1];},0), ring=area2>0?r:[...r].reverse();
    ring.forEach((p,i)=>{const q=ring[(i+1)%ring.length], s=k.strip(p,q), l=s.length;
      concrete(s,LOW,H,l>30?[6,13,20,27].map(c=>W(c,5.6,6.9,2)):[]); box(s,0,l,H-.02,H+.1,-.3,.0,'kerb');});
    const xy=([a,b])=>[a,B+H,b];
    // Fan from the straight long side: the plan is convex but for one flat corner.
    const c=ring.map(xy), g=ring.reduce((s,p)=>[s[0]+p[0]/ring.length,s[1]+p[1]/ring.length],[0,0]), mid=[g[0],B+H,g[1]];
    c.forEach((p,i)=>plane([p,c[(i+1)%c.length],mid],'shade'));
    solid(ring,H); const [p,q]=WEDGE;
    const e=hypot(q[0]-p[0],q[1]-p[1]), dx=(q[0]-p[0])/e, dz=(q[1]-p[1])/e, j=(a,b)=>[p[0]+dx*a+dz*b,p[1]+dz*a-dx*b];
    far.push(farBlock(loc([j(0,12.5),j(24,12.5),j(24,0),j(0,0)]),fix(B+H),0x8f8c85,fix(B-5.8)));
    far.push(farBlock(loc([j(24,6),j(e,6),j(e,0),j(24,0)]),fix(B+H),0x8f8c85,fix(B-5.8)));
  }
  const asset=await pack(k,png);
  return {asset,coll,far};
}
