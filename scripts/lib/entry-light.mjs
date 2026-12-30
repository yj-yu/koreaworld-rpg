// Offline two-channel light map for a vertex-coloured facade. The night
// pass controls brightness. Interpolate sqrt(intensity) to keep the dark
// gradients smooth with just two bytes per vertex and one small lookup.
import { PNG } from 'pngjs';
import { Matrix4, Vector3 } from 'three';

const { max, min, cos, sin } = Math;
export const glass = (r,g,b) => b > r * 1.23 && g > r * 1.08 && b < .52;

const size=32;
function lampMix() {
  const ramp=new PNG({width:size,height:size});
  const channel = v => Math.round(255*(v<=.0031308?12.92*v:1.055*v**(1/2.4)-.055));
  for (let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const w=.56*(i/(size-1))**2, c=.21*(j/(size-1))**2;
    ramp.data.set([channel(w+.37*c),channel(.71*w+.69*c),channel(.41*w+c),255],4*(j*size+i));
  }
  return PNG.sync.write(ramp);
}

export function bakeEntryLight(doc,name,sample,angle=0) {
  const scene=doc.getRoot();
  const node=scene.listNodes().find(n=>n.getName()===name);
  const [prim]=node.getMesh().listPrimitives();
  const mat=prim.getMaterial();
  if(prim.getAttribute('TEXCOORD_0') || mat.getEmissiveTexture())throw Error(name+' already has a light map');
  const pos=prim.getAttribute('POSITION'), color=prim.getAttribute('COLOR_0');
  const world=new Matrix4().fromArray(node.getWorldMatrix()), at=new Vector3();
  const rad=angle*Math.PI/180, c=cos(rad), s=sin(rad);
  const uv=new Uint8Array(2*pos.getCount());
  const coord=n=>Math.round(255*(.5+(size-1)*Math.sqrt(max(0,min(n,1))))/size);
  for(let i=0;i<pos.getCount();i++){
    const {x,y,z}=at.fromArray(pos.getElement(i,[])).applyMatrix4(world);
    const [r,g,b]=color.getElement(i,[]);
    const [warm,cool]=sample(x*c+z*s, y, z*c-x*s, r,g,b);
    // Let the dark jambs, panel joints and mullions interrupt the wash.
    const gain=glass(r,g,b)?1:min(1,.16+1.2*max(r,g,b));
    uv[i*2]=coord(warm*gain/.56);
    uv[i*2+1]=coord(cool*gain/.21);
  }
  const light=doc.createTexture('Concourse light').setImage(lampMix()).setMimeType('image/png');
  mat.setEmissiveFactor([1,1,1]).setEmissiveTexture(light).setExtras({...mat.getExtras(),receiveShadow:true});
  mat.getEmissiveTextureInfo().setWrapS(33071).setWrapT(33071).setMinFilter(9729).setMagFilter(9729);
  prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(uv)
    .setBuffer(pos.getBuffer()).setNormalized(true));
}
