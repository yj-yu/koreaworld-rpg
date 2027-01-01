// Bake the light from the rows of tube fixtures on the glazed shelters
// and the two vestibules. Estimated intensities, in the shared night ramp.
import {bakeEntryLight} from '../entry-light.mjs';
import {PLAN,grade,portal,wall,wings} from './sasang-plan.mjs';

const stations=wings.map(g=>{
  const n=g.posts.length-1;
  const doors=g.i===0?[portal-11.25,portal]:[1,n>>1,n-2].map(i=>(g.posts[i]+g.posts[i+1])/2);
  return {...g,...wall(g.i),doors};
});
const pool=(t,r)=>Math.exp(-((t/r)**2));
const span=(x,a,b,r)=>pool(Math.max(0,a-x,x-b),r);
function sample(x,y,z,r,g,b){
  if(y<grade(x)-.12)return [0,0];
  if(r>.95&&g>.8&&b<.74)return [.55,.043];
  if(r>.75&&g>.9&&b>.87)return [.31,.205];
  const pane=g>1.23*r&&b>1.12*r&&r<.22;
  const interior=r>.145&&r<.17&&g>.137&&g<.154&&b<.12;
  let warm=interior?.18:.002,cool=.001;
  for(const {i,dx,dz,posts,len,d,roof,doors} of stations){
    const [u,v]=PLAN[i],s=(x-u)*dx+(z-v)*dz,o=(x-u)*dz-(z-v)*dx;
    if(s<-.5||s>len+.5||o<-.52||o>9)continue;
    const gap=Math.min(...posts.slice(1).map((p,k)=>Math.abs(s-(posts[k]+p)/2)));
    const door=Math.min(...doors.map(t=>Math.abs(s-t)));
    const glass=pool(o,.36)*span(y,.18,3.8,.35);
    const bay=.11+.89*pool(door,1.47);
    const open=pane&&g>.12&&r<.091;
    const highLight=.22+.78*pool(y-2.86,1.69);
    warm+=glass*bay*(open?.385:pane?.088:.007)*highLight;
    cool+=glass*(pane?.038:.006)*(.54+.46*highLight);
    const sign=o>d+.12&&o<d+1.8&&y>3.13&&y<3.98;
    if(sign){warm+=.02;cool+=.024;}
    const lamps=span(s,roof[0],roof[1],.43)*pool(o-d+.49,2.07)*(.48+.52*pool(gap,1.2));
    const tiles=pool(y-grade(x),.22);
    warm+=tiles*(.013+.045*bay*pool(o,3.4));
    cool+=lamps*(.049*tiles+.047*pool(y-4.53,.61));
    const high=pool(o,.43)*span(y,6.14,21.68,.37);
    const light=.49+.51*Math.cos(1.47*s+.61*y);
    if(i===0) {
      cool+=high*(pane?.061:.014)*(.35+.65*light);
      warm+=high*(pane?.138:.016)*light**2;
    } else if(pane)cool+=high*.027*light;
  }
  return [warm,cool];
}

export const finish=(doc,id)=>bakeEntryLight(doc,id+'_panel',sample);
