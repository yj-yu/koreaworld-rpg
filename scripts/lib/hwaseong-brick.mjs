import {PNG} from 'pngjs';
const {PI,sin,cos}=Math;

export function finishBrickTower(doc,brickUV,lights,paint=false){
  const [body,roof,brick]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  const tex=brick.getMaterial().getBaseColorTexture();
  const png=new PNG({width:512,height:256});
  let seed=817;
  for(let v=0;v<256;v++)for(let u=0;u<512;u++){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const row=v>>3,t=u+row%2*16,k=(t>>5)%16;
    const tone=87+26*sin(k*471+row*23)+13*cos(row*34)+4*(seed>>>29);
    const m=(v%8===0||t%32===0)?167+3*(seed>>>29):tone;
    png.data.set([m+5,m,m-4,255],4*(512*v+u));
  }
  tex.setName('Hwaseong brick bond').setImage(PNG.sync.write(png));
  brick.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Float32Array(brickUV)));
  brick.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setBuffer(doc.getRoot().listBuffers()[0]).setArray(new Float32Array(lights)));
  const wash=new PNG({width:512,height:256});
  for(let v=0;v<256;v++)for(let u=0;u<512;u++){
    const h=v*7.35/1792,angle=u*PI/512;
    const beam=sin(angle*3+.33*sin(2*angle));
    const light=.14+(.92+.27*cos(angle*2))*Math.exp(-((beam*2.1)**2)/(.4+2*h))*(1-.64*h);
    const i=4*((u*3%512)+512*(Math.floor(v*7.35/2.56)%256));
    const t=(png.data[i]*.65+40)*Math.sqrt(light);
    wash.data.set([t,t*.84,t*.61,255],4*(512*v+u));
  }
  // Use the last 12 rows for the stone and timber ramps. The highest
  // brick course samples below row 242, leaving a filtering margin.
  const lamp=body.getMaterial().getEmissiveTexture();
  const ramp=PNG.sync.read(lamp.getImage());
  for(let y=244;y<256;y++)for(let x=0;x<512;x++){
    const i=((y<250?0:128)+(x>>2))*4;
    if(paint&&y>=248&&y<252){
      wash.data.set([x*.09,x*.31,x*.36,255],4*(y*512+x));
      continue;
    }
    wash.data.set(ramp.data.subarray(i,i+4),4*(y*512+x));
  }
  lamp.setName('Tower lighting').setImage(PNG.sync.write(wash));
  brick.getMaterial().setName('Fired brick').setEmissiveTexture(lamp).setEmissiveFactor([.96,.92,.85]).getEmissiveTextureInfo().setTexCoord(1);
  body.getMaterial().setEmissiveFactor([.82,.54,.32]);
  return {body,roof};
}
