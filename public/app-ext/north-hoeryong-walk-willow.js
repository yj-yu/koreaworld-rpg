import { veil } from './north-hoeryong-walk-type.js';
const {sin,cos,PI}=Math;
const tau=2*PI,wood=0x6b5944,bark=0x604c3a;
const polar=(r,a,h)=>[r*cos(a),h,r*sin(a)];

function arm(k,start,end,r,q){
  // Two perpendicular radial bases, including nearly upright forks.
  const x=end[0]-start[0],y=end[1]-start[1],z=end[2]-start[2];
  const d=Math.hypot(x,z)||1,l=Math.hypot(x,y,z);
  function edge(p,w,i){
    const a=i*tau/5,c=cos(a)*w,s=sin(a)*w;
    return [p[0]+c*z/d-s*y*x/(l*d),p[1]+s*d/l,p[2]-c*x/d-s*y*z/(l*d)];
  }
  for(let i=0;i<5;i++){
    k.face(edge(start,r,i),edge(start,r,i+1),edge(end,q,i+1),edge(end,q,i),i%2?wood:bark);
  }
}

export function trunk(k){
  k.barrel(0,0,[[-.17,.337,0xb2aba1],[.165,.281,0xe6e1d2],[.89,.217,wood],[2.8,.16,bark],[5.81,.089,wood],[7.956,.051]],10);
  const boughs=[];
  for(let i=0;i<8;i++){
    const a=i*2.4,y=2.259+i*.478;
    const pivot=polar(1.202+.315*cos(i),a+.207,y+1.09);
    const tip=polar(2.513+.437*sin(i),a,y+2.4+.35*sin(i));
    arm(k,[0,y,0],pivot,.141,.091);
    arm(k,pivot,tip,.098,.052);
    for(const sign of [-1,1]){
      const t=a+sign*.41,twig=polar(3.243+sign*.15,t,y+2.734+sign*.39);
      arm(k,tip,twig,.055,.029);
      arm(k,twig,polar(3.32,t+.17*sign,y+1.325+sign*.17),.03,.008);
    }
    boughs.push([a,tip,i]);
  }
  return boughs;
}

// Branches and their drooping foliage share one instanced draw. In
// winter the draw stops after the last bare twig, before the foliage.
export function branches(k,boughs){
  let seed=359;
  const random=()=>((seed=Math.imul(seed,1103515245)+12345>>>0)/4294967296);
  for(const [axis,[x,y,z],id] of boughs){
    const loop=[],tone=[0x536630,0x56662e,0x647833,0x475d35][id%4];
    const point=(a,h,r)=>[x*.714+r*cos(a),y+h,z*.714+r*sin(a)];
    for(let i=0;i<9;i++){
      const a=axis-tau*i/9,r=1.637+.555*random(),h=random()*.427;
      loop.push([point(a,-.164+h,r*.62),point(a,.994+h,r),point(a,1.913+h,r*.659)]);
    }
    const peak=point(0,2.41,.138),base=point(0,-.334,0);
    for(let i=0;i<9;i++){
      const [a,b,c]=loop[i],[d,e,f]=loop[(i+1)%9];
      k.face(base,d,a,null,0x334523);
      k.face(a,d,e,b,tone,null,.61);
      k.face(b,e,f,c,tone,null,.92);
      k.face(c,f,peak,null,0x70823e);
      const bias=.78+.23*random();
      for(let q=0;q<3;q++){
        const t=axis+(q-1)*.214-tau*i/9+.16*random();
        const low=Math.max(2.574-y,-.87-2.915*random()),rise=.226+1.283*random();
        // Carry the top of the spray inside the crown. Only the
        // hanging tips should break its outline, even in silhouette.
        const reach=1.391+random()*.745,shoulder=reach-.234;
        const top=1.025+.792*random(),w=.207+random()*.252;
        const drift=(random()-.5)*.377;
        k.face(point(t+w+drift,low,reach),
          point(t-w+drift,low+rise*.54,reach+.112),
          point(t-w,top,shoulder),point(t+w,top+.34,shoulder-.149),
          q?0xf7f2d7:0xf2f5dc,veil,bias);
      }
    }
  }
}
