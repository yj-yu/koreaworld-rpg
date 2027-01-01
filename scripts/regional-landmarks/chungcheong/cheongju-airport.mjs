// CJJ only. Run the existing cheongju.mjs entry point. No airport timer,
// timetable, airframe, terrain or scene code is needed to bake this facade.
// Reference photographs and estimates are described in the contribution.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {resolve,join} from 'node:path';
import {PNG} from 'pngjs';
import {createLeveled,exportLeveled,hexToLinear} from '../../lib/leveled-kit.mjs';
import {toWorld} from '../../lib/modern-kit.mjs';
import {registerFiles} from '../../watermark-assets.mjs';

const id='cheongju-airport-terminal';
const directory=resolve(import.meta.dirname,'../../..');
const centres=[-41.95,-12.55,16.85];
const sleeves=Array.from({length:9},(_,i)=>-64+14.7*i);
const covers=[-40.5,25.6];
const belt=67;
const top=.078;
// Trace the playable walking surface from the main doors around the short
// end wall to the outside of render.js's crossing (ends at v=41.3).
const paving=[[-68,63],[56,63],[56,41.7],[84,41.7],[84,45.8],[61.4,45.8],[61.4,68.35],[-68,68.35]];

// Solid finishes and transmitted light are packed in one material. Explicit
// colours for the old apron keep its glazing, lamps, rooflights and PV cells.
const paint={
  // diffuse, night emission, roughness, metallic
  cobalt:[0x214886,[24,48,88],83,75],
  ring:[0x8f9696,[52,65,75],101,89],
  cuff:[0xa0a8a9,[59,69,79],108,64],
  cap:[0x73909c,[65,78,81],123,52],
  brace:[0xe1e2dc,[96,103,115],129,65],
  eave:[0xe3e2dc,[95,95,92],125,67],
  band:[0xa0acb3,[53,64,79],112,80],
  grille:[0x4b5964,[28,40,55],97,81],
  fascia:[0xdbdeda,[113,112,106],132,45],
  ink:[0x202b40,[8,14,23],113,67],
  joint:[0x7d8286,[50,52,54],159,64],
  seal:[0x202f35,[14,24,32],112,33],
  reveal:[0x475d62,[46,57,68],118,70],
  rack:[0xacbcb6,[61,81,86],93,89],
  frost:[0x749194,[91,117,117],77,61],
  sill:[0xaeb5b7,[72,74,81],84,112],
  lite:[0xf8f1de,[255,241,193],125,13],
  runner:[0xd0b863,[156,119,56],182,4],
  pad:[0x575f60,[53,58,59],198,5],
  kerb:[0xa6a8a4,[58,60,63],175,6],
  grout:[0x807f79,[39,42,43],214,4],
  granite:[0xaaa9a1,[48,50,58],212,4],
  wing:[0x7399a0,[118,158,161],54,81],
  panel:[0x49808c,[59,84,91],65,82],
  tower:[0x5592a5,[68,92,112],65,83],
  blue:[0x3a6c7f,[69,88,99],65,91],
  entry:[0x728e8f,[160,156,141],78,67],
  safety:[0xd8e0d5,[155,176,163],120,25],
  stem:[0x63747b,[36,42,48],98,73],
  apron:[0x41687c,[35,61,75],65,92],
  shade:[0x37586a,[36,54,64],59,96],
  rooflight:[0x6f97a5,[70,99,119],72,52],
  skylight:[0x86aab4,[111,135,141],69,60],
  pv:[0x2c3444,[12,18,28],77,73],
  pier:[0x5b7683,[64,101,128],73,63],
  deck:[0x657e87,[43,65,75],72,75],
  fire:[0xe3d6b0,[247,214,149],134,23],
  steel:[0xc1c5c2,[78,85,89],103,88],
  side:[0x737c7b,[45,53,54],151,40],
  coffer:[0x688082,[65,79,85],151,30],
};
const code=rgb=>rgb.map(x=>Math.round(x*255)).join();
const names=Object.keys(paint);
const tag=new Map(names.map(k=>[code(hexToLinear(paint[k][0])),k]));
const cap=x=>Math.max(0,Math.min(1,x));
const lobe=d=>Math.exp(-d*d);
const W=256,H=64;

function material(doc) {
  if(tag.size!==names.length||names.length>=64)throw Error('CJJ palette alias');
  const root=doc.getRoot(), [node]=root.listNodes();
  const [p]=node.getMesh().listPrimitives(), unit=node.getScale()[0];
  const light=new PNG({width:W,height:H}), surface=new PNG({width:W,height:1});
  for(let i=0;i<W;i++) {
    const key=i<64?names[i-1]:i<160?'granite':i<224?'panel':'entry';
    const [,base,r,m]=paint[key]||[0,[0,0,0],181,12];
    surface.data.set([255,r,m,255],i*4);
    for(let j=0;j<H;j++) {
      const t=j/(H-1);
      let rgb=base;
      if(i>=64&&i<160) {
        // A warm low pool at each vestibule and slimmer pools under the bays.
        const x=(i-64)/95*129.4-68, v=63+t*5.35;
        const hall=centres.reduce((g,c)=>g+lobe((x-c)*.26),0)*lobe((v-64.05)*.53);
        const lane=lobe((v-66.1)*.66)*(.4+.6*Math.sin(Math.PI*(x+64)/14.7)**2);
        rgb=[32+126*hall+69*lane,38+98*hall+61*lane,44+68*hall+52*lane];
      } else if(i>=160&&i<224) {
        const u=(i-160)/63*123-67, h=t*15.4;
        const glow=(.66+.30*Math.sin(.47*u+.6)**2)*(.55+.32*Math.cos(h*.82)**2+.3*lobe((h-7.8)*1.9));
        const warm=lobe((h-2.4)*.53);
        rgb=[17+68*glow+63*warm,36+101*glow+27*warm,48+100*glow+9*warm];
      } else if(i>=224) {
        const strength=.45+.31*t+.18*Math.sin((i-224)*.26)**2+.16*lobe((t-.72)*6);
        rgb=[226*strength,222*strength,184*strength];
      }
      light.data.set([...rgb.map(x=>Math.round(255*cap(x/255))),255],4*(j*W+i));
    }
  }
  const P=p.getAttribute('POSITION'), rgb=p.getAttribute('COLOR_0');
  const tex=new Uint16Array(P.getCount()*2);
  for(let i=0;i<P.getCount();i++) {
    const [x,y,z]=P.getElement(i,[]).map(v=>v*unit);
    const col=rgb.getElement(i,[]), key=tag.get(code(col));
    let u=names.indexOf(key)+1,t=.5, gain=1;
    if(key==='granite'&&z>=62.97) {
      u=64+95*cap((x+68)/129.4);
      t=cap((z-63)/5.35);
    } else if(['panel','tower','blue'].includes(key)) {
      u=160+63*cap((x+67)/123); t=cap(y/15.4);
      gain=.45+.81*t;
    } else if(key==='entry'){
      const center=centres.reduce((a,b)=>Math.abs(a-x)<Math.abs(b-x)?a:b);
      u=224+31*cap(.5+(x-center)/6.6); t=cap((y-top)/3.55);
      gain=.73+.48*t;
    }
    if(gain!==1)rgb.setElement(i,col.map(c=>cap(c*gain)));
    tex[2*i]=Math.round(65535*(u+.5)/W);
    tex[2*i+1]=Math.round(65535*(.5+t*(H-1))/H);
  }
  const uv=doc.createAccessor().setType('VEC2').setNormalized(true).setArray(tex).setBuffer(root.listBuffers()[0]);
  p.setAttribute('TEXCOORD_0',uv);
  const add=(label,png)=>doc.createTexture(label).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setExtras({receiveShadow:true}).setMetallicFactor(1).setRoughnessFactor(1)
    .setMetallicRoughnessTexture(add('CJJ steel, glass and stone',surface))
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(add('CJJ vestibules and reflected light',light));
  for(const t of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    t.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}

function section(b,d) {
  const tmp=mkdtempSync(join(tmpdir(),'cjj-'));
  try {
    const src=join(tmp,'profile.json'), out=join(tmp,'terminal.json');
    const colours=Object.fromEntries(names.map(k=>[k,paint[k][0]]));
    writeFileSync(src,JSON.stringify({centres,sleeves,covers,belt,top,paving,colours}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',join(directory,'scripts/blender/cheongju_airport.py'),'--',src,out],{stdio:['ignore','inherit','inherit']});
    for(const [near,colour,a,c,e] of JSON.parse(readFileSync(out,'utf8')))
      if(!(near?d:b).pushTri(0,a,c,e,colour))throw Error('Invalid CJJ panel');
  } finally {
    rmSync(tmp,{recursive:true,force:true});
  }
}

function access(ry,coll) {
  const cm=x=>Math.round(x*100)/100;
  for(const x of covers)coll.push([x-2.6,x+2.6,82.4,86,9.4]);
  for(const x of sleeves)coll.push([x-.58,x+.58,belt-.58,belt+.58,10.32]);
  const viewWalls=[
    ...covers.map(x=>[x-2.6,x+2.6,63,86,5.4,9.2]),
    ...centres.map(x=>[x-5.1,x+5.1,63,67.2,4.06,5.2]),
    [33,56,63,63.51,3.88,9.24],
    [30.5,56.08,63,68.1,9.18,9.7],
  ];
  const pts=paving.map(([u,v])=>toWorld(u,v,ry).map(cm));
  // The sidewalk rises from a flat, graded apron. The passenger and the
  // nearby pedestrians share the same absolute surface across tile swaps.
  return {coll:coll.map(w=>w.map(cm)),viewColl:coll.map((_,i)=>i),viewWalls,
    plat:[{pts,slope:[top,0,0]}],walkSlope:true};
}

export async function finishCjj(b,coll) {
  const file=join(directory,'scripts/regional-landmarks/bespoke/'+id+'.json');
  const site=JSON.parse(readFileSync(file,'utf8'));
  if(site.hero.id!==id||site.meta.ry!==-2.4691)throw Error('Check CJJ airport axes');
  const {d}=createLeveled();
  b.flat='all';
  section(b,d);
  const report=await exportLeveled({b,d,everyDevice:true,fineMargin:180},id,{root:join(directory,'public'),finish:material});
  if(report.full>10144||report.bytes>694636||report.drawCalls!==1)throw Error('CJJ budget '+JSON.stringify(report));
  Object.assign(site.meta,access(site.meta.ry,coll));
  writeFileSync(file,JSON.stringify(site,null,1)+'\n');
  registerFiles(['public/'+site.meta.glb]);
  console.log(JSON.stringify(report));
}
