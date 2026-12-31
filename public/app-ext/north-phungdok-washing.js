// The panels and tether points stay in the model. Only put the
// washing and then the cobs out on dry days, in that order in the batch.
import {rod} from './north-moorings.js';
import {flats} from './north-phungdok-plans.js';

const racks=[[0,8.583,1],[1,4.316,2],[1,-4.316,1],[2,-8.583,2],[3,-4.316,0],
  [3,4.316,1],[4,-8.583,1],[4,8.583,2]];
const lines=[[0,-4.316,1],[1,8.583,1],[1,-8.583,0],[2,4.316,1],[3,-4.316,2],[4,8.583,1]];
const corn=[[0,-8.583,1],[1,4.316,1],[2,8.583,0],[3,-8.583,1],[4,-4.316,0]];
const steel=0x818784;
function pose(k,[i,x,level]){
  const [u,v,,y]=flats[i];
  k.place(u+x,y+level*3.064,v+6.245,0);
}
export function* fixtures(k){
  for(const p of racks){
    pose(k,p);
    const edge=(t,b)=>[t,.362+.704*b,.674-.478*b];
    k.face(edge(-.661,0),edge(.661,0),edge(.661,1),edge(-.661,1),0xffffff,[419,201,87,49]);
    for(const t of [-1,1]){
      rod(k,edge(t*.668,0),edge(t*.668,1),.027,0xc2c7c0);
      rod(k,edge(t*.508,.146),[.508*t,.398,-.074],.018,steel);
      rod(k,edge(t*.508,.918),[.508*t,.914,-.074],.016,steel);
    }
    for(const a of [0,1])rod(k,edge(-.675,a),edge(.675,a),.022,0xd9dad2);
    yield;
  }
  for(const p of lines){
    pose(k,p);
    for(const t of [-1,1]){
      rod(k,[t*1.346,1.967,-.613],[t*1.346,2.854,-.613],.017,steel);
      rod(k,[t*1.346,2.093,-.613],[0,2.022,-.613],.009,steel);
    }
    yield;
  }
}

export function* towels(k){
  for(const p of lines){
    pose(k,p);
    for(let i=0;i<4;i++){
      const shade=[0xece5da,0xb8ccd4,0xc4a088,0xbe7e86,0x39637d,0xeeeeee][(p[0]+i*5)%6];
      const x=-.946+i*.645,h=2.034+Math.abs(x)*.052;
      const height=[.705,.879,.653,.754][i],w=i===2?.216:.267;
      const point=(a,b)=>[x+w*a,h-height*b,-.613+.057*b+.071*(a*a-.57)];
      for(let j=0;j<4;j++){
        const l=-1+j*.5,r=l+.5;
        k.face(point(l,1),point(r,1),point(r,0),point(l,0),shade,null,.811);
      }
      for(const t of [-1,1])k.box(x+w*t*.81,h-.02,-.608,.029,.102,.055,0xc1ae6a);
    }
    yield;
  }
}

export function* drying(k){
  for(const p of corn){
    pose(k,p);
    k.box(.234,1.041,-.027,1.662,.076,.38,0xaf7337);
    for(let i=0;i<16;i++){
      const x=.714-i*.081,y=1.084+.091*Math.sin(i*3.613)**2;
      k.front(x,y,-.021,.096,.173,i%3?0xe6a734:0xe2bf52);
      k.box(x,y,-.021,.071,.081,.234,i%3?0xf5b331:0xffce5e);
    }
    yield;
  }
}
