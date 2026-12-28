// Station axes, metres. The square faces local -v. Rotate once for the shipped GLB.
export const id = 'station-city-jinju', degrees = -19.5;
export const plan = {
  centre: -13.25, front: -25, back: 8.2, porch: -28.5,
  jamb: [9.31,9.93],
  columns: [10.34, 15.64, 21.03, 26.4],
  beds: [11.46, 25.25, -30.46, -29.22],
  wings: [[-82.7, -44.9, -10.3, 5.9], [19.8, 57.2, -9.4, 6.7]],
  passage: [-18.95, -5.05, 8.2, 19.55],
  apron: [-41.2, 14.7, -33.6, -24.98],
  square: [-30.45, 3.95, -68, -33.6],
  floor: .067, slope: .05,
};
export const angle = -degrees * Math.PI / 180;
export const at = (u, v) => [Math.cos(angle) * u + Math.sin(angle) * v, Math.cos(angle) * v - Math.sin(angle) * u];
export const grade = v => plan.floor + plan.slope * Math.min(0, v - plan.square[3]);

const round=x=>+x.toFixed(5);
export function entry() {
  const coll=[];
  const wall=(a,b,v,t,h,low)=>{
    const rect=[a,b,v,t,h,angle].map(round);
    if(low!=null)rect.push(low);
    coll.push(rect);
  };
  const {centre,front,back,porch,columns,beds,passage,wings,square,apron,floor,slope}=plan;
  wall(-41,14.5,front-.24,back+.23,20.5);
  for(const [a,b,z,t] of wings)wall(a-.22,b+.22,z-.22,t+.22,12.8);
  wall(-44.9,-41,-7,4,6.24);
  wall(14.5,19.8,-7,4,6.24);
  // Keep the space below the sign, beams and eaves open to walkers.
  wall(-43.8,17.2,-31.25,13.25,11.9,10.15);
  wall(centre-27.54,centre+27.54,porch-.82,porch+.32,10.4,8.13);
  wall(centre-9.73,centre+9.73,-28.06,front,8.13,4.43);
  const column=(x,z,r,h)=>wall(x-r,x+r,z-r,z+r,h);
  for(const s of [-1,1]){
    for(const dx of columns)column(centre+s*dx,porch,.49,8.35);
    const [l,r,z,t]=beds;
    const x0=centre+(s<0?-r:l), x1=centre+(s<0?-l:r);
    wall(x0-.06,x1+.06,z-.04,t+.04,1.33);
    const [inner,outer]=plan.jamb;
    wall(centre+(s<0?-outer:inner),centre+(s<0?-inner:outer),-29.22,front,4.43);
  }
  const [a,b,z,t]=passage;
  wall(a-1.69,b+1.69,z,t+.65,8.92,3.77);
  wall(a+.22,b-.22,t-.81,t+.08,1.64);
  for(const x of [a,b])for(const v of [11.51,15.27,19])column(x,v,.46,4.14);
  for(const x of [-38,10])wall(x-1.29,x+1.29,8.64,10.48,1.39);
  const plate=([l,r,f,g],rate)=>({
    pts:[[l,f],[l,g],[r,g],[r,f]].map(([u,v])=>at(u,v).map(round)),
    slope:[floor-rate*square[3],rate*Math.cos(angle),0,rate*Math.sin(angle)].map(n=>+n.toFixed(8))
  });
  // A 2 cm overlap keeps the two walking rectangles continuous at the join.
  return {coll,viewColl:coll.map((_,i)=>i),plat:[plate(apron,0),plate([...square.slice(0,3),square[3]+.02],slope)],
    walkSlope:true,groundOffset:[...at(centre,-20).map(round),0]};
}

export function terraces(){
  // The same 10 m reference sample at (100580,268000) is available on
  // both tiles. Its centreline rise rounds to zero at the shared corner.
  const X=100599.437669,Z=268033.01;
  const c=Math.cos(angle),s=Math.sin(angle);
  const pads=[];
  // Each row contains precisely the supports of the grade and apron,
  // including the diagonal half-cells of sampleTri. Repeat the two halo
  // rows either side of the edge (shared heights, no second altitude).
  const supports=[[0,1],[-3,1],[-4,1],[-4,3],[-3,3],[-3,2],[-4,1],[-3,0]];
  // The country elevation has a steep crossfall from wing to wing. Only
  // when those samples are present, feather the outer banks into the site.
  // Each strip is [grid z, first grid x, ...rises in dm from the seam].
  const banks=[
    [-5,-4,-56,-47],
    [-4,-5,-60,-49,-34,-29,-26],
    [-3,-5,-52,-39], [-2,-6,-54,-40],
    [-1,-6,-47,-32], [-1,4,16,27,37,37],
    [0,-6,-42,-32,-22], [0,4,20,22,22,24,41],
    [1,-6,-36,-24,-12], [1,3,2,6,12,17,22,43],
    [2,-6,-31,-20], [2,2,2,2,4,10,15,21,43],
    [3,-7,-50,-30,-12,-6], [3,1,2,2,2,2,8,28,43],
    [4,-7,-38,-20,-14,-8,-2,2,2,2,2,2,2,18],
    [5,-7,-45,-23,-16,-10,-4,1,2,2,2],
    [6,-7,-42,-23,-18,-13,-7,-1], [7,-5,-21]
  ];
  for(const tz of [267,268]){
    const row=tz===267?102:2, q=60+105*row, cells=[], shoulder=[];
    const inside=dz=>row+dz>=0&&row+dz<=104;
    for(const [j,[a,b]] of supports.entries()){
      const dz=j-4;
      if(!inside(dz))continue;
      for(let dx=a;dx<=b;dx++){
        const x=100580+10*dx-X, z=268000+10*dz-Z;
        const level=.2+grade(z*c+x*s)-plan.floor;
        if(dx||dz)cells.push([dx+105*dz,Math.round(level*10)||0]);
      }
    }
    // The adjacent graded sample is also on the common edge. Read it
    // after the core pad to keep both references identical on both tiles.
    const ref=cells.find(([k])=>k===-1)[1];
    for(const [z,x,...strip] of banks)if(inside(z)){
      strip.forEach((h,i)=>shoulder.push([x+i+1+105*z,h-ref]));
    }
    pads.push([100,tz,q,cells,0,[],[],null],[100,tz,q-1,shoulder,1,[],[],null]);
  }
  return pads;
}
