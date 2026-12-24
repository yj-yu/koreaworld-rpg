// Ground, flags and posts before a finely detailed public building.
const {floor,round,min,max}=Math;

// k: civicKit, G(x,z): height of the ground above the foot of the model.
export function civicYard(k,G) {
  const {uv,face,drum}=k;
  // Paving that follows the ground, on a grid of a third of the 10 m elevation grid. ring in model metres.
  function paving(ring,name,lift=.05) {
    const inside=(a,b)=>{let hit=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [c,d]=ring[i],[e,f]=ring[j];if((d>b)!==(f>b)&&a<(e-c)*(b-d)/(f-d)+c)hit=!hit;}return hit;};
    const step=10/3, r3=v=>round(v*1e3)/1e3, at=(x,z)=>[x,G(x,z)+lift,z], xs=ring.map(p=>p[0]), zs=ring.map(p=>p[1]), c=uv(name,0,.55,.55,0);
    for(let i=floor(min(...xs)/10)*3;i*step<max(...xs);i++)for(let j=floor(min(...zs)/10)*3;j*step<max(...zs);j++) {
      const x=r3(i*step),z=r3(j*step),X=r3((i+1)*step),Z=r3((j+1)*step);
      if(![[x,z],[X,z],[x,Z],[X,Z]].every(p=>inside(...p)))continue;
      const p=at(x,z),q=at(X,z),r=at(x,Z),s=at(X,Z);
      face([p,r,q],[c[1],c[0],c[2]]); face([q,r,s],[c[2],c[0],c[3]]);
    }
  }
  function flag([x,z],name,tall=9,pole='trim') {
    const y=G(x,z), Y=y+tall-1.5, f=[[0,0],[.55,.16],[1.1,-.04],[1.6,.12]], c=uv(name);
    drum(x,z,y-.2,y+tall,.06,.04,pole,'',6); drum(x,z,y-.2,y+.4,.25,.2,pole,pole,8);
    for(let q=0;q<3;q++) {
      const [a,b]=[f[q],f[q+1]], v=[[x+a[0],Y,z+a[1]],[x+a[0],Y+1.1,z+a[1]],[x+b[0],Y+1.05,z+b[1]],[x+b[0],Y-.05,z+b[1]]];
      face(v,c); face([...v].reverse(),c);
    }
  }
  return {paving,flag};
}
