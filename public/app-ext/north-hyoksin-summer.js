import {skins} from './north-hyoksin-uniform.js';

// The September street photographs show bare forearms, a light
// sleeve band and white pumps. Restore the cool-weather blues in
// place. Keep only the two palettes of affected vertices.
export function* wardrobe(T,mesh){
  const g=mesh.geometry,{color,position,skinIndex}=g.attributes;
  // All performers are opaque. Drop the unused fade channel.
  const rgb=new Uint16Array(position.count*3);
  const indices=[],pairs=[],tones=[],lookup=new Map();
  function shade(r,g,b){
    const key=r*4294967296+g*65536+b;
    let i=lookup.get(key);
    if(i===undefined){
      i=tones.length/3;
      if(i>255)throw RangeError('Hyoksin colours');
      lookup.set(key,i);tones.push(r,g,b);
    }
    return i;
  }
  const swatch=new T.Color();
  const tags=mesh.skeleton.bones.map(b=>{
    const [id,name]=b.name.split('/');
    if(!name)return;
    if(name.startsWith('shoe'))return [0,0xfef4ea];
    const tone=skins[Number(id)*7%skins.length];
    if(name.startsWith('arm'))return [1,tone];
    if(name.startsWith('cuff'))return [2,tone];
  });
  for(let i=0;i<position.count;i++){
    if((i&2047)===2047)yield;
    const j=i*3;
    rgb[j]=color.array[4*i];rgb[j+1]=color.array[4*i+1];rgb[j+2]=color.array[4*i+2];
    const tag=tags[skinIndex.getX(i)];
    if(!tag)continue;
    const [kind,tone]=tag,y=position.getY(i);
    if(kind===0&&y<-.088||kind===1&&y>-.14)continue;
    const band=kind===1&&y>-.177;
    swatch.setHex(band?0xf2ece4:tone);
    const light=(kind===2&&y<-.211||kind===0&&y<-.043)?.82:.982;
    const l=65535*light;
    indices.push(i);
    pairs.push(shade(rgb[j],rgb[j+1],rgb[j+2]),
      shade(Math.round(l*swatch.r),Math.round(l*swatch.g),Math.round(l*swatch.b)));
  }
  const cloth=new T.BufferAttribute(rgb,3,true);
  g.setAttribute('color',cloth);
  return switcher(cloth,new Uint16Array(indices),new Uint8Array(pairs),new Uint16Array(tones));
}

function switcher(color,indices,pairs,tones){
  let light=false;
  const rgb=color.array;
  return on=>{
    if(light===on)return;
    light=on;
    for(let j=0;j<indices.length;j++){
      const p=indices[j]*3,q=pairs[j*2+(on?1:0)]*3;
      rgb[p]=tones[q];rgb[p+1]=tones[q+1];rgb[p+2]=tones[q+2];
    }
    color.needsUpdate=true;
  };
}
