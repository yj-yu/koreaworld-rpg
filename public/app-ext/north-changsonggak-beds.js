// Narrow planted strips by the front steps and the ends of the lane.
// Let the low kerbs and soil stay visible under the winter branches.
const beds=[
  [-23.28,17.174,-10.04,20.164],[10.212,20.692,23.145,23.513],
  [-8.287,29.136,-2.347,32.661],[2.894,59.247,5.938,61.724],
  [12.434,59.784,18.182,62.118],[12.049,45.063,13.307,56.917],
  [-24.13,39.706,-8.153,41.006],[-3.992,39.631,3.418,41.013]
];
function kerb(k,land,a,b,c,d){
  const n=Math.ceil(Math.hypot(a-c,b-d)/1.825);
  const pt=(j,h)=>{
    const x=a+(c-a)*j/n,z=b+(d-b)*j/n;
    return [x,land(x,z)+h,z];
  };
  for(let i=0;i<n;i++){
    k.face(pt(i,-.021),pt(i+1,-.021),pt(i+1,.089),pt(i,.089),i%3?0xb5ad99:0x968e81);
  }
}
export function* borders(k,land,rand){
  const row=[];
  for(const [l,b,r,t]of beds){
    kerb(k,land,l,b,l,t);kerb(k,land,l,t,r,t);
    kerb(k,land,r,t,r,b);kerb(k,land,r,b,l,b);
    const n=Math.ceil((r-l)/2),m=Math.ceil((t-b)/2);
    function p(i,j){
      const x=l+(r-l)*i/n,z=b+(t-b)*j/m;
      return [x,land(x,z)+.067,z];
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      k.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),0x756648);
    }
    const wide=r-l>t-b,length=wide?r-l:t-b;
    for(let i=.33;i<length-.062;i+=.58+rand()*.149){
      const x=wide?l+i:l+.406,z=wide?t-.363:b+i;
      row.push([x,land(x,z)+.294,z,.629+rand()*.224,rand()*2]);
    }
    yield;
  }
  return row;
}
export function* cover(k,land){
  for(const [l,b,r,t]of beds){
    const n=Math.ceil((r-l)/1.343),m=Math.ceil((t-b)/1.35);
    function p(i,j){
      const x=l+(r-l)*i/n,z=b+(t-b)*j/m;
      return [x,land(x,z)+.086,z];
    }
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      k.face(p(i,j),p(i,j+1),p(i+1,j+1),p(i+1,j),(i+j)%7?0xf7f3ce:0xf0eec9);
    }
    yield;
  }
}
