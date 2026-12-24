// TP Tower in Yeouido and the two Centerfield towers on Teheran-ro.
// TP Tower: the outline is mapped, the height is published. One street photograph
// shows piers that run over a waist to a flared foot, windows that end in points
// at a blank band, and an end wall of small windows. Widths over the height, the
// base and the rear are estimates.
// Centerfield: outlines are the parcels, the height is mapped. No open photograph
// was found. Published descriptions give layers set one behind the other and pale
// glass under dense upright louvres, so walls, layers and crown are estimates.
import { hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, width } from './severance-towers.mjs';
import { each, parts } from './district-offices.mjs';

const {floor,round,min,max,hypot,abs}=Math;
const bright=v=>mix([168,166,152],[104,102,90],v);
// A hall behind clear glass at night: lamps in the ceiling, a lit rear wall with doors, a darker floor.
const hall=(i,v,step)=>{
  const bay=floor(i/step), a=(i%step)/step;
  if(v<.1)return [44,42,40];
  if(v<.17)return a>.2&&a<.8?[226,216,194]:[96,90,80];
  if(v>.88)return [52,48,43];
  const door=v>.5&&hash(bay,21)>.55&&a>.25&&a<.75, wash=1-abs(a-.5)*.7;
  return (door?[46,48,52]:mix([134,125,110],[82,76,67],(v-.17)/.7)).map(c=>c*wash*(.75+.4*hash(bay,17)));
};
const smooth=(a,b,t)=>{t=min(1,max(0,(t-a)/(b-a)));return t*t*(3-2*t);};

export async function tpTower(site) {
  const k=kit(site,[['trim',[196,200,201]],['name',[70,78,86],[214,222,232]],['leaf',[74,86,58]]],.6,256,140), {cell,uv,png,strip,roof,face,put,box,tiled,write,world,detail}=k;
  const {tops,low}=parts(k,[204,205,202]);
  const metal=[203,207,208];
  // Glass between the piers: four storeys, two panes, a paler panel over each floor.
  for(let n=0;n<3;n++)cell('glass'+n,128+n*42,0,40,150,(u,v,i,j)=>{
    const row=floor(j/36.5), y=j%36.5, bar=i===17||i===18||y<1.2, spandrel=y>25;
    const room=row*2+(i>17)+n*11;
    let day=spandrel?mix([128,150,152],[112,134,138],hash(room,3)):mix([62,84,96],[36,50,60],y/25);
    if(!spandrel&&hash(room,5)>.68)day=mix(day,[150,166,166],.4);
    return pair(bar?[112,122,126]:day,bar||spandrel?[6,7,8]:hash(room,8)>.64?bright(y/25):[8,12,15]);
  });
  // End wall: two storeys of pale panels with three small windows in each bay.
  for(let n=0;n<2;n++)cell('punch'+n,256,n*104,124,100,(u,v,i,j)=>{
    const a=i%13.33, y=j%48, win=a>3&&a<10.6&&y>13&&y<31, at=floor(i/13.33)+floor(j/48)*9+n*31;
    if(!win)return pair(metal.map(c=>c*(j%48<1.3||i%40<1?.86:.97+.04*hash(floor(i/40)+n,floor(j/24)))),[4,5,5]);
    let day=mix([70,90,102],[42,56,66],(y-13)/18); if(hash(at,2)>.72)day=mix(day,[158,170,170],.4);
    return pair(day,hash(at,6)>.66?bright((y-13)/18):[8,12,15]);
  });
  cell('metal',384,0,60,100,(u,v,i,j)=>pair(metal.map(c=>c*(j%24===0?.86:.975+.035*hash(floor(j/24),2))),[4,5,5]));
  cell('lobby',384,104,124,76,(u,v,i,j)=>{const bar=i%20<1||j%36<1;return pair(bar?[120,128,130]:mix([122,136,136],[66,78,80],v),bar?[10,11,11]:hall(i,v,20));});
  const [A,B,,D]=site.corners.map(world), L=site.levels3, span=hypot(B[0]-A[0],B[1]-A[1]), deep=hypot(D[0]-A[0],D[1]-A[1]);
  const mid=site.corners.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]), c=world(mid);
  const e=[(B[0]-A[0])/span,(B[1]-A[1])/span], f=[(D[0]-A[0])/deep,(D[1]-A[1])/deep], V=deep/2;
  // Half length of the long front over the height above ground.
  const half=y=>{const h=y-L.ground;return span/2*(1-.02*smooth(0,84,h)-.2*smooth(80,146,h)+.05*smooth(150,220,h));};
  const at=(u,v,y)=>[c[0]+e[0]*u+f[0]*v,y,c[1]+e[1]*u+f[1]*v];
  const g=L.ground, top=L.top, base=g+13, band=g+92;
  const ys=[base]; for(const h of [22,31,40,49,58,67,74,78,82,86,98,102,106,111,117,123,129,135,141,147,156,165,174,183,192,201,210,216])ys.push(g+h); ys.push(top-3);
  const n=8, open=.3;           // half width of a strip as a share of its bay
  // Strips end in points on both sides of the blank band.
  const tip=y=>{const h=y-band;return h<0?min(1,max(.03,(-h-6)/9.5)):min(1,max(.03,(h-6)/9.5));};
  for(const side of [-1,1]){
    // side -1 is the front A to B. m runs from the start of the wall as walked.
    const P=(q,y,d)=>at((q*2-1)*half(y)*(side<0?1:-1),side*(V+d),y);
    const quad=(q0,q1,y,Q0,Q1,Y,d,D,name,...r)=>face([P(q0,y,d),P(Q0,Y,d),P(Q1,Y,D),P(q1,y,D)],uv(name,...r));
    for(let j=0;j<ys.length-1;j++){
      const y=ys[j],Y=ys[j+1], blank=y>=band-6.1&&Y<=band+6.1;
      if(blank){for(let i=0;i<4;i++)quad(i/4,(i+1)/4,y,i/4,(i+1)/4,Y,0,0,'metal');continue;}
      const w=open/n*tip(y), W=open/n*tip(Y);
      for(let i=0;i<n;i++){
        const m=(i+.5)/n, l=i/n, r=(i+1)/n, cut=min(1,(Y-y)/18);
        quad(l,m-w,y,l,m-W,Y,0,0,'metal'); quad(m+w,r,y,m+W,r,Y,0,0,'metal');
        quad(m-w,m+w,y,m-W,m+W,Y,-.9,-.9,'glass'+(i*5+j)%3,0,1,cut,0);
        // Reveals of the piers.
        face([P(m-w,y,0),P(m-W,Y,0),P(m-W,Y,-.9),P(m-w,y,-.9)],uv('trim')); face([P(m+w,y,-.9),P(m+W,Y,-.9),P(m+W,Y,0),P(m+w,y,0)],uv('trim'));
      }
    }
    quad(0,1,top-3,0,1,top,0,0,'metal');
    // Foot: the piers come down as columns before a tall lobby.
    for(let i=0;i<=n;i++){const m=min(1-.35*open/n,max(.35*open/n,i/n)), w=.7*open/n;
      const s0=max(0,m-w),s1=min(1,m+w); quad(s0,s1,L.foot,s0,s1,base,0,0,'metal');
      face([P(s0,L.foot,-1),P(s0,base,-1),P(s0,base,0),P(s0,L.foot,0)],uv('trim')); face([P(s1,L.foot,0),P(s1,base,0),P(s1,base,-1),P(s1,L.foot,-1)],uv('trim'));
      face([P(s1,L.foot,-1),P(s1,base,-1),P(s0,base,-1),P(s0,L.foot,-1)],uv('trim'));}
    for(let i=0;i<5;i++)quad(i/5,(i+1)/5,L.foot,i/5,(i+1)/5,base,-3,-3,'lobby');
    face([P(0,base,-3),P(1,base,-3),P(1,base,0),P(0,base,0)].reverse(),uv('soffit'));
  }
  // End walls lean with the waist.
  for(const side of [-1,1]){
    const P=(q,y,d=0)=>at(side*(half(y)+d),(q*2-1)*V*side,y), bays=4;
    for(let j=0;j<ys.length-1;j++){
      const y=ys[j],Y=ys[j+1], a=((y-base)%9)/9;
      for(let i=0;i<bays;i++){
        const p=.03+i*.94/bays,q=.03+(i+1)*.94/bays, m=(Y-y)/9;
        face([P(p,y),P(p,Y),P(q,Y),P(q,y)],uv('punch'+(i+j)%2,0,1,1,1-min(1,m)));
      }
      for(const [p,q] of [[0,.03],[.97,1]])face([P(p,y),P(p,Y),P(q,Y),P(q,y)],uv('metal'));
    }
    face([P(0,top-3),P(0,top),P(1,top),P(1,top-3)],uv('metal'));
    for(let i=0;i<3;i++)face([P(i/3,L.foot,-3),P(i/3,base,-3),P((i+1)/3,base,-3),P((i+1)/3,L.foot,-3)],uv('lobby'));
    face([P(0,base,0),P(1,base,0),P(1,base,-3),P(0,base,-3)],uv('soffit'));
  }
  // Crown: a low parapet, a deck, and a raised screen over the middle.
  const ring=(u,v)=>[[-u,-v],[u,-v],[u,v],[-u,v]].map(([a,b])=>{const p=at(a,b,0);return [p[0],p[2]];});
  const H=half(top), edge=ring(H,V), inner=ring(H-.5,V-.5);
  roof(inner,top-1.6,tops);
  each(strip,edge,s=>s.cap(0,s.length,top,-.5,0,uv('trim'))); each(strip,[...inner].reverse(),s=>s.surface(0,s.length,top-1.6,top,0,uv('grey')));
  {const q=ring(H-5,V-7);each(strip,q,s=>tiled(s,0,s.length,top-1.6,top+4.2,0,'metal',6,6));roof(q,top+4.2,tops);}
  // Low wing at the rear with a planted terrace.
  const wing=site.wing.map(world); low(wing,L.foot,L.low,'lobby',12,9.7);
  each(strip,wing,s=>{const l=s.length;if(l<9)return;for(let a=1;a<l-3;a+=6){box(s,a,min(l-1,a+4.6),L.low-.2,L.low+.95,-2.1,-.7,'leaf');}});
  {const s=strip(D,A), l=s.length, text='TP TOWER', K=.11; box(s,l/2-7,l/2+7,g+5.2,g+6.3,-3,1.2,'trim'); write((m,y)=>s.p(l/2+width(text,K)/2-m,y,1.25),text,K,g+5.05,uv('name',.42,.58,.58,.42));}
  const asset=await pack(k,png), under=L.foot-1;
  const box2=(u,v)=>ring(u,v).map(([a,b])=>[a-site.x,b-site.z]);
  return {asset,coll:[{pts:box2(span/2,V),low:under,h:band},{pts:box2(half(g+146)+1,V),low:band,h:top},{pts:site.wing,low:under,h:L.low}],far:{half,at:mid,span,deep,e}};
}

export async function centerfield(site) {
  const k=kit(site,[['trim',[204,210,214]],['name',[232,236,238],[214,222,236]],['leaf',[70,84,54]],['slot',[58,68,78]]],.42,256), {cell,uv,png,strip,roof,put,box,tiled,write,world,detail}=k;
  const {tops,low}=parts(k,[190,192,192]);
  // Louvred glass: two storeys high, 12 m wide, a bright louvre every 75 cm.
  for(let n=0;n<4;n++)cell('fall'+n,128,n*62,124,60,(u,v,i,j)=>{
    const a=i%7.5, y=j%28, louvre=a<1.6, slab=y>22, room=floor(i/30)+n*13+floor(j/28)*5;
    let day=mix([140,164,182],[108,134,154],.55*(y/28)+.45*hash(room,4)); if(slab)day=mix(day,[170,186,196],.6);
    if(louvre)day=[206,214,219].map(c=>c*(.95+.05*hash(floor(i/7.5),n)));
    return pair(day,louvre||slab?[8,10,12]:hash(room,9)>.64?mix([150,146,128],[96,94,82],y/22):[9,14,18]);
  });
  cell('crown',256,0,124,40,(u,v,i,j)=>pair(i%7.5<2.4?[212,219,223]:mix([160,182,198],[130,156,174],v),i%7.5<2.4?[10,11,12]:[14,18,22]));
  cell('entry',256,44,124,84,(u,v,i,j)=>{const bar=i%30<1.2||j===40;return pair(bar?[196,202,206]:mix([134,150,156],[64,76,82],.6*v+.4*hash(floor(i/30),floor(j/41)+3)),bar?[12,13,13]:hall(i,v,30));});
  const L=site.levels3, [bx,bz]=site.grid, at=([t,n])=>[t*bx-n*bz,t*bz+n*bx];   // along and away from the avenue
  const rect=(l,a,r,b)=>[[l,a],[r,a],[r,b],[l,b]].map(at), coll=[];
  for(const {layers,foot,entry} of site.towers)layers.forEach(([l,a,r,b],i)=>{
    const pts=rect(l,a,r,b), q=pts.map(world), Y=L.top-(i===1?0:2.6);
    each(strip,q,(s,w)=>{
      const m=s.length;
      // Party walls only show where the next layer stands back.
      const hidden=w===1&&i<2?layers[i+1]:w===3&&i>0?layers[i-1]:null;
      const free=hidden?(w===1?[[0,max(0,hidden[1]-a)],[max(0,hidden[3]-a),m]]:[[0,max(0,b-hidden[3])],[max(0,b-hidden[1]),m]]):[[0,m]];
      for(const [p,r2] of free.filter(([p,q2])=>q2-p>.3)){
        for(let y=foot,j=0;y<entry;y+=9,j++)tiled(s,p,min(m,r2),y,min(entry,y+9),0,'entry',12,9);
        for(let y=entry,j=0;y<Y-6;y+=8.6,j++)tiled(s,p,min(m,r2),y,min(Y-6,y+8.6),0,t=>'fall'+floor(hash(round(t)+w*7+i*3,j)*4),12,8.6);
        tiled(s,p,min(m,r2),Y-6,Y,0,'crown',12,6);
        s.extrusion(p,min(m,r2),entry-.5,entry+.5,0,.5,uv('trim'));
        // Louvres that stand out from the glass, one in four.
        detail(()=>{for(let t=p+1.5;t<min(m,r2)-.2;t+=3)box(s,t-.09,t+.09,entry+.5,Y,0,.42,'trim');});
      }
      if(hidden){const [p,r2]=[max(0,free[0][1]),min(m,free[1][0])], next=Y-2.6; if(i===1&&r2-p>.3)tiled(s,p,r2,next-2,Y,0,'crown',12,6);}
    });
    roof(q,Y-3,tops); each(strip,[...q].reverse(),s=>s.surface(0,s.length,Y-3,Y,.35,uv('grey'))); each(strip,q,s=>s.cap(0,s.length,Y,-.35,0,uv('trim')));
    const c=q.reduce((s,p)=>[s[0]+p[0]/4,s[1]+p[1]/4],[0,0]), plant=q.map(p=>[c[0]+(p[0]-c[0])*.55,c[1]+(p[1]-c[1])*.55]);
    each(strip,plant,s=>s.surface(0,s.length,Y-3,Y-.4,0,uv('grey'))); roof(plant,Y-.4,tops);
    coll.push({pts,low:foot-1,h:Y});
  });
  // Shops and lobby at the foot, glass under a deep white edge with planting on top.
  for(const {pts,foot,top} of site.lows){
    const q=pts.map(world); low(q,foot,top,'entry',12,8.45,1.1);
    each(strip,q,s=>{const l=s.length;if(l>3)s.extrusion(0,l,top-1.3,top-.7,0,1.4,uv('trim'));if(l>8)for(let a=1;a<l-3;a+=7)box(s,a,min(l-1,a+5),top-.3,top+.8,-2,-.7,'leaf');});
    coll.push({pts,low:foot-1,h:top});
  }
  const s=strip(...site.sign.map(at).map(world)), text='CENTER FIELD', K=.12;
  write((m,y)=>s.p(s.length/2+width(text,K)/2-m,y,.2),text,K,L.sign,uv('name',.42,.58,.58,.42));
  return {asset:await pack(k,png),coll};
}
