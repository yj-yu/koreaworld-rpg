// Chongsan-ri, west side of the street running down from the tower.
// Only the four facades and their doors follow the surveyed outlines.
// Position of the signs, drying strips and lane furniture is estimated.
import {workshop,footprint,plotHeight} from './north-display-kit.js';
import {sheds,house,blueDoors,whiteDoors} from './north-chongsan-line.js';
import {skinned,reach} from './north-pedestrian.js';
import {rings} from './north-arm-poses.js';
import {sheet,paving,islander} from './north-sinuiju-kit.js';
import {rod} from './north-moorings.js';

const {abs,min,max,cos,sin,hypot,PI,floor,round,sqrt}=Math;
const rad=PI/180,tau=2*PI,sides=[-1,1];
const white=0xf6f4ed,cream=0xece4cf,cement=0xcac1ae,stone=0xb6a893,brown=0x846951;
const ash=0x918574,rock=0x766a59,soot=0x262421,grey=0x5d594f,steel=0x95938a;
const blue=0x2279a4,sky=0x62a6bc,teal=0x516f6b,oxide=0x63342b;
const green=0x80a581,jade=0x67906d,lime=0xf2efe5,coal=0x343937;
const rear={x:-130043.152,z:-151109.547,angle:110.34605};
const canopy=[450,190,59,54];
const atlas=256,blank=[507,248,0,0],slab=[3,3,207,103],flags=[217,3,112,103];
const old=[336,3,82,63],wicking=[336,72,82,34],render=[425,3,84,103];
const roofing=[3,112,157,50],glass=[167,112,72,65],kernels=[246,112,135,71];
const leaf=[388,112,55,64],crack=[450,112,59,65],needle=[3,169,70,84],branch=[79,169,81,41],grass=[79,216,81,37];
const cob=[167,184,72,69],burlap=[246,190,107,63],weave=[360,190,72,63];
const threshold=.547; // compound datum + 22 cm at the shop door

// The sign is written one character to a plate. Each stroke has its
// own pressure profile and a deep red enamel edge under the face.
function sign(k,x,i,z){
  const red=[0xb6131a,0xc0201c,0xb4171c,0xb91c19][i],edge=0x85101b;
  const base=threshold+3.572;
  const at=(a,b,v)=>[x+.688*(a-.5),base+.852*b,z+v];
  function band(l,r,w,t){
    const front=.093+t,back=.006;
    const side=(a,b)=>k.face(at(...a,back),at(...b,back),at(...b,front),at(...a,front),edge,null,.62);
    if(w)side(r[0],l[0]);
    for(let j=1;j<l.length;j++){
      const a=l[j-1],b=l[j],c=r[j],d=r[j-1];
      const p=at(...a,front),q=at(...b,front),s=at(...c,front),v=at(...d,front);
      k.face(p,q,s,v,red,null,.92);
      side(a,b);side(c,d);
    }
    if(w)side(l.at(-1),r.at(-1));
  }
  let lift=0;
  const brush=(...points)=>{
    const l=[],r=[];
    for(let j=0;j<points.length;j++){
      const [a,b,w]=points[j],p=points[max(0,j-1)],q=points[min(j+1,points.length-1)];
      const du=q[0]-p[0],dv=q[1]-p[1],f=.5*w/hypot(du,dv);
      l.push([a+dv*f,b-du*f]);r.push([a-dv*f,b+du*f]);
    }
    band(l,r,true,lift+=.0019);
  };
  const ring=()=>{
    const loop=inside=>Array.from({length:17},(_,i)=>{
      const a=tau*(i%16)/16;
      return [.514+(inside?.191:.336)*cos(a)-.043*sin(a),
        .205+(inside?.081:.196)*sin(a)+(inside?.006:.018)*cos(a)];
    });
    band(loop(false),loop(true),false,.013);
  };
  const siot=(u=.353)=>{
    brush([u-.104,.869,.064],[u,.821,.185],[u-.027,.688,.161],
      [u-.112,.553,.137],[u-.254,.426,.124],[u-.326,.414,.048]);
    brush([u-.027,.673,.107],[u+.055,.603,.124],[u+.171,.495,.153],[u+.255,.495,.068]);
  };
  if(i===1||i===2){
    // ㅅ followed by ㅏ. Let the downstroke hook in a little.
    siot();
    brush([.629,.96,.061],[.728,.911,.19],[.727,.682,.157],[.729,.44,.148],[.696,.335,.071]);
    brush([.749,.657,.098],[.88,.693,.135],[.994,.664,.061]);
  }else{
    if(i===0)brush([.186,.94,.049],[.303,.902,.158],[.395,.85,.088]);
    brush([.052,.78,.062],[.134,.749,.15],[.337,.786,.148],[.51,.824,.146],[.57,.777,.055]);
    brush([.359,.748,.147],[.293,.619,.171],[.163,.507,.123],[.024,.441,.047]);
    brush([.299,.654,.102],[.385,.567,.113],[.532,.474,.136],[.573,.465,.056]);
    // ㅓ
    brush([.674,.954,.066],[.788,.9,.191],[.806,.618,.16],[.783,.378,.106]);
    brush([.531,.621,.068],[.615,.592,.129],[.782,.626,.118]);
  }
  if(i===0||i===2)ring();
  if(i===1){
    brush([.156,.355,.085],[.246,.289,.174],[.242,.109,.137]);
    brush([.191,.105,.096],[.305,.081,.146],[.708,.119,.131],[.898,.106,.096]);
  }
  if(i===3){
    brush([.164,.334,.071],[.264,.294,.169],[.289,.074,.153]);
    brush([.259,.302,.106],[.731,.351,.149],[.849,.313,.061]);
    brush([.778,.344,.127],[.733,.066,.167]);
    brush([.238,.071,.107],[.518,.084,.122],[.786,.096,.118]);
  }
}

// Top step is continuous through the recess. The two pulls and the two
// notices on the left are fixed to the glass, behind the plaster face.
function* entrance(k,tread){
  const y=threshold;
  const landing=(Y,d,w,index)=>{
    const h=Y+.23-index*.015;
    k.box(0,Y-h*.5,d*.5-.062,w,h,d+.124,cement,old);
    k.front(0,Y-.045,d+.014,w-.023,.085,stone,old);
    for(let j=-2;j<=2;j++)k.front(j*.93-.31,Y-.093,d+.02,.017,.172,ash);
    tread(0,0,0,w*.5,-.16,d,Y);
  };
  landing(y-.398,1.538,4.861,0);
  landing(y-.197,1.175,4.821,1);
  landing(y,.807,4.796,2);
  k.box(0,y+.045,-.066,3.042,.09,.217,ash);
  for(const s of sides){
    k.box(s*.108,y+1.163,-.052,.044,.672,.046,steel);
    for(const d of [-1,1])k.box(s*.108,y+1.163+.251*d,-.084,.059,.067,.124,ash);
    k.box(s*.497,y+.102,-.114,.846,.081,.046,steel);
  }
  for(const t of [0,1]){
    k.front(-1.193,y+1.467+t*.275,-.12,.452,.192,t?cream:0xd7ac73);
    for(let i=0;i<3;i++)k.front(-1.197,y+1.502+t*.275-i*.043,-.114,.316-.05*i,.019,ash);
  }
  yield;
  // Concrete awning, drip lip and the feet of four separate signboards.
  k.box(0,y+3.217,.696,5.266,.243,1.652,lime,render);
  k.box(0,y+3.316,1.515,5.289,.115,.074,white,render);
  k.box(0,y+3.392,1.048,3.548,.086,.163,cement);
  for(const s of sides)k.box(2.132*s,y+3.032,.29,.246,.184,.624,cement,old);
  for(let i=0;i<4;i++){
    const x=.851*(i-1.5),w=.793,h=1.016,t=y+3.989;
    k.box(x,y+3.458,1.048,.577,.152,.082,ash);
    k.box(x,t,1.048,w,h,.087,i===0?0xc4d5df:0xcadbe4);
    k.box(x-.019,t+.018,1.101,w-.036,h-.036,.037,i%2?0xd3e0eb:0xd5e1eb);
    sign(k,x,i,1.114);
    yield;
  }
  for(const s of sides){
    const x=12.252*s;
    k.box(x,y+3.579,.054,.237,7.158,.168,0xc3c2bd,render);
    for(const d of [-1,1])k.box(x+d*.143,y+3.573,.12,.043,7.138,.055,cement);
    for(const d of [2.13,5.48,8.76]){
      const u=d*s;
      k.box(u,y+3.589,.071,.319,7.151,.159,0xc1bfbb,render);
      k.box(u,y+3.602,.133,.326,.29,.064,white);
    }
  }
}

function* paint(T){
  const {area,finish}=sheet(T,atlas,0x913e71);
  // Staggered flagstones, a narrow strip of paving at the door, then
  // a rectilinear grid in the court. Break the repeats with stains.
  for(const art of [slab,flags]){
    const apron=art===slab;
    yield* area(art,(x,y,g)=>{
      const k=floor(y/17.26),a=x+(apron&&k%2?13:0);
      const i=floor(a/26),u=a%26,v=y%17.26;
      const tone=sin(i*55+k*174)*18+13*cos(i*91-k*31);
      const edge=u<1||v<.76;
      const wear=16*sin(.089*x+.138*y)*cos(.26*x-.32*y)+7*sin(x+.25*y);
      const t=181+23*g+wear+(edge?-45:u<2||v<2?21:tone);
      return [t,10+tone*.23,1,-12+tone*.06];
    });
  }
  yield* area(old,(a,b,g)=>{
    const drip=9*cos(a*.47+sin(b*.15))+7*cos(a*.77)+9*sin(b*.039+a*.027);
    return [199+g*35+drip+b*.4,0,-3,-7];
  });
  yield* area(render,(a,b,g)=>{
    const drip=7*cos(a*.309+sin(b*.04))+4*cos(a*.92)+6*sin(b*.091+a*.099);
    return [238+g*16+drip,0,-1,-4];
  });
  yield* area(roofing,(a,b,g)=>{
    const u=a*12/157,v=b*4/50;
    const x=u%1-.5,y=(v+.081*cos(tau*x)+.035*sin(4*u))%1;
    const row=sin(85*floor(u)+67*floor(v))*.5;
    const t=175+13*row+22*g+28*cos(tau*x)+(y<.16?-43:y>.85?20:0);
    return [t,8,3,-5];
  });
  yield* area(glass,(a,b,g)=>{
    const dust=7*cos(.26*a+4*cos(.074*b))+4*g+3*sin(.65*a);
    const line=abs(b-42+3*cos(.27*a)+.14*a);
    const sky=b<35-.14*a?16:0;
    const t=186+sky+1.6*dust+16*max(0,1-.37*line);
    return [t,-6,3,7];
  });
  yield* area(crack,(a,b,g)=>{
    const y=.04*a+.028*b;
    const p=cos(.138*a+.37*b+.43*cos(b*.23))+.6*sin(a*.11+b*.57);
    const damp=max(0,.33-b*.007)*114*(.51+.49*cos(a*.48+sin(y)));
    return [195+g*25+p*10-damp,3,1,-2];
  });
  // Five uneven lobes and pale radiating veins. Mip edges have the
  // same green as the face to avoid a white fringe against the fascia.
  yield* area(leaf,(a,b,g)=>{
    const x=(a+.5)/55-.5,y=(b+.5)/64-.434;
    const r=hypot(x,y),theta=Math.atan2(x,y),t=abs(theta);
    const stem=max(0,1-abs(x)*51)*(y<-.188?1:0);
    const lobes=.36+.136*cos(5*theta)+.03*cos(theta)+.013*sin(23*theta);
    const notch=y<-.207&&abs(x)<.682*(-.207-y);
    const inside=r<lobes&&!notch;
    const vein=(dx,dy)=>abs(x*dy-(y+.253)*dx)<.0135&&x*dx+(y+.253)*dy>0;
    const lines=vein(0,1)||vein(.62,.57)||vein(-.62,.57)||vein(.84,-.16)||vein(-.84,-.16);
    const tone=199+g*23+15*sin(t*15)+24*r+(lines||stem?46:0);
    return [tone,5,0,-9,inside||stem?255:0];
  });
  // A patch of smaller, partly occluded leaves behind the big ones.
  // The alpha holes break up the shadow on the whitewash.
  const patch=[];
  for(let i=0;i<20;i++)patch.push([.131+.183*(i%5)+.041*cos(i*7),
    .159+.223*floor(i/5)+.036*sin(i*13),.126+.034*cos(9*i),i*2.19]);
  yield* area(canopy,(a,b,g)=>{
    let t=105+g*38,alpha=0;
    for(const [x,y,r,tilt]of patch){
      const u=a/59-x,v=b/54-y,d=hypot(u,v),s=Math.atan2(u,v)+tilt;
      if(d>min(x,y,1-x,1-y)+.005||d>r*(.87+.28*cos(5*s)+.07*sin(21*s)))continue;
      t=150+32*cos(tilt*1.3)+28*d/r+16*g+7*cos(39*s);
      alpha=255;
    }
    return [t,8,0,-13,alpha];
  });
  // Two complete rolls. The shadow of the lower lip falls across a
  // recessed white panel. A small circular boss joins each pair.
  yield* area(weave,(a,b,g)=>{
    const u=(a%36+.5)/36,w=u-.5,y=(b+.5)/63;
    const d=hypot(min(u,1-u)*1.6,(y-.423)*.93);
    const lip=.917-w*w*1.907;
    const arch=lip-y,top=y<.277;
    const band=arch<.074||arch>.206&&arch<.244;
    const center=d<.202;
    const t=center?182+48*cos(d*63)+g*12:
      top?201+30*cos(y*11)+g*18:
      175+(band?39:0)+g*18+23*cos(arch*14.4);
    return [t,-9,5,-4,center||arch>0?255:0];
  });
  // A mix of light and dark kernels. Fade to a scattering on the long
  // edges only. End-to-end panels can form one uninterrupted drying row.
  yield* area(kernels,(x,y,g)=>{
    const d=min(y,70-y)+2.2*sin(.139*x)+1.41*cos(.448*x);
    const warm=17*cos(.76*x-.83*y)+11*sin(.37*y+.069*x);
    const q=222+g*67+warm+5*sin(y*2.66);
    return [q,27,-14,-78,g*4+d>=3?255:0];
  });
  // A single face of one ear, with staggered rows of kernels that
  // narrow to a point. The root end shows a small pale pith.
  yield* area(cob,(x,y,g)=>{
    const j=floor((y+2)/18),u=(x*.285+j*.5)%1-.5,v=(y+2)%18/18-.5;
    const r=u*u*.74+v*v;
    const tone=18*cos(floor(x*.285+j*.5)*5.7+13*j)+21*g;
    const t=203+tone+32*(1-3*r)-38*(r>.21?1:0);
    return [t,21,-18,-66,255];
  });
  yield* area(burlap,(x,y,g)=>{
    const t=212+22*g+5*sin(x*1.79)*sin(y*2.03)-18*cos(x*.137+y*.311)*sin(y*.36);
    const band=(x>2&&x<5||y>57&&y<60);
    return [t,5,band?-65:-1,band?-82:-13];
  });
  // Outer tips of a cypress bough, seen against the sky.
  yield* area(needle,(x,y,g)=>{
    const u=x/34.5-1,v=y/83;
    const f=sin(41*v-1.7*abs(u)+Math.sign(u))*.14+sin(157*v+u)*.076+g*.158;
    const w=sqrt(v)*(.38+.72*v)+f*.87;
    const tip=1-.154*abs(u)+.048*sin(12*u)+.056*g;
    const a=abs(u)<w&&v<tip?255:0;
    const light=132+61*abs(u)+59*(1-v)+g*48+sin(v*71-7*abs(u))*17;
    return [light,-8,4,-13,a];
  });
  // A loose cluster of small leaves with holes at the centre.
  const sprays=Array.from({length:37},(_,i)=>{
    const t=i*2.4,r=.063*sqrt(i);
    return [.5+r*cos(t),.49+r*sin(t),.101+.041*cos(39*t),t];
  });
  yield* area(branch,(x,y,g)=>{
    let t=123,a=0;
    for(const [p,q,r,s]of sprays){
      const dx=x/80-p,dy=y/40-q,d=dx*dx+dy*dy;
      if(d>r*r*(.82+.35*sin(95*dx+s)+g*.44))continue;
      t=151+51*cos(s*5)+27*g+44*d/(r*r);
      a=255;
    }
    return [t,6,2,-6,a];
  });
  yield* area(grass,(x,y,g)=>{
    const u=x+sin(x*.064+1.47)*y*.22+g*.42;
    const w=2+1.2*(1-y/36),i=floor(u/3.23),t=.52+.36*sin(i*7.12);
    const a=y/36+.176>t&&abs(u-3.23*(i+.5))<1.71/w+.61*y/36?255:0;
    return [207+32*cos(i*45.17)+23*g,11,1,-14,a];
  });
  // Rising damp along the bottom of the whitewash. At the top the
  // pigment breaks up into small vertical streaks over the plaster.
  yield* area(wicking,(a,b,g)=>{
    const line=sin(.101*a+sin(.151*b))+.52*sin(a*.31+.083*b);
    const runs=.69+.14*cos(a*1.91)+.22*sin(.39*a+.91*cos(a*.75))+.27*sin(.052*a);
    const rise=max(0,(b-3)/30+.11*line);
    const soil=(rise**1.23)*max(.02,runs+.33*g);
    const t=255-min(112,soil*77+19*abs(g)*rise+6*rise*line);
    return [t,6*soil,0,-9*soil,b<5+3*line?0:255];
  });
  return finish();
}

// Extend the front slope with a coloured board below the cement tiles.
// Ridges and overlaps share the same profile across all three buildings.
function* eaves(k,w,h,pitch,lip,t,colour){
  const n=round(w/2.8);
  k.box(0,h-pitch*lip-.087,lip*.55,w+.473,.219,lip*1.12,t,old);
  k.box(0,h-pitch*lip-.054,lip+.018,w+.518,.074,.067,t===blue?blue:teal);
  for(let j=0;j<n;j++){
    const a=(w+.54)*(j/n-.5),b=a+(w+.54)/n;
    const point=(x,z)=>[x,h-pitch*z+.019,z];
    k.face(point(a,lip+.111),point(b,lip+.111),point(b,-.344),point(a,-.344),colour,roofing);
    for(let m=0;m<12;m++){
      const x=a+(b-a)*(m+.5)/12,dx=.39*(b-a)/12;
      const q=(u,v,dy=0)=>[x+u,h+.019+dy-pitch*v,v];
      const l=lip+.119,r=lip-.181;
      const mid=q(0,l,.054),rear=q(0,r,.054);
      k.face(q(-dx,l),mid,rear,q(-dx,r),colour,old,.81);
      k.face(mid,q(dx,l),q(dx,r),rear,colour,old,.86);
      k.face(q(-dx,l),q(dx,l),mid,null,ash);
    }
    yield;
  }
  for(const s of sides){
    const a=s*(w*.5+.193);
    rod(k,[a,h+.194,-.257],[a+s*.064,h+.109-pitch*lip,lip+.122],.075,colour);
    k.box(a+s*.064,h+.107-pitch*lip,lip+.122,.15,.203,.13,cement);
  }
}

function* windows(k,ground){
  // Dust on the lower panes and the two leaves of the double door.
  const pane=(a,b,u,v,tone)=>k.front((a+b)/2,(u+v)/2,-.151,b-a,v-u,tone,glass,.739);
  const y=threshold;
  for(const s of sides){
    const a=s*.437,b=s*1.19;
    pane(a-.374,a+.374,y+.58,y+2.14,0x425051);
    pane(b-.25,b+.25,y+.583,y+2.14,0x6a7770);
    pane(b-.244,b+.244,y+.033,y+.48,0x5e6d70);
    for(const [j,d]of [3.82,7.11,10.41].entries()){
      const x=s*d;
      for(const [u,v]of [[y+.79,y+2.83],[5.172,7.222]]){
        const h=u+(v-u)*.715;
        for(const l of sides){
          const p=x+l*.436,color=j===1&&l===s?0x647278:0x46525b;
          pane(p-.377,p+.377,u+.01,h-.05,color);
        }
        pane(x-.821,x+.821,h+.052,v-.01,0x46535a);
        k.box(x,u-.018,.019,1.759,.044,.167,white);
      }
    }
    yield;
  }
  for(let i=-8;i<=8;i++){
    const x=1.465*i;
    if(abs(x)<1.54)continue;
    const bottom=min(ground(x-.68,.02),ground(x+.68,.02))-.14;
    k.front(x,(bottom+y)*.5,.044,1.464,y-bottom,stone,crack,.82);
  }
  yield* eaves(k,25.09,7.723,.28,.366,0x76a29b,0xffedd2);
}

// The axis of the tiled sheds differs by three degrees from the shop.
// Use the actual edge at the rear of the house too. The nearest step
// drops 37 cm to the court while the far blue door needs 57 cm.
function frame(k,ground,local,tread,line){
  const [u,v,t]=local(line),a=cos(t*rad),b=sin(t*rad);
  const at=(x,z)=>[u+a*x-b*z,v+b*x+a*z];
  const base=(x,z)=>ground(...at(x,z));
  const block=(x,w,d,y)=>tread(...at(x,0),t,w,-.114,d,y);
  const place=(x=0,y=0,z=0,h=0)=>{
    const [p,q]=at(x,z);
    k.place(p,y,q,t+h);
  };
  return {at,base,block,place};
}
function porch(k,line,x,y,count,w,run){
  const d=(count-1)*run+.514;
  const ground=min(line.base(x-w/2,d),line.base(x+w/2,d));
  for(let i=0;i<count;i++){
    const z=d-i*run,h=ground+(y-ground)*(i+1)/count,b=ground-.154;
    k.box(x,(h+b)/2,(z-.13)/2,w,h-b,z+.13,i?cement:stone,crack);
    k.front(x,h-.027,z+.012,w-.011,.054,i?stone:ash,old);
    line.block(x,w/2,z,h);
  }
}
// Two pairs of dark rubber slip-ons, just off the stone steps.
function shoes(k,line){
  // Both pairs rest on the narrow row of flags. Turn the toes out a
  // little, leaving the inside lip of the shoe visible from the door.
  for(let i=0;i<4;i++){
    const x=3.041-.153*i,z=.274+[.18,.164,.028,.049][i],sgn=i%2?1:-1;
    line.place(x,line.base(x,z)+.037,z,[5,-7,-3,8][i]);
    const color=i<2?0x303839:0x393131,scale=i<2?1:.927;
    const ring=(w,l,h,d,lift=0)=>Array.from({length:12},(_,j)=>{
      const t=j*PI/6,q=sin(t);
      return [scale*(w*cos(t)*(1+.178*q)+.009*q*sgn),h+lift*max(0,q)**2,scale*(d+l*q)];
    });
    const join=(a,b,tone)=>{
      for(let j=0;j<a.length;j++){
        const q=(j+1)%a.length;
        k.face(a[j],b[j],b[q],null,tone);
        k.face(a[j],b[q],a[q],null,tone);
      }
      return b;
    };
    const sole=ring(.051,.129,0,.005,.009);
    const lip=join(sole,ring(.056,.134,.016,.005,.008),0x221f1c);
    const bead=join(lip,ring(.057,.132,.022,.005,.008),0x494846);
    const shoe=join(bead,ring(.054,.128,.044,.004,.015),color);
    const toe=join(shoe,ring(.048,.114,.061,.003,.006),color);
    const heel=join(toe,ring(.037,.067,.084,-.047,.011),color);
    const edge=join(heel,ring(.031,.063,.084,-.047,.011),0x555454);
    const inner=join(edge,ring(.031,.057,.022,-.046),0x121314);
    for(let j=0;j<inner.length;j++)
      k.face([0,.021,-.046],inner[(j+1)%inner.length],inner[j],null,0x282824);
  }
  line.place();
}

// Water marks climb from the grey footing and stop at each jamb.
// Two tones of plaster blend across the joint under the blue doors.
function* footing(k,line,width,level,openings,half,wall,shed=false){
  const w=width*.5;
  let start=-w+.012;
  for(const end of [...openings.map(x=>x-w-half),w-.012]){
    const span=end-start,n=max(1,round(span/1.96));
    for(let i=0;i<n;i++){
      const l=start+span*i/n,r=start+span*(i+1)/n,u=(l+r)/2;
      const low=min(line.base(l,.013),line.base(r,.013))-.109;
      const wet=.479+.073*sin(l*4.317)+.041*cos(3*r);
      // The steps stop short of the masonry on the outside edges.
      k.front(u,(level+low)*.5,.024,r-l,level-low,stone,crack,.736);
      k.front(u,level+wet/2,shed?.055:.021,r-l,wet,wall,wicking,.965);
      if(i%3===2)yield;
    }
    start=end+2*half;
  }
  yield;
}
function* yard(k,ground,local,tread){
  const shed=frame(k,ground,local,tread,sheds);
  const front=frame(k,ground,local,tread,house);
  const back=frame(k,ground,local,tread,rear);
  // Door sills on the long wall stay level. The steps meet the sloping
  // path individually instead of running as a single projecting strip.
  shed.place();
  yield* footing(k,shed,22.014,.657,blueDoors,.488,0xe4dfd6,true);
  for(const d of blueDoors){
    const x=d-11.007,y=.657;
    porch(k,shed,x,y,d<10?2:3,1.141,.341);
    k.box(x,y+.058,.012,.993,.069,.11,blue,old);
    for(const s of sides){
      k.box(x+s*.485,y+1.057,.021,.052,2.106,.092,stone,old);
      k.box(x+s*.29,y+.482,-.065,.024,.788,.045,sky);
    }
    k.box(x,y+2.067,.026,1.037,.097,.107,ash,old);
    k.box(x,y+.989,-.052,.969,.06,.065,blue,render);
    k.box(x-.311,y+.961,-.011,.107,.138,.04,grey);
    k.box(x-.258,y+.983,.027,.191,.031,.041,steel);
    yield;
  }
  for(const d of [2.18,8.42,10.94,17.63]){
    const x=d-11.007;
    k.box(x,1.82,.022,.529,.051,.128,cement,crack);
    k.box(x,2.507,.019,.493,.038,.113,ash);
  }
  yield* eaves(k,22.014,2.953,.476,.373,blue,0xb09578);
  front.place();
  yield* footing(k,front,17.02,.467,[],0,lime);
  yield* eaves(k,17.02,6.708,.383,.327,blue,cream);
  back.place();
  yield* footing(k,back,16.965,.467,whiteDoors,.516,lime);
  for(const d of whiteDoors){
    const x=d-8.482;
    porch(k,back,x,.467,3,1.302,.293);
    k.box(x,.51,.016,1.19,.069,.196,stone,old);
    for(const s of sides)k.box(x+s*.507,1.568,.01,.108,2.186,.074,white,render);
    k.box(x,2.634,.012,1.164,.103,.076,cream,render);
  }
  shoes(k,back);
  yield;
  k.place(0,0,0,0);
}

// At the low blue eave the runners turn over the last tile and hang
// free. Keep the leaves in the same batch as the plaster and paving.
const gourds=[0x93ab4e,0x818d38,0x587d40,0x99b552,0x708f37,0x677833];
function leafAt(k,[x,y,z],span,a,b,t,color){
  const c=cos(a),s=sin(a),r=sin(b),h=cos(b);
  const u=cos(t)*span,v=sin(t)*span;
  const p=(i,j)=>{
    const w=i*u-j*v,d=i*v+j*u;
    return [x+c*w-s*r*d,y-d*h,z+s*w+c*r*d];
  };
  const A=p(-.5,.76),B=p(.5,.76),C=p(.5,-.24),D=p(-.5,-.24);
  k.face(A,B,C,D,color,leaf,.82);
}
function bloom(k,[x,y,z],r){
  const p=(t,f)=>[x+r*cos(t)*f,y+r*.88*sin(t)*f,z-.54*r*sin(t)*f];
  for(let i=0;i<5;i++){
    const a=tau*i/5;
    k.face([x,y,z],p(a-.666,.36),p(a,1),p(a+.666,.36),i%2?0xffad29:0xffd844,null,.71);
  }
}
function* vines(k,ground,local,rand){
  const row=frame(k,ground,local,null,sheds);
  row.place();
  // Larger leaves cluster around the leading edge in the middle.
  // The uncovered left end shows the overlapping rows of tiles.
  for(let j=0;j<48;j++){
    const u=-10.66+j*.448,weight=.5+.32*sin(u*1.026+.44)+.18*cos(u*1.73);
    const tail=u< -6?-.105-.67*weight:.274+.545*weight+.382*rand();
    const twist=rand()*tau,stem=u+.29*cos(twist),angle=.4*sin(twist);
    const reach=d=>[stem+.21*sin(5*d+twist),d<.46?3.074-.476*d:2.849-(d-.46),
      d<.46?d:.46+.056*sin(twist+d*6)];
    if(u>-7 || j%2){
      const cover=(u,l,r,y)=>{
        const q=(x,z)=>[x,3.036-.476*z+y,z];
        k.face(q(u-.381,r),q(u+.371,r),q(u+.371,l),q(u-.381,l),gourds[(j+2)%6],canopy,.87);
      };
      const d=u< -6?-.55-.51*weight:tail-.24;
      cover(u,-1.704,min(d-.27,-.53),.028*cos(11*u));
      if(d>-.817)cover(u+.081,-.918,min(d+.435,.42),.042*sin(u*12));
      if(tail>.51){
        const a=u-.461,b=u+.324,h=3.159-.047*weight,y=2.624-.368*weight;
        const p=[a,y,.498],q=[b,y,.498],r=[b,h,.146],s=[a,h,.146];
        k.face(p,q,r,s,gourds[j%6],canopy,.77);
      }
    }
    const n=7+floor(4*weight);
    for(let i=0;i<n;i++){
      const pos=-1.57+(tail+1.57)*i/(n-1);
      const p=reach(pos);
      const end=i===n-1,down=pos>.46;
      const w=end?.176+rand()*.156:.314+rand()*.276;
      p[1]+=.192*rand()+.062;
      leafAt(k,p,w,angle+(rand()-.5)*1.42,down?.17+.37*rand():.855+.48*rand(),
        (rand()-.5)*(down?1.25:2.88),gourds[floor(rand()*gourds.length)]);
    }
    if(tail>.494){
      let p=reach(.293);
      for(const d of [.46,(tail+.46)/2,tail]){
        const q=reach(d);
        k.face(p,q,[q[0]+.016,q[1],q[2]],[p[0]+.016,p[1],p[2]],0x738235);
        p=q;
      }
    }
    if(j%4===2&&tail>.152){
      const q=reach(min(tail,.55));
      bloom(k,[q[0],q[1]+.232,q[2]+.182],.073+rand()*.045);
    }
    if(j%4===0)yield;
  }
  for(const [x,y,r]of [[-2.72,2.243,.081],[.92,2.046,.105],[6.12,2.287,.092]]){
    const shade=0x9aaa46,pale=0xc4c662;
    rod(k,[x-.051,2.865,.421],[x,y+.294,.524],.01,0x5e7136);
    k.barrel(x,.524,[[y,.014,shade],[y+.063,r*.97,shade],[y+.146,r,pale],
      [y+.221,.038,pale],[y+.291,.022,shade]],7);
  }
  k.place(0,0,0,0);
}

// Mapped memorial n9864703150 in the line of the street. The road
// bends away well before the base. Widths, joints and height are
// estimates from the view up the hill. The inscription is illegible.
function* tower(k,ground,bounds,tread){
  const u=-69.105,v=16.011,t=-90;
  const y=ground(u,v);
  k.place(u,y,v,t);
  const pad=(h,w,d,colour)=>{
    k.box(0,h-d/2,0,2*w,d,2*w,colour,crack);
    tread(u,v,t,w,-w,w,y+h);
  };
  pad(.024,3.466,.54,rock);
  pad(.181,3.13,.29,ash);
  pad(.346,2.811,.207,cement);
  pad(.52,2.493,.202,stone);
  // Tapered square drums with a short return across the corners.
  function course(y,Y,w,W,q,col){
    const ring=(d,h)=>{
      const r=d-q;
      return [[-r,h,d],[r,h,d],[d,h,r],[d,h,-r],[r,h,-d],[-r,h,-d],[-d,h,-r],[-d,h,r]];
    };
    const a=ring(w,y),b=ring(W,Y);
    for(let j=0;j<a.length;j++){
      const n=(j+1)%8;
      k.face(a[j],a[n],b[n],b[j],col,render,j%2?.76:.92);
    }
  }
  for(let i=0;i<4;i++)
    course(.518+i*.437,.95+i*.437,1.986-.078*i,1.912-.078*i,.306,i%2?0xc2c0bb:0xb8b5ad);
  k.box(0,1.354,0,3.152,1.707,3.152,rock);
  k.box(0,2.303,0,3.758,.184,3.758,cream,crack);
  k.box(0,2.464,0,3.467,.166,3.467,0xb4afa8,old);
  k.box(0,2.63,0,2.453,.199,2.453,0xddd7cf,render);
  bounds(u,v,t,2.01,-2.01,2.01,y+2.738,y+.423);
  yield;

  const sideColour=0xccc9c1;
  const radius=t=>.78-.217*t;
  for(let i=0;i<16;i++){
    const h=2.698+i*.628,w=radius(i/16),W=radius((i+1)/16);
    course(h,h+.632,w,W,.069,i%3===1?0xe2e0da:0xd9d7d2);
    if(i){
      for(const s of sides)
        k.box((w-.008)*s,h,w*.014,.084,.041,2*w-.108,sideColour);
    }
    if(i%5===0)yield;
  }
  // A plain inset in lieu of any guessed lettering.
  for(const s of sides){
    const a=radius(.053)+.029,b=radius(.939)+.031;
    const q=(u,y,v)=>[s*u,y,s*v];
    k.face(q(-.481,3.21,a),q(.481,3.21,a),q(.331,12.178,b),q(-.331,12.178,b),0xe3e0da,old);
    for(const r of sides)
      rod(k,q(r*.512,3.14,a+.012),q(r*.363,12.232,b+.012),.026,0xbcb6aa);
  }
  k.box(0,12.74,0,1.33,.151,1.33,0xb0aaa1);
  k.box(0,13.055,0,1.097,.577,1.097,0xe3e2de,render);
  k.box(0,13.363,0,1.148,.073,1.148,0xb9b5a9);
  course(13.391,13.592,.563,.077,.063,sideColour);
  k.box(0,13.606,0,.153,.033,.153,cream);
  bounds(u,v,t,.773,-.773,.773,y+13.623,y+2.632);
  k.place(0,0,0,0);
}

// Plaster panels follow the ground between the piers. The low wall
// turns twice, with an opening into the court opposite the blue sheds.
function* garden(k,ground,bounds){
  function* section(x,z,r,t,panels,close=true){
    const a=r-x,b=t-z,w=hypot(a,b),c=a/w,s=b/w,angle=Math.atan2(b,a)/rad;
    const L=w/panels;
    for(let i=0;i<=panels;i++){
      const X=x+c*i*L,Z=z+s*i*L,y=ground(X,Z);
      const pier=i===0||i===panels;
      k.place(X,y,Z,angle);
      if(i!==panels||close){
        k.box(0,.552,0,.268,pier?1.763:1.395,.328,white,render);
        if(!pier){
          for(const d of sides){
            const a=.067*d,h=.17*d;
            k.face([-a,.143,h],[a,.143,h],[a,.935,h],[-a,.935,h],green,old);
          }
          k.box(0,1.166,0,.236,.205,.372,jade);
        }else{
          k.box(0,1.414,0,.288,.093,.357,lime,render);
          bounds(X,Z,angle,.145,-.171,.171,y+1.462,y-.302);
        }
      }
      if(i===panels)break;
      const rise=ground(X+L*c,Z+L*s)-y;
      const R=L-.111,l=.111;
      // Coordinates are relative to this pier. Interpolate the height
      // for both sides so every long strip has a common top edge.
      const pt=(u,h,v)=>[u,h+rise*u/L,v];
      function strip(a,b,h,H,d,col,art,back=false){
        const v=back?-d:d;
        k.face(pt(a,h,v),pt(b,h,v),pt(b,H,v),pt(a,H,v),col,art,.91);
      }
      strip(l,R,-.19,1.171,.099,lime,render);
      strip(R,l,-.19,1.171,.099,lime,render,true);
      k.face(pt(l,1.171,.142),pt(R,1.171,.142),pt(R,1.171,-.142),pt(l,1.171,-.142),green);
      for(const back of [false,true]){
        const [a,b]=back?[R,l]:[l,R];
        strip(a,b,.049,.116,.113,green,render,back);
        strip(a,b,1.003,1.172,.139,jade,old,back);
        const n=max(1,round(L/.836));
        for(let j=0;j<n;j++){
          const q=a+(b-a)*j/n,p=a+(b-a)*(j+1)/n;
          strip(q,p,.886,1.167,.155,green,weave,back);
        }
      }
      bounds(X+c*L/2,Z+s*L/2,angle,L/2,-.165,.165,y+max(0,rise)+1.22,y+min(0,rise)-.261);
      if(i%3===1)yield;
    }
  }
  yield* section(18.337,-12.61,18.337,8.72,5,false);
  yield* section(18.337,8.72,61.97,7.75,11);
  yield* section(17.941,-21.288,18.209,-17.239,1);
  k.place(0,0,0,0);
}

// The staggered ribbons follow the surveyed west pavement, not a
// horizontal plane. Each batch stops short of the next joint.
const verge=u=>11.684-(u-7.36)*(u>7.36?.02252:.03531);
const rows=[
  [1.31,5.729,.16,1.416],[7.68,12.651,.113,1.565],[13.17,16.086,.148,1.602],
  [16.434,23.74,.19,1.499],[24.183,30.62,.12,1.646],[31.008,34.28,.179,1.533],
  [38.16,43.062,.198,1.532],[43.51,50.24,.171,1.459],[52.33,57.171,.13,1.321]
];
function* harvest(dry){
  for(const [a,b,l,r]of rows)
    yield* dry.strip(a,b,u=>verge(u)+l,u=>verge(u)+r,0xffdfaa,kernels,.255,3.007);
  // Next to the returns of the garden wall and bordering the apron.
  yield* dry.strip(-.27,3.55,v=>15.463-.02*v,()=>17.13,0xffd277,kernels,.071,3.83,true);
  // Thin open furrows in the drying grain. The scatter outside the
  // even runs follows the shape of the rake's return stroke.
  const cut=(i,x)=>4.03+.2415*i+.026*sin(4*x+.7*i)+.022*(16-x);
  for(let i=0;i<18;i++){
    const a=15.346+.064*cos(i*7.83),b=17.109+.056*sin(i*9);
    const art=[251+(i%3)*13,119+(i%4)*13,77,11];
    yield* dry.strip(a,b,x=>cut(i,x)+.017,x=>cut(i+1,x)-.013,i%3===1?0xffda8b:0xffd687,art,.071,.91);
    if(i%4===3)yield;
  }
  yield* dry.strip(36.981,41.817,()=>-12.293,()=>-10.589,0xf3ebd7,burlap,.053,2.72);
  yield* dry.strip(37.181,41.59,()=>-12.164,()=>-10.72,0xffcd78,kernels,.071,2.86);
}

// Rolling the hems over on themselves makes the sack visible even
// from right across the alley. The ears hold the edges flat.
function* ears(k,ground,rand){
  for(const s of sides){
    const a=s>0?36.981:41.817;
    const p=(i,j)=>{
      const x=a+s*4.836*i/26,z=-11.441+s*(.851-.047*j+.025*sin(i*2.74));
      const h=ground(x,z)+.051+(j===1?.052+.039*sin(.74*i+.9*s):0);
      return [x,h,z];
    };
    for(let i=0;i<26;i++){
      for(let j=0;j<2;j++){
        const a=p(i,j),b=p(i+1,j),c=p(i+1,j+1),d=p(i,j+1);
        k.face(a,b,c,null,cream,burlap,.87);
        k.face(c,d,a,null,cream,burlap,.87);
      }
    }
    yield;
  }
  // A tapered shank and two open ends. Vary the tilt, packing,
  // kernel colour and lengths rather than copying one straight row.
  function ear(x,z,yaw,raised){
    const length=.181+.088*rand(),r=.031+.016*rand(),dy=rand()*.038-.017;
    const N=6,t=rand()*tau,colours=[0xffc23b,0xffd659,0xf6ae37,0xffd67c,0xec9840];
    const col=colours[floor(rand()*colours.length)];
    k.place(x,ground(x,z)+.064+r+raised,z,yaw);
    const ring=(a,w)=>Array.from({length:N},(_,j)=>{
      const u=t+j*tau/N;
      return [a*length,w*r*cos(u)+a*dy,w*r*sin(u)];
    });
    const l=ring(-.5,.94),m=ring(.267,1),h=ring(.5,.62);
    for(let i=0;i<N;i++){
      const j=(i+1)%N;
      k.face(l[j],m[j],m[i],l[i],col,cob,.91);
      k.face(m[j],h[j],h[i],m[i],col,[219,184,20,69]);
      k.face(l[j],l[i],[-.5*length,-.5*dy,0],null,0xf3d499);
      k.face(h[i],h[j],[.54*length,.54*dy,0],null,0xf6cb7c);
    }
  }
  for(let i=0;i<17;i++){
    for(const s of sides)ear(37.25+i*.271+rand()*.069,-11.44+s*(.522+.143*rand()),rand()*149,0);
    if(i===2||i===4||i===13||i===14){
      const x=37.233+i*.264;
      ear(x,-11.094,18+rand()*33,0);
      ear(x+.016,-11.007,-77+rand()*29,.054);
    }else if(i%3===0)ear(37.358+i*.229,-11.4-.125*rand(),rand()*157,0);
    if(i%3===2)yield;
  }
  k.place(0,0,0,0);
}

// Small white timber enclosure behind the corn cloth. A rail sits
// behind each rank of boards. The other side opens into the lane.
function* palings(k,ground,bounds,rand){
  const a=36.91,b=41.991,z=-10.41;
  function* slats(x,v,w,n,turn){
    const h=ground(x,v),end=ground(x+(turn?0:w),v+(turn?w:0)),tilt=(end-h)/w;
    k.place(x,h,v,turn?90:0);
    for(const y of [.086,.394]){
      for(const d of sides){
        const q=-.058+.025*d;
        k.face([0,y,q],[w,y+w*tilt,q],[w,y+.068+w*tilt,q],[0,y+.068,q],0xad9e7a,old);
      }
      k.face([0,y+.068,-.033],[w,y+.068+w*tilt,-.033],[w,y+.068+w*tilt,-.083],[0,y+.068,-.083],stone);
    }
    for(let i=0;i<n;i++){
      const u=w*(i+.5)/n,H=.577+.07*rand(),p=u*tilt;
      const r=.032+rand()*.009,a=u-r,b=u+r,c=rand()<.28?0xdbd0b8:0xfffbed;
      for(const d of sides){
        const l=d>0?a:b,m=d>0?b:a,q=d*.022;
        k.face([l,p-.092,q],[m,p-.092,q],[m,H+p,q],[l,H+p,q],c,old,.46);
        k.face([l,H+p,q],[m,H+p,q],[u,H+p+.087,q],null,c,old);
        k.face([m,p-.092,q],[m,p-.092,-q],[m,H+p,-q],[m,H+p,q],cream,old,.63);
        k.face([m,H+p,q],[m,H+p,-q],[u,H+p+.087,-q],[u,H+p+.087,q],lime);
      }
      if(i%9===8)yield;
    }
    bounds(x+(turn?0:w/2),v+(turn?w/2:0),turn?90:0,w/2,-.09,.054,max(h,end)+.643,min(h,end)-.185);
  }
  yield* slats(a,z,b-a,32,false);
  yield* slats(b,z,2.04,13,true);
  k.place(0,0,0,0);
}

// Slender cypresses with a clear whitewashed trunk under the crown.
// The road turns away from the tower, so the two ranks are staggered.
function* avenue(k,ground,bounds,rand){
  const places=[
    [-72.6,6.82],[-66.75,7.96],[-62.1,9.25],[-57.51,8.13],
    [-74.38,19.64],[-72.46,23.34],[-63.64,21.19],
    [37.65,6.144],[46.615,5.984],[54.21,5.683],[60.12,5.74]
  ];
  for(let i=0;i<14;i++){
    const u=54.5-i*5.283;
    places.push([u,verge(u)+11.438+rand()*.283]);
  }
  const colours=[0x526337,0x4b592e,0x475737,0x556442,0x6b713a];
  for(const [x,z]of places){
    const y=ground(x,z),height=7.867+rand()*3.087,r=1.045+rand()*.566;
    const h=1.44+rand()*.841,c=colours[floor(rand()*colours.length)];
    const t=rand()*360;
    k.place(x,y,z,t);
    k.barrel(0,0,[[-.33,.175,0xece5d6],[.911,.128,0x6b563d],[h+1.729,.071,0x4a4933]],6);
    bounds(x,z,t,.131,-.131,.131,y+h+1.69,y-.21);
    for(let j=0;j<4;j++){
      const a=tau*(j+rand()*.351)/4;
      const p=(q,Y,f)=>[r*(q*cos(a)-f*sin(a)),Y,r*(q*sin(a)+f*cos(a))];
      const R=1.11+.294*rand(),H=height-.609*rand(),L=h-.332*rand();
      const A=p(-R,L,.22),B=p(R,L,.22),C=p(R*.715,H,-.076),D=p(-R*.715,H,-.076);
      k.face(A,B,C,D,c,needle,.49);
      // Lower lateral sprays make the skirt less like a cross at eye level.
      const U=p(-.961,h+.041,.966),V=p(.961,h+.041,.966);
      const e=p(.66,h+height*.46,.281),b=p(-.66,h+height*.46,.281);
      k.face(U,V,e,b,c,needle,.65);
    }
    yield;
  }
  k.place(0,0,0,0);
}

// Split each broadleaf crown into several uneven clumps. The backs of
// the leaves are darker, particularly under the first fork.
// Two lightly sagging wires visible above the tiled roof in the lane
// photograph. The pole positions and the drop to the house are inferred.
function* overhead(k,ground,bounds){
  function post(x,z,high){
    const y=ground(x,z),cement=0xa09685;
    k.place(x,y,z,0);
    k.barrel(0,0,[[-.23,.139,white],[.831,.114,ash],[.889,.114,cement],
      [high-.618,.077,steel],[high-.578,.08,cement],[high-.263,.074,grey],
      [high-.197,.075,cement],[high,.072]],7);
    bounds(x,z,0,.131,-.131,.131,y+high,y-.18);
    for(const d of sides){
      const h=high-.381+.19*d;
      k.box(0,h,d*.133,.047,.041,.283,rock);
      k.barrel(0,d*.224,[[h,.018,steel],[h+.072,.018,cream],
        [h+.083,.048,white],[h+.145,.034,teal],[h+.167,.032,white],[h+.182,.045]],6);
      rod(k,[0,h-.132,d*.071],[0,h-.012,d*.216],.012,ash);
    }
    return [x,y+high,z];
  }
  const a=post(17.457,-20.423,6.851);
  yield;
  const b=post(41.286,-19.818,7.437);
  k.place(0,0,0,0);
  function span([x,y,z],[u,v,w],fall,n){
    let p=[x,y,z];
    for(let i=1;i<=n;i++){
      const f=i/n,end=[x+f*(u-x),y+(v-y)*f-4*fall*f*(1-f),z+(w-z)*f];
      rod(k,p,end,.009,soot);
      p=end;
    }
  }
  for(const d of sides){
    const peg=([x,y,z])=>[x,y-.225+.19*d,z+d*.224];
    span(peg(a),peg(b),.765+.053*d,14);
    yield;
  }
  const [x,y,z]=b;
  k.box(36.734,5.977,-10.103,.254,.165,.137,ash);
  span([x,y-.035,z+.224],[36.833,5.989,-10.103],.697,9);
  yield;
}

function* gardenBeds(k,ground,rand,bounds){
  const greens=[0x718435,0x8c9b42,0x8d982f,0x68793d,0x958c41,0x859547];
  const card=(x,y,z,w,h,t,q,c,art)=>{
    const a=cos(t)*w,b=sin(t)*w,l=q*sin(t),r=q*cos(t);
    const A=[x-a+l,y,z-b-r],B=[x+a+l,y,z+b-r];
    const C=[x+a-l,y+h,z+b+r],D=[x-a-l,y+h,z-b+r];
    k.face(A,B,C,D,c,art,.48);
  };
  function tuft(x,y,z,r,h,count,colour){
    for(let i=0;i<count;i++){
      const t=tau*i/count,q=r*(.19+.53*rand());
      const c=colour??greens[floor(rand()*greens.length)];
      card(x+q*cos(t),y+h*(.07+.48*rand()),z+q*sin(t),r*(.62+.35*rand()),h*(.76+.31*rand()),
        t+1.18+.6*rand(),r*(.13+.28*rand()),c,branch);
    }
  }
  const forks=[];
  // Forks arch behind the hedge. The tallest is seen above the wall.
  for(const [x,z,H]of [[21.497,4.177,3.76],[24.126,3.541,4.49],[33.872,4.331,4.91],
    [39.264,-8.315,3.642],[-61.142,4.419,5.641],[-67.099,22.986,6.371]]){
    const y=ground(x,z);
    const spin=rand()*360;
    k.place(x,y,z,spin);
    const h=H*.34;
    k.barrel(0,0,[[-.244,.121,0xe9e6cf],[.809,.082,0x524534],[h+.51,.057,brown]],5);
    bounds(x,z,0,.102,-.102,.102,y+h+.41,y-.18);
    for(let j=0;j<3;j++){
      const t=j*tau/3,w=H*(.148+j*.039);
      const v=H*(.712-.061*j),a=w*cos(t),d=w*sin(t);
      rod(k,[0,h-.027,0],[a,v,d],.04,0x5d513a);
      const b=[a,v,d],dx=H*sin(t),dz=H*cos(t);
      const tip=[a*.87-dx*.045,v+H*.147,d*.87+dz*.045];
      const high=[a*1.27+dx*.064,v+H*.109,d*1.27-dz*.064];
      rod(k,b,tip,.022,0x665742);
      rod(k,b,high,.019,0x74624b);
      rod(k,[a*.66,h+(v-h)*.66,d*.66],[a*.87-dx*.092,v+H*.039,d*.87+dz*.092],.021,0x584d3f);
      rod(k,tip,[a*.8-dx*.025,v+H*.226,d*.8+dz*.025],.012,0x786449);
      rod(k,high,[a*1.52+dx*.043,v+H*.176,d*1.52-dz*.043],.011,0x685942);
      forks.push({x,y,z,spin,a,v,d,H,j});
    }
    yield;
  }
  k.place(0,0,0,0);
  const leafless=k.count;
  // Low shrubs outside the white house and in the small kitchen bed.
  for(const [x,z,r,h]of [
    [19.37,1.288,.86,1.54],[19.46,3.87,.956,1.21],[19.419,5.751,.831,1.53],
    [21.911,6.301,1.176,1.174],[25.224,7.473,.951,1.488],[28.281,6.861,1.34,1.589],
    [31.741,6.531,1.252,1.406],[35.139,5.985,1.186,1.581],[43.18,6.142,1.83,1.689],
    [37.681,-9.443,.762,.63],[38.792,-9.552,.687,.613],[40.055,-9.667,.711,.582],[40.983,-9.612,.682,.711]
  ]){
    tuft(x,ground(x,z)-.217,z,r,h,9);
    yield;
  }
  for(const {x,y,z,spin,a,v,d,H,j}of forks){
    k.place(x,y,z,spin);
    tuft(a,v-H*.162,d,H*.274,H*.311,7,j===0?0x98a53d:undefined);
    yield;
  }
  k.place(0,0,0,0);
  // Irregular tufts at the wall foot and in the enclosure.
  for(let i=0;i<152;i++){
    let x,z;
    if(i<79){x=18.48+42.932*rand();z=8.71-(x-18.34)*.02225+.393+.28*rand();}
    else if(i<120){x=37.021+4.662*rand();z=-9.42-rand()*.791;}
    else{x=17.869-.342*rand();z=-4.23+rand()*12.464;}
    card(x,ground(x,z)-.03,z,.248+rand()*.268,.179+rand()*.163,rand()*PI,.052,
      rand()>.38?0xa29342:0x738336,grass);
    if(i%15===0)yield;
  }
  return leafless;
}

// The red jacket, pale piping and broad light-blue brim follow the
// harvest photographs from Sakju. The rake and pose are estimates.
const vest=0xbe383f,fold=0x902739,piping=0xe9ba9f,gem=0x59a8bd;
const cloth=0x326e94,twine=0xe6dbc4,hands=0xc19771,hair=0x231f24;
const upper=.327,lower=.332;
function* farmer(T,k,map){
  const skin=0xb87556;
  const {joint,groups,face,features}=islander(k,rings,skin,hair,0x323441);
  joint('chest',0,.827,0);
  rings(k,[[0,.707,.015,.164,.141],[0,.747,.012,.231,.175,fold],
    [0,.773,.009,.232,.173,vest],[0,.927,.014,.195,.154,vest],
    [0,.948,.011,.211,.149,fold],[0,1.113,-.003,.207,.172,vest],
    [0,1.179,-.012,.221,.163,vest],[0,1.244,-.006,.21,.128,vest],
    [0,1.299,-.007,.128,.095,vest],[0,1.336,-.011,.095,.092,fold]],12);
  rings(k,[[0,1.268,0,.061,.058],[0,1.346,-.026,.066,.073,skin],
    [0,1.399,-.049,.061,.059,skin]],8);
  // Zip follows the folds from hem to throat.
  const seam=[[.739,-.165],[.776,-.169],[.923,-.15],[.975,-.151],
    [1.111,-.182],[1.181,-.182],[1.243,-.143],[1.336,-.112]];
  for(let i=1;i<seam.length;i++){
    const [a,z]=seam[i-1],[b,w]=seam[i];
    face([-.008,a,z],[.008,a,z],[.008,b,w],[-.008,b,w],piping);
  }
  for(const s of sides){
    face([.018*s,1.246,-.139],[.115*s,1.198,-.158],[.14*s,1.24,-.107],[.076*s,1.338,-.086],fold);
    rod(k,[.066*s,1.322,-.088],[.111*s,1.21,-.16],.0073,piping);
    rod(k,[.116*s,.944,-.122],[.166*s,.844,-.112],.009,fold);
  }
  yield;
  features();
  for(const s of sides)
    rod(k,[.121*s,1.537,-.053],[.023*s,1.342,-.119],.007,twine);
  // Forward brim curls up at the sides. The thin second band shows
  // where the binding catches the sun, including from below.
  const edge=(i,t)=>{
    const a=i*tau/22;
    return [cos(a)*t*.247,1.546+t*(.029*cos(2*a)+.042*sin(a)+.014*sin(3*a)),t*.268*sin(a)-.043];
  };
  for(let i=0;i<22;i++){
    face(edge(i,.32),edge(i+1,.32),edge(i+1,.949),edge(i,.949),gem);
    face(edge(i,.949),edge(i+1,.949),edge(i+1,1),edge(i,1),0xabe4d9);
  }
  rings(k,[[0,1.524,-.047,.143,.138],[0,1.584,-.037,.136,.129,cloth],
    [0,1.596,-.035,.135,.127,twine],[0,1.67,-.035,.12,.111,gem],
    [0,1.701,-.035,.083,.072,0x86c2cd]],13);
  yield;
  for(let i=0;i<2;i++){
    const s=i?1:-1,x=s*.196,z=-.022,a=1.233,b=a-upper,y=b-lower;
    joint('up'+i,x,a,z);
    rings(k,[[x,b-.049,z,.041,.038],[x,b-.011,z,.076,.073,fold],
      [x,b+.093,z,.077,.075,vest],[x,a-.109,z,.089,.088,vest],
      [x,a-.042,z,.089,.088,vest],[x,a+.013,z,.079,.082,vest],
      [x,a+.064,z,.037,.06,fold]],8);
    rod(k,[x+.087*s,a-.128,z],[x+.074*s,b+.013,z],.011,piping);
    joint('low'+i,x,b,z);
    rings(k,[[x,y-.026,z,.033,.032],[x,y+.019,z,.052,.052,twine],
      [x,y+.044,z,.056,.056,fold],[x,y+.062,z,.064,.064,vest],
      [x,y+.196,z,.072,.068,vest],[x,b-.037,z,.078,.078,vest],
      [x,b+.027,z,.056,.049,fold]],8);
    joint('fist'+i,x,y,z);
    rings(k,[[x,y-.049,z,.032,.034],[x,y-.027,z-.023,.047,.054,twine],
      [x,y+.025,z-.023,.052,.057,twine],[x,y+.046,z-.019,.031,.041,twine]],7);
    for(let j=0;j<4;j++){
      const t=y-.036+.023*j,F=z-.079;
      rod(k,[x+.021*s,t,z-.039],[x+.007*s,t,F],.012,twine);
      rod(k,[x+.007*s,t,F],[x-.032*s,t,F-.008],.011,hands);
    }
    rod(k,[x-.031*s,y+.022,z-.019],[x-.042*s,y+.005,z-.064],.016,twine);
    yield;
  }
  joint('rake',0,0,0);
  // Fingers and shoulders are solved around two grips on the same shaft.
  k.barrel(0,0,[[.067,.022,0x795f41],[.134,.021,0xb88c56],[1.383,.016,0xc39967],
    [1.426,.019,0x936a41],[1.432,.013,0xb08348]],8);
  k.box(0,.059,0,.503,.071,.044,0x906c4c,old);
  for(let j=-4;j<=4;j++)k.box(j*.057,.009,.003,.018,.093,.035,0x806240);
  for(const s of sides)rod(k,[0,.251,0],[s*.158,.062,0],.0076,grey);
  const rig=skinned(T,k,groups,map,'KP Chongsan grain raker',new T.Vector3(0,.84,-.518),1.424);
  const mat=rig.mesh.material;
  mat.alphaHash=false;mat.alphaTest=.38;
  return rig;
}

// Facing across the drying strip. The crossbar draws a long path
// over the kernels, lifts, and then travels back above the surface.
const stanceX=17.58,stanceZ=6.216;
function action(T,{joints:b,root},ground,base){
  const arm=reach(T),target=new T.Vector3();
  const still=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const pivot=b.chest.position;
  const follow=(bone,x,y,z)=>bone.position.set(x,y,z).sub(pivot)
    .applyQuaternion(b.chest.quaternion).add(pivot);
  let last=-Infinity;
  function pose(ms){
    if(last!==-Infinity&&(still?.matches||ms>=last&&ms-last<71))return;
    last=ms;
    const t=.00214*ms,back=cos(t),lift=max(0,-sin(t)),turn=sin(.41*t);
    b.chest.rotation.set(-.381-.156*back,.143*turn,-.037*turn,'YXZ');
    follow(b.head,0,1.358,-.045);
    b.head.rotation.set(-.575-.091*back,.189*turn,-.037*turn,'YXZ');
    const x=-.083-.041*turn,z=-1.041-.166*back;
    const y=ground(stanceX+z,stanceZ-x)-base+.113+.13*lift;
    const rake=b.rake;
    rake.position.set(x,y,z);
    rake.rotation.set(.461+.148*back-.07*lift,.55-.027*back,0,'YXZ');
    for(let i=0;i<2;i++){
      const s=i?1:-1,up=b['up'+i],palm=b['fist'+i];
      follow(up,s*.196,1.233,-.022);
      target.set(.013*s,i?1.321:1.09,.053).applyQuaternion(rake.quaternion).add(rake.position);
      arm(up,b['low'+i],target,upper,lower,.76*s,-.96,.161);
      palm.position.copy(target);
      palm.quaternion.copy(rake.quaternion);
    }
    root.updateMatrixWorld(true);
  }
  pose(0);
  return pose;
}

// A short contiguous piece of the existing colour buffer for each
// kind of planting. Always start with the summer colours, so a year
// of seasonal changes cannot accumulate rounding errors.
function planting(g,from,to,cold,gold){
  const attr=g.attributes.color,buf=attr.array;
  const first=3*from,len=3*(to-from),green=buf.slice(first,first+len);
  let previous=0;
  return ({k,a})=>{
    const phase=k==='bare'?-1:k==='autumn'?(a??1):0;
    if(phase===previous)return;
    previous=phase;
    const tone=phase<0?cold:gold;
    for(let j=0;j<3;j++){
      const scale=1+abs(phase)*(tone[j]-1);
      for(let i=j;i<len;i+=3)buf[first+i]=min(65535,round(green[i]*scale));
    }
    attr.addUpdateRange(first,len);
    attr.needsUpdate=true;
  };
}


// One mesh at street level. The wall and its cutouts stay owned by the
// northern chunk worker so their collisions also work from far away.
export function createScenery({T,scene,terrain,collider,sites:[origin]}){
  const {x,y,z,angle}=origin,tx=floor(x/1000),tz=floor(z/1000);
  const c=cos(angle*rad),s=sin(angle*rad);
  const world=(u,v)=>[x+u*c-v*s,z+u*s+v*c];
  const local=({x:a,z:b,angle:t})=>[(a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s,t-angle];
  const solids=[],stance=[];
  let actor,pose;
  function bounds(u,v,t,w,l,r,H,low=-.24){
    const [a,b]=world(u,v);
    solids.push(footprint({x:a,z:b,y:y+low,angle:angle+t},w,l,r,H-low));
  }
  // Register at once with the northern tread index. Publish the tops at
  // the same time as the mesh, after the last slice of work has run.
  const steps=[];
  function tread(u,v,t,w,l,r,H){
    const [a,b]=world(u,v),q=(angle+t)*rad;
    const box=footprint({x:a,z:b,y,angle:angle+t},w,l,r,H);
    steps.push({a,b,c:cos(q),s:sin(q),w,l,r,box});
  }
  const surface={x0:x-20,z0:z-48,x1:x+22,z1:z+77,
    floor(X,Z){
      if(!mesh)return;
      // In each set the shallowest tread comes last and sits highest.
      for(let i=steps.length-1;i>=0;i--){
        const {box,a,b,c,s,w,l,r}=steps[i];
        if(X<box.x0||X>box.x1||Z<box.z0||Z>box.z1)continue;
        const u=X-a,v=Z-b,d=v*c-u*s;
        if(d>=l&&d<=r&&abs(u*c+v*s)<=w)return box.top;
      }
    }
  };
  let gone=false,mesh,job,map,bare,spring,leafEnd,verges,foliage;
  function* build(ground){
    const k=workshop(T,atlas,blank);
    const floor=paving(k,ground,world,atlas);
    const limit=11.266;
    // Six strips keep the ratio of each stone close to 3:2 on both
    // sides of a terrain seam. Run the joint through the whole apron.
    for(let i=0;i<6;i++){
      const at=(u,j)=>-.04+(limit-.02*u)*j/6;
      yield* floor.strip(-13.21,17.24,u=>at(u,i),u=>at(u,i+1),0xe1dcd1,slab,.04,4.03);
    }
    const edge=x=>-18.11-(x-18.45)*.0543;
    yield* floor.strip(18.39,40.6,edge,x=>edge(x)+1.839,0xc4b9a5,flags,.04,2.08);
    yield* floor.strip(19.66,36.72,()=>-12.79,()=>-12.165,0xd3cab7,flags,.038,2.151);
    yield* floor.strip(-16.40,-12.78,()=>22.821,()=>23.71,0xc2b39a,flags,.046,2.03,true);
    yield* floor.strip(-16.973,-12.835,()=>33.357,()=>34.49,0xcabfa7,flags,.046,2.03,true);
    yield* floor.strip(-18.3,-.045,()=>13.18,()=>17.24,0xddd7cb,flags,.041,3.88,true);
    const pathStart=k.count;
    // The mown shoulders sit just below the edge of the raised path.
    yield* floor.strip(17.26,61.97,()=>.21,u=>verge(u)-.04,0x8a904f,old,.031,6.9);
    yield* floor.strip(18.382,46.634,()=>-2.353,()=>.21,0x7e8147,render,.031,6.2);
    yield* floor.strip(-13,53.216,u=>verge(u)+9.481,u=>verge(u)+13.417,0x707d42,old,.032,5.36);
    yield* floor.strip(36.81,42.02,()=>-10.407,()=>-7.634,0x868449,old,.031,4);
    yield* floor.strip(-74.633,-56.324,()=>3.041,()=>10.93,0x879248,old,.031,7);
    yield* floor.strip(-73.88,-59.279,()=>19.517,()=>23.735,0x939446,old,.031,6);
    const pathEnd=k.count;
    yield* entrance(k,tread);
    yield* windows(k,ground);
    yield* yard(k,ground,local,tread);
    yield* tower(k,ground,bounds,tread);
    yield* garden(k,ground,bounds);
    yield* overhead(k,ground,bounds);
    let seed=12784;
    const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    yield* palings(k,ground,bounds,rand);
    yield* avenue(k,ground,bounds,rand);
    const leafless=yield* gardenBeds(k,ground,rand,bounds);
    const growing=k.count;
    yield* vines(k,ground,local,rand);
    const autumn=k.count;
    const dry=paving(k,ground,world,atlas);
    yield* harvest(dry);
    yield* ears(k,ground,rand);
    map=yield* paint(T);
    const rig=yield* farmer(T,workshop(T,atlas,blank),map);
    actor=rig.mesh;
    const base=ground(stanceX,stanceZ)+.04;
    const [u,v]=world(stanceX,stanceZ);
    actor.position.set(u,y+base,v);
    actor.rotation.y=PI/2-angle*rad;
    actor.updateMatrix();actor.matrixAutoUpdate=false;
    actor.visible=false;
    stance.push(footprint({x:u,y:y+base-.08,z:v,angle:angle-90},.332,-.392,.227,1.838));
    pose=action(T,rig,ground,base);
    const mat=actor.material;
    const geometry=k.finish();
    floor.align(geometry);
    dry.align(geometry);
    verges=planting(geometry,pathStart,pathEnd,[1.69,1.13,2.26],[1.35,.95,.86]);
    foliage=planting(geometry,leafless,growing,[1,1,1],[2.06,.78,.57]);
    bare=geometry.index.array.indexOf(leafless);
    spring=geometry.index.array.indexOf(growing);
    leafEnd=geometry.index.array.indexOf(autumn);
    geometry.setDrawRange(0,bare);
    mesh=new T.Mesh(geometry,mat);
    mesh.position.set(x,y,z);
    mesh.rotation.y=-angle*rad;
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.name='KP Chongsan Store';
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);scene.add(actor);
    collider?.addExtra(solids);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    const read=plotHeight(tx,tz,tile);
    job=build((u,v)=>read(...world(u,v))-y);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* tests and preview */ }
  });
  let season,last,day;
  function watch(read,hour,pos,now=performance.now()){
    if(!mesh)return;
    const date=Date.now(),next=floor((date+32400000)/86400000);
    if(read&&(last!==read||next!==day)){
      last=read;day=next;
      const shade=read(date,origin.lat,y);
      season=shade.k;
      verges(shade);
      foliage(shade);
    }
    const mode=globalThis.__game?.weather?.mode;
    const dry=season==='autumn'&&mode!=='rain'&&mode!=='storm'&&mode!=='snow';
    const light=hour??globalThis.__game?.clockH?.()??12;
    const drying=dry&&light>=6&&light<19;
    const leaves=season==='summer'||season==='autumn';
    const g=mesh.geometry;
    const count=drying?g.index.count:leaves?leafEnd:season==='spring'?spring:bare;
    if(g.drawRange.count!==count)g.setDrawRange(0,count);
    const near=pos?(pos.x-actor.position.x)**2+(pos.z-actor.position.z)**2:Infinity;
    const active=drying&&light>=8&&light<17;
    if(active!==actor.visible){
      if(active&&near<.94)return;
      if(active)collider?.addExtra(stance);
      else collider?.removeExtra(stance);
      actor.visible=active;
    }
    if(active&&near<42*42)pose(now);
  }
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;job?.return();
    if(mesh){
      collider?.removeExtra(solids);
      if(actor.visible)collider?.removeExtra(stance);
      scene.remove(actor);
      actor.skeleton.dispose();
      globalThis.__koopRest?.discard?.(actor.geometry);
      actor.geometry.dispose();
      scene.remove(mesh);
      globalThis.__koopRest?.discard?.(mesh.geometry);
      mesh.geometry.dispose();mesh.material.dispose();
    }
    map?.dispose();
    mesh=map=job=pose=actor=verges=foliage=null;
  }};
}
