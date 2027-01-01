// Outline in the local axes of each block. Positive z is south.
// Each row describes a walkable setback, not a second building.
export function dogokPlans({wing,h,floors,phase}){
  if(phase===1){
    const office=wing==='D';
    const [u,v,a,b]=office?[22.24,22.19,20.06,20.42]:[22.87,19.14,20.13,16.49];
    const recess=wing==='A'?[]:[[-4.71,-v],[-4.71,office?-18.79:-18.1],
      [4.71,office?-18.79:-18.1],[4.71,-v]];
    const plan=[[-a,-v],...recess,[a,-v],[a,-b-.98],[u-.98,-b-.98],[u-.98,-b],[u,-b],
      [u,b],[u-.98,b],[u-.98,b+.98],[a,b+.98],[a,v],[-a,v],[-a,b+.98],[-u+.98,b+.98],
      [-u+.98,b],[-u,b],[-u,-b],[-u+.98,-b],[-u+.98,-b-.98],[-a,-b-.98]];
    const base=office?10.84:10.16;
    const upper=[[-14.41,-13.43],[-9.42,-13.43],[-9.42,-14.68],[9.42,-14.68],
      [9.42,-13.43],[14.41,-13.43],[14.41,-9.02],[16.61,-9.02],[16.61,9.02],
      [14.41,9.02],[14.41,13.43],[9.42,13.43],[9.42,15.21],[-9.42,15.21],
      [-9.42,13.43],[-14.41,13.43],[-14.41,9.02],[-16.61,9.02],[-16.61,-9.02],[-14.41,-9.02]];
    const roof=h-(office?9.42:6.33);
    const cut=office?0:wing==='B'?6:5;
    const band=wing==='B'?30:office?19:27;
    const top=+(roof-(roof-base)*cut/(floors-3)).toFixed(2);
    const tiers=[{plan,low:base,high:top,rows:floors-3-cut,band:band-3}];
    const far=[[-u,u,-v,v,base,top,0xab9f98]];
    if(!office){
      tiers.push({plan:upper,low:top,high:roof,rows:cut});
      far.push([-16.3,16.3,-13.68,13.68,top,roof,0xb4aaa1]);
    }
    return {tiers,far,roof,base};
  }

  // Two square wings connected on the diagonal. The circular corner
  // on F is a low podium whose footprint is read from the street file.
  const base=wing==='E'?10.75:16.84;
  const north=wing==='E'?-30.43:-31.12;
  const belt=[[-28.98,north],[-7.4,north],[-7.4,-29.29],[.36,-29.29],
    [.36,-27.36],[1.27,-27.36],[1.27,-7.97],[9.01,-.67],[27.83,-.67],[27.83,.34],
    [31.06,.34],[31.06,29.52],[27.93,29.52],[27.93,30.46],[.52,30.46],[.52,29.36],
    [-.48,29.36],[-.48,28.23],[-1.43,28.23],[-1.43,9.36],[-8.91,1.51],
    [-27.91,1.51],[-27.91,.48],[-30.97,.48],[-30.97,-19.23],[-29.86,-19.23],
    [-29.86,-27.28],[-28.98,-27.28]];
  const second=[[-22.83,-26.94],[-5.36,-26.94],[.56,-20.35],[.56,-8.29],
    [9.07,.36],[21.12,.36],[27.55,6.85],[27.55,22.1],[21.9,27.54],
    [5.88,27.54],[-.36,21.47],[-.36,8.61],[-8.55,.42],[-20.33,.42],
    [-27.51,-6.96],[-27.51,-21.68]];
  const crown=[[-14.06,-20.68],[1.41,-20.68],[1.41,-7.43],[7.21,-1.52],
    [20.75,-1.52],[20.75,14.18],[14.19,20.72],[-1.37,20.72],
    [-1.37,7.42],[-7.37,1.41],[-20.73,1.41],[-20.73,-14.04]];
  const roof=h-6.62;
  const tiers=[
    {plan:belt,low:base,high:146.96,rows:wing==='E'?40:38,band:25},
    {plan:second,low:146.96,high:168.84,rows:7},
    {plan:crown,low:168.84,high:roof,rows:5},
  ];
  const far=[];
  for(const [w,a,b] of [[30.69,base,146.96],[26.99,146.96,168.84],[20.62,168.84,roof]]){
    far.push([-w,1,-w,1,a,b,0xd0c5ac],[-1,w,-1,w,a,b,0xc5bfae]);
  }
  return {tiers,far,roof,base};
}
