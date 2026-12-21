import {PNG} from 'pngjs';

export function palaceLight({F,H,E,lip,texture}){
  return function finish(doc){
    const [body,roof,paint]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
    const light=new PNG({width:128,height:4});
    for(const [j,values] of [[255,218,166],[250,116,67],[73,224,195],[162,180,204]].entries())
      for(let i=0;i<128;i++)light.data.set([...values.map(c=>Math.round(c*(i/127)**.455)),255],4*(128*j+i));
    body.getMaterial().getEmissiveTexture().setImage(PNG.sync.write(light));
    body.getMaterial().setEmissiveFactor([.76,.72,.68]);
    paint.getMaterial().getBaseColorTexture().setImage(texture);
    paint.getMaterial().setEmissiveFactor([.47,.39,.28]);
    roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.16,.18,.23]);
    const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
    for(let i=0;i<pos.getCount();i++){
      const [u,y,v]=pos.getElement(i,[]),[r,g,k]=color.getElement(i,[]);
      const gain=y>E?.22:y<F+.03?(v>lip?.36+.052*Math.cos((v-lip)*Math.PI/.4):.28):y>H-.44?.68:.37+.32*Math.cos(u*1.15)**2;
      const band=r>g*2?1:g>r*1.5?2:y>E?3:0;
      wash.setElement(i,[gain*Math.max(r,g,k),(band+.5)/4]);
    }
  };
}
