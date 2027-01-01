import { PNG } from 'pngjs';
// Tile one metre of mineral grain in the dominant plane of each stone face.
// A second UV channel leaves the light gradient independent of the grain.
export function finishStone(doc){
  const png=new PNG({width:128,height:128});
  let seed=177;
  for(let j=0;j<128;j++) for(let i=0;i<128;i++){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const u=i*Math.PI/64,v=j*Math.PI/64;
    const fleck=seed/4294967296;
    const tone=Math.round(215+29*fleck+7*Math.sin(4*u+Math.sin(6*v))+6*Math.cos(v+2*u)-(fleck<.045?52:0));
    png.data.set([tone,tone-2,tone-5,255],4*(128*j+i));
  }
  const tex=doc.createTexture('Stone grain').setImage(PNG.sync.write(png)).setMimeType('image/png');
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos=prim.getAttribute('POSITION'),norm=prim.getAttribute('NORMAL');
  const uv=new Float32Array(pos.getCount()*2);
  for(let i=0;i<pos.getCount();i++){
    const [x,h,z]=pos.getElement(i,[]),[nx,ny,nz]=norm.getElement(i,[]).map(Math.abs);
    uv[i*2]=nx>nz && nx>ny?z:x;
    uv[i*2+1]=ny>Math.max(nx,nz)?z:h;
  }
  prim.setAttribute('TEXCOORD_1',doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(doc.getRoot().listBuffers()[0]));
  prim.getMaterial().setBaseColorTexture(tex).getBaseColorTextureInfo().setTexCoord(1);
}
