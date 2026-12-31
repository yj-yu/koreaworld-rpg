// Segmented rubber panels with two cream seams.
export function ball(k){
  const n=14,t=Math.PI/n;
  const point=(i,j)=>{
    const lat=j*Math.PI/8,r=.104*Math.cos(lat),a=(2*i+1)*t;
    return [r*Math.cos(a),.104*Math.sin(lat),r*Math.sin(a)];
  };
  for(let i=0;i<n;i++)for(let j=-4;j<4;j++){
    const lane=(i+(j>0?1:0))%7;
    const color=Math.abs(j+.5)>2||lane===0||lane===4?0xffe1a0:lane<4?0x235d8b:0xd95327;
    if(j===-4)k.face([0,-.104,0],point(i+1,j+1),point(i,j+1),null,color);
    else if(j===3)k.face(point(i,j),point(i+1,j),[0,.104,0],null,color);
    else k.face(point(i,j),point(i+1,j),point(i+1,j+1),point(i,j+1),color);
  }
}
