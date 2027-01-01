import {PNG} from 'pngjs';

export function tileCourses(doc,roof,uv){
  const png=new PNG({width:256,height:256});
  for(let y=0;y<256;y++)for(let x=0;x<256;x++){
    const t=x%32;
    const value=Math.round(85+11*Math.cos(t*Math.PI/16)+25*Math.exp(-((t-4)**2)/12)
      -(y%32<2?13:0)+(x*7+y*11)%9);
    png.data.set([value,value+2,value+6,255],4*(256*y+x));
  }
  roof.setAttribute('TEXCOORD_0',doc.createAccessor().setBuffer(doc.getRoot().listBuffers()[0])
    .setType('VEC2').setArray(new Float32Array(uv)));
  roof.getMaterial().setName('Fired grey tile').setBaseColorTexture(doc.createTexture('Tile courses')
    .setImage(PNG.sync.write(png)).setMimeType('image/png')).setExtras({receiveShadow:true});
}
