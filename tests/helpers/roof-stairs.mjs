import assert from 'node:assert/strict';
import {Vector3} from 'three';

// Use the same foot probe, cylinder and maximum frame interval as
// walking.js. A correct top surface alone does not make stairs climbable.
export function checkRoofStairs({point,coll,close,ray,h},[x,z],[dx,dz],roof){
  const n=2*Math.ceil(((h-roof)/.165-1)/2),span=n*.375;
  const at=(s,t,y)=>point(x+s*dx-t*dz,z+s*dz+t*dx,y);
  const down=new Vector3(0,-1,0);
  const top=(s,t,y)=>{
    const p=at(s,t,y);
    close(coll.roofAt(p.x,p.z,Infinity),p.y);
    close(ray(at(s,t,h+2),down).y,p.y,.018);
  };
  // At city coordinates the two rotated edges can round to opposite
  // sides of a foot probe. Test the centre and both sides of the joint.
  for(const side of [-1,-.8,-.25,0,.25,.8,1]){
    for(const offset of [-.001,-.0004,-.0001,0,.0001,.0004,.001]){
      const p=at(offset,side,h);
      const y=coll.roofAt(p.x,p.z,p.y-.165);
      assert.ok(y>=p.y-.166 && y<=p.y+.002,'no support at the stair landing');
    }
  }
  top(-.04,0,h);
  top(.04,0,h-(h-roof)/(n+1));
  top(span+.35,0,roof);
  for(let i=0;i<n;i++){
    const s=(i+.5)*.375,y=h-(i+1)*(h-roof)/(n+1);
    top(s,0,y);
    if(i%2===0)for(const side of [-1,1]){
      top(s,side*1.36,Math.min(h-.034,y+1));
      const p=at(s,side*.98,y);
      if(i>=4)assert.ok(coll.push(p,.35,p.y+.5),'missing stair guard');
    }
  }
  for(const fps of [20,30,60,90,120])for(const speed of [1.4,5])for(const dir of [1,-1]){
    const dt=1/fps,step=speed*dt,length=span+1.218;
    const frames=Math.ceil(length/step);
    let y=at(0,0,dir>0?h:roof).y,vy=0;
    for(let i=1;i<=frames+Math.ceil(.3*fps);i++){
      const along=Math.min(i*step,length)-.609;
      const p=at(dir>0?along:span-along,dir*.62,0);
      assert.ok(!coll.push(p,.35,y+.5),'blocked stair at '+along);
      const ground=coll.roofAt(p.x,p.z,y);
      vy-=20*dt;
      y+=vy*dt;
      assert.ok(y-ground<=.3,'fall on stair at '+along);
      if(y<=ground){y=ground;vy=0;}
    }
    close(y,at(0,0,dir>0?roof:h).y);
  }
}
