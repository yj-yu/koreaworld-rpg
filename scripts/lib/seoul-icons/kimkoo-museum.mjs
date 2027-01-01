// Kim Koo Museum and Library beside Hyochang Park, opened in October 2002.
// Sources: the outline of the game lot (it agrees with the OpenStreetMap way but
// for a shift of 7 m), one photograph from the south-east on Wikimedia Commons
// and published notes: two storeys and a basement, 9,683 m2. A camera solved
// from the photograph on the width of the hall gives the portico, its six
// columns, the attic, the canopy of the wing and its columns, to about 0.5 m.
// Photographs of the hall inside show the long rooflight on its axis.
// Estimates: everything south of the third column of the wing, the north,
// south and west sides, all roofs, the terrace beyond the photograph, the
// words on the sign post and the lit rooms.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { signStrips } from '../sign-strokes.mjs';
import { farBlock, fix } from './shared.mjs';

const {floor,min,max,cos,sin,PI}=Math;
// North-east corner of the hall. a runs south along the front, b out of the front, in metres.
const O=[-1602.2,2434.4], S=[-.4567,.8896], F=[.8896,.4567], AT=[45,-24], FLOOR=43.5;
const W=([a,b])=>[O[0]+S[0]*a+F[0]*b,O[1]+S[1]*a+F[1]*b];
// Clockwise: sides front, south, back, north.
const rect=(a,b,A,B)=>[[a,B],[A,B],[A,b],[a,b]];
const HALL=37.7, DEEP=-48.6, END=98.9, TAIL=111.5, REAR=-57.4, GLASS=-19, EAVE=-14.2, MID=HALL/2;
const SOFFIT=11.25, TOP=15.6, POD=1.5, POD_B=-12.4, TERRACE=72, EDGE=5.5, STEPS=[-3,31], RISE=.165, TREAD=.38, N=10;

export function place(heightAt) {
  const [x,z]=W(AT).map(fix), base=fix(FLOOR-heightAt(x,z));
  return {
    id:'kimkoo-museum',near:700,name:'백범김구기념관',english:'Kim Koo Museum & Library',gu:'용산구',x,z,h:fix(base+TOP),r:68,
    levels3:{base},
    tile:'-4_4',
    parcels:[{index:22,was:7.8,h:5.6,tint:[176,178,178],at:[-1653.8,2472.1],
      key:'e5c3e6d9fe62472248d1a6c89488f23937ef4c0633d16997cdf2b99449890265',
      pts:[[8,-20],[48,-24],[94,-24],[94,-44],[8,-44]].map(p=>W(p).map(fix))}],
    pins:[{x:fix(W([MID,-20])[0]),z:fix(W([MID,-20])[1]),h:TOP,name:'백범김구기념관',english:'Kim Koo Museum & Library'}],
  };
}

const glyphs={
  백:'11 15 55 51/13 53/90 96/d0 d6/93 d3/28 b8 bc',범:'11 15 65 61/13 63/c0 c6/93 c3/28 b8 bb 2b 28',김:'11 71 74 65/b0 b6/28 b8 bb 2b 28',
  구:'21 a1 a5/07 c7/67 6b',기:'11 71 74 65 2a/b0 bb',념:'11 15 65/b0 b6/82 b2/84 b4/28 b8 bb 2b 28',관:'11 71 74/43 46/06 86/b0 b8/b4 d4/28 2b bb',
};

export async function build(site) {
  const k=kit(site,[['white',[196,198,196],[74,72,64]],['shade',[118,120,121]],['blue',[52,92,140],[34,62,98]],['post',[44,47,52]],['coping',[164,167,168]],['lamp',[214,214,206],[255,244,214]],['steel',[140,145,150]],['tread',[170,168,162]],['riser',[142,143,141]],['under',[200,201,198],[34,32,27]],['trim',[178,180,180]]],.62,512);
  const {cell,uv,png,strip,face,put,box,detail}=k, {x,z}=site, B=site.levels3.base;
  const sides=ring=>ring.map((p,i)=>strip(W(p),W(ring[(i+1)%ring.length])));
  const wallOf=(p,q)=>strip(W(p),W(q));

  // Pale granite: eight blocks by twenty courses, 9.6 by 9.4 m.
  // A rim of the same tone keeps darker drawings out of its small mip levels.
  for(const [i,q] of [[0,0,250,6],[0,250,250,6],[0,6,6,244]].entries())cell('rim'+i,...q,()=>pair([183,186,186],[5,5,6]));
  cell('stone',6,6,244,244,(u,v,i,j)=>{
    const row=floor(((j+6)%240)/12), a=(i+8+(row%2)*15)%240, c=floor(a/30), joint=j%12===6||a%30===0;
    const tone=.965+.045*hash(c+3,row)+.012*hash(i>>1,j>>1);
    return pair([190,193,193].map(q=>q*(joint?.86:tone)),[5,5,6]);
  });
  // Large polished slabs with drifting grey veins, 10.4 by 11.3 m.
  cell('marble',250,0,162,180,(u,v,i,j)=>{
    const w=v*7+1.4*sin(u*5+v*3)+.6*sin(u*13-v*6), vein=Math.abs(sin(w*2.1+1.1*sin(u*4.2-v*5))), fine=Math.abs(sin(w*5.3+u*9));
    const c=[190,193,194].map(q=>q*(.985-.075*max(0,1-vein*7)-.03*max(0,1-fine*5)+.02*hash(i>>3,j>>3)));
    return pair(i%40===20||j%44===22?c.map(q=>q*.93):c,[7,7,8]);
  });
  // Glass of the wing, 5 m by 6 m: four panes and a transom.
  for(let n=0;n<3;n++)cell('glass'+n,416,n*162,92,160,(u,v,i,j)=>{
    if(i%22<1||j<1||j===54||j===55)return pair([172,176,178],[16,16,17]);
    const pane=floor(i/22), high=j<54;
    // The panes mirror sky above and trees below.
    let day=mix([150,168,182],[92,106,110],min(1,v*1.7));
    if(v>.42){const t=hash((i+n*31)>>3,(j>>3)+n);day=mix(day,[76,88,72],.2+.4*t);}
    else if(hash((i+n*17)>>4,j>>3)>.6)day=mix(day,[182,192,198],.35);
    if(hash(pane,n+4)>.7)day=mix(day,[60,68,74],.3);
    let night=mix([186,170,132],[104,92,70],v);
    if(high&&j<16)night=[208,192,152];
    if(!high&&hash(pane+n*4,2)>.55)night=mix(night,[60,54,44],.6);
    if(n===2)night=[17,18,21];
    return pair(day,night);
  });
  // Plain hall front behind the columns: tall panels, 10 by 7 m.
  cell('back',250,184,162,124,(u,v,i,j)=>pair([172,175,176].map(q=>q*(i%27===13?.8:j%30===15?.9:.97+.04*hash(floor(i/27),floor(j/30)))),[13,12,11]));
  // Doors, 12.9 by 4.3 m.
  cell('door',0,256,204,72,(u,v,i,j)=>{
    const m=i%25;
    if(m<1||j<1||j===20||j===21||j>70)return pair([92,96,100],[14,13,12]);
    if(j>21&&(m===11||m===14)&&j>38&&j<54)return pair([170,174,176],[120,112,92]);
    if(j>21&&(m===12||m===13))return pair([70,74,78],[12,12,11]);
    return pair(mix([78,88,94],[46,52,56],v),j<20?[176,158,118]:mix([222,204,160],[118,104,78],v));
  });
  // Metal fascia, 6.64 by 1.7 m, one sheet to 0.83 m.
  cell('fascia',208,312,204,60,(u,v,i,j)=>pair([176,180,184].map(q=>q*(i%25===12?.78:.975+.03*hash(floor((i+13)%200/25),1))),[5,5,6]));
  // Granite of the terrace, 6 by 3 m.
  cell('base',0,328,124,64,(u,v,i,j)=>{
    const joint=i%24===12||j%15===7;
    return pair([160,156,150].map(q=>q*(joint?.87:.95+.06*hash(floor(i/24),floor(j/15))+.03*hash(i,j))),[5,5,5]);
  });
  cell('pave',128,376,124,64,(u,v,i,j)=>pair([164,162,156].map(q=>q*(i%20===10||j%20===10?.92:.95+.05*hash(floor(i/20),floor(j/20)+5)+.03*hash(i,j+9))),[8,8,8]));
  cell('roof',0,396,124,64,(u,v,i,j)=>pair([138,140,138].map(q=>q*(i%40===20?.9:.95+.08*hash(i>>2,j>>2))),[3,3,4]));
  // Ribbon of six windows, 9 by 1.8 m.
  for(let n=0;n<2;n++)cell('win'+n,256,376+n*42,156,40,(u,v,i,j)=>{
    if(i%25<2||j<2||j>33)return pair([112,117,122],[8,8,9]);
    const p=floor(i/25), blind=hash(p,n)>.6?.3+.4*hash(p,n+5):0;
    let day=mix([86,100,112],[46,56,64],v); if(v<blind)day=mix(day,[172,172,164],.6);
    return pair(day,hash(p+n*7,3)>.64?mix([214,200,164],[128,114,86],v):[9,11,14]);
  });
  cell('sky',128,444,124,48,(u,v,i,j)=>pair(i%15<1||j%22===0?[150,154,158]:mix([112,136,150],[140,160,170],hash(floor(i/15),floor(j/22))),i%15<1||j%22===0?[20,20,20]:[108,102,86]));

  // A drawing of w by h metres, kept on one grid from y0 so that neighbours match.
  const skin=(name,w,h,y0=0)=>(s,l,r,y,Y,d=0,u0=0)=>{
    for(let a=l+u0;a<r+u0-.005;){const p=floor(a/w+1e-6)*w, e=min(r+u0,p+w);
      for(let b=y;b<Y-.005;){const q=y0+floor((b-y0)/h+1e-6)*h, t=min(Y,q+h);
        put(s,a-u0,e-u0,B+b,B+t,d,name,(a-p)/w,(e-p)/w,(b-q)/h,(t-q)/h); b=t;}
      a=e;}
  };
  const stone=skin('stone',9.6,9.4), base=skin('base',6,3), back=skin('back',9.9,6.9), fascia=skin('fascia',6.64,1.7,7.5);
  const top=(s,l,r,y,d,D,c)=>s.cap(l,r,B+y,d,D,uv(c)), under=(s,l,r,y,d,D,c)=>s.cap(l,r,B+y,D,d,uv(c));
  // Level surface over a rectangle, up or down, with a drawing of w by h metres.
  const level=([[a0],[,b1],[a1],[,b0]],y,name,w=1e3,h=1e3,down=false)=>{
    for(let a=a0;a<a1-.01;a+=w)for(let b=b0;b<b1-.01;b+=h){
      const c=min(a1,a+w), d=min(b1,b+h), q=[[a,d],[c,d],[c,b],[a,b]].map(p=>{const [m,n]=W(p);return [m,B+y,n];});
      const [i,,j]=uv(name), f=w>999?[1,1]:[(c-a)/w,(d-b)/h], U=i[0]+(j[0]-i[0])*f[0], V=i[1]+(j[1]-i[1])*f[1];
      const t=[[i[0],V],[U,V],[U,i[1]],i.slice(0,1).concat(i[1])];
      down?face(q,t):face([...q].reverse(),[...t].reverse());
    }
  };
  const flat=(ring,y,name)=>level(ring,y,name,name==='roof'?12:name==='pave'?7.2:1e3,name==='roof'?6:name==='pave'?3.6:1e3);
  const solid=(ring,y,Y,c,cap=c)=>{for(const s of sides(ring))s.surface(0,s.length,B+y,B+Y,0,uv(c));flat(ring,Y,cap);};

  // Column of n sides, blocks as in the walls, with a shadow gap under the soffit.
  const column=(a,b,r,y,Y,n)=>{
    const p=i=>[a-r*cos(i*2*PI/n),b+r*sin(i*2*PI/n)], turn=3.6/n;
    for(let i=0;i<n;i++){
      const P=W(p(i)),Q=W(p(i+1));
      stone(strip(P,Q),0,Math.hypot(Q[0]-P[0],Q[1]-P[1]),y,Y,0,i*turn);
    }
    const m=n;
    detail(()=>{for(let i=0;i<m;i++){const q=j=>[a-(r+.09)*cos(j*2*PI/m),b+(r+.09)*sin(j*2*PI/m)], s=wallOf(q(i),q(i+1));
      s.surface(0,s.length,B+y,B+y+.16,0,uv('coping'));top(s,0,s.length,y+.16,-.1,0,'coping');}});
  };

  // ---- Memorial hall ----
  const JAMB=[1.4,8.2,10.2], BACK=-10, NOOK=-8;
  {
    const [,s,r,n]=sides(rect(0,DEEP,HALL,0));
    stone(s,0,s.length,-4,SOFFIT); stone(n,0,n.length,-4,SOFFIT); stone(r,0,r.length,-4,SOFFIT);
    // Ends of the side walls, then the marble that flares in to the doors.
    for(const m of [0,1]){
      const at=(p,q)=>m?[HALL-p,q]:[p,q], line=(p,q)=>m?wallOf(q,p):wallOf(p,q);
      const w=line(at(0,0),at(JAMB[0],0)), f=line(at(JAMB[0],0),at(JAMB[1],NOOK)), e=line(at(JAMB[1],NOOK),at(JAMB[2],NOOK)), g=line(at(JAMB[2],NOOK),at(JAMB[2],BACK));
      stone(w,0,w.length,-4,SOFFIT); put(f,0,f.length,B,B+SOFFIT,0,'marble',m,1-m);
      back(e,0,e.length,0,SOFFIT); back(g,0,g.length,0,SOFFIT);
    }
    const b=wallOf([JAMB[2],BACK],[HALL-JAMB[2],BACK]), l=b.length, D=[(l-12.9)/2,(l+12.9)/2], H=4.3;
    back(b,0,D[0],0,SOFFIT); back(b,D[1],l,0,SOFFIT); back(b,D[0],D[1],H,SOFFIT);
    put(b,D[0],D[1],B,B+H,-.6,'door'); under(b,D[0],D[1],H,-.6,0,'shade');
    b.end(D[0],B,B+H,0,-.6,uv('shade')); b.end(D[1],B,B+H,-.6,0,uv('shade'));
    box(b,D[0]-.3,D[1]+.3,B+H,B+H+.32,0,.9,'steel');
    // Five shallow piers carry the panels up to the soffit.
    detail(()=>{for(let i=0;i<=4;i++){const m=D[0]+i*12.9/4;box(b,m-.14,m+.14,B+H+.32,B+SOFFIT,0,.1,'coping');}});
    for(const c of [5.06,9.22,13.38])for(const m of [-1,1])column(MID+m*c,-.86,.84,0,SOFFIT,18);
    // Soffit in strips between beams, and its lamps.
    level(rect(0,BACK,HALL,0),SOFFIT,'under',1e3,1e3,true);
    detail(()=>{for(let i=0;i<8;i++)for(const q of [-2.6,-6.2]){const a=MID+(i-3.5)*3.6;level(rect(a-.16,q-.16,a+.16,q+.16),SOFFIT-.02,'lamp',1e3,1e3,true);}});

    // Attic: a lower band, plain courses set back a little, a shadow line and a coping.
    for(const [o,y,Y,kind] of [[.92,SOFFIT,12.2,0],[.8,12.2,15.1,0],[.7,15.1,15.22,1],[.84,15.22,TOP,2]]){
      for(const s of sides(rect(-o,DEEP-o,HALL+o,o))){
        if(kind)s.surface(0,s.length,B+y,B+Y,0,uv(kind===1?'shade':'trim'));else stone(s,0,s.length,y,Y);
        if(o===.92){under(s,0,s.length,y,-.95,0,'under');top(s,.1,s.length-.1,Y,-.12,0,'trim');}
        if(kind===2){under(s,0,s.length,y,-.14,0,'shade');top(s,0,s.length,Y,-.5,0,'coping');}
      }
    }
    const q=.34, R=rect(q,DEEP-.84+.5,HALL-q,q), i=[...R].reverse();
    i.forEach((p,j)=>{const s=wallOf(p,i[(j+1)%4]);s.surface(0,s.length,B+14.6,B+TOP,0,uv('trim'));});
    flat(R,14.6,'roof');
    // Rooflight over the statue.
    const L=rect(MID-3.6,-42,MID+3.6,-15);
    solid(L,14.6,15.35,'coping'); for(let j=0;j<3;j++)level(rect(MID-3.2,-41.6+j*8.8,MID+3.2,-32.8+j*8.8),15.38,'sky',6.4,8.8);
    for(const [a,b0] of [[6,-24],[31,-38]])solid(rect(a-1.6,b0-1.2,a+1.6,b0+1.2),14.6,15.5,'steel');
    // Buttress on the south side where the wing begins: it leans out upwards.
    const P=(a,y,b1)=>{const [m,n]=W([a,b1]);return [m,B+y,n];}, h=SOFFIT, [b0,b1]=[-14.2,-11], t=uv('trim');
    const lo=HALL+.35, hi=HALL+1.02, u=uv('stone',.05,.4,1,.0);
    face([P(HALL,0,b1),P(HALL,h,b1),P(hi,h,b1),P(lo,0,b1)],t);
    face([P(lo,0,b1),P(hi,h,b1),P(hi,h,b0),P(lo,0,b0)],u); face([P(lo,0,b0),P(hi,h,b0),P(HALL,h,b0),P(HALL,0,b0)],t);
  }

  // ---- Low wing ----
  const HEAD=7.5, FACE=9.2, LOFT=-17, ROOF=10.5, COLS=Array.from({length:8},(_,i)=>44.8+i*7.05).filter(a=>a<END-2);
  {
    const g=wallOf([HALL,GLASS],[END-.9,GLASS]), l=g.length;
    // Bays of glass between square piers.
    let a=0; const piers=COLS.map(c=>c+2.4-HALL).filter(c=>c<l-2);
    for(const [i,p] of [...piers,l+.45].entries()){
      const e=min(l,p-.45);
      const n=max(1,Math.round((e-a)/1.28));
      for(let q=0;q<n;q+=4){const m=min(n,q+4), w=(e-a)/n;put(g,a+q*w,a+m*w,B+POD,B+HEAD,0,'glass'+floor(hash(i,q+1)*3),0,(m-q)/4);}
      // Real mullions stand before the drawn ones.
      detail(()=>{for(let q=0;q<=n;q++){const m=a+(e-a)*q/n, L=max(0,m-.035), R=min(l,m+.035), c=uv('steel');
          g.surface(L,R,B+POD,B+HEAD,.13,c);if(q)g.end(L,B+POD,B+HEAD,0,.13,c);if(q<n)g.end(R,B+POD,B+HEAD,.13,0,c);}
        for(const [y,h] of [[3.88,.1],[0,.12]]){g.surface(a,e,B+POD+y,B+POD+y+h,.11,uv('steel'));if(y)under(g,a,e,POD+y,0,.11,'steel');}});
      if(p<l){stone(wallOf([HALL+p-.45,GLASS+.35],[HALL+p+.45,GLASS+.35]),0,.9,POD,HEAD);
        g.end(p-.45,B+POD,B+HEAD,0,.35,uv('trim')); g.end(p+.45,B+POD,B+HEAD,.35,0,uv('trim'));}
      a=p+.45;
    }
    COLS.forEach(c=>column(c,EAVE-1.15,.56,POD,HEAD,12));
    level(rect(HALL,GLASS,END,EAVE),HEAD,'under',1e3,1e3,true);
    const f=wallOf([HALL,EAVE],[END,EAVE]), s=wallOf([END,EAVE],[END,-18.5]);
    fascia(f,0,f.length,HEAD,FACE); fascia(s,0,s.length,HEAD,FACE);
    for(const q of [f,s]){box(q,0,q.length,B+FACE,B+FACE+.12,-.3,.06,'coping');box(q,0,q.length,B+HEAD-.06,B+HEAD+.1,-.2,.05,'steel');}
    level(rect(HALL,LOFT,END,EAVE),FACE+.02,'roof',12,6);
    // Upper band, set back.
    const loft=rect(HALL,DEEP,END,LOFT), [lf,ls,lb]=sides(loft);
    for(const q of [lf,ls,lb]){stone(q,0,q.length,FACE-1.6,ROOF);box(q,0,q.length,B+ROOF,B+ROOF+.14,-.4,.05,'coping');
    }
    stone(lb,lb.length-8.3,lb.length,-4,FACE-1.6);
    level(loft,ROOF-.02,'roof',12,6);
    for(const [p,q,w,d,h] of [[52,-32,5,3.4,1.6],[60,-36,2.4,2.4,1.2],[84,-30,7,3,1.7]])solid(rect(p,q,p+w,q+d),ROOF-.1,ROOF+h,'steel','coping');
    // Closing wall of the porch in the south.
    const wall=sides(rect(END-.9,GLASS,END,EAVE-.35)); stone(wall[0],0,.9,-4,HEAD); stone(wall[1],0,wall[1].length,-4,HEAD); stone(wall[3],0,wall[3].length,POD,HEAD);
  }

  // ---- Back range and south block ----
  {
    const H=9.2, ring=[[END,-18.5],[TAIL,-18.5],[TAIL,REAR],[46,REAR],[46,DEEP],[END,DEEP]], T=sides(ring);
    const wall=(s,l,r,holes)=>{ // [left, right, foot, head]
      let at=l;
      for(const [a,b,rows] of holes){
        stone(s,at,a,-4,H); let y=-4;
        for(const [q,f,h] of rows){stone(s,a,b,y,f);put(s,a,b,B+f,B+h,-.32,'win'+q,0,(b-a)/9);
          s.end(a,B+f,B+h,0,-.32,uv('shade'));s.end(b,B+f,B+h,-.32,0,uv('trim'));under(s,a,b,h,-.32,0,'shade');
          box(s,a-.08,b+.08,B+f-.14,B+f,-.32,.08,'coping');y=h;}
        stone(s,a,b,y,H); at=b;
      }
      stone(s,at,r,-4,H);
    };
    const bays=(l,n,seed)=>Array.from({length:n},(_,i)=>{const w=l/n;const c=w*(i+.5), h=min(4.5,w*.36);return [c-h,c+h,[[hash(i,seed)>.5?1:0,1.4,3.2],[hash(i,seed+1)>.5?1:0,5.4,7.2]]];});
    wall(T[0],0,T[0].length,[[3.3,9.3,[[0,2.6,4.4],[1,5.8,7.6]]]]);
    wall(T[1],0,T[1].length,bays(T[1].length,3,2)); wall(T[2],0,T[2].length,bays(T[2].length,5,6)); stone(T[3],0,T[3].length,-4,H);
    for(const i of [0,1,2,3]){const s=T[i];box(s,-.05,s.length+.05,B+H,B+H+.22,-.45,.07,'coping');base(s,0,s.length,-4,.35,.09);top(s,0,s.length,.35,0,.09,'coping');}
    level(rect(END,DEEP,TAIL,-18.5),H-.02,'roof',12,6); level(rect(46,REAR,TAIL,DEEP),H-.02,'roof',12,6);
    // Tall slits in the blind north side of the hall.
    const n=wallOf([0,DEEP],[0,0]);
    for(const m of [8,13,18]){box(n,m-.55,m+.55,B+1.6,B+8.2,0,.1,'coping');n.surface(m-.38,m+.38,B+1.8,B+8,.11,uv('post'));}
    const w=wallOf([HALL,DEEP],[0,DEEP]); base(w,0,w.length,-4,.2,.08);top(w,0,w.length,.2,0,.08,'coping');
    base(n,0,n.length,-4,.2,.08);top(n,0,n.length,.2,0,.08,'coping');
  }

  // ---- Terrace, steps and podium ----
  {
    level(rect(STEPS[0],BACK,HALL,EDGE),0,'pave',7.2,3.6); level(rect(HALL,POD_B,TERRACE,EDGE),0,'pave',7.2,3.6);
    // Podium of the wing with steps beside the hall.
    level(rect(HALL,GLASS,END,POD_B),POD,'pave',7.2,3.6);
    const p=wallOf([HALL,POD_B],[END,POD_B]), e=wallOf([END,POD_B],[END,EAVE-.35]); base(p,0,p.length,-4,POD); base(e,0,e.length,-4,POD);
    box(p,0,p.length,B+POD-.14,B+POD+.001,-.1,.06,'coping');
    for(let q=0;q<9;q++){const y=POD-(q+1)*POD/10,d=.32*(q+1);p.surface(2,8,B+y-(q===8?1:.02),B+y,d,uv('riser'));top(p,2,8,y,q?d-.32:-.02,d,'tread');p.surface(2,8,B+y,B+y+POD/10,d-.32,uv('riser'));}
    for(const m of [1.6,8]){const P=(a,y,d)=>p.p(a,B+y,d), r=m+.4, c=uv('trim');
      face([P(m,POD+.3,0),P(r,POD+.3,0),P(r,.35,3.1),P(m,.35,3.1)],c); face([P(m,-1,3.1),P(m,.35,3.1),P(r,.35,3.1),P(r,-1,3.1)],c);
      face([P(m,-1,0),P(m,POD+.3,0),P(m,.35,3.1),P(m,-1,3.1)],c); face([P(r,-1,3.1),P(r,.35,3.1),P(r,POD+.3,0),P(r,-1,0)],c);}
    // Rail along the podium.
    detail(()=>{const l=p.length; for(const y of [.35,.7,1.05])p.extrusion(8.6,l,B+POD+y-.025,B+POD+y+.025,-.24,-.19,uv('steel'));
      for(let m=8.6;m<l;m+=2.2)p.extrusion(m-.025,m+.025,B+POD,B+POD+1.05,-.24,-.19,uv('steel'));});
    // Broad steps to the hall.
    const s=wallOf([STEPS[0],EDGE],[STEPS[1],EDGE]), l=s.length;
    for(let q=0;q<N;q++){s.surface(0,l,B-(q+1)*RISE-(q===N-1?3:0),B-q*RISE-.035,q*TREAD,uv('riser'));s.surface(0,l,B-q*RISE-.035,B-q*RISE,q*TREAD,uv('white'));if(q<N-1)top(s,0,l,-(q+1)*RISE,q*TREAD,(q+1)*TREAD,'tread');}
    // Sloping cheeks, and the low wall that runs on round the terrace.
    const run=N*TREAD+.3, low=-N*RISE;
    for(const [a,A] of [[-.55,0],[l,l+.55]]){const P=(m,y,d)=>s.p(m,B+y,d), c=uv('base',0,.3), t=uv('coping');
      face([P(a,.7,-.35),P(A,.7,-.35),P(A,.7,.2),P(a,.7,.2)],t); face([P(a,.7,.2),P(A,.7,.2),P(A,low+.5,run),P(a,low+.5,run)],t);
      face([P(a,low-3,run),P(a,low+.5,run),P(A,low+.5,run),P(A,low-3,run)],uv('base',0,.1,.5,0));
      for(const [m,side] of [[a,1],[A,0]]){const f=[P(m,low-3,.2),P(m,.7,.2),P(m,low+.5,run),P(m,low-3,run)],q=side?f:[...f].reverse();face(q,c);
        const g=[P(m,low-3,-.35),P(m,.7,-.35),P(m,.7,.2),P(m,low-3,.2)];face(side?g:[...g].reverse(),uv('base',0,.1));}
      s.surface(a,A,B-.5,B+.7,-.35,uv('base'));
    }
    const parapet=(p0,p1)=>{const w=wallOf(p0,p1), i=wallOf(p1,p0), m=w.length;base(w,0,m,-4.5,.62);i.surface(0,m,B-.05,B+.62,-.4,uv('trim'));box(w,-.04,m+.04,B+.62,B+.74,-.44,.05,'coping');};
    parapet([STEPS[1]+.5,EDGE],[TERRACE,EDGE]); parapet([TERRACE,EDGE],[TERRACE,POD_B]); parapet([STEPS[0],-6],[STEPS[0],EDGE]);
    const q=wallOf([0,-6],[STEPS[0],-6]); base(q,0,3,-4.5,0);
  }

  // Sign post by the steps: a dark slab with a blue field and the name.
  {
    const ring=rect(38.6,3.4,39.4,3.62), [f,,r]=sides(ring); solid(ring,0,3.9,'post');
    for(const s of [f,r]){
      s.surface(.04,.62,B+1.3,B+3.8,.015,uv('blue'));
      const size=.025;
      [...'백범김구기념관'].forEach((c,i)=>{for(const line of glyphs[c].split('/'))for(const v of signStrips(line,.8))
        face(v.map(([a,h])=>s.p(.33-(a-6.7)*size,B+3.6+h*size-i*.33,.03)),uv('white'));});
    }
  }

  const asset=await pack(k,png), local=ring=>ring.map(p=>{const [m,n]=W(p);return [m-x,n-z];});
  const body=(ring,h,low=-4.5)=>({pts:local(ring),low:B+low,h:B+h});
  const mirror=ring=>ring.map(([a,b])=>[HALL-a,b]).reverse(), jamb=[[0,0],[1.4,0],[8.2,-8],[10.2,-8],[10.2,-10],[0,-10]];
  const coll=[body(rect(0,DEEP,HALL,BACK-.6),TOP),body(jamb,SOFFIT),body(mirror(jamb),SOFFIT),body(rect(-.9,BACK,HALL+.9,.9),TOP,SOFFIT),
    body(rect(HALL,DEEP,END,GLASS),ROOF),body(rect(HALL,GLASS,END,EAVE),FACE,HEAD),body(rect(END,DEEP,TAIL,-18.5),9.2),body(rect(46,REAR,TAIL,DEEP),9.2),
    // Floors to walk on, and the steps in rises that a person can take.
    body(rect(STEPS[0],BACK-.6,TERRACE,EDGE),0),body(rect(HALL,GLASS,END,POD_B),POD),body(rect(STEPS[1]+.1,EDGE-.45,TERRACE,EDGE),.7),body(rect(TERRACE-.45,POD_B,TERRACE,EDGE),.7),body(rect(STEPS[0],-6,STEPS[0]+.45,EDGE),.7),
    ...[1,2,3,4].map(q=>body(rect(STEPS[0],EDGE,STEPS[1],EDGE+q*.76+.38),-q*.33)),
    ...[1,2,3].map(q=>body(rect(HALL+2,POD_B,HALL+8,POD_B+q*.8),POD-q*.375)),
    ...[5.06,9.22,13.38].flatMap(c=>[-1,1].map(m=>body(rect(MID+m*c-.7,-1.55,MID+m*c+.7,-.15),SOFFIT))),
    ...COLS.map(c=>body(rect(c-.5,EAVE-1.65,c+.5,EAVE-.65),HEAD))];
  const pale=0xb4b7b7, far=[farBlock(local(rect(0,DEEP,HALL,.6)),B+TOP,pale),farBlock(local(rect(HALL,DEEP,END,-15)),B+10.3,0xa6a9aa),farBlock(local(rect(END,REAR,TAIL,-18.5)),B+9.2,pale),farBlock(local(rect(46,REAR,END,DEEP)),B+9.2,pale)];
  return {asset,coll,far};
}
