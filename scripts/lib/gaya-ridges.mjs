// Estimated park-scale relief from Commons photographs. Centres and visitor
// routes use the existing game footprints, not a survey of individual burials.
import { addBox, addStrut, hexToLinear } from './heritage-park-kit.mjs';

// Each row gives the centre, two radii and relief above its local terrace.
// A single height field across neighbouring lobes avoids intersecting shells.
const fields = {
  // 2014-04-06_Goryeong_Jisan-dong_Tombs.jpg
  jisan: [
    [.45, [[-2.2,-4.2,7.4,6.8,5.45],[-12.6,-6.2,4.9,4.6,3.42],[9.8,-5.8,5.5,5.1,3.78]]],
    [0, [[-12.4,6.4,4.4,4.1,2.86],[13,5,4,3.8,2.53]]],
  ],
  // Hamangun-County_43_(16808307419).jpg
  marisan: [
    [.4, [[-10.6,-3.6,5.8,5.3,3.62],[-.6,-4,6.7,6,4.75],[9.4,-3.4,5.4,5,3.38]]],
    [0, [[13.4,5.6,4.1,3.8,2.49]]],
  ],
  // 김해_대성동_고분군Ancient_Tombs_in_Daeseong-dong,_Gimhae_01.JPG
  daeseongdong: [[0, [[-1,-6,13.4,6.6,3.24],[6,-6,9.6,5.8,2.5],[-11.4,1,4.4,4.1,1.58],[11.4,-3.8,4.5,4.2,1.94]]]],
  // 합천_옥전_고분군.jpg
  okjeon: [
    [.62, [[-12.6,-7.8,3.9,3.8,2.34],[-4.8,-7.4,4.8,4.6,3.12],[4.4,-7.6,4.5,4.4,2.85],[12.2,-7.8,3.7,3.6,2.19],
      [-9.1,-11.42,1.8,1.58,1.04],[.2,-11.3,1.94,1.7,1.18],[8.9,-11.67,1.83,1.5,.98]]],
    [0, [[-11.4,5.2,4.4,4.1,2.45]]],
  ],
  // Goseong_Seonghak_Tomb_01.JPG
  songhakdong: [
    [.42, [[-4,-6.2,7,6.4,4.13],[-10,-2.6,4.8,4.4,2.96],[2,-8,4.5,4.3,2.88]]],
    [0, [[11.8,-6.6,4.4,4.2,2.56],[11.8,4.2,4.1,3.9,2.37]]],
  ],
  // 남원_유곡리와_두락리_고분군.jpg
  yugok: [[0, [[-5.4,-5.8,6.8,6.4,4.02],[6.4,-7.6,4.9,4.6,3.18],[-11.4,3.4,4.3,4,2.89],[12.6,-1.2,3.8,3.6,2.41]]]],
  // Changnyeong_royal_graves.JPG and Changnyeong_tombs_below.jpg
  gyodong: [[0, [[-6.8,-5.2,6.4,6.2,5.18],[6.8,-5.2,6,5.8,4.66],[0,-11.4,3.9,3.7,2.54],
    [-14,2,3.7,3.5,2.49],[14,2,3.7,3.5,2.56]]]],
};

function turf(b, base, peaks, name) {
  const soil = hexToLinear(name === "yugok" ? "#586a3a" : "#5c723f");
  const grass = hexToLinear(({songhakdong:'#8c9040',gyodong:'#998647',yugok:'#849546',
    okjeon:'#919042',daeseongdong:'#829744',jisan:'#9c9349',marisan:'#858b42'})[name]);
  const blend = name==='daeseongdong' ? 1.75 : name==='songhakdong' ? 1.14 : .54;
  function relief(x,z) {
    let y=-10;
    for(const [cx,cz,rx,rz,h] of peaks){
      const u=(x-cx)/rx, v=(z-cz)/rz;
      const r2=u*u+v*v+.085*u*v;
      const height=h*(1-r2)*(1-.38*Math.min(1,r2)) + .04*Math.sin(x*1.4+z)*Math.sin(z*1.7);
      const t=Math.max(0,blend-Math.abs(height-y));
      y=Math.max(y,height)+t*t/(4*blend);
    }
    return y;
  }
  const p=[], n=[], c=[], idx=[];
  const step=['jisan','marisan'].includes(name) ? .45 : .72;
  const cols=Math.ceil(38/step)+1;
  for(let row=0;row<=Math.ceil(34/step);row++){
    for(let col=0;col<cols;col++){
      const x=col*step-19, z=row*step-17, h=relief(x,z);
      const i=p.length;
      // Continue the slope under the terrace to avoid a sawtooth at the turf line.
      p.push([x,base+Math.max(-1.5,h),z]);
      n.push([relief(x-.05,z)-relief(x+.05,z),.1,relief(x,z-.05)-relief(x,z+.05)]);
      const tint=.82+.16*Math.sin(x*1.7+z)*Math.cos(z*1.24)+.18*Math.min(1,h/3);
      const rim=Math.min(1,Math.max(0,h*1.25));
      c.push(grass.map((v,k)=>soil[k]*(1-rim)+v*tint*rim));
      if(row && col && [i,i-1,i-cols,i-cols-1].some(j=>p[j][1]>base)){
        idx.push(i-cols-1,i-1,i, i-cols-1,i,i-cols);
      }
    }
  }
  b.pushIndexedMesh(0,p,n,c,idx);
}

// The exposed lower stone courses are characteristic of the Gyo-dong view.
function revetment(b,[x,z,rx,rz]) {
  for(let j=0;j<2;j++) for(let i=0;i<27;i++){
    const point=(u,y,r)=>[x+(rx+r)*Math.cos(u),y,z+(rz+r)*Math.sin(u)];
    const a=(i+j*.5)*2*Math.PI/27, t=a+.228;
    const y=j*.2, h=y+.176+.021*Math.sin(i*13+j), r=.02-.17*j;
    const shade=['#787160','#8c8068','#a19781','#696450'][(i*3+j)%4];
    b.pushQuad(0,point(a,y,r),point(a,h,r),point(t,h,r),point(t,y,r),shade);
    if(j===1) b.pushQuad(0,point(a,h,r),point(a,h,r-.42),point(t,h,r-.42),point(t,h,r),'#9e957f');
  }
}

export function addGayaRidge(b,name){
  for(const [base,peaks] of fields[name]) turf(b,base,peaks,name);
  if(name==='gyodong') fields[name][0][1].slice(0,2).forEach(peak=>revetment(b,peak));
  if(name==='songhakdong' || name==='gyodong'){
    // Low timber stakes with sagging rope on the tomb side of the path.
    const z=name==='songhakdong'?2.16:1.64;
    let prev;
    for(let i=0;i<=10;i++){
      const x=-10+i*1.58;
      addBox(b,x-.055,x+.055,0,.61,z-.055,z+.055,'#594029');
      const top=[x,.51,z];
      if(prev){
        const mid=[x-.79,.39,z];
        addStrut(b,prev,mid,.017,'#907456');
        addStrut(b,mid,top,.017,'#907456');
      }
      prev=top;
    }
  }
}
