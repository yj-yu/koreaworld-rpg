import { grain, mat, bed, oak, cob, tarp } from './north-grain-paint.js';
import { rod, table } from './north-grain-forms.js';
const {sin,cos,PI}=Math,white=0xffffff;

export function fabric(g,w,d,blue=false){
  const x=w/2,z=d/2,paint=blue?tarp:mat;
  // Buckled seams and a corner that has blown back on itself.
  const cols=6,rows=4;
  const point=(i,j)=>[-x+i*w/cols+.021*sin(1.9*i+2*j),
    .034+.009*cos(5*i+4*j)+(i===cols&&j===rows?.093:(i===0&&j===1?.029:0)),
    z-j*d/rows+.019*sin(5*i+4*j)];
  const seam=(p,q)=>{
    g.face([p[0],-.05,p[2]],[q[0],-.05,q[2]],q,p,blue?0x365050:0x9d7546);
  };
  for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
    const [u,v,m,n]=paint,s=m/cols,t=n/rows;
    g.face(a,b,c,e,white,[u+i*s,v+(rows-j-1)*t,s,t]);
    if(!j)seam(a,b);
    if(!i)seam(e,a);
    if(i+1===cols)seam(b,c);
    if(j+1===rows)seam(c,e);
  }
  g.face([x-.33,.063,-z+.174],[x-.16,.122,-z+.24],[x,.15,-z+.014],
    [x-.29,.052,-z+.038],0xb8ac89,[paint[0],paint[1],28,18]);
}

export function spread(g,w,d,barley=false){
  const col=barley?0xe0fec8:0xfff7d4;
  // A swept edge is never quite a straight line.
  const point=(i,j)=>{
    const b=.62*sin(17*i+39*j);
    return [w*(i/10-.5)+.045*b,.072+.007*b+.012*sin(i*.42)*(j===0||j===4?0:1),
      d*(.5-j/4)+.041*sin(13*i-j*5)];
  };
  const skirt=(a,b)=>{
    g.face([a[0],.03,a[2]],[b[0],.03,b[2]],b,a,0xb26c2e,[10,20,35,8]);
  };
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),e=point(i,j+1);
    g.face(a,b,c,e,col,[grain[0]+i*24.6,grain[1]+(3-j)*30.5,24.6,30.5]);
    if(!j)skirt(a,b);
    if(!i)skirt(e,a);
    if(j===3)skirt(c,e);
    if(i===9)skirt(b,c);
  }
  for(let i=0;i<67;i++){
    const x=sin(7.673*i)*w*.47,z=(i&1?1:-1)*(d*.5+.086*sin(i*6.985));
    const y=.07+.007*cos(i*67);
    g.face([x-.017,y,z],[x,y+.009,z+.012],[x+.012,y,z-.012],null,i%3?0xffc038:0xffe397);
  }
}

export function mound(g,r=.39,h=.23){
  function edge(i,q){
    const a=i*PI/7,t=r*(1+.087*sin(i*1.39))*q;
    return [t*cos(a),q===1?.043:.058+h*.68,t*sin(a)*.81];
  }
  for(let i=0;i<14;i++){
    const art=[grain[0]+i*9,grain[1]+(i%2)*29,50,73];
    g.face(edge(i+1,1),edge(i,1),edge(i,.44),edge(i+1,.44),white,art,.7);
    g.face(edge(i+1,.44),edge(i,.44),[-.05,h+.059,.016],null,white,art);
  }
}

export function ears(g){
  for(let i=0;i<20;i++){
    const a=i%5,b=i/5|0;
    const x=(a-2)*.313+.036*cos(i*13),z=(b-1.5)*.126+.013*sin(i*7);
    const y=.102+.009*sin(i*1.54),s=.11+.016*sin(i*.51),v=.04*sin(7*i);
    const left=[x-s,y,z],right=[x+s,y+.008,z+v];
    const c=i%4?white:0xffc769;
    rod(g,left,right,.044,.025,c,cob,6,true);
    rod(g,[x-s-.048,y,z],left,.017,.038,0xe9d5a3,null,5);
    if((i+2)%6===0){
      g.face(left,[x,y+.058,z+.037],[x+s+.064,y+.02,z+.13],null,0xf7dd90);
    }
  }
}

// Neat plugs in shallow wooden boxes between the two harvests.
export function seedlings(g){
  for(const side of [-1,1]){
    const z=.374*side;
    table(g,0,.112,z,1.28,.626,white,bed);
    for(const end of [-1,1]){
      g.box(0,.078,z+end*.321,1.35,.14,.032,white,oak);
      g.box(end*.655,.076,z,.043,.144,.63,white,oak);
    }
    for(let n=0;n<68;n++){
      const x=(n%17-8)*.074,v=z+((n/17|0)-1.5)*.145,t=.156+.063*sin(3.7*n)**2;
      g.face([x,.109,v],[x+.019,t,v+.014],[x-.025,t+.016,v+.04],null,n%2?0x88af43:0x57722b);
      g.face([x,.109,v],[x-.011,t,v-.032],[x+.036,t-.01,v-.045],null,0xa5c65e);
    }
  }
}
