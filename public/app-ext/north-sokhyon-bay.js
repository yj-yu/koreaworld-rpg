// The concrete ends inside the circuit. Leave the generated
// carriageway, its two kerbs and the bridge approach in place.
export function apron(k,ground){
  const edge=(z)=>[-7.89+z*.581,10.49-z*.108];
  const pt=(x,z,h=.022)=>[x,ground(x,z)+h,z];
  const line=(a,z,b,r,color,h=.022)=>{
    k.face(pt(a,z,h),pt(a,r,h),pt(b,r,h),pt(b,z,h),color);
  };
  let seed=217;
  const rand=()=>((seed=Math.imul(1664525,seed)+1013904223)>>>0)/4294967296;
  // Cast in slabs, with a strip of slightly darker concrete at the stop.
  const palette=[0x878682,0x8b8984,0x888988,0x878882,0x8b8882];
  const spans=[[-6.873,-5.879],[-5.879,-4.227],[-4.227,-2.541],[-2.541,-.82],[-.82,.428],[.428,1.653],[1.653,2.936]];
  for(const [i,[a,b]] of spans.entries()){
    const [u,v]=edge(a),[U,V]=edge(b),n=12;
    for(let j=0;j<n;j++){
      const l=u+(v-u)*j/n,r=u+(v-u)*(j+1)/n;
      const L=U+(V-U)*j/n,R=U+(V-U)*(j+1)/n;
      k.face(pt(l,a),pt(L,b),pt(R,b),pt(r,a),i>4?0xa6a49a:palette[Math.floor(rand()*5)]);
      if(j&&i%2===0)k.face(pt(l,a,.033),pt(L,b,.033),pt(L+.029,b,.033),pt(l+.029,a,.033),0x767570);
    }
    if(i===3||i===5)line(u,b-.026,v,b,0x777775,.033);
  }
  // Two worn lanes converge under the axles. Small scuffs break up
  // the outside edge where the front wheels turn in.
  for(const d of [-1,1]){
    for(let i=0;i<18;i++){
      const x=-8.653+i*1.058,z=-3.934+.997*d;
      line(x,z-.135,x+1.051,z+.124,i%3?0x797975:0x7e7c78,.039);
      for(let j=0;j<2;j++){
        const a=x+rand()*.71,r=z+(j===0?-.117:.108);
        line(a,r,a+.113+.343*rand(),r+.046,0x727270,.042);
      }
    }
    for(let i=0;i<7;i++){
      const x=.817+1.467*i,z=d<0?-5.859:-2.041;
      line(x,z,x+1.124,z+.094,i===3?0xb7b6ac:0xd6d3bf,.04);
      for(let j=0;j<3;j++){
        const a=x+.847*rand(),h=z+.055*rand();
        line(a,h,a+.224*rand()+.026,h+.048,0x898881,.052);
      }
    }
  }
  for(let i=0;i<44;i++){
    const x=-5.813+16.18*rand(),z=-6.458+8.723*rand();
    const d=.037+.122*rand();
    const p=pt(x-d,z,.044),q=pt(x+d,z,.048),shade=i%3?0x939189:0x737573;
    k.face(p,pt(x,z+d*.567,.045),q,null,shade);
    k.face(p,q,pt(x+d*.247,z-d*.221,.045),null,shade);
  }
}
