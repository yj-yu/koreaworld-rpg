// Existing OSM and photographic profile by yj-yu. Additional references
// https://classicbusan.busan.go.kr/images/sub/img_intro01_02.png
// https://classicbusan.busan.go.kr/images/sub/img_intro01_03.png
// The curve and fins are retained. Entry depth, framing, slope and lights
// are estimates from the exterior, not measurements or an interior tour.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { hexToLinear } from '../leveled-kit.mjs';
import { local, plan } from './concert-door.mjs';

// Surface colour, night tint, roughness byte and limits of light fall-off.
const tints=[
  [0x295067, [45,43,38], 53, 0, 3.3], [0x37596c,[72,64,50],51,0,3.3],
  [0x527381,[110,86,58],57,0,3.3], [0x627e89,[146,109,68],58,0,3.3],
  [0x678b9f,[45,55,60],57,3.4,11.2], [0x7799ae,[67,68,60],51,3.4,11.2],
  [0x8daebd,[88,78,62],53,3.4,11.2], [0xb5c8d0,[94,88,76],61,3.4,11.2],
  [0x224459,[94,80,58],49,-.4,2.7], [0x30576b,[164,122,74],48,-.4,2.7],
  [0x466476,[185,144,94],50,-.4,2.7], [0xeee2c1,[252,219,158],140],
  [0xb49e7c,[83,62,39],111],[0x9daeb3,[31,40,50],79],
  [0xc4bfb6,[38,32,23],182],[0x82817c,[24,22,18],199],
  [0xc2bdb5,[35,29,21],185]
];
export function foyer({ b, d }) {
  const folder = mkdtempSync(join(tmpdir(),'busan-concert-'));
  try {
    const source = fileURLToPath(new URL('../../blender/busan_concert_hall.py',import.meta.url));
    const input = join(folder,'plan.json'), out = join(folder,'faces.json');
    writeFileSync(input,JSON.stringify({...plan, palette:tints.map(row=>row[0])}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,out],{stdio:['ignore','inherit','inherit']});
    for (const [detail,colour,...pts] of JSON.parse(readFileSync(out,'utf8'))) {
      if (!(detail ? d : b).pushTri(0,...pts,colour)) throw Error('Invalid Busan lobby face');
    }
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

// Add a single atlas to the already welded primitive. Keep its near/far
// ranges, index order, common coordinate scale and the exporter watermark.
export function finish(doc) {
  const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'), col=p.getAttribute('COLOR_0');
  const step=node.getScale()[1], key=rgb=>rgb.map(v=>Math.round(v*255)).join();
  const W=64,H=64, glow=new PNG({width:W,height:H}), rough=new PNG({width:W,height:1});
  const lanes=new Map(tints.map(([paint],i)=>[key(hexToLinear(paint)),i+1]));
  if (lanes.size!==tints.length) throw Error('Duplicate foyer tint');
  // Leave room beside the vertical facade gradients for the plan view
  // of the apron. Soft pools below the four canopy lamps use one UV set,
  // with no extra runtime lights, textures, geometry or draw calls.
  const stone=tints.length, {back,edge,w}=plan;
  for (let i=0;i<W;i++) {
    const [,light,r,a]=tints[Math.min(i,stone)-1] || [0,[0,0,0],128];
    rough.data.set([255,r,48,255],4*i);
    for (let j=0;j<H;j++) {
      const f=j/(H-1), k=a==null ? 1 : .47+.44*Math.sin(Math.PI*f)+.12*Math.cos(f*17);
      let rgb=light.map(v=>Math.round(v*k));
      if (i>=stone) {
        const u=2*(i-stone)/(W-1-stone)-1, v=back+f*(edge-back);
        const pool=Math.exp(-.59*(v-1.28)**2)*(.24+.76*Math.sin(2*Math.PI*u)**2);
        rgb=light.map((v,k)=>v+Math.round([101,75,42][k]*pool));
      }
      glow.data.set([...rgb,255],4*(j*W+i));
    }
  }
  const uv=new Uint16Array(pos.getCount()*2);
  for (let i=0;i<pos.getCount();i++) {
    const lane=lanes.get(key(col.getElement(i,[])))||0, row=tints[lane-1];
    const [x,y,z]=pos.getElement(i,[]).map(q=>q*step);
    let u=lane, v=row?.length===5 ? (y-row[3])/(row[4]-row[3]) : .5;
    if (lane>0 && lane<=11) {
      // Keep a cool daylight reflection above a darker sill at the doors.
      const daylight=lane>=5 && lane<=8 ? 1.15-.5*v : .78+.56*v;
      col.setElement(i,col.getElement(i,[]).map(a=>Math.min(1,a*daylight)));
    }
    if (lane===stone) {
      const [along,out]=local(x,z);
      u=stone+(W-1-stone)*(.5+along/(2*w));
      v=(out-back)/(edge-back);
    }
    uv[2*i]=Math.round(65535*(u+.5)/W);
    uv[2*i+1]=Math.round(65535*Math.min(.99,Math.max(.01,v)));
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const tex=(name,png)=>doc.createTexture(name).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const m=p.getMaterial().setName('Walls, glazing and night glow').setExtras({receiveShadow:true})
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(tex('Night light',glow))
    .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(tex('Finish',rough));
  for (const info of [m.getEmissiveTextureInfo(),m.getMetallicRoughnessTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
