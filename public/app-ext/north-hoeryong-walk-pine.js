// Dark, narrow tiers show up beside the pale pillars in both
// photographs. Each tier hangs low between the upturned tips.
export function conifer(k,u,h,v,size,key){
  k.place(u,h,v,key*137);
  k.barrel(0,0,[[-.21,.243,0xb1a491],[.11,.201,0xe6e1d1],
    [1.06,.144,0x625042],[5.378,.103,0x534535],[7.156,.045]],8);
  const needle=[0x294634,0x2b453f,0x335141,0x405d48];
  for(let j=0;j<9;j++){
    const y=(2.27+j*.761)*size,r=(2.184-j*.189)*size;
    const count=j>=6?6:9;
    function edge(i,rad,dy){
      const t=i*Math.PI/count+.515*j;
      return [Math.cos(t)*rad,y+dy,Math.sin(t)*rad];
    }
    for(let i=0;i<count;i++){
      const jitter=Math.sin(i*8+j*119+key);
      const top=[0,y+(j===8?1.196:1.69),0],low=[0,y-.031,0];
      const a=edge(2*i,r*.693,-.353),b=edge(2*i+2,r*.693,-.353);
      const tip=edge(i*2+1,r*(1+jitter*.102),-.064+.281*jitter);
      const color=needle[(i+2*j+key)%4];
      k.face(tip,a,top,null,color,null,.65);k.face(b,tip,top,null,color,null,.862);
      k.face(a,tip,low,null,0x1b3029);k.face(tip,b,low,null,0x263e33);
    }
  }
}
