import { tile, stone } from './north-court-paint.js';

// Two sloping faces, rolled crowns and little discs at the eaves.
export function cover(g,length,y,green,near){
  const h=length/2+.028;
  const ink=green?0x315f5a:0x484b46,mid=green?0x45756c:0x5b5e58;
  const light=green?0x648879:0x73766c;
  g.box(0,y+.024,0,length+.03,.058,.398,ink,stone,.70);
  for(const side of [-1,1]){
    const x=side*h,z=side*.234;
    g.face([-x,y+.051,z],[x,y+.051,z],[x,y+.153,0],[-x,y+.153,0],mid,tile,.85);
    g.face([-x,y+.009,z],[x,y+.009,z],[x,y+.051,z],[-x,y+.051,z],ink,null,.68);
    g.face([x,y+.012,z],[x,y+.012,-z],[x,y+.153,0],null,ink);
    if(!near)continue;
    const n=Math.round(length/.254);
    for(let j=0;j<n;j++){
      const u=-h+(j+.5)*2*h/n;
      const col=(j+side+6)%5?mid:light;
      const point=(k,step)=>{
        const a=k*.25*Math.PI;
        return [u-side*.051*Math.cos(a),y+.039+step*.111+.049*Math.sin(a),
          side*(.254-step*.249)];
      };
      for(let k=0;k<4;k++){
        g.face(point(k,0),point(k+1,0),point(k+1,1),point(k,1),k===3?ink:col);
      }
      g.face(point(0,0),point(4,0),point(3,0),point(1,0),light,null,.73);
      g.face(point(1,0),point(3,0),point(2,0),null,light);
    }
  }
  g.box(0,y+.164,0,length+.083,.071,.116,mid,null,.77);
  if(near){
    const n=Math.round(length/.43);
    for(let j=0;j<=n;j++){
      g.box((j/n-.5)*length,y+.175,0,.027,.065,.128,light);
    }
  }
}
