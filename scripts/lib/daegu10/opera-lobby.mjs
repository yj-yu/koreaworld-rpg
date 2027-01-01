// Existing OSM outline and Korean Tourism Organization reference by yj-yu.
// Building and illuminated facade, Daegu Opera House
// https://www.daeguoperahouse.org/contents/04_rental/page.html?mid=059254255
// https://www.daeguoperahouse.org/images/contents/img_structure_intro.jpg
// https://www.daeguoperahouse.org/images/contents/img_structure02.jpg
// The street wave, rows of lights, columns and gallery bands are visible.
// The door divisions, sections, paving, back face and light levels are estimates.
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PNG } from 'pngjs';
import { hexToLinear } from '../leveled-kit.mjs';
import { ANGLE, plan, rim, doors, posts, local } from './opera-doors.mjs';

// Day paint, night tint, roughness, metal. Colour keys survive the standard
// builder's vertex weld. The atlas has no source imagery or time-of-day code.
const surfaces = {
  hall:[0xaa8f68, [96,70,41],190,23],
  shade:[0x957c59, [46,41,34],194,24],
  bronze:[0xa57944, [86,61,31],111,124],
  metal:[0x96a3a9, [43,51,58],94,129],
  copper:[0x8d4431, [105,46,22],127,42],
  wood:[0xb06144, [135,70,42],139,44],
  cream:[0xc2b6a2, [138,116,84],171,33],
  silver:[0xc1cdd0, [65,69,72],75,137],
  lamp:[0xfff1ce, [255,237,196],114,24],
  pin:[0xc0dbc2, [105,252,174],117,61],
  soffit:[0xaaa89f, [157,138,110],168,32],
  gold:[0xc29c41, [102,81,35],139,66],
  pane1:[0x425d6d, [106,82,60],53,60],
  pane2:[0x567486, [137,113,77],49,55],
  pane3:[0x7592a1, [182,147,93],51,58],
  pane4:[0x93acb8, [206,174,124],58,62],
  door1:[0x254659, [72,65,58],44,54],
  door2:[0x39647b, [154,114,74],49,55],
  door3:[0x557e90, [199,156,100],53,57],
  door4:[0x89a9b6, [226,186,127],56,53],
  blade:[0x6f918b, [165,188,190],82,57],
  fin:[0x67877f, [141,158,168],76,56],
  edge:[0x7a9a92, [182,200,201],74,64],
  stone:[0xc4beb1, [39,35,28],202,25],
  tile:[0xb8b4ac, [37,34,29],201,21]
};
export function lobby({ b,d }) {
  const folder=mkdtempSync(join(tmpdir(),'daegu-opera-'));
  try {
    const source=fileURLToPath(new URL('../../blender/daegu_opera_house.py',import.meta.url));
    const input=join(folder,'profile.json'), output=join(folder,'surface.json');
    const paint=Object.fromEntries(Object.entries(surfaces).map(([name,[rgb]])=>[name,rgb]));
    writeFileSync(input,JSON.stringify({plan,rim,doors,posts,paint}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1',
      '--python-exit-code','1','-P',source,'--',input,output],{stdio:['ignore','inherit','inherit']});
    for (const [detail,colour,...v] of JSON.parse(readFileSync(output,'utf8'))) {
      if (!(detail ? d : b).pushTri(0,...v,colour)) throw Error('Invalid Daegu Opera House face');
    }
  } finally {
    rmSync(folder,{recursive:true,force:true});
  }
}

export function finish(doc) {
  const root=doc.getRoot(), [node]=root.listNodes(), [p]=node.getMesh().listPrimitives();
  const pos=p.getAttribute('POSITION'), col=p.getAttribute('COLOR_0'), step=node.getScale()[1];
  const key=rgb=>rgb.map(x=>Math.round(255*x)).join();
  const lanes=Object.keys(surfaces), ids=new Map(lanes.map(name=>[key(hexToLinear(surfaces[name][0])),name]));
  if (ids.size!==lanes.length) throw Error('Duplicate lobby tint');
  const W=256,H=128, glow=new PNG({width:W,height:H}), finish=new PNG({width:W,height:1});
  // The first 32 columns hold vertical gradients. Two 48-pixel strips
  // map the shallow terraces in plan with light falling from the soffits.
  for (let i=0;i<W;i++) {
    const d=i<32||i>=128 ? null : doors[i<80?0:1];
    const name=i>=128 ? 'hall' : d ? (i<80?'stone':'tile') : lanes[i-1];
    const [,rgb,r,m]=surfaces[name]||[0,[0,0,0],173,16];
    finish.data.set([255,r,m,255],4*i);
    for (let j=0;j<H;j++) {
      const f=j/(H-1);
      let gain=1, pool=0;
      if (name?.startsWith('pane')) {
        // Red balconies sit in front of the brighter interior galleries.
        const y=f*13.75;
        gain=.60+.34*Math.sin((y-.38)*Math.PI/3.47)**2+.13*f;
      }
      if (name?.startsWith('door')) gain=.58+.40*Math.sin(f*3.05)+.072*Math.sin(f*11);
      // Warm vertical washes soften the diamond cladding. The restrained
      // green lamp heads on top of them are separate near-only surfaces.
      if (name==='hall') {
        const u=(i-128)/127*54.5;
        const wave=Math.cos((u-1.07)*Math.PI/6.36)**4;
        gain=.45+.41*(1-f)+(.21+.39*wave)*Math.exp(-3*f);
      }
      if (d) {
        const v=d.back+f*(d.edge-d.back), t=((i-32)%48)/47;
        pool=Math.exp(-.52*(v-1.01)**2)*(.27+.73*Math.sin(Math.PI*d.leaves*t)**2);
      }
      const value=rgb.map((v,k)=>Math.min(255,Math.round(v*gain+pool*[97,75,48][k])));
      glow.data.set([...value,255],4*(j*W+i));
    }
  }
  const uv=new Uint16Array(pos.getCount()*2);
  for (let i=0;i<pos.getCount();i++) {
    const rgb=col.getElement(i,[]), name=ids.get(key(rgb));
    const [x,y,z]=pos.getElement(i,[]).map(v=>v*step);
    let u=lanes.indexOf(name)+1,v=.5;
    if (name==='hall') {
      const along=x*Math.cos(ANGLE)+z*Math.sin(ANGLE);
      const across=z*Math.cos(ANGLE)-x*Math.sin(ANGLE);
      const coord=(Math.abs(along+14)<.01 || Math.abs(along-2.3)<.01) ? 9-across : along;
      u=128+127*Math.min(1,Math.max(0,(coord+35)/54.5));
      v=(y-13)/19;
    }
    if (name?.startsWith('door')||name?.startsWith('pane')) {
      v=name.startsWith('door') ? (y-.12)/2.8 : y/13.75;
      col.setElement(i,rgb.map(n=>Math.min(1,n*(.65+.68*v))));
    }
    if (name==='stone'||name==='tile') {
      const k=name==='stone'?0:1, d=doors[k], [t,o]=local(d,x,z);
      u=32+k*48+47*Math.min(1,Math.max(0,.5+t/(2*d.w)));
      v=(o-d.back)/(d.edge-d.back);
    }
    uv[2*i]=Math.round(65535*(u+.5)/W);
    uv[2*i+1]=Math.round(65535*Math.min(.995,Math.max(.005,v)));
  }
  p.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setNormalized(true).setArray(uv).setBuffer(root.listBuffers()[0]));
  const tex=(label,png)=>doc.createTexture(label).setMimeType('image/png').setImage(new Uint8Array(PNG.sync.write(png)));
  const mat=p.getMaterial().setName('Glass, stone and night glow').setExtras({receiveShadow:true})
    .setEmissiveFactor([1,1,1]).setEmissiveTexture(tex('Foyer lights',glow))
    .setMetallicFactor(1).setRoughnessFactor(1).setMetallicRoughnessTexture(tex('Finish',finish));
  for(const info of [mat.getEmissiveTextureInfo(),mat.getMetallicRoughnessTextureInfo()])
    info.setMagFilter(9729).setMinFilter(9729).setWrapS(33071).setWrapT(33071);
}
