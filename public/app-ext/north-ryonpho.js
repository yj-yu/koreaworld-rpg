// The houses in the northernmost street at Ryonpho, Hamju. The mapped
// outline is the ground floor. Model the stepped roofs above it in the
// same two batches as the walls. Leave the other houses to the usual worker.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot,fround,round}=Math;
const rgb=n=>[n>>16,n>>8&255,n&255].map(t=>(t/255)**2.2);
const white=rgb(0xfffcf1),cream=rgb(0xece8de),lime=rgb(0xdddda3),cool=rgb(0xd3d9d8);
const orange=rgb(0xe88737),peach=rgb(0xefad7d),honey=rgb(0xf0bb5f),ochre=rgb(0xc79358);
const mint=rgb(0x9bd2c0),sky=rgb(0x69b6db),blue=rgb(0x346292),sand=rgb(0xe4c593);
const clay=rgb(0xb8573c),brick=rgb(0xb56e4b),cedar=rgb(0x7e4d30),red=rgb(0xb6322d);
const slate=rgb(0x67788c),steel=rgb(0x566064),slab=rgb(0xb8ac95),stone=rgb(0x857a6c);
const umber=rgb(0x40382d),dark=rgb(0x253036),glass=rgb(0x50697a),curtain=rgb(0x9e7964);
const tint=(c,k)=>c.map(v=>v*k);
const sides=[-1,1];
// Bounds centre, corner count, height, roof flags, profile,
// doorways [edge, offset from centre], wall and accent colours.
const plots=[
  [48729.3,-248006.2,14,5.5,56,'ochre',[[9,0]],orange,sand],
  [48765.99,-248006.3,8,6,88,'mint',[[7,-4.29],[7,4.29]],mint,clay],
  [48802.97,-248008.07,4,6,56,'lantern',[[3,-5.431],[3,5.431]],blue,ochre],
  [48841.13,-248007.18,4,6.5,88,'porch',[[3,0]],clay,slate],
  [48872.12,-248005.74,5,5,56,'step',[[4,0]],peach,orange],
  [48883.09,-248008.97,11,6.5,88,'split',[[8,0]],orange,cedar],
  [48730.64,-247986.34,12,5.5,88,'wings',[[1,2.259],[5,-2.188]],sand,honey],
  [48767.18,-247985.13,8,6,56,'cubes',[[1,0],[3,0]],cream,ochre],
  [48804.12,-247985.94,12,6,76,'slate',[[1,0],[3,0]],brick,sky],
  [48841.55,-247985.69,12,5.5,56,'pair',[[3,-1.679],[3,1.679]],blue,sand],
  [48879.09,-247988.03,12,6.5,76,'ash',[[3,0],[5,0]],slate,blue],
  [48729.63,-247959.55,14,5.5,56,'pale',[[7,0],[11,0]],cream,peach],
  [48767.23,-247961.34,4,5.5,108,'summer',[[3,-1.869],[3,1.869]],orange,cream],
  [48805.73,-247960.36,10,5.5,88,'small',[[7,0]],peach,ochre],
  [48842.85,-247961.18,12,5.5,56,'yellow',[[7,0]],honey,brick],
  [48878.25,-247962.6,8,6.5,88,'saw',[[5,-3.67],[5,3.67]],peach,orange],
  [48729.95,-247938.79,4,5.5,108,'azure',[[1,-2.027],[1,2.027]],lime,orange],
  [48766.78,-247939.44,8,5.5,56,'chess',[[1,-4.6],[1,4.6]],brick,cream],
  [48804.59,-247938.01,12,6,56,'soft',[[3,-2.47],[3,2.47]],sand,honey],
  [48841.52,-247939.81,12,6,88,'rose',[[3,-3.44],[3,3.44]],peach,cedar],
  [48878.3,-247940.03,12,6,76,'grey',[[1,0]],slate,brick],
];

function draw(...args){
  const [b,W,D,coll,base,top,height,box,quad,earcut]=args,{k,h,hEst,pts,flags}=b;
  if(k!==2 || !hEst || h>6.5 || h<5)return homes(...args);
  let x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
  for(let i=0;i<pts.length;i+=2){
    x0=min(x0,pts[i]);x1=max(x1,pts[i]);
    z0=min(z0,pts[i+1]);z1=max(z1,pts[i+1]);
  }
  const x=(x0+x1)*.5,z=(z0+z1)*.5;
  const plan=plots.find(t=>abs(t[0]-x)<.32 && abs(t[1]-z)<.32 &&
    2*t[2]===pts.length && t[3]===h && t[4]===flags);
  if(!plan)return homes(...args);
  const [,,,,,style,doors,paint,accent]=plan;
  // The lanes between the five rows of gardens run almost north-south.
  const a=.99993163,c=-.01169344;
  const at=(u,y,v)=>[fround(x+a*u-c*v),fround(y),fround(z+c*u+a*v)];
  const face=(B,p,nx,ny,nz,color)=>quad(B,p.map(v=>at(...v)),a*nx-c*nz,ny,c*nx+a*nz,color,5000);
  const block=(B,u,y,v,w,r,d,color,cap=false)=>box(B,...at(u,y,v),w,r,d,color,a,c,5000,cap);
  const seed=abs(round(x-z))%22;
  const g={W,D,base,top,at,face,block,paint,accent,seed,win:0};
  const y=top-h,e=y+3.79;
  const flat=flags<64;
  const ends=earcut(pts);
  if(!ends?.length)return homes(...args);
  const outline=[];
  for(let i=0;i<pts.length;i+=2)outline.push(W.v(pts[i],e,pts[i+1],0,1,0,slab,5000));
  for(let i=0;i<ends.length;i+=3)W.t(outline[ends[i]],outline[ends[i+1]],outline[ends[i+2]]);
  for(let i=0;i<pts.length;i+=2){
    const j=(i+2)%pts.length,X=pts[i],Z=pts[i+1];
    const dx=pts[j]-X,dz=pts[j+1]-Z,l=hypot(dx,dz);
    if(l<.08)continue;
    const nx=-dz/l,nz=dx/l;
    const side=(s,y,d=0)=>[fround(X+s*nz+d*nx),fround(y),fround(Z-s*nx+d*nz)];
    const band=(B,l,r,b,t,d,col,m=5000)=>quad(B,[side(l,b,d),side(r,b,d),
      side(r,t,d),side(l,t,d)],nx,0,nz,col,m);
    const trim=(l,r,b,t,d,col)=>band(D,l,r,b,t,d,col);
    const shelf=(B,l,r,y,d1,d2,col,sign=1)=>quad(B,[side(l,y,d1),side(r,y,d1),
      side(r,y,d2),side(l,y,d2)],0,sign,0,col,5000);
    const prism=(s,y,d,l,h,w,col)=>box(D,...side(s,y,d),l,h,w,col,nz,-nx,5000,true);
    const F={nx,nz,side,band,trim,shelf,prism};
    const entry=doors.filter(([j])=>j*2===i);
    const color=entry.length?paint:l<3.4?cool:(seed+i)%6<2?accent:paint;
    // Keep the grade-level triangles short at the door and window reveals.
    const count=Math.ceil(l/2.35);
    for(let j=0;j<count;j++)band(W,l*j/count,l*(j+1)/count,base,e,0,color);
    if(D){
      trim(0,l,base,y+.43,.046,stone);
      trim(0,l,y+.43,y+.55,.082,slab);
      if(l>3){
        trim(0,.24,y+.55,e,.069,white);
        trim(l-.24,l,y+.55,e,.069,white);
      }
    }
    if(flat){
      band(W,0,l,e,e+.246,0,white);
      shelf(W,0,l,e+.245,-.162,.064,white);
      if(D){
        trim(0,l,e,e+.245,-.158,cool);
        trim(0,l,e-.155,e-.028,.074,accent);
      }
    }
    // The small orange wing and the taller split gable share a wall.
    if(l<2.42 || style==='step' && nx>.99 || style==='split' && nx<-.99)continue;
    if(entry.length){
      porch(g,F,style,l,y,e,entry,height);
      continue;
    }
    const n=min(5,max(1,round(l/4.18))),pitch=l/n;
    for(let j=0;j<n;j++)sash(g,F,(j+.5)*pitch,y,min(pitch*.572,2.38),i%6===2);
  }
  crown(g,style,e);
  if(D)coll.push({pts,x0,z0,x1,z1,top,k,gw:false,win:g.win,proceduralFacade:2});
  return true;
}

// The same window coordinates are used at both distances so lit panes
// don't move across a wall as the finer mullions disappear.
function sash(g,f,u,y,w,clad){
  const {W,D,seed,accent}=g,{nx,nz,side,band,trim,shelf}=f;
  const l=u-w*.5,r=u+w*.5,b=y+1.156,t=y+2.98;
  const slot=g.win++,phase=(seed*2+1)*512+16;
  const pane=(s,h,col)=>W.v(...side(s,h,.081),nx,0,nz,col,5000);
  const lit=(s,h,i,j)=>W.v(...side(s,h,.135),nx,0,nz,cream,7020,slot+i,phase+j);
  const tone=(seed+slot)%6===3?curtain:glass;
  W.q(pane(l,b,dark),pane(r,b,dark),pane(r,t,tone),pane(l,t,tone));
  W.q(lit(l,b,.195,.216),lit(r,b,.805,.216),lit(r,t,.805,.819),lit(l,t,.195,.819));
  if(!D)return;
  const edge=clad?accent:white;
  trim(l-.105,r+.105,b-.13,b,.213,edge);
  shelf(D,l-.105,r+.105,b,0,.226,cream);
  trim(l-.097,r+.097,t,t+.108,.183,edge);
  for(const s of sides){
    const a=s<0?l-.097:r;
    trim(a,a+.097,b,t,.183,edge);
  }
  trim(l,r,t-.47,t-.41,.19,white);
  trim(u-.042,u+.042,b,t,.212,white);
  if(!clad)return;
  trim(l-.097,r+.097,y+.552,b-.13,.058,accent);
  for(let j=-1;j<=1;j++)trim(l,r,y+.809+j*.114,y+.844+j*.114,.096,tint(accent,.79));
}


function porch(g,f,style,l,y,e,doors,height){
  const {D,W,accent}=g,{trim,band,prism}=f;
  const a=l*.5;
  const narrow=style==='mint'||style==='wings'||style==='summer'||style==='pair';
  const w=narrow?.632:.762;
  const single=doors.length===1;
  for(const [,d] of doors)threshold(g,f,a+d,y,w,height,narrow);
  if(style==='mint'){
    // Two doors flank the inset panel. Two tiny square openings sit
    // under the same eave beyond the doors.
    band(W,a-3.26,a+3.26,y+1.025,y+3.122,.052,cream);
    band(W,a-3.091,a+3.091,y+1.21,y+2.966,.108,dark);
    band(W,a-2.549,a+2.549,y+1.302,y+2.925,.164,brick);
    if(!D)return;
    for(let j=0;j<8;j++){
      const h=y+1.37+j*.2;
      trim(a-2.516,a+2.516,h,h+.043,.216,clay);
      for(const s of sides){
        const u=a+s*(j%2?.952:1.558);
        trim(u-.043,u+.043,h,h+.198,.217,clay);
      }
    }
    for(const s of sides){
      const u=a+s*l*.401,v=a+s*5.956;
      trim(u-.34,u+.34,y+.549,e,.068,clay);
      trim(v-.51,v+.51,y+2.44,y+3.21,.061,white);
      trim(v-.408,v+.408,y+2.525,y+3.121,.122,glass);
      trim(v-.044,v+.044,y+2.525,y+3.12,.184,white);
      for(let i=-2;i<=2;i++){
        const r=u+i*.428;
        trim(r-.03,r+.03,y+.562,e,.109,i===0?ochre:cream);
      }
    }
    return;
  }
  if(style==='lantern'){
    band(W,a-3.541,a+3.541,y+.55,e,.048,sand);
    band(W,a-1.486,a+1.49,y+.55,e,.096,ochre);
    for(const s of sides)sash(g,f,a+s*2.35,y,1.313,false);
    if(!D)return;
    for(let i=0;i<8;i++)for(let j=-1;j<=1;j++){
      const u=a+j*.795+(i%2?.184:-.19),b=y+.732+i*.373;
      trim(u-.193,u+.193,b,b+.19,.162,(i+j)%3?brick:cedar);
    }
  }else if(style==='wings'){
    const u=a-Math.sign(doors[0][1])*1.38;
    band(W,u-1.846,u+1.846,y+.54,e,.085,cream);
    band(W,u-1.732,u+1.732,y+.635,e-.102,.148,honey);
  }else{
    // Work from the open intervals beside each doorway. The two
    // stepped wings often have different wall lengths.
    let from=.36;
    for(const to of [...doors.map(([,d])=>a+d),l+.89]){
      const stop=to-1.26,width=stop-from;
      if(width>1.832){
        const n=max(1,round(width/4.811)),step=width/n;
        for(let j=0;j<n;j++)sash(g,f,from+(j+.5)*step,y,min(step*.563,2.238),false);
      }
      from=to+1.26;
    }
    if(!D)return;
  }
  if(single && style==='porch'){
    for(const s of sides){
      const j=a+s*1.461;
      trim(j-.232,j+.232,y+.418,e,.099,brick);
      for(let i=0;i<12;i++){
        const b=y+.599+i*.272;
        trim(j-.236,j+.236,b,b+.036,.145,slab);
      }
    }
  }
  if(style==='lantern'||style==='pair'){
    for(const s of sides)prism(a+s*(a-.228),y+.47,.356,.412,e-y-.483,.726,white);
    prism(a,e-.18,.433,l+.127,.212,.911,cream);
  }
}

function threshold(g,f,u,y,w,height,narrow){
  const {W,D,paint,accent}=g,{nx,nz,side,band,trim,prism,shelf}=f;
  const l=u-w,r=u+w,b=y+.389,t=y+2.94;
  band(W,l,r,b,t,.085,umber);
  band(W,l-.17,r+.17,t,t+.195,.133,accent);
  if(!D)return;
  const p=l-.269,q=r+.269;
  const step=(a,d,h,c)=>{
    const [x,,z]=side(u,0,d),t=min(h-.149,height(x,z)-.227);
    shelf(D,p,q,h,a,d,c);
    trim(p,q,t,h,d,d>1?stone:slab);
    for(const s of sides){
      const j=s<0?p:q;
      const corner=(y,d)=>D.v(...side(j,y,d),s*nz,0,-s*nx,stone,5000);
      D.q(corner(t,a),corner(t,d),corner(h,d),corner(h,a));
    }
  };
  step(0,.611,b,cream);
  step(.611,.96,b-.149,slab);
  step(.96,1.286,b-.281,cream);
  trim(l+.074,r-.074,b+.028,t-.469,.149,cedar);
  trim(l+.185,r-.185,b+.202,b+.758,.203,ochre);
  trim(l+.177,r-.177,b+.903,t-.611,.206,narrow?ochre:glass);
  trim(l+.074,r-.074,t-.402,t-.079,.154,glass);
  trim(l,r,t-.475,t-.401,.236,cream);
  trim(u-.044,u+.044,t-.413,t-.079,.252,white);
  trim(r-.244,r-.177,b+.854,b+1.148,.291,honey);
  for(const s of sides)trim(u+s*(w+.071)-.08,u+s*(w+.071)+.08,b,t,.18,white);
  if(!narrow){
    prism(u,t+.019,.564,w*2+.603,.167,1.148,cream);
    trim(l-.30,r+.30,t+.101,t+.207,1.183,paint);
  }
}

// A short ridge runs across the back of some houses. The two longer
// ridges on the yellow pair run towards the street instead.
function gable(g,x,z,w,d,y,peak,color,wall,turn=false){
  const {W,D,face,block}=g;
  const a=(turn?d:w)*.5,b=(turn?w:d)*.5;
  const at=(u,h,v)=>turn?[x-v,h,z+u]:[x+u,h,z+v];
  const panel=(B,points,nx,ny,nz,c)=>face(B,points.map(p=>at(...p)),
    turn?-nz:nx,ny,turn?nx:nz,c);
  const rise=peak-y,slope=rise/b,l=hypot(1,slope);
  const cap=a+.29,run=b+.28,h=peak-run*slope;
  const deep=tint(color,.614),ridge=tint(color,1.21);
  const plane=(B,side,u,f,r,t,offset,c)=>{
    const p=(u,v)=>[u,peak-v*slope+offset,side*v];
    panel(B,[p(u,r),p(f,r),p(f,t),p(u,t)],0,1/l,side*slope/l,c);
  };
  for(const s of sides){
    const e=s*a;
    panel(W,[[e,y-.09,-b],[e,y-.09,b],[e,peak,0]],s,0,0,wall);
    plane(W,s,-cap,cap,0,run,0,color);
    const v=s*run;
    panel(W,[[-cap,h-.132,v],[cap,h-.132,v],[cap,h,v],[-cap,h,v]],0,0,s,deep);
    if(!D)continue;
    const r=s*cap;
    for(const j of sides){
      const q=j*run;
      panel(D,[[r,peak-.151,0],[r,h-.151,q],[r,h,q],[r,peak,0]],s,0,0,cream);
      plane(D,s,j*(cap-.155),j*cap,.015,run,.031,ridge);
    }
    // A recessed louvre at the peak and a white reveal in front.
    if(g.roundVent && rise>1.07){
      // Round ochre vents under the twin gables of the yellow house.
      const point=(i,r,d)=>{
        const a=i*Math.PI/6;
        return [e+s*d,y+.583+Math.sin(a)*r,Math.cos(a)*r];
      };
      for(let i=0;i<12;i++){
        panel(D,[point(i,.421,.116),point(i+1,.421,.116),point(i+1,.314,.127),
          point(i,.314,.127)],s,0,0,white);
        panel(D,[point(i,.318,.122),point(i+1,.318,.122),point(i,0,.122)],s,0,0,ochre);
      }
    }else if(rise>1.07){
      const slit=(f,h,c,d,o)=>{
        const u=e+s*o;
        panel(D,[[u,h,-f],[u,h,f],[u,h+d,f],[u,h+d,-f]],s,0,0,c);
      };
      slit(.484,y+.154,white,.548,.06);
      slit(.37,y+.216,steel,.412,.122);
      for(let i=0;i<3;i++)slit(.34,y+.275+i*.116,slab,.053,.176);
    }
    const n=round(run/.398);
    for(let i=1;i<n;i++){
      const t=run*i/n;
      plane(D,s,-cap+.158,cap-.158,t-.039,t+.034,.029,deep);
    }
    const count=round(2*a/.569);
    for(let j=1;j<count;j++){
      const u=a*(2*j/count-1);
      plane(D,s,u-.036,u+.036,.08,run,.041,ridge);
    }
    panel(D,[[-cap,h-.128,v],[-cap,h-.228,v],[cap,h-.228,v],[cap,h-.128,v]],0,0,s,white);
  }
  if(D)block(D,x,peak-.083,z,turn?.188:cap*2+.09,.153,turn?cap*2+.09:.188,ridge,true);
}

// On both blue roofs a lower slab separates the two outer slopes.
// Keep the ends open to the eye from the lane. Shorter neighbours
// behind them use the same concrete bands as the northern houses.
function blueRoof(g,e,w,d,peak,halfRun){
  const {W,D,face,block,paint}=g;
  const cyan=rgb(0x24b6e5),aqua=rgb(0x297ba1);
  block(W,0,e-.027,0,w*2,.276,d*2,cream);
  const run=w-halfRun,edge=halfRun+run*.62;
  for(const s of sides){
    block(W,s*(halfRun+.106),e+.23,0,.214,peak-e-.24,d*2,white);
    for(const [u,v,h,t] of [[halfRun,edge,e+.297,peak],[edge,w+.23,peak,e+.297]]){
      const x=s*u,z=s*v;
      const slope=(h-t)/(v-u),len=hypot(1,slope),D0=d+.171;
      const patch=(B,l,r,y,k,a,b,c)=>face(B,[[l,y,a],[r,k,a],[r,k,b],[l,y,b]],
        s*slope/len,1/len,0,c);
      patch(W,x,z,h,t,-D0,D0,cyan);
      for(const j of sides){
        const b=j*d,b1=j*D0;
        face(W,[[x,e+.182,b],[z,e+.182,b],[z,t,b],[x,h,b]],0,0,j,paint);
        face(W,[[x,h-.159,b1],[z,t-.159,b1],[z,t,b1],[x,h,b1]],0,0,j,white);
      }
      if(!D)continue;
      const n=round(d*2/.514);
      for(let j=1;j<n;j++){
        const b=d*(2*j/n-1);
        patch(D,x,z,h+.034,t+.034,b-.038,b+.038,aqua);
      }
    }
    if(D){
      block(D,s*edge,peak-.038,0,.116,.125,d*2+.542,aqua,true);
      block(D,s*(w+.263),e+.161,0,.157,.166,d*2+.374,white,true);
      block(D,s*halfRun,e+.271,0,.117,.192,d*2,white);
    }
  }
  if(!D)return;
  for(const s of sides)block(D,0,e+.183,s*(d-.081),halfRun*2,.354,.184,white);
  block(D,0,e+.21,-.21,2.17,.215,1.83,slab);
  block(D,0,e+.409,-.21,1.76,.182,1.439,white);
}

function crown(g,style,e){
  const {W,D,top,block,paint,face}=g;
  // On flat roofs the smaller upper volumes have their own coping,
  // slots for ventilation and recessed panels of glazed brick.
  function room(x,z,w,d,t,col,cap=white){
    const h=t-e;
    block(W,x,e-.027,z,w,h-.073,d,col);
    block(W,x,t-.139,z,w+.24,.139,d+.24,cap,true);
    if(!D)return;
    block(D,x,t-.066,z,w-.432,.091,d-.432,slab);
    for(const s of sides){
      const b=z+s*(d*.5+.058);
      const width=min(w-.966,3.3);
      block(D,x,t-.961,b,width,.521,.128,cream);
      block(D,x,t-.867,b+s*.076,width-.24,.346,.107,steel);
      const n=round(width/.714);
      for(let j=1;j<n;j++){
        const u=(j/n-.5)*(width-.206);
        block(D,x+u,t-.883,b+s*.15,.084,.411,.089,white);
      }
    }
  }
  const roof=(x,z,w,d,t,col,wall=paint,turn=false)=>gable(g,x,z,w,d,e+.057,t,col,wall,turn);
  switch(style){
    case 'summer':
      blueRoof(g,e,10.94,4.461,top,2.481);
      break;
    case 'azure':
      blueRoof(g,e,10.42,4.311,top,2.008);
      break;
    case 'chess':
      room(.102,-.628,14.16,6.471,top,cream);
      break;
    case 'pale':
      room(-5.05,1.199,6.203,5.13,top,sand);
      room(4.949,.707,7.022,5.07,top-.184,cream);
      break;
    case 'small':
      roof(.593,-1.228,7.626,8.458,top,red,sand);
      room(-2.47,2.08,3.824,4.123,top-.243,peach,brick);
      break;
    case 'soft':
      room(.07,-.296,10.856,7.663,top,cream);
      break;
    case 'yellow':
      room(3.882,-.801,6.681,4.671,top,brick);
      room(-4.622,1.752,4.87,4.092,top-.171,cream);
      break;
    case 'rose':
      roof(0,-.288,13.574,9.786,top,red,ochre);
      roof(.092,2.334,7.119,5.842,top-.242,red,peach,true);
      break;
    case 'grey':
      roof(-6.939,-.036,6.5,10.65,top,slate,cream,true);
      roof(2.13,-.697,11.311,9.175,top-.23,slate,slab);
      break;
    case 'saw':
      roof(0,.546,20.593,6.878,top-1.064,red,sand);
      for(const s of sides)roof(s*4.022,0,7.049,7.939,top,red,honey,true);
      break;
    case 'mint':
      roof(0,-1.15,21.1,8.38,top,red,mint);
      if(D)for(const s of sides){
        // Two pale flues just behind the long ridge. Hipped red caps.
        const x=s*7.629,z=-.46,y=top+.515;
        block(D,x,top-.807,z,.544,1.322,.531,cream);
        block(D,x,y-.318,z,.557,.156,.536,steel);
        for(const j of sides){
          face(D,[[x-.372,y,z+j*.353],[x+.372,y,z+j*.353],[x,y+.236,z]],0,.831,j*.556,red);
          face(D,[[x+j*.372,y,z-.353],[x+j*.372,y,z+.353],[x,y+.236,z]],j*.535,.845,0,clay);
        }
      }
      roof(0,2.09,13.57,6.67,top-.192,red,mint,true);
      break;
    case 'wings':
      roof(0,.52,9.94,6.14,top-.216,red,honey);
      g.roundVent=true;
      for(const s of sides)roof(s*6.398,0,7.79,10.81,top,red,sand,true);
      break;
    case 'porch':
      roof(0,0,16.3,8.71,top-.59,red,cream);
      roof(0,-1.38,6.92,6.04,top,red,clay,true);
      break;
    case 'split':
      roof(.886,-.015,8.236,8.29,top,red,peach,true);
      roof(-4.72,.336,3.596,7.574,top-.583,red,orange,true);
      break;
    case 'ochre':
      room(1.008,.94,10.72,4.07,top-.311,white);
      room(5.36,-3.014,5.46,4.11,top,orange,honey);
      break;
    case 'cubes':
      room(.81,.011,8.084,5.17,top,white);
      room(-4.79,.73,3.3,4.465,top-.47,sand);
      break;
    case 'lantern':
      room(2.55,.41,7.64,6.081,top,ochre);
      room(-4.116,-1.41,4.939,4.606,top-.147,white);
      break;
    case 'pair':
      for(const s of sides)room(s*4.008,-.451,3.736,5.096,top,sand);
      break;
    case 'step':
      room(.449,-.592,5.156,4.893,top,peach,brick);
      break;
    case 'slate':
      room(1.82,-1.99,7.15,5.3,top-.415,honey,sky);
      roof(-3.72,1.83,8.256,11.551,top,slate,cream,true);
      break;
    case 'ash':
      roof(-2.697,1.08,7.91,9.104,top,slate,cream,true);
      room(3.923,.21,4.692,5.223,top-.182,cool);
      break;
  }
}
