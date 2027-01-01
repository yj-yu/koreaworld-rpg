import {earth} from './north-kangbuk-earth.js';
import {outbuilding} from './north-kangbuk-store.js';
import {plot} from './north-kangbuk-edge.js';
import homes from './north-homes.js';
import {mason} from './north-rajin-masonry.js';
import {survey} from './north-kangbuk-survey.js';
import {plate,run,pitch,crown,mainRoof,finish} from './north-kangbuk-roof.js';

export default Object.assign(draw,homes);
const white=0xede6d7,panel=0x5e4030;
const red=[0xb75340,0xb44d39,0xba5949,0xa74839];
const buff=[0xe2c38b,0xebce9d,0xeacf9f,0xe5c798];
function draw(...args){
  const [building,,near,coll,,,ground]=args;
  const p=survey(building,ground);
  if(!p)return homes(...args);
  const {rear,poly}=p,m=mason(p,args),tone=Math.abs(Math.floor(p.x+p.z))%4;
  const D=rear?1.5:run,h=rear?2.12:plate;
  for(let i=0;i<poly.length;i++){
    const [x,z]=poly[i],[u,v]=poly[(i+1)%poly.length];
    const wall=(l,r,colour)=>m.face([[x,l,z],[u,l,v],[u,r,v],[x,r,z]],colour);
    wall(-1.87,0,0x918879);
    wall(0,h,rear?0xd1b78d:buff[tone]);
  }
  const pane=(x,z,w,y=.81,d=1.47,a=1,b=0)=>{
    m.pane(x-b*.024,y,z+a*.024,w,d,0x6a7478,a,b);
  };
  function door(x,z,w,sign=1){
    w*=sign*.5;
    m.face([[x-w,0,z],[x+w,0,z],[x+w,2.11,z],[x-w,2.11,z]],panel);
  }
  if(rear){
    outbuilding(m);
    const y=2.12+D*pitch,low=2.12-.17*pitch;
    for(const x of [0,16.92]){
      const g=[[x,h,0],[x,h,3],[x,y,1.5]];
      m.face(x?g.reverse():g,white);
    }
    for(const z of [-.17,3.17]){
      const q=[[-.18,y,D],[-.18,low,z],[17.1,low,z],[17.1,y,D]];
      m.face(z>0?q:q.reverse(),0x915441);
    }
    for(const x of [2.98,13.94]){
      pane(x,3,1.39,1.07,.7);
      pane(x,0,.87,1.28,.39,-1);
      door(x+(x<8?2.27:-2.27),3.021,1.59);
    }
  }else{
    mainRoof(m,red[tone]);
    for(const x of [3.9075,12.815])pane(x,9.36,1.94);
    for(const x of [7.12,9.341])pane(x,8.15,1.486);
    for(const x of [1.83,5.93,10.82,14.92])pane(x,0,1.86,.96,1.29,-1);
    for(const x of [0,16.75]){
      const side=x?1:-1,l=x?14.97:0,r=x?16.75:1.78;
      pane(x,2.82,1.5,.89,1.33,0,-side);
      door((l+r)/2,6.249,1.069);
      m.face([[l,h,6.22],[r,h,6.22],[r,h,8.15],[l,h,8.15]],white);
      const span=[[x,2.664,6.22],[x,2.664,8.15],[x,h,8.15],[x,h,6.22]];
      m.face(x?span.reverse():span,white);
    }
    door(8.375,-.018,1.16,-1);
  }
  if(near)finish(m,building.pts,coll,p,rear?h+D*pitch:crown,D);
  if(!rear){
    plot(m,p,ground,near,coll);
    if(near)earth(near,p,ground);
  }
  return true;
}
