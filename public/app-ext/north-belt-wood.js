const {sin,cos,PI}=Math;
// Units are metres around the root. Slightly different forks at every
// level, with a real woody core behind the translucent edge of each twig.
export function makeStem(T,lime){
  const pos=[],uv=[],tint=[],idx=[];
  function point(x,y,z,u,v,b){
    pos.push(x,y,z);
    uv.push(u/512,v/320);
    tint.push(b,b,b);
    return pos.length/3-1;
  }
  function quad(a,b,c,d){idx.push(a,b,d,b,c,d);}
  const stem=h=>[.058*sin(h*.89)*h*.54,h,.031*sin(h*1.86)*h];
  const base=lime?.183:.216;
  const rings=[[-.445,1.31],[.152,1.16],[1.38,1],[2.59,.88],[4.21,.65],
    [6.46,.38],[8.53,.155]];
  for(const [i,[h,r]] of rings.entries()){
    const [x,y,z]=stem(h);
    const v=lime?(i<3?251-(y+.44)*47:159-(h-1.38)*21):171-(h+.45)*18;
    for(let j=0;j<=9;j++){
      const a=j*2*PI/9,radius=r*base*(1+.097*sin(a*4+i*.23));
      const n=point(x+radius*cos(a),y,z-radius*sin(a),4+j*5.6,v,i===0?.43:i===1?.81:1);
      if(i&&j)quad(n-11,n-10,n,n-1);
    }
  }

  // A broken oval of earth. The rim continues below the sloping
  // ground, so it cannot look like a disc standing on the grass.
  const centre=point(0,.114,0,65,286,.31);
  for(let i=0;i<=9;i++){
    const a=2*PI*i/9,c=cos(a),s=-sin(a);
    const r=(lime?.54:.65)*(.93+.17*sin(3*a)+.14*sin(4*a+.46));
    const k=point(r*c,.021,r*s,66+c*42,287+s*21,.91);
    point(c*(r+.16),-.135,s*(r+.16),66+c*53,287+s*25,1);
    if(i){idx.push(centre,k-2,k);quad(k-2,k-1,k+1,k);}
  }
  const count=lime?10:12;
  for(let i=0;i<count;i++){
    const a=2*PI*i/count,c=cos(a),s=sin(a);
    const r=.49+.17*sin(5*a+.3),w=.22+.06*sin(i*3.5);
    const x=c*r,z=s*r,h=(lime?.245:.37)*(1+.27*cos(3*a));
    const dx=-s*w,dz=c*w,u=137+(i%2)*188;
    const k=point(x-dx,-.043,z-dz,u,316,.63);
    point(x+dx,-.043,z+dz,u+178,316,.59);
    point(x+dx+c*.075,h,z+dz+s*.075,u+178,258,1.25);
    point(x-dx+c*.075,h,z-dz+s*.075,u,258,1.25);
    quad(k,k+1,k+2,k+3);
  }

  // Two slightly bent, intersecting sprays at the tip of each bough.
  // The basal part of the painted branch always meets the solid wood.
  function sprays(x,y,z,angle,lean,height,w,seed){
    const ax=cos(angle),az=sin(angle),dx=ax*lean,dz=az*lean;
    for(let q=0;q<2;q++){
      const turn=angle+.37+q*PI*.5;
      const u=65+((seed+q)%3)*150;
      const c=cos(turn)*w,s=sin(turn)*w;
      for(const t of [0,.56,1]){
        const k=1.36*t-.36*t*t;
        const px=x+dx*k,pz=z+dz*k,py=y+t*height;
        const b=.67+.34*t+cos(angle*7)*.085;
        const a=point(px-c,py-.16*t,pz-s,u,250-t*246,b);
        point(px+c,py+.07*t,pz+s,u+143,250-t*246,b);
        if(t)quad(a-2,a-1,a+1,a);
      }
    }
  }
  function socket(h){
    const i=rings.findIndex(([y])=>y>=h);
    const lo=rings[i-1][0],hi=rings[i][0],k=(h-lo)/(hi-lo);
    const a=stem(lo),b=stem(hi);
    return a.map((v,j)=>v+(b[j]-v)*k);
  }
  // Lower boughs stay on the field trees. A roadside tree has a clean
  // length of trunk above its white band on the way up to the crown.
  const forks=lime?12:14;
  for(let i=0;i<forks;i++){
    const t=i/(forks-1),a=i*2.39996+(lime?.5:.07)+.22*sin(i*2.87);
    const h=(lime?2.21+5.51*t:1.07+6.71*t)+.17*sin(i*3.31);
    const [x,y,z]=socket(h),c=cos(a),s=sin(a);
    const ext=(lime?.67:1.14)*(1.06+.22*sin(i*7.21)-.53*t*t);
    const slope=.41+.22*t+.096*sin(1.75*i);
    const r=.067-.037*t;
    for(const along of [0,1]){
      const rad=along?r*.44:r;
      for(let j=0;j<=4;j++){
        const f=j*PI/2,wide=rad*cos(f),up=rad*sin(f);
        const outward=ext*along-up*slope;
        const k=point(x+c*outward-s*wide,y+along*slope+up,
          z+s*outward+c*wide,5+12*j,157-112*along,.95);
        if(j&&along)quad(k-6,k-5,k,k-1);
      }
    }
    const rise=((lime?2.5:2.87)+.44*sin(i*5.19))*(1-.31*t*t);
    sprays(x+.94*c*ext,y+.94*slope,z+.94*s*ext,a,ext*(lime?.95:.89),rise,(lime?.963:1.26)+.14*cos(i*2),i);
  }
  const [x,y,z]=stem(8.53);
  sprays(x,y-.26,z,.1,.17,1.84,.81,1);
  sprays(x,y-.18,z,3.38,.3,1.57,.68,0);

  const g=new T.BufferGeometry();
  for(const [name,a,n] of [['position',pos,3],['uv',uv,2],['color',tint,3]]){
    g.setAttribute(name,new T.Float32BufferAttribute(a,n));
  }
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}
