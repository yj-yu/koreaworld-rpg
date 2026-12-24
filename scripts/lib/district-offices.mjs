// Mapo-gu and Dobong-gu district offices.
// Mapo: outlines are mapped, the shape follows nine photographs of the south and
// west sides. Dobong: the outline is mapped, the tower is placed by its roof on
// open satellite imagery (10 m pixels) and drawn from one photograph of the west
// side. Heights of the low parts, rear walls and lit rooms are estimates.
// District emblems are left out.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';

const {floor,round,min,max,hypot,cos,sin,PI}=Math;
export const each=(strip,q,fn)=>q.forEach((p,i)=>fn(strip(p,q[(i+1)%q.length]),i));
export const granite=tone=>(i,j)=>tone.map(c=>c*(i%20===0||j%16===0?.88:.97+.05*hash(floor(i/20),floor(j/16)+3)));

// Parts both offices share: stone, glass hall, roof and flat topped boxes.
export function parts(k,tone) {
  const {cell,uv,strip,roof,tiled}=k, stone=granite(tone);
  cell('stone',0,0,124,52,(u,v,i,j)=>pair(stone(i,j),[4,4,4]));
  cell('roof',0,56,80,48,(u,v,i,j)=>pair(mix([158,160,156],[182,182,176],hash(i>>2,j>>2)),[4,4,4]));
  // Glass hall: panes of 2 by 2.2 m, 12 m wide.
  cell('hall',0,108,124,72,(u,v,i,j)=>{
    const bar=i%20<1||j%24<1, bay=floor(i/20); let day=mix([92,120,140],[54,74,92],v); if(hash(bay,floor(j/24)+2)>.75)day=mix(day,[142,170,186],.35);
    return pair(bar?[178,188,192]:day,bar?[8,9,10]:hash(bay+4,floor(j/24))>.55?mix([150,142,116],[92,84,64],v):[8,12,17]);
  });
  const tops=uv('roof').slice(0,3);
  const low=(q,y,Y,name,w,h,cap=.6)=>{
    each(strip,q,s=>{for(let b=y;b<Y-cap-.05;b+=h)tiled(s,0,s.length,b,min(Y-cap,b+h),0,name,w,h);tiled(s,0,s.length,Y-cap,Y,.12,'stone',12,5);s.cap(0,s.length,Y-cap,.12,0,uv('soffit'));s.cap(0,s.length,Y,-.35,.12,uv('trim'));});
    roof(q,Y-.5,tops); each(strip,[...q].reverse(),s=>s.surface(0,s.length,Y-.5,Y,.35,uv('grey')));
  };
  return {stone,tops,low};
}

export async function mapoOffice(site) {
  const k=kit(site,[['trim',[206,204,200]],['fin',[196,200,200]],['name',[14,104,140],[90,200,226]]],.66,256), {cell,uv,png,strip,roof,face,box,tiled,write,world,detail}=k;
  const {stone,tops,low}=parts(k,[206,200,194]);
  // One storey of four bays, 2.7 m each: a dark window over a white glass panel.
  for(let n=0;n<4;n++)cell('bay'+n,128,n*52,124,48,(u,v,i,j)=>{
    const bay=floor(i/30), a=i%30, win=j<27&&a>1&&a<29; let day=win?mix([80,102,120],[42,56,70],v*1.6):[150,170,168];
    if(win&&hash(bay+n*5,3)>.7)day=mix(day,[140,158,162],.4); if(!win&&a>1&&a<29)day=day.map(c=>c*(.96+.06*hash(bay,n)));
    return pair(a<2||j===27?[150,158,160]:day,win&&hash(bay+n*9,n+5)>.62?mix([166,158,134],[104,96,74],v):win?[8,12,17]:[5,6,6]);
  });
  // Clear glass of the pointed end.
  cell('clear',256,0,124,100,(u,v,i,j)=>{const bar=i%20<1||j%24<1;return pair(bar?[196,206,206]:mix([122,150,158],[90,120,132],hash(floor(i/20),floor(j/24))),bar?[9,10,10]:[16,20,22]);});
  // West end: white perforated metal.
  cell('screen',384,0,124,60,(u,v,i,j)=>pair(i%10===0||j%10===0?[176,180,180]:i%10>3&&i%10<7&&j%10>3&&j%10<7?[128,136,140]:[212,214,212],[5,5,5]));
  cell('council',384,64,124,60,(u,v,i,j)=>{const band=j%30<9,bar=i%15===0;return pair(band?[148,166,160]:bar?[160,166,166]:mix([84,106,120],[48,62,74],(j%30)/30),band||bar?[6,7,7]:hash(floor(i/15),floor(j/30)+2)>.6?[150,140,110]:[8,12,16]);});

  const {ground,deck,top,floors}=site.levels3, H=top-deck, h=H/floors, [A,P,B]=[site.south,site.tip,site.north].map(world);
  const lean=10, back=12, tail=4; // metres: west end, south and north foot of the point
  // The long walls. from and to give the ends at a height; the drawing keeps its bays upright.
  const wall=(side,from,to,run)=>{
    const L=side.length, S=10.8;
    const put=(l0,l1,r0,r1,y,Y,n,s,d)=>{ // l, r at the foot (0) and head (1) of the row
      const q=uv(n), [o,,c]=[q[0],0,q[2]], at=(m,e)=>[o[0]+(c[0]-o[0])*(1-(m-s)/S),o[1]+(c[1]-o[1])*(e-y)/h];
      face([side.p(l0,y,d),side.p(l1,Y,d),side.p(r1,Y,d),side.p(r0,y,d)],[at(l0,y),at(l1,Y),at(r1,Y),at(r0,y)]);
    };
    for(let j=0;j<floors;j++){
      const y=deck+j*h, Y=y+h, l0=from(y),l1=from(Y),r0=to(y),r1=to(Y);
      const lo=Math.ceil(max(l0,l1)/S)*S, hi=floor(min(r0,r1)/S)*S, name=s=>'bay'+floor(hash(round(s)+run,j)*4);
      put(l0,l1,lo,lo,y,Y,name(lo-1),lo-S,0);
      for(let s=lo;s<hi-.1;s+=S)put(s,s,s+S,s+S,y,Y,name(s),s,0);
      put(hi,hi,r0,r1,y,Y,name(hi+1),hi,0);
    }
  };
  const S=strip(P,A), N=strip(B,P), Ls=S.length, Ln=N.length, up=y=>(y-deck)/H;
  // South wall runs from the point (0) to the west end.
  const s0=y=>back*(1-up(y)), s1=y=>Ls-lean*up(y); wall(S,s0,s1,1);
  const n0=y=>lean*up(y), n1=y=>Ln-tail*(1-up(y)); wall(N,n0,n1,7);
  // Upright fins stand in front of each bay and pass the roof line. Towards the point they end higher and higher.
  const fins=(side,from,to,short)=>{
    for(let s=2.7;s<side.length-1;s+=2.7){
      let y=deck,Y=top+1.1;
      if(s<from(deck)||s>to(deck)){const over=s<from(deck)?(back-s)/back:(s-to(deck))/tail;y=deck+H*min(1,max(0,over));}
      if(short&&s<29)y=max(y,deck+H*(.97-s/29*.97));
      if(s>to(top)&&side===S)Y=deck+H*(Ls-s)/lean; if(s<from(top)&&side===N)Y=deck+H*s/lean;
      if(Y-y>1.5)box(side,s-.17,s+.17,y,Y,0,.65,'fin');
    }
  };
  fins(S,s0,s1,true); detail(()=>fins(N,n0,n1,false));
  // The glass triangle of the point, the leaning west end and the roof.
  const f=uv('clear'), g=uv('screen');
  face([N.p(Ln-tail,deck),S.p(0,top),S.p(back,deck)],[f[3],f[1],f[0]]);
  const wb=[N.p(0,deck),N.p(lean,top),S.p(Ls-lean,top),S.p(Ls,deck)];
  for(let q=0;q<3;q++)for(let e=0;e<4;e++){
    const at=(u,v)=>{const lo=wb[3].map((c,i)=>c+(wb[0][i]-c)*u),hi=wb[2].map((c,i)=>c+(wb[1][i]-c)*u);return lo.map((c,i)=>c+(hi[i]-c)*v);};
    face([at(q/3,e/4),at(q/3,(e+1)/4),at((q+1)/3,(e+1)/4),at((q+1)/3,e/4)],g);
  }
  const plan=([x,,z])=>[x,z], T=[plan(N.p(lean,0)),P,plan(S.p(Ls-lean,0))];
  roof(T,top-.02,tops);
  for(const [a,b] of [[T[0],T[1]],[T[1],T[2]],[T[2],T[0]]]){const s=strip(a,b);box(s,0,s.length,top-.02,top+.45,-.35,.06,'trim');}
  // Solar frames on the roof.
  for(const t of [.25,.45,.62]){const c=T[0].map((v,i)=>(v+T[2][i])/2+(P[i]-(v+T[2][i])/2)*t), d=[(P[0]-B[0])/Ln,(P[1]-B[1])/Ln], q=[[-4,-3],[4,-3],[4,3],[-4,3]].map(([a,b])=>[c[0]+d[0]*a-d[1]*b,c[1]+d[1]*a+d[0]*b]);const e=uv('ink');face([[q[3][0],top+.7,q[3][1]],[q[0][0],top+2.2,q[0][1]],[q[1][0],top+2.2,q[1][1]],[q[2][0],top+.7,q[2][1]]],e);}
  const text='마포구청', K=.17; write((m,y)=>S.p(17+width(text,K)-m,y,.75),text,K,top-4.6,uv('name',.42,.58,.58,.42));

  // The foot of the bar, the glass hall before it and the low wings.
  const foot=[B,plan(N.p(Ln-tail,0)),plan(S.p(back,0)),A];
  each(strip,foot,s=>{for(let y=ground-3,e=(deck-ground+3)/3,j=0;j<3;j++)tiled(s,0,s.length,y+j*e,y+(j+1)*e,-.4,'hall',12,7);});
  each(strip,foot,s=>s.cap(0,s.length,deck,0,-.5,uv('soffit')));
  const [hall,council,east,youth]=[site.hall,site.council,site.east,site.youth].map(q=>q.map(world));
  low(hall,ground-3,site.levels3.hall,'hall',12,7,.5);
  // The entrance canopy with its white band.
  {const s=strip(hall[3],hall[4]), m=s.length; box(s,m*.25,m*.72,ground+4.4,ground+6,0,2.6,'light');for(const t of [.29,.68])box(s,m*t-.4,m*t+.4,ground-1,ground+4.4,1.4,2.2,'pale');}
  low(council,ground-3,site.levels3.council,'council',12,site.levels3.council+3-ground-3,3);
  each(strip,council,(s,i)=>{if(i===0)tiled(s,0,s.length,ground-3,site.levels3.council-3,.1,'stone',12,5);});
  low(east,ground-3,site.levels3.east,'council',12,5.4,2.2);
  low(youth,ground-3,site.levels3.youth,'council',12,7,1.2);
  const asset=await pack(k,png), under=ground-4;
  return {asset,coll:[{pts:site.bar,low:under,h:top},{pts:site.hall,low:under,h:site.levels3.hall},{pts:site.council,low:under,h:site.levels3.council},{pts:site.east,low:under,h:site.levels3.east},{pts:site.youth,low:under,h:site.levels3.youth}]};
}

export async function dobongOffice(site) {
  const k=kit(site,[['trim',[204,200,196]],['name',[40,92,150],[96,170,236]],['slate',[74,78,84]]],.7,256), {cell,uv,png,strip,roof,put,box,tiled,write,world}=k;
  const {stone,tops,low}=parts(k,[204,198,195]);
  // Tower: one storey, four bays of 2.7 m with a dark cross barred window.
  for(let n=0;n<4;n++)cell('bay'+n,128,n*52,124,48,(u,v,i,j)=>{
    const bay=floor(i/30), a=i%30, win=a>6&&a<25&&j>9&&j<34, bar=win&&(a===15||j===16);
    if(!win)return pair(stone(i,j),[4,4,4]);
    let day=mix([88,108,130],[46,60,78],v); if(hash(bay+n*3,6)>.72)day=mix(day,[176,186,190],.4);
    return pair(bar?[132,138,142]:day,bar?[6,6,6]:hash(bay+n*7,n+2)>.64?mix([172,164,138],[108,100,78],v):[8,11,16]);
  });
  // Corner glass: pale panes between darker bands.
  cell('corner',256,0,60,48,(u,v,i,j)=>pair(j<3?[186,196,198]:i%14===0?[120,134,142]:j>30?[136,158,166]:mix([98,126,146],[64,88,106],v),j>2&&j<30?[24,28,30]:[6,8,9]));
  cell('strip',256,52,124,60,(u,v,i,j)=>{const win=j>14&&j<40, bar=i%15===0;return pair(!win?stone(i,j):bar?[164,166,166]:mix([92,112,128],[52,66,80],v),win&&!bar&&hash(floor(i/15),4)>.55?[158,148,118]:[5,5,6]);});
  cell('slats',384,0,124,60,(u,v,i,j)=>pair(j%6<1?[58,62,68]:mix([84,88,94],[98,102,106],hash(floor(i/31),floor(j/6))),[4,4,5]));
  cell('door',384,64,124,60,(u,v,i,j)=>{const pier=i%40<12;return pair(pier||j<12?stone(i,j):mix([56,66,76],[30,36,44],v),pier||j<12?[5,5,5]:hash(floor(i/40),7)>.5?[112,102,78]:[40,37,30]);});
  const {ground,wing,mid,south,drum,tower,crown,top}=site.levels3;

  const [W,M,S]=[site.wing,site.mid,site.southBody].map(q=>q.map(world));
  // North west wing: doors below, a window row, and a long opening under the roof beam.
  each(strip,W,(s,i)=>{
    const l=s.length, e=ground+5;
    tiled(s,0,l,ground-3,ground,0,'stone',12,5); tiled(s,0,l,ground,e,0,'door',12,5);
    tiled(s,0,l,e,e+5,0,'strip',12,5); tiled(s,0,l,e+5,wing-3.4,0,'stone',12,5);
    if(i===2){tiled(s,3,l-3,wing-3.4,wing-1.2,-2.2,'hall',12,7);s.cap(3,l-3,wing-3.4,-2.2,0,uv('pale'));s.cap(3,l-3,wing-1.2,0,-2.2,uv('soffit'));s.end(3,wing-3.4,wing-1.2,-2.2,0,uv('pale'));s.end(l-3,wing-3.4,wing-1.2,0,-2.2,uv('pale'));for(let a=9;a<l-4;a+=6)box(s,a-.35,a+.35,wing-3.4,wing-1.2,-.8,-.1,'pale');
      tiled(s,0,3,wing-3.4,wing-1.2,0,'stone',12,5);tiled(s,l-3,l,wing-3.4,wing-1.2,0,'stone',12,5);}
    else tiled(s,0,l,wing-3.4,wing-1.2,0,'stone',12,5);
    tiled(s,0,l,wing-1.2,wing,.1,'stone',12,5); s.cap(0,l,wing,-.4,.1,uv('trim')); s.cap(0,l,wing-1.2,.1,0,uv('soffit'));
  });
  roof(W,wing-.4,tops);
  // The dark slatted hall that rises behind the corner of the wing.
  {const q=site.slats.map(world); each(strip,q,s=>{for(let y=ground+9;y<wing+4.4;y+=6)tiled(s,0,s.length,y,min(wing+4.5,y+6),.25,'slats',12,6);});roof(q,wing+4.5,uv('slate').slice(0,3));}
  low(M,ground-3,mid,'strip',12,5.4,.8); low(S,ground-3,south,'strip',12,5.4,.8);
  // Round hall: glass below, a stone belt and a dark flat ring on top.
  const R=site.drum.map(world), n=R.length;
  each(strip,R,s=>{const l=s.length;put(s,0,l,ground-3,ground+4,0,'hall',0,l/12);put(s,0,l,ground+4,ground+11,0,'hall',0,l/12);put(s,0,l,ground+11,drum-1.6,0,'stone',0,l/12);put(s,0,l,ground+3.6,ground+4.4,.1,'light');box(s,0,l,drum-1.6,drum,-.1,1.1,'slate');});
  roof(R,drum,uv('slate').slice(0,3));

  // Entrance canopy between the wing and the drum.
  {const q=site.porch.map(world);each(strip,q,s=>box(s,0,s.length,ground+5.6,ground+7.4,-.3,.1,'light'));roof(q,ground+7.4,tops);roof([...q].reverse(),ground+5.6,uv('soffit').slice(0,3));for(const p of q){const a=[[-.45,-.45],[.45,-.45],[.45,.45],[-.45,.45]].map(([u,v])=>[p[0]+u,p[1]+v]);each(strip,a,s=>s.surface(0,s.length,ground-2,ground+5.6,0,uv('pale')));}}

  // Tower.
  const T=site.tower.map(world), rows=site.levels3.rows, h=(crown-tower)/rows;
  each(strip,T,(s,i)=>{
    const l=s.length, g=3.2, c=i%2?1:g, m=round((l-c-g)/2.7), w=4*(l-c-g)/m;
    tiled(s,0,l,ground-3,tower,0,'stone',12,5);
    for(let j=0;j<rows;j++){
      const y=tower+j*h;
      tiled(s,c,l-g,y,y+h,0,(a,b)=>'bay'+floor(hash(round(a)+i*11,j)*4),w,h);
      for(const [a,b] of [[0,c],[l-g,l]])if(b-a>2)put(s,a,b,y,y+h,-.25,'corner'); else put(s,a,b,y,y+h,0,'stone',0,.1);
    }
    s.end(l-g,tower,crown,0,-.25,uv('trim')); if(c>2)s.end(c,tower,crown,-.25,0,uv('trim'));
    // Tall floor under the frame, then the parapet that carries the name.
    tiled(s,0,l,crown,crown+3.4,-.5,'hall',12,7); s.cap(0,l,crown,-.5,0,uv('trim')); s.cap(0,l,crown+3.4,0,-.5,uv('soffit'));
    tiled(s,0,l,crown+3.4,top,0,'stone',12,5); s.cap(0,l,top,-.4,0,uv('trim'));
    // Open frame that stands out from the top on the west and south sides.
    if(site.frame.includes(i)){
      const y=crown+3, D=3.4;
      box(s,-.2,l+D,y,y+.7,D-.7,D,'trim'); box(s,0,l,y,y+.45,0,.4,'trim');
      for(let a=.4;a<l+.1;a+=2.7)box(s,a-.16,a+.16,y+.1,y+.6,.4,D-.7,'trim');
      for(let a=.4;a<l+.1;a+=5.4)box(s,a-.16,a+.16,y-2.6,y-2.2,0,.9,'trim');
    }
  });
  roof(T,top-1,tops); each(strip,[...T].reverse(),s=>s.surface(0,s.length,top-1,top,.4,uv('grey')));
  {const q=site.plant.map(world);each(strip,q,s=>tiled(s,0,s.length,top-1,top+3.2,0,'stone',12,5));roof(q,top+3.2,tops);}
  const text='도봉구청', K=.26, s=strip(T[3],T[0]); write((m,y)=>s.p(s.length/2+width(text,K)/2-m,y,.12),text,K,top-4,uv('name',.42,.58,.58,.42));
  const asset=await pack(k,png), under=ground-4;
  return {asset,coll:[{pts:site.tower,low:under,h:top},{pts:site.wing,low:under,h:wing},{pts:site.mid,low:under,h:mid},{pts:site.southBody,low:under,h:south},{pts:site.drum.filter((_,i)=>i%2===0),low:under,h:drum}]};
}
