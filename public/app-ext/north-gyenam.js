// Gyenam-ri, Sinwon County. The long axis follows the playground,
// +Z looks across the water. Sources and estimates in NORTH_PHOTOS.md.
import { footprint, workshop } from './north-display-kit.js';

const {PI,sin,cos,min,max,abs,sqrt,floor}=Math,tau=2*PI,both=[-1,1];
const base=181.2,edge=7.88;
const blue=0x24659c, red=0xcb4c3b, gold=0xe7b645, silver=0xb4bdbc, iron=0x485052;
const cream=0xf1edda, white=0xfffcf3,coal=0x252725, pine=0x466034;
const ashlar=[4,4,248,119], grass=[260,4,248,119],leaves=[4,131,248,121];
const walk=[261,132,173,117],blank=[448,192,0,0];
// Drop to the bridge asphalt at the upstream end. The edge above the
// channel is open only where it meets the mapped abutment.
const entry=u=>max(0,(-28-u)/4);
const road=u=>.052+.019*u-.426*entry(u)-.011*max(0,u-20);
const lawn=(u,v)=>road(u)+.044+.154*entry(u)+(.052+.041*entry(u))*(4-v);
const yard=(u,v)=>v<4?lawn(u,v):road(u);
const apron=u=>road(-32)+.393*(u+32);
const at=(u,v,lift=0)=>[u,lawn(u,v)+lift,v];
const add=(p,x,y,z)=>[p[0]+x,p[1]+y,p[2]+z];

function dice(){
  let seed=588002019;
  return ()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)>>>8)/16777216;
}

// One small swatch per surface. The mortar follows the second nearest
// stone centre. A narrow highlight runs along the sunward edge.
function* paint(T){
  const rand=dice(),pixels=new Uint8Array(256*128*4);
  function dot(x,y,r,g=r,b=r){
    const k=((127-y)*256+x)*4;
    pixels[k]=min(255,r);pixels[k+1]=min(255,g);pixels[k+2]=min(255,b);pixels[k+3]=255;
  }
  const rock=Array.from({length:12*16},(_,i)=>[i%16-1+rand(),floor(i/16)-1+rand(),164+rand()*86]);
  for(let y=0;y<64;y++){
    for(let x=0;x<128;x++){
      const u=x/10,v=y/6.8;
      let a=100,b=100,luma,dy;
      for(let j=floor(v);j<=floor(v)+2;j++)for(let i=floor(u);i<=floor(u)+2;i++){
        const [m,n,shade]=rock[16*j+i],dist=(m-u)**2+(n-v)**2;
        if(dist<a){b=a;a=dist;luma=shade;dy=v-n;}
        else if(dist<b)b=dist;
      }
      const noise=rand()*22-11;
      const k=(b-a<.083?100:luma+(b-a<.29?(dy<0?24:-21):0))+noise;
      dot(x,y,k,k-2,k-7);
      dot(x+128,y,184+rand()*57+14*sin(.4*x)*sin(.7*y));
      dot(x,y+64,(rand()<.084?94:139)+rand()*100+12*sin(.41*x+.88*y));
      dot(x+128,y+64,x>=92?255:228+noise*.63+5*sin(.18*x+.2*y));
    }
    if(y%16===15)yield;
  }
  leafInk(pixels);
  const map=new T.DataTexture(pixels,256,128);
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function wall({face},x,q,z,w,h,color,art,rise=0){
  const a=yard(x,z)+rise,b=yard(q,z)+rise,t=z+w;
  face([x,a,t],[q,b,t],[q,b+h,t],[x,a+h,t],color,art,.64);
  face([q,b,z],[x,a,z],[x,a+h,z],[q,b+h,z],color,art,.67);
  face([x,a,z],[x,a,t],[x,a+h,t],[x,a+h,z],color,art);
  face([q,b,t],[q,b,z],[q,b+h,z],[q,b+h,t],color,art);
  face([x,a+h,t],[q,b+h,t],[q,b+h,z],[x,a+h,z],color,art);
  if(rise)face([x,a,z],[q,b,z],[q,b,t],[x,a,t],color,art);
}

function* bank(kit,solid){
  const {face,box}=kit;
  const stone=0xc2b99d;
  for(let j=0;j<32;j++){
    const a=-32+j*2,b=a+2,y=road(a),t=road(b);
    for(let v=-6;v<4;v+=2){
      face(at(a,v+2),at(b,v+2),at(b,v),at(a,v),j%3?0x81934f:0x87984e,grass);
    }
    const side=4;
    face([a,y,edge],[b,t,edge],[b,t,side],[a,y,side],0xdfd6c0,walk);
    face([a,y,side],[b,t,side],[b,lawn(b,4),side],[a,lawn(a,4),side],0xb2a68b);
    // Edge stones are battered outwards into the channel.
    face([a,-3,edge+.85],[b,-3,edge+.85],[b,t,edge],[a,y,edge],stone,ashlar,.45);
    face([a,y-.146,edge+.056],[b,t-.146,edge+.056],[b,t,edge+.056],[a,y,edge+.056],cream);
    face([a,y,edge+.056],[b,t,edge+.056],[b,t,edge],[a,y,edge],cream);
    face([a,y+.005,edge],[a+.019,y+.005,edge],[a+.019,y+.005,side],[a,y+.005,side],0xb8af99);
    const v=7.46;
    box(a,y+.369,v,.102,.77,.146,0xb6b6a7);
    box(a,y+.041,v,.161,.091,.208,0x95988a);
    wall(kit,a,b,v-.106,.212,.17,white,null,.645);
    if(j%8===7)yield;
  }
  for(const d of both){
    const a=d*32,y=road(a);
    const cut=(v,w,h,k)=>face([a,-3,v],[a,-3,w],[a,k,w],[a,h,v],stone,ashlar);
    const lip=lawn(a,4),back=lawn(a,-6);
    if(d>0){cut(edge,4,y,y);cut(4,-6,lip,back);}
    else{cut(4,edge,y,y);cut(-6,4,back,lip);}
  }
  // Cover the seam between the end of the sloping bridge mesh and
  // the final paving slab. Pedestrians step across its full width.
  const join=-32.48,y=apron(join),h=road(-32);
  face([join,y,7.26],[-32,h,7.26],[-32,h,4.54],[join,y,4.54],0xded3b8,walk);
  face([join,y-.37,7.26],[-32,h-.37,7.26],[-32,h,7.26],[join,y,7.26],stone);
  face([-32,h-.37,4.54],[join,y-.37,4.54],[join,y,4.54],[-32,h,4.54],stone);
  face([join,y-.37,4.54],[join,y-.37,7.26],[join,y,7.26],[join,y,4.54],stone);
  box(32,road(32)+.37,7.46,.102,.77,.146,0xb6b6a7);
  solid(0,7.46,64,.25,1.04);
  // Turn the rail towards the end of the lawn. Leave a pedestrian gap
  // next to the bridge at the other end.
  for(const v of [2.52,4.166,5.81])box(32,road(32)+.405,v,.102,.795,.146,0xb6b6a7);
  box(32,road(32)+.73,4.95,.19,.17,5.002,white);
  solid(32,4.95,.215,5.002,1.04);
  for(let i=-32;i<32;i+=4){
    if(i!==-8 && i!==16){
      wall(kit,i,i+4,-5.86,.36,.54,stone,ashlar);
      wall(kit,i,i+4,-5.935,.502,.091,cream,null,.54);
      wall(kit,i+.08,i+3.92,-5.95,.73,.81,i%3===0?0x486534:0x4a682f,leaves,.63);
      solid(i+2,-5.62,4,.8,1.45);
    }
    const q=i+4;
    face([q,-2,-6],[i,-2,-6],at(i,-6),at(q,-6),stone,ashlar);
  }
}

// Keep the moving frame perpendicular to the tangent as an arm changes
// from horizontal, through vertical, and back to a flattened tip.
function sculpt(T,{face}){
  const vector=p=>new T.Vector3(...p);
  const points=(n,f)=>Array.from({length:n},(_,i)=>f(tau*i/n,i));
  function join(a,b,color,shade=.89){
    for(let i=0;i<a.length;i++){
      const j=(i+1)%a.length;
      face(a[i],a[j],b[j],b[i],color,null,shade);
    }
  }
  function tube(path,color,n=7){
    let ring,side;
    for(let j=0;j<path.length;j++){
      const [x,y,z,r,w=r]=path[j];
      const dir=vector(path[min(path.length-1,j+1)]).sub(vector(path[max(0,j-1)])).normalize();
      if(!side)side=abs(dir.y)>.9?new T.Vector3(1,0,0):new T.Vector3(0,1,0);
      const back=new T.Vector3().crossVectors(dir,side).normalize();
      side.crossVectors(back,dir).normalize();
      const next=points(n,t=>{
        const a=r*cos(t),b=w*sin(t);
        return [x+a*side.x+b*back.x,y+a*side.y+b*back.y,z+a*side.z+b*back.z];
      });
      if(ring)join(ring,next,color,.96);
      const end=j===path.length-1;
      if(!j||end)for(let i=1;i<n-1;i++)face(next[0],next[end?i:i+1],next[end?i+1:i],null,color);
      ring=next;
    }
  }
  function rod(p,q,d,color,n=5){
    tube([[...p,d],[...q,d]],color,n);
  }
  function turn([x,y,z],profile,color,n=18){
    let ring;
    for(const [h,r,w=r] of profile){
      const next=points(n,t=>[x+r*cos(t),y+h,z-w*sin(t)]);
      if(ring)join(ring,next,color,.956);
      ring=next;
    }
    for(let i=1;i<n-1;i++)face(ring[0],ring[i],ring[i+1],null,color);
  }
  return {points,join,tube,rod,turn};
}

function arch(keys,steps=3){
  const path=[];
  for(let j=0;j<keys.length-1;j++){
    const prev=keys[max(0,j-1)],a=keys[j],b=keys[j+1],next=keys[min(j+2,keys.length-1)];
    for(let i=0;i<steps;i++){
      const s=i/steps,h=1-s;
      path.push(a.map((v,k)=>v+(b[k]-v)*s*s*(3-2*s)+.5*s*h*(h*(b[k]-prev[k])-s*(next[k]-v))));
    }
  }
  return [...path,keys.at(-1)];
}

function oval({face},x,z,w,d){
  const rim=t=>at(x+w*cos(t),z-d*sin(t),.019);
  for(let i=0;i<14;i++)face(at(x,z,.019),rim(i*tau/14),rim((i+1)*tau/14),null,0x536132,grass,.72);
}

// The rock pedestal is a stack of hand-cut, offset ledges. Separate
// foot stones wedge in the ends of the longer arms.
function crag({face},tools,x,z,y,sx,sy,sz,rand){
  const {points}=tools;
  const grey=[0x898675,0x868173,0x666659,0xa5a493,0x777469];
  const color=()=>grey[floor(rand()*grey.length)];
  let ring;
  for(const [h,r] of [[-.16,1],[.12,1.05],[.36,.82],[.49,.71],[.68,.55],[.9,.53],[1,.39]]){
    const strip=points(11,t=>{
      const u=t+.3*h,w=r*(.8+rand()*.35);
      return [x+sx*w*cos(u),y+sy*(h+.084*(rand()-.5)),z-sz*w*sin(u)];
    });
    for(let i=0;i<strip.length;i++){
      const k=(i+1)%strip.length;
      if(ring){
        face(ring[i],ring[k],strip[i],null,color(),null,.71);
        face(ring[k],strip[k],strip[i],null,color(),null,.84);
      }
      if(h===1)face(strip[i],strip[k],[x,y+sy,z],null,color());
    }
    ring=strip;
  }
}

function* octopus(kit,tools,solid){
  const {face}=kit,{points,tube,turn,rod}=tools;
  const x=6,z=-.65,cy=yard(x,z),rand=dice();
  const spot=(u,h,v)=>[x+u,cy+h,z+v];
  const plaster=0xf5e7df,aged=0xdecfc4,mouth=0x895846;
  crag(kit,tools,x,z,cy,1.91,3.24,1.79,rand);
  for(let i=0;i<8;i++){
    const a=i*tau/8,u=x+1.47*cos(a),v=z+1.39*sin(a);
    crag(kit,tools,u,v,yard(u,v),.49+rand()*.4,.35+rand()*.47,.48+rand()*.4,rand);
  }
  oval(kit,x,z,2.42,2.09);
  solid(x,z,3.76,3.32,3.5);
  yield;
  // The back arm loops behind the plinth. Each tip is an estimate.
  const arms=[
    [ .16,1, .27, 3.18,-.62],
    [ .8,.56, 3.14,2.45,1.02],
    [1,.07,4.47,.37,.98],
    [.85,-.54,3.62,-2.65,-.96],
    [.09,-1,.68,-3.47,.82],
    [-.74,-.59,-3.19,-2.97,-.82],
    [-1,.06,-4.48,.45,-.94],
    [-.84,.62,-3.05,2.38,-.89],
  ];
  for(const [i,[a,b,u,v,curl]] of arms.entries()){
    const near=yard(x+u,z+v)-cy, long=abs(u)>3.9, bend=i%2?.11:-.13;
    const p=(a,y,b,r)=>[...spot(a,y,b),r];
    const keys=[p(a*.45,3.16,b*.45,.318),p(a*1.15,3.18,b*1.13,.262),
      p(u*.49,long?2.76:3.22,v*.46,.232),
      p(u*(.644+bend*.43),2.36+bend,v*.68,.199),p(u*(.827+bend*.31),1.44-bend,v*(.866+bend*.33),.168),
      p(u*.942,.642+near,v*.941,.145),p(u,.197+near,v,.112),
      p(u+.37*curl,.116+near,v+.13,.095),p(u+.8*curl,.13+near,v+.17,.075),
      p(u+.92*curl,.189+near,v+.21,.047)];
    const path=arch(keys,2);
    tube(path,i%3===1?aged:plaster,10);
    if(b<.63){
      for(let j=5;j<=10;j++){
        const [px,h,pz,r]=path[j];
        const pad=[px-a*r*.83,h-.055,pz-b*r*.83];
        rod(pad,add(pad,-a*.065,-.033,-b*.065),r*.51,0xe1c9b8,7);
      }
    }
    oval(kit,x+u+.28*curl,z+v,.78,.241);
    solid(x+u*.956,z+v*.956,.43,.43,1.37);
    yield;
  }
  // Scalloped web, neck, and the slightly flattened plaster head.
  turn(spot(0,0,0),[[2.972,.64],[3.07,1.184],[3.20,1.315],[3.34,1.14],
    [3.415,.823],[3.535,.69],[3.8,.754],[4.123,.883],[4.47,.954],
    [4.829,.912],[5.12,.753],[5.305,.535],[5.383,.22],[5.392,.054]],plaster,28);
  // Low-relief, concentric dark and pale paint. Shape each stroke to
  // the face so the profile remains round at the side of the path.
  function skin(u,y,lift){
    const w=y>4.829?.912-.546*(y-4.829):y>4.47?.954-.117*(y-4.47):.954-.205*(4.47-y);
    return spot(u,y,sqrt(max(.04,w*w-u*u))+lift);
  }
  for(const sign of both){
    const eye=sign*.304;
    for(const [r,h,l,color] of [[.27,.31,.042,coal],[.222,.248,.068,0x757778],[.189,.204,.083,0xf5f0da],
      [.113,.126,.101,0x393832],[.066,.069,.12,coal],[.028,.032,.134,white]]){
      const dot=r<.03,x=eye+(dot?-.024:0),y=4.34+(dot?.06:0);
      const ring=points(18,t=>skin(x+r*cos(t),y+h*sin(t),l));
      for(let i=0;i<18;i++)face(skin(x,y,l+.034),ring[i],ring[(i+1)%18],null,color);
    }
  }
  for(let row=0;row<3;row++){
    const wave=[];
    for(let j=0;j<=14;j++){
      const t=j/14,u=(t-.5)*(.68+row*.089);
      const h=4.752+.11*row+.022*sin(t*3.8*PI);
      wave.push([...skin(u,h,.009),.023]);
    }
    tube(wave,mouth,5);
  }
  rod(spot(0,3.923,.772),spot(0,3.923,.888),.082,mouth,12);
  rod(spot(0,3.923,.886),spot(0,3.923,.892),.04,coal,9);
}

// Painted A frame, double seat and shelters along the bank.
function* play(kit,tools,solid){
  const {box,face}=kit,{rod,tube,turn}=tools;
  const x=-9.23,z=-.37,y=yard(x,z),bar=[x,y+2.96,z];
  for(const a of both){
    const post=add(bar,a*1.96,0,0);
    for(const b of both){
      const u=x+1.96*a,v=z+1.24*b;
      const foot=at(u,v),l=add(post,0,-.995,b*.42),q=add(post,0,-1.911,b*.78);
      rod(post,l,.052,blue);
      rod(l,q,.053,gold);
      rod(q,foot,.054,red);
      box(u,foot[1],v,.24,.202,.23,silver);
      oval(kit,u,v,.246,.21);
      solid(u,v,.24,.24,1);
    }
    rod(add(post,0,-2.14,-.9),add(post,0,-2.14,.9),.047,blue);
    const seat=x+a*.873;
    for(const b of both){
      const u=seat+.37*b;
      rod([u,y+.583,z],[u,y+2.98,z],.018,iron,4);
      rod([u-.051,y+2.96,z],[u+.051,y+2.96,z],.088,blue,7);
      box(u,y+.71,z,.052,.052,.405,gold);
      rod([u,y+.593,z-.164],[u,y+1.04,z-.21],.021,red);
    }
    for(const d of [-1,0,1])box(seat,y+.588,z+d*.142,.809,.063,.134,d?blue:cream);
    box(seat,y+.982,z-.208,.804,.122,.044,red);
    oval(kit,seat,z,.672,.49);
    solid(seat,z,.814,.441,1.04);
  }
  rod(add(bar,-2.08,0,0),add(bar,2.08,0,0),.081,red,8);
  yield;
  // A bent sheet with visible end ribs and a bench below. The red
  // shelter faces its neighbour on the path across the playground.
  for(const [u,v,paint] of [[-25,1.32,0xb4453f],[-16.2,-2.48,0x338cc1]]){
    const h=yard(u,v),rail=paint===0xb4453f?blue:gold;
    for(const d of both){
      const q=u+2*d;
      for(const side of both){
        const a=v+side*1.028;
        rod(at(q,a),[q,h+2.296,a],.048,rail,6);
        rod(at(q,a),at(q,a,.37),.068,red,6);
        box(q,yard(q,a),a,.202,.22,.18,silver);
        solid(q,a,.203,.191,2.4);
      }
      rod([q,h+2.297,v-1.07],[q,h+2.297,v+1.07],.05,cream,5);
      for(const k of both)rod([q,h+1.75,v+k*1.03],[q,h+2.297,v+k*.5],.031,rail);
    }
    for(let i=0;i<12;i++){
      const p=(s,j,r=0)=>{
        const t=PI*(.1+.8*j/12);
        return [u+s,h+2.094+(.722+r)*sin(t),v+(1.196+r)*cos(t)];
      };
      const a=i,b=i+1;
      face(p(2.27,a),p(2.27,b),p(-2.27,b),p(-2.27,a),paint);
      face(p(-2.27,a,-.026),p(-2.27,b,-.026),p(2.27,b,-.026),p(2.27,a,-.026),0xb0a785);
      for(const s of [-2.27,-1.11,0,1.11,2.27]){
        rod(p(s,a),p(s,b),.021,abs(s)>2?cream:paint,4);
      }
    }
    for(const d of both){
      box(u+d*1.23,h+.226,v-.56,.17,.535,.426,0x676b67);
      box(u+d*1.23,h+.715,v-.805,.068,.698,.074,rail);
      box(u,h+.516,v-.552+d*.149,3.73,.061,.137,rail);
      box(u,h+.944+d*.098,v-.789,3.73,.146,.066,paint);
    }
    box(u,h+.515,v-.547,3.73,.062,.137,cream);
    oval(kit,u,v-.57,2.06,.54);
    solid(u,v-.57,3.74,.468,1.11);
    yield;
  }

  for(const u of [-28.81,2.8,24.8]){
    const v=3.374,h=yard(u,v);
    rod([u,h,v],[u,h+4.917,v],.058,silver,7);
    rod([u,h,v],[u,h+2.424,v],.073,0x3c8870,7);
    rod([u,h,v],[u,h+.28,v],.123,iron,7);
    tube([[u,h+4.79,v,.046],[u,h+4.983,v+.051,.045],[u,h+5.112,v+.38,.043],
      [u,h+5.232,v+1.06,.039]],silver);
    const light=[u,h+5.24,v+1.245];
    rod(add(light,0,0,-.43),add(light,0,.076,.34),.122,silver,8);
    rod(add(light,0,-.06,-.324),add(light,0,0,.27),.096,white,9);
    solid(u,v,.32,.32,4.89);
  }
  yield;
  // Two white curves rise together over the retaining wall, framing
  // the round light. The far faces are not resolved in the photos.
  const u=-20.82,v=7.46,h=road(u);
  for(const d of both){
    const carp=(a,y,z,r)=>[u+d*a,h+y,v+z,r];
    const body=arch([carp(.112,.23,.87,.121),carp(.532,.628,.732,.159),
      carp(.81,1.31,.44,.28),carp(.744,1.971,.238,.388),carp(.406,2.53,.115,.302),
      carp(.351,2.621,.09,.231)],2);
    tube(body,white,10);
    for(const sign of both){
      const a=carp(.673,2.246,.173+sign*.307).slice(0,3);
      rod(a,add(a,0,0,sign*.051),.047,iron,9);
    }
    const p=carp(.861,1.94,.36).slice(0,3);
    const q=add(p,.357*d,-.52,.102),f=add(p,0,-.61,.09);
    face(p,q,f,null,cream);face(f,q,p,null,cream);
  }
  rod([u,h+.314,v+.239],[u,h+3.137,v+.239],.037,iron);
  turn([u,h+3.199,v+.239],[[-.182,.067],[-.11,.162],[0,.199],[.105,.16],[.187,.052]],cream,10);
  solid(u,v+.45,2.16,1.172,2.66);
}

// Each willow has a whitewashed foot and leaning trunk. Leave the
// branches in winter. The last index range holds only the hanging leaves.
const crown=[462,132,46,117];
function leafInk(pixels){
  const rand=dice();
  for(let y=0;y<64;y++)for(let x=231;x<256;x++){
    const i=(y*256+x)*4;
    const a=y/64,t=(x-243)/12;
    const k=144+rand()*97,bent=t+.105*sin(12*a+2*t);
    pixels[i]=pixels[i+1]=pixels[i+2]=k;
    pixels[i+3]=abs(bent)<min(.88*sqrt(a)+.031+rand()*.26,1.025-3.2*max(0,a-.696)+rand()*.18) && rand()>.11+(1-a)*.237?255:0;
  }
}
function* willow(kit,{tube,rod},solid,drops,x,z,h,rand){
  const y=yard(x,z);
  const tilt=rand()*.52-.26, bark=0x67533b;
  const root=[x,y,z];
  const crown=add(root,tilt,h*.59,-.29);
  tube([[x,y-.075,z,.144],[x,y+.175,z,.119],[x+.06,y+.946,z,.095]],cream,7);
  tube([[x+.06,y+.936,z,.1],[x-.031,y+h*.34,z-.038,.088],[...crown,.06],
    [x+tilt*1.38,y+h*.86,z-.16,.022]],bark,6);
  solid(x,z,.39,.362,h*.658);
  oval(kit,x,z,.882,.596);
  for(let i=0;i<11;i++){
    const a=i*2.39996,r=h*(.13+.22*rand());
    const top=h*(1.088-.72*r/h+.133*rand());
    const start=add(crown,0,h*(i/34-.16),0);
    const fork=[x+tilt+.66*r*cos(a),y+top-.188,z+.66*r*sin(a)];
    const tip=[x+tilt+r*cos(a),y+top,z+r*sin(a)];
    rod(start,fork,.027,bark,4);
    rod(fork,tip,.015,bark,3);
    for(let j=0;j<4;j++){
      const t=a+(j%2?PI/2:0)+.84*rand();
      drops.push([add(j<2?fork:tip,rand()*.4-.2,rand()*.75-.18,rand()*.4-.2),t,h*(.39+rand()*.318),.164+h*.063]);
    }
  }
  yield;
}
function* plant(kit,tools,solid){
  const drops=[],rand=dice();
  for(const tree of [[-28.48,-3.6,6.5],[-1.42,2.05,4.84],[13.18,1.86,4.07],
    [21.47,-2.8,6.92],[29.22,2.28,5.44]])yield* willow(kit,tools,solid,drops,...tree,rand);
  const cut=kit.count;
  for(const [i,[p,a,h,w]] of drops.entries()){
    const tip=add(p,w*.96*sin(a),-h,-.956*w*cos(a));
    const b=add(tip,-w*.38*cos(a),0,-w*.38*sin(a)),d=add(tip,w*.38*cos(a),0,w*.38*sin(a));
    const q=add(p,-w*cos(a),.27,-w*sin(a)),r=add(p,w*cos(a),-.27,w*sin(a));
    const hue=[0x68823a,0x5b7934,0x7e9345,0x516938,pine][i%5];
    kit.face(b,d,r,q,hue,crown,.63);
    kit.face(d,b,q,r,hue,crown,.64);
    if(i%60===59)yield;
  }
  return cut;
}

export function createScenery({T,scene,collider,sites:[site]}){
  const r=site.angle*PI/180,c=cos(r),s=sin(r),bounds=[];
  const surface=footprint({...site,y:base},32.48,-6,edge,7);
  surface.floor=(x,z)=>{
    if(closed)return;
    const dx=x-site.x,dz=z-site.z,u=c*dx+s*dz,v=c*dz-s*dx;
    if(abs(u)<=32.001&&v>=-6.001&&v<=edge+.001)return base+yard(u,v);
    if(u< -32&&u>=-32.481&&v>=4.54&&v<=7.26)return base+apron(u);
  };
  function solid(u,v,w,d,h){
    const b=footprint({x:site.x+c*u-s*v,z:site.z+s*u+c*v,y:base+yard(u,v),angle:site.angle},w*.5,-d*.5,d*.5,h);
    b.low-=w*.01+d*.026;b.top+=w*.01+d*.026;
    bounds.push(b);
  }
  let mesh,cut,lastDay,seasonFn,closed=false,bare=false;
  function watch(season){
    if(!season||closed)return;
    const now=Date.now(),day=floor((now+32400000)/86400000);
    if(season===seasonFn&&day===lastDay)return;
    seasonFn=season;lastDay=day;
    bare=season(now,38.166,181).k==='bare';
    if(mesh)mesh.geometry.setDrawRange(0,bare?cut:mesh.geometry.index.count);
  }
  function* build(){
    const kit=workshop(T,256,blank),tools=sculpt(T,kit);
    yield* bank(kit,solid);
    yield* octopus(kit,tools,solid);
    yield* play(kit,tools,solid);
    const firstLeaf=yield* plant(kit,tools,solid);
    const map=yield* paint(T);
    const geo=kit.finish();
    cut=geo.index.array.indexOf(firstLeaf);
    geo.setDrawRange(0,bare?cut:geo.index.count);
    mesh=new T.Mesh(geo,new T.MeshLambertMaterial({vertexColors:true,map,alphaTest:.41}));
    mesh.name='KP Gyenam bank';
    mesh.position.set(site.x,base,site.z);
    mesh.rotation.y=-r;
    mesh.receiveShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  let ready;
  if(globalThis.__koopWork)ready=globalThis.__koopWork.run(job);
  else while(!job.next().done){ /* source readers */ }
  return {ready,surface,watch,dispose(){
    if(closed)return;
    closed=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
