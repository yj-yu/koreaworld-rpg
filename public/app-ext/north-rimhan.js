// Rimhan-ri, Kaesong. The two upper terraces, the blue roofs over the
// lane and the low, flat houses facing the fields are estimates. See
// docs/NORTH_PHOTOS.md#rimhan-ri. Other roofs still use the general art.
import homes from './north-homes.js';
import {fitted,doors,threshold,stair,depth} from './north-rimhan-steps.js';
export default Object.assign(draw, homes);

const {cos,sin,hypot,fround,max,min,round,PI}=Math;
const sides=[-1,1], plain=5000, stucco=7000, tile=-10000;
const rgb=h=>[h>>16,h>>8&255,h&255].map(x=>(x/255)**2.2);
const milk=rgb(0xfffbee), linen=rgb(0xebe9da), grey=rgb(0xc4beb0), cool=rgb(0x889da1);
const flint=rgb(0x857e74), umber=rgb(0x805346), dark=rgb(0x24272a), reveal=rgb(0x686864);
const wood=rgb(0x864433), brick=rgb(0xb86d53), red=rgb(0xa6513e), salmon=rgb(0xd68e75);
const apricot=rgb(0xf5d59e), buff=rgb(0xefd8aa), sage=rgb(0xa4cfc4), mint=rgb(0x89c2b9);
const glazes=[0x467ca1,0x427798,0x5083a6,0x558aa8].map(rgb);
const cap=rgb(0xb0d0db), ridge=rgb(0x304e68), sky=rgb(0x638292), lit=rgb(0xba9871);

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad]=args;
  const {pts:p,h,k,hEst,flags}=b;
  const pair=h===10&&flags===172, cottage=h===6&&flags===108, flat=h===4.5&&flags===56;
  if(k!==2||!hEst||p.length!==8||!(pair||cottage||flat))return homes(...args);

  const type=pair?0:cottage?1:2;
  const frame=fitted(p,type);
  if(!frame)return homes(...args);
  const {x,z,c,s,half,run}=frame;
  const at=(u,y,v)=>[fround(x+c*u-s*v),fround(y),fround(z+c*v+s*u)];
  const V=(B,point,l,m,n,col,mat=plain,a,b)=>B.v(...at(...point),l*c-n*s,m,n*c+l*s,col,mat,a,b);
  const Q=(B,points,l,m,n,col,mat=plain)=>quad(B,points.map(q=>at(...q)),l*c-n*s,m,n*c+l*s,col,mat);
  const block=(B,u,y,v,w,H,t,col,top=false)=>box(B,...at(u,y,v),w,H,t,col,c,s,plain,top);
  const floor=(u,v)=>{const [a,,b]=at(u,0,v);return height(a,b);};
  const seed=(round(x*5)^round(z*17))&63;
  const rise=pair?2.57:cottage?2.09:0,eave=top-rise;
  const g={W,D,Q,V,block,half,run,base,top,seed,rise,eave,floor,windows:0,tiles:glazes[seed%4],
    type,foot:threshold(type,floor),wall:pair?(seed&1?brick:salmon):seed&1?apricot:buff};
  if(pair)arcades(g);
  else if(cottage)gables(g);
  else terraces(g);

  if(D){
    const x0=min(p[0],p[2],p[4],p[6]),x1=max(p[0],p[2],p[4],p[6]);
    const z0=min(p[1],p[3],p[5],p[7]),z1=max(p[1],p[3],p[5],p[7]);
    let ridge;
    if(pair){
      const span=run-half;
      ridge=[x+s*span,z-c*span,x-s*span,z+c*span,rise,half,half,false];
    }else if(cottage)ridge=[x-c*half,z-s*half,x+c*half,z+s*half,rise,run,0,false];
    coll.push({pts:p,x0,z0,x1,z1,top,k,ridge,gw:false,win:g.windows,proceduralFacade:pair?4:cottage?2:0});
  }
  return true;
}

// The two local coordinates along a wall and out from it keep angled
// returns, reveals, window lights and the back elevation aligned.
function plane(g,d,end=false){
  const {W,D,Q,V,half,run,seed}=g;
  const a=end?d:0,b=end?0:d;
  const p=(u,y,t)=>end?[d*(half+t),y,u]:[u,y,d*(run+t)];
  const rect=(B,l,r,y,h,t,c,m)=>Q(B,[p(l,y,t),p(r,y,t),p(r,h,t),p(l,h,t)],a,0,b,c,m);
  const deck=(B,l,r,y,v,z,c)=>Q(B,[p(l,y,v),p(l,y,z),p(r,y,z),p(r,y,v)],0,1,0,c);
  // Flare the two jambs towards the street. The top reveal is dark
  // plaster. The sill below is a separate slab projecting past the frame.
  function jambs(l,r,y,t,z,frame,door=false){
    const v=z+.114,w=.125;
    for(const d of sides){
      const a=d<0?l:r,b=a+d*w;
      Q(D,[p(a,y,z),p(a,t,z),p(b,t+w,v),p(b,y,v)],-d*.674,0,.739,frame);
    }
    Q(D,[p(l,t,z),p(r,t,z),p(r+w,t+w,v),p(l-w,t+w,v)],0,-.674,.739,door?flint:grey);
  }
  function pane(x,y,w,h,detail=false,z=.092,frame=milk){
    const l=x-w/2,r=x+w/2,t=y+h,slot=g.windows++;
    const phase=(2*(seed&31)+1)*512+16;
    const gloss=(u,v,c)=>V(W,p(u,v,z),a,0,b,c);
    const id=(u,v,i,j)=>V(W,p(u,v,z+.022),a,0,b,linen,7020,slot+i,phase+j);
    const light=(slot^seed)%7===3?lit:sky;
    rect(W,l-.118,r+.118,y-.118,t+.121,z-.028,frame);
    W.q(gloss(l,y,dark),gloss(r,y,dark),gloss(r,t,light),gloss(l,t,light));
    W.q(id(l,y,.177,.195),id(r,y,.823,.195),id(r,t,.823,.808),id(l,t,.177,.808));
    if(!D)return;
    if(!detail&&(slot+seed)%3!==0)return;
    rect(D,x-.042,x+.042,y,t,z+.051,frame);
    if(!detail)return;
    jambs(l,r,y-.047,t,z+.035,frame);
    rect(D,l,r,t-.39,t-.315,z+.052,frame);
    deck(D,l-.144,r+.144,y-.048,z-.042,z+.174,linen);
    rect(D,l-.132,r+.132,y-.175,y-.048,z+.174,grey);
  }
  return {p,rect,deck,pane,jambs};
}

function shell(g,base=g.base){
  const {W,Q,half:w,run:r,wall,eave:y,foot}=g;
  for(const d of sides){
    for(const end of [false,true]){
      const {rect}=plane(g,d,end),l=end?r:w;
      rect(W,-l,l,base,foot,0,flint);
      rect(W,-l,l,foot,y,0,wall,stucco);
      rect(W,-l,l,foot-.087,foot+.086,.019,linen);
    }
  }
}

// Build only the visible faces of the short stoops. Each run ends
// under the door and the bottom riser descends into the sampled grade.
function entrance(g,d,z){
  const {W,D,foot:y,floor,run:r,type}=g;
  const w=doors[type].door,x=d*doors[type].x;
  const {rect,deck,jambs}=plane(g,1);
  rect(W,x-w*.5-.112,x+w*.5+.112,y-.018,y+2.51,z,milk);
  rect(W,x-w*.5,x+w*.5,y,y+2.383,z+.026,wood);
  if(!D)return;
  const l=x-w*.5-.106,u=x+w*.5+.106;
  jambs(l+.106,u-.106,y,y+2.383,z+.031,linen,true);
  rect(D,l+.235,u-.235,y+1.128,y+2.228,z+.051,dark);
  rect(D,x-.035,x+.035,y+1.078,y+2.264,z+.064,wood);
  rect(D,l+.215,u-.215,y+.174,y+.943,z+.055,red);
  rect(D,x+.299,x+.362,y+.831,y+1.094,z+.079,grey);
  const {count:n,rise:h}=stair(type,d,floor,y);
  for(let i=0;i<n;i++){
    const t=y-i*h,v=i*depth;
    deck(D,l,u,t,v,v+depth,linen);
    rect(D,l,u,t-h-(i===n-1?.23:0),t,v+depth,grey);
  }
  for(const d of sides){
    const a=x+d*(w*.5+.107);
    g.Q(D,[[a,y,r],[a,y-h*(n-1),r+n*depth],[a,y-h*n-.23,r+n*depth],[a,y-h*n-.23,r]],d,0,0,flint);
  }
}

// White bargeboards and a short ridge over each projecting bay.
// The inner end meets the main roof before the outer edge turns down.
function porchRoof(g,x,z,y,w,rise,d,left,right,fill){
  const {W,D,Q,tiles}=g;
  const m=rise/w,k=1/hypot(m,1);
  Q(W,[[x-w,y-.106,z-.15],[x+w,y-.106,z-.15],[x,y+rise-.106,z-.15]],0,0,1,fill);
  for(const side of sides){
    const u=x+w*side,edge=side===-1?left:right;
    Q(W,[[x,y+rise,z],[u,y,z],[u,y,z-d],[x,y+rise,z-d]],side*m*k,k,0,tiles,tile);
    Q(W,[[x,y+rise,z],[u,y,z],[u,y-.168,z],[x,y+rise-.168,z]],0,0,1,milk);
    Q(W,[[u,y,z],[u,y,z-d],[u,y-.168,z-d],[u,y-.168,z]],side,0,0,edge);
    if(D)Q(D,[[u,y-.166,z],[x,y+rise-.166,z],[x,y+rise-.166,z-.261],[u,y-.166,z-.261]],-side*m*k,-k,0,grey);
  }
}

// The hip continues around all four walls, crossing the front gable.
// Pale rolls down the four arrises catch the sun from the fields.
function hip(g){
  const {W,D,Q,tiles,half,run,rise,top}=g;
  const a=half+.506,b=run+.506,t=b-a;
  const m=rise/half,k=1/hypot(1,m),lip=top-m*a;
  for(const d of sides){
    const u=a*d,v=b*d;
    Q(W,[[0,top,-t],[0,top,t],[u,lip,b],[u,lip,-b]],d*m*k,k,0,tiles,tile);
    Q(W,[[-a,lip,v],[a,lip,v],[0,top,t*d]],0,k,d*m*k,tiles,tile);
    Q(W,[[-a,lip,v],[a,lip,v],[a,lip-.206,v],[-a,lip-.206,v]],0,0,d,milk);
    Q(W,[[u,lip,b],[u,lip,-b],[u,lip-.206,-b],[u,lip-.206,b]],d,0,0,linen);
    if(!D)continue;
    const low=lip-.202;
    Q(D,[[u,low,b],[u,low,-b],[half*d,low,-run],[half*d,low,run]],0,-1,0,grey);
    Q(D,[[-a,low,v],[a,low,v],[half,low,run*d],[-half,low,run*d]],0,-1,0,grey);
    for(const sign of sides){
      const x=a*sign;
      const l=.115*sign,n=.115*d;
      Q(D,[[l,top+.01,t*d-n],[-l,top+.01,t*d+n],[x-l,lip+.08,v+n],[x+l,lip+.08,v-n]],sign*.21,.95,d*.21,cap);
    }
  }
  Q(W,[[-.137,top+.051,-t],[.137,top+.051,-t],[.137,top+.051,t],[-.137,top+.051,t]],0,1,0,cap);
}

function arcade(g,side){
  const x=side*doors[g.type].x;
  const {W,D,Q,foot:f}=g,F=plane(g,1);
  const r=1.127,y=f+1.533,h=f+3.19,s=.166;
  const step=(i,add,z)=>{
    const a=PI*i/8;
    return F.p(x+(r+add)*cos(a),y+(1.035+add)*sin(a),z);
  };
  // The soffit, recess and arch ring are separate surfaces. The wall
  // stays behind the opening at the entrance and returns to it above.
  for(let i=0;i<8;i++){
    const a=step(i,0,.357),b=step(i+1,0,.357);
    const p=step(i,s,.359),q=step(i+1,s,.359);
    Q(W,[a,b,q,p],0,0,1,milk);
    Q(W,[p,q,F.p(q[0],h,.359),F.p(p[0],h,.359)],0,0,1,brick,stucco);
    if(!D)continue;
    const t=PI*(i+.5)/8;
    Q(D,[a,b,step(i+1,0,.073),step(i,0,.073)],-cos(t),-sin(t),0,reveal);
  }
  // The wall behind the arch stays in shade, including the curved head.
  F.rect(W,x-r,x+r,f-.018,y+1.109,.052,umber);
  F.rect(W,x-r,x+r,f-.037,f+.149,.074,flint);
  for(const d of sides){
    const a=x+d*r;
    F.rect(W,a+min(0,s*d),a+max(0,s*d),f-.031,y,.356,milk);
    if(D){
      Q(D,[F.p(a,f,.056),F.p(a,y,.056),F.p(a,y,.356),F.p(a,f,.356)],-d,0,0,grey);
      F.rect(D,a-.141,a+.141,y-.114,y+.061,.409,linen);
    }
  }
  entrance(g,side,.093);
}

function arcades(g){
  const {W,D,Q,block,half:w,run:r,foot:f,eave:y,top}=g;
  shell(g);hip(g);
  const F=plane(g,1),B=plane(g,-1);
  F.rect(W,-3.381,3.381,f-.191,y-.078,.034,red,stucco);
  F.rect(W,-3.318,3.318,f+3.369,y-.483,.066,dark);
  F.rect(W,-3.491,3.491,f+3.129,f+3.404,.429,milk);
  F.rect(W,-3.317,3.317,f+3.398,f+4.279,.436,salmon);
  F.rect(W,-3.412,3.412,f+4.238,f+4.402,.469,milk);
  F.rect(W,-3.338,3.338,y-.51,y+.226,.428,linen);
  F.rect(W,-.124,.124,f+.037,y-.398,.39,milk);
  F.rect(W,-.187,.187,y+.292,y+1.062,.84,ridge);
  porchRoof(g,0,r+.966,y+.071,3.626,1.67,4.84,linen,linen,buff);
  for(const d of sides){
    const E=plane(g,d,true),u=d*3.131;
    arcade(g,d);
    block(W,u,f-.156,r+.276,.368,y-f+.216,.41,milk,false);
    F.rect(W,u-.088,u+.088,f+.14,f+3.067,.525,red);
    F.rect(W,min(u,w*d),max(u,w*d),f+.064,y-.108,.036,buff,stucco);
    for(let i=0;i<2;i++){
      const a=f+.832+3.298*i;
      F.pane(d*4.631,a,1.633,1.686,true);
      if(i===1)F.pane(d*1.441,a+.123,1.722,1.718,true,.139);
      B.pane(d*2.821,a,1.848,1.654);
      for(const q of [-4.974,.277,4.98])E.pane(q,a,1.49,1.72);
    }
    E.rect(W,-r,r,f+3.14,f+3.404,.045,linen);
    E.rect(W,r-.447,r,f+.136,y-.235,.065,linen);
    if(!D)continue;
    for(let i=0;i<5;i++){
      const h=f+.426+i*.543;
      F.rect(D,min(u,d*w)+.115,max(u,d*w)-.137,h,h+.036,.057,grey);
    }
    E.rect(D,-r+.131,-r+.266,f-.036,y-.157,.111,cool);
    E.rect(D,-r+.191,-r+.266,f-.037,y-.157,.129,flint);
    E.rect(D,-r,r,f+3.092,f+3.142,.061,wood);
  }
  if(D){
    F.deck(D,-3.391,3.391,f+4.403,.057,.496,linen);
    F.deck(D,-3.362,3.362,f+3.41,.038,.432,grey);
  }
  B.rect(W,-w,w,f+3.154,f+3.393,.051,linen);
}

// One open shaft per corner. The wall carries the veranda at the back.
// Shade the foot of the post where rain splashes off the step.
function column(g,x,z,w,y,t){
  const {W,V}=g;
  const p=(u,v,h,c,a,b)=>V(W,[u,h,v],a,0,b,c);
  const d=w/2,r=[[x-d,z+d],[x+d,z+d],[x+d,z-d],[x-d,z-d]];
  for(let i=0;i<4;i++){
    const [u,v]=r[i],[k,l]=r[(i+1)%4],a=(v-l)/w,b=(k-u)/w;
    W.q(p(u,v,y,grey,a,b),p(k,l,y,grey,a,b),p(k,l,t,milk,a,b),p(u,v,t,milk,a,b));
  }
}

function gables(g){
  const {W,D,Q,half:w,run:r,foot:f,eave:y,top:h,rise,tiles,wall}=g;
  shell(g);
  const l=w+.427,t=r+.476,m=rise/r,k=1/hypot(1,m),lip=h-t*m;
  const F=plane(g,1),B=plane(g,-1);
  F.rect(W,-w,w,f+.07,f+.88,.029,mint);
  for(const d of sides){
    const u=l*d,v=t*d,side=w*d;
    Q(W,[[side,y,-r],[side,y,r],[side,h,0]],d,0,0,wall,stucco);
    Q(W,[[-l,h,0],[l,h,0],[l,lip,v],[-l,lip,v]],0,k,d*m*k,tiles,tile);
    Q(W,[[-l,lip,v],[l,lip,v],[l,lip-.144,v],[-l,lip-.144,v]],0,0,d,linen);
    Q(W,[[-l,h+.084,0],[l,h+.084,0],[l,h-.016,d*.205],[-l,h-.016,d*.205]],0,.89,d*.456,ridge);
    for(const s of sides)Q(W,[[u,h,0],[u,lip,t*s],[u,lip-.187,t*s],[u,h-.187,0]],d,0,0,milk);
    const x=5.214*d,E=plane(g,d,true);
    const l0=x-2.993,r0=x+2.993;
    F.rect(W,l0,r0,f+.077,y-.131,.068,wall);
    F.rect(W,l0,r0,f+.079,f+.912,.081,sage);
    F.rect(W,l0,r0,y-.281,y+.056,.151,linen);
    F.pane(x,f+.947,1.683,1.593,true,.135,wood);
    F.pane(d*1.071,f+.95,1.502,1.573,true);
    B.pane(d*4.817,f+.992,1.645,1.536);
    E.rect(W,-r,r,f+.088,y-.123,.018,salmon);
    E.pane(-1.782,f+.937,1.284,1.525);
    E.pane(1.369,f+.964,.983,1.519);
    porchRoof(g,x,r+.892,y-.052,3.294,1.506,3.701,linen,linen,wall);
    entrance(g,d,.164);
    // A step sits in the shade of the gable and its square post.
    column(g,d*8.249,r+.706,.269,f-.623,y+.072);
    if(D){
      const u=d*6.734;
      Q(D,[[u,f,r+.081],[u,f,r+.601],[u,y-.257,r+.601],[u,y-.257,r+.081]],d,0,0,red);
      const a=u-.147*d;
      F.rect(D,min(a,u),max(a,u),f+.061,y-.23,.6,salmon);
    }
    if(!D)continue;
    F.rect(D,x-.198,x+.198,y+.168,y+.864,.795,reveal);
    F.rect(D,x-.133,x+.133,y+.19,y+.759,.812,buff);
    for(let i=0;i<6;i++){
      const b=f+.269+i*.541;
      E.rect(D,-r,r,b,b+.033,.027,wood);
    }
    Q(D,[[-l,lip-.143,v],[l,lip-.143,v],[l,y-.143,d*r],[-l,y-.143,d*r]],0,-k,-d*m*k,grey);
  }
}

function terraces(g){
  const {W,D,Q,half:w,run:r,foot:f,top:h,block,seed}=g;
  const F=plane(g,1),B=plane(g,-1);
  g.wall=seed%3?sage:mint;
  const y=h-.814;
  g.eave=y;
  shell(g);
  Q(W,[[-w,y,-r],[w,y,-r],[w,y,r],[-w,y,r]],0,1,0,grey);
  block(W,0,y-.428,0,2*w+.739,.395,2*r+.93,linen,true);
  F.rect(W,-w,w,f+.071,f+.818,.022,cool);
  for(const d of sides){
    const x=5.921*d,E=plane(g,d,true);
    block(W,x,f+.024,r-.98,3.992,h-f-.173,2.25,salmon);
    block(W,x,h-.313,r-.975,4.54,.313,2.962,milk,true);
    F.rect(W,x-2.226,x+2.226,f+.11,y-.334,.132,milk);
    F.rect(W,x-1.825,x+1.825,f+.11,h-.273,.15,salmon);
    F.rect(W,x-1.826,x+1.826,f+.107,f+.737,.165,grey);
    F.pane(x,f+.923,1.39,1.412,true,.199);
    F.pane(d*2.176,f+.982,1.396,1.416,true);
    B.pane(d*4.703,f+.968,1.503,1.425);
    E.pane(-1.496,f+1.045,1.045,1.07);
    entrance(g,d,.086);
    column(g,d*9.484,r+1.137,.327,f-.685,y-.253);
    if(!D)continue;
    for(let i=0;i<11;i++){
      const b=f+.82+i*.291;
      if(b<h-.295)F.rect(D,x-1.821,x+1.821,b,b+.027,.161,red);
    }
    F.rect(D,x-2.007,x+2.007,f+.69,f+.755,.166,milk);
  }
  block(W,0,y-.311,r+.72,2*w+.857,.36,1.622,milk,true);
}
