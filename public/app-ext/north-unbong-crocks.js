const shades=[
  [0x654137,0x76483b,0x532f2a],
  [0x4f3b35,0x604842,0x3b2d29],
  [0x7a5343,0x8c624f,0x5f3f35]
];

// Keep the raised coils and flared mouths visible in silhouette.
// The inverted bowl and two flat stones break the line of the lids.
function store(k,x,z,h,r,j){
  const [c,d,b]=shades[j%3];
  const glaze=[[0,.646,b],[.056,.659,c],[.23,.871,c],[.49,1,d],
    [.507,1.011,b],[.529,1,c],[.69,.968,d],[.709,.975,b],[.728,.962,c],
    [.821,.896,d],[.914,.718,c],[.938,.675,b],[.972,.741,d],[1,.733,b],[1,.628]];
  k.barrel(x,z,glaze.map(([y,w,col])=>[h*y,w*r,col]),16);
  const lid=j===1?0x77726c:b;
  k.barrel(x,z,[[h-.009,r*.844,lid],[h+.024,r*.876,j===1?0x948976:c],
    [h+.042,r*.731,lid],[h+.081,r*.386,lid],[h+.098,r*.33]],14);
  if(j===3)return;
  if(j===2){
    k.barrel(x,z,[[h+.098,.123,0xac946c],[h+.139,.111,0xd0b587],[h+.193,.059]],10);
    return;
  }
  k.barrel(x,z,[[h+.097,.078,0x746d63],[h+.137,.102,0x908679],[h+.173,.076]],7);
}
export function* crocks(k,{ground,block}){
  const x=-8.106,z=8.132,w=3.177,d=1.112;
  const y=ground(x,z)+.251;
  k.place(x,y,z,0);
  for(let j=0;j<7;j++){
    const u=(j-3)*.451;
    k.box(u,-.225,0,.445,.419,d-.078,j%3?0x8f8371:0xa8957b);
    k.box(u,-.019,0,.451,.038,d,j%2?0xbeb09c:0xcabca4);
  }
  for(const [j,p]of [[-1.162,-.064,.73,.302],[-.343,.039,.937,.397],
    [.446,-.047,.821,.344],[1.17,.027,.621,.274]].entries()){
    store(k,...p,j);
    yield;
  }
  block(x,z,w,d,y+1.107);
  k.place(0,0,0,0);
}
