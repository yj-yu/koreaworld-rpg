// The two intersecting green pitches and the recessed light on the
// larger face follow the winter photograph looking down the chair line.
import {glazing} from './north-pegae-roof.js';
const stone=0x827971,wood=0x955437,red=0x813329,pine=0x246145;
const cream=0xeee4cb,glass=0x344f65;

function wing(m,t,b,top,eave,tone){
  const l=-b-.269,z=-2.598,h=6.262,w=2.807,y=1.103;
  const joint=v=>b*(v-top)/(top-eave);
  const cap=(side,x,v)=>[x,v,z+side*w*(h-v)/(h-y)];
  for(const s of [-1,1]){
    const p=cap(s,l,y),q=cap(s,joint(y)+.061,y);
    const r=cap(s,joint(h)+.087,h),a=cap(s,l,h);
    const edge=[l,h-.184,z],end=[l,y-.184,z+s*w];
    const front=[p,q,r,a],band=[p,a,edge,end];
    if(s<0)front.reverse();
    if(s<0)band.reverse();
    m?.face(front,tone);m?.face(band,red);
    if(t)for(let i=0;i<10;i++){
      const x=l+.093+i*.412,v=eave+(top-eave)*Math.max(0,1+x/b)+.131;
      if(v>=h-.243)break;
      t.face([cap(s,x,Math.max(y,v)),cap(s,x+.032,Math.max(y,v)),
        cap(s,x+.032,h),cap(s,x,h)].map(([u,y,z])=>[u,y+.051,z]),pine);
    }
  }
  const x=l+.312;
  m?.face([[x,y-.18,z-w],[x,y-.18,z+w],[x,h-.17,z]],wood);
  m?.block(x+.539,.02,z,1.08,y-.18,2*w,wood);
  m?.pane(x-.048,1.442,z,2.541,1.834,glass,0,1);
  if(t)for(const a of [-1,0,1])t.block(x-.056,1.406,z+1.25*a,.117,1.958,.061,cream);
  t?.block(x-.082,1.211,z,.293,.213,3.066,cream);
}

function steep(m,t,w,d,tone){
  const b=w*.5+.733,a=d*.5+.687,l=.891,h=9.973;
  for(const s of [-1,1]){
    const side=b*s,p=[0,h,a*s],q=[side,l,a*s],u=[side,l,-a*s];
    m?.face([p,q,u,[0,h,-a*s]],tone);
    m?.face([q,p,[0,h-.222,a*s],[side,l-.222,a*s]],red);
    m?.face([u,q,[side,l-.222,a*s],[side,l-.222,-a*s]],pine);
    m?.face([[side,l-.222,a*s],[0,h-.222,a*s],[0,h-.222,-a*s],[side,l-.222,-a*s]],pine);
    m?.face([[0,h,-a*s],u,[side,l-.222,-a*s],[0,h-.222,-a*s]],red);
    if(t)for(let i=0;i<=37;i++){
      const z=-a+.12+(2*a-.254)*i/37;
      const p=(r,v)=>[side*r,h-(h-l)*r+.051,v];
      t.face([p(1,z),p(0,z),p(0,z+.041),p(1,z+.041)],0x276940);
    }
  }
  m?.block(0,h-.099,0,.263,.15,2*a+.133,pine);
  wing(m,t,b,h,l,tone);
  // A frame and a smaller pane share the inclination of the long pitch.
  function lens(r,y,col){
    const z=1.794,point=(i,j)=>[-b*(.529+i*r),h-(h-l)*(.529+i*r)+y,z+j*r*9.84];
    m?.face([point(1,1),point(-1,1),point(-1,-1),point(1,-1)],col);
  }
  lens(.081,.136,0x243f34);lens(.066,.206,glass);
}

export function chalet(m,t,w,d,tone){
  m?.block(0,-5.482,0,w,5.688,d,stone);
  m?.block(0,.071,0,w,1.809,d,wood);
  for(const s of [-1,1]){
    const z=s*d/2;
    m?.face([[-w*s/2,1.846,z],[w*s/2,1.846,z],[0,9.771,z]],wood);
    m?.block(0,.153,z,w+.154,.197,.152,cream);
    for(let i=-2;i<=2;i++){
      if(s>0||i)glazing(m,t,1.651*i,.726,z,1.527,1.962,s);
    }
    for(let i=-1;i<=1;i++)glazing(m,t,1.55*i,3.526,z,1.452,1.644,s);
    t?.block(0,3.005,z,8.53,.233,.162,cream);
    t?.block(0,5.566,z,5.026,.136,.172,cream);
    if(s>0)for(let i=-2;i<=2;i++)glazing(m,t,i*1.784,-1.985,z,1.394,1.196,s);
  }
  steep(m,t,w,d,tone);
  m?.hit(0,0,w,d,9.97);
}
