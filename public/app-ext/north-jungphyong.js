// Four pairs of houses and the circular building at the west end of the
// Jungphyong complex. Use the shared worker for all other footprints.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {PI,sin,cos,hypot,abs,round,min,max,fround}=Math;
const rgb=c=>[c>>16,c>>8&255,c&255].map(t=>(t/255)**2.2);
const plaster=rgb(0xf1eddf),chalk=rgb(0xf8f5ef),shade=rgb(0xc2bbaa),cool=rgb(0xb2b8b8);
const sandstone=rgb(0xc2a58d),warm=rgb(0xe4caa4),granite=rgb(0x635d55),iron=rgb(0x454442);
const jade=rgb(0x149863),leaf=rgb(0x237654),foam=rgb(0x81bb8f),teal=rgb(0x13847f);
const rouge=rgb(0xd3433a),oxide=rgb(0x9e302a),pink=rgb(0xd98676);
const timber=rgb(0xb98148),oak=rgb(0x825432),brass=rgb(0xeeb04d);
const dark=rgb(0x2d3438),glass=rgb(0x577184),curtain=rgb(0xab896b),stone=rgb(0x838378);
const both=[-1,1];
function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args,{pts,flags,k,h}=b;
  const homesite=k===2 && h===9 && pts.length===16 && (flags===68 || flags===88);
  const ring=k===0 && h===8.5 && pts.length===28 && flags===4;
  if(!b.hEst || !homesite && !ring)return homes(...args);
  let x0=Infinity,z0=Infinity,x1=-Infinity,z1=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);
    z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  if(ring ? abs(x-232698.31)>.52 || abs(z+443489.75)>.52 :
     x<232733 || x>232776 || z< -443524 || z> -443383)return homes(...args);
  // The rear edge of the eight houses runs almost east-west.
  const dx=pts[4]-pts[2],dz=pts[5]-pts[3],l=hypot(dx,dz);
  if(homesite && (abs(l-19.57)>.35 || dx<19 || abs(dz+1.16)>.25))return homes(...args);
  const a=ring?1:dx/l,c=ring?0:dz/l;
  const at=(u,y,v)=>[fround(x+a*u-c*v),fround(y),fround(z+c*u+a*v)];
  const vertex=(B,u,y,v,nx,ny,nz,color,m=5000,s,t)=>
    B.v(...at(u,y,v),nx*a-nz*c,ny,nz*a+nx*c,color,m,s,t);
  const face=(B,points,nx,ny,nz,color,m=5000)=>
    quad(B,points.map(p=>at(...p)),nx*a-nz*c,ny,nz*a+nx*c,color,m);
  const block=(B,u,y,v,w,r,d,color,cap=false)=>box(B,...at(u,y,v),w,r,d,color,a,c,5000,cap);
  const ground=(u,v)=>height(x+a*u-c*v,z+c*u+a*v);
  const seed=(round(x*2.3)^round(z*3.1))&31;
  const g={W,D,base,top,at,vertex,face,block,ground,seed,windows:0};
  if(ring)rotunda(g);
  else terrace(g,flags===68);
  if(D){
    const ridge=ring?undefined:[x-9.77*a-.9*c,z-9.77*c+.9*a,x+9.77*a-.9*c,z+9.77*c+.9*a,1.83,6.23,0,false];
    coll.push({pts,x0,z0,x1,z1,top,k,ridge,gw:false,win:g.windows,proceduralFacade:ring?0:2});
  }
  return true;
}


// Vertical face in local coordinates. A positive depth projects toward
// the street. At a gable the first coordinate runs along the side.
function facade(g,axis,dir=0){
  const {W,D,vertex,face}=g;
  const x=dir,z=dir?0:axis<0?-1:1;
  const at=(u,h,d)=>dir?[axis+x*d,h,u]:[u,h,axis+z*d];
  const band=(B,l,r,b,t,d,color,m)=>{
    face(B,[at(l,b,d),at(r,b,d),at(r,t,d),at(l,t,d)],x,0,z,color,m);
  };
  const trim=(l,r,b,t,d,c)=>band(D,l,r,b,t,d,c);
  const ledge=(B,l,r,y,d1,d2,c,ny=1)=>{
    face(B,[at(l,y,d1),at(r,y,d1),at(r,y,d2),at(l,y,d2)],0,ny,0,c);
  };
  const reveal=(B,u,b,t,d1,d2,s,c)=>{
    face(B,[at(u,b,d1),at(u,t,d1),at(u,t,d2),at(u,b,d2)],dir?0:s,0,dir?s:0,c);
  };
  function sash(u,y,width,h,row,paint,grille){
    const l=u-width/2,r=u+width/2,t=y+h;
    const slot=g.windows++,phase=(g.seed*2+1)*512+16+row;
    const pane=(u,y,c)=>vertex(W,...at(u,y,.051),x,0,z,c);
    const tint=(slot+g.seed)%6===3?curtain:glass;
    W.q(pane(l,y,dark),pane(r,y,dark),pane(r,t,tint),pane(l,t,tint));
    const v=(u,y,i,j)=>vertex(W,...at(u,y,.103),x,0,z,plaster,7020,slot+i,phase+j);
    W.q(v(l,y,.195,.216),v(r,y,.805,.216),v(r,t,.805,.819),v(l,t,.195,.819));
    if(!D)return;
    trim(l-.12,r+.12,y-.132,y,.162,paint);
    ledge(D,l-.12,r+.12,y,0,.196,chalk);
    trim(l-.105,r+.105,t,t+.118,.162,chalk);
    for(const s of both){
      const a=s<0?l-.105:r;
      trim(a,a+.105,y,t,.16,chalk);
      reveal(D,s<0?a:a+.105,y-.132,t+.117,.012,.162,s,shade);
    }
    if(width>1.2){
      trim(u-.042,u+.042,y,t,.193,chalk);
      trim(l,r,t-.389,t-.326,.202,chalk);
    }
    if(!grille)return;
    trim(l-.048,r+.048,y+.256,y+.314,.262,iron);
    for(let i=-1;i<=1;i++){
      const m=u+i*width*.464;
      trim(m-.025,m+.025,y+.016,y+.278,.248,iron);
    }
  }
  return {band,trim,ledge,reveal,sash};
}


function terrace(g,green){
  const {W,D,base,top,face,ground}=g;
  const paint=green?leaf:oxide,roof=green?jade:rouge,pastel=green?foam:pink;
  const w=9.77,front=-5.21,rear=6.93,centre=(front+rear)*.5;
  const floor=top-8.046,eave=top-1.83,rise=top-eave,level=(eave-floor)*.5;
  const roofY=v=>top-abs(v-centre)*rise/(rear-centre);
  const wing=facade(g,front),back=facade(g,rear),porch=facade(g,-7.321),loggia=facade(g,-3.63);
  const tile=green?granite:rgb(0x8e7259);
  const lower=(f,l,r)=>{
    f.band(W,l,r,base,floor,0,tile);
    if(!D)return;
    f.trim(l,r,floor-.14,floor+.052,.06,stone);
    for(let j=1;j<=3;j++){
      const y=floor-.146-j*.32;
      f.trim(l,r,y-.046,y,.066,iron);
      const step=(r-l)/max(1,round((r-l)/1.16));
      for(let m=l+(j%2?.52:1)*step;m<r-.13;m+=step)
        f.trim(m-.027,m+.027,y+.002,y+.266,.081,iron);
    }
  };
  lower(wing,-w,w);
  lower(back,-w,w);
  back.band(W,-w,w,floor,eave,0,green?plaster:warm,7000);
  for(const sign of both){
    const end=facade(g,sign*w,sign);
    lower(end,front,rear);
    end.band(W,front,rear,floor,eave,0,green?plaster:warm,7000);
    const p=(h,v)=>[w*sign,h,v];
    face(W,[p(eave,front),p(eave,rear),p(top,centre)],sign,0,0,plaster);
    if(D){
      end.trim(front,rear,floor+level-.17,floor+level+.076,.064,pastel);
      for(const j of [front+.23,rear-.23])end.trim(j-.135,j+.135,floor,eave,.096,chalk);
      end.trim(centre-1.03,centre+1.03,eave+.248,eave+.844,.102,shade);
      for(let i=-2;i<=2;i++){
        end.trim(centre-.84,centre+.84,eave+.489+i*.114,eave+.551+i*.114,.152,iron);
      }
    }
    // Two stacked loggias with a deep shade return, a stone sill and
    // connecting slabs under the recessed windows.
    const left=sign<0?-w+.216:5.693,right=sign<0?-5.693:w-.216;
    wing.band(W,sign<0?-w:right,sign<0?left:w,floor,eave,0,plaster,7000);
    const l=sign<0?right:2.895,r=sign<0?-3.215:left;
    wing.band(W,l,r,floor,eave,0,plaster,7000);
    loggia.band(W,left,right,floor,eave,0,green?sandstone:shade,7000);
    wing.reveal(W,left,floor,eave,-1.58,0,1,shade);
    wing.reveal(W,right,floor,eave,-1.58,0,-1,shade);
    for(let i=0;i<2;i++){
      const y=floor+i*level;
      wing.ledge(W,left,right,y,-1.58,.06,stone);
      wing.ledge(W,left,right,y+level,-1.58,.06,cool,-1);
      wing.band(W,left,right,y-.06,y+.577,0,plaster);
      loggia.sash((left+right)/2,y+.638,2.04,1.688,i,pastel,true);
      back.sash(sign*6.773,y+.824,2.07,1.646,i,pastel,false);
      back.sash(sign*2.527,y+.824,1.746,1.646,i,pastel,false);
      if(!D)continue;
      wing.trim(left-.043,right+.043,y-.109,y+.096,.101,pastel);
      wing.trim(left-.043,right+.043,y+.557,y+.635,.107,pastel);
      wing.ledge(D,left-.04,right+.04,y+.635,-.145,.16,chalk);
      wing.trim(left+.025,right-.025,y+.902,y+.968,.071,paint);
      for(let j=0;j<=7;j++){
        const a=left+.093+(right-left-.186)*j/7;
        wing.trim(a-.034,a+.034,y+.627,y+.921,.054,paint);
      }
    }
  }
  // A taller stair bay crosses the roof. The front of its ground
  // floor stops short of the mapped edge, leaving room for three steps.
  const L=-3.215,R=2.895,door=facade(g,-6.511);
  wing.reveal(W,L,base,eave,0,2.111,-1,plaster);
  wing.reveal(W,R,base,eave,0,2.111,1,shade);
  const lintel=floor+2.608;
  porch.band(W,L,R,lintel,eave,0,plaster,7000);
  door.band(W,L,R,base,lintel,0,plaster,7000);
  porch.reveal(W,L,base,lintel,-.81,0,1,cool);
  porch.reveal(W,R,base,lintel,-.81,0,-1,cool);
  porch.ledge(W,L,R,lintel,-.81,0,cool,-1);
  door.sash(-1.722,floor+.687,1.126,1.38,0,pastel,true);
  porch.band(W,-1.397,1.397,floor+level-.169,eave,.044,pastel);
  facade(g,-7.39).sash(0,floor+level+.71,1.213,1.71,1,pastel,true);
  const groundY=ground(1.231,-7.355),threshold=min(floor-.11,groundY+.674);
  door.band(W,.31,2.215,base,threshold+2.337,.074,shade);
  door.band(W,.414,2.109,threshold,threshold+2.206,.129,timber);
  if(D)entry(g,door,threshold,groundY);
  peak(g,roof,paint,pastel,front,rear,centre,w,eave,roofY);
}


function entry(g,door,y,groundY){
  const {D,block}=g;
  // The lane is raised by up to .23 m here. Keep all three treads
  // above it while embedding their bases into the sloping ground.
  for(let i=0;i<3;i++){
    const h=groundY+(y-groundY)*[.392,.699,1][i];
    block(D,1.262,groundY-.27,-7.265+i*.258,2.347,h-groundY+.27,.258,i===2?shade:stone);
  }
  for(const s of both){
    const u=1.262+s*.403;
    door.trim(u-.322,u+.322,y+.832,y+2.055,.171,oak);
    door.trim(u-.258,u+.258,y+.883,y+2.006,.213,glass);
    door.trim(u-.254,u+.254,y+1.359,y+1.414,.259,oak);
    door.trim(u-.029,u+.029,y+.884,y+2.006,.249,timber);
    door.trim(u-.298,u+.298,y+.165,y+.663,.17,oak);
    door.trim(u-.237,u+.237,y+.221,y+.609,.207,timber);
    door.trim(1.228+s*.059,1.296+s*.059,y+.782,y+1.088,.25,brass);
    block(D,1.262+s*.96,y,-6.58,.114,2.366,.32,chalk);
  }
  door.trim(1.227,1.296,y,y+2.15,.177,oak);
  door.trim(.211,2.312,y+2.269,y+2.397,.233,plaster);
  block(D,2.597,y+1.773,-6.624,.209,.325,.211,chalk,true);
  block(D,2.597,y+2.098,-6.634,.265,.074,.265,iron);
}

// Four roof planes meet at a common ridge. Clip each plane to
// the valleys so there is no second roof inside the stair gable.
function peak(g,roof,paint,pastel,front,rear,centre,w,eave,roofY){
  const {W,D,top,face,block}=g,porch=facade(g,-7.321),slope=(top-eave)/(rear-centre);
  const a=3.215,b=2.895,left=-w-.39,right=w+.39,peak=-.16;
  const rise=top-eave,gradient=rise/3.055,over=rise+.39*slope;
  const x=(sign,h)=>peak+sign*h/gradient;
  const v=h=>centre-h/slope,Y=h=>top-h,V=-7.792;
  function sheet(B,p,nx,nz,c){
    const d=1/hypot(nx,1,nz);
    face(B,p,nx*d,d,nz*d,c);
  }
  function lip(p,q,nx,nz){
    const lower=([x,h,z])=>[x,h-.165,z];
    face(W,[p,q,lower(q),lower(p)],nx,0,nz,chalk);
    if(!D)return;
    face(D,[p,q,lower(q),lower(p)].map(([x,h,z],i)=>
      [x+nx*.023,h+(i>1?.125:0),z+nz*.031]),nx,0,nz,paint);
  }
  const r1=[left,Y(over),2*centre-v(over)],r2=[right,Y(over),r1[2]];
  const L=[left,top,centre],R=[right,top,centre],C=[peak,top,centre],P=[peak,top,V];
  sheet(W,[L,R,r2,r1],0,slope,roof);
  lip(r1,r2,0,1);
  const p=[peak,top,-7.321];
  face(W,[[-a,eave,-7.321],[b,eave,-7.321],p],0,0,-1,plaster);
  const ay=top-5.434,az=-7.761;
  const canopy=(s,z,dy=0)=>[-.16+s*3.51,ay+.31*(z-az)+dy,z];
  const gutter=[canopy(-1,az),canopy(1,az)];
  const upper=[canopy(-1,front),canopy(1,front)];
  sheet(W,[...gutter,upper[1],upper[0]],0,-.31,roof);
  lip(...gutter,0,-1);
  face(W,[...gutter,upper[1],upper[0]].map(([x,y,z])=>[x,y-.162,z]),0,-.955,.296,cool);
  for(const s of both){
    const l=s<0?left:right,E=s<0?L:R,T=[l,Y(over),v(over)];
    const A=[x(s,over),Y(over),v(over)],B=[A[0],A[1],V];
    sheet(W,[C,E,T,A],0,-slope,roof);
    sheet(W,[P,C,A,B],s*gradient,0,roof);
    lip(A,T,0,-1);lip(A,B,s,0);lip(P,B,0,-1);
    lip(E,T,s,0);lip(E,s<0?r1:r2,s,0);
    lip(canopy(s,az),canopy(s,front),s,0);
    const u=s<0?-a:b;
    if(!D)continue;
    const wing=facade(g,front);
    face(D,[[l,eave-.169,front],[l,Y(over)-.165,T[2]],[s*w,Y(over)-.165,T[2]],[s*w,eave-.169,front]],0,-1,0,cool);
    wing.trim(s<0?-w:-.16+3.055,s<0?-.16-3.055:w,eave-.546,eave-.395,.119,pastel);
    const post=u-s*.115;
    block(D,post,ay-.013,-7.3,.258,top-ay+.23,.25,chalk);
    block(D,post,top+.209,-7.3,.323,.101,.328,paint);
    // Standing seams follow the pitch and stop at the valley.
    for(let i=0;i<13;i++){
      const a=.042+i*.789,h=min(over,a*gradient);
      const q=(t,d)=>[peak+s*(a+d),Y(t)+.034,v(t)];
      sheet(D,[q(0,0),q(0,.052),q(h,.052),q(h,0)],0,-slope,paint);
      const p=(t,d)=>[peak+s*(a+d),Y(t)+.034,2*centre-v(t)];
      sheet(D,[p(0,0),p(0,.052),p(over,.052),p(over,0)],0,slope,paint);
    }
    for(let i=0;i<10;i++){
      const z=V+.317+i*.85,h=min(over,(centre-z-.059)*slope);
      const q=(t,d)=>[x(s,t),Y(t)+.04,z+d];
      sheet(D,[q(0,0),q(0,.057),q(h,.057),q(h,0)],s*gradient,0,paint);
    }
  }
  if(!D)return;
  block(D,0,top-.073,centre,w*2+.87,.166,.255,paint);
  block(D,peak,top-.075,(centre+V)/2,.202,.162,centre-V,paint);
  for(let i=0;i<=16;i++){
    const q=(d,z)=>[-3.55+i*.42+d,ay+.31*(z-az)+.031,z];
    sheet(D,[q(0,az),q(.055,az),q(.055,front),q(0,front)],0,-.31,paint);
  }
  for(let i=-1;i<=1;i++){
    const u=peak+i*1.126;
    porch.trim(u-.299,u+.299,eave-.17,eave+.722,.103,shade);
    porch.trim(u-.206,u+.206,eave-.142,eave+.683,.169,iron);
    for(let k=0;k<5;k++)
      porch.trim(u-.20,u+.20,eave-.104+k*.151,eave-.046+k*.151,.234,stone);
  }
  porch.trim(-2.963,2.671,eave-.429,eave-.316,.101,pastel);
}

// An elliptical drum, alternating metal ribs, two strips of dark
// glazing, and a paired arch over the light-coloured corner piers.
function rotunda(g){
  const {W,D,face,vertex,base,top,block}=g;
  const n=32,tau=PI*2/n,R=13.23,S=12.416,deck=top-1.661;
  const enamel=rgb(0x34b8b2),night=rgb(0x233745),blue=rgb(0x426b82);
  const ring=(i,y,d=0)=>[(R+d)*cos(i*tau),y,(S+d)*sin(i*tau)];
  const cap=(i,h,r)=>[r*R*cos(i*tau),h,r*S*sin(i*tau)];
  function band(B,l,r,b,t,d,color){
    const a=(l+r)*tau*.5;
    face(B,[ring(l,b,d),ring(r,b,d),ring(r,t,d),ring(l,t,d)],cos(a),0,sin(a),color);
  }
  function sill(B,i,y,d1,d2,color,dir=1){
    face(B,[ring(i,y,d1),ring(i+1,y,d1),ring(i+1,y,d2),ring(i,y,d2)],0,dir,0,color);
  }
  for(let i=0;i<n;i++){
    const a=(i+.5)*tau,u=cos(a),v=sin(a),end=(i+10)%16,entry=end>=1 && end<=2;
    const panel=(b,t,d,c)=>band(W,i,i+1,deck+b,deck+t,d,c);
    const hub=top-.291;
    const mid=(i,h)=>cap(i,h,.085);
    const roof=(i,h)=>cap(i,h,.988);
    face(W,[roof(i,deck+.187),roof(i+1,deck+.187),mid(i+1,hub),mid(i,hub)],
      .101*u,.995,.101*v,i%2?teal:enamel);
    if(i%2===0){
      face(W,[mid(i,hub),mid(i+2,hub),mid(i+2,top),mid(i,top)],u,0,v,chalk);
      face(W,[mid(i,top),mid(i+2,top),[0,top,0]],0,1,0,teal);
    }
    if(!entry){
      band(W,i,i+1,base,deck-5.979,0,stone);
      panel(-5.979,-3.706,0,night);
    }else{
      band(W,i,i+1,base,deck-3.706,0,teal);
    }
    panel(-3.706,-2.894,.081,chalk);
    panel(-2.894,-1.115,0,night);
    panel(-1.115,.51,.081,end<4?enamel:plaster);
    sill(W,i,deck+.51,-.372,.081,chalk);
    if(!D)continue;
    band(D,i,i+1,deck+.147,deck+.51,-.37,cool);
    panelTrim(i);
    if(!entry)sill(D,i,deck-5.966,0,.163,shade);
    sill(D,i,deck-2.891,0,.142,shade);
    const rib=(j,y,r)=>cap(j,y+.038,r);
    face(D,[rib(i,deck+.187,.988),rib(i+.046,deck+.187,.988),rib(i+.172,hub,.085),rib(i,hub,.085)],
      .101*u,.995,.101*v,leaf);
    // Light at the head of the strip windows, a nearly black spandrel
    // below. Leave the views to the entrance clear.
    for(let j=0;j<2;j++){
      if(!j&&entry)continue;
      const t=j?deck-1.115:deck-3.706,b=j?deck-2.894:deck-5.965;
      const c=(i*3+j)%6===1?glass:blue;
      const point=(x,y,tint)=>vertex(D,...ring(x,y,.069),u,0,v,tint);
      D.q(point(i,b+.216,night),point(i+1,b+.216,night),point(i+1,t-.081,c),point(i,t-.081,c));
      band(D,i+.473,i+.527,b,t,.102,dark);
      band(D,i-.028,i+.028,b,t,.113,iron);
    }
  }
  function panelTrim(i){
    band(D,i,i+1,deck+.094,deck+.222,.147,cool);
    band(D,i,i+1,deck-.856,deck-.687,.142,chalk);
    band(D,i,i+1,deck-3.111,deck-2.978,.127,enamel);
    band(D,i,i+1,deck-3.614,deck-3.469,.114,teal);
  }
  for(const sign of both){
    const door=facade(g,sign*S),ground=g.ground(0,sign*S),floor=ground+.188;
    block(W,0,floor,sign*(S+.131),4.491,deck-3.656-floor,.518,chalk);
    door.band(W,-2.074,2.074,floor,deck-3.947,.452,night);
    block(W,0,ground-.25,sign*(S+.21),4.824,.449,1.082,stone);
    if(!D)continue;
    for(let k=-2;k<=2;k++){
      const u=k*1.023;
      door.trim(u-.06,u+.06,floor,deck-3.925,.536,chalk);
      if(k!==2)door.trim(u+.06,u+.949,floor+.393,floor+1.907,.518,blue);
    }
    for(const y of [floor+.051,floor+1.921,deck-4.182])
      door.trim(-2.091,2.091,y,y+.126,.581,enamel);
    for(const s of both)door.trim(s*.233-.052,s*.233+.052,floor+.858,floor+1.258,.609,brass);
    block(D,0,deck-3.899,sign*(S+.592),4.895,.19,1.472,teal,true);
  }
  for(let i=4;i<n;i+=8)arch(g,i,tau,ring,deck);
}

function arch(g,i,tau,ring,deck){
  const {W,D,face,base}=g;
  for(const side of both){
    const l=i+side*1.17-.149,r=l+.298;
    const a=(l+r)*tau/2;
    face(W,[ring(l,base,.455),ring(r,base,.455),ring(r,deck+.566,.455),ring(l,deck+.566,.455)],cos(a),0,sin(a),chalk);
    for(const s of both){
      const k=s<0?l:r;
      face(W,[ring(k,base,-.053),ring(k,base,.455),ring(k,deck+.566,.455),ring(k,deck+.566,-.053)],-s*sin(a),0,s*cos(a),cool);
    }
    if(D){
      face(D,[ring(l+.061,base,.52),ring(r-.061,base,.52),ring(r-.061,deck-.414,.52),ring(l+.061,deck-.414,.52)],cos(a),0,sin(a),teal);
    }
  }
  const cnt=10;
  for(let j=0;j<cnt;j++){
    const a=(i-1.17+2.34*(j+.5)/cnt)*tau;
    const h=t=>deck+.364+1.46*sin(PI*t/cnt);
    const q=(t,d,k)=>ring(i-1.17+2.34*t/cnt,h(t)+k,d);
    const rise=h(j+1)-h(j),len=hypot(rise,.592);
    for(const s of both){
      const d=s<0?-.277:.482,k=s<0?0:.32;
      face(W,[q(j,d,0),q(j+1,d,0),q(j+1,d,.32),q(j,d,.32)],s*cos(a),0,s*sin(a),plaster);
      face(W,[q(j,-.277,k),q(j+1,-.277,k),q(j+1,.482,k),q(j,.482,k)],
        s*rise*sin(a)/len,s*.592/len,-s*rise*cos(a)/len,s<0?shade:chalk);
    }
  }
}
