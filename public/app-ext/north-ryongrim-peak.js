// The two halves meet the main roof along the valley. Solid plaster
// panels close the space above the open balconies.
export function pediment(m,x,g,D,H,rise,c,tint,near){
  const {face}=m,T=H+rise,G=g+.134;
  face([[x-g,H,0],[x+g,H,0],[x,T,0]],tint);
  for(const s of [-1,1]){
    const at=(u,v,h)=>[x+s*u,T+h-u*rise/g,v];
    const q=(parts,k,d=false)=>face(s>0?parts:parts.reverse(),k,d);
    q([at(0,-D,0),at(0,.622,0),at(G,.622,0),at(G,D*(G/g-1),0)],c[0]);
    q([at(0,.622,0),at(0,.622,-.159),at(G,.622,-.159),at(G,.622,0)],c[1]);
    q([at(0,.622,-.159),at(0,.022,-.159),at(G,.022,-.159),at(G,.622,-.159)],0x747575);
    q([at(G,.622,0),at(G,.622,-.159),at(G,.218,-.159),at(G,.218,0)],0xe5e3d9);
    if(!near)continue;
    for(let n=1;n<14;n++){
      const u=G*n/14,z=-D+D*u/g;
      q([at(u,z,.033),at(u,.631,.033),at(u+.051,.631,.033),at(u+.051,z,.033)],c[2],true);
      q([at(u,.632,0),at(u,.632,-.139),at(u+.053,.632,-.139),at(u+.053,.632,0)],c[2],true);
    }
  }
  m.block(x,T-.076,(-D+.622)*.5,.19,.135,D+.69,c[1]);
  if(near)for(let j=0;j<3;j++)m.face([[x-.446,H+.516+.125*j,.071],[x+.446,H+.516+.125*j,.071],
    [x+.446,H+.572+.125*j,.071],[x-.446,H+.572+.125*j,.071]],0x607b83,true);
}
