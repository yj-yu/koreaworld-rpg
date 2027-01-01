// Bake low-frequency ambient contact into Square_Pave's world-aligned UVs.
// Reuse the same projection for warm uplights and cool fountain spill at night.
import sharp from 'sharp';
import { Matrix4, Vector3 } from 'three';

const width=128, height=512;
const W=width*4, H=height*8;
const step=80/W; // Both axes are 15.625 cm in the intermediate raster.
const x0=-148, z0=-1064;
const clamp=(n,limit)=>Math.max(0,Math.min(limit-1,n));

// An orthographic depth buffer, in metres. Rasterize the actual quantized
// triangles, including the separate rotated statue asset. Thin vertical
// faces have no projected area. Their top faces still cast occlusion.
function stamp(field,a,b,c) {
  const u=b.x-a.x, v=b.z-a.z, s=c.x-a.x, t=c.z-a.z;
  const det=u*t-v*s;
  if(Math.abs(det)<1e-6) return;
  const l=clamp(Math.ceil(Math.min(a.x,b.x,c.x)),W);
  const r=clamp(Math.floor(Math.max(a.x,b.x,c.x)),W);
  const top=clamp(Math.ceil(Math.min(a.z,b.z,c.z)),H);
  const bottom=clamp(Math.floor(Math.max(a.z,b.z,c.z)),H);
  for(let z=top;z<=bottom;z++) for(let x=l;x<=r;x++) {
    const i=((x-a.x)*t-(z-a.z)*s)/det;
    const j=((z-a.z)*u-(x-a.x)*v)/det;
    if(i>=0 && j>=0 && i+j<=1) {
      const k=z*W+x;
      field[k]=Math.max(field[k],a.y+i*(b.y-a.y)+j*(c.y-a.y));
    }
  }
}

// Project the continuous strips, uplights and the illuminated stone of the
// statue model, not its outline. Retain the nearest unbroken line per source
// so tessellating a long lamp cannot make it brighter.
function spill(map,a,b,level,spread) {
  const ax=(a.x+.5)*step,az=(a.z+.5)*step,bx=(b.x+.5)*step,bz=(b.z+.5)*step;
  const dx=bx-ax,dz=bz-az,len=dx*dx+dz*dz;
  const lo=(a,b)=>Math.max(0,Math.floor((Math.min(a,b)-4*spread)/1.25));
  const hi=(a,b,n)=>Math.min(n-1,Math.floor((Math.max(a,b)+4*spread)/1.25));
  for(let y=lo(az,bz);y<=hi(az,bz,512);y++) for(let x=lo(ax,bx);x<=hi(ax,bx,64);x++) {
    const px=(x+.5)*1.25-ax,pz=(y+.5)*1.25-az;
    const t=len<1e-6?0:Math.max(0,Math.min(1,(px*dx+pz*dz)/len));
    const q=(px-t*dx)**2+(pz-t*dz)**2;
    const k=y*64+x;
    map[k]=Math.max(map[k],level/(1+q/(spread*spread))**2);
  }
}

function project(doc,anchor,yaw,floor,solid,light) {
  const basis=new Matrix4().makeRotationY(yaw).setPosition(...anchor);
  for(const node of doc.getRoot().listNodes()) {
    const matrix=new Matrix4().fromArray(node.getWorldMatrix()).premultiply(basis);
    for(const p of node.getMesh()?.listPrimitives() || []) {
      const m=p.getMaterial().getName();
      const lamp=light && m.startsWith('Night_Glow_');
      if(!lamp && /glow|water/i.test(m)) continue;
      const field=m==='Square_Pave' ? floor : solid;
      const pos=p.getAttribute('POSITION');
      const points=Array.from({length:pos.getCount()},(_,i)=>{
        const q=new Vector3(...pos.getElement(i,[])).applyMatrix4(matrix);
        q.x=(q.x-x0)/step-.5;
        q.z=(q.z-z0)/step-.5;
        return q;
      });
      const ids=p.getIndices().getArray();
      for(let j=0;j<ids.length;j+=3) {
        const a=points[ids[j]],b=points[ids[j+1]],c=points[ids[j+2]];
        if(!lamp) { stamp(field,a,b,c); continue; }
        const gap=Math.max(a.y,b.y,c.y)-anchor[1];
        if(gap>1.4) continue;
        // Only the flush lamps, low stone wash and pool rim light the floor.
        const water=m.endsWith('_Cyan');
        const [power,radius]=water ? [1,3.7] : gap<.36 ? [1,3] : [.64,2.5];
        for(const [u,v] of [[a,b],[b,c],[c,a]]) {
          spill(water?light.cool:light.warm,u,v,power,radius);
        }
      }
    }
  }
}

// Sample a local horizon in plan. The squared sine of its elevation
// integrates the part of a diffuse sky hidden by the obstacle. Fade distant
// objects and leave the sky open where there is no walkable paving.
function ambient(floor,solid) {
  const n=12;
  const rays=Array.from({length:n},(_,i)=>{
    const a=2*Math.PI*i/n;
    return [1,2,3,5,8,12,18,26,38,54].map(d=>{
      const x=Math.round(d*Math.cos(a)), z=Math.round(d*Math.sin(a));
      return [x,z,(x*x+z*z)*step*step,1/(1+(step*d/5)**2)];
    });
  });
  const samples=new Float32Array(width*height);
  for(let z=0;z<H;z+=2) for(let x=0;x<W;x+=2) {
    const i=z*W+x, y=floor[i];
    if(!y) continue;
    let sum=0;
    for(const ray of rays) {
      let peak=0;
      for(const [dx,dz,d2,weight] of ray) {
        if(x+dx<0 || x+dx>=W || z+dz<0 || z+dz>=H) break;
        const h=solid[i+dz*W+dx]-y-.035;
        if(h>0) peak=Math.max(peak,weight*h*h/(h*h+d2));
      }
      sum+=peak;
    }
    const shade=solid[i]>y+.07 ? .85 : Math.min(.81,1.89*sum/n);
    samples[(z>>3)*width+(x>>2)]+=shade/8;
  }
  return Buffer.from(samples.map(v=>Math.round(255*(1-v))));
}

export async function pavingShade(doc,anchor,square,statues,base,ry) {
  const floor=new Float32Array(W*H), solid=new Float32Array(W*H);
  project(doc,anchor,0,floor,solid);
  const light={warm:new Float32Array(64*512),cool:new Float32Array(64*512)};
  project(statues,base,ry,floor,solid,light);
  // Trees are instanced at runtime. Credit the trunk and its root flare
  // only. Baking a canopy would leave heavy leaf shadows in winter.
  for(const [x,z] of square.treePts) {
    const cx=(x+anchor[0]-x0)/step-.5, cz=(z+anchor[2]-z0)/step-.5;
    for(let j=Math.round(cz)-2;j<=cz+2;j++) for(let k=Math.round(cx)-2;k<=cx+2;k++) {
      const i=j*W+k, r2=(j-cz)**2+(k-cx)**2;
      if(r2<4) solid[i]=Math.max(solid[i],floor[i]+(r2<1.9?2.5:.28));
    }
  }
  const raw=ambient(floor,solid);
  const image=await sharp(raw,{raw:{width,height,channels:1}}).toColourspace('b-w').jpeg({quality:82,mozjpeg:true}).toBuffer();
  const tex=doc.createTexture('Paving contact').setMimeType('image/jpeg').setImage(image);
  const mat=doc.getRoot().listMaterials().find(m=>m.getName()==='Square_Pave');
  mat.setOcclusionTexture(tex);
  mat.getOcclusionTextureInfo().setTexCoord(1).setWrapS(33071).setWrapT(33071);
  console.log('contact',image.length);
  return light;
}
