import {sprigs} from './north-unbong-sprig.js';
const {sin,cos}=Math;

// New conifers by the openwork fence and the corners of the beds.
// Follow the slope under the planting, along the full length of each row.
function pine(k,y,h,seed){
  k.barrel(0,0,[[y-.155,.047,0x5b493a],[y+.716*h,.029,0x795940],[y+.985*h,.011]],6);
  for(let j=0;j<7;j++){
    const r=h*(.267-.029*j);
    const z=y+(.119+.113*j)*h;
    for(let i=0;i<6;i++){
      const a=1.0472*i+j*2.427+seed,c=cos(a),s=sin(a);
      const point=(u,v,w)=>[r*(v*c-u*s),z+w*h,r*(u*c+v*s)];
      const tone=(j+i)%2?0x9cd9b6:0x9fc8bd;
      k.face(point(-.16,0,0),point(.16,0,0),point(.735,.923,.115),
        point(-.653,.938,.124),tone,sprigs[(j+i)%3],.741);
    }
  }
  for(let i=0;i<3;i++){
    const end=(t,j=.842)=>[t*h*sin(i*1.048),y+j*h,t*h*cos(i*1.048)];
    k.face(end(-.095),end(.095),end(.031,1),end(-.026,1),0xb1dad3,sprigs[1]);
  }
}

function shrub(k,y,seed,j){
  for(let i=0;i<4;i++){
    const a=seed+i*1.453,s=sin(a),c=cos(a),h=.331+.064*c;
    const p=(u,v)=>[.317*u*c+.083*v*s,y+.051+h*v,-.317*u*s+.083*v*c];
    k.face(p(-.78,0),p(.78,0),p(.95,1),p(-1,1),j%2?0xc9f69a:0x92be9f,sprigs[i%3],.617);
  }
}

export function* borders(k,{ground,block}){
  const trees=[[-13.093,17.449],[-5.021,17.477],[.173,17.448],
    [13.111,17.432],[-22.04,31.52],[-14.662,31.52],[-4.266,31.52],[3.371,31.52]];
  for(const [i,[x,z]]of trees.entries()){
    const y=ground(x,z);
    k.place(x,0,z,0);
    const h=1.413+.194*sin(i*4.6);
    pine(k,y,h,i*1.659);
    block(x,z,.133,.133,y+h);
    yield;
  }
  for(const side of [-1,1]){
    for(let i=0;i<17;i++){
      const x=-9.472+side*(4.941+i*.509);
      for(const z of [30.989,36.973]){
        const v=z+.095*sin(x*z);
        k.place(x,0,v,0);
        shrub(k,ground(x,v),x*4.165-v,i);
      }
      if(i%3===0)yield;
    }
  }
  k.place(0,0,0,0);
}
