// Two hotels on the slopes of Namsan. Plans follow the mapped building parts.
// Window grids, courses, finishes and lettering are estimates from photographs.
import { displayAtlas, retailMesh } from './myeong-retail.mjs';
import { signStrips } from './sign-strokes.mjs';
import { hanok, inset, simplify } from './hanok-roof.mjs';

const {min,max,floor,round,hypot,PI}=Math;
const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const ink=c=>c.map(v=>min(255,max(0,round(v))));
const pair=(day,night)=>[ink(day),ink(night)];
export function hash(x,y) {
  let n=Math.imul(x+83,374761393)+Math.imul(y+19,668265263);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967296;
}

// Neutral block letters on a 16 unit grid. No logotype is copied.
const strokes={
  T:'11 91/51 5a',H:'11 1a/91 9a/15 95',E:'91 11 1a 9a/15 75',S:'81 21 12 14 25 75 86 89 7a 1a',
  I:'51 5a',L:'11 1a 9a',A:'1a 51 9a/27 77',G:'81 21 12 19 2a 8a 86 56',R:'1a 11 71 82 84 75 15/55 9a',
  N:'1a 11 9a 91',D:'11 61 83 88 6a 1a 11',Y:'11 55 91/55 5a',' ':'',
};
function letters({face},side,uv,text,s,y,height,d,advance=11) {
  const k=height/9, start=s+(text.length*advance-1)*k/2;
  [...text].forEach((c,i)=>{
    for(const path of strokes[c].split('/'))for(const quad of signStrips(path,.8))
      face(quad.map(([u,v])=>side.p(start-(advance*i+u)*k,y+height+(v+1)*k,d)),uv('light'));
  });
}
const light=cell=>(name,x,y,w,h)=>cell(name,x,y,w,h,()=>pair([226,224,214],[255,232,190]));

// Hotel rooms: curtains, a lamp behind some of them, a dark frame.
function room(k) {
  const lit=[1,0,0,1,0,0][k], sheer=[.75,.35,.9,.55,.15,.6][k];
  return (u,v)=>{
    if(u<.05||u>.95||v<.07||v>.93)return pair([46,44,43],[9,7,6]);
    const curtain=u<.22+.14*k%.3||u>.8-.05*k;
    const sky=mix([124,146,164],[62,78,92],v);
    const day=curtain?mix(sky,[196,196,188],.72*sheer):mix(sky,[168,176,176],.3*sheer);
    const glow=curtain?[238,188,122]:[226,168,98];
    return pair(day,lit?mix(glow,[120,78,44],v*.55):[10,11,14]);
  };
}

export async function shilla(site,plan) {
  const {x,z}=site;
  const {cell,uv,png}=displayAtlas(512,512);
  // One tile is one bay by one floor. The bond closes on all four edges.
  const cols=20, rows=48;
  for(let n=0;n<2;n++)cell('brick'+n,0,n*196,260+4,196,(u,v,i,j)=>{
    const row=floor(j/4), odd=row%2*6.5, b=floor((i+odd)/13)%cols;
    const joint=j%4===3||floor(i+odd)%13===0;
    const tone=hash(b+n*40,row%rows), hue=hash(b+90,row+n*7);
    let day=mix([116,68,48],[190,120,82],tone);
    if(hue>.86)day=mix(day,[104,58,44],.7);
    if(hue<.1)day=mix(day,[224,160,112],.55);
    if(joint)day=mix(day,[158,120,96],.6);
    if(i>70&&i<74)day=mix(day,[70,44,36],.6);
    return pair(day,[7,4,3]);
  });
  for(let k=0;k<6;k++)cell('room'+k,268+(k%3)*52,Math.floor(k/3)*40,48,36,room(k));
  cell('dark',428,0,40,36,(u,v)=>pair(v*7%1<.3?[52,46,42]:[30,28,28],[5,4,4]));
  cell('band',268,84,240,48,(u,v,i,j)=>{
    const frame=i%16<2||j<3||j>40;
    return pair(frame?[52,50,48]:mix([92,102,108],[48,54,60],v),frame?[10,9,8]:mix([214,170,112],[96,66,40],v+.3*hash(floor(i/16),3)));
  });
  cell('roof',428,40,80,40,(u,v,i,j)=>pair(mix([112,110,104],[128,124,116],hash(i>>2,j>>2)),[4,4,4]));
  // Round and flat tile courses. 84 ribs over 25.2 m, one course every 0.4 m.
  cell('tile',0,396,508,112,(u,v,i,j)=>{
    const rib=[.62,1,1.16,.96,.66,.5][i%6], lap=j%5===4?.78:1;
    return pair(mix([78,92,94],[104,118,118],hash(floor(i/6),floor(j/5))).map(c=>c*rib*lap),[4,5,6]);
  });
  cell('rafter',268,136,240,24,(u,v,i,j)=>{
    const end=(i%8-3.5)**2+(j-12)**2<9;
    if(j<5)return pair(i%8<5?[92,100,98]:[58,66,66],[5,6,6]);
    return pair(end?[206,186,120]:j>17?[150,64,44]:[40,96,78],[24,20,12]);
  });
  cell('lattice',268,164,120,84,(u,v,i,j)=>{
    const leaf=i%29, frame=leaf<2||j<3||j>76, foot=j>58;
    if(frame)return pair([44,84,70],[14,16,12]);
    if(foot)return pair(j<61?[36,66,56]:[58,104,86],[16,20,15]);
    const bar=leaf%5===1||j%6===2;
    return pair(bar?[70,108,92]:[214,210,192],bar?[86,62,36]:[244,190,116]);
  });
  cell('wall',392,164,60,84,(u,v,i,j)=>pair(j>66?[142,136,124]:[204,190,152],[30,24,16]));
  light(cell)('light',456,164,52,20);
  const mesh=retailMesh(site.id,x,z,{unitsPerMetre:180,roughness:.62,metallic:0,receiveShadow:true,meshopt:false});
  const {face,strip,roof,block,detail}=mesh;
  const world=([a,b])=>[x+a,z+b];
  const pitch=4.3, storey=3.3, W=1.9, H=1.36, sill=1.02, set=.26;
  let seed=0;
  const course=(side,l,r,y,Y,u,v,U,V,d=0)=>side.surface(l,r,y,Y,d,uv('brick'+(hash(++seed,3)>.5?1:0),u,U,1-v,1-V));
  // Plain masonry, cut at the tile size.
  const masonry=(side,l,r,y,Y,d=0)=>{
    for(let a=l;a<r-.02;a+=pitch)for(let b=y;b<Y-.02;b+=storey) {
      const c=min(r,a+pitch),e=min(Y,b+storey);
      course(side,a,c,b,e,0,0,(c-a)/pitch,(e-b)/storey,d);
    }
  };
  const top=78.5, foot=site.podium-.8, rowsUp=19, first=73.6-rowsUp*storey;
  // Punched windows. A tile starts at the head and the right jamb of the window
  // before it, so one spandrel and one pier per room close the whole wall.
  const head=storey-sill-H;
  const windows=(side,s0,s1,n,{shaft=-1,extra=0}={})=>{
    const bay=(s1-s0)/n, pier=(bay-W)/bay, sp=(storey-H)/storey, o=s0-(bay-W)/2;
    for(let j=-extra;j<rowsUp;j++)for(let i=0;i<n;i++) {
      const a=o+i*bay, y=first+j*storey-head, k=floor(hash(i+n*31,j+round(side.length))*6);
      const v=hash(i+7,j+n)>.5?1:0, q=(p,t,P,T)=>side.surface(a+p*bay,a+P*bay,y+t*storey,y+T*storey,0,uv('brick'+v,p,P,1-t,1-T));
      q(0,0,1,sp); q(0,sp,pier,1);
      const L=a+pier*bay,Q=a+bay,y0=y+sp*storey,y1=y+storey;
      // The pane leans out to the sill, which spares a ledge on 1,000 windows.
      const at=(m,n,d)=>side.p(m,n,d);
      face([at(L,y0,0),at(L,y1,-set),at(Q,y1,-set),at(Q,y0,0)],uv(i===shaft?'dark':'room'+k));
      side.cap(L,Q,y1,0,-set,0x3a2620);
      detail(()=>{
        face([at(L,y0,0),at(L,y1,0),at(L,y1,-set)],0x70402c);
        face([at(Q,y0,0),at(Q,y1,-set),at(Q,y1,0)],0x70402c);
      });
    }
    const low=first-extra*storey-head, high=first+rowsUp*storey-head;
    masonry(side,0,side.length,high,top);
    for(const [a,b] of [[0,o],[o+n*bay,side.length]])if(b-a>.02)masonry(side,a,b,low,high);
    return low;
  };
  const crownBand=(side,l,r)=>{
    side.extrusion(l,r,74.1,74.45,0,.42,0x3b3735); side.extrusion(l,r,77.05,77.4,0,.42,0x3b3735);
    for(let a=l;a<r-.1;a+=16)side.surface(a,min(r,a+16),74.45,77.05,.3,uv('band',0,min(1,(r-a)/16)));
    side.end(l,74.1,77.4,0,.42,0x3b3735); side.end(r,74.1,77.4,.42,0,0x3b3735);
  };
  const ring=site.tower.map(world);
  const sides=ring.map((p,i)=>strip(p,ring[(i+1)%ring.length]));
  sides.forEach((side,i)=>{
    const l=side.length, spec=site.facades[i];
    const low=site.open?.includes(i)?-3:foot;
    if(spec){
      masonry(side,0,l,low,windows(side,...spec.span(l),spec.bays,spec));
      crownBand(side,.9,l-.9);
    }else{
      masonry(side,0,l,low,top);
    }
  });
  roof(ring,top,0x77736b);
  // The wall that carries the name rises above the north half and the stair cores.
  const crown=site.crown.map(world);
  const ridge=crown.map((p,i)=>strip(p,crown[(i+1)%crown.length]));
  for(const side of ridge){
    masonry(side,0,side.length,top,site.h);
    side.extrusion(0,side.length,site.h,site.h+.18,-.4,.08,0x6b4634);
  }
  roof(crown,site.h+.05,0x77736b);
  letters(mesh,ridge[site.signSide],uv,'THE SHILLA',21,79.35,2.9,.16,10.6);
  // Plant and aerials on the lower south roof.
  const [px,pz]=world([10.4,42]);
  block(px-1.6,px+1.6,pz-2.4,pz+2.4,top,top+2.2,0x6e5144);
  block(px-.8,px+.8,pz+9,pz+10.6,top,top+3.1,0x6b6863);
  block(px-.05,px+.05,pz+5,pz+5.1,top,top+6.5,0x8d8f8f);
  // The banquet wing: one long tiled slope with a white ridge, over the podium.
  const [a,b,c,d]=site.wing.map(world), y0=site.podium+.12, y1=y0+6.6;
  const w=hypot(b[0]-a[0],b[1]-a[1]);
  for(let i=0,n=3;i<n;i++) {
    const p=(m,q,t)=>[m[0]+(q[0]-m[0])*t,m[1]+(q[1]-m[1])*t], s=i/n,t=(i+1)/n;
    const N=p(a,b,s),M=p(a,b,t),O=p(d,c,s),Q=p(d,c,t), k=w/n/25.2;
    face([[N[0],y0,N[1]],[O[0],y1,O[1]],[Q[0],y1,Q[1]],[M[0],y0,M[1]]],uv('tile',0,k,1,0));
  }
  face([[b[0],y0,b[1]],[c[0],y1,c[1]],[c[0],y0,c[1]]],0xcfcfc6);
  face([[a[0],y0,a[1]],[d[0],y0,d[1]],[d[0],y1,d[1]]],0xcfcfc6);
  const back=strip(c,d);
  back.surface(0,back.length,y0,y1,0,0xcfcfc6);
  back.extrusion(-.3,back.length+.3,y1-.35,y1+.7,-.5,.12,0xdedfd8,0x59676a);

  const halls=[];
  for(const key of ['guest','gate']) {
    const m=plan[key], [level,base]=site.floors[key];
    halls.push(hanok(mesh,uv,m,{floor:level,ground:base,eave:level+site.eaves[key],pitch:site.pitch[key],overhang:1.75}));
  }
  const asset=await pack(mesh,png);
  const local=p=>p.map(([u,v])=>[u-x,v-z]);
  const coll=[
    {pts:site.tower,low:site.podium-4,h:top},{pts:site.crown,low:top,h:site.h},
    ...halls.map((m,i)=>({pts:local(m.walls),low:site.floors[['guest','gate'][i]][1],h:site.floors[['guest','gate'][i]][0]+site.eaves[['guest','gate'][i]]})),
  ];
  return {asset,coll,halls};
}

// Circle through three points, as "n" chords.
export function arc([ax,az],[bx,bz],[cx,cz],n) {
  const k=2*(ax*(bz-cz)+bx*(cz-az)+cx*(az-bz)), A=ax*ax+az*az,B=bx*bx+bz*bz,C=cx*cx+cz*cz;
  const x=(A*(bz-cz)+B*(cz-az)+C*(az-bz))/k, z=(A*(cx-bx)+B*(ax-cx)+C*(bx-ax))/k, r=hypot(ax-x,az-z);
  const p=Math.atan2(az-z,ax-x); let q=Math.atan2(cz-z,cx-x)-p;
  if(q>PI)q-=2*PI; if(q<-PI)q+=2*PI;
  return Array.from({length:n+1},(_,i)=>[x+r*Math.cos(p+q*i/n),z+r*Math.sin(p+q*i/n)]);
}

// Curtain wall, roof and podium of the Grand Hyatt. Sources: the mapped plan,
// the 20 storey count on Wikipedia, and an aerial picture (Esri World Imagery,
// looked at, not copied) for the pale roof with its helipad at the south west
// end, the plant court at the north east end, the three shafts over the name,
// the red brown ballroom roof, the glazed roofs, the white parapet step and the
// planted terrace on the podium. Bay width, frame depth, heights on the roofs,
// glass tint, doors and canopy fittings are estimates.
export async function hyatt(site) {
  const {x,z}=site, {cell,uv,png}=displayAtlas(512,512);
  const floors=19, tiles=12, storeyPx=15;
  // Twelve tiles of three bays. Each chord of the wall takes one of them, in an
  // order that never sets a tile beside itself. Mirror glass by day.
  cell('facade',0,0,tiles*36+4,floors*storeyPx+4,(u,v,i,j)=>{
    const c=floor(i/12), r=floor(j/storeyPx), a=i%12, b=j%storeyPx;
    const tilt=hash(c,r)-.5, tone=hash(c+200,r), room=floor(c*2/3);
    // Sky high up, the wooded slope in the lowest floors.
    let day=mix([128,152,168],[92,114,126],v);
    const wood=max(0,min(1,(v-.70-tilt*.16)/.22));
    day=mix(day,[70,86,82],wood*.55);
    const cloud=.5+.5*Math.sin(v*11+tilt*2.6+a*.09);
    day=mix(day,[172,188,196],.30*cloud*(1-v)).map(q=>q*(1+tilt*.13));
    const pane=b>=2&&b<=9;
    if(pane){
      day=day.map(q=>q*.84);
      if(tone>.80)day=mix(day,[176,178,172],a>7?.34:.20);     // sheers half drawn
      else if(tone<.10)day=day.map(q=>q*.90);
    }else day=mix(day,[128,142,150],.22);                     // spandrel glass
    const lit=hash(room+31,r+90), on=lit>.66;
    const glow=on&&pane?mix([238,186,118],[142,92,52],(b-2)/8+.3*(tone-.5)).map(q=>q*(a>8&&tone>.5?.55:1)):[8,11,17];
    let night=glow;
    if(a===0||a===11){day=mix(day,[56,68,78],.62);night=night.map(q=>q*.3);}
    if(b===1||b===10){day=mix(day,[50,62,72],.60);night=night.map(q=>q*.25);}
    if(pane&&b===2)day=day.map(q=>q*.78);                     // shade under the transom
    return pair(day,night);
  });
  cell('end',440,0,68,290,(u,v,i,j)=>{
    const seam=j%15===0||i%16===0, n=hash(floor(i/16),floor(j/15));
    return pair(mix([152,166,172],[128,142,148],v).map(q=>q*(seam?.70:.96+.08*n)),[7,8,11]);
  });
  // Entrance hall glass between real mullions, one bay wide and two panes high.
  cell('hall',0,294,316,72,(u,v,i,j)=>{
    const bay=floor(i/39), tilt=hash(bay,j>33?2:1)-.5;
    if(j===33||j===34)return pair([52,54,56],[16,13,10]);
    let day=mix([108,130,144],[58,72,74],v).map(q=>q*(1+tilt*.20));
    // The wooded forecourt in the mirror, below an uneven tree line.
    const line=.46+.05*Math.sin(i*.11)+.03*Math.sin(i*.37)+tilt*.05;
    if(v>line)day=mix(day,[44,54,48],min(.5,(v-line)*4));
    if(v>.80)day=mix(day,[122,110,92],.38);                   // the lobby floor inside
    const night=mix([246,200,134],[150,98,56],v*.8+.25*hash(bay,j>>3));
    return pair(day,night);
  });
  cell('box',320,294,188,72,(u,v,i,j)=>pair([40,41,44].map(q=>q*(i%23===0||j%17===0?.62:.92+.24*hash(floor(i/23),floor(j/17)))),[9,9,10]));
  cell('roof',0,370,120,60,(u,v,i,j)=>pair(mix([140,152,150],[156,166,162],hash(i>>2,j>>2)).map(q=>q*(j%19===0?.9:1)),[4,4,4]));
  light(cell)('light',124,370,60,24);
  cell('louvre',124,398,60,32,(u,v,i,j)=>pair([118,124,126].map(q=>q*[1.1,.9,.55,.38][j%4]*(i%14===0?.7:1)),[5,5,6]));
  cell('stone',188,370,200,60,(u,v,i,j)=>{
    const seam=j%15===0||(i+(floor(j/15)%2)*14)%28===0;
    return pair(mix([150,124,100],[172,146,120],hash(floor((i+(floor(j/15)%2)*14)/28),floor(j/15))).map(q=>q*(seam?.75:1)),[8,6,5]);
  });
  // Landing circle, painted on the pale roof.
  cell('pad',0,434,76,76,(u,v,i,j)=>{
    const a=(u-.5)*2,b=(v-.5)*2,r=hypot(a,b), wear=.96+.06*hash(i>>3,j>>3);
    const bar=Math.abs(b)<.36&&(Math.abs(Math.abs(a)-.24)<.075||Math.abs(a)<.24&&Math.abs(b)<.075);
    const paint=bar||Math.abs(r-.84)<.085;
    return pair((paint?[214,216,208]:r<.76?[126,140,138]:[148,160,156]).map(q=>q*wear),[5,5,5]);
  });
  // Standing seams of the ballroom roof.
  cell('seams',80,434,124,76,(u,v,i,j)=>pair(mix([116,82,70],[128,93,80],hash(floor(i/8),j>>4)).map(q=>q*(i%8===0?.66:i%8===1?1.12:1)),[5,4,4]));
  cell('glazing',208,434,100,40,(u,v,i,j)=>{
    const bar=i%12<2||j%18===0;
    return pair(bar?[206,206,198]:mix([150,170,176],[112,132,140],hash(floor(i/12),j>17?1:0)),bar?[40,34,26]:[188,142,86]);
  });
  cell('beds',208,478,100,32,(u,v,i,j)=>pair(mix([66,82,48],[104,112,66],hash(i>>1,j>>1)),[4,6,3]));
  // A pair of glass leaves with their frame and pulls.
  cell('door',312,434,76,76,(u,v,i,j)=>{
    const m=i%36, frame=m<3||m>32||j<4||j>66, pull=(i>26&&i<30||i>42&&i<46)&&j>28&&j<48;
    if(frame||pull)return pair(pull?[196,190,178]:[70,66,60],[24,20,14]);
    return pair(mix([96,116,126],[54,62,60],v),mix([246,200,134],[168,112,66],v));
  });
  const mesh=retailMesh(site.id,x,z,{unitsPerMetre:180,roughness:.16,metallic:.12,receiveShadow:true,meshopt:false});
  const {face,strip,roof,detail}=mesh, world=([a,b])=>[x+a,z+b];
  const top=site.top, foot=site.podium-.8, n=24, deck=site.podium+.3;
  const [sw,front,ne]=site.front.map(world), [NE,back,SW]=site.back.map(world);
  // Clockwise on the map: convex front from the south west end to the north east.
  const outer=arc(sw,front,ne,n), inner=arc(NE,back,SW,n);
  const trim=0x6d7c84, coping=0xb4bdbc, order=[0,5,9,2,7,11,4,1,8,3,10,6];
  const flat=(pts,y,c)=>face([pts[0],pts[3],pts[2],pts[1]].map(([u,v])=>[u,y,v]),c);
  // Four corners, clockwise on the map, from a centre, a direction and a size.
  const rect=([cx,cz],[dx,dz],l,w)=>{
    const k=hypot(dx,dz),a=dx/k*l/2,b=dz/k*l/2,c=-dz/k*w/2,d=dx/k*w/2;
    return [[cx-a-c,cz-b-d],[cx+a-c,cz+b-d],[cx+a+c,cz+b+d],[cx-a+c,cz-b+d]];
  };
  const solid=(pts,y,Y,c,cover=c)=>{
    pts.forEach((p,i)=>{const side=strip(p,pts[(i+1)%4]);side.surface(0,side.length,y,Y,0,c);});
    flat(pts,Y,cover);
  };
  // Raised band with a sharp nose: closed from above and from below.
  const nose=(side,y,h,d,c,under)=>{
    const l=side.length,p=side.p;
    face([p(0,y-h,0),p(0,y,d),p(l,y,d),p(l,y-h,0)],under);
    face([p(0,y,d),p(0,y+h,0),p(l,y+h,0),p(l,y,d)],c);
  };
  const storey=(top-foot)/floors;
  const course=(line,shift)=>line.slice(1).forEach((p,i)=>{
    const side=strip(line[i],p), l=side.length, t=order[(i+shift)%tiles];
    side.surface(0,l,foot,top,0,uv('facade',t/tiles,(t+1)/tiles,1,0));
    // Parapet: face, coping and the inner side seen from the roof.
    side.surface(0,l,top-.5,top+1.05,.12,trim);
    side.cap(0,l,top-.5,.12,0,0x485259);
    side.cap(0,l,top+1.05,-.32,.12,coping);
    side.surface(0,l,deck,deck+.55,.16,0x565f63);
    side.cap(0,l,deck+.55,0,.16,0x868e8e);
    detail(()=>{
      // The window band of every floor sits between the spandrel transoms.
      for(let j=1;j<floors;j++)nose(side,foot+storey*j,.10,.15,0x7f8f98,0x44525b);
      for(let k=0;k<3;k++){
        const s=l*k/3, w=.045, p=side.p;
        face([p(s-w,deck,0),p(s-w,top-.5,0),p(s,top-.5,.17),p(s,deck,.17)],0x84949c);
        face([p(s,deck,.17),p(s,top-.5,.17),p(s+w,top-.5,0),p(s+w,deck,0)],0x4d5c66);
      }
      face([side.p(l,top+.06,-.32),side.p(l,top+1.05,-.32),side.p(0,top+1.05,-.32),side.p(0,top+.06,-.32)],0x98a2a2);
    });
  });
  course(outer,0); course(inner,5);
  for(const [a,b] of [[outer.at(-1),inner[0]],[inner.at(-1),outer[0]]]) {
    const side=strip(a,b), l=side.length;
    side.surface(0,l,foot,top,0,uv('end'));
    side.extrusion(0,l,top-.5,top+1.05,-.32,.12,trim,coping);
    side.surface(0,l,deck,deck+.55,.12,0x565f63);
    side.cap(0,l,deck+.55,0,.12,0x868e8e);
    detail(()=>{
      for(const s of [0,l-.35])side.extrusion(s,s+.35,deck,top-.5,0,.14,0x8f9ca1);
      for(let j=2;j<floors;j+=2)nose(side,foot+storey*j,.05,.05,0x9aa7ab,0x6d7a80);
    });
  }
  for(let i=0;i<n;i++) {
    const a=outer[i],b=outer[i+1],c=inner[n-i-1],d=inner[n-i];
    face([a,d,c,b].map(([u,v])=>[u,top+.06,v]),uv('roof',0,.45,1,0));
  }
  // Point on the roof: s chords from the south west end, t from front to back.
  const at=(s,t)=>{
    const i=min(n-1,floor(s)),f=s-i, mixp=(p,q,k)=>[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k];
    return mixp(mixp(outer[i],outer[i+1],f),mixp(inner[n-i],inner[n-i-1],f),t);
  };
  const along=s=>{const a=at(s-.4,.5),b=at(s+.4,.5);return [b[0]-a[0],b[1]-a[1]];};
  // Helipad at the south west end.
  const pad=rect(at(3.7,.5),along(3.7),9.6,9.6);
  face([pad[0],pad[3],pad[2],pad[1]].map(([u,v])=>[u,top+.12,v]),(([a,b,c,d])=>[b,a,d,c])(uv('pad')));
  // Rail of the window cleaning cradle along the garden side, and the cradle.
  detail(()=>{
    for(let i=0;i<n;i++)for(const t of [.86,.93])
      flat([at(i,t-.008),at(i+1,t-.008),at(i+1,t+.008),at(i,t+.008)],top+.15,0x5c6466);
  });
  const boxes=(s,t,l,w,h,c,cover,y=top+.06)=>solid(rect(at(s,t),along(s),l,w),y,y+h,c,cover);
  boxes(9.6,.895,3.4,2,1.7,0x9b8f5e,0xb3a56a);
  boxes(9.6,.72,.5,4.2,.4,0x8f8558,0xa89b62,top+1.75);
  // Lift and stair house, then the plant court behind its screen wall.
  boxes(14.7,.42,6.4,7.4,2.9,0x98a4a5,0xa9b4b2);
  boxes(14.7,.42,3,3.2,.7,0x7f8a8c,0x969f9f,top+2.96);
  flat([at(16.2,.08),at(23,.08),at(23,.58),at(16.2,.58)],top+.12,0x7d665a);
  for(let s=16.2;s<22.9;s+=1.7)for(const t of [.60]) {
    const side=strip(at(min(23,s+1.7),t),at(s,t)),q=strip(at(s,t-.015),at(min(23,s+1.7),t-.015));
    side.surface(0,side.length,top+.06,top+1.5,0,uv('louvre'));
    q.surface(0,q.length,top+.06,top+1.5,0,uv('louvre'));
    flat([at(s,t-.015),at(min(23,s+1.7),t-.015),at(min(23,s+1.7),t),at(s,t)],top+1.5,coping);
  }
  for(const [s,t,l,w,h] of [[16.9,.33,3,3.6,2.1],[18.1,.33,2.6,2.6,1.6],[19.2,.33,2.8,4.2,2.3],[20.4,.33,2.8,4.2,2.3],[21.8,.33,3.2,3,1.5]]){
    const pts=rect(at(s,t),along(s),l,w);
    pts.forEach((p,i)=>{const side=strip(p,pts[(i+1)%4]);side.surface(0,side.length,top+.12,top+h,0,uv('louvre',0,min(1,side.length/4)));});
    flat(pts,top+h,0xc2c6c2);
    // Fan rings on the coolers.
    if(w>3)detail(()=>{for(const k of [.3,.7]){
      const c=[0,1].map(m=>(pts[0][m]+pts[1][m])/2*(1-k)+(pts[2][m]+pts[3][m])/2*k), R=.72;
      const ring=Array.from({length:8},(_,i)=>[c[0]+R*Math.cos(i*PI/4),c[1]+R*Math.sin(i*PI/4)]);
      roof(ring,top+h+.04,0x34393b);
    }});
  }
  // The sign box stands over the front edge, west of the middle.
  const s=site.sign, a=outer[s.from],b=outer[s.to], len=hypot(b[0]-a[0],b[1]-a[1]);
  const nx=-(b[1]-a[1])/len*s.depth,nz=(b[0]-a[0])/len*s.depth;
  const box=[a,b,[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]].map(([u,v])=>[u+nx*.18,v+nz*.18]);
  box.forEach((p,i)=>{
    const side=strip(p,box[(i+1)%4]);
    side.surface(0,side.length,top+1.1,top+s.h-.3,0,uv('box',0,i%2?.2:1));
    side.surface(0,side.length,top,top+1.1,-.5,0x2d2f33);
    side.cap(0,side.length,top+1.1,0,-.5,0x24262a);
    side.surface(-.1,side.length+.1,top+s.h-.3,top+s.h,.1,0x54585c);
    side.cap(-.1,side.length+.1,top+s.h-.3,.1,0,0x24262a);
    if(i===0||i===2){
      letters(mesh,side,uv,'GRAND',side.length*.74,top+s.h*.55,1.9,.08,12);
      letters(mesh,side,uv,'HYATT',side.length*.26,top+s.h*.55,1.9,.08,12);
      side.surface(side.length/2-.06,side.length/2+.06,top+s.h*.4,top+s.h*.85,.08,uv('light'));
    }
  });
  const lid=rect([(box[0][0]+box[2][0])/2,(box[0][1]+box[2][1])/2],[b[0]-a[0],b[1]-a[1]],len+.2,s.depth+.2);
  flat(lid,top+s.h,0x5a4a42);
  for(const k of [-.29,0,.29]){
    const c=[(box[0][0]+box[2][0])/2+(b[0]-a[0])*k,(box[0][1]+box[2][1])/2+(b[1]-a[1])*k];
    solid(rect(c,[b[0]-a[0],b[1]-a[1]],4.4,2.9),top+s.h,top+s.h+.4,0x8d7c6c);
    flat(rect(c,[b[0]-a[0],b[1]-a[1]],3.6,2.1),top+s.h+.43,0x23201e);
  }

  // Podium roof, on top of the streamed lot.
  const P=p=>p.map(world), dir=(a,b)=>[b[0]-a[0],b[1]-a[1]];
  const y=deck+.06;
  roof(P(site.membrane),y,0x5d5c58);
  const hallRoof=P(site.ballroom), crown=y+site.ballroomTop;
  hallRoof.forEach((p,i)=>{
    const side=strip(p,hallRoof[(i+1)%4]);
    if(i===0)return;                                          // against the tower
    side.surface(0,side.length,y,crown+.35,0,0xb9b4a6);
    side.cap(0,side.length,crown+.35,-.45,0,0xd9d6ca);
    face([side.p(side.length,crown,-.45),side.p(side.length,crown+.35,-.45),side.p(0,crown+.35,-.45),side.p(0,crown,-.45)],0xa7a295);
  });
  face([hallRoof[0],hallRoof[3],hallRoof[2],hallRoof[1]].map(([u,v])=>[u,crown,v]),(([a,b,c,d])=>[b,a,d,c])(uv('seams')));
  // Glazed roofs: low monopitch lights with a kerb.
  for(const g of site.glazed) {
    const q=P(g.pts), yy=y+g.h;
    q.forEach((p,i)=>{const side=strip(p,q[(i+1)%4]);side.surface(0,side.length,y,yy,0,0xc9c6bb);});
    if(g.ridge){
      const m=(p,o)=>[(p[0]+o[0])/2,(p[1]+o[1])/2],A=m(q[0],q[3]),B=m(q[1],q[2]),R=yy+g.ridge,v=([u,w],h)=>[u,h,w];
      face([v(q[1],yy),v(q[0],yy),v(A,R),v(B,R)],(([a,b,c,d])=>[a,d,c,b])(uv('glazing',0,1,1,.5)));
      face([v(q[3],yy),v(q[2],yy),v(B,R),v(A,R)],(([a,b,c,d])=>[a,d,c,b])(uv('glazing',0,1,1,.5)));
      face([v(q[0],yy),v(q[3],yy),v(A,R)],0xc9c6bb);
      face([v(q[2],yy),v(q[1],yy),v(B,R)],0xc9c6bb);
    }else face([q[0],q[3],q[2],q[1]].map(([u,v])=>[u,yy,v]),(([a,b,c,d])=>[b,a,d,c])(uv('glazing')));
  }
  // White parapet of the step between the upper and the lower roof.
  const step=P(site.step);
  for(let i=0;i+1<step.length;i++)strip(step[i],step[i+1]).extrusion(0,strip(step[i],step[i+1]).length,y,y+.95,-.2,.2,0xc9c8c0,0xdedcd2);
  // Stair house, vents of the west wing, and the planted terrace.
  for(const [c,l,w,h,d,colour,cover] of site.houses)solid(rect(world(c),d,l,w),y,y+h,colour,cover);
  for(const c of site.beds){
    const pts=rect(world(c),dir(site.step[1],site.step[2]),4.2,3.4);
    pts.forEach((p,i)=>{const side=strip(p,pts[(i+1)%4]);side.surface(0,side.length,y,y+.5,0,0x9a7762);});
    face([pts[0],pts[3],pts[2],pts[1]].map(([u,v])=>[u,y+.5,v]),uv('beds',0,.5));
  }

  // Glass entrance wing and porte-cochere on the hill side.
  const hall=site.hall.map(world);
  for(let i=0;i+1<hall.length;i++) {
    const side=strip(hall[i],hall[i+1]),l=side.length,head=site.podium+.8,mid=site.drive+4.6;
    const bays=12,bay=l/bays,metal=0x4a4d4f,door=i===site.door;
    for(let k=0;k<bays;k+=4)side.surface(k*bay,(k+4)*bay,site.ground,site.podium+1.1,.25,uv('hall',(k%8)/8,(k%8+4)/8));
    side.surface(0,l,site.ground,site.drive+.45,.34,0x8a7f70);  // stone plinth
    side.cap(0,l,site.drive+.45,.25,.34,0xa79c8b);
    side.extrusion(0,l,head,site.podium+1.45,-.2,.6,0x3c4147,0x676b6e);
    side.end(0,site.ground,site.podium+1.1,0,.25,0x3c4147);side.end(l,site.ground,site.podium+1.1,.25,0,0x3c4147);
    for(let k=0;k<=bays;k++){
      const s=max(.08,min(l-.08,k*bay)),w=.07,low=door&&Math.abs(s-l/2)<7?site.drive+3.9:site.drive+.45;
      side.surface(s-w,s+w,low,head,.47,metal);
      side.end(s-w,low,head,.25,.47,0x34373a);side.end(s+w,low,head,.47,.25,0x34373a);
    }
    for(const yy of [mid-.1])side.extrusion(0,l,yy,yy+.16,.25,.4,metal);
    if(!door)continue;
    // Three pairs of doors under a stone portal, a mat and one step.
    const c=l/2, D=site.drive+.02, H=2.75;
    side.surface(c-6.4,c+6.4,D,D+H+.55,.40,0x5c4f44);
    for(const m of [-4.1,0,4.1]){
      side.surface(c+m-1.55,c+m+1.55,D+.06,D+H,.46,uv('door'));
      for(const e of [-1.7,1.55])side.extrusion(c+m+e,c+m+e+.15,D,D+H,.4,.6,0xb09a78);
      side.extrusion(c+m-1.7,c+m+1.7,D+H,D+H+.14,.4,.6,0xb09a78);
    }
    for(const e of [-6.75,6.3])side.extrusion(c+e,c+e+.45,D-.6,D+H+.6,.25,.72,0xa38f78);
    side.extrusion(c-6.75,c+6.75,D+H+.55,D+H+1,.25,.72,0xa38f78);
    side.extrusion(c-7.5,c+7.5,site.ground,D,.25,2.6,0x8e8578,0xa59b8c);
    side.cap(c-5.8,c+5.8,D+.02,.8,2.2,0x4a403a);
    // The canopy: dark fascia with a bright lip, a coffered soffit, two piers.
    const yy=mid, C=11, E=9.5;
    side.surface(c-C,c+C,yy,yy+1.1,E,0x2c2e31);
    side.end(c-C,yy,yy+1.1,.2,E,0x2c2e31);side.end(c+C,yy,yy+1.1,E,.2,0x2c2e31);
    side.cap(c-C,c+C,yy+1.02,.2,E,0x55585a);
    side.cap(c-C,c+C,yy,E,.2,0x9b8f7c);
    side.extrusion(c-C-.12,c+C+.12,yy+1.02,yy+1.2,E-.25,E+.12,0xa9a498);
    for(const e of [-C-.12,C-.13])side.extrusion(c+e,c+e+.25,yy+1.02,yy+1.2,.2,E-.25,0xa9a498);
    side.surface(c-C+.5,c+C-.5,yy+.1,yy+.16,E+.02,uv('light'));
    detail(()=>{
      for(let k=-3;k<=3;k++)side.extrusion(c+k*3.1-.1,c+k*3.1+.1,yy-.22,yy,.7,E-.2,0x6f6556);
      for(const d of [3.2,6.4])side.extrusion(c-C+.3,c+C-.3,yy-.16,yy,d-.1,d+.1,0x6f6556);
    });
    for(let k=-3;k<3;k++)for(const d of [1.9,4.8,7.9])side.cap(c+k*3.1+1.2,c+k*3.1+1.9,yy-.03,d+.35,d-.35,uv('light'));
    for(const q of [c-9.6,c+9.6]){
      side.extrusion(q-.5,q+.5,site.ground-1,yy,8,9,0x8f8475);
      side.extrusion(q-.62,q+.62,site.ground-1,site.drive+.35,7.88,9.12,0x57504a);
      side.extrusion(q-.62,q+.62,yy-.3,yy,7.88,9.12,0x3c3a38);
    }
  }
  const asset=await pack(mesh,png), local=p=>p.map(([u,v])=>[u-x,v-z]);
  const even=p=>p.filter((_,i)=>i%4===0);
  return {asset,outer:local(outer),inner:local(inner),coll:[
    {pts:local([...even(outer),...even(inner)]),low:site.podium-4,h:top},
    {pts:local(box),low:top,h:top+s.h},
    {pts:[[-20.9,28],[-1.4,5.9],[12.3,16.6],[-10.2,38.6]],low:10,h:12.3}, // ballroom roof
  ]};
}

export async function pack(mesh,png) {
  const buffer=Buffer.from((await mesh.finish(await png())).buffer);
  const view=new DataView(buffer.buffer,buffer.byteOffset), json=JSON.parse(Buffer.from(buffer).toString('utf8',20,20+view.getUint32(12,true)));
  const tris=json.meshes.reduce((s,m)=>s+json.accessors[m.primitives[0].indices].count/3,0);
  const low=json.nodes.reduce((s,n)=>s+(n.extras?.standardCount??json.accessors[json.meshes[n.mesh].primitives[0].indices].count)/3,0);
  return {buffer,tris,low};
}
export { inset, simplify };
