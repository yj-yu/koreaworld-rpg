import {rings} from './north-arm-poses.js';
import {rod} from './north-moorings.js';

const steel=0x819393,edge=0xd3dcd9,trim=0xf2ebdb,sole=0x242532;
function runner(k){
  const tip=[[0,-.133],[0,.143],[.008,.197],[.029,.223],[.036,.217],
    [.023,.189],[.018,.141],[.018,-.132]];
  const point=(i,s)=>[s*.004,...tip[i]];
  for(const s of [-1,1]){
    for(const i of [0,1,2]){
      k.face(point(i,s),point(i+1,s),point(6-i,s),point(7-i,s),steel);
    }
  }
  for(let i=0;i<tip.length;i++){
    const j=(i+1)%tip.length;
    k.face(point(i,-1),point(i,1),point(j,1),point(j,-1),edge);
  }
  k.box(0,.028,.022,.021,.022,.296,sole);
  for(const v of [-.057,.101]){
    rings(k,[[0,.026,v,.011,.017],[0,.059,v,.026,.032,steel],
      [0,.065,v,.036,.045,edge]],6);
  }
}

export function boot(k,c){
  runner(k);
  rings(k,[[0,.062,.042,.019,.112],[0,.067,.044,.048,.141,sole],
    [0,.082,.044,.058,.144,edge],[0,.102,.042,.057,.145,c],
    [0,.126,.027,.058,.119,c],[0,.141,.004,.057,.098,c],
    [0,.163,-.011,.062,.074,c],[0,.193,-.013,.066,.073,c],
    [0,.202,-.01,.066,.076,sole]],10);
  for(let i=0;i<4;i++){
    const h=.116+.016*i,z=[.146,.111,.091,.068,.054];
    for(const s of [-1,1]){
      rod(k,[s*.024,h,z[i]],[-s*.024,h+.018,z[i+1]],.0046,trim);
    }
  }
  k.box(0,.177,.061,.095,.018,.014,sole);
}
