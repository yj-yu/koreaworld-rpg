// Mansu Bridge. Local X runs along w4915486. The heights are samples
// of the actual road deck at 4.1 m intervals relative to 7.50 m, in mm.
// The road remains the walking surface. Do not level the river beneath.
const grade=[-174,77,328,577,825,1071,1314,1552,1787,2015,2237,2452,2661,2865,3063,3258,
  3452,3297,3144,2986,2822,2651,2471,2283,2085,1878,1663,1441,1211,977,739,498,255];
const level=(x,side)=>{
  const d=x/4.1+16,i=Math.max(0,Math.min(31,Math.floor(d)));
  // Flare the footway up to the raised city kerbs on the banks.
  const lip=x<0?(side<0?.193:.028):(side<0?.107:.187);
  return (grade[i]+(grade[i+1]-grade[i])*(d-i))*.001+lip*Math.max(0,Math.abs(d-16)-15);
};
const blue=0x347baa,trim=0x67a2c1,iron=0xebece2,concrete=0xaba99f;
const paving=[[.01,.135],[.99,.135],[.99,.99],[.01,.99]];
const glass=[[.08,.02],[.92,.02],[.92,.064],[.08,.064]];

function balusters(m,x,z){
  const step=2.05/12;
  // The painted rings in the 2019 photograph are open to the river.
  // Use two crossed strips for the picket so it also reads along the deck.
  for(let n=0;n<12;n++){
    const u=x+step*(n+.5),y=level(u,Math.sign(z));
    const bar=(a,b)=>m.face([u-a,y+.17,z-b],[u+a,y+.17,z+b],
      [u+a,y+1.13,z+b],[u-a,y+1.13,z-b],iron);
    bar(.014,0);bar(0,.014);
    const dot=(i,r)=>[u+Math.cos(i*Math.PI/4)*r,y+.943+Math.sin(i*Math.PI/4)*r,z+.02];
    for(let i=0;i<8;i++)m.face(dot(i,.075),dot(i+1,.075),dot(i+1,.051),dot(i,.051),iron);
  }
}

function light(m,x,side){
  // Sleeves mounted over the same four pairs of overhead wire supports.
  const z=side*10.56,y=level(x,side);
  m.rect(x,z,.25,.25,y+7.12,y-.12);
  m.disc(x,z,.18,y+.03,y+.16,0x527889,8);
  m.disc(x,z,.15,y+.16,y+.68,blue,8);
  m.disc(x,z,.16,y+.68,y+.76,trim,8);
  m.disc(x,z,.096,y+6.72,y+8.15,0xe8e6dc,8);
  m.disc(x,z,.126,y+7.12,y+7.28,blue,8);
  for(const dir of [-1,1]){
    const a=side*dir,d=dir>0?1.6:2.68,t=y+(dir>0?8.52:8.88);
    const b=z+d*a;
    m.beam([x,y+7.72,z],[x,t,z+(d-.43)*a],.093,iron,6);
    m.beam([x,y+7.28,z],[x,t-.18,z+(d-.43)*a*.79],.05,trim);
    m.beam([x,t,z+(d-.46)*a],[x,t,b],.093,iron,6);
    m.box(x,b,.37,.78,t-.09,t+.08,0x697e87);
    m.box(x,b,.29,.62,t+.08,t+.138,0x879398);
    m.face([x-.15,t-.1,b+.32],[x+.15,t-.1,b+.32],
      [x+.15,t-.1,b-.32],[x-.15,t-.1,b-.32],0xffffff,12,glass);
  }
}

export function mansuBridge(m){
  for(const side of [-1,1]){
    const z=14.27*side;
    for(let i=0;i<32;i++){
      const x=4.1*(i-16),u=x+4.1;
      const l=level(x,side),r=level(u,side);
      const deck=(v,h,w,t,c,tex,uv)=>m.face([x,l+h,v*side],[u,r+h,v*side],
        [u,r+t,w*side],[x,l+t,w*side],c,tex,uv);
      deck(10.15,-.07,10.15,.076,0xd3cec1);
      deck(10.15,.076,10.39,.075,0xc5c4b9);
      deck(10.39,.075,14.52,.065,0xffffff,12,paving);
      deck(14.52,.065,14.52,-.53,concrete);
      deck(14.52,-.53,14.16,-.74,0x817f77);
      deck(14.16,-.74,12.46,-.74,0x595b59);
      deck(14.52,-.23,14.55,-.35,0x737d83);
      for(const [v,h,w,c] of [[14.27,.195,.07,blue],[14.27,1.14,.096,blue],[14.27,1.187,.05,trim]]){
        if(!m.near && h!==1.14)continue;
        m.beam([x,l+h,side*v],[u,r+h,side*v],w,c);
      }
      m.rect((x+u)*.5,z,4.11,.115,Math.max(l,r)+1.19,Math.min(l,r)-.19);
      if(m.near){
        deck(10.63,.087,10.74,.087,0xededdd);
        deck(14.09,.086,14.43,.086,0x959995);
        for(const a of [x,x+2.05]){
          balusters(m,a,z);
          const y=level(a,side);
          m.box(a,z,.092,.092,y+.06,y+1.18,blue);
          m.box(a,z,.154,.16,y+.05,y+.162,trim);
          m.box(a,z,.121,.12,y+1.17,y+1.22,0x417e99);
        }
      }else m.box(x,z,.114,.12,l+.05,l+1.19,blue);
    }
    for(const x of [-65.6,65.6]){
      const y=level(x,side);
      m.box(x,z,.42,.48,y-.42,y+.8,concrete);
      m.box(x,z,.52,.52,y+.8,y+.91,0x737e81);
      m.box(x,z,.42,.44,y+.91,y+1.19,blue);
      m.rect(x,z,.44,.48,y+1.2,y-.45);
    }
    if(m.near)for(const x of [-48,-16,16,48])light(m,x,side);
  }
  // The deck shell comes from the road worker. Only add the crossheads
  // and rounded concrete shafts over the water, clear of both towpaths.
  for(const x of [-25.2,0,25.2]){
    const h=level(x);
    m.box(x,0,2.32,26.76,h-1.87,h-.63,0x96978f);
    m.box(x,0,2.52,26.97,h-1.59,h-1.32,0x808480);
    for(const z of [-11.4,-3.8,3.8,11.4]){
      m.disc(x,z,.94,-4.45,h-1.78,concrete,12);
      m.disc(x,z,1.04,-4.48,-2.27,0x666f6b,12);
      m.ring(x,z,.932,.932,h-2.48,1.28,1.32,h-1.74,0x989a90,12);
      m.rect(x,z,1.78,1.78,h-1.45);
    }
  }
}
