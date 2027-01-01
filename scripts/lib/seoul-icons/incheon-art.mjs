// Incheon Art Platform in Haean-dong: port warehouses and offices of the 1880s
// to 1940s and new brick, steel and glass parts of 2009 on both sides of a lane.
// Sources: OpenStreetMap ways 472877367 to 379 and Overture outlines (plans),
// five photographs of 2019 on Wikimedia Commons (both entrances, the lane from
// the walkway, the yard of the L shaped warehouse, a gallery door). Heights,
// roof shapes and openings were measured from them by sight lines: +-10 %.
// Seen in photographs: every lane front, the south-east end of the east block,
// the north-west ends of the shipping office and of the double warehouse, the
// yard side of the L shaped warehouse.
// Estimates: all backs, the side walls in the gaps, the fronts to the main road
// (Jemullyang-ro), the glazing behind the ginkgo trees, stairs, lit rooms, and
// the roof of the rear half of the east block. The two rear buildings that no
// photograph shows (OSM 472877372 and 379) are left as the map has them.
// Exhibition banners are left out.
import { hash, pack } from '../namsan-hotels.mjs';
import { kit, mix, pair } from '../severance-towers.mjs';
import { farBlock, fix } from './shared.mjs';
import { masonry } from './masonry.mjs';

const {floor,min,max,hypot,ceil}=Math;
// u runs along the lane from the south-east entrance, v from the lane to the north-east.
const O=[-31533.35,10419.89], U=[-.83414,-.55155], V=[.55155,-.83414];
const P=(u,v)=>[O[0]+u*U[0]+v*V[0],O[1]+u*U[1]+v*V[1]];
const rect=(u,v,a,b)=>[P(a,b),P(u,b),P(u,v),P(a,v)];
const C=[67,.5], STEP=8, U0=0, V0=-40, NU=17, NV=11;

// ground(points) gives the terrain of the game at world points.
export function place(ground) {
  const [x,z]=P(...C), pts=[[x,z]];
  for(let j=0;j<NV;j++)for(let i=0;i<NU;i++)pts.push(P(U0+i*STEP,V0+j*STEP));
  const [y,...g]=ground(pts);
  return {
    id:'incheon-art-platform',near:700,name:'인천아트플랫폼',english:'Incheon Art Platform',gu:'인천 중구',guEnglish:'Jung-gu, Incheon',
    x,z,demY:fix(y),h:14,r:75,grid:g.map(v=>fix(v-y)),
    // Mapped buildings with their middle inside go. Both unknown rear buildings stay.
    outline:[[5,-36],[69,-36],[69,-29],[129,-29],[129,31.5],[104,31.5],[104,35],[76.2,35],[76.2,23],[67.2,23],[67.2,35.2],[57.3,35.2],[57.3,22],[23,22],[23,28.4],[5,28.4]]
      .map(p=>P(...p)).map(([a,b])=>[fix(a-x),fix(b-z)]),
  };
}

const glyphs={칠:'31 61/04 94/45 07/45 87/c0 c6/18 a8 aa 1a 1c ac',통:'a1 21 25 a5/23 a3/65 67/07 c7/58 88 9a 8b 5b 4a 58',마:'11 71 7a 1a 11/b0 bb/b5 d5',당:'71 11 15 75/b0 b6/b3 d3/57 87 99 8b 5b 49 57'};

export async function build(site) {
  const k=kit(site,[['stone',[158,153,143]],['plinth',[104,98,91]],['jamb',[86,65,58]],['steel',[118,125,130]],['steeldark',[84,91,97]],['white',[190,191,187]],['whitedim',[150,152,150]],
    ['coping',[139,137,131]],['yellow',[176,136,40]],['yellowdim',[128,97,30]],['frame',[74,84,88]],['tilecap',[58,58,60]],['letters',[214,212,204],[150,146,136]],['deck',[112,105,97]],['roofflat',[122,121,116]]],.85,256,400);
  const {cell,uv,png,put,box,detail}=k, {x,z}=site;
  const g=(u,v)=>{const a=max(0,min(NU-1.001,(u-U0)/STEP)),b=max(0,min(NV-1.001,(v-V0)/STEP)),i=floor(a),j=floor(b),s=a-i,t=b-j,G=(p,q)=>site.grid[q*NU+p];
    return (G(i,j)*(1-s)+G(i+1,j)*s)*(1-t)+(G(i,j+1)*(1-s)+G(i+1,j+1)*s)*t;};

  // ---- drawings
  const bricks=(tones,joint,cols)=>(u,v,i,j)=>{
    const row=floor(j/5), shift=row%2?8:0, col=floor((i+shift)/16)%cols, half=hash(col,row+90)>.6&&(i+shift)%16===8, seam=j%5===4||(i+shift)%16===0||half;
    const old=hash(col+(half?40:0),row+tones.length), tone=old>.86?tones[2]:mix(tones[0],tones[1],hash(col+31,row));
    return pair(seam?joint:tone.map(c=>c*(.93+.09*old+.03*hash(i,j))),[4,3,3]);
  };
  cell('brick',0,0,244,124,bricks([[112,82,72],[98,73,65],[76,59,54]],[108,93,85],15));
  cell('new',0,126,244,114,bricks([[120,85,73],[108,77,67],[73,60,56]],[120,104,95],15));
  cell('buff',372,72,116,54,bricks([[140,130,108],[127,117,97],[111,101,84]],[121,113,99],7));
  // Sash with teal panes, 1.1 by 1.7 m.
  for(let n=0;n<2;n++)cell('win'+n,246+n*52,0,50,70,(u,v,i,j)=>{
    if(i<4||i>41||j<4||j>61)return pair([66,78,82],[7,8,8]);
    if(j===38||j===39||j<38&&(i===22||i===23))return pair([76,90,94],[7,8,8]);
    let d=mix([96,130,130],[46,66,68],v+.15*hash(i>>4,n)); if(n&&v<.4)d=mix(d,[150,166,160],.5);
    return pair(d,n?mix([206,184,136],[134,112,74],v):[8,10,13]);
  });
  // Yellow boarded leaves, 2.2 by 2.8 m.
  cell('barn',350,0,60,70,(u,v,i,j)=>{const seam=i===27||i===28, rail=j<4||j>61||j>30&&j<35;
    return pair([176,138,42].map(c=>c*(seam?.4:rail?1.05:i%7===0?.78:.92+.08*hash(i>>1,j>>3))),[5,4,2]);});
  cell('gdoor',412,0,60,70,(u,v,i,j)=>{const a=i<28?i:55-i, f=a<3||a>25||j<3||j>62;
    return pair(f?[130,134,134]:a>21&&j>26&&j<44?[176,178,176]:mix([58,68,70],[34,40,42],v),f?[10,10,10]:mix([206,184,140],[130,108,74],v));});
  cell('louvre',474,0,34,34,(u,v,i,j)=>pair(j%5<2?[44,46,48]:[92,97,100],[4,4,5]));
  cell('leaf',474,36,34,34,(u,v,i,j)=>pair([128,98,62].map(c=>c*(i%6===0?.7:j<2||j>27?.8:.95+.08*hash(i,j>>2))),[4,3,2]));
  // Curtain wall of the hall: mint panes with white film, 3.6 by 3.6 m.
  for(let n=0;n<1;n++)cell('hall'+n,246+n*126,72,124,62,(u,v,i,j)=>{
    const bay=floor(i/30), bar=i%30<1||j===20||j===21||j===45, film=j>21&&j<45&&hash(bay,n)>.3;
    return pair(bar?[104,124,124]:film?[136,164,154]:mix([92,132,134],[52,78,82],v+.12*hash(bay,n+4)),bar?[10,12,12]:bay===1?mix([150,140,108],[96,84,58],v):[9,13,15]);
  });
  // Standing seams every 0.5 m, 6 by 4.8 m. Tiles, 4.8 by 3.3 m.
  cell('metal',246,136,124,60,(u,v,i,j)=>{const q=floor(i/10);return pair([136,141,141].map(c=>c*(i%10===0?.72:i%10===1?1.08:.94+.06*hash(q,floor((j+q*17)/28)))),[4,5,5]);});
  cell('tile',372,136,124,60,(u,v,i,j)=>pair([72,74,77].map(c=>c*(j%5===4?.68:i%5<1?.76:i%5<3?1.1:.95)*(.94+.1*hash(floor(i/5),floor(j/5)))),[3,3,4]));
  cell('shop',246,198,124,40,(u,v,i,j)=>{const f=i%30<3||j<3||j>31;return pair(f?[126,130,128]:mix([62,72,74],[38,44,46],v),f?[8,8,8]:floor(i/30)%2?mix([196,174,130],[120,100,68],v):[9,11,13]);});
  cell('box',372,198,80,40,(u,v,i,j)=>{const f=i%25<1||j>33;return pair(f?[150,158,156]:mix([120,146,146],[70,92,94],v),f?[14,14,13]:mix([224,214,184],[168,150,112],v));});

  const BR=['brick',3.75,1.875,.25,.15625,4/240], NW=['new',3.75,1.71875,.25,.15625,4/240], BU=['buff',1.75,.78125,.25,.15625,4/112], METAL=['metal',6,4.8,.5], TILE=['tile',4.8,3.3,.2,.3];
  let seed=0;
  const coll=[], far=[], local=r=>r.map(([a,b])=>[a-x,b-z]);
  const body=(u,v,a,b,Y,low)=>coll.push({pts:local(rect(u,v,a,b)).map(p=>p.map(fix)),h:fix(Y),low:fix(low??-6)});
  const shape=(u,v,a,b,Y,color,low)=>far.push(farBlock(local(rect(u,v,a,b)),fix(Y),color,low??-6));

  // ---- parts shared by the houses. Every house has its own floor level b.
  const house=(b)=>{
    const m=masonry(k,P,b), {at,dir,side,plane,sheet,flat,wall,slope,cap,block}=m;
    // The four walls: S lane side of north houses or yard side (-v), N (+v), E (-u, to the entrance), W (+u).
    const walls=(u,v,a,c)=>({N:side(a,c,u,c),E:side(u,c,u,v),S:side(u,v,a,v),W:side(a,v,a,c)});
    const foot=(s,low=-1.2)=>s.surface(0,s.length,b-5,b+low,0,uv('jamb'));
    // low: brick starts there, under the ground.
    const plain=(s,Y,skin,holes=[],low=-1.2)=>{foot(s,low);wall(s,0,s.length,low,Y,holes,skin,'jamb');};
    // Sloped bar over a wall from (m,y) to (M,Y): depth d (in) to D (out), t high.
    const rake=(s,[l,y],[r,Y],d,D,t,name)=>{
      const p=(q,h,e)=>s.p(q,b+h,e), out=p(0,0,1).map((c,i)=>c-p(0,0,0)[i]), q=(h,e)=>[p(l,y+h,e),p(r,Y+h,e)];
      plane([...q(0,D),...q(t,D).reverse()],name,out); plane([...q(0,d),...q(t,d).reverse()],name,out.map(c=>-c));
      plane([...q(t,d),...q(t,D).reverse()],name); plane([...q(0,d),...q(0,D).reverse()],name,[0,-1,0]);
    };
    // Brick gable over a wall, with stepped bands under its coping.
    const gable=(s,c,w,y,Y,skin,{up=.3,trim='coping',band=true}={})=>{
      sheet(flat(s),[[c-w,y],[c-w,y+up],[c,Y+up],[c+w,y+up],[c+w,y]],...skin);
      for(const q of [-1,1]){
        const e=[c+q*w,y+up], f=[c,Y+up], [l,r]=q<0?[e,f]:[f,e];
        rake(s,l,r,-.32,.09,.12,trim);
        if(band)detail(()=>rake(s,[l[0],l[1]-.42],[r[0],r[1]-.42],0,.06,.3,'jamb'));
      }
      // Its back over the roof.
      const n=s.p(0,0,0).map((v,i)=>v-s.p(0,0,1)[i]);
      for(const q of [-1,1])plane([s.p(c+q*w,b+y-.1,-.32),s.p(c,b+Y-.1,-.32),s.p(c,b+Y+up,-.32),s.p(c+q*w,b+y+up,-.32)],'jamb',n);
    };
    const window=(name,{sill='stone',lintel=0}={})=>(s,{a,b:e,f,h,d,face:q})=>{
      put(s,a,e,b+f,b+h,d,name??'win'+(hash(++seed,3)>.62?1:0));
      if(sill){const l=a-.1,r=e+.1;s.surface(l,r,b+f-.13,b+f,q+.08,uv(sill));s.cap(l,r,b+f,d,q+.08,uv(sill));s.cap(l,r,b+f-.13,q+.08,q,uv(sill));}
      if(lintel)s.surface(a-.12,e+.12,b+h,b+h+lintel,q+.025,uv('stone'));
    };
    const W=(c,f,h,w=1.1,o={})=>({c,w,f,h,q:.22,draw:window(o.name,o),...o.rise&&{rise:o.rise,n:6}});
    // Leaves of a door on a frame that stands out a little.
    const D=(c,f,h,w,name,{canopy=0,lintel=.22,rise=0,frame}={})=>({c,w,f,h,q:.3,rise,n:6,floor:'stone',draw:(s,{a,b:e,d,face:q})=>{
      put(s,a,e,b+f,b+h,d,name); if(frame)detail(()=>{for(const [l,r] of [[a,a+.08],[e-.08,e]])box(s,l,r,b+f,b+h-rise,d,d+.1,frame);});
      if(lintel&&!rise)box(s,a-.2,e+.2,b+h,b+h+lintel,q-.02,q+.05,'stone');
      if(canopy){ // glass on three steel arms
        const y=b+h+lintel+.1, l=a-.35, r=e+.35;
        box(s,l,r,y+.16,y+.2,q,q+canopy,'line');
        for(const t of [l+.05,(l+r)/2-.04,r-.13])detail(()=>box(s,t,t+.08,y,y+.16,q,q+canopy-.1,'steel'));
        detail(()=>box(s,l,r,y+.06,y+.14,q+canopy-.18,q+canopy-.1,'steel'));
      }
    }});
    const bar3=(s,l,r,y,Y,d,D,name)=>{s.surface(l,r,y,Y,D,uv(name));s.end(l,y,Y,d,D,uv(name));s.end(r,y,Y,D,d,uv(name));};
    const pipe=(s,c,Y)=>detail(()=>{bar3(s,c-.06,c+.06,b-1.4,b+Y-.35,.02,.17,'steel');box(s,c-.14,c+.14,b+Y-.4,b+Y-.12,.02,.24,'steel');bar3(s,c-.09,c+.09,b+2.2,b+2.27,.02,.19,'steeldark');});
    const pier=(s,l,r,y,Y,d,skin)=>{sheet(flat(s,d),[[l,y],[l,Y],[r,Y],[r,y]],...skin);s.end(l,b+y,b+Y,0,d,uv('jamb'));s.end(r,b+y,b+Y,d,0,uv('jamb'));s.cap(l,r,b+Y,0,d,uv('jamb'));};
    // Two roof planes with their ridge along u or v, between eaves.
    const ridgeU=(u,a,v,c,y,pitch,skin,e=0)=>{const R=(c-v)/2+e;for(const s of [side(a,c+e,u,c+e),side(u,v-e,a,v-e)])slope(s,[[0,0],[0,R],[a-u,R],[a-u,0]],y-e*pitch,pitch,skin);return y+(R-e)*pitch;};
    const ridgeV=(u,a,v,c,y,pitch,skin,e=0)=>{const R=(a-u)/2+e;for(const s of [side(u-e,c,u-e,v),side(a+e,v,a+e,c)])slope(s,[[0,0],[0,R],[c-v,R],[c-v,0]],y-e*pitch,pitch,skin);return y+(R-e)*pitch;};
    // Flat roof behind a coping.
    const flatTop=(u,v,a,c,Y,trim='coping',deep=.35)=>{
      plane([at(u,v,Y-deep),at(a,v,Y-deep),at(a,c,Y-deep),at(u,c,Y-deep)],'roofflat');
      for(const s of Object.values(walls(u,v,a,c))){box(s,0,s.length,b+Y-.02,b+Y+.12,-.3,.08,trim);}
      for(const s of [side(u+.3,c-.3,a-.3,c-.3),side(a-.3,c-.3,a-.3,v+.3),side(a-.3,v+.3,u+.3,v+.3),side(u+.3,v+.3,u+.3,c-.3)])s.surface(0,s.length,b+Y-deep,b+Y,0,uv('jamb'));
    };
    return {...m,b,walls,foot,plain,rake,gable,window,W,D,pipe,pier,ridgeU,ridgeV,flatTop};
  };
  const lane=(u,v)=>g(u,v);

  // ==== South-west side of the lane ====
  // 1. East block: new brick house at the entrance, the old gabled warehouse
  //    behind the white front and the two storey shop.
  {
    const b=lane(16,-10), h=house(b), {walls,plain,W,D,pipe,flatTop,side,wall,sheet,flat,block,gable,rake,ridgeU,area,foot}=h;
    { const u=8.6,v=-35.2,a=20.2,c=-12.7,Y=8.6, w=walls(u,v,a,c), L=c-v, op={lintel:.2};
      // To the street: a stack of narrow windows near the corner, repeated behind.
      plain(w.E,Y,NW,[2,8.8,15.6].flatMap(q=>[W(q,1.25,3.35,1.05,op),W(q,5,6.95,1.05,op)]));
      const f=lane(17.6,c)-b;
      plain(w.N,Y,NW,[W(2.7,4.6,7.2,2.3,{name:'win0'}),D(2.7,f,f+2.6,2.1,'gdoor',{canopy:1.2}),W(7,1.5,2.7,1.2)]);
      plain(w.S,Y,NW,[3.2,8.4].flatMap(q=>[W(q,1.2,3.2,1.5,op),W(q,4.9,6.9,1.5,op)]));
      foot(w.W); area(w.W,0,L,-1.2,Y,0,NW);
      flatTop(u,v,a,c,Y,'white'); pipe(w.E,.35,Y);
      block(11,-26,17,-20,Y-.35,Y+1.3,'louvre',{top:'steel'});
      h.line(w.N,'칠통마당',8.9,1.02,.075,6.9,'letters',.07,glyphs,.85);
      body(u,v,a,c,b+Y); shape(u,v,a,c,b+Y,0x7a5447);
    }
    { // Old warehouse: gable to the entrance, tiled roof.
      const u=20.2,a=35.9,v=-17.5,c=-7.8,Y=8, w=walls(u,v,a,c), mid=(c-v)/2;
      for(const s of [w.E,w.W]){plain(s,Y,BR,s===w.W?[W(2.2,4.6,6.4),W(7.6,4.6,6.4),W(2.2,1.2,3),W(5,1.2,3)]:[]);gable(s,mid,mid,Y,10.75,BR,{up:.12,trim:'tilecap'});}
      detail(()=>box(w.E,mid-1.6,mid+1.6,b+Y+.1,b+Y+.22,0,.08,'jamb'));
      const top=ridgeU(u+.1,a-.1,v,c,Y,(10.75-Y)/mid,TILE);
      h.cap([u,(v+c)/2,top],[a,(v+c)/2,top],'tilecap',.22); block(u-.08,(v+c)/2-.2,u+.25,(v+c)/2+.2,top,top+.42,'tilecap');
      foot(w.S); area(w.S,0,a-u,-1.2,Y,0,BR); foot(w.N); area(w.N,0,a-u,-1.2,Y,0,BR);
      body(u,v,a,c,b+Y); body(u,v+2.6,a,c-2.6,b+9.6,b+Y); shape(u,v,a,c,b+Y,0x6f4e44); shape(u,v+2.5,a,c-2.5,b+9.9,0x4c4d50,b+Y-1);
    }
    { // White front, its upper floor stands out over the lane.
      const u=19.9,a=24.4,v=-9.9,c=-6.9,Y=8.2, w=walls(u,v,a,c), w2=side(a,c-.75,u,c-.75), f=lane(22,c)-b;
      wall(w.E,0,c-v,4.1,Y,[],['white',9,9],'whitedim');
      { const s=side(u,c-.75,u,v); s.surface(0,s.length,b-5,b+4.1,0,uv('white')); }
      wall(w.N,0,a-u,4.1,Y,[W(2.4,4.95,7,2.5,{sill:'whitedim',name:'win0'})],['white',9,9],'whitedim');
      wall(w2,0,a-u,-1.2,4.1,[{...W(1.2,f+.3,f+2.9,1.1,{name:'win0',sill:'whitedim'}),q:.1},{...D(3,f,f+2.6,1.3,'gdoor',{lintel:0}),q:.1}],['white',9,9],'whitedim'); w2.surface(0,a-u,b-5,b-1.2,0,uv('whitedim'));
      w.N.cap(0,a-u,b+4.1,0,-.75,uv('whitedim'));
      for(const s of [w.E,w.N,w.W]){box(s,0,s.length,b+7.35,b+7.45,0,.06,'whitedim');box(s,0,s.length,b+Y-.12,b+Y+.12,-.1,.12,'white');}
      w.W.surface(0,w.W.length,b+4.1,b+Y,0,uv('white'));
      h.plane([[u,v],[a,v],[a,c],[u,c]].map(p=>h.at(...p,Y+.02)),'roofflat');
      body(u,v,a,c,b+Y,b+4.1); body(u,v,a,c-.75,b+4.1); shape(u,v,a,c,b+Y,0xbcbdb8);
    }
    { // Two storey shop: tall windows over a grey front.
      const u=24.4,a=35.9,c=-6.9,v=-7.9,Y=7.7, s=side(a,c,u,c), f=lane(30,c)-b;
      wall(s,0,a-u,3.7,Y,[1.5,3.9,6.3,8.7,10.6].map(q=>W(q,4.7,6.9,.85,{lintel:.16})),BR,'jamb');
      s.surface(0,a-u,b-5,b-.6,0,uv('stone'));
      for(let q=0;q<4;q++)put(s,.35+q*2.8,.35+q*2.8+2.5,b+min(f,0)-.3,b+3.05,-.28,'shop');
      for(let q=0;q<5;q++){const l=min(a-u-.35,q*2.8);box(s,l,l+.35,b-.6,b+3.05,-.28,0,'steel');}
      s.cap(0,a-u,b-.6,-.3,0,uv('stone')); box(s,0,a-u,b+3.05,b+3.7,-.28,.08,'steel'); box(s,0,a-u,b+Y-.35,b+Y-.2,0,.1,'jamb'); box(s,0,a-u,b+Y,b+Y+.12,-.95,.16,'coping');
      { const e=side(a,v-.1,a,c); foot(e); area(e,0,e.length,-1.2,Y,0,BR); } pipe(s,.2,Y); pipe(s,a-u-.2,Y);
      body(u,v,a,c,b+Y);
    }
    { // Rear part, not seen in any photograph.
      const u=20.2,a=35.9,v=-35.2,c=-17.5,Y=7.2, w=walls(u,v,a,c);
      plain(w.S,Y,NW,[3,7.9,12.8].flatMap(q=>[W(q,1.2,3,1.8),W(q,4.4,6.2,1.8)])); plain(w.W,Y,NW,[5,12].flatMap(q=>[W(q,1.2,3,1.8),W(q,4.4,6.2,1.8)]));
      flatTop(u,v,a,c,Y); body(u,v,a,c,b+Y); shape(u,v,a,c,b+Y,0x7a5447);
    }
  }
  // 2. Gallery of two gables, each with its door to the lane.
  {
    const u=47.6,a=67.9,v=-34.8,c=-7, b=lane(58,-7), h=house(b), {walls,plain,W,D,gable,ridgeV,pipe,area}=h, w=walls(u,v,a,c), Y=5.65, T=8.35, H=(a-u)/4;
    for(const [s,front] of [[w.N,1],[w.S,0]]){
      const doors=front?[[a-u-3*H,'gdoor'],[H,'gdoor']]:[], f=q=>lane(a-q,c)-b;
      plain(s,Y,NW,front?[...doors.map(([q,n])=>D(q,f(q),f(q)+2.45,1.9,n,{canopy:.95,frame:'jamb'})),...doors.map(([q])=>W(q-.02,f(q)+3.85,f(q)+4.8,.75,{sill:'jamb',lintel:.12}))]
        :[H-1.8,H+1.8,3*H-1.8,3*H+1.8].map(q=>W(q,1.6,3.4,1.4)));
      for(const q of [H,3*H]){gable(s,q,H,Y,T,NW,{up:.25});}
      detail(()=>{box(s,0,a-u,b+Y-.42,b+Y-.28,0,.05,'jamb');box(s,0,a-u,b+Y-.28,b+Y-.12,0,.1,'jamb');});
      for(const q of [H,3*H])detail(()=>put(s,q-.35,q+.35,b+Y+.7,b+Y+1.3,.02,'louvre'));
    }
    for(const s of [w.E,w.W]){plain(s,Y,NW,[6,14,22].map(q=>W(q,3.2,4.7,1.8)));box(s,0,s.length,b+Y-.1,b+Y+.1,0,.16,'steel');}
    for(const q of [0,1]){const l=u+q*2*H;const t=ridgeV(l,l+2*H,v+.3,c-.3,Y,(T-Y)/H,METAL);h.cap([l+H,v+.3,t],[l+H,c-.3,t],'steel',.18);body(l+2.4,v,l+2*H-2.4,c,b+7.2,b+Y);shape(l+2,v,l+2*H-2,c,b+7.7,0x8b9090,b+Y-1);}
    pipe(w.N,.25,Y); pipe(w.N,2*H,Y-.3); pipe(w.N,a-u-.25,Y);
    body(u,v,a,c,b+Y); shape(u,v,a,c,b+Y,0x7a5447);
  }
  // 3. Small warehouse under a steep metal roof.
  {
    const u=69.1,a=83.6,v=-18.2,c=-7.7, b=lane(76,-7.7), h=house(b), {walls,plain,W,D,gable,ridgeU,pipe,pier}=h, w=walls(u,v,a,c), Y=6.5, T=9.3, H=(c-v)/2;
    const f=lane(76,c)-b;
    plain(w.N,Y,BR,[W(2.2,1.4,3.2),D(7.2,f,f+2.7,2,'gdoor',{canopy:.9}),W(12.2,1.4,3.2)]); plain(w.S,Y,BR,[2.2,7.2,12.2].map(q=>W(q,1.4,3.2)));
    for(const s of [w.N,w.S]){for(const q of [0,4.55,9.5,14.1])pier(s,q,q+.4,-1.2,Y-.45,.1,BR);box(s,0,a-u,b+Y-.45,b+Y-.18,0,.16,'jamb');box(s,0,a-u,b+Y-.02,b+Y+.42,-.12,.24,'steel');}
    for(const s of [w.E,w.W]){plain(s,Y,BR,s===w.W?[W(5.2,4.2,5.6,1.2)]:[]);gable(s,H,H,Y,T,BR,{up:.2,trim:'steel',band:false});pier(s,0,.45,-1.2,Y,.1,BR);pier(s,2*H-.45,2*H,-1.2,Y,.1,BR);}
    const t=ridgeU(u+.2,a-.2,v,c,Y+.15,(T-Y)/H,METAL); h.cap([u+.2,(v+c)/2,t],[a-.2,(v+c)/2,t],'steel',.2);
    pipe(w.N,.7,Y); pipe(w.N,a-u-.7,Y);
    body(u,v,a,c,b+Y); body(u,v+2.4,a,c-2.4,b+8,b+Y); shape(u,v,a,c,b+Y,0x6f4e44); shape(u,v+2.3,a,c-2.3,b+8.6,0x8b9090,b+Y-1);
  }
  // 4. L shaped warehouse round the yard, with yellow doors, and its steel walkway.
  {
    const b=lane(104,-10), h=house(b), {walls,plain,W,D,gable,ridgeU,ridgeV,pipe,pier,block,wall,foot}=h, Y=6.2, T=8.7;
    const u=91.2,m=115.7,a=127.2,v=-17.8,c=-6,v2=-28, H=(c-v)/2, H2=(a-m)/2;
    const S=h.side(u,v,m,v), E2=h.side(m,v,m,v2), S2=h.side(m,v2,a,v2), W2=h.side(a,v2,a,c), N=h.side(a,c,u,c), E=h.side(u,c,u,v);
    const f=(p,q)=>lane(p,q)-b, shut=(q,y=4.3,w=.8,t=1.15)=>({c:q,w,f:y,h:y+t,q:.1,draw:(s,{a,b:e,f,h,d})=>{put(s,a,e,b+f,b+h,d,'barn',0,.48);box(s,a-.1,e+.1,b+f-.12,b+f,d,.06,'stone');detail(()=>box(s,a-.15,e+.15,b+h,b+h+.16,-.02,.04,'stone'));}});
    const bar=(s,l,r)=>{ // corbelled cornice under a stone coping
      box(s,l,r,b+Y-.1,b+Y+.12,0,.06,'jamb');box(s,l,r,b+Y+.12,b+Y+.36,0,.13,'jamb');box(s,l,r,b+Y+.36,b+Y+.5,-.28,.18,'coping');
    };
    const piers=(s,list)=>{for(const q of list)pier(s,q-.22,q+.22,-1.2,Y-.1,.1,BR);};
    // Yard side of the long wing.
    plain(S,Y,BR,[D(4.6,f(u+4.6,v),f(u+4.6,v)+2.75,2.2,'barn',{frame:'yellowdim'}),shut(4.6),D(12.2,f(u+12.2,v),f(u+12.2,v)+2.75,2.2,'barn',{frame:'yellowdim'}),shut(12.2),D(20,f(u+20,v),f(u+20,v)+2.75,2.2,'barn',{frame:'yellowdim'}),shut(20)]);
    bar(S,0,m-u); piers(S,[.6,8.4,16.2]); pipe(S,8,Y); pipe(S,1.1,Y);
    // Cross wing: folding glass doors and a strip window to the yard.
    { const L=v-v2; plain(E2,Y,BR,[{c:4.9,w:3.4,f:f(m,-23),h:f(m,-23)+2.6,q:.25,floor:'stone',draw:(s,{a,b:e,f,h,d})=>put(s,a,e,b+f,b+h,d,'shop')},W(1.6,1.3,2.2,1.7,{name:'win0'}),shut(4.9,4.2)]); box(E2,0,L,b+Y-.12,b+Y+.12,0,.24,'steel'); piers(E2,[3,7,L-.3]); pipe(E2,L-.8,Y); }
    plain(S2,Y,BR,[W(3,1.6,3.4),W(8.5,1.6,3.4),shut(5.75,4.6)]); gable(S2,H2,H2,Y,T,BR,{up:.35}); piers(S2,[.25,a-m-.25]);
    plain(W2,Y,BR,[W(4,1.6,3.6,1.3,{lintel:.16}),W(11,1.6,3.6,1.3,{lintel:.16}),shut(4,4.55),shut(11,4.55),shut(18,4.55)]); bar(W2,0,c-v2); piers(W2,[.25,7.5,14.5,c-v2-.25]); pipe(W2,c-v2-1,Y);
    // Lane side.
    { const q=[7,16.5,26,32], at=p=>f(a-p,c); plain(N,Y,BR,q.flatMap((p,i)=>i===1?[D(p,at(p),at(p)+2.6,2,'gdoor',{canopy:.9}),shut(p)]:i===3?[D(p,at(p),at(p)+2.6,2,'barn',{frame:'yellowdim'}),shut(p)]:[W(p,1.4,3.1,1.3,{lintel:.16}),shut(p)]));
      bar(N,0,a-u); piers(N,[.25,3.4,11.8,21.2,29,a-u-.25]); pipe(N,1.2,Y);pipe(N,21.8,Y); detail(()=>box(N,6.1,7.9,b+3.4,b+3.5,0,.7,'steeldark')); }
    // Gable end by the walkway, between two broad piers.
    plain(E,Y,BR,[]); gable(E,H,H,Y,T,BR,{up:.35});
    for(const q of [.35,2*H-.35])pier(E,q-.4,q+.4,-1.2,Y+.75,.14,BR); piers(E,[H-1.9]);
    detail(()=>{put(E,H-.4,H+.4,b+T-1.75,b+T-.7,.04,'barn',0,.48);for(const q of [H-2.7,H+2.7])put(E,q-.3,q+.3,b+Y+.15,b+Y+.6,.02,'louvre');});
    const pitch=(T-Y)/H, t=ridgeU(u+.3,m+H2,v,c,Y+.1,pitch,METAL), t2=ridgeV(m,a,v2+.3,c,Y+.1,(T-Y)/H2,METAL);
    h.cap([u+.3,(v+c)/2,t],[m+H2,(v+c)/2,t],'steel',.18); h.cap([m+H2,v2+.3,t2],[m+H2,c-H2*.01,t2],'steel',.18);
    // The cross wing ends on the lane in a hidden hip: close it with brick.
    gable(N,H2,H2,Y+.1,T,BR,{up:.02,band:false});
    body(u,v,m,c,b+Y+.4); body(m,v2,a,c,b+Y+.4); body(u,v+2.6,m,c-2.6,b+7.8,b+Y); body(m+2.6,v2,a-2.6,c,b+7.8,b+Y);
    shape(u,v,m,c,b+Y,0x6f4e44); shape(m,v2,a,c,b+Y,0x6f4e44); shape(u,v+2.4,m,c-2.4,b+8,0x8b9090,b+Y-1); shape(m+2.4,v2,a-2.4,c,b+8,0x8b9090,b+Y-1);

    // Walkway round the yard and along the gable: 1.5 m wide, 3.2 m up.
    const y=3.2, legs=(p,q)=>{const l=g(p,q)-b-1;block(p-.1,q-.1,p+.1,q+.1,l,y-.3,'steel');};
    const deck=(p,q,r,s)=>{block(p,q,r,s,y-.3,y,'steel',{top:'deck',under:'steeldark'});body(p,q,r,s,b+y,b+y-.3);};
    deck(88.2,-19.7,115.3,-18.2); deck(113.8,-28,115.3,-19.7); deck(88.2,-18.2,89.7,-6.4);
    for(const p of [89.4,96.8,104.2,111.8]){legs(p,-19.45);legs(p,-18.4);} for(const q of [-23.5,-27.6])legs(114,q); for(const q of [-13,-6.8]){legs(88.45,q);legs(89.45,q);}
    detail(()=>{for(const r of [[88.2,-19.7,115.3,-19.7],[113.8,-28,113.8,-19.7],[113.8,-28,115.3,-28],[88.2,-19.7,88.2,-14.6],[88.2,-12.4,88.2,-6.4],[89.7,-18.2,89.7,-6.4],[88.2,-6.4,89.7,-6.4]])rail(h,...r,y);});
    // Lift box, between the two warehouses.
    const e=g(86,-13)-b;
    block(85.6,-14.5,87.2,-12.5,e-2,7.2,'steeldark',{top:'steel'}); detail(()=>{for(const [p,q] of [[85.6,-14.5],[87.2,-14.5],[85.6,-12.5],[87.2,-12.5]])block(p-.1,q-.1,p+.1,q+.1,e-2,7.35,'steel');});
    for(const [p,q,P2,Q2] of [[87.2,-12.5,85.6,-12.5],[87.2,-14.5,87.2,-12.5],[85.6,-14.5,87.2,-14.5]]){const s=h.side(p,q,P2,Q2);for(let i=0;i<3;i++)put(s,.1,s.length-.1,b+e+i*2.2,b+e+i*2.2+2.1,.03,'box',0,.6);} detail(()=>put(h.side(85.6,-12.5,85.6,-14.5),.3,1.7,b+e,b+e+2.3,.03,'gdoor')); block(87.2,-14.4,88.2,-12.6,y-.3,y,'steel',{top:'deck',under:'steeldark'});
    body(85.6,-14.5,87.2,-12.5,b+7.2);
  }
  // Rail of posts and four lines along u or v, 1.1 m high.
  function rail(h,u,v,a,c,y){
    const L=hypot(a-u,c-v), n=max(1,ceil(L/2.1)), w=.022;
    for(let i=0;i<=n;i++){const p=u+(a-u)*i/n,q=v+(c-v)*i/n;const t=[[p+w,q+w],[p-w,q],[p+w,q-w]];t.forEach((e,j)=>h.side(...e,...t[(j+1)%3]).surface(0,hypot(e[0]-t[(j+1)%3][0],e[1]-t[(j+1)%3][1]),h.b+y,h.b+y+1.1,0,uv('steel')));}
    for(const t of [.25,.52,.8])h.block(min(u,a)-.008,min(v,c)-.008,max(u,a)+.008,max(v,c)+.008,y+t,y+t+.025,'steel');
    h.block(min(u,a)-.03,min(v,c)-.03,max(u,a)+.03,max(v,c)+.03,y+1.08,y+1.14,'steel');
  }
  // 5. Footbridge over the lane between the white front and the north galleries.
  {
    const b=lane(38,0), h=house(b), {block}=h, y=4.5, u=36.3,a=38.9;
    block(u,-13.5,a,14,3.6,y,'white',{top:'deck',under:'steeldark'}); body(u,-13.5,a,14,b+y,b+3.6);
    detail(()=>{for(const q of [u,a])rail(h,q,-13.5,q,14,y); rail(h,u,-13.5,a,-13.5,y); rail(h,u,14,a,14,y);
      const s=h.side(u,7,u,-7), t=h.side(a,-7,a,7); for(const e of [s,t])box(e,0,14,b+3.6,b+3.72,0,.12,'whitedim'),box(e,0,14,b+y-.12,b+y,0,.12,'whitedim');});
    for(const v of [-13.2,-7.4,7.4,13.7])for(const q of [u+.2,a-.2])block(q-.13,v-.13,q+.13,v+.13,g(q,v)-b-1,3.6,'steel');
    // Stair along the wall of the east block.
    const n=22, v0=-13.5, to=g(37.6,-20)-b;
    for(let i=0;i<n;i++){const t=y-(y-to)*(i+1)/n, q=v0-i*.29;block(36.7,q-.3,38.5,q,t-.05,t,'steel');}
    for(const p of [36.66,38.5]){const lo=v0-n*.29, c=(q,t,e)=>h.at(q,t,e);
      for(const [d,e] of [[p,-1],[p+.05,1]])h.plane([c(d,v0,y-.3),c(d,v0,y),c(d,lo,to+.12),c(d,lo,to-.2)],'steel',h.dir(e,0));
      h.plane([c(p,v0,y),c(p+.05,v0,y),c(p+.05,lo,to+.12),c(p,lo,to+.12)],'steel');
      detail(()=>{for(const t of [.5,1])h.plane([c(p,v0,y+t),c(p+.05,v0,y+t),c(p+.05,lo,to+t+.12),c(p,lo,to+t+.12)],'steel');
        for(const [d,e] of [[p,-1],[p+.05,1]])for(const t of [.5,1])h.plane([c(d,v0,y+t-.05),c(d,v0,y+t),c(d,lo,to+t+.12),c(d,lo,to+t+.07)],'steel',h.dir(e,0));
        for(let i=0;i<=6;i++){const q=v0-i/6*n*.29,t=y+(to+.12-y)*i/6;block(p,q-.02,p+.05,q+.02,t,t+1,'steel');}});}
    body(36.7,v0-2.1,38.5,v0,b+y-1.2); body(36.7,v0-4.2,38.5,v0-2.1,b+y-2.6);
  }

  // ==== North-east side of the lane ====
  // 6. Shipping office of 1888: buff brick over a red brick base.
  {
    const u=107.1,a=124.9,v=14.4,c=26.5,c2=30.6,u2=113, b=lane(116,14.4), h=house(b), {side,wall,foot,area,W,D,block}=h, Y=6.9, R=2.05;
    const f=(p,q)=>lane(p,q)-b;
    const run=[side(u,v,a,v),side(a,v,a,c2),side(a,c2,u2,c2),side(u2,c2,u2,c),side(u2,c,u,c),side(u,c,u,v)];
    const green={sill:'stone',lintel:.2};
    run.forEach((s,i)=>{
      const L=s.length;
      const cs=i===0?[2,4.9,12.3,15.6]:i===1?[2.6,6,9.8,13.6]:i===5?[3,6,9.2]:[];
      foot(s);
      const door=i===0?[D(8.6,f(u+8.6,v),f(u+8.6,v)+2.9,1.7,'leaf',{lintel:.3})]:[];
      wall(s,0,L,-1.2,R+.9,door,BR,'jamb'); wall(s,0,L,R+.9,Y,cs.map(q=>W(q,R+1.25,R+3.2,1.05,green)),BU,'buff');
      box(s,0,L,b+R+.72,b+R+.9,0,.09,'stone'); box(s,0,L,b+Y-.75,b+Y-.62,0,.08,'stone');
      box(s,0,L,b+Y-.2,b+Y,0,.16,'stone'); box(s,0,L,b+Y,b+Y+.14,-.35,.22,'coping');
      if(i===0||i===1)detail(()=>{for(let q=.7;q<L-.3;q+=1.5)box(s,q,q+.35,b+Y-.36,b+Y-.2,0,.12,'stone');});
      if(cs.length)detail(()=>{for(const q of cs){for(let t=-.5;t<.51;t+=.25)s.surface(q+t-.015,q+t+.015,b+R+1.25,b+R+1.7,.05,uv('dark'));box(s,q-.55,q+.55,b+R+1.68,b+R+1.72,.02,.07,'dark');}});
    });
    // Square piers that rise over the parapet.
    for(const [p,q] of [[a-.45,v+.05],[u+.45,v+.05],[u+6.6,v+.05],[u+10.6,v+.05],[a-.05,v+7.4]]){
      const w=.42, ring=[[p+w,q+w],[p-w,q+w],[p-w,q-w],[p+w,q-w]];
      ring.forEach((t,i)=>{const s=side(...t,...ring[(i+1)%4]);area(s,0,2*w,-1.2,R+.9,0,BR);area(s,0,2*w,R+.9,8,0,BU);});
      block(p-w-.08,q-w-.08,p+w+.08,q+w+.08,8,8.2,'stone',{top:'coping'});
    }
    h.plane([[u,v],[a,v],[a,c],[u,c]].map(t=>h.at(...t,Y-.1)),'roofflat'); h.plane([[u2,c],[a,c],[a,c2],[u2,c2]].map(t=>h.at(...t,Y-.1)),'roofflat');
    body(u,v,a,c,b+Y); body(u2,c,a,c2,b+Y); shape(u,v,a,c,b+Y,0x877a5f); shape(u2,c,a,c2,b+Y,0x877a5f);
  }
  // 7. Double warehouse, two gables to the entrance square.
  {
    const u=85.2,a=103.3,v=8.6,c=34.2, b=lane(95,8.6), h=house(b), {walls,plain,wall,foot,W,D,gable,ridgeU,pipe,pier}=h, w=walls(u,v,a,c), Y=6.5, T=9, H=(c-v)/4;
    const f=q=>lane(u+q,v)-b;
    for(const s of [w.E,w.W]){plain(s,Y,BR,[]);for(const q of [H,3*H]){gable(s,q,H,Y,T,BR,{up:.3});detail(()=>put(s,q-.4,q+.4,b+Y+.6,b+Y+1.15,.02,'louvre'));}
      detail(()=>{box(s,0,c-v,b+Y-.3,b+Y-.12,0,.09,'jamb');box(s,0,c-v,b+Y-.12,b+Y+.06,0,.15,'jamb');}); pier(s,s===w.W?0:c-v-.6,s===w.W?.6:c-v,-1.2,Y+.6,.12,BR);}
    // Lane side: wooden doors under a concrete band, arched windows above.
    { const s=w.S, L=a-u, doors=[2.6,6.9,11.2,15.5];
      foot(s); wall(s,0,L,-1.2,3.55,doors.map((q,i)=>D(q,f(q),f(q)+2.6,2.3,i%2?'gdoor':'leaf',{lintel:0,frame:'steel'})),BR,'jamb');
      wall(s,0,L,3.55,Y,doors.map(q=>W(q,4.15,5.9,.95,{rise:.3,name:'win0'})),BR,'jamb');
      box(s,0,L,b+3.15,b+3.5,0,.12,'stone'); box(s,.4,L-.4,b+3.5,b+3.56,0,.75,'steel');
      box(s,0,L,b+Y-.12,b+Y+.12,0,.28,'steel'); box(s,0,L,b+Y-.42,b+Y-.12,0,.1,'jamb'); pipe(s,.3,Y); pipe(s,L-.8,Y); pipe(s,9.05,Y); }
    plain(w.N,Y,BR,[],1.2);
    for(const q of [0,1]){const l=v+q*2*H,t=ridgeU(u+.3,a-.3,l,l+2*H,Y+.05,(T-Y)/H,TILE);h.cap([u+.3,l+H,t],[a-.3,l+H,t],'tilecap',.2);body(u,l+3,a,l+2*H-3,b+8,b+Y);shape(u,l+2.6,a,l+2*H-2.6,b+8.2,0x4c4d50,b+Y-1);}
    body(u,v,a,c,b+Y); shape(u,v,a,c,b+Y,0x6f4e44);
  }
  // 8. Three storey house under a hipped roof of dark tiles.
  {
    const u=70.1,m=76.5,a=84.3,v=10.7,c=19.1,c2=33.9, b=lane(77,10.7), h=house(b), {side,plain,W,D,pipe,hip}=h, Y=11.9;
    const run=[side(u,v,a,v),side(a,v,a,c2),side(a,c2,m,c2),side(m,c2,m,c),side(m,c,u,c),side(u,c,u,v)], o={lintel:.22};
    const col=(q,low=true)=>[...low?[W(q,1.2,3,1.15,o)]:[],W(q,5,6.8,1.15,o),W(q,8.9,10.7,1.15,o)];
    const f=lane(74,v)-b;
    plain(run[0],Y,NW,[...col(2),D(6.6,f,f+2.6,1.9,'gdoor',{canopy:.9}),W(6.6,5,6.8,1.15,o),W(6.6,8.9,10.7,1.15,o),...col(11.6)]);
    plain(run[1],Y,NW,[4,10,16,21].flatMap(q=>[W(q,8.9,10.7,1.15,o)])); plain(run[2],Y,NW,[2,5.8].flatMap(q=>col(q,false)),1.2);
    plain(run[3],Y,NW,[4,10].flatMap(q=>[W(q,8.9,10.7,1.15,o)])); plain(run[4],Y,NW,[3.2].flatMap(q=>col(q,false))); plain(run[5],Y,NW,[2.2,6].flatMap(q=>col(q)));
    for(const s of run)box(s,0,s.length,b+Y-.2,b+Y+.06,0,.22,'whitedim');
    hip(u-.35,v-.35,a+.35,c+.35,Y+.04,.5,TILE); hip(m-.35,v-.35,a+.35,c2+.35,Y+.04,.5,TILE);
    detail(()=>{const w=(a-m)/2+.35,t=Y+.04+w*.5;h.cap([(m+a)/2,v-.35+w,t],[(m+a)/2,c2+.35-w,t],'tilecap',.18);const w2=(c-v)/2+.35,t2=Y+.04+w2*.5;h.cap([u-.35+w2,(v+c)/2,t2],[a-w2,(v+c)/2,t2],'tilecap',.18);});
    pipe(run[0],.3,Y); pipe(run[0],a-u-.3,Y); pipe(run[5],.3,Y);
    body(u,v,a,c,b+Y); body(m,c,a,c2,b+Y); body(m+1.8,v+1.8,a-1.8,c2-1.8,b+13.2,b+Y); shape(u,v,a,c,b+Y,0x7a5447); shape(m,c,a,c2,b+Y,0x7a5447); shape(u+2,v+2,a-2,c-2,b+13.3,0x4c4d50,b+Y-1); shape(m+1.8,v+1.8,a-1.8,c2-1.8,b+13.4,0x4c4d50,b+Y-1);
    // Steel gate and ramp in the gap to the next house.
    const h2=house(lane(68,9)); for(const p of [66.9,69.7])h2.block(p-.1,9.3,p+.1,9.6,-1.5,5,'steel'); h2.block(66.8,9.3,69.8,9.6,5,5.25,'steel',{under:'steeldark'})
  }
  // 9. Three storey house: its lane end is an open porch of brick piers and steel.
  {
    const u=57.6,a=66.6,v=9,c=34.4,r=16, b=lane(62,9), h=house(b), {side,walls,plain,W,D,area,foot,gable,ridgeV,rake,block,sheet,flat,pipe}=h, Y=11.7, T=13.8, H=(a-u)/2, o={lintel:.22};
    const back=walls(u,r,a,c), front=walls(u,v,a,r), f=lane(62,v)-b;
    plain(back.S,Y,NW,[2.1,6.9].flatMap(q=>[W(q,5,6.8,1.15,o),W(q,8.9,10.7,1.15,o),W(q,1.2,3.2,1.15,o)]));
    for(const s of [back.E,back.W])plain(s,Y,NW,[3.5,11].flatMap(q=>[W(q,5.1,6.9,1.15,o),W(q,8.9,10.7,1.15,o)]));
    plain(back.N,Y,NW,[],1.2); gable(back.N,H,H,Y,T,NW,{up:.25,band:false});
    // Piers at both lane corners, brick bands of the gable over the opening.
    const w=.75;
    for(const p of [u,a-w])Object.values(walls(p,v,p+w,v+w)).forEach(s=>{foot(s);area(s,0,w,-1.2,Y,0,NW);});
    const y0=10.9;
    area(front.S,w,a-u-w,y0,Y,0,NW); front.S.cap(w,a-u-w,b+y0,0,-.45,uv('jamb')); { const s=side(a-w,v+.45,u+w,v+.45); s.surface(0,s.length,b+y0,b+Y,0,uv('jamb')); }
    gable(front.S,H,H,Y,T,NW,{up:.25});
    for(const [p,s] of [[u,front.E],[a,front.W]]){box(s,s===front.W?w:0,s.length-(s===front.E?w:0),b+Y-.45,b+Y,-.35,0,'steel');}
    h.plane([[u,v],[a,v],[a,r],[u,r]].map(t=>h.at(...t,Y-.05)),'steeldark',[0,-1,0]);
    // Steel grid of the openings: two lines across, posts between.
    const bars=(s,l,q,n)=>{for(let i=1;i<n;i++){const t=l+(q-l)*i/n;box(s,t-.05,t+.05,b+3.3,b+y0+.4,-.35,-.23,'steel');}for(const t of [3.3,5.9,8.5])box(s,l,q,b+t-.05,b+t+.06,-.36,-.22,'steel');};
    bars(front.S,w,a-u-w,3); bars(front.W,w,r-v,3); bars(front.E,0,r-v-w,3);
    // Floor of the porch and the white glazed box that stands out of it.
    const X0=u+1.2, X1=69.2, Z0=v+.25, Z1=14.6, top=3; const bx=walls(X0,Z0,X1,Z1), low=lane(68,10)-b;
    for(const s of Object.values(bx)){s.surface(0,s.length,b-4,b+min(0,low)+.12,0,uv('white'));for(let q=0;q<s.length-.01;q+=2.6){const e=min(s.length,q+2.6);put(s,q,e,b+min(0,low)+.12,b+top-.2,-.05,'box',0,(e-q)/2.6);}}
    block(X0-.35,Z0-.2,X1+.3,Z1+.2,top-.2,top+.12,'white',{under:'whitedim'});
    const t=ridgeV(u,a,v+.3,c-.3,Y+.02,(T-Y)/H,TILE); h.cap([u+H,v+.3,t],[u+H,c-.3,t],'tilecap',.18);
    for(const s of [back.E,back.W,front.E,front.W])box(s,0,s.length,b+Y,b+Y+.2,0,.16,'steel');
    pipe(back.W,.3,Y); block(u+H-1.6,20,u+H+1.6,25,T-1.2,T+.45,'louvre',{top:'steel'});
    body(u,r,a,c,b+Y); body(u,v,a,r,b+Y+1,b+y0); for(const p of [u,a-w])body(p,v,p+w,v+w,b+Y); body(X0,Z0,X1,Z1,b+top); body(u+2.4,r,a-2.4,c,b+12.9,b+Y);
    shape(u,r,a,c,b+Y,0x7a5447); shape(u,v,a,r,b+Y+.4,0x5c5350,b+10.3); shape(u,v,a,r,b+10.3,0x55504e); shape(u+2,v,a-2,c,b+13.1,0x4c4d50,b+Y-1);
  }
  // 10. Low gallery with an arched door.
  {
    const u=39.6,a=54.6,v=8.2,c=17.6, b=lane(47,8.2), h=house(b), {walls,plain,W,D,gable,ridgeU,pipe}=h, w=walls(u,v,a,c), Y=5.2, T=7.4, H=(c-v)/2, f=q=>lane(u+q,v)-b, o={lintel:.18};
    plain(w.S,Y,NW,[W(2.2,f(2)+1.5,f(2)+3.2,1.1,o),D(6,f(6),f(6)+2.7,1.6,'leaf',{rise:.5}),W(9.6,f(10)+1.5,f(10)+3.2,1.1,o),W(12.8,f(13)+1.5,f(13)+3.2,1.1,o)]);
    { const s=w.S, y=f(6)+2.2; h.ring(s,6,y,.8,1.04,0,.05,'stone',8); }
    plain(w.N,Y,NW,[],0); for(const s of [w.E,w.W]){plain(s,Y,NW,[]);gable(s,H,H,Y,T,NW,{up:.22});}
    for(const s of [w.S,w.N])box(s,0,a-u,b+Y-.1,b+Y+.1,0,.2,'steel');
    const t=ridgeU(u+.3,a-.3,v,c,Y+.03,(T-Y)/H,TILE); h.cap([u+.3,(v+c)/2,t],[a-.3,(v+c)/2,t],'tilecap',.18); pipe(w.S,a-u-.3,Y); pipe(w.S,.3,Y);
    body(u,v,a,c,b+Y); body(u,v+2.2,a,c-2.2,b+6.4,b+Y); shape(u,v,a,c,b+Y,0x7a5447); shape(u,v+2.2,a,c-2.2,b+6.7,0x4c4d50,b+Y-1);
  }
  // 11. Steel and glass front between dark brick piers.
  {
    const u=22.9,a=35.2,v=7.5,c=19, b=lane(29,7.5), h=house(b), {walls,plain,area,foot,flatTop,pier,W}=h, w=walls(u,v,a,c), Y=5.1, L=a-u;
    foot(w.S); w.S.surface(0,L,b-1.2,b-.35,0,uv('plinth')); w.S.cap(0,L,b-.35,-.4,0,uv('stone'));
    const n=4, q=L/n; for(let i=0;i<n;i++){put(w.S,i*q+.3,(i+1)*q-.3,b-.35,b+3.5,-.35,i%2?'shop':'box');}
    for(let i=0;i<=n;i++){const l=max(0,i*q-.3),r=min(L,i*q+.3);w.S.surface(l,r,b-.35,b+3.5,0,uv(i%2?'steel':'jamb'));if(i%2===0)area(w.S,l,r,-.35,3.5,.012,NW);w.S.end(l,b-.35,b+3.5,-.35,0,uv('steeldark'));w.S.end(r,b-.35,b+3.5,0,-.35,uv('steeldark'));}
    box(w.S,0,L,b+3.5,b+3.95,-.35,.15,'steel'); area(w.S,0,L,3.95,Y,0,NW);
    for(const s of [w.E,w.W])plain(s,Y,NW,[W(3.5,1.4,3,1.4),W(8,1.4,3,1.4)]); plain(w.N,Y,NW,[]); flatTop(u,v,a,c,Y,'steel');
    body(u,v,a,c,b+Y); shape(u,v,a,c,b+Y,0x7a5447);
  }
  // 12. Glass hall with a gabled roof at the entrance, and its brick side.
  {
    const u=7.7,m=15.2,a=21.9,v=8.4,c=27.6, b=lane(12,8.4), h=house(b), {walls,plain,W,D,flatTop,ridgeV,sheet,flat,rake}=h, Y=6.9, T=8.8, H=(m-u)/2, w=walls(u,v,m,c);
    for(const s of [w.E,w.S,w.W,w.N]){
      const L=s.length, lo=s===w.W?5:-.1, n=max(1,Math.round(L/3.75)), q=L/n;
      if(lo<0){s.surface(0,L,b-5,b+.25,.04,uv('stone'));s.cap(0,L,b+.25,-.02,.04,uv('stone'));}
      for(let i=0;i<n;i++)for(const [y,t] of lo<0?[[.25,3.55],[3.55,Y]]:[[lo,Y]])put(s,i*q,(i+1)*q,b+y,b+t,0,'hall0',0,1,0,min(1,(t-y)/3.35));
      for(let i=0;i<=n;i++){const t=max(.05,min(L-.05,i*q));box(s,t-.06,t+.06,b+max(lo,0),b+Y,0,.12,'steel');}
      detail(()=>{for(const y of lo<0?[1.9,3.55,5.2]:[Y-.9])box(s,0,L,b+y-.03,b+y+.03,0,.07,'line');});
      box(s,0,L,b+Y-.08,b+Y+.06,0,.12,'steel');
    }
    for(const s of [w.S,w.N]){sheet(flat(s),[[0,Y],[H,T],[2*H,Y]],'hall0',3.6,3.6,.9,.9);for(const [p,q] of [[[0,Y],[H,T]],[[H,T],[2*H,Y]]])rake(s,p,q,-.1,.12,.14,'steel');detail(()=>box(s,H-.05,H+.05,b+Y,b+T,0,.1,'steel'));}
    { const pitch=(T-Y)/H; for(const s of [h.side(u,c,u,v),h.side(m,v,m,c)]){const L=s.length,n=5;for(let i=0;i<n;i++)h.slope(s,[[i*L/n,0],[i*L/n,H],[(i+1)*L/n,H],[(i+1)*L/n,0]],Y+.05,pitch,['hall0',L/n+.01,H+.01]);
      for(let i=0;i<=n;i++)detail(()=>{const q=max(.05,min(L-.05,i*L/n)),p=(t,e)=>s.p(q+e,b+Y+.1+t*pitch,-t);h.plane([p(0,-.04),p(0,.04),p(H,.04),p(H,-.04)],'steel');});} h.cap([(u+m)/2,v,T+.04],[(u+m)/2,c,T+.04],'steel',.14); }
    { const f=lane(12,v)-b; detail(()=>{const s=w.S;put(s,4.2,6.2,b+max(.25,f),b+f+2.6,.06,'gdoor');}); }
    {h.line(w.E,'칠통마당',13.6,1.05,.078,6.05,'letters',.09,glyphs,.85);}
    const w2=walls(m,v,a,c), f=q=>lane(m+q,v)-b;
    plain(w2.S,5.3,NW,[D(2,f(2),f(2)+2.6,1.8,'gdoor',{canopy:1.2}),W(5,f(5)+.9,f(5)+2.9,1.2,{lintel:.18})]); plain(w2.W,5.3,NW,[4,9,14].map(q=>W(q,1.4,3,1.3))); plain(w2.N,5.3,NW,[]); flatTop(m,v,a,c,5.3,'steel');
    body(u,v,m,c,b+Y); body(u+1.8,v,m-1.8,c,b+8,b+Y); body(m,v,a,c,b+5.3); shape(u,v,m,c,b+Y+.5,0x6d8f8f); shape(m,v,a,c,b+5.3,0x7a5447);
  }

  const asset=await pack(k,png);
  return {asset,coll,far};
}
