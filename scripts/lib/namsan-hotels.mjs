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

export async function hyatt(site) {
  const {x,z}=site, {cell,uv,png}=displayAtlas(512,512);
  const bays=72, floors=19;
  // The whole curved face is one drawing, so reflections run across the bays.
  cell('facade',0,0,bays*6+4,floors*15+4,(u,v,i,j)=>{
    const c=floor(i/6),r=floor(j/15),a=i%6,b=j%15, tilt=hash(c,r)-.5, tone=hash(c+200,r);
    const cloud=.5+.5*Math.sin(u*9+tilt*.5+Math.sin(v*4+u*3)*1.3);
    let day=mix([186,206,219],[138,164,182],v*.85);
    day=mix(day,[220,230,235],.36*cloud*(1-v*.5)).map(q=>q*(1+tilt*.075));
    if(tone>.9)day=mix(day,[206,216,220],.45);           // drawn curtains
    if(b>=10)day=mix(day,[150,176,194],.4);             // spandrel glass
    const on=hash(floor(c/2)+31,r+90)>.66;
    let night=on&&b<10&&b>0?mix([240,192,126],[150,100,56],b/10+.3*(tone-.5)):[8,11,17];
    if(a===0||b===0||b===10){day=mix(day,[78,98,116],a===0?.42:.55);night=night.map(q=>q*.3);}
    return pair(day,night);
  });
  cell('end',440,0,68,290,(u,v,i,j)=>{
    const seam=j%15===0||i%16===0;
    return pair(mix([150,166,178],[116,132,146],v).map(q=>q*(seam?.72:1)),[7,8,11]);
  });
  // Entrance hall glass, two storeys tall, mirror like in daylight.
  cell('hall',0,294,316,72,(u,v,i,j)=>{
    const frame=i%26<2||j%24<1;
    if(frame)return pair([46,50,54],[16,13,10]);
    const tree=hash(floor(i/5),floor(j/6))*.5+.5*Math.sin(i*.09);
    return pair(v<.35?mix([182,202,214],[134,160,178],v*2.4):mix([58,72,66],[104,112,98],.5+.5*tree),
      mix([255,214,150],[170,112,62],v*.8+.2*hash(floor(i/26),j>>3)));
  });
  cell('box',320,294,188,72,(u,v,i,j)=>pair([40,41,44].map(q=>q*(.86+.42*hash(floor(i/9),floor(j/9)))),[9,9,10]));
  cell('roof',0,370,120,60,(u,v,i,j)=>pair(mix([126,124,118],[142,140,132],hash(i>>2,j>>2)),[4,4,4]));
  light(cell)('light',124,370,60,24);
  cell('stone',188,370,200,60,(u,v,i,j)=>{
    const seam=j%15===0||(i+(floor(j/15)%2)*14)%28===0;
    return pair(mix([150,124,100],[172,146,120],hash(floor((i+(floor(j/15)%2)*14)/28),floor(j/15))).map(q=>q*(seam?.75:1)),[8,6,5]);
  });
  const mesh=retailMesh(site.id,x,z,{unitsPerMetre:180,roughness:.16,metallic:.12,receiveShadow:true,meshopt:false});
  const {face,strip,roof,block,detail}=mesh, world=([a,b])=>[x+a,z+b];
  const top=site.top, foot=site.podium-.8, n=24;
  const [sw,front,ne]=site.front.map(world), [NE,back,SW]=site.back.map(world);
  // Clockwise on the map: convex front from the south west end to the north east.
  const outer=arc(sw,front,ne,n), inner=arc(NE,back,SW,n);
  const course=(line,flip)=>line.slice(1).forEach((p,i)=>{
    const side=strip(line[i],p),u=i/n,U=(i+1)/n;
    side.surface(0,side.length,foot,top,0,flip?uv('facade',U,u,1,0):uv('facade',u,U,1,0));
    side.extrusion(0,side.length,top,top+.55,-.35,.1,0x6f818e,0x8f9ca5);
    detail(()=>{ // slim transoms catch the light and give the grid real depth
      for(let j=1;j<floors;j++)side.surface(0,side.length,foot+(top-foot)*j/floors-.045,foot+(top-foot)*j/floors+.045,.07,0x55697a);
      for(let k=0;k<3;k++)side.extrusion(side.length*k/3-.03,side.length*k/3+.03,foot,top,0,.08,0x5b7080);
    });
  });
  course(outer,false); course(inner,true);
  for(const [a,b] of [[outer.at(-1),inner[0]],[inner.at(-1),outer[0]]]) {
    const side=strip(a,b);
    side.surface(0,side.length,foot,top,0,uv('end'));
    side.extrusion(0,side.length,top,top+.55,-.35,.1,0x6f818e,0x8f9ca5);
  }
  for(let i=0;i<n;i++) {
    const a=outer[i],b=outer[i+1],c=inner[n-i-1],d=inner[n-i];
    face([a,d,c,b].map(([u,v])=>[u,top,v]),uv('roof'));
  }
  // The sign box stands over the front edge, west of the middle.
  const s=site.sign, a=outer[s.from],b=outer[s.to], len=hypot(b[0]-a[0],b[1]-a[1]);
  const nx=-(b[1]-a[1])/len*s.depth,nz=(b[0]-a[0])/len*s.depth;
  const box=[a,b,[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]].map(([u,v])=>[u+nx*.18,v+nz*.18]);
  box.forEach((p,i)=>{
    const side=strip(p,box[(i+1)%4]);
    side.surface(0,side.length,top+1.1,top+s.h,0,uv('box',0,i%2?.4:1));
    side.surface(0,side.length,top,top+1.1,-.5,0x2d2f33);
    side.cap(0,side.length,top+1.1,0,-.5,0x24262a);
    if(i===0||i===2){
      letters(mesh,side,uv,'GRAND',side.length*.74,top+s.h*.55,1.9,.08,12);
      letters(mesh,side,uv,'HYATT',side.length*.26,top+s.h*.55,1.9,.08,12);
      side.surface(side.length/2-.06,side.length/2+.06,top+s.h*.4,top+s.h*.85,.08,uv('light'));
    }
  });
  roof(box,top+s.h,0x3a3c40);
  // Lift overrun and cooling plant behind the sign.
  const mid=i=>[(outer[i][0]+inner[n-i][0])/2,(outer[i][1]+inner[n-i][1])/2];
  for(const [i,r,h] of [[17,3.4,3.4],[20,2.2,2.2],[4,2.6,2.6]]) {
    const [u,v]=mid(i);block(u-r,u+r,v-r*.8,v+r*.8,top,top+h,0x8d979d,0xa4aaac);
  }
  // Glass entrance wing and porte-cochere on the hill side.
  const hall=site.hall.map(world);
  for(let i=0;i+1<hall.length;i++) {
    const side=strip(hall[i],hall[i+1]),l=side.length;
    side.surface(0,l,site.ground,site.podium+1.1,.25,uv('hall',0,min(1,l/45)));
    side.extrusion(0,l,site.podium+.8,site.podium+1.25,-.2,.5,0x3c4147,0x676b6e);
    side.end(0,site.ground,site.podium+1.1,0,.25,0x3c4147);side.end(l,site.ground,site.podium+1.1,.25,0,0x3c4147);
    if(i===site.door){
      const y=site.drive+4.6,c=l*.5;
      side.extrusion(c-11,c+11,y,y+1.1,.2,9.5,0x2c2e31,0x55585a,0x9b8f7c);
      for(const q of [c-9.6,c+9.6])side.extrusion(q-.45,q+.45,site.ground-1,y,8.1,9,0x2c2e31);
      for(let k=-3;k<=3;k++)side.cap(c+k*3-.5,c+k*3+.5,y-.02,5.6,4.6,uv('light'));
    }
  }
  const asset=await pack(mesh,png), local=p=>p.map(([u,v])=>[u-x,v-z]);
  const even=p=>p.filter((_,i)=>i%4===0);
  return {asset,outer:local(outer),inner:local(inner),coll:[
    {pts:local([...even(outer),...even(inner)]),low:site.podium-4,h:top},
    {pts:local(box),low:top,h:top+s.h},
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
