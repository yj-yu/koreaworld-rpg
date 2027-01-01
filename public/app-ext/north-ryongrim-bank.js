// Low scrub and stones visible from the Jangja. Keep the opening at
// the end of the path and let the stems follow the fall of the bank.
const foliage=[
  [0x2e462c,0x3f5837,0x5e7034,0x727f3f],
  [0x27432e,0x395239,0x40613e,0x5b7843],
  [0x3a4d2b,0x4a5d37,0x607937,0x829043],
];
const stone=[0x776e63,0x8d8472,0x928d7d,0xada293];
export function bank(m,read){
  let value=751;
  function pick(){
    value=(value*48271)%2147483647;
    return value/2147483647;
  }
  function crown(x,z,r,h,col){
    const a=pick()*6.28,n=5,ring=[];
    for(let j=0;j<n;j++){
      const angle=a+j*6.283185/n,t=r*(.81+pick()*.34);
      const u=x+t*Math.cos(angle),v=z+t*.74*Math.sin(angle),y=read(u,v);
      ring.push([[u,y-.145,v],[u,y+h*(.32+pick()*.49),v]]);
    }
    const tip=[x+r*(pick()-.5)*.58,read(x,z)+h,z-r*.053];
    for(let j=0;j<n;j++){
      const [a,b]=ring[j],[d,c]=ring[(j+1)%n];
      m.face([a,b,c,d],col[pick()<.67?0:1],true);
      m.face([b,tip,c],col[pick()<.4?2:3],true);
      if(col!==stone&&j%2===0){
        // A second, smaller shoot gives the cap a broken silhouette.
        const [u,y,v]=b,s=pick()*.31+.22;
        const p=[u+.28*(u-x),y+s,v+.28*(v-z)];
        const q=[u+(c[0]-u)*.536,y+.153,v+(c[2]-v)*.536];
        m.face([a,p,q],col[1],true);
        m.face([q,p,tip],col[2],true);
      }
    }
  }
  for(let i=0;i<55;i++){
    const u=-30.2+1.73*i;
    if(u>28&&u<36)continue;
    const v=11.94+1.57*Math.sin(i*.38)+pick()*1.43;
    const r=1.194+pick()*.811;
    const k=(Math.floor(i/5)+Math.floor(pick()*2))%3;
    crown(u,v,r,.996+pick()*.633,foliage[k]);
    if(i%4)crown(u+.73,v-1.023,r*.762,.623+pick()*.531,foliage[(k+1)%3]);
    if(i%3!==0)crown(u-.683,v+1.571,r*.96,.575+pick()*.689,foliage[k]);
    if(i%4===1)crown(u+.147,v-2.267,.357+pick()*.52,.162+pick()*.16,stone);
    for(let j=0;j<7;j++){
      const x=u+pick()*1.627-.834,z=v-pick()*2.1;
      const y=read(x,z),w=.105+pick()*.274,h=.31+pick()*.61,s=.92*pick()-.46;
      const tip=[x+s,y+h,z+.143];
      m.face([[x-w,y-.139,z],[x+w,y-.133,z],tip],foliage[k][2],true);
      m.face([[x+w,y-.133,z],[x,y-.132,z-.36],tip],foliage[k][1],true);
    }
  }
}
