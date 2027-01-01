import {shaft} from './north-pegae-tube.js';

const steel=0xa9b7bb,ink=0x20282d,white=0xfffcde,tyre=0x2a2d2e;
const sides=[-1,1],axle=.367;
export const wheel=.155;
function rim(k,x,side,spokes){
  // The tread has a continuous silhouette. Only the bright inserts
  // move, in their own plane, so the tyre and its normal stay put.
  const end=.409*side;
  const tube=(a,b,r,h,c)=>shaft(k,[x,wheel,a*side],[x,wheel,b*side],r,c,10,h);
  tube(.233,.261,.121,wheel,0x202328);
  tube(.261,.391,wheel,wheel,tyre);
  tube(.391,.406,wheel,.126,0x353636);
  tube(.406,.41,.127,.081,tyre);
  tube(.41,.412,.081,.047,steel);
  shaft(k,[x,wheel,.396*side],[x,wheel,.424*side],.048,ink,6,.047,true);
  shaft(k,[x,wheel,.228*side],[x,wheel,.257*side],.121,ink,5,.12,true);
  const first=k.count;
  for(let i=0;i<4;i++){
    const a=i*Math.PI/2+.294,c=Math.cos(a),s=Math.sin(a);
    const p=(u,v)=>[x+c*u-s*v,wheel+s*u+c*v,end+side*.008];
    k.face(p(.048,-side*.013),p(.078,-side*.02),p(.079,side*.02),p(.046,side*.013),white);
  }
  if(spokes)spokes.push([x,first,k.count]);
}

// A tub with open footwells, broad mudguards and a low padded seat.
// Its local x axis points down the track.
export function car(k,body,spokes){
  k.box(.011,.21,0,.979,.098,.422,ink);
  k.box(-.14,.303,0,.642,.118,.462,body);
  k.box(-.127,.394,0,.361,.073,.348,0x303738);
  k.box(-.312,.515,0,.081,.296,.363,ink);
  k.box(-.382,.497,0,.086,.294,.412,body);
  k.box(-.438,.372,0,.178,.149,.431,body);
  k.box(.354,.381,0,.331,.213,.431,body);
  k.box(.324,.484,0,.247,.074,.386,body);
  k.box(.525,.361,0,.046,.136,.368,ink);
  for(const y of [.326,.359,.392])k.box(.551,y,0,.016,.014,.214,steel);
  for(const x of [-.55,.58])k.box(x,.212,0,.077,.085,.682,ink);
  for(const f of sides){
    for(const x of [-axle,axle]){
      rim(k,x,f,spokes);
      k.box(x,.377,f*.311,.414,.068,.201,body);
      k.box(x,.342,f*.322,.398,.022,.162,ink);
    }
    k.box(.006,.211,.272*f,.297,.042,.146,steel);
    k.box(.036,.316,.242*f,.338,.058,.058,body);
    k.box(.317,.402,.421*f,.185,.039,.012,white);
    k.box(-.537,.358,f*.156,.028,.074,.105,0xcc2720);
    shaft(k,[.528,.372,f*.241],[.56,.372,f*.241],.061,white,7,.05,true);
    shaft(k,[.287,.488,f*.179],[.188,.752,f*.232],.019,ink,4);
  }
  // Steering column and a low windscreen crossbar.
  shaft(k,[.259,.304,0],[.057,.607,0],.019,ink,5);
  shaft(k,[.067,.592,0],[.045,.621,0],.117,ink,10,.116,true);
  shaft(k,[.188,.752,-.235],[.188,.752,.235],.019,steel,5);
}
