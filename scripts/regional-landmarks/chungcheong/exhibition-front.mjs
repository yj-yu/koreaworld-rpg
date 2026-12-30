// Called only for the second exhibition hall by daejeon-expo.mjs.
// No survey fetches, source photographs, fonts or textures needed to rebuild.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {PNG} from 'pngjs';
import {exportLeveled,hexToLinear} from '../../lib/leveled-kit.mjs';
import {letters,tube} from '../../lib/modern-kit.mjs';
import {doors,front,hall,id,lobby,local,postDepth,siteMeta} from './exhibition-gates.mjs';

const root = resolve(import.meta.dirname,'../../..');
export const eaves = 0xebe8dd, light = 0xfff6dc;
// Albedo, light colour, roughness and metalness. The colours identify
// vertices in the welded mesh, so even the night view uses a single draw.
const palette = {
  letter:[0xf7f8f2,[246,240,214],93,45],
  rail:[0xabb9be,[18,24,28],76,117],
  pearl:[0xd4d6d1,[40,41,41],96,87],
  shadow:[0x364751,[12,15,18],151,62],
  post:[0xdedfd9,[93,83,66],146,63],
  header:[0x697883,[46,51,54],99,72],
  cove:[0xb9c2ca,[183,168,137],122,42],
  light:[light,[255,230,174],55,30],
  amber:[0xf2dfbb,[242,175,81],97,32],
  green:[0x344f56,[38,67,66],62,69],
  tint:[0x183c48,[22,33,42],81,55],
  leaf1:[0x425f69,[130,116,96],60,52],
  leaf2:[0x547782,[193,164,119],63,52],
  leaf3:[0x69878f,[162,156,135],68,52],
  band:[0x79959b,[120,139,137],68,66],
  inner:[0xb59977,[212,163,107],94,24],
  pane1:[0x386876,[0,0,0],43,77],
  pane2:[0x477c8c,[0,0,0],45,79],
  pane3:[0x5795a6,[0,0,0],52,69],
  pane4:[0x749fa8,[0,0,0],54,65],
  trim:[0xcfdae1,[211,168,96],128,48],
  eaves:[eaves,[0,0,0],197,29],
  apronA:[0xc4b2a0,[0,0,0],201,21],
  apronB:[0xc6b4a2,[0,0,0],201,21],
  apronC:[0xc8b6a4,[0,0,0],201,21],
  mirrored:[0x46677a,[58,69,79],49,72],
  reflected:[0x658391,[91,105,105],52,69],
  facing:[0x91a2a9,[44,47,51],127,62],
};
const cap = n => Math.min(1,Math.max(0,n));
function finish(doc) {
  const root=doc.getRoot(),[node]=root.listNodes(),[mesh]=root.listMeshes(),[p]=mesh.listPrimitives();
  const P=p.getAttribute('POSITION'), C=p.getAttribute('COLOR_0'), unit=node.getScale()[0];
  const key=rgb=>rgb.map(n=>Math.round(n*255)).join();
  const names=Object.keys(palette), tags=new Map(names.map(n=>[key(hexToLinear(palette[n][0])),n]));
  if(tags.size!==names.length||names.length>=32)throw Error('Overlapping DCC palette');
  const W=256,H=128, glow=new PNG({width:W,height:H}), metal=new PNG({width:W,height:1});
  for(let i=0;i<W;i++) {
    const name=i<32?names[i-1]:i<96?'apronA':i<192?'pane1':i<224?'leaf2':'eaves';
    const [,colour,r,m]=palette[name]||[0,[0,0,0],182,18];
    metal.data.set([255,r,m,255],i*4);
    for(let j=0;j<H;j++) {
      const f=j/(H-1);
      let rgb=colour;
      if(i>=32&&i<96) {
        // Short, separate pools projected onto the brick approaches.
        const x=(i-32)/63*2-1, v=25*f;
        const gain=Math.exp(-.255*(v-1.68)**2)*(.35+.65*Math.cos(3*Math.PI*x)**2)*cap((1-Math.abs(x))*5);
        rgb=[28+95*gain,27+77*gain,28+43*gain];
      } else if(i>=96&&i<192) {
        // A pale gallery behind the blue glass, a dimmer strip of meeting
        // rooms above it. Vertical dividers interrupt both bands.
        const h=f*27, t=(i-96)/95*116;
        const cell=Math.floor(t/3.28), bay=.59+.41*Math.sin(1.8*cell+.7)**2;
        const deck=h<5.8 ? .8 : h<11.7 ? .33 : h<16.5 ? .86 : .14;
        const depth=.36+.64*Math.sin(Math.PI*t/6.56)**2;
        const rail=Math.min(Math.abs(h-4.8),Math.abs(h-12.8),Math.abs(h-15.7));
        const gain=(deck*bay*depth+.29*Math.exp(-18*rail*rail))*(.83+.17*Math.sin(t*1.91)**2);
        rgb=[12+134*gain,29+136*gain,36+111*gain];
      } else if(i>=192 && i<224) {
        const t=(i-192)/31, bay=Math.sin(Math.PI*(t*3+.36))**2;
        const cove=Math.exp(-220*(f-.86)**2);
        const gain=.23+.19*Math.cos(f*3.4)**2+.32*bay+.18*f+.17*cove;
        rgb=colour.map(c=>c*gain);
      } else if(i>=224) {
        const wash=.394+.606*Math.exp(-.72*((i-224)/31*3.25-.95)**2);
        rgb=[245*wash,193*wash,104*wash];
      } else if(name==='trim'||name==='post')rgb=colour.map(c=>c*(.27+.69*f*f));
      glow.data.set([...rgb.map(n=>Math.round(255*cap(n/255))),255],4*(j*W+i));
    }
  }
  const uv=new Uint16Array(P.getCount()*2);
  for(let j=0;j<P.getCount();j++){
    const [x,y,z]=P.getElement(j,[]).map(v=>v*unit);
    const rgb=C.getElement(j,[]), name=tags.get(key(rgb));
    let u=names.indexOf(name)+1,v=.5;
    if (name?.startsWith('apron')) {
      const gate=doors.find(d=>d.name===name.at(-1)), [t,o]=local(gate,x,z);
      u=32+63*cap(.5+.5*t/gate.width);
      v=o/25;
    } else if(name?.startsWith('pane')) {
      u=96+95*cap((z>76?x+67:76-z)/116);
      v=y/27;
      C.setElement(j,rgb.map((n,k)=>cap(n*(.45+.97*v)*(k===2 ? .89+.38*v : 1))));
    } else if(name==='eaves'){
      u=224+31*cap((84.5-z)/13);
    } else if(name?.startsWith('leaf')){
      const gate=z<0?doors[2]:z>74?doors[1]:doors[0];
      const [t]=local(gate,x,z);
      u=192+31*cap(.5+t/(gate.pitch*gate.leaves));
      v=(y-gate.h)/2.52;
      C.setElement(j,rgb.map(n=>cap(n*(.66+.68*v))));
    } else if(name==='trim'||name==='post')v=y/(name==='trim'?19:5.4);
    uv[2*j]=Math.round(65535*(u+.5)/W);
    uv[2*j+1]=Math.round(65535*cap(v));
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const texture=(key,png)=>doc.createTexture(key).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(texture('DCC metal and glass',metal))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(texture('DCC gallery, soffits and paving',glow));
  for(const info of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}

function signs(d) {
  const hex=palette.letter[0];
  for(const g of doors) {
    const [u,,v,h]=g.beam, dir=[g.tx,g.tz];
    const at=g.name==='A'?u+2.97:g.name==='B'?-3.35:-1.38;
    const [x,z]=front(g,at,v-.22), X=front(g,at+2.08,v-.22);
    const back={dir,hex:0x435260,depth:.023,weight:.163};
    letters(d,'GATE',{...back,x:x+g.tz*.073,z:z-g.tx*.073,y:h+.499,h:.75});
    letters(d,g.name,{...back,x:X[0]+g.tz*.073,z:X[1]-g.tx*.073,y:h+.499,h:1.33});
    letters(d,'GATE',{x,z,dir,y:h+.51,h:.75,hex,depth:.025});
    letters(d,g.name,{x:X[0],z:X[1],dir,y:h+.51,h:1.33,hex,depth:.025});
  }
  // Keep the Korean name. As before, the kit has no digit strokes.
  const h=.97, y=15.95, z=76.86, w=14.15*h, x0=40-w/2;
  const left=9.73*h, two=left+.16*h, right=3.32*h, o={h,y,z,hex,depth:.025};
  letters(d,'대전컨벤션센터 제',{...o,x:x0+left/2});
  letters(d,'전시장',{...o,x:x0+two+.94*h+right/2});
  const num=[[.05,.8],[.25,1],[.65,1],[.85,.78],[.8,.55],[.05,.06],[.9,.06]];
  tube(d,num.map(([u,v])=>[x0+two+u*.7*h,y+.056+v*(h-.112),z+.02]),.056,hex,{sides:4});
}

function entrances(b,d,meta) {
  const scratch=mkdtempSync(join(tmpdir(),'dcc-entrance-'));
  try{
    const input=join(scratch,'plans.json'),output=join(scratch,'geometry.json');
    const source=join(root,'scripts/blender/daejeon_exhibition.py');
    const paint=Object.fromEntries(Object.entries(palette).map(([key,[tint]])=>[key,tint]));
    const gates=doors.map(g=>({...g,postDepth:postDepth(g)}));
    writeFileSync(input,JSON.stringify({doors:gates,hall,lobby,paint,slabs:meta.plat}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for (const [detail,tint,...verts] of JSON.parse(readFileSync(output,'utf8'))) {
      if(!(detail?d:b).pushTri(0,...verts,tint))throw Error('Invalid DCC face');
    }
  } finally {
    rmSync(scratch,{recursive:true,force:true});
  }
}

export async function buildEntrances(b,d,gu,enGu) {
  const meta=siteMeta();
  entrances(b,d,meta);
  signs(d);
  const report=await exportLeveled({b,d,everyDevice:true},id,{root:join(root,'public'),finish});
  if(report.standard>4268||report.full>10268||report.bytes>600000||report.drawCalls!==1)
    throw Error(JSON.stringify(report));
  const name='대전컨벤션센터 제2전시장', en='Daejeon Convention Center Exhibition Hall 2';
  const lat=36.375329,lon=127.389482;
  // The yard generator limits tree circles to 60 m. Keep parking and its
  // planting off the hall and the three walks to the kerb. Leave the
  // neighbouring parking courts available. The paths are world metres.
  const {origin:o}=JSON.parse(readFileSync(join(root,'public/chunks/manifest.json'),'utf8'));
  const x=(lon-o.lon)*o.kx,z=(o.lat-lat)*o.kz;
  const yards=doors.map(g=>{
    const w=g.width, v={A:40,B:31.4,C:30.1}[g.name];
    return [[-w,0],[w,0],[w,v],[-w,v]].map(([a,b])=>{
      const [dx,dz]=front(g,a,b);
      return [+(x+dx).toFixed(1),+(z+dz).toFixed(1)];
    });
  });
  const hero={id,name,gu,lat,lon,h:26.5,exclusionRadius:111,
    exclusionOutline:[[-70,-69],[33,-69],[33,-53],[46,-53],[45,7],[51,60],[53,85],[-70,85]],kr:1,est:1};
  const entry={hero,demY:43.4,meta,openPlot:true,yards,treeClear:[lat,lon,114,'실제 건물 '+name],i18n:{[name]:en,[gu]:enGu}};
  const notes=[
    'Original KO-OP second hall on the mapped 16,239 m2 outline west of the first hall. Opened in 2022 on the former trade exhibition site. Two basement and three upper floors, 49,754 m2 of floor area.',
    'Korea Tourism Organization K-MICE, https://k-mice.visitkorea.or.kr/vr/sites/DCC.kto?lang=ko. Outdoor scenes 3243, 3245 and 3246 show gates A, B and C, level glazed thresholds, posts and projecting canopies. Scenes 3244 and 3241 distinguish the parking entry and the loading yard. Aerial scenes 3200, 3201 and 3203 establish orientation.',
    'Daejeon Convention Bureau https://www.daejeoncvb.kr/why-dj confirms the solar roof, sunken court and river gallery. The opening photos at https://www.hellodd.com/news/articleView.html?idxno=96439 show the metal doors and lobby. Day and night views at https://sbnnews.co.kr/mobile/article.html?no=100086 show the glazed corner and amber eaves.',
    'Gate positions and bay dimensions, heights, back and roof services, the scaled Korean lettering, finishes and radiance are estimates. Paving slopes are fitted to the two game terrain layers. The three approaches are fitted to the mapped kerbs. Exterior only. Original Blender geometry with procedural light maps. No photos, logos or event banners.',
  ].join(' ');
  const credit={id,kind:'landmark',name:en+' ('+name+')',files:[meta.glb],license:'CC-BY-SA-4.0',
    attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],notes};
  writeFileSync(join(root,'scripts/regional-landmarks/bespoke',id+'.json'),JSON.stringify(entry,null,1)+'\n');
  writeFileSync(join(root,'contributions/assets',id+'.json'),JSON.stringify(credit,null,2)+'\n');
  console.log(report);
}
