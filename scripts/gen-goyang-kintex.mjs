// OSM contributors (ODbL), KR building -41,-23 #23 and -42,-22 #0,
// map at 37.667,126.743. Commons File:킨텍스.jpg for the office elevation.
// Estimated exterior, roof profiles and night lighting. No logo or image textures.
import fs from 'node:fs';
import { createHeritageBuilder, exportHeritageGlb, addBox, addStrut, addQuad, BUCKET } from './lib/heritage-park-kit.mjs';

const read = f => JSON.parse(fs.readFileSync('public/' + f));
const world = read('data/world-static.json'), catalog = read('data/landmarks-meta.json');
const trees = read('data/landmark-tree-clear.json'), en = read('i18n/en.json');
const O = read('chunks/manifest.json').origin;
const ll = (x,z) => [+(O.lat-z/O.kz).toFixed(7), +(O.lon+x/O.kx).toFixed(7)];
const glass = BUCKET.WATER, lamp = BUCKET.GLOW;
const silver = 0xbac6ca, frame = 0x44596a, ivory = 0xe3e3db, lit = 0xffe4b5;
for (const n of [1,2]) {
  const id = 'goyang-kintex-' + n, name = '고양 킨텍스 제' + n + '전시장';
  const title = 'Goyang KINTEX Exhibition Center ' + n;
  const [x,z,ry,demY] = n===1 ? [-20497,-11387,Math.PI/3,9] : [-20840,-10899,-Math.PI/6,11.99];
  const [lat,lon] = ll(x,z), coll = [];
  const b = createHeritageBuilder({emissive:[.84,.67,.44]});
  const box = (...args) => addBox(b,...args);
  const beam = (...args) => addStrut(b,...args);
  // Rear loading courts, vaulted metal halls and a glazed public concourse.
  function hall(l,r,rear,front,h) {
    const w=r-l, cx=(l+r)/2, wall=h-6;
    coll.push([l,r,rear,front,h]);
    box(l,r,-10,wall,rear,front-17,0xabb4b5);
    box(l,r,-10,0,front-17,front+1,frame);
    box(l,r,0,wall,front-17,front,0x39768a,glass);
    const roof = (i,d) => [l+w*i/16,wall+6*Math.sin(Math.PI*i/16),d];
    for(let i=0;i<16;i++){
      const a=roof(i,rear-1), c=roof(i,front+1), d=roof(i+1,front+1), e=roof(i+1,rear-1);
      addQuad(b,a,c,d,e,i%2 ? 0xbac8cc : 0xb1c2c8);
      for(const [u,v] of [[c,d],[e,a]]) addQuad(b,[u[0],wall-.1,u[2]],[v[0],wall-.1,v[2]],v,u,ivory);
      beam(c,d,.36,frame);
      if(i%2===0) beam(a,c,.19,ivory);
    }
    // Clerestory strips sit just over the service doors, clear of the trucks.
    for(let i=0;i<10;i++){
      const dx=l+(i+.5)*w/10;
      box(dx-2.6,dx+2.6,wall-5,wall-2,rear-.13,rear,0x375063,glass);
      if(i%3!==0) box(dx-2.35,dx+2.35,wall-4.8,wall-3.65,rear-.18,rear-.13,lit,lamp);
      box(dx-2.4,dx+2.4,7.5,7.85,rear-1,rear,silver,0,{bottom:true});
      box(dx-1.5,dx+1.5,7.32,7.5,rear-.96,rear-.58,lit,lamp,{bottom:true});
    }
    for(let i=0;i<=Math.round(w/3);i++){
      const dx=l+w*i/Math.round(w/3);
      box(dx-.11,dx+.11,0,wall,front,front+.38,silver);
    }
    for(let y=4;y<wall;y+=4) box(l,r,y,y+.27,front,front+.42,frame);
    for(let dx=l+3;dx<r-2;dx+=6){
      box(dx-2,dx+2,1,7,rear-.35,rear,frame);
      for(let j=2;j<7;j++) box(dx-2,dx+2,j,j+.08,rear-.42,rear-.35,silver);
      if(dx<r-5) box(dx-2,dx+2,wall-2,wall-1.2,front+.02,front+.11,lit,lamp);
    }
    for(let j=0;j<8;j++){
      const dx=l+(j+.5)*w/8;
      if(j%3!==1) box(dx-2.5,dx+2.5,8.4,10.1,front+.01,front+.09,lit,lamp);
    }
    box(l,r,6.8,7.3,front-.1,front+8,ivory,0,{bottom:true});
    box(l,r,6.69,6.81,front+7.6,front+7.9,lit,lamp,{bottom:true});
    for(let dx=l+4;dx<r;dx+=9){
      for(const side of [-1,1]) beam([dx,0,front+5],[dx+side*2.7,6.8,front+6],.28,silver);
    }
    for(let j=-2;j<=2;j++){
      const dx=cx+j*3;
      box(dx-1.45,dx+1.45,0,3.8,front+.4,front+.68,0x203e50,glass);
      box(dx-1.45,dx+1.45,3.8,4.1,front+.4,front+.7,lit,lamp);
    }
  }
  if(n===1){
    for(let i=0;i<5;i++) hall(-150+i*61,-89+i*61,-119+i*5,143-i*9,33-Math.abs(i-2)*2);
    // Rounded south end of the public foyer.
    for(let i=0;i<6;i++){
      const depth=48+i*14, l=-150-(6-i)*5;
      box(l,-150,-10,16,-depth,depth,0x497986,glass);
      box(l-.4,-150,16,17,-depth,depth,silver);
      coll.push([l,-150,-depth,depth,17]);
    }
  } else {
    for(const l of [-184,-119,58,123]) hall(l,l+65,-119,132,29);
    box(-54,58,-10,16,-82,35,0x436f82,glass);
    box(-55,59,16,17,-83,36,ivory);
    coll.push([-54,58,-82,35,17]);
    for(let i=-48;i<=54;i+=6) box(i,i+.32,0,16,35,35.6,silver);
    for(const sign of [-1,1]){
      const z0=sign<0?-82:35;
      box(-54,58,6,6.6,z0,z0+sign*6,ivory,0,{bottom:true});
      box(-54,58,5.75,6,z0+sign*5.5,z0+sign*5.9,lit,lamp,{bottom:true});
      for(let i=-48;i<=52;i+=5){
        box(i,i+.25,0,16,z0,z0+sign*.65,silver);
        if(i%4!==0) box(i+.3,i+4.7,10,11.7,z0,z0+sign*.15,lit,lamp);
      }
    }
    for(let i=-5;i<=5;i++){
      const y=21-.12*i*i;
      box(i*7-3.5,i*7+3.5,17,y,-80,34,0x4e8997,glass);
      box(i*7-3.6,i*7-3.3,y-.6,y+.26,-80,34,silver);
    }
    coll.push([-39,39,-80,34,21]);
    // Fifteen storeys with a stepped crown and the sweeping outer silver fin.
    box(84,186,-10,12,-212,-119,0x6d878f);
    coll.push([84,186,-212,-119,12],[108,177,-199,-155,68]);
    box(108,177,12,67,-199,-155,0x23576b,glass);
    box(107,178,67,68,-200,-154,ivory);
    for(let i=0;i<15;i++){
      const y=12+i*55/15;
      box(107.8,177.2,y,y+1.1,-199.25,-154.75,i%3 ? 0x436778 : 0x7193a1);
      for(let j=0;j<23;j++){
        const dx=108+j*3;
        box(dx,dx+.105,y+1.1,y+55/15,-199.18,-199,frame);
        if((j*13+i*7+i*j)%19<3) box(dx+.15,dx+2.9,y+1.25,y+3.36,-199.1,-199,lit,lamp);
      }
    }
    for(let j=0;j<14;j++){
      const dz=-198+j*3;
      box(177,177.3,12,67,dz,dz+.15,frame);
      if(j%3===0) box(177,177.15,23+j*2,25+j*2,dz+.2,dz+2.9,lit,lamp);
    }
    for(let i=0;i<24;i++){
      const p = (k,z) => [109-47*k/24,12+55*(1-k/24)**2,z];
      const a=p(i,-199),c=p(i+1,-199),d=p(i+1,-155),e=p(i,-155);
      addQuad(b,a,c,d,e,silver);
      addQuad(b,[a[0],12,a[2]],[c[0],12,c[2]],c,a,ivory);
      addQuad(b,[d[0],12,d[2]],[e[0],12,e[2]],e,d,silver);
      beam(a,c,.28,ivory);
    }
    box(62,108,-10,12,-199,-155,frame);
    coll.push([62,108,-199,-155,12]);
  }
  const glb='models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath:'public/'+glb});
  console.log(id,stats);
  const outline = n===1 ? [[-150,-119],[155,-99],[155,115],[-150,151],[-181,48]]
    : [[-184,-119],[58,-119],[62,-212],[186,-212],[188,132],[58,132],[58,35],[-54,35],[-54,132],[-184,132]];
  const exclusionPoly=outline.map(([u,v])=>ll(x+u*Math.cos(ry)+v*Math.sin(ry),z-u*Math.sin(ry)+v*Math.cos(ry)));
  const upsert=(arr,item)=>{const i=arr.findIndex(a=>a.id===id); if(i<0)arr.push(item);else arr[i]=item;};
  upsert(world.heroLandmarks,{id,name,gu:'경기 고양시',lat,lon,h:+stats.maxY.toFixed(2),exclusionRadius:110,exclusionPoly,kr:1,est:1});
  world.landmarkDemY[id]=demY;
  upsert(catalog.meta,{id,r:n===1?220:290,far:false,near:2200,pre:400,ev:700,approxDims:true,approxFacade:true,emissiveNight:.93,glb,ry,coll,yOff:0});
  const comment='지방 랜드마크 '+name;
  trees.circles=trees.circles.filter(c=>c[3]!==comment);
  trees.circles.push([lat,lon,115,comment]);
  if (!en[name]) {
    const file='public/i18n/en.json';
    const raw=fs.readFileSync(file,'utf8');
    fs.writeFileSync(file,raw.trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,
    origin:[lon,lat],notes:'Original procedural exhibition hall by scripts/gen-goyang-kintex.mjs. Placement from OpenStreetMap contributors (ODbL), estimated dimensions, exterior and lighting. No logos.'},null,2)+'\n');
}
for(const [file,data] of [['data/world-static',world],['data/landmark-tree-clear',trees]])
  fs.writeFileSync('public/'+file+'.json',JSON.stringify(data,null,2)+ '\n');
fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
