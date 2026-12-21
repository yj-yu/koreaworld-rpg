// Incheon. KR tiles -105,22 and -104,22, OpenStreetMap contributors (ODbL).
// Decimetres rounded in the resort frame. Wikimedia Commons references
// Inspire_Arena.jpg and Inspire_Entertainment_Resort_Exterior.jpg.
// Roof curves, entrance heights, finishes and light levels are estimates.
import { exportLandmarkAtlas } from './lib/landmark-atlas.mjs';
import fs from 'node:fs';
import { ShapeUtils, Vector2 } from 'three';
import { PNG } from 'pngjs';
import { createHeritageBuilder, addStrut, mulberry32 } from './lib/heritage-park-kit.mjs';

const pool = [[-58.0,-87.0],[-80.3,-77.2],[-92.6,-77.9],[-113.6,-90.2],[-123.3,-112.5],[-122.5,-124.8],[-110.0,-145.7],[-85.1,-155.4],[-55.7,-147.5],[-45.7,-124.1],[-45.3,-110.5]];
const west = [[-115.5,5.1],[-107.5,-34.3],[-191.2,-52.3],[-237.4,-79.7],[-256.1,-42.3],[-201.2,-14.3]];
const lobby = [[-125.0,43.7],[-131.6,75.3],[-106.0,80.9],[-99.2,50.5],[-85.1,49.8],[-79.8,42.1],[-92.5,31.0],[-81.9,-24.8],[-107.5,-34.3],[-119.1,25.7],[-135.2,25.2],[-141.4,32.7],[-139.4,38.7]];
const hall = [[-31.6,174.9],[-7.3,38.3],[-66.1,27.9],[-90.4,164.5],[-83.8,164.8],[-58.8,170.2]];
const annex = [[-58.8,170.3],[-64.4,198.7],[-79.6,195.7],[-74.0,167.3]];
const arena = [[190.2,-171.0],[113.7,-186.0],[78.5,-162.7],[69.5,-111.0],[99.2,-54.2],[166.2,-41.9],[201.1,-73.8],[215.2,-137.4],[214.4,-144.3],[239.7,-139.5],[242.9,-159.6]];
const centre = [[-2.5,-7.1],[-81.9,-24.8],[-88.3,9.5],[-1.1,24.2],[87.2,13.9],[89.1,-17.4]];
const east = [[214.1,66.1],[160.6,36.3],[148.7,57.2],[201.4,89.7],[259.0,99.9],[286.8,106.0],[290.7,81.2]];
const mall = [[84.7,170.7],[82.0,183.2],[101.6,187.5],[104.9,174.5],[170.1,187.0],[176.6,182.1],[184.3,166.6],[202.6,95.5],[140.3,59.6],[145.9,33.3],[128.1,31.7],[103.2,27.1],[75.5,167.8]];
const atrium = [[169.2,1.0],[166.8,7.5],[160.6,36.3],[148.1,27.9],[75.6,15.2],[87.2,13.9],[89.1,-17.4],[87.5,-56.2],[97.2,-58.0],[166.2,-41.9],[176.7,-51.5],[179.2,-34.2]];
const link = [[28.4,-45.0],[-45.9,-59.0],[-31.2,-133.9],[69.5,-111.0],[97.2,-58.0]];

const read = path => JSON.parse(fs.readFileSync('public/'+path));
const world=read('data/world-static.json'), meta=read('data/landmarks-meta.json');
const trees=read('data/landmark-tree-clear.json'), origin=read('chunks/manifest.json').origin;
const ll=(x,z)=>[+(origin.lat-z/origin.kz).toFixed(7),+(origin.lon+x/origin.kx).toFixed(7)];

// Bake diffuse and emissive maps together so frames and curtains stay dark.
// Horizontal strips below the hotel floors hold the dome, screens and lobby.
function atlas(isArena){
  const random=mulberry32(318);
  const rooms=Array.from({length:320},()=>random());
  const maps=[0,1].map(()=>new PNG({width:512,height:512}));
  for(let y=0;y<512;y++)for(let x=0;x<512;x++){
    let day,night,gain=1,light=1;
    if(isArena){
      const v=y/512, spot=Math.max(0,Math.cos(x*Math.PI/64))**4;
      day=[248,247,249];
      night=[136,86,205];
      gain=(x%16===0||y%44===0)?.87:1;
      light=.28+.7*v**3+(.45+spot)*Math.exp(-4*v);
    }else if(y<320){
      const k=Math.floor(y/32), room=rooms[k*32+Math.floor(x/16)];
      const sky=Math.max(0,Math.min(1,(y-121-7*Math.sin(x*.14)-13*Math.sin(x*.04))/42));
      day=[72+164*sky,43+101*sky,41+56*sky];
      night=room>.88?[189,216,250]:[252,176,104];
      gain=(x%8===0||y%32===0)?.38:.89+.11*room;
      light=(room>.56?.4+(room-.56):.023)*(x%8===0||y%32<5||x%16<room*6?.1:1);
    }else if(y<384){
      day=[83,144,169];night=[83,171,219];
      gain=(x%16===0||y%16===0)?.45:.73+(y-320)*.004;
      light=gain<.5?.08:.28+.26*Math.cos(x*.037)**4;
    }else if(y<448){
      const aperture=Math.abs((x+6*Math.floor(y/8))%12-6)+.9*Math.abs(y%8-4)<2.2;
      day=aperture?[198,163,196]:[75,48,91];night=[218,137,248];
      light=aperture?.89:.18+.15*Math.cos(x*.053);
    }else{
      const post=x%12<2, pane=y<468;
      day=post?[195,192,190]:pane?[48,68,77]:[128,134,140];
      night=[249,188,126];
      light=post?.06:pane?.28+.51*Math.cos(x*.078)**2:.04;
    }
    for(const [i,rgb] of [day,night].entries()){
      maps[i].data.set([...rgb.map(v=>Math.min(255,Math.round(v*(i?light:gain)))),255],4*(512*y+x));
    }
  }
  return maps.map(image=>PNG.sync.write(image));
}

function edges(plan,visit){
  const pts=ShapeUtils.isClockWise(plan.map(p=>new Vector2(...p)))?plan:[...plan].reverse();
  pts.forEach(([x,z],i)=>{
    const [u,v]=pts[(i+1)%pts.length], dx=u-x,dz=v-z,len=Math.hypot(dx,dz);
    visit((t,y,d=0)=>[x+dx*t-d*dz/len,y,z+dz*t+d*dx/len],len,i);
  });
}

for(const isArena of [true,false]){
  const id='incheon-inspire-'+(isArena?'arena':'resort');
  const name=isArena?'인스파이어 아레나':'인스파이어 리조트';
  const title=isArena?'Inspire Arena':'Inspire Resort';
  const dx=isArena?166:0,dz=isArena?-126:0;
  const x=-51969+dx,z=11188+dz,top=isArena?40:36.5;
  const b=createHeritageBuilder({emissive:[1,.86,.64],waterOpts:{rough:.32,metal:.09}});
  const uv=[],coll=[];
  function footprint(plan,h){
    coll.push({pts:plan.map(([a,c])=>[Math.round(a-dx),Math.round(c-dz)]),h});
  }
  function roof(plan,y,color){
    const vertices=plan.map(([u,v])=>[u,y,v]);
    for(const [i,j,k] of ShapeUtils.triangulateShape(plan.map(p=>new Vector2(...p)),[]))
      b.pushTri(0,vertices[i],vertices[k],vertices[j],color);
  }
  function wall(p,h,t,c,d=0,bucket=0){
    b.pushQuad(bucket,p(0,h,d),p(1,h,d),p(1,t,d),p(0,t,d),c);
  }
  function map(points,width,y0,y1,tint=0xffffff,start=0){
    b.pushQuad(1,...points,tint);
    uv.push(start,y0/512,start+width,y0/512,start+width,y1/512,start,y1/512);
  }
  function block(plan,h,screen=false){
    footprint(plan,h);
    edges(plan,(p,len)=>{
      wall(p,-4,.3,0x494656);
      map([p(0,.3),p(1,.3),p(1,h-.6),p(0,h-.6)],len/68,449,511);
      if(screen)map([p(0,5,.14),p(1,5,.14),p(1,h-.6,.14),p(0,h-.6,.14)],len/45,385,447);
      wall(p,h-.6,h,0xd4ccca);
      if(len>15)wall(p,4,4.18,0xffe3ae,.18,2);
    });
    roof(plan,h,0x89898d);
  }

  // Rings ascend from the eaves to the crown. The aquatic hall has raised
  // meridians and two white compression rings over a finer glazing grid.
  function cap(cx,cz,rx,rz,base,rise,glass){
    const n=48, rows=8;
    const point=(i,j)=>{
      const a=i*2*Math.PI/n,t=j*Math.PI/(2*rows);
      return [cx+rx*Math.cos(a)*Math.cos(t),base+rise*Math.sin(t),cz+rz*Math.sin(a)*Math.cos(t)];
    };
    for(let i=0;i<n;i++){
      for(let j=0;j<rows;j++){
        const a=point(i,j),c=point(i+1,j),d=point(i+1,j+1),e=point(i,j+1);
        if(glass&&j<rows-1)map([c,a,e,d],1/16,321,383);
        else b.pushQuad(0,c,a,e,d,i%2?0xbcb9b6:0xc4c1be);
        if(glass&&(j===2||j===4))addStrut(b,a,c,.14,0xd5e3e8,2);
        if(i%2===0)addStrut(b,a,e,glass?.09:.12,glass?0x9fb8c4:0x958f92);
      }
    }
  }

  if(isArena){
    footprint(arena,40);
    const bowl=arena.slice(0,9),arm=[arena[8],arena[9],arena[10],arena[0]];
    edges(arm,(p,len)=>{
      wall(p,-4,17,0x9a949e);
      wall(p,6,8,0x524559,.06);
      wall(p,15.5,15.72,0xeacbef,.06,2);
      for(let j=1;j<len/2;j++)addStrut(b,p(j*2/len,2),p(j*2/len,15.5),.11,0xbcb7bf);
    });
    roof(arm,17,0xa099a1);
    const upper=bowl.map(([a,c])=>[144+(a-144)*.89,-115+(c+115)*.89]);
    roof(upper,29,0x77717e);
    edges(bowl,(p,len,i)=>{
      wall(p,-4,4,0x42374e);
      wall(p,3.2,3.45,0xffdeb3,.07,2);
      const high=t=>{const [a,,c]=p(t,0);return [144+(a-144)*.89,29,-115+(c+115)*.89];};
      const a=p(0,4),c=p(1,4),d=high(1),e=high(0);
      if(i===0){
        // Generic venue lettering on the sloping north elevation.
        const glyphs=[
          [[0,0,1.5,4],[1.5,4,3,0],[.5,1.4,2.5,1.4]],
          [[0,0,0,4],[0,4,2.5,4],[2.5,4,2.5,2],[2.5,2,0,2],[1,2,2.8,0]],
          [[0,0,0,4],[0,0,2.6,0],[0,2,2,2],[0,4,2.6,4]],
          [[0,0,0,4],[0,4,2.7,0],[2.7,0,2.7,4]]
        ];
        [0,1,2,3,0].forEach((g,k)=>{
          const at=(x,y)=>{
            const u=.39+(k*4+x)/len;
            return p(u,20+y,.42-(16+y)/25*Math.hypot(high(u)[0]-p(u,0)[0],high(u)[2]-p(u,0)[2]));
          };
          for(const [x,y,w,h] of glyphs[g])addStrut(b,at(x,y),at(w,h),.18,0xfff6eb,2);
        });
      }
      const points=i%2?[c,d,e,a]:[a,c,d,e];
      const [l,r,s,t]=points;
      const dark=i%3===0?0x493d54:0x84566e;
      const pale=i%3===1?0xbd94a7:0xe2d9d9;
      // Opposing diagonal panels use separate tints and a seam.
      const tri=(u,v,w,color)=>{
        b.pushTri(1,u,v,w,color);
        for(const q of [u,v,w])uv.push((q===a||q===e)?0:len/64,q[1]===4?.01:.99);
      };
      tri(l,r,s,i%2?dark:pale);
      tri(l,s,t,i%2?pale:dark);
      addStrut(b,l,s,.105,0x544357);
      addStrut(b,a,e,.12,0x93899d);
      addStrut(b,e,d,.12,0xd8c5ef,2);
      if(len>30)for(let k=0;k<Math.floor(len/3);k++){
        const f=(k+.5)/Math.floor(len/3);
        wall((u,y)=>p(f+(u-.5)*2.3/len,y,.08),.45,3,0x756476);
      }
    });
    cap(144,-115,55,49,29,10.88,false);
  }else{
    for(const plan of [west,centre,east]){
      footprint(plan,35.5);
      let offset=0;
      edges(plan,(p,len,i)=>{
        wall(p,-4,.4,0x54525b);
        map([p(0,.4),p(1,.4),p(1,5),p(0,5)],len/70,449,477);
        const width=Math.round(len/3.6)/32;
        map([p(0,5),p(1,5),p(1,33.5),p(0,33.5)],width,.5,319.5,0xffffff,offset);
        offset+=width;
        wall(p,33.5,35.5,0xe8e4de);
        wall(p,33.52,33.72,0xffedc9,.06,2);
        for(let j=0;j<10;j++){
          const y=5+j*2.85, cut=.22+((j+i)%5)*.12;
          const corners=len<28?[[0,0],[1,0]]:[[0,0],[cut,0],[cut+.035,.37],[1,.37]];
          for(let k=1;k<corners.length;k++){
            const [a,h]=corners[k-1],[c,t]=corners[k];
            b.pushQuad(0,p(a,y+h,.1),p(c,y+t,.1),p(c,y+.57,.1),p(a,y+.57,.1),0xeee8df);
          }
        }
      });
      roof(plan,35.5,0xaaa7a4);
      edges(plan,(p,len)=>{
        addStrut(b,p(0,35.5),p(1,35.5),.12,0xdcd4cd);
        if(len<50)return;
        for(let j=0;j<5;j++)addStrut(b,p(.18,35.51,-6-j*.85),p(.82,35.51,-6-j*.85),.32,0x696569);
      });
    }
    block([lobby[0],...lobby.slice(3)],19,true);
    // Open porte cochere. Only the stone piers obstruct the driveway.
    const drive=lobby.slice(0,4);
    roof(drive,7.4,0x655568);
    roof(drive,5.8,0x74452c);
    edges(drive,(p,len)=>{
      wall(p,5.8,7.4,0x966247);
      for(let k=0;k<4;k++)wall(p,6+k*.33,6.08+k*.33,0x392c34,.04);
      wall(p,5.79,5.94,0xffd093,.05,2);
      if(len<30)return;
      for(const t of [.19,.86]){
        const [x,,z]=p(t,0,-1.8);
        addStrut(b,[x,-4,z],[x,6,z],.7,0x433647);
        addStrut(b,[x,3,z],p(t+.11,6,-1.8),.33,0xc59366);
        addStrut(b,[x,3,z],p(t-.11,6,-1.8),.33,0xc59366);
        footprint([[x-1,z-1],[x-1,z+1],[x+1,z+1],[x+1,z-1]],6);
      }
    });
    block(hall,14.5);block(annex,18.5);block(mall,22);block(atrium,17,true);block(link,7.5);
    block(pool,10);
    coll.at(-1).h=36.5;
    cap(-84,-116,38,37,10,26.41,true);
  }

  for(const bucket of b.buckets)for(let i=0;i<bucket.pos.length;i+=3){
    bucket.pos[i]-=dx;bucket.pos[i+2]-=dz;
  }
  const glb='models/heroes/'+id+'.glb',file='public/'+glb;
  const stats=await exportLandmarkAtlas(b,id,file,uv,atlas(isArena));
  console.log(id,stats.triangles,fs.statSync(file).size,JSON.stringify(coll).length);
  const [lat,lon]=ll(x,z);
  const upsert=(a,v)=>{const old=a.findIndex(e=>e.id===id); if(old<0)a.push(v);else a[old]=v;};
  const outline=isArena?arena:[west[4],west[3],west[2],pool[6],pool[7],link[2],link[3],atrium[10],atrium[11],east[1],east[0],east[6],east[5],mall[5],mall[2],annex[1],annex[2],hall[3],lobby[1],west[5]];
  const radius=isArena?102:315;
  upsert(world.heroLandmarks,{id,name,gu:'인천 중구',lat,lon,h:top,exclusionRadius:radius,
    exclusionPoly:outline.map(([u,v])=>ll(x+u-dx,z+v-dz)),kr:1,est:1});
  world.landmarkDemY[id]=isArena?-.49:.05;
  upsert(meta.meta,{id,r:radius,far:false,near:2400,pre:400,ev:700,approxDims:true,approxFacade:true,
    emissiveNight:.84,glb,ry:0,coll,yOff:0});
  const comment='지방 랜드마크 '+name;
  trees.circles=trees.circles.filter(c=>c[3]!==comment);
  for(const {pts} of coll){
    const xs=pts.map(p=>p[0]),zs=pts.map(p=>p[1]);
    const mid=a=>(Math.min(...a)+Math.max(...a))/2;
    trees.circles.push([...ll(x+mid(xs),z+mid(zs)),Math.ceil(Math.min(Math.max(...xs)-mid(xs),Math.max(...zs)-mid(zs))),comment]);
  }
  const dict='public/i18n/en.json';
  if(!read('i18n/en.json')[name]){
    const raw=fs.readFileSync(dict,'utf8').trimEnd().slice(0,-1).trimEnd();
    fs.writeFileSync(dict,raw+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:"Original procedural model by scripts/gen-inspire-arena.mjs. Plans from OpenStreetMap contributors (ODbL). Exterior references on Wikimedia Commons, Inspire_Arena.jpg and Inspire_Entertainment_Resort_Exterior.jpg. Estimated heights, finishes and lighting. No logos or photo pixels."},null,2)+"\n");
}
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
  fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+'\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(meta,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
