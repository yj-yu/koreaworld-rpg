// Shared only by northern harbour views. Coordinates are local to the vessel or wharf.
const {sin,cos,hypot,PI}=Math;
const chalk=0xfffdf1,orange=0xe45a28,black=0x182332,tar=0x2b3033;

// Square section in a plane normal to the segment, including vertical
// stays. Most ends are under another member, a pad or the waterline.
export function rod(kit,[x,y,z],[u,v,w],r,col){
  const a=u-x,b=v-y,c=w-z,n=hypot(a,b,c),h=hypot(a,c);
  const q=h?-c*r/h:r,s=h?a*r/h:0;
  const dx=s*b/n,dy=(q*c-s*a)/n,dz=-q*b/n;
  const p=(i,j,k)=>[x+i*a+j*q+k*dx,y+i*b+k*dy,z+i*c+j*s+k*dz];
  for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]])
    kit.face(p(0,i,j),p(1,i,j),p(1,j,-i),p(0,j,-i),col,null,.84);
}

// Vertical rings. The same profile makes dark rubber fenders and the
// four pale bands around the orange life buoys.
export function ring(kit,x,y,z,r,thick,buoy=false,front=false){
  const n=buoy?16:12,m=5;
  function pt(i,j){
    const a=i*2*PI/n,b=j*2*PI/m,q=r+thick*cos(b);
    if(front)return [x+thick*sin(b),y+q*sin(a),z+q*cos(a)];
    return [x+q*cos(a),y+q*sin(a),z+thick*sin(b)];
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    kit.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),
      buoy?i%4===0?chalk:orange:j===2?black:tar,null,.826);
}
