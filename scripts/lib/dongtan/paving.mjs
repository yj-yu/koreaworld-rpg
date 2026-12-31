// The sloping stone paving follows the same survey in both streaming
// modes. Distances in metres from each pair of towers. The character
// and pedestrians read the live ground plus the thickness of the stone.
import { quadH } from '../../../src/chunk-base.js';
import { ash, metal, stone, bronze } from './glass.mjs';

const rise=.044;
// A bevel falls from 44 mm above grade to 22 mm below it. The walk
// boundary sits at half the visible height, a third of the way out.
// The same rounding is used by the upper face and the start of the bevel.
function kerb(b,top,foot) {
  const pts=[];
  for (let i=0;i<top.length;i++) {
    const j=(i+1)%top.length;
    b.pushQuad(0,foot[i],top[i],top[j],foot[j],ash);
    const at=k=>+((2*top[i][k]+foot[i][k])/3).toFixed(3);
    pts.push([at(0),at(2)]);
  }
  return {pts,d:rise};
}

function court(L) {
  const { b,d }=L;
  // Ground heights at z = 40210 to 40260. Here the grade only
  // varies east to west, changing at 8030 and 8040 on the 10 m grid.
  const level=x=>Math.min(60.2,59.9+.01*x,59.7+.02*x)-60.04+rise;
  const p=(x,z,off=0)=>[x,level(x)+off,z];
  const west=[-15,113], east=[53,119];
  // Keep an eleven metre apron in front of the south-facing shop wall.
  const front=x=>[x,+(87.9+11+(x-17.1)*9.7/49.3).toFixed(2)];
  const outline=[west,[-6,98],front(10),front(20),front(30),front(42),east,
    [53,137],[42,148],[30,148],[20,148],[10,148],[-6,148],[-15,135]];
  // Stone beds stop at a narrow bronze expansion joint.
  const tone=0xaea697, trim=0xaf8468;
  const lower=[...outline].reverse();
  for(let i=0;i<6;i++) {
    const [x,z]=outline[i],[u,w]=outline[i+1];
    const a=lower[i][1], c=lower[i+1][1];
    const patch=(j,step,h)=>p(j?u:x,(j?w:z)*(1-step)+(j?c:a)*step,h);
    const band=(mesh,f,t,h,color)=>mesh.pushQuad(0,patch(0,f,h),patch(0,t,h),
      patch(1,t,h),patch(1,f,h),color);
    band(b,0,1,0,i===0||i===4 ? 0xbab4a8 : tone);
    for(let j=1;j<10;j++) {
      const f=.024+j*.094;
      band(d,f,f+.002,.009,j%5 ? 0x867b6e : bronze);
    }
    for(let s=.25;s<1;s+=.25) {
      const a0=x+(u-x)*s, a1=a0+.063;
      const v=z+(w-z)*s,t=a+(c-a)*s;
      d.pushQuad(0,p(a0,v,.011),p(a0,t,.011),p(a1,t,.011),p(a1,v,.011),0x8f877a);
    }
  }
  // Concentric inlays on the forecourt. Break the larger arc into
  // short sections where it crosses the change in grade.
  for(let j=0;j<36;j++) {
    const pt=(v,r,h=.014)=>{
      const t=2*Math.PI*(j+v)/36;
      return p(11.1+r*Math.cos(t),128+r*Math.sin(t),h);
    };
    const band=(r,t)=>[pt(0,r),pt(1,r),pt(1,t),pt(0,t)];
    b.pushQuad(0,...band(13.8,15.5),trim);
    b.pushQuad(0,...band(15.58,15.98),0x757678);
    if(j%3===0) L.light(d,[pt(.21,15.03,.028),pt(.79,15.03,.028),
      pt(.79,15.29,.028),pt(.21,15.29,.028)],'lobby');
  }
  return kerb(b,outline.map(q=>p(...q)),outline.map(([x,z])=>
    p(x+.012*(x-15),z+.012*(z-123),z===148 ? -.081 : -.066)));
}

// OpenStreetMap node 6072030635. The dry fountain is level with the
// surrounding path. The radial joints hold lights and jet covers.
function fountain(L) {
  const { b,d }=L;
  const n=24, x0=72, z0=-39;
  // Game heights around the fountain, 8040 to 8070 east and
  // 40280 to 40310 south, in decimetres.
  const grid=[
    [593,593,593,593],[586,587,587,587],
    [580,581,582,582],[571,573,575,575],
  ];
  function level(x,z) {
    const q=(x-59)/10, t=(z+55)/10;
    const i=Math.floor(q), j=Math.floor(t);
    // The inland terrain splits the cell on the same diagonal.
    const a=grid[j],c=grid[j+1];
    return quadH(a[i],a[i+1],c[i],c[i+1],q-i,t-j,false)/10-58.79+rise;
  }
  const p=(i,r,h=0)=>{
    const t=2*Math.PI*i/n, x=x0+r*Math.cos(t), z=z0+r*Math.sin(t);
    return [x,level(x,z)+h,z];
  };
  const top=[], foot=[];
  for(let i=0;i<n;i++) {
    const band=(r,t)=>[p(i,r),p(i+1,r),p(i+1,t),p(i,t)];
    b.pushTri(0,p(i,0),p(i+1,3.29),p(i,3.29),i%2 ? stone : 0xd6cbb3);
    for(const [a,c,color] of [[3.29,3.77,ash],[3.77,6.56,i%2 ? 0xc5bcab : 0xa8a397],
      [6.56,7.14,metal],[7.14,8.7,0x78867d]]) b.pushQuad(0,...band(a,c),color);
    for(const r of [3.53,6.84]) {
      L.light(r<4 ? d : b,[p(i+.24,r-.15,.024),p(i+.76,r-.15,.024),
        p(i+.76,r+.15,.024),p(i+.24,r+.15,.024)],i%3 ? 'pearl' : 'blue');
    }
    top.push(p(i,8.7));
    foot.push(p(i,9.06,-.066));
  }
  return kerb(b,top,foot);
}

export const paving=(L,key)=>[key==='ab' ? court(L) : fountain(L)];
