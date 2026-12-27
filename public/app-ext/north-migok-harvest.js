// A roadside group based on the June 2008 Migok photographs. Model
// coordinates face +X. These are fictional figures, outside the census.
import { workshop, footprint, plotHeight } from './north-display-kit.js';
import { add, mix, oval, joint, taper, portrait, sleeve } from './north-janggi-coats.js';
import { rod } from './north-moorings.js';
import { rings, flex } from './north-arm-poses.js';

const {PI,cos,sin,abs,min,max,sqrt,hypot,floor}=Math;
const tau=2*PI,sides=[-1,1],blank=[499,17,0,0];
const white=0xffffff,cotton=0xe6dece,glove=0xc5ba9c,leather=0x3d3032;
const reed=0xc39862,rind=0x987043,twine=0x76512a;
const worker={coat:0xac804e,panel:0xbd8e65,seam:0x753c32,trousers:0x36353a,
  skin:0xb47b5c,hair:0x32282b,fringe:null};
const binder={coat:0x913e3d,panel:0xa94b49,seam:0x782c34,trousers:0x3a2e2d,
  skin:0xbe805d,hair:0x282427,fringe:null};
const carrier={coat:0x817d61,panel:0x938f72,seam:0x656046,trousers:0x31303a,
  skin:0xaa6e4c,hair:0x302c31,temples:0x4d4742};
const picking=[13.343,7.742,-52],tying=[14.829,7.497,-137],walking=[17.046,6.484,-153];

const leaf=[6,6,94,114],wicker=[110,6,106,114],blouse=[226,6,128,114],kerchief=[364,6,112,114];
function* paint(T){
  const data=new Uint8Array(512*128*4).fill(255);
  function stamp([x,y,w,h],fn){
    for(let j=-3;j<h+4;j++)for(let i=-3;i<w+4;i++){
      const u=min(w,max(0,i)),v=min(h,max(0,j));
      const k=fn(u,v),a=4*((127-j-y)*512+x+i);
      data[a]=k>>16;data[a+1]=k>>8;data[a+2]=k;
    }
  }
  stamp(leaf,(i,j)=>{
    const d=abs(i-47),root=2+j*j*.00128;
    if(d<root)return d>root*.78?0xb1c582:0xe9e9b5;
    const v=j+d*.61+d*d*.009+1.6*sin(j*.21+i*.25);
    if(v%22<1.5+j*.011)return j>67?0xc0d381:0x9db853;
    return (i*5+j*7)%31<6?0x81a740:v%22<5?0x6f972f:j>86?0x93b45c:0x5a8936;
  });
  stamp(wicker,(i,j)=>{
    const a=i%8,b=j%6;
    if((floor(i/8)+floor(j/6))%2)return a===0?twine:a<3?reed:a===7?rind:0xe4c390;
    return b===0?0x704d32:b===1?0xe8c68f:b===5?rind:0xcda56d;
  });
  yield;
  stamp(blouse,(i,j)=>{
    const x=i%32-16,y=(j+16*floor(i/32))%38-19;
    if(abs(x+y*.52)<8&&abs(x-y*.52)<8)return abs(x)+abs(y)<4?0xedba60:0x833c28;
    if(abs(x)+abs(y)*.63<14)return 0xd7913e;
    return x*y>0?0x56442b:0xcfc09f;
  });
  stamp(kerchief,(i,j)=>{
    const x=i%28-14,y=(j+14*floor(i/28))%28-14,d=x*x+y*y;
    if(d<7)return 0x803332;
    if(d<49+20*sin(Math.atan2(y,x)*5))return x<0?0xf7c66f:0xe6914d;
    if(abs(x+y)<3&&d<188)return 0x887246;
    return 0xa62630;
  });
  const map=new T.DataTexture(data,512,128);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;
  map.needsUpdate=true;
  return map;
}

// A short patch of fabric, reed or leaf with the UVs cut on the folds.
function strip(kit,a,b,c,d,[x,y,w,h],tone=white){
  kit.face(a,b,c,null,tone,[x,y,w,h]);
  kit.face(c,d,a,null,tone,[x+w,y+h,-w,-h]);
}

// A cut stem, ivory heart and whorl of folded leaves. Tip the whole
// head about the stem when carried. Each outer rib runs into its tip.
function cabbage(kit,base,turn,size,tilt=0,carried=false){
  const c=cos(tilt),s=sin(tilt),q=cos(turn),l=sin(turn);
  function p(x,y,z){
    const u=q*x-l*z,v=l*x+q*z;
    return add(base,size*u,size*(y*c-v*s),size*(y*s+v*c));
  }
  const axis=(y,r,a)=>p(r*cos(a),y,r*sin(a));
  const stem=0xced5a1;
  taper(kit,p(0,-.014,0),p(0,.268,0),[[0,.003,.003],[.014,.042,.042,0xd6ce98],
    [.176,.066,.066,stem],[.402,.111,.111,0xb6c570],[.735,.102,.102,0xc6d477],
    [.948,.066,.066,0xc2d986],[1,.004,.004,0xe1e59c]],8,[1,0,0]);
  for(let k=0;k<10;k++){
    const inner=k>=6,a=2.4*k,t=inner?.787:carried?1.084:.932;
    const h=inner?.04:0,f=inner?.928:.812+.112*sin(1.78*k);
    const point=(y,r,z)=>axis(y*f+h,r*t,a+z);
    const tint=inner?0xedffb2:k%2?0xddebbc:white;
    const left=point(.007,.038,-.341),right=point(.01,.038,.353);
    const A=point(.096,.132,-.608),B=point(.099,.13,.647);
    const C=point(.188,.161,.601),D=point(.187,.168,-.683);
    const E=point(.276,.154,.466),F=point(.253,.157,-.54);
    const G=point(.311,.131,.271),H=point(.306,.146,-.306);
    const M=point(.174,.185,.032),N=point(.272,.19,.047);
    const L=point(.325,.15,.086);
    strip(kit,left,right,B,A,[6,83,94,37],tint);
    const rib=point(.092,.143,0);
    strip(kit,A,rib,M,D,[6,48,47,35],tint);
    strip(kit,rib,B,C,M,[53,48,47,35],tint);
    strip(kit,D,M,N,F,[6,19,47,29],tint);
    strip(kit,M,C,E,N,[53,19,47,29],tint);
    strip(kit,F,N,L,H,[6,6,47,13],tint);
    strip(kit,N,E,G,L,[53,6,47,13],tint);
  }
}

// Open-front scoops leaning on the soil. Weave the sides and wind
// the light binding over each junction of the two bamboo strips.
function scoop(kit,grade){
  const n=9;
  function rim(i,h){
    const t=i*PI/n,b=.5-.5*cos(2*t);
    const u=.14-.55*sin(t)-h*.072,v=.349*cos(t)*(1+.137*h);
    return [u,.017+grade(u,v)+h*(.11+.22*b),v];
  }
  for(let j=0;j<n;j++){
    const a=rim(j,0),b=rim(j+1,0),c=rim(j+1,1),d=rim(j,1);
    const fa=[.396,.012+grade(.396,a[2]),a[2]],fb=[.396,.012+grade(.396,b[2]),b[2]];
    strip(kit,fa,fb,b,a,wicker);
    strip(kit,a,b,c,d,wicker);
    rod(kit,d,c,.017,rind);
    rod(kit,d,mix(d,c,.173),.019,reed);
    rod(kit,a,d,.009,reed);
    if(j===0||j===n-1){
      const [p,q,r]=j===0?[fa,a,d]:[fb,b,c];
      kit.face(p,q,r,null,reed,wicker);
      rod(kit,r,p,.014,rind);
    }
  }
  rod(kit,[.403,.014+grade(.403,-.358),-.358],[.403,.014+grade(.403,.358),.358],.014,reed);
}

function straw(kit,a,b,count,t=.35){
  for(let i=0;i<count;i++){
    const angle=i*2.4,c=cos(angle),s=sin(angle),r=.058-.012*(i%4);
    const p=add(a,.093*c,.035*s,.013*(i%3)),m=add(mix(a,b,t),r*c,r*s,0),q=add(b,.104*c,.064*s,-.027*(i%5));
    rod(kit,p,m,.007,i%3?0xddb665:0x96713a);
    rod(kit,m,q,.006,i%2?0xc79746:0xd2ad62);
  }
  taper(kit,a,b,[[t-.034,.068,.068],[t-.024,.063,.063,rind],[t+.008,.063,.063,twine],
    [t+.024,.066,.066,rind]],8,[1,0,0]);
}

function shoe(kit,x,y,z){
  rings(kit,[[x+.041,y-.014,z,.123,.047],[x+.05,y+.009,z,.134,.055,0x231f23],
    [x+.05,y+.027,z,.134,.055,0x584d46],[x+.043,y+.065,z,.125,.053,leather],
    [x-.003,y+.087,z,.073,.049,leather],[x-.006,y+.121,z,.058,.043,0x493a36]],9);
  for(let i=0;i<3;i++)rod(kit,[x+.052+.016*i,y+.091-.005*i,z-.032],
    [x+.067+.016*i,y+.087-.005*i,z+.032],.003,0x796657);
}

function legs(kit,{trousers},seated,stride){
  for(const k of sides){
    const hip=[seated?0:-.007,seated?.409:.885,.087*k];
    const x=k*stride;
    const down=seated&&k===1;
    const knee=seated?down?[.293,.098,.166]:[.212,.47,-.446]:[.079+x*.5,.493,.133*k];
    const heel=seated?down?[-.128,.1,.175]:[.147,.098,-.389]:[x,.098,.151*k];
    taper(kit,hip,knee,[[-.229,.041,.068],[-.113,.091,.097,trousers],
      [.144,.102,.093,trousers],[.577,.101,.094,trousers],
      [.85,.093,.089,trousers],[1.071,.085,.085,trousers],[1.21,.018,.024,trousers]],9);
    taper(kit,knee,heel,[[-.183,.038,.042],[.046,.087,.083,trousers],
      [.163,.084,.084,trousers],[.209,.091,.085,trousers],[.709,.074,.072,trousers],
      [.741,.081,.077,trousers],[.905,.067,.067,trousers],[1.026,.072,.073,trousers],
      [1.051,.044,.041,trousers]],8);
    if(down){
      const toe=add(heel,-.191,-.052,.018);
      joint(kit,heel,toe,.068,.041,leather);
      rod(kit,add(heel,.036,-.057,0),add(toe,.016,-.024,0),.021,0x232127);
    }else if(seated){
      // The planted foot turns with the knee.
      const c=cos(-.77),s=sin(-.77);
      const point=p=>p&&[heel[0]+p[0]*c-p[2]*s,p[1],heel[2]+p[0]*s+p[2]*c];
      shoe({face:(a,b,c,d,...rest)=>kit.face(point(a),point(b),point(c),point(d),...rest)},0,0,0);
    }else shoe(kit,heel[0],0,heel[2]);
  }
}

// Fold the blouse around a tilted spine, including the lapels. Keep the
// pattern continuous across the changing radius of the pleats.
function jacket(kit,palette,y,pitch){
  const {coat,panel,seam,skin}=palette,c=cos(pitch),s=sin(pitch);
  const p=(a,b,d)=>[a*c+b*s,y+b*c-a*s,d];
  const rows=[[-.082,.2,.235],[.003,.181,.222],[.145,.152,.175],
    [.28,.155,.178],[.439,.142,.197],[.494,.122,.193],[.551,.078,.098]];
  const seated=palette===worker;
  if(seated)rings(kit,[[0,.318,0,.085,.123],[.008,.382,0,.132,.163,palette.trousers],
    [.062,.494,0,.125,.158,palette.trousers],[.074,.523,0,.115,.141,leather]],12);
  let prev;
  for(let j=0;j<rows.length;j++){
    const [h,w,d]=rows[j],ring=[];
    for(let i=0;i<12;i++){
      const a=-tau*i/12;
      let b=h,f=w;
      // Raise the hem across the lap, leaving its tail loose behind.
      if(seated&&j<3){
        const knee=max(max(0,-sin(a))*(1+.339*cos(a)),.737*cos(a)+.566*sin(a));
        b+=[.279,.196,.075][j]*knee;
        f-=[.026,.021,.008][j]*knee;
      }
      ring.push(p(f*cos(a),b,d*sin(a)));
    }
    if(prev)for(let i=0;i<12;i++){
      const r=(i+1)%12;
      if(palette===worker){
        const t=rows[j-1][0];
        strip(kit,prev[i],prev[r],ring[r],ring[i],
          [blouse[0]+32*(i%4),6+(.551-h)*179,32,(h-t)*179]);
      }else{
        const dye=j===1?seam:i===2||i===9?panel:coat;
        kit.face(prev[i],prev[r],ring[r],ring[i],dye,null,.8);
      }
    }
    prev=ring;
  }
  joint(kit,p(.012,.49,0),p(.044,.667,0),.073,.063,skin,undefined,9);
  for(const k of sides){
    const a=p(.018,.565,k*.058),b=p(.132,.466,.123*k);
    kit.face(a,p(-.03,.501,k*.16),b,null,panel);
    kit.face(a,b,p(.114,.544,k*.034),null,panel);
    kit.face(b,p(.159,.36,k*.012),p(.126,.527,k*.043),null,seam);
  }
  if(palette===carrier){
    // Two flap pockets sit to either side of the shirt placket.
    for(const k of sides){
      function at(y,z){
        const row=rows.findIndex(([v])=>v>=y);
        const [h,w,d]=rows[row-1],[H,W,D]=rows[row];
        const t=(y-h)/(H-h),r=z/(d+t*(D-d));
        return p((w+t*(W-w))*(r<.5?1-.268*r:1.366-r)+.005,y,k*z);
      }
      for(const [a,b] of [[.031,.089],[.089,.134]]){
        strip(kit,at(.243,a),at(.243,b),at(.367,b),at(.367,a),blank,panel);
        strip(kit,at(.368,a),at(.368,b),at(.398,b),at(.398,a),blank,seam);
      }
      oval(kit,at(.361,.071),.007,.007,.007,cotton,5);
    }
  }
  for(let i=seated?2:0;i<5;i++){
    const h=i*.091,w=[.186,.17,.161,.159,.154][i];
    oval(kit,p(w,h,0),.007,.007,.007,cotton,5);
  }
}

function sunHat(kit,p){
  const bleached=0xe6dfca,shade=0xc6bda3;
  function disc(h,r,u,d,col,n){
    for(let i=0;i<n;i++){
      const point=(b,t,k)=>p(t*cos(tau*(k-i)/n),b,t*sin(tau*(k-i)/n));
      kit.face(point(h,r,0),point(h,r,-1),point(u,d,-1),point(u,d,0),col,null,.873);
    }
  }
  disc(.049,.221,.053,.226,shade,24);
  disc(.053,.226,.082,.117,bleached,24);
  disc(.082,.117,.092,.117,shade,24);
  disc(.092,.117,.156,.078,bleached,24);
  disc(.156,.078,.171,.001,cotton,24);
}

function scarf(kit,p){
  const rows=[[-.079,-.087,.061,.086],[-.032,-.023,.102,.115],
    [-.021,.069,.11,.111],[-.038,.132,.097,.086],[-.038,.158,.032,.026]];
  let prev;
  for(let j=0;j<rows.length;j++){
    const [x,y,w,d]=rows[j],row=[];
    for(let i=0;i<=10;i++){
      const gap=[1.433,1.138,.662,0,0][j];
      const a=-gap-(tau-2*gap)*i/10;
      row.push(p(x+w*cos(a),y,d*sin(a)));
    }
    if(prev)for(let i=0;i<10;i++)strip(kit,prev[i],prev[i+1],row[i+1],row[i],
      [kerchief[0]+22*(i%5),6+(4-j)*28,22,28]);
    prev=row;
  }
  const knot=p(-.127,-.069,0);
  oval(kit,knot,.042,.035,.051,0xb53832);
  for(const k of sides){
    strip(kit,p(-.176,-.21,.021*k),p(-.143,-.142,.094*k),
      p(-.119,-.05,.033*k),knot,kerchief);
    rod(kit,knot,p(-.169,-.212,.024*k),.007,0x8e2527);
  }
}

function head(kit,palette){
  const bent=palette===worker,red=palette===binder;
  const origin=bent?[.458,.966,0]:red?[.147,1.592,0]:[.207,1.598,0];
  const pitch=bent?.627:red?.397:.225;
  portrait(kit,origin,pitch,palette,false);
  const c=cos(pitch),s=sin(pitch),p=(a,b,d)=>add(origin,c*a+s*b,c*b-s*a,d);
  if(bent){
    sunHat(kit,p);
    oval(kit,p(-.139,-.012,0),.057,.052,.053,palette.hair);
  }else if(red)scarf(kit,p);
}

// Fixed upper and lower arm lengths, with the elbow bent away from
// the body on the circle around the shoulder-to-wrist axis.
function reach(kit,a,b,k,palette){
  const axis=b.map((v,i)=>v-a[i]),d=hypot(...axis);
  const f=(.308**2-.289**2+d*d)/(2*d*d);
  // Tuck the left elbow inside the raised knee while sorting.
  const down=[-.671,-1,palette===worker&&k===-1?.212:.531*k];
  const t=axis.reduce((s,v,i)=>s+down[i]*v,0)/(d*d);
  const q=axis.map((v,i)=>down[i]-v*t);
  const r=sqrt(.308**2-(f*d)**2)/hypot(...q);
  const elbow=axis.map((v,i)=>a[i]+f*v+r*q[i]);
  sleeve(kit,a,elbow,b,palette,false);
}

function sort(kit,t){
  const root=[.663-.089*t,.024+.191*t,0];
  cabbage(kit,root,1.187,.988);
  for(const k of sides){
    const palm=add(root,0,.136,k<0?-.194:.2024);
    const wrist=add(palm,-.078,.095,.026*k);
    reach(kit,[.324,.777,.179*k],wrist,k,worker);
    const edge=add(palm,.04,-.012,-.001*k);
    taper(kit,wrist,edge,[[-.146,.031,.032],[.041,.043,.042,0x9b4c3b],
      [.092,.043,.042,0xa05c49],[.121,.039,.036,cotton],[.539,.042,.039,glove],
      [.841,.037,.034,glove],[1.029,.021,.018,glove]],8);
    oval(kit,add(palm,.018,-.007,.001*k),.041,.039,.028,glove,7);
    for(let j=0;j<3;j++)joint(kit,add(palm,.025,.022*j-.027,-.012*k),
      add(palm,.089,.022*j-.029,-.044*k),.013,.011,glove,undefined,5);
    joint(kit,palm,add(palm,.031,.056,-.033*k),.019,.016,cotton);
  }
}

function carrying(kit){
  for(const k of sides){
    const hand=[.195-.079*k,.798-.021*k,.354*k];
    const wrist=add(hand,-.041,.064,-.039*k);
    reach(kit,[.102,1.377,.174*k],wrist,k,carrier);
    joint(kit,wrist,hand,.039,.042,glove);
    oval(kit,hand,.052,.054,.046,glove);
    const base=add(hand,.021,.024,.037*k);
    cabbage(kit,base,1.531*k,.969+.112*k,PI-.159*k,true);
    joint(kit,add(hand,.037,.034,0),add(hand,.047,-.019,.039*k),.017,.014,cotton);
    for(let j=0;j<3;j++){
      const crease=add(hand,.019,.019-j*.018,.077*k);
      joint(kit,add(hand,-.026,.016-j*.018,.017*k),crease,.013,.012,glove,undefined,5);
      joint(kit,crease,add(crease,.046,.005,-.023*k),.012,.009,cotton,undefined,5);
    }
  }
}

function bundle(kit){
  const mid=[.392,1.046,0];
  straw(kit,add(mid,.01,-.069,-.462),add(mid,-.024,.068,.513),18,.503);
  for(const k of sides){
    const palm=add(mid,-.003,.026*k-.089,.161*k),wrist=add(palm,-.076,.043,.039*k);
    reach(kit,[.061,1.385,.185*k],wrist,k,binder);
    joint(kit,wrist,palm,.036,.034,glove);
    oval(kit,palm,.053,.055,.054,glove);
    for(let i=0;i<3;i++){
      const p=add(palm,.079,.051,.025*(i-1));
      joint(kit,add(palm,.028,.013,.025*(i-1)),p,.015,.013,glove,undefined,5);
      joint(kit,p,add(p,-.003,.05,-.007),.013,.01,cotton,undefined,5);
    }
    joint(kit,add(palm,-.04,.016,.039*k),add(palm,-.067,.099,.069*k),.022,.015,glove);
  }
}

function* person(kit,palette,stride){
  const bent=palette===worker;
  legs(kit,palette,bent,stride);
  jacket(kit,palette,bent?.407:.907,bent?.744:palette===binder?.126:.209);
  yield;
  head(kit,palette);
  if(palette===carrier)carrying(kit);
  if(palette===binder)bundle(kit);
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,angle}=site,radians=angle*PI/180,c=cos(radians),s=sin(radians);
  const tx=floor(x/1000),tz=floor(z/1000),blocks=[];
  let gone=false,job,still,moving,last,season;
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  function watch(hour,pos,ms=performance.now()){
    if(!still)return;
    const t0=Date.now()+32400000,day=floor(t0/86400000);
    if(day!==last){
      const m=new Date(t0).getUTCMonth();
      season=m===5||m===8||m===9;
      last=day;
    }
    const weather=globalThis.__game?.weather?.mode;
    const open=season&&hour>=7&&hour<18&&weather!=='rain'&&weather!=='snow'&&weather!=='storm';
    if(open!==still.visible){
      if(open&&pos&&blocks.some(b=>pos.x>b.x0-.43&&pos.x<b.x1+.43&&
        pos.z>b.z0-.43&&pos.z<b.z1+.43))return;
      still.visible=moving.visible=open;
      if(open)collider?.addExtra(blocks);
      else collider?.removeExtra(blocks);
    }
    if(!open)return;
    const active=pos&&(pos.x-x)**2+(pos.z-z)**2<38**2&&!reduced?.matches;
    const k=active?max(0,min(1,.527-.666*cos(ms*.00104))):.667;
    const t=2*k*k*(3-2*k);
    moving.morphTargetInfluences[0]=1-abs(t-1);
    moving.morphTargetInfluences[1]=max(0,t-1);
  }
  function* build(at){
    const kit=workshop(T,128,blank);
    // The planted surface follows two triangles per bed in north-migok.
    // Sample those triangles, including the diagonal by the shallow scoops.
    const ground=(u,v)=>at(x+c*u-s*v,z+s*u+c*v);
    function soil(u,v){
      const w=(44.4-9.27-2.3)/5,d=112/12;
      const i=10.42+w*floor((u-10.42)/w),j=5.41;
      const a=(u-i)/w,b=(v-j)/d;
      return .086+ground(i,j)*(1-max(a,b))+ground(i+w,j+d)*min(a,b)
        +(a>b?ground(i+w,j)*(a-b):ground(i,j+d)*(b-a));
    }
    function place(k,[u,v,a],back,front,d,h,side=0){
      const y=soil(u,v);
      k.place(u,y,v,a);
      const b=a*PI/180;
      if(h){
        const r=(front-back)/2,f=back+r;
        const p=u+f*cos(b),q=v+f*sin(b);
        blocks.push(footprint({x:x+c*p-s*q,y,z:z+s*p+c*q,angle:angle+a},r,side-d,side+d,h));
      }
      return (l,m)=>soil(u+l*cos(b)-m*sin(b),v+l*sin(b)+m*cos(b))-y;
    }
    place(kit,picking,-.295,.849,.386,1.187,-.118);
    yield* person(kit,worker,0);
    yield;
    place(kit,tying,-.233,.502,.307,1.74);
    yield* person(kit,binder,.097);
    yield;
    place(kit,walking,-.249,.478,.465,1.752);
    yield* person(kit,carrier,.167);
    yield;
    scoop(kit,place(kit,[11.697,5.988,-94],-.496,.365,.318,.331));
    scoop(kit,place(kit,[12.766,5.942,-71],-.496,.365,.318,.331));
    place(kit,[15.768,7.129,18],-.282,.245,.411,.295);
    straw(kit,[-.101,.084,-.484],[.006,.092,.535],25);
    straw(kit,[.051,.094,-.371],[.147,.103,.576],23);
    yield;
    for(const [u,v,t,r] of [[11.548,6.928,1,.976],[11.867,7.01,2,1.2],
      [11.78,7.333,.6,1.061],[12.21,7.126,3.14,1.093],[12.138,7.505,.1,.904],
      [13.976,7.849,.249,1],[14.126,8.231,2.3,1.2],[14.433,8.109,-1,.986]]){
      place(kit,[u,v,0]);
      cabbage(kit,[0,.013,0],t,r,.187*sin(t));
    }
    const fixed=kit.finish();
    yield;
    const arm=yield* flex(T,t=>{
      const m=workshop(T,128,blank);
      place(m,picking);
      sort(m,t);
      return m.finish();
    });
    const map=yield* paint(T);
    const material=new T.MeshLambertMaterial({vertexColors:true,map,side:T.DoubleSide});
    function show(g,name){
      const m=new T.Mesh(g,material);
      m.name=name;m.position.set(x,0,z);m.rotation.y=-radians;
      m.castShadow=m.receiveShadow=true;m.visible=false;
      m.updateMatrix();m.matrixAutoUpdate=false;
      scene.add(m);return m;
    }
    still=show(fixed,'KP Migok field workers');
    moving=show(arm,'KP Migok sorting cabbages');
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(plotHeight(tx,tz,tile));
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* source viewer */ }
  });
  return {ready,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!still){job?.return();return;}
    if(still.visible)collider?.removeExtra(blocks);
    for(const m of [still,moving]){
      scene.remove(m);globalThis.__koopRest?.discard(m.geometry);
      m.geometry.dispose();
    }
    still.material.map.dispose();still.material.dispose();
    still=moving=job=null;
  }};
}
