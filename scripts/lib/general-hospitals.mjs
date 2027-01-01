// Seoul St. Mary's Hospital in Banpo and the main building of Seoul National
// University Hospital in Yeongeon-dong. The outlines are mapped. St. Mary's
// tower is placed by its roof and shadow on open satellite imagery (10 m
// pixels). Storey heights, window grids and lettering are estimates from
// photographs. No emblem is copied.
import { inset } from './hanok-roof.mjs';
import { arc, hash, pack } from './namsan-hotels.mjs';
import { kit, mix, pair, panels, width } from './severance-towers.mjs';

const {min,max,floor,round,hypot}=Math;
const local=({x,z},ring)=>ring.map(([u,v])=>[u-x,v-z]);
const each=(ring,fn)=>ring.forEach((p,i)=>fn(p,ring[(i+1)%ring.length],i));

export async function stMary(site) {
  const k=kit(site,[['trim',[214,218,222]],['name',[52,60,72],[196,212,236]]]), {cell,uv,png,strip,roof,put,box,tiled,write,world,detail}=k;
  cell('panel',0,0,124,64,panels([196,200,204]));
  cell('white',0,68,124,64,panels([224,224,220]));
  cell('terra',0,136,124,60,(u,v,i,j)=>pair([206,114,58].map(c=>c*(i%30===0||j%20===0?.84:.97+.05*hash(floor(i/30),floor(j/20)))),[44,22,9]));
  // Tower: blue vision glass over a paler spandrel, one floor by 12 m.
  for(let n=0;n<4;n++)cell('ward'+n,128,n*50,124,48,(u,v,i,j)=>{
    const bay=floor(i/10), bar=i%10===0, sill=j>30, line=j<2||j===30, blind=hash(bay,n+3)>.72;
    let day=sill?mix([126,160,168],[98,134,146],v):mix([84,122,146],[34,62,86],v);
    if(!sill&&blind)day=mix(day,[176,196,200],.55);
    const lit=!sill&&hash(floor(bay/2)+20,n*7)>.55;
    return pair(line?[168,182,184]:bar?mix(day,[150,168,174],.6):day,line||bar?[9,11,13]:lit?mix([232,224,192],[146,132,102],v):[7,11,17]);
  });
  // Podium: two bands of glass a storey.
  for(let n=0;n<3;n++)cell('clinic'+n,256,n*50,124,48,(u,v,i,j)=>{
    const bay=floor(i/8), bar=i%8===0, sill=j>21, line=j<2||j===21;
    let day=sill?mix([184,200,190],[158,180,172],v):mix([92,136,152],[46,82,100],v);
    if(!sill&&hash(bay,n+13)>.75)day=mix(day,[186,204,202],.5);
    const lit=!sill&&hash(floor(bay/3)+7,n*3)>.4;
    return pair(line?[204,212,206]:bar?mix(day,[206,214,210],.55):day,line||bar?[10,12,12]:lit?mix([236,228,198],[158,144,112],v):sill?[13,16,15]:[7,11,15]);
  });
  cell('louvre',384,0,124,28,(u,v,i,j)=>pair(i%6<2?[92,84,78]:[44,42,42],[5,5,6]));
  // The drum: metal bands with a strip of windows in each floor.
  cell('drum',384,32,124,48,(u,v,i,j)=>{
    const strip=j>15&&j<30&&i>8&&i<114, joint=i%31===0||j===6||j===40;
    return pair(strip?mix([74,92,108],[42,56,70],v):[208,212,214].map(c=>c*(joint?.84:1)),strip?(hash(floor(i/15),4)>.35?[214,206,178]:[8,11,16]):[7,7,8]);
  });
  cell('base',384,84,124,48,(u,v,i,j)=>{
    const door=i%31>5&&j>10&&j<44;
    return pair(door?mix([72,88,98],[36,46,56],v):[198,190,176],door?mix([204,186,148],[96,84,62],v):[8,8,7]);
  });
  cell('garden',384,136,100,44,(u,v,i,j)=>pair(mix([104,104,72],[132,122,86],hash(i>>2,j>>2)),[3,3,2]));
  cell('roof',256,152,80,40,(u,v,i,j)=>pair(mix([150,152,148],[172,174,170],hash(i>>2,j>>2)),[4,4,4]));

  const {ground,foot,orange,crown,sill,head,top,portal}=site.levels3, tops=uv('roof').slice(0,3);
  // Metres east (u) and south (v) of the north west corner, along the walls.
  const [ox,oz]=world(site.corner), [ex,ez]=site.axis, at=(u,v)=>[ox+ex*u-ez*v,oz+ez*u+ex*v];
  const pick=(name,n,q)=>(s,y)=>name+floor(hash(round(s)+q*17,round(y*3))*n);

  // Podium.
  const lot=site.lot.map(world), storey=(orange-foot)/5;
  const named=3;
  each(lot,(a,b,i)=>{
    const side=strip(a,b), l=side.length, kind=site.skins[i];
    tiled(side,0,l,ground-8,ground,0,'white',12,8);
    if(kind==='white'&&l<12){ // short plain returns
      for(let y=ground;y<crown-.1;y+=6)tiled(side,0,l,y,min(crown,y+6),0,'white',12,6);
      return;
    }
    tiled(side,0,l,ground,foot,0,'base',12,foot-ground);
    const edge=l>20?i===0?2.4:1.6:0; // the coloured wall ends show beside the glass
    if(edge)for(const [s,t] of [[0,edge],[l-edge,l]])tiled(side,s,t,foot,orange,.25,kind==='terra'?'terra':'white',12,6);
    for(let j=0;j<5;j++)tiled(side,edge,l-edge,foot+j*storey,foot+(j+1)*storey,0,pick('clinic',3,i),12,storey);
    detail(()=>{for(let j=1;j<5;j++)box(side,edge,l-edge,foot+j*storey-.08,foot+j*storey+.08,0,.28,'trim');});
    // Coloured crown with louvred openings.
    const skin=kind==='terra'?'terra':'white', n=floor((l-3)/11.5), gap=(l-n*8.4)/(n+1);
    tiled(side,0,l,orange,orange+2,.25,skin,12,6); tiled(side,0,l,crown-1.8,crown,.25,skin,12,6);
    side.cap(0,l,orange,.25,0,uv('pale'));
    for(let q=0,s=0;q<=n;q++){
      tiled(side,s,min(l,s+gap),orange+2,crown-1.8,.25,skin,12,6); s+=gap;
      // The name takes the last three openings of the long front.
      if(q<n&&i===2&&q<named)tiled(side,s,min(l,s+8.4),orange+2,crown-1.8,.25,skin,12,6);
      else if(q<n)put(side,s,s+8.4,orange+2,crown-1.8,-.05,'louvre',0,.8); s+=8.4;
    }
  });
  roof(lot,crown-.6,uv('garden').slice(0,3));
  // Two storey entrance hall before the north front.
  const hall=site.hall.map(world);
  each(hall,(a,b)=>{const side=strip(a,b);tiled(side,0,side.length,ground-8,ground,0,'white',12,8);tiled(side,0,side.length,ground,foot+storey*.7,0,'clinic1',12,storey);box(side,0,side.length,foot+storey*.7,foot+storey*.7+.8,-.2,.5,'trim');});
  roof(hall,foot+storey*.7+.6,tops);
  // The white corner block rises one floor above the podium and frames a field of glass.
  const [pw,pd]=site.portal, corner=[at(0,0),at(pw,0),at(pw,pd),at(0,pd)];
  each(corner,(a,b,i)=>{
    const side=strip(a,b), l=side.length;
    if(i===0){
      tiled(side,1.8,l-1.8,crown,portal-1.2,-2.4,'louvre',12,3.4);
      for(const [s,t] of [[0,1.8],[l-1.8,l]])tiled(side,s,t,crown,portal-1.2,.2,'white',12,6);
      tiled(side,0,l,portal-1.2,portal,.2,'white',12,6); side.cap(0,l,portal-1.2,.2,-2.4,uv('soffit'));
    }else tiled(side,0,l,crown-.7,portal,i===3?.2:0,'white',12,6);
  });
  roof(corner,portal-.05,tops);

  // Ward tower.
  const [u0,u1,v0,v1]=site.tower, T=[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)], floors=site.levels3.floors, h=(head-sill)/floors;
  const parapet=(side,l,r)=>{
    tiled(side,l,r,head,head+.5,0,'panel',12,6.4); tiled(side,l,r,head+2.3,top,0,'panel',12,6.4);
    tiled(side,l,l+2,head+.5,head+2.3,0,'panel',12,6.4); tiled(side,r-2,r,head+.5,head+2.3,0,'panel',12,6.4);
    put(side,l+2,r-2,head+.5,head+2.3,-.5,'louvre'); side.cap(l+2,r-2,head+.5,-.5,0,uv('pale'));
  };
  each(T,(a,b,i)=>{
    const side=strip(a,b), l=side.length;
    tiled(side,0,l,crown-1,sill,0,'panel',12,6.4);
    const glass=(s,t)=>{
      for(let j=0;j<floors;j++)tiled(side,s,t,sill+j*h,sill+(j+1)*h,0,pick('ward',4,i+j),12,h);
      detail(()=>{for(let j=1;j<floors;j++)box(side,s,t,sill+j*h-.07,sill+j*h+.07,0,.3,'line');});
      parapet(side,s,t);
    };
    if(i%2){ // ends: a pier of metal stands in a recess between the glass
      const s=l*.56, t=l*.72; glass(0,s); glass(t,l);
      tiled(side,s,t,sill,top,-1.6,'panel',12,6.4); side.end(s,sill,top,0,-1.6,uv('pale')); side.end(t,sill,top,-1.6,0,uv('pale')); side.cap(s,t,top,-1.6,0,uv('pale'));
      side.cap(s,t,sill,-1.6,0,uv('pale'));
      box(side,(s+t)/2-1,(s+t)/2+1,sill,top+1.2,-1.6,.5,'trim');
      return;
    }
    const cut=[0,.36,.42,.575,.635,1].map(f=>f*l);
    glass(cut[0],cut[1]); glass(cut[4],cut[5]);
    for(const [s,t] of [[cut[1],cut[2]],[cut[3],cut[4]]]){
      tiled(side,s,t,sill,top,-2.6,'panel',12,6.4); side.cap(s,t,sill,-2.6,0,uv('pale'));
      if(s===cut[1])side.end(s,sill,top,0,-2.6,uv('pale')); else side.end(t,sill,top,-2.6,0,uv('pale'));
      detail(()=>{for(let j=1;j<=floors;j++)box(side,s,t,sill+j*h-.12,sill+j*h+.12,-2.6,-1.7,'trim');});
    }
    const [c0,c1]=[cut[2],cut[3]], P=s=>{const p=side.p(...s);return [p[0],p[2]];};
    const bow=arc(P([c0,0,-2.6]),P([(c0+c1)/2,0,5.6]),P([c1,0,-2.6]),9);
    for(let q=0;q<9;q++){
      const s=strip(bow[q],bow[q+1]);
      for(let j=0;j<floors;j++)put(s,0,s.length,sill+j*h,sill+(j+1)*h,0,'drum',q%3/3,(q%3+1)/3);
      s.surface(0,s.length,head,top+1.6,0,uv('trim'));
    }
    const lid=[...bow,P([c1,0,-6]),P([c0,0,-6])]; roof(lid,top+1.5,tops);
    for(const [m,n] of [[9,10],[10,11],[11,0]]){const s=strip(lid[m],lid[n]);s.surface(0,s.length,top-.6,top+1.6,0,uv('trim'));}
    // The name stands on the parapet over the western wing.
    const K=.155, text='가톨릭대학교 서울성모병원', w=width(text,K), west=i===0?[cut[0],cut[1]]:[cut[4],cut[5]];
    if(i===0)write((m,y)=>side.p((west[0]+west[1])/2+w/2-m,y,.14),text,K,head+3.05,uv('name',.42,.58,.58,.42));
  });
  roof(T,top-.9,tops);
  for(const [a,b,c,d,e] of [[u0+20,v0+9,34,16,3.4],[u0+62,v0+10,16,14,2.4]]){
    const q=[at(a,b),at(a+c,b),at(a+c,b+d),at(a,b+d)];
    each(q,(m,n)=>{const side=strip(m,n);tiled(side,0,side.length,top-1,top+e,0,'panel',12,6.4);}); roof(q,top+e,tops);
  }
  // Roof garden south of the tower.
  for(let n=0;n<9;n++){
    const u=12+n*10, v=v1+7+12*hash(n,3), q=strip(at(u,v),at(u+7,v));
    box(q,0,7,crown-.65,crown+.3+.6*hash(n,5),-3.2,0,hash(n,9)>.75?'bloom':'hedge');
  }
  // White name on the coloured crown, at the west end of the north front.
  const side=strip(lot[2],lot[3]), text='서울성모병원', K=.3, right=5;
  write((m,y)=>side.p(right+width(text,K)-m,y,.4),text,K,crown-4.6,'light');
  const asset=await pack(k,png);
  return {asset,coll:[{pts:local(site,T),low:crown-2,h:top},{pts:local(site,corner),low:crown-2,h:portal},{pts:local(site,hall),low:ground-4,h:foot+storey*.7+.6}],tower:local(site,T)};
}

export async function snuh(site) {
  const k=kit(site,[['trim',[222,224,222]],['name',[14,38,116],[120,160,240]],['brick',[140,72,52]],['steel',[150,152,150]]],.8), {cell,uv,png,strip,roof,face,put,box,tiled,write,world,detail}=k;
  cell('panel',0,0,124,64,panels([232,232,228]));
  // Wards: paired tall windows in white precast frames, one floor by 12 m.
  for(let n=0;n<4;n++)cell('ward'+n,128,n*50,124,48,(u,v,i,j)=>{
    const bay=floor(i/15), a=i%15, small=bay%4===3, win=small?a>2&&a<13&&j>14&&j<28&&a!==7:a>3&&a<12&&j>9&&j<36;
    const rim=small?a>1&&a<14&&j>12&&j<30:a>2&&a<13&&j>7&&j<38, joint=j<2||i%60===0;
    let day=mix([104,128,136],[48,64,72],v); if(hash(bay,n+5)>.6)day=mix(day,[196,198,184],.6); else if(hash(bay,n+9)>.75)day=mix(day,[70,110,176],.5);
    const lit=hash(floor(bay/2)+30,n*5)>.5;
    return pair(win?day:rim?[176,178,176]:joint?[196,198,196]:[232,232,228],win?(lit?mix([232,220,186],[150,134,100],v):[8,11,15]):[6,6,7]);
  });
  cell('band',256,0,124,32,(u,v,i,j)=>pair(i%15<2?[110,114,116]:mix([58,68,76],[30,36,42],v),i%15<2?[5,5,6]:hash(floor(i/15),2)>.6?[120,110,84]:[6,8,11]));
  // Low glass front: pale blinds behind clear glass.
  for(let n=0;n<2;n++)cell('front'+n,256,36+n*50,124,48,(u,v,i,j)=>{
    const bar=i%15<1, line=j%16<1||j===2, open=hash(floor(i/15)+n*7,floor(j/16))>.86;
    return pair(line?[92,106,112]:bar?[150,166,170]:open?mix([150,182,186],[122,156,162],v):mix([178,208,208],[150,186,188],v),line||bar?[14,15,14]:open?[196,180,140]:mix([150,146,122],[96,92,74],v));
  });
  cell('lobby',384,0,124,48,(u,v,i,j)=>pair(i%15<1||j===12?[70,78,84]:mix([64,76,84],[34,42,48],v),i%15<1?[8,8,9]:mix([206,188,148],[110,98,72],v)));
  cell('teal',384,52,124,40,(u,v,i,j)=>pair(i%12<1||j%20===0?[120,150,152]:mix([96,152,156],[58,108,114],v),i%12<1?[8,10,10]:hash(floor(i/12),1)>.5?[128,148,140]:[7,13,14]));
  cell('shaft',384,148,124,40,(u,v,i,j)=>pair(i%15<1||j%13===0?[150,158,160]:mix([116,130,138],[78,92,102],v),i%15<1?[9,10,10]:hash(floor(i/15),floor(j/13))>.88?[130,126,104]:[8,11,13]));
  cell('clinic',384,96,124,48,(u,v,i,j)=>{const win=j>12&&j<34; return pair(win?(i%12<1?[150,152,150]:mix([92,110,118],[48,60,68],v)):[222,222,216].map(c=>c*(j<2?.86:1)),win&&i%12>0?(hash(floor(i/24),6)>.5?[198,180,140]:[8,10,13]):[6,6,6]);});
  cell('roof',0,68,80,48,(u,v,i,j)=>pair(mix([112,126,118],[134,146,136],hash(i>>2,j>>2)),[4,4,4]));
  cell('pale2',0,120,80,40,(u,v,i,j)=>pair(mix([206,206,200],[222,222,216],hash(i>>2,j>>2)),[6,6,6]));

  const {ground,sill,head,top,hub,low,floors}=site.levels3, storey=(head-sill)/floors, tops=uv('roof').slice(0,3);
  const ring=site.ring.map(world), south=site.southEdge;
  each(ring,(a,b,i)=>{
    const side=strip(a,b), l=side.length, ward=l>9;
    tiled(side,0,l,ground-5,ground+3.6,0,ward?'lobby':'panel',12,4.3);
    tiled(side,0,l,ground+3.6,sill,0,'panel',12,5);
    if(i===south){
      // Middle of the front: wards between two shafts of glass, a teal floor and the name above.
      const g=4.2; for(const [s,t] of [[0,g],[l-g,l]])for(let y=sill;y<top+1;y+=5)tiled(side,s,t,y,min(top+1,y+5),-.6,'shaft',12,5);
      for(let j=0;j<floors;j++)tiled(side,g,l-g,sill+j*storey,sill+(j+1)*storey,.5,(s,y)=>'ward'+floor(hash(round(s),j+31)*4),12,storey);
      side.end(g,sill,head,-.6,.5,uv('trim')); side.end(l-g,sill,head,.5,-.6,uv('trim'));
      tiled(side,g,l-g,head,hub-6,.1,'teal',12,3.4); side.cap(g,l-g,head,.1,.5,uv('pale'));
      box(side,g-1.2,l-g+1.2,hub-6,hub,-3,1.2,'trim');
      for(let s=g;s<l-g;s+=1.9)box(side,s,s+.5,hub-6.7,hub-6,.1,1.3,'pale');
      const text='서울대학교병원', K=.185, w=width(text,K); write((m,y)=>side.p(l/2+w/2-m,y,1.36),text,K,hub-4.1,uv('name',.42,.58,.58,.42));
      return;
    }
    for(let j=0;j<floors;j++)tiled(side,0,l,sill+j*storey,sill+(j+1)*storey,0,ward?(s,y)=>'ward'+floor(hash(round(s)+i*13,j)*4):'panel',12,storey);
    // Every other bay stands forward as a frame.
    if(l>24)for(let s=5.8;s+6<l;s+=12){box(side,s,s+.45,sill,head,0,.5,'trim');box(side,s+5.8,s+6.25,sill,head,0,.5,'trim');}
    if(ward)detail(()=>{for(let j=0;j<=floors;j++)box(side,0,l,sill+j*storey-.1,sill+j*storey+.1,0,.3,'trim');});
    // A dark open floor under a deep white cornice.
    tiled(side,0,l,head,top-2.6,-.7,'band',12,2.4); side.cap(0,l,head,-.7,0,uv('pale'));
    tiled(side,0,l,top-2.6,top,.45,'panel',12,5); side.cap(0,l,top-2.6,.45,-.7,uv('soffit')); side.cap(0,l,top,-.4,.45,uv('trim'));
  });
  roof(ring,top-.8,tops);
  each(ring,(a,b)=>{const side=strip(b,a);side.surface(0,side.length,top-.8,top,.4,uv('grey'));});
  // Brick lift rooms over the middle and at the wing ends.
  for(const [q,h] of site.plant){const p=q.map(world);each(p,(a,b)=>{const s=strip(a,b);s.surface(0,s.length,top-.8,top+h,0,uv('brick'));});roof(p,top+h,uv('grey').slice(0,3));}

  // Low curved front with a steel canopy.
  const bow=site.bow.map(world), n=bow.length-1, back=site.bowBack.map(world);
  bow.slice(1).forEach((p,i)=>{
    const side=strip(bow[i],p), l=side.length;
    tiled(side,0,l,ground-3,ground+5,-2.2,'lobby',12,5);
    side.cap(0,l,ground+5,0,-2.2,uv('soffit'));
    for(let j=0;j<3;j++)tiled(side,0,l,ground+5+j*(low-7)/3,ground+5+(j+1)*(low-7)/3,0,s=>'front'+(i+j)%2,12,(low-7)/3);
    box(side,0,l,ground+low-2,ground+low,-.2,.5,'trim');
  });
  const cover=[...bow,...back]; roof(cover,ground+low-.1,uv('pale2').slice(0,3));
  for(let i=n;i<cover.length;i++){ // the short returns to the wings
    const side=strip(cover[i],cover[(i+1)%cover.length]); if(i===n||i===cover.length-1)tiled(side,0,side.length,ground-3,ground+low,0,'clinic',12,5);
  }
  const out=(d,y)=>bow.map((p,i)=>{
    const a=bow[max(0,i-1)], b=bow[min(n,i+1)], l=hypot(b[0]-a[0],b[1]-a[1]);
    return [p[0]+(b[1]-a[1])/l*d,y,p[1]-(b[0]-a[0])/l*d];
  });
  const A=out(0,ground+5.9), B=out(8,ground+6.7), C=out(8,ground+6.4), D=out(0,ground+5.6);
  for(let i=0;i<n;i++){
    face([A[i],A[i+1],B[i+1],B[i]],uv('steel')); face([D[i],C[i],C[i+1],D[i+1]],uv('soffit')); face([C[i],B[i],B[i+1],C[i+1]],uv('trim'));
  }
  const legs=out(6.2,0);
  for(let i=0;i<=n;i++){const q=strip([legs[i][0]-.16,legs[i][2]],[legs[i][0]+.16,legs[i][2]]);for(const s of [-.5,.5])box(q,s,s+.32,ground-2,ground+6.35,-.16,.16,'steel');}
  // Open steel frame on the roof edge.
  detail(()=>bow.slice(1).forEach((p,i)=>{const s=strip(bow[i],p);for(const y of [low+1,low+1.7])box(s,0,s.length,ground+y,ground+y+.14,-1.4,-1.2,'steel');for(let a=.4;a<s.length;a+=3)box(s,a,a+.14,ground+low,ground+low+1.8,-1.4,-1.2,'steel');}));
  // The name follows the curve, right of the middle.
  const runs=bow.slice(1).map((p,i)=>hypot(p[0]-bow[i][0],p[1]-bow[i][1])), total=runs.reduce((a,b)=>a+b), text='SEOUL NATIONAL UNIVERSITY HOSPITAL', K=.084;
  write((m,y)=>{let s=total*.1+width(text,K)-m,i=0;while(i<n-1&&s>runs[i])s-=runs[i++];return strip(bow[i],bow[i+1]).p(s,y,.58);},text,K,ground+low-1.6,uv('ink',.42,.58,.58,.42));

  // Clinics on both sides, four storeys.
  for(const q of site.wings){
    const p=q.map(world), h=(site.wingTop-ground)/4;
    each(p,(a,b)=>{const side=strip(a,b),l=side.length;tiled(side,0,l,ground-5,ground,0,'panel',12,5);for(let j=0;j<4;j++)tiled(side,0,l,ground+j*h,ground+(j+1)*h,0,'clinic',12,h);box(side,0,l,site.wingTop,site.wingTop+.7,-.3,.1,'trim');});
    roof(p,site.wingTop+.05,tops);
  }
  const asset=await pack(k,png);
  return {asset,coll:[...site.arms.map(q=>({pts:q,low:ground-4,h:top})),{pts:[...site.bow,...site.bowBack],low:ground-4,h:ground+low},...site.wings.map(q=>({pts:q,low:ground-4,h:site.wingTop}))]};
}
export { inset };
