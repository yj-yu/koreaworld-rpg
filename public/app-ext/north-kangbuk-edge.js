// Each segment can step down separately. Leave both cross lanes clear.
const fence=[
  [-2.72,2.19,.187,5.16,1.39], [19.47,2.19,.187,5.16,1.39],
  [-2.72,11.13,.187,4.77,.961], [19.47,11.13,.187,4.77,.961],
  [8.375,13.43,22.003,.187,.794]
];
// The outer six lots have clear lanes on both sides. A shorter
// frontage preserves the eastern pavements. The upper cross street
// runs right up to three houses, which have no front wall.
export function boundary(id,build){
  if(id<6)for(const row of fence)build(...row);
  else if(id!==11&&id!==14&&id!==17)build(8.61,13.43,10.84,.187,.794);
}
export function plot(m,p,ground,near,body){
  const {x,y,z,c,s}=p;
  const level=(u,v)=>ground(x+u*c-v*s,z+u*s+v*c)-y;
  const white=0xf4ead5;
  boundary(p.id,(u,v,w,d,top)=>{
    m.block(u,-2.06,v,w,2.06+top-.633,d,0xd7caaa);
    m.block(u,top-.113,v,w+.064,.113,d+.064,white);
    const n=Math.round(Math.max(w,d)/2.424);
    for(let j=0;j<=n;j++){
      const a=j/n-.5;
      const x=u+(w>d?w*a:0),z=v+(d>w?d*a:0);
      const support=(x1,z1,x2,z2)=>m.face([[x1,top-.648,z1],[x2,top-.648,z2],
        [x2,top-.101,z2],[x1,top-.101,z1]],white);
      if(w>d){
        support(x-.091,z+.066,x+.091,z+.066);
        support(x+.091,z-.066,x-.091,z-.066);
      }else{
        support(x+.066,z+.091,x+.066,z-.091);
        support(x-.066,z-.091,x-.066,z+.091);
      }
    }
    if(near)m.hit(u,v,w+.035,d+.035,top);
  });
  for(const l of [0,14.97]){
    // On the uphill bend two left entrances meet the existing
    // pavement. Recess the steps within the porch and omit the post.
    const recessed=!l&&(p.id===8||p.id===12);
    const u=recessed?1.099:l+.89;
    const width=recessed?1.302:1.516;
    const bottom=level(u,6.85)+(recessed ? .217 : 0);
    const count=Math.min(7,Math.max(1,Math.ceil(-bottom/.172)));
    const rise=Math.max(.096,-bottom/count);
    const edge=l?16.61:p.id<6 ? .14 : .354;
    // Recessed entry, with a slightly wider top step and low risers.
    for(let j=0;j<count;j++){
      const d=j===0 ? .576 : .286,a=j===0?6.194:6.77+.286*(j-1);
      const h=-rise*j,v=a+d*.5;
      m.block(u,h-.35,v,1.833,.35,d,j?0xb2a89a:0xc7b9a7,true);
      if(near)m.hit(u,v,width,d,h);
    }
    if(!recessed)m.block(edge,-1.57,7.91,.286,4.55,.291,white);
    if(near){
      if(!recessed)m.hit(edge,7.91,.286,.291,2.98);
      // Follow the pitched eaves above the entrance landing.
      m.hit(l+.89,7.2,1.78,1.94,3.04+4.075*.505,2.66);
      body[body.length-1].ridge=[x+l*c-4.075*s,z+l*s+4.075*c,
        x+(l+1.78)*c-4.075*s,z+(l+1.78)*s+4.075*c,4.075*.505,4.075,0];
    }
  }
}
