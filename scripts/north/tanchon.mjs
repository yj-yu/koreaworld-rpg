// Tanchon Bookshop. The photograph identifies the shop, but gives no address.
// Both adjacent footprints are candidates. Keep the location marked approximate.
import {PI,TAU,cos,sin,hypot,tint} from './model-kit.mjs';

const BOOK=13, TILE=14, ROAD=15;
const iron=0x43483e, green=0x456055, stone=0xd2c6b5;
const variable=n=>{const v=sin(n*12.987+4.112)*24652.31;return v-Math.floor(v);};
const uv=(x,y)=>[(x-2.304)/251.392,1-(y-2.304)/251.392];
function crop(x,y,u,v) {
  return [uv(x,v),uv(u,v),uv(u,y),uv(x,y)];
}
function picture(m,x,z,w,b,t,slot,src,c=0xffffff) {
  const a=x-w/2,d=x+w/2;
  m.face([a,b,z],[d,b,z],[d,t,z],[a,t,z],c,slot,src);
}
const paving=crop(5,5,139,135);
function platform(m,x,z,w,d,y=.12,col=0xffffff,low=-.23,mat=paving) {
  m.tread(x,z,w,d,y);
  if(!m.near)return;
  const a=x-w/2,b=x+w/2,u=z-d/2,v=z+d/2;
  const p=[[a,v],[b,v],[b,u],[a,u]];
  for(let i=0;i<4;i++){
    const [l,t]=p[i],[r,s]=p[(i+1)%4];
    m.face([l,low,t],[r,low,s],[r,y,s],[l,y,t],tint(col,.79));
  }
  const n=mat?Math.ceil(w/5.6):1,k=mat?Math.ceil(d/5.1):1;
  for(let i=0;i<n;i++)for(let j=0;j<k;j++){
    const l=a+w*i/n,r=a+w*(i+1)/n,s=u+d*j/k,t=u+d*(j+1)/k;
    m.face([l,y,t],[r,y,t],[r,y,s],[l,y,s],col,mat?ROAD:0,mat||undefined);
  }
}
function strip(m,x,z,w,d,y,c) {
  const a=x-w/2,b=x+w/2;
  m.face([a,y,z+d/2],[b,y,z+d/2],[b,y,z-d/2],[a,y,z-d/2],c);
}
function bough(m,p,q,r,s,c) {
  // Open, tapered limbs. The small tips are triangles, so no nearly
  // coincident vertices survive the two-centimetre position quantizer.
  const a=Math.atan2(q[2]-p[2],q[0]-p[0]);
  const b=Math.atan2(hypot(q[2]-p[2],q[0]-p[0]),q[1]-p[1]);
  const point=([x,y,z],R,k)=>{
    const u=R*cos(k),v=R*sin(k);
    return [x+u*cos(a)*cos(b)-v*sin(a),y-u*sin(b),z+u*sin(a)*cos(b)+v*cos(a)];
  };
  const n=r>.125?5:3;
  for(let i=0;i<n;i++) {
    const u=i*TAU/n,v=(i+1)*TAU/n;
    if(!s)m.tri(point(p,r,v),point(p,r,u),q,c);
    else m.face(point(p,r,v),point(p,r,u),point(q,s,u),point(q,s,v),c);
  }
}
function crown(m,x,y,z,w,h,d,seed,col) {
  const n=m.near?7:4,phase=seed*3.2;
  const peak=[x+.13*w,y+h,z-.063*d],bottom=[x-.09*w,y-h*.81,z];
  const v=(i,l)=>{
    const t=i*TAU/n+phase+l*.19,s=.76+variable(seed*2+i%n)*.34;
    return [x+w*s*cos(t),y+h*(l?.32:-.24)+.2*h*variable(i%n+seed),z+d*s*sin(t)];
  };
  for(let i=0;i<n;i++) {
    const a=v(i,0),b=v(i+1,0),c=v(i+1,1),d=v(i,1);
    m.tri(a,b,bottom,tint(col,.76));
    if(m.near) {
      m.face(b,a,d,c,tint(col,.83+.21*variable(i+seed)));
      m.tri(c,d,peak,tint(col,1+.14*variable(i+8*seed)));
    }else m.tri(b,a,peak,col);
  }
}
function tree(m,x,y,z,h,k,wash=true) {
  const bark=tint(0x655040,.84+.19*variable(k)),snow=0xd6d1bd;
  const foot=[x,y-.78,z],stub=[x+.04,y+.92,z-.02],fork=[x+.14*cos(k),y+h*.34,z+.12*sin(k)];
  const r=.019*h;
  if(!m.near) {
    m.beam(foot,[x,y+h*.72,z],.029*h,bark,3);
    m.foliage(()=>crown(m,x,y+h*.71,z,h*.298,h*.369,h*.264,k,0x708944));
    return;
  }
  m.rect(x,z,.53,.54,h*.58+y);
  // The armature extends beyond the trunk. Keep the walking camera
  // outside the first fork without adding a wall at pedestrian height.
  m.rect(x,z,h*.57,h*.57,h*.991+y,2.247);
  m.rect(x,z,h*.262,h*.265,h*.984+y,2.221);
  bough(m,foot,stub,r*1.26,r,wash?snow:bark);
  bough(m,stub,fork,r*1.045,r*.77,bark);
  const colours=[0x687f3e,0x697f36,0x819947,0x667e43,0x728f47];
  for(let i=0;i<5;i++) {
    const a=k+i*2.416,s=.9+.18*variable(k+i),u=i===4?.38:s;
    const p=(t,b,q=0)=>[fork[0]+t*h*cos(a+q),y+b*h,fork[2]+t*h*sin(a+q)];
    const bend=p(.116*u,.486+i*.025),arm=p(.222*u,.616+i*.042,.16);
    bough(m,fork,bend,.075,.054,bark);bough(m,bend,arm,.054,.034,bark);
    bough(m,bend,p(.238*u,.62+.059*i,-.28),.035,0,bark);
    bough(m,arm,p(.298*u,.716+i*.046,.35),.028,0,bark);
    bough(m,arm,p(.226*u,.79+i*.046,-.11),.032,0,bark);
    const [a1,b1,c1]=p(.173*u,.646+i*.039,.126);
    m.foliage(()=>crown(m,a1,b1,c1,h*(.128+.048*variable(k-i)),h*(.151+.084*variable(6*k+i)),h*(.116+.061*variable(k+i)),k+i,colours[(i+k)%5]));
  }
}
function scrub(m,x,y,z,w,k) {
  if(!m.near)return;
  bough(m,[x,y-.274*w,z],[x,y+.48*w,z],.054,.027,0x5f513d);
  crown(m,x,y+.42*w,z,.49*w,.58*w,.45*w,k,k%2?0x4c6545:0x526844);
}
function bench(m,x,z,a=0,y=.12) {
  if(!m.near)return;
  m.frame(x,z,a,()=>{
    m.rect(0,-.04,2.32,.72,y+.85);
    for(const s of [-1,1]) {
      m.box(s*.868,0,.17,.518,y-.048,y+.394,0xa9a399);
      m.box(s*.868,-.275,.104,.102,y+.24,y+.894,iron);
    }
    for(let i=0;i<3;i++)m.box(0,.17-.19*i,2.286,.151,y+.36,y+.436,i%2?0x805842:0x915f48);
    for(let i=0;i<2;i++)m.box(0,-.196,2.26,.067,y+.604+i*.144,y+.728+i*.144,0x7c5844);
  });
}

// A hipped roof with a shallow concave profile. Each of the four planes
// keeps the same tile pitch all the way up, including the triangular hips.
function roof(m,w,d,e,h,cap,front) {
  const clay=front?0x847361:0x705e53,shade=front?0xe7e3db:0xc5bbb7;
  const ridge=w/2-cap;
  const lift=t=>e+(h-e)*(t-(m.near?.064*sin(t*PI):0));
  const rim=front?0x847464:0x726258;
  const timber=front?0x3e443b:0x6e5444;
  m.box(0,0,w-.056,d-.042,e-.21,e-.044,timber);
  m.rect(0,0,w+.143,d+.134,h+.22,e-1.221);
  for(let side=0;side<4;side++)m.frame(0,0,side*PI/2,()=>{
    const hw=side%2?d/2:w/2,hd=side%2?w/2:d/2,tip=side%2?0:ridge;
    const fore=side%2?cap:d/2;
    const p=(x,t)=>[x,lift(t),hd-t*fore];
    if(!m.near) {
      if(tip)m.face(p(-hw,0),p(hw,0),p(tip,1),p(-tip,1),clay);
      else m.tri(p(-hw,0),p(hw,0),p(0,1),tint(clay,.89));
      return;
    }
    const length=hw-tip;
    const span=length/Math.max(1,Math.round(length/2.56));
    const rows=4;
    const piece=(a,b,t,u,corner=0)=>{
      const A=p(a,t),B=p(b,t),C=p(b,u),D=p(a,u);
      const to=y=>4+134*(1-y*2+Math.floor(t*2));
      const x=4+248*(b-a)/span;
      const co=[uv(4,to(t)),uv(x,to(t)),uv(x,to(u)),uv(4,to(u))];
      if(corner>0)m.tri(A,B,D,shade,TILE,[co[0],co[1],co[3]]);
      else if(corner<0)m.tri(A,B,C,shade,TILE,co);
      else m.face(A,B,C,D,shade,TILE,co);
    };
    const count=tip?Math.ceil(2*tip/span):0;
    for(let j=0;j<rows;j++){
      const t=j/rows,u=(j+1)/rows;
      const a=hw-length*t,b=hw-length*u;
      piece(-a,-b,t,u,-1);
      piece(b,a,t,u,1);
      for(let k=j+1;k<rows;k++){
        const q=hw-length*k/rows,r=hw-length*(k+1)/rows;
        piece(-q,-r,t,u);
        piece(r,q,t,u);
      }
      for(let i=0;i<count;i++)piece(tip*(2*i/count-1),tip*(2*(i+1)/count-1),t,u);
      // Wrapped cover tiles follow the slope along all four hips.
      const A=p(a,t),B=p(b,u);
      A[1]+=.048;B[1]+=.048;
      m.beam(A,B,.166,rim,6);
    }
    const n=2*Math.ceil(hw/2.61),step=2*hw/n;
    for(let i=0;i<n;i++){
      const x=-hw+(i+.5)*step;
      picture(m,x,hd+.012,step,e-.113,e+.021,TILE,crop(4,145,252,159));
      picture(m,x,hd-.004,step,e-.21,e-.114,ROAD,crop(5,177,138,195),front?0xa2bdba:0xebd2bd);
      if(side===0){
        // Each mouth projects a little beyond the fascia, casting an
        // alternating light and shadow over the first course.
        for(let k=0;k<12;k++) {
          const u=x+step*((k+.31)/12-.5),r=.302*step/12;
          const v=(s,t)=>[u+s*r,lift(t)+.008+(s?0:.051),hd-t*fore];
          const end=-.044/fore,t=.812/fore;
          m.face(v(-1,end),v(0,end),v(0,t),v(-1,t),tint(rim,1.339));
          m.face(v(0,end),v(1,end),v(1,t),v(0,t),tint(rim,.926));
          m.tri(v(-1,end),v(1,end),v(0,end),0x72594a);
        }
      }
    }
    if(!side) {
      const count=Math.ceil(w/1.32);
      for(let j=0;j<count;j++){
        const x=hw*(2*(j+.5)/count-1);
        m.box(x,hd-.51,.12,.89,e-.278,e-.186,0x544639);
      }
    }
  });
  m.beam([-ridge-.156,h+.064,0],[ridge+.156,h+.064,0],.196,rim,m.near?7:4);
  if(!m.near)return;
  m.beam([-ridge,h+.157,0],[ridge,h+.157,0],.094,tint(rim,1.12),5);
  for(const sign of [-1,1]){
    m.beam([ridge*sign,h+.06,0],[(ridge+.191)*sign,h+.212,0],.16,rim,5);
    for(let i=0;i<3;i++)m.box((ridge+.064-i*.151)*sign,0,.072,.241,h-.072,h+.182,rim);
  }
}

// Carved panels above a capped stone base on the shop and pink render
// next door. Side returns and the back keep the same muted material palette.
function elevation(m,w,d,e,front,entry,panes,rear=false) {
  const b=front?.978:.722,t=front?2.954:2.862;
  const slots=panes.map(x=>[x,rear?1.29:front?1.914:1.561,false]);
  if(Number.isFinite(entry))slots.push([entry,front?2.622:2.201,true]);
  const panel=(x,u,y,v)=>{
    if(u-x<.031||v-y<.035)return;
    const n=Math.max(1,Math.ceil((u-x)/(front?5.43:4.8)));
    for(let i=0;i<n;i++){
      const w=(u-x)/n;
      if(front) {
        const rx=62+Math.min(4,Math.max(1,Math.round(w/1.222)))*47.56;
        const ry=138+Math.min(3,Math.max(1,Math.round((v-y)/.974)))*37.54;
        picture(m,x+(i+.5)*w,d,w,y,v,BOOK,crop(62,138,rx,ry),rear?0xe4dcd9:0xdadad8);
      } else picture(m,x+(i+.5)*w,d,w,y,v,TILE,crop(133,167,251,250));
    }
  };
  const solid=(l,r)=>{
    if(front) {
      panel(l,r,.03,b);
      panel(l,r,b,t);
    } else panel(l,r,.03,t);
  };
  panel(-w/2,w/2,t,e-.206);
  let last=-w/2;
  for(const [x,W,door] of slots.sort((a,b)=>a[0]-b[0])){
    const l=x-W/2,r=x+W/2,low=door?.16:rear?1.254:b;
    const z=d-(door?.421:rear?.102:.167);
    solid(last,l);last=r;
    if(!door)panel(l,r,.03,low);
    const edge=front?0x827569:0x9f8a78;
    for(const a of [l,r])m.face([a,low,d],[a,low,z],[a,t,z],[a,t,d],edge);
    m.face([l,t,d],[r,t,d],[r,t,z],[l,t,z],tint(edge,.82));
    const src=rear?crop(145,143,251,215):door?
      (front?crop(157,4,251,130):crop(68,166,126,251)):
      (front?crop(62,5,150,130):crop(4,166,61,251));
    picture(m,x,z,W,low,t,rear?ROAD:front?BOOK:TILE,src);
    if(!door) {
      m.box(x,d-.043,W+.128,.319,low-.081,low+.008,front?0xada193:0xc3aa91);
      if(rear)continue;
      const metal=front?0x374338:0x5b4c41;
      for(const s of [-1,1])m.box(x+s*(W*.5-.042),z+.042,.08,.072,low,t,metal);
      for(const s of front?[0]:[-.164,.164])m.box(x+s*W,z+.059,.069,.083,low,t,metal);
      m.box(x,z+.063,W,.104,t-.569,t-.496,metal);
      m.box(x,z+.046,W,.068,t-.043,t,metal);
      if(front)m.box(x,d+.071,W+.083,.09,low-.053,low-.012,0xcfc3b4);
      continue;
    }
    // An inset door with glazed double lights, brass pulls and a true
    // threshold. The interior beyond the door is closed to the street.
    const wood=front?0x334231:0x654738;
    for(const s of [-1,1]) {
      m.box(x+s*(W*.5-.098),z+.061,.145,.118,low,t,wood);
      m.box(x+s*.041,z+.037,.076,.082,low,t,tint(wood,.859));
      m.box(x+s*.255,z+.134,.054,.054,1.106,1.442,0xc6b18c);
      for(const y of [1.134,1.404])m.box(x+s*.255,z+.076,.052,.125,y-.029,y+.029,0x806847);
    }
    m.box(x,z+.07,W,.102,t-.119,t,wood);
    m.box(x,z+.22,W,.473,-.204,.174,0xb7ae9f);
  }
  solid(last,w/2);
  let a=-w/2;
  for(const u of Number.isFinite(entry)?[entry-(front?1.312:1.106),w/2]:[w/2]){
    const W=u-a,n=Math.ceil(W/5.67);
    for(let i=0;i<n;i++)picture(m,a+W*(i+.5)/n,d+.038,W/n,.08,.416,ROAD,crop(5,231,135,250));
    m.box((a+u)/2,d+.018,W,.101,.402,.463,0xaea293);
    a=entry+(front?1.312:1.106);
  }
  m.box(0,d+.02,w,.129,e-.418,e-.293,front?0x7e7567:0x956e59);
  m.box(0,d+.031,w,.159,e-.302,e-.186,front?0x665745:0x6a5749);
}
// Only the lettering visible on the end panel is used. The book-shaped
// ornament, mast and bracket are separate from the glass and door canopy.
function shopSign(m,x,z) {
  m.box(x,z-.081,.179,.338,3.288,3.525,0x5a5348);
  m.box(x,z,.256,.501,3.457,5.196,0x882920);
  for(const s of [-1,1])m.frame(x,z,s*PI/2,()=>{
    picture(m,0,.15,.459,3.488,5.166,BOOK,crop(5,6,55,215));
  });
  if(!m.near)return;
  m.rect(x,z,.486,.723,5.434,3.196);
  for(const s of [-1,1]) {
    m.box(x,z+s*.251,.276,.044,3.384,5.209,0x7e3425);
    m.box(x+s*.156,z+.282,.051,.056,3.164,5.342,0x566663);
    for(const y of [3.55,4.307,5.029])m.box(x,z+s*.284,.24,.041,y,y+.044,0xa88a6b);
  }
  m.box(x,z+.312,.42,.115,4.65,5.02,0x4a7877);
  for(const s of [-1,1]) {
    m.frame(x+s*.126,z+.387,-s*.29,()=>{
      picture(m,0,0,.269,4.671,5.016,BOOK,crop(s<0?6:30,225,s<0?30:54,248));
    });
  }
  m.box(x,z-.663,.094,.897,3.729,3.812,iron);
  m.beam([x,3.32,z-.248],[x,3.742,z-.928],.06,iron);
  m.box(x,z+.282,.058,.078,5.046,5.349,0xa3a096);
}

function porch(m,x,z,front) {
  const w=front?4.51:3.379,d=front?1.715:1.196,y=front?3.011:2.895;
  m.box(x,z+d/2,w,d+.126,y,y+.298,front?0x8e8070:0xbea38c);
  if(front)shopSign(m,x+w*.346,z+d+.043);
  if(!m.near)return;
  m.rect(x,z+d*.5,w+.21,d+.25,y+.388,2.245);
  m.rect(x,z+d*.49,w+.057,.194,y+.394,2.241);
  m.box(x,z+d/2,w+.147,d+.226,y+.239,y+.324,0x73665b);
  m.box(x,z+d/2,w-.128,d+.063,y-.061,y+.034,0x6c6255);
  if(front) {
    for(let i=0;i<3;i++)picture(m,x+w*(i-1)/3,z+d+.086,w/3,y+.006,y+.231,ROAD,crop(4,145,134,169));
  }
  for(const s of [-1,1]) {
    const u=x+(w*.5-.292)*s,v=z+d-.617,r=front?.386:.266;
    m.rect(u,v,r+.164,r+.167,y+.017);
    m.box(u,v,r+.094,r+.102,-.11,.374,0x8b8174);
    m.box(u,v,r,r,.341,y+.026,front?0xb7aea3:0xc8af9e);
    m.box(u,v,r+.121,r+.109,y-.166,y+.009,0x988b7d);
    if(front)for(let i=0;i<4;i++) {
      const b=.713+i*.596;
      m.box(u,v,r+.029,r+.027,b,b+.041,0x81766b);
    }
  }
  // Shallow lamps light the two door panels, clear of the walking volume.
  m.box(x,z+.794,.795,.323,y-.126,y-.042,0x625d51);
  m.face([x-.348,y-.141,z+.668],[x+.348,y-.141,z+.668],[x+.348,y-.141,z+.919],[x-.348,y-.141,z+.919],0xffffff,ROAD,crop(148,224,189,247));
}

function shopHouse(m,front) {
  const w=front?26.028:24.721,d=front?9.056:13.908,e=front?4.159:3.787;
  const entry=front?-5.811:-2.167;
  const panes=front?[-10.545,-1.898,1.438,4.877,8.316]:[-11.033,-8.09,-5.146,1.412,5.022,8.609];
  const col=front?0xb3aba0:0xc9af9a;
  const z=d/2;
  roof(m,w+1.781,d+1.581,e,front?6.345:6.38,front?3.68:4.77,front);
  if(!m.near) {
    m.box(0,0,w,d,-.21,e-.119,col);
    for(const x of panes)picture(m,x,z+.021,front?1.914:1.561,front?.976:.72,front?2.952:2.862,front?BOOK:TILE,
      front?crop(62,5,150,130):crop(4,166,61,251));
    picture(m,entry,z+.021,front?2.622:2.201,.098,2.916,front?BOOK:TILE,
      front?crop(157,4,251,130):crop(68,166,126,251));
  } else {
    m.rect(0,0,w+.287,d+.255,e+1.23);
    m.box(0,0,w-.458,d-.936,-.312,e-.143,tint(col,.82));
    m.box(0,0,w-.012,d-.022,-.309,.072,0x958570);
    elevation(m,w,z,e,front,entry,panes);
    m.frame(0,0,PI,()=>elevation(m,w,z,e,front,NaN,front?[-10.13,-6.06,-2.01,2.01,6.06,10.13]:[-9.47,-4.72,0,4.72,9.47],true));
    for(const s of [-1,1]) {
      m.frame(0,0,s*PI/2,()=>{
        const openings=front?[-1.657,1.676]:s>0?[-4.67]:[-3.69,.02,3.69];
        elevation(m,d,w/2,e,front,NaN,openings,true);
        for(const u of [-1,1])picture(m,(z-1.38)*u,w/2+.046,.596,e-.99,e-.652,ROAD,crop(199,222,251,251));
      });
      // Downpipes bend back below the eaves and terminate at the plinth.
      for(const s2 of [-1,1]){
        const x=(w/2-.368)*s,a=(z+.152)*s2;
        m.beam([x,.173,a],[x,e-.583,a],.091,0x595d52,6);
        m.beam([x,e-.583,a],[x,e-.178,a+s2*.53],.094,0x53594f,6);
        for(const y of [.59,2.478])m.box(x,a,.121,.137,y,y+.059,0x897f71);
      }
      m.box(0,(z+.75)*s,w+1.734,.141,e-.183,e-.061,front?0x4e594f:0x665249);
    }
  }
  porch(m,entry,z,front);
}
// White square piers, thin pickets and circular ironwork. Low barriers use
// their own heights, so that a raised camera can see over the rail.
function pier(m,x,z,w,h) {
  m.box(x,z,w,w+.037,-.052,h,0xefe8d8);
  if(!m.near)return;
  m.rect(x,z,w+.127,w+.138,h+.088);
  m.box(x,z,w+.105,w+.132,.105,.273,0xaca99c);
  m.box(x,z,w+.047,w+.086,h-.087,h+.026,0xf8f3df);
  m.box(x,z,w-.051,w-.008,h+.022,h+.063,0xf7efde);
}
function rail(m,x,z,y,l) {
  m.rect(x,z,.176,l+.125,y+.078);
  m.beam([x,y,z-l/2],[x,y,z+l/2],.068,green,6);
  for(const s of [-1,1]) {
    const a=z+(l*.5-.058)*s;
    m.beam([x,.14,a],[x,y,a],.055,green,5);
    m.box(x,a,.154,.156,.15,.256,0x6b6859);
    m.disc(x,a,.052,y-.098,y+.009,0x405046,6);
  }
}
function panel(m,x,z,w,a) {
  m.frame(x,z,a,()=>{
    m.rect(0,0,w+.06,.169,1.237);
    for(const y of [.322,.44,1.087,1.167])m.box(0,0,w,.056,y-.026,y+.026,green);
    for(let i=0;i<=8;i++){
      const X=w*(i/8-.5);
      if(i===0||i===8||i===4)m.box(X,0,.061,.067,.291,1.207,green);
      else m.beam([X,.333,0],[X,1.173,0],.039,0x384f44);
    }
    const loop=(x,y,r,n)=>{
      const pt=(i,r)=>[x+r*cos(i*TAU/n),y+r*sin(i*TAU/n),.031];
      for(let i=0;i<n;i++)m.face(pt(i,r),pt(i+1,r),pt(i+1,r-.032),pt(i,r-.032),0x416154);
    };
    for(let k=1;k<=3;k++)loop(w*(k/4-.5),.76,.114,10);
    for(let i=1;i<=5;i++)loop(w*(i/6-.5),.254,.08,8);
    m.box(w/2-.12,.05,.169,.063,.839,.922,0x677360);
  });
}
function fence(m,l,r,z,n) {
  for(let i=0;i<=n;i++)pier(m,l+(r-l)*i/n,z,i&&i!==n?.259:.497,i&&i!==n?1.154:1.274);
  if(!m.near) {
    m.box((l+r)/2,z,r-l,.11,.042,.28,0x796e5b);
    m.beam([l,.973,z],[r,.973,z],.072,iron);
    return;
  }
  m.rect((l+r)/2,z,r-l,.144,1.233);
  for(const y of [.29,.93])m.beam([l,y,z],[r,y,z],.043,iron);
  m.box((l+r)/2,z,r-l,.202,.106,.261,0x968673);
  for(let i=0;i<n;i++){
    const a=l+(r-l)*i/n+(i?.129:.245),b=l+(r-l)*(i+1)/n-(i===n-1?.245:.129);
    const k=Math.ceil((b-a)/.217);
    for(let j=1;j<k;j++){
      const x=a+(b-a)*j/k,y=1.164+.014*(j%2);
      m.beam([x,.214,z],[x,y-.051,z],.031,0x3b3730,3);
      for(const sign of [-1,1]) {
        const v=s=>[x+s*.049,y-.014,z+s*sign*.031];
        const c=sign===1?0x4f4b40:0x342e25;
        m.face([x,y-.089,z],v(1),[x,y+.077,z],v(-1),c);
      }
    }
  }
}

function causeway(m,l,r) {
  if(!m.near)return;
  const x=(l+r)/2,w=r-l;
  platform(m,x,9.559,w,2.252,.178,0xded0b8,.078,null);
  for(const x of [l+.098,r-.098]){
    m.box(x,9.563,.153,2.206,.173,.254,0xb8ab90);
    rail(m,x,9.943,1.098,1.132);
  }
  strip(m,x,10.612,w-.354,.066,.198,0xeee1cd);
  for(const z of [8.647,9.659])strip(m,x,z,w-.365,.036,.198,0xb6a792);
}

function channel(m,l,r) {
  if(!m.near)return;
  const a=l+.357,b=r-.357;
  const n=Math.ceil((b-a)/2.84);
  for(const z of [8.524,10.54])m.box((a+b)/2,z,b-a,.118,.103,.208,0x958574);
  for(let i=0;i<n;i++){
    const u=a+(b-a)*i/n,v=a+(b-a)*(i+1)/n;
    m.face([u,.142,10.51],[v,.142,10.51],[v,.142,8.55],[u,.142,8.55],0xfff3e0,ROAD,crop(145,5,250,134));
  }
  for(let i=0;i<n*2;i++){
    const x=a+.23+variable(i+l)*(b-a-.46),z=(i%2?9.71:8.74)+.389*variable(i-l);
    const r=.073+variable(i-2*l)*.107;
    m.ring(x,z,r*1.24,r,.129,r*.72,r*.51,.168+r*.541,tint(0x877462,.8+.41*variable(l-i)),5,0x94816e,i);
  }
}

function yard(m) {
  if(m.near) {
    platform(m,18.09,8.389,70.94,8.062);
    platform(m,37.591,2.959,29.164,2.798,.124,0xf5f0e9);
    platform(m,18.91,-5.13,4.224,18.976,.112,0xe7e4dd);
    // A dropped outer edge keeps both the road and the footway unobstructed.
    platform(m,18.094,12.554,70.928,.268,.06,0xa7947d,-.158,null);
    for(const x of [-17.261,53.413])strip(m,x,8.455,.124,7.903,.143,0xc1b09a);
  } else {
    strip(m,18.09,8.389,70.94,8.062,.118,0xc1b097);
    strip(m,18.91,-5.13,4.224,18.976,.112,0xb4a183);
  }
  for(const [l,r,n] of [[-16.808,-7.479,2],[-1.297,16.38,4],[21.486,32.883,3],[37.606,53.054,4]]){
    fence(m,l,r,9.39,n);
    channel(m,l,r);
  }
  causeway(m,-7.26,-1.478);
  causeway(m,33.11,37.358);
  if(!m.near)return;
  // Exposed hinge bands tie the two gate panels to the white piers.
  for(const [x,z] of [[-7.717,9.209],[-1.552,9.306],[32.883,9.081],[37.606,9.078]]){
    for(const b of [.423,1.039])m.box(x,z,.114,.442,b,b+.071,iron);
  }
  // An open left leaf and a partially closed right leaf leave the door
  // centreline and both walking offsets free.
  panel(m,-3.086,9.397,2.941,-.046);
  panel(m,-8.852,8.961,2.263,.041);
  panel(m,32.077,8.954,1.673,.164);
  panel(m,38.447,8.911,1.693,-.168);
}

// The trees and resting place are estimates. Keep them back from the
// photographed run of windows, leaving both ends of the lane open.
function margins(m) {
  for(const [x,z,w,d,n] of [[15.65,.361,2.32,7.853,1],[21.688,.317,1.157,6.846,2],[-15.276,-1.311,1.862,9.46,3]]){
    if(m.near) {
      m.box(x,z,w,d,-.167,.115,0xafa48d);
      m.rect(x,z,w+.064,d+.075,.928);
      for(const s of [-1,1])m.box(x+s*(w*.5-.067),z,.129,d,.093,.193,0xc5bda7);
      for(let i=0;i<5;i++){
        const u=x+(variable(i+n)-.5)*(w-.622),v=z+d*(i-2)*.178;
        scrub(m,u,.124,v,.593+.29*variable(v),n*5+i);
      }
    }
    m.turf(()=>strip(m,x,z,w-.161,d-.116,.138,0x859050));
  }
  bench(m,16.331,-7.782,-PI/2,0);
  bench(m,21.628,-10.82,PI/2,0);
  for(const [i,x,z,h] of [[1,15.46,-1.97,5.649],[2,21.791,-9.034,6.574],[3,-15.32,-3.457,6.112],[4,7.13,-8.279,5.941]])tree(m,x,.033,z,h,i+41);
}

export function tanchon(m) {
  yard(m);
  shopHouse(m,true);
  m.frame(37.699,-4.523,.042612,()=>shopHouse(m,false));
  margins(m);
  if(!m.near)return;
  for(const [x,z,h] of [[-8.209,5.925,7.49],[33.05,3.93,7.082]]){
    m.rect(x,z,.233,.235,h);
    m.disc(x,z,.12,.076,.621,0x7c7665,6);
    m.beam([x,.53,z],[x,h,z],.048,0x625d4c,6);
    for(const y of [.744,h-.31])m.disc(x,z,.046,y,y+.072,0x736e5b,6);
  }
}
