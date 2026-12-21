// KR tile and record beside each footprint. See audit/regional-landmarks/songdo-central-park.md.
import {ShapeUtils,Vector2} from 'three';
import {createHeritageBuilder,addBox,addQuad,addStrut,BUCKET} from './heritage-park-kit.mjs';

export const centralPark=[
  // -61,37 #9
  {phase:1,dir:'west',x:-30093,z:18768,dem:3,top:163,floors:47,
    plan:[[24.4,-1.6],[1.9,24.5],[-24.2,2.0],[-1.7,-24.1]]},
  // -61,37 #14
  {phase:1,dir:'middle',x:-30018,z:18881,dem:3,top:163,floors:47,
    plan:[[-2.7,1.7],[9.9,-14.2],[31.5,3.1],[11.5,28.2],[-29.3,-4.3],[-21.9,-13.6]]},
  // -60,37 #43
  {phase:1,dir:'east',x:-29923,z:18914,dem:3.97,top:163,floors:47,
    plan:[[23.9,-2.1],[1.4,24.0],[-24.7,1.5],[-2.2,-24.6]]},
  // -60,38 #1
  {phase:2,dir:'west',x:-29846,z:19031,dem:4.84,top:169,floors:49,
    plan:[[-4.0,-25.1],[25.6,1.1],[4.0,25.5],[-25.6,-0.7]]},
  // -60,38 #5
  {phase:2,dir:'middle',x:-29746,z:19054,dem:6.08,top:152,floors:42,
    plan:[[-5.6,-25.2],[25.4,1.6],[4.8,25.4],[-26.2,-1.4]]},
  // -60,38 #9
  {phase:2,dir:'east',x:-29666,z:19168,dem:7.04,top:152,floors:42,
    plan:[[-5.0,-23.8],[24.6,1.6],[6.0,23.2],[-23.6,-2.2]]},
];

export function parkTower({plan,phase,top,floors}){
  const b=createHeritageBuilder({emissive:[.9,.94,1],waterOpts:{rough:.29,metal:.23}});
  const uv=[],ivory=0xd5cebc,steel=0x839ca7,shadow=0x24394b;
  const two=phase===2,rows=floors-2,base=7,peak=top-(two?10:2),pitch=(peak-base)/rows;
  let col=0;
  for(let i=0;i<plan.length;i++){
    const [x,z]=plan[i],[u,v]=plan[(i+1)%plan.length],len=Math.hypot(u-x,v-z);
    const p=(s,y,d=0)=>[x+s*(u-x)+d*(v-z)/len,y,z+s*(v-z)-d*(u-x)/len];
    const wall=(a,c,y,h,d,color,m=0)=>addQuad(b,p(a,y,d),p(a,h,d),p(c,h,d),p(c,y,d),color,m);
    const bays=Math.max(2,Math.round(len/2.65));
    const glass=(a,c,r,t,d0,d1,d2,d3,color)=>{
      const y=base+r*pitch,h=base+t*pitch;
      addQuad(b,p(a,y,d0),p(a,h,d1),p(c,h,d2),p(c,y,d3),color,BUCKET.WATER);
      const l=(col+a*bays)/64,k=(col+c*bays)/64;
      const bottom=1-(7*r+.4)/512,upper=1-(7*t-.4)/512;
      uv.push(l,bottom,l,upper,k,upper,k,bottom);
    };
    wall(0,1,-7,base,0,shadow);
    wall(0,1,.4,5.8,.03,0x527387);
    for(let j=0;j<bays;j++){
      if((i+j)%3===1)wall(j/bays,(j+1)/bays,1,4,.09,ivory,BUCKET.GLOW);
      addStrut(b,p(j/bays,-1,.21),p(j/bays,base,.21),.12,steel);
    }
    // Recessed doors behind a projecting glass canopy.
    if(len>24){
      wall(.32,.68,0,4.8,.28,shadow);
      for(let j=0;j<4;j++){
        const f=.33+j*.086;
        wall(f,f+.078,.28,4.35,.33,j===1||j===2?0x718a99:ivory,j===1||j===2?0:BUCKET.GLOW);
        wall(f,f+.078,3.25,3.45,.37,shadow);
      }
      addQuad(b,p(.26,5),p(.74,5),p(.74,5,3.6),p(.26,5,3.6),0x7097aa);
      wall(.26,.74,4.65,5.15,3.6,steel);
      for(const s of [.29,.71]){
        addStrut(b,p(s,-1,3),p(s,5,3),.19,ivory);
        addStrut(b,p(s,6.7),p(s,5,3.6),.064,steel);
      }
    }
    if(!two){
      // Three-floor projecting windows alternate with planar, shaded ones.
      const groups=Math.max(1,Math.round(len/8.6));
      for(let r=0;r<rows;r+=3)for(let k=0;k<groups;k++){
        const a=k/groups,c=(k+1)/groups;
        if((r/3+k+i)%2){
          glass(a,c,r,r+3,0,0,0,0,0x869eaf);
          continue;
        }
        const depth=[0,1.44,2.02,1.44,0];
        for(let j=0;j<4;j++){
          const l=a+j/(4*groups),g=a+(j+1)/(4*groups),d=depth[j],e=depth[j+1];
          glass(l,g,r,r+3,d,d,e,e,0xffffff);
          const y=base+r*pitch,h=y+3*pitch;
          addQuad(b,p(l,h),p(l,h,d),p(g,h,e),p(g,h),steel);
          addQuad(b,p(l,y),p(g,y),p(g,y,e),p(l,y,d),shadow);
        }
      }
    }else if(i===2){
      // Facing southwest across the lake. The glazing advances and recedes
      // continuously while the service core at the back stays plumb.
      const swell=r=>3.6-3.45*Math.sin(2*Math.PI*r/rows);
      for(let r=0;r<rows;r+=2){
        const t=Math.min(rows,r+2),d=swell(r),e=swell(t);
        glass(0,1,r,t,d,e,e,d,0xffffff);
        const y=base+r*pitch,h=base+t*pitch;
        for(const s of [0,1]){
          const edge=[p(s,y),p(s,h),p(s,h,e),p(s,y,d)];
          addQuad(b,...(s?edge.reverse():edge),0x426477);
          addStrut(b,p(s,y,d),p(s,h,e),.14,steel);
        }
        for(const s of [.2,.4,.6,.8]){
          addQuad(b,p(s,y,d+.08),p(s,h,e+.08),p(s+.004,h,e+.08),p(s+.004,y,d+.08),shadow);
        }
      }
      for(const y of [base,peak])addQuad(b,p(0,y),p(0,y,3.6),p(1,y,3.6),p(1,y),steel);
    }else{
      glass(0,1,0,rows,0,0,0,0,0xe3eff7);
      for(let k=0;k<6;k++){
        const f=k/6;
        wall(f,f+.028,base,peak,.12,ivory);
      }
      for(let r=0;r<rows;r+=5)wall(0,1,base+r*pitch,base+r*pitch+.62,.14,ivory);
    }
    wall(0,1,peak,peak+1,0,steel);
    col+=bays;
  }
  if(col>64)throw Error('Central Park atlas overflow');
  for(const tri of ShapeUtils.triangulateShape(plan.map(q=>new Vector2(...q)),[])){
    b.pushTri(0,...tri.reverse().map(i=>[plan[i][0],peak,plan[i][1]]),shadow);
  }
  if(two){
    const pt=(a,y,c)=>[.75*a-.66*c,y,.66*a+.75*c];
    const corners=[[-16,-13],[16,-13],[16,3],[-16,3]];
    for(let i=0;i<4;i++){
      const [a,c]=corners[i],[e,f]=corners[(i+1)%4];
      const edge=(s,y)=>pt(a+(e-a)*s,y,c+(f-c)*s);
      addQuad(b,edge(0,peak),edge(0,top),edge(1,top),edge(1,peak),shadow);
      const n=i%2?5:10;
      for(let k=0;k<n;k++)addStrut(b,edge(k/n,peak),edge(k/n,top),.33,ivory);
      for(let j=1;j<7;j++)addStrut(b,edge(0,peak+j*1.28),edge(1,peak+j*1.28),.11,steel);
      addStrut(b,edge(0,top-.32),edge(1,top-.32),.27,ivory);
    }
    addQuad(b,...corners.reverse().map(([a,c])=>pt(a,top,c)),steel);
    for(let j=-2;j<=2;j++){
      const a=pt(5*j,peak,8);
      addBox(b,a[0]-1.25,a[0]+1.25,peak,peak+1.35,a[2]-1.25,a[2]+1.25,steel);
    }
  }else{
    // Keep the plant over the occupied side of the L-shaped middle tower.
    const cx=plan.length===6?7:0,cz=plan.length===6?6:0;
    addBox(b,cx-6,cx+6,peak,top-.14,cz-4,cz+4,steel);
    for(let j=-2;j<=2;j++){
      const a=cx+j*2;
      addBox(b,a-.73,a+.73,top-.14,top,cz-3,cz+3,shadow);
    }
  }
  return {b,uv};
}
