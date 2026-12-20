import { PNG } from 'pngjs';

export function stoneWash(doc, height, radius, gain) {
  const [stone]=doc.getRoot().listMaterials();
  // Bake the estimated wash into one small ramp so recessed panels and the
  // shaded soffits keep their relief at night. Use the game time-of-day gain.
  const ramp=new PNG({width:128,height:2});
  for(let i=0;i<256;i++){
    const tone=Math.round(255*((i%128)/127)**(1/2.2));
    ramp.data.set([tone,tone,tone,255],i*4);
  }
  const tex=doc.createTexture('Marble wash').setImage(PNG.sync.write(ramp)).setMimeType('image/png');
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0];
  const pos=prim.getAttribute('POSITION'),norm=prim.getAttribute('NORMAL'),color=prim.getAttribute('COLOR_0');
  const uv=new Float32Array(pos.getCount()*2);
  for(let i=0;i<pos.getCount();i++){
    const [x,h,z]=pos.getElement(i,[]),[nx,ny,nz]=norm.getElement(i,[]);
    const distance=Math.max(Math.abs(x),Math.abs(z));
    const light=distance>radius || h>height ? .03 :
      (.4+.58*h/height)*Math.max(.08,.65+.61*ny+.31*nz-.18*nx);
    uv[2*i]=Math.min(1,light*color.getElement(i,[])[0]);
    uv[2*i+1]=.5;
  }
  prim.setAttribute('TEXCOORD_0',doc.createAccessor().setType('VEC2').setArray(uv).setBuffer(doc.getRoot().listBuffers()[0]));
  stone.setExtras({receiveShadow:true}).setEmissiveTexture(tex).setEmissiveFactor(gain);
}
