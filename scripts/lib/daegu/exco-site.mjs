// All plans use the original rotated EXCO grid in metres. +v is up the
// square towards the curved north hall, +u crosses the road to the east hall.
export const id='civic-daegu-exco';
const c=.869,s=.494,k=c*c+s*s,unit=Math.sqrt(k),yaw=Math.atan2(s,c);
export const worldPoint=(u,v)=>[c*u-s*v,-s*u-c*v];
export const localPoint=(x,z)=>worldPoint(x,z).map(n=>n/k);
const short=x=>+x.toFixed(6);
const plan=(u,v)=>worldPoint(u,v).map(short);
export const north=[18,40,51], east=[-77,-30,17,64];
export const gates=[
  ...north.map(v=>({u:-63.75,v,y:.34,width:7.6})),
  {u:-66.6,v:-30,y:1.04,width:10.4},
  ...east.map((v,i)=>({u:95.88,v,y:[1.1,.96,.42,-.44][i],width:8})),
];
export const forks=[10,21,32,43,54];
export const piers=Array.from({length:13},(_,i)=>-99+i*15.5);
export const drum=[-71.4,-91.6];

// Keep both wings and the building across the public road on the same
// datum. The two game terrain surfaces differ by as much as 1.5 m along
// the kerb. Keep the landings level and lower the outer edges below both.
export function aprons(){
  const out=[];
  function floor(x,X,z,Z,h,H,g){
    const p=(H-h)/(Z-z), delta=g*(x-X);
    const face=[[x,z,h+delta],[X,z,h],[X,Z,H],[x,Z,H+delta]];
    const [a,b]=worldPoint(g/k,p/k),[u,v]=worldPoint(X,z);
    out.push({face,walk:{pts:face.map(pt=>plan(pt[0],pt[1])),slope:[h,b,-v,a,-u].map(short)}});
  }
  function strip(x,landing,wall,g,rows){
    for(let i=1;i<rows.length;i++){
      const [z,h]=rows[i-1], [Z,H]=rows[i];
      floor(x,landing,z,Z,h,H,g);
      floor(landing,wall,z,Z,h,H,0);
    }
  }
  strip(-103,-84,-61.8,.054,[[.1,-.52],[12,.34],[60,.34],[75,-.77]]);
  strip(-103,-84,-55.2,.068,[[-70,-.86],[-54,1.04],[-14,1.04],[0,-.53]]);
  const rows=[[-100,-.43]];
  for(const {v,y} of gates.slice(4))rows.push([v-4.5,y],[v+4.5,y]);
  rows.push([86,-3.13]);
  strip(86.95,94.75,97.3,.19,rows);
  return out;
}

export function excoMeta(){
  // x and z rectangles are stored before the rotation. The code that
  // pushes a walker reads the same high and low faces as the camera.
  const rect=(u,U,v,V,h,low)=>[u*unit,U*unit,-V*unit,-v*unit,h,yaw,...(low==null?[]:[low])]
    .map((n,i)=>i<4?+n.toFixed(4):short(n));
  const polygon=(pts,h)=>({pts:pts.map(a=>plan(...a)),h});
  const [u,v]=drum;
  const coll=[
    rect(-62.71,37,3.75,95,35.4),
    polygon([[-55.25,3.84],[40.4,3.84],[40.4,-145.4],[-86.26,-146.4]],19.7),
    polygon(Array.from({length:24},(_,i)=>{
      const a=i*Math.PI/12;
      return [u+23.85*Math.cos(a),v+23.85*Math.sin(a)];
    }),21),
    rect(96.8,198,-101,89,18.7),
    rect(-77.9,-62.3,7.5,61.65,7.55,5.05),
    rect(-70.7,-59,-38,-22,6.77,5.29),
    rect(86.9,97.1,-103,92,19.51,17.2),
  ];
  for(const {u,v,y,width} of gates)
    coll.push(rect(u-.25,u<0?u<-65?-59:-62.32:97.06,v-width/2-.07,v+width/2+.07,y+4.14));
  for(const z of forks){
    const a=z+2.5;
    coll.push(rect(-72.04,-70.1,a-.47,a+.47,3.07));
    coll.push(rect(-75.1,-71.23,a-.47,a+.47,6.94,2.85));
  }
  for(const z of piers)coll.push(rect(88.47,89.53,z-.53,z+.53,18));
  return {id,r:235,far:false,near:2000,pre:340,ev:680,approxFacade:true,approxDims:true,
    emissiveNight:1,glb:'models/heroes/'+id+'.glb',ry:0,coll,viewColl:coll.map((_,i)=>i),
    walkSlope:true,plat:aprons().map(t=>t.walk)};
}

export function squareClear({lat,lon},O){
  return [[-86,49,20],[-86,14,20],[-86,-21,20],[-86,-56,20],[-99,-93,7]].map(([u,v,r])=>{
    const [x,z]=worldPoint(u,v);
    return [+(lat-z/O.kz).toFixed(7),+(lon+x/O.kx).toFixed(7),r,'대구 엑스코 광장 '+v];
  });
}
