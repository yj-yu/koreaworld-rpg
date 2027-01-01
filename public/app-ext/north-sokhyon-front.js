import {shaft} from './north-pegae-tube.js';
import {badge,deep,hot,trim,paint,ink,pearl} from './north-sokhyon-paint.js';

// The low skirt, curved windscreen, driver's blind and roof lip use
// the same transverse sections. Split each bent rectangle at the seam.
export function cab(k,gl){
  const sections=[
    [0,5.66,1.017],[.647,5.616,1.064],[.954,5.523,1.218],[1.167,5.321,1.505],[1.242,5.177,1.653]
  ];
  for(const d of [-1,1]){
    const at=(i,n)=>{
      const [v,x,y]=sections[i],t=i/4;
      return [
        [x-.027,.253,v*d],[x,.622+.093*t,v*d],
        [x-.033,y,v*d],[x-.028,1.559+.221*t,v*d],
        [x-.183+.178*t,2.546,v*d],[x-.268+.266*t,2.794,v*d],
        [x-.384+.369*t,2.985,v*d]
      ][n];
    };
    for(let i=0;i<4;i++)for(const [j,col] of [hot,paint,ink,0x365975,deep,ink].entries()){
      const m=j===3?gl:k;
      const a=at(i,j),b=at(i+1,j),c=at(i+1,j+1),p=at(i,j+1);
      m.face(a,b,c,null,col);m.face(a,c,p,null,col);
    }
    // The corner pillars leave the driver's side window clear.
    for(let j=2;j<6;j++)shaft(k,at(4,j),at(4,j+1),.063,deep,5);
    const mirror=d<0?[5.773,2.387,-1.511]:[6.047,2.39,1.674];
    const [a,h,z]=mirror;
    shaft(k,[5.04,2.827,1.186*d],[a-.183,2.915,z],.055,deep,6);
    shaft(k,[a-.183,2.915,z],[a,2.856,z],.055,deep,6);
    shaft(k,[a,2.856,z],[a,h+.228,z],.041,deep,6);
    k.box(a,h,z,.148,.553,.216,deep);
    k.box(a-.079,h,z,.018,.478,.183,0x7399a7);
    k.box(a+.081,h,z,.019,.202,.046,0xea7c0d);
    // Wiper arm and blade follow the two different slopes of the nose.
    shaft(k,[5.663,1.407,d*.26],[5.633,1.601,d*.711],.027,deep,4);
    shaft(k,[5.68,1.58,d*.307],[5.513,1.674,d*.969],.019,ink,4);
    lamp(k,d);
    k.box(5.51,.381,d*.864,.029,.101,.109,trim);
    k.box(5.525,.381,d*.864,.028,.069,.064,ink);
  }
  k.face([5.533,2.534,.617],[5.533,2.534,-.617],[5.445,2.807,-.617],[5.445,2.807,.617],0xffffff,badge);
  k.box(5.657,.514,0,.027,.142,.452,deep);
  k.box(5.674,.514,0,.021,.119,.418,pearl);
  k.box(5.652,1.245,0,.042,.113,.129,pearl);
  k.box(5.675,1.245,0,.027,.077,.084,ink);
}

function lamp(k,d){
  const path=[[.563,.729],[.745,.725],[.954,.803],[1.113,.988],[1.075,1.021],
    [.848,.984],[.639,.895],[.563,.827]];
  const point=([u,y])=>[5.738-.61*(u-.53)**2-.122*(u-.6),y,d*u];
  const mid=point([.815,.874]);
  for(let i=0;i<path.length;i++){
    const a=point(path[i]),b=point(path[(i+1)%path.length]);
    k.face(mid,a,b,null,ink);
  }
  for(const [u,v,r] of [[.674,.814,.06],[.837,.864,.082],[.974,.929,.046]]){
    const [x,y,z]=point([u,v]);
    shaft(k,[x-.034,y,z],[x+.008,y,z],r,pearl,9,r*.89,true);
    shaft(k,[x+.01,y,z],[x+.016,y,z],r*.722,u>.9?0xf2b528:0xeff5f1,7,r*.465,true);
  }
}
