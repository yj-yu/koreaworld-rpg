// Bake the two paving images here. The 512 px repeat is 4.8 m on the
// plaza (600 x 1200 mm modules), 4.8 m on the ramp. No source photographs.
import sharp from 'sharp';
import { madangLights, panelBounce } from './haechi-madang.mjs';

function granite() {
  const width=512, height=512, out=Buffer.alloc(width*height*3);
  let seed=1392;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const tiles=Array.from({length:32},()=>[(rand()-.5)*22,(rand()-.5)*7,rand()*8]);
  // Broken mineral clusters, from the diffuse grain to a few mm of mica.
  // Fade over the grain cells. Use a fresh patch on either side of the joint.
  const field=Float32Array.from({length:width*height},()=>rand()-.5);
  function noise(x,y,w) {
    const i=Math.floor(x/w), j=Math.floor(y/w), a=x/w-i, b=y/w-j;
    const f=(k,l)=>field[(k&511)+((l&511)<<9)];
    return ((1-a)*f(i,j)+a*f(i+1,j))*(1-b)+((1-a)*f(i,j+1)+a*f(i+1,j+1))*b;
  }
  for (let y=0, i=0; y<height; y++) for (let x=0; x<width; x++) {
    const col=x>>6, local=(y+(col%2)*64)%512;
    const [tone,tint,patch]=tiles[col*4+(local>>7)];
    const u=x%64, v=local%128;
    const f=x+34*patch, g=y+86*patch;
    const vein=noise(f,g+f*.72,28);
    const grain=noise(f,g,3), mica=rand();
    const chips=mica<.011 ? -21-rand()*28 : mica>.986 ? 18+rand()*24 : 0;
    const edge=u===1||v===1 ? 13 : u===63||v===127 ? -13 : 0;
    const slab=197+tone+13*vein+24*grain+chips+edge+5*(rand()-rand());
    const c=!u||!v ? 103+rand()*17 : slab;
    for(const n of [c+3+tint,c+1,c-6-tint]) out[i++]=Math.min(255,Math.round(n));
  }
  return sharp(out,{raw:{width,height,channels:3}}).jpeg({quality:67,mozjpeg:true}).toBuffer();
}

// Project visible fixtures and the media wall onto the plaza. Group faces
// by rounded plan bounds. Penumbra and intensity are artistic estimates.
export function fixturePools(doc,[X,Y,Z]) {
  const out=[];
  for (const node of doc.getRoot().listNodes()) {
    const p=node.getMesh()?.listPrimitives()[0];
    if (!p) continue;
    const glow=p.getMaterial().getName()==='Square_Glow_Emissive';
    if (!glow && p.getMaterial().getName()!=='Square_Stone') continue;
    const m=node.getWorldMatrix(), pos=p.getAttribute('POSITION'), color=p.getAttribute('COLOR_0');
    const ids=p.getIndices().getArray(), used=new Set();
    for(let i=0; i<ids.length; i+=3) {
      const [r,g,b]=color.getElement(ids[i],[]).map(v=>Math.round(v*255));
      if (!glow && !(r===3 && g===5 && b===9)) continue;
      const [[x0,z0],[x1,z1],[x2,z2]]=ids.subarray(i,i+3).reduce((pts,k)=>{
        const [x,,z]=pos.getElement(k,[]);
        pts.push([X+m[12]+x*m[0],Z+m[14]+z*m[10]]);
        return pts;
      },[]);
      const box=[Math.min(x0,x1,x2),Math.max(x0,x1,x2),Math.min(z0,z1,z2),Math.max(z0,z1,z2)];
      const [l,h,a,c]=box;
      if (glow && (h-l<.01 || c-a<.25)) continue;
      if (!glow && c-a<25) continue;
      if (glow && a>-609 && c< -604 && l> -104 && h< -89) continue;
      const key=box.map(Math.round).join();
      if(used.has(key)) continue;
      used.add(key);
      const [intensity,range]=!glow ? [.25,6.6] : g===222 ? [1,9.3] : g===177 ? [.62,2.65] : [.8,5.3];
      out.push({l,h,a,c,intensity,range});
    }
  }
  return out;
}

export async function squareLight(doc,fixtures,reflections,gateLights) {
  const width=64,height=512, map=Buffer.alloc(width*height*3);
  const lamps=[...fixtures,...madangLights(),...gateLights.map(l=>({...l,gate:true}))];
  for(let j=0,i=0; j<height; j++) for(let k=0; k<width; k++) {
    const x=(k+.5)*1.25-148, z=(j+.5)*1.25-1064;
    // The first eleven rows are north of every paving vertex. Reuse the
    // outer corner for broad reflected light on the steps, leaving stone
    // carvings, turf and planting pits on black samples. Column 26 is
    // a light ramp on the white gutter between the haechi and grass.
    if(j<11) {
      const light=k===26 ? 25*j : k<48 ? 0 : j===0 ? 211 : j===1 ? 108 : j===9||j===10 ? 105 : 0;
      map.fill(light,i,i+3);
      i+=3;
      continue;
    }
    let amount=0;
    for(const {l,h,a,c,intensity,range,gate} of lamps) {
      const dx=Math.max(l-x,x-h,0), dz=Math.max(a-z,z-c,0);
      const mask=gate?Math.max(0,Math.min(1,(-z-980)/7)):1;
      amount+=mask*intensity/(1+(dx*dx+dz*dz)/(range*range))**2;
    }
    const k0=j*width+k, amber=reflections.warm[k0], blue=reflections.cool[k0];
    // Keep the warm uplights at the stone steps separate from the tall
    // lamps along the south walk. The media wall already has its own hue.
    const panel=panelBounce(x,z,0);
    const str=amount/(1+amount*.79);
    const wash=[
      .85*str+amber+.032*blue+panel[0]*.62,
      .72*str+.76*amber+.59*blue+panel[1]*.8,
      .61*str+.41*amber+blue+panel[2]
    ];
    const gateMix=Math.max(0,Math.min(1,(-z-980)/7));
    const accent=.71*amount*Math.min(1,amount*7);
    for(const c of wash) {
      const level=c*(1-gateMix)+accent*gateMix;
      map[i++]=Math.round(255*Math.min(1,level)**(1/2.2));
    }
  }
  const image=await sharp(map,{raw:{width,height,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4',mozjpeg:true}).toBuffer();
  const tex=doc.createTexture('Paving bounce').setMimeType('image/jpeg').setImage(image);
  const mat=doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Pave');
  mat.setEmissiveTexture(tex).setEmissiveFactor([.32,.259,.209]).setExtras({...mat.getExtras(),receiveShadow:true});
  const stone=doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Stone');
  stone.setEmissiveTexture(tex).setEmissiveFactor([.241,.154,.082]).setExtras({...stone.getExtras(),receiveShadow:true});
  stone.getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071).setExtension('KHR_texture_transform',
    mat.getBaseColorTextureInfo().getExtension('KHR_texture_transform').clone().setOffset([0,.5/512]).setScale([1,10/512]));
  mat.getEmissiveTextureInfo().setTexCoord(1).setWrapS(33071).setWrapT(33071);
  mat.getBaseColorTexture().setImage(await granite());
  console.log('light',lamps.length, image.length, mat.getBaseColorTexture().getImage().length);
}

export async function waterTexture(doc) {
  const width=32, height=128, raw=Buffer.alloc(width*height);
  // A narrow continuous contact shadow and faint ripples against the banks.
  // Image height repeats every four metres. The jets sample one light pixel.
  for (let y=0,i=0;y<height;y++) for(let x=0;x<width;x++) {
    const a=(x+.5)*Math.PI*2/width, b=(y+.5)*Math.PI*2/height;
    const p=Math.sin(3*a+12*b+.7*Math.cos(5*b));
    const q=Math.cos(17*b+1.1*Math.sin(a+3*b));
    const border=Math.min(x+.5,width-x-.5);
    const shade=(1-.53*Math.exp(-border/2.7));
    const color=(234+5*p+6*q+5*Math.sin(3*b+6*a))*shade;
    raw[i++]=Math.round(x>14&&x<18&&(y<2||y>height-3)?255:color);
  }
  const image=await sharp(raw,{raw:{width,height,channels:1}}).toColourspace('b-w').jpeg({quality:86}).toBuffer();
  return doc.createTexture('Water shadow').setMimeType('image/jpeg').setImage(image);
}
