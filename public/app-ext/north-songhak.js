// Songhak-ri, Hoeryong. Four long rows on a river terrace. Keep the
// mapped walls and doors aligned even where a lot is slightly skewed.
// The roof colours and the regional references are in
// docs/NORTH_PHOTOS.md#songhak-ri.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {abs,min,max,hypot,fround,round}=Math;
const signs=[-1,1],plain=5000,clay=-10000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(x=>(x/255)**2.2);
const tile=[0xad4632,0xb1422d,0xc34e37,0xb64933,0xc3573b,0xab432b,0xbe4831,0xb04029].map(rgb);
const paint=[0xf1d4aa,0xf6e8ce,0xf2d8a5,0xe4c59d,0xf4e0ba,0xf9ebcb].map(rgb);
const chalk=rgb(0xfffcf2),linen=rgb(0xf0eadb),shade=rgb(0xd0c6b4),cream=rgb(0xf4e8d4);
const plinth=rgb(0xb2a498),oak=rgb(0x915138),redwood=rgb(0x743123),soot=rgb(0x463935);
const cool=rgb(0x3d6376),warm=rgb(0xb18e70),inside=rgb(0x18272f),metal=rgb(0x575350);

function draw(...args){
  const [b,W,D,coll,base,top,height,,quad]=args;
  const {pts:p,k,h,hEst,flags}=b;
  if(k!==2||h!==6.5||!hEst||p.length!==8||
     (flags!==140&&flags!==152&&flags!==156&&flags!==88&&flags!==12))return homes(...args);

  // Reject changes in winding, first edge, depth or alignment. In the
  // three cells that carry this module other farmhouses use north-homes.
  const dx=p[2]-p[0],dz=p[3]-p[1],len=hypot(dx,dz);
  if(len<17||len>17.4||dx<14.6||abs(dz-8.52)>.27)return homes(...args);
  const x=(p[0]+p[2]+p[4]+p[6])/4,z=(p[1]+p[3]+p[5]+p[7])/4;
  const a=dx/len,s=dz/len;
  const u=(i)=>a*(p[i]-x)+s*(p[i+1]-z);
  const v=(i)=>a*(p[i+1]-z)-s*(p[i]-x);
  const run=(v(0)+v(2))/2,half=len/2;
  const q=.845*(x-223430.22)+.537*(z+534972.56);
  if(z< -535196||z> -534749||x<223218||x>223548||
     min(abs(q+72.6),abs(q+47),abs(q+17.95),abs(q-8.1))>1.55||
     abs(run-4.95)>.09||abs(v(6)+run)>.1||abs(v(4)+run)>.1||
     abs(u(0)+half+.32)>.089||abs(u(4)-half-.32)>.15||
     abs(u(6)+half-.32)>.15)return homes(...args);

  const seed=(round(x*7)^round(z*13))>>>0;
  const rise=2.392+(seed%5)*.053,eave=top-rise;
  // Bilinear ends retain the original four corners. Ignore world-space
  // rounding until the final write into the worker's Float32 channels.
  const at=(u,y,v)=>{
    const i=(u/half+1)/2,j=(v/run+1)/2;
    const mix=t=>j*((1-i)*p[t]+i*p[t+2])+(1-j)*((1-i)*p[t+6]+i*p[t+4]);
    return [fround(mix(0)),fround(y),fround(mix(1))];
  };
  const Q=(B,pts,l,m,n,c,mat=plain)=>B&&quad(B,pts.map(t=>at(...t)),l*a-n*s,m,n*a+l*s,c,mat);
  const V=(B,t,l,m,n,c,mat=plain,i,j)=>B.v(...at(...t),l*a-n*s,m,n*a+l*s,c,mat,i,j);
  const floor=(u,v)=>{const [x,,z]=at(u,0,v);return height(x,z);};
  const foot=max(top-h,floor(-1.62,run),floor(1.62,run),floor(0,run+.62))+.308;
  const g={W,D:!W,Q,V,half,run,rise,top,eave,foot,base,seed,wall:paint[(seed>>>4)%6],cover:tile[seed%8],windows:0};
  shell(g);joinery(g);entrance(g);chimney(g);
  if(D&&coll){
    const ridge=[x-half*a,z-half*s,x+half*a,z+half*s,rise,run,0,false];
    coll.push({pts:p,top,k,x0:min(p[0],p[6]),x1:max(p[2],p[4]),z0:p[7],z1:p[3],
      ridge,gw:false,win:g.windows,proceduralFacade:2});
  }
  return true;
}

// The worker retains the full roof, opening and occupancy channels.
// Close fittings live in the same moving detail slots as the front
// gardens. Use the worker's decimetre ground and its vertex transform.
export function trim({pts:p,flags},ground,emit){
  let x=0,z=0,lo=Infinity,hi=-Infinity,sum=0;
  for(let i=0;i<8;i+=2){
    const h=ground(p[i],p[i+1]);
    x+=p[i];z+=p[i+1];sum+=h;
    lo=min(lo,h);hi=max(hi,h);
    // Include the seven edge samples used for the lowest foundation.
    const j=(i+2)%8;
    for(let k=1;k<8;k++){
      lo=min(lo,ground(p[i]+(p[j]-p[i])*k/8,p[i+1]+(p[j+1]-p[i+1])*k/8));
    }
  }
  const b={pts:p,flags,k:2,h:6.5,hEst:1};
  const top=max(min(sum*.25,ground(x*.25,z*.25))+b.h,hi+2.6);
  return draw(b,null,true,null,lo-1.2,top,ground,null,emit);
}

function shell(g){
  const {Q,W,D,half:w,run:r,wall,top:h,eave:y,base,cover,rise}=g;
  const l=w+.307,t=r+.393,m=rise/r,q=1/hypot(m,1),lip=h-t*m;
  for(const d of signs){
    const v=r*d,e=t*d,u=w*d,b=l*d;
    Q(W,[[-w,base,v],[w,base,v],[w,y,v],[-w,y,v]],0,0,d,wall,7000);
    Q(W,[[u,base,-r],[u,base,r],[u,y,r],[u,y,-r]],d,0,0,wall,7000);
    Q(W,[[u,y,-r],[u,y,r],[u,h,0]],d,0,0,wall,7000);
    Q(W,[[-l,h,0],[l,h,0],[l,lip,e],[-l,lip,e]],0,q,d*q*m,cover,clay);
    Q(W,[[-l,lip,e],[l,lip,e],[l,lip-.188,e],[-l,lip-.188,e]],0,0,d,chalk);
    Q(W,[[-l,h+.039,0],[l,h+.039,0],[l,h-.024,.178*d],[-l,h-.024,.178*d]],0,.94,d*.34,linen);
    for(const k of signs){
      const z=k*t;
      Q(W,[[b,h,0],[b,lip,z],[b,lip-.188,z],[b,h-.188,0]],d,0,0,chalk);
    }
    if(!D)continue;
    Q(D,[[-l,lip-.188,e],[l,lip-.188,e],[l,y-.188,v],[-l,y-.188,v]],0,-q,-d*m*q,shade);
    for(const k of signs){
      Q(D,[[b,h-.188,0],[b,lip-.188,k*t],[u,lip-.188,k*t],[u,h-.188,0]],0,-q,-k*m*q,shade);
    }
  }
}

function plane(g,d,end=false){
  const {W,D,Q,V,half,run,seed}=g;
  const a=end?d:0,b=end?0:d;
  const p=(u,y,z)=>end?[d*(half+z),y,u]:[u,y,d*(run+z)];
  const rect=(B,l,r,y,t,z,c,mat)=>Q(B,[p(l,y,z),p(r,y,z),p(r,t,z),p(l,t,z)],a,0,b,c,mat);
  function window(x,y,w,h,bar){
    const l=x-w/2,r=x+w/2,t=y+h,slot=g.windows++;
    const phase=512*(2*(seed&31)+1)+16;
    // Reuse the occupied-window shader, including its night state.
    const id=(u,v,i,j)=>V(W,p(u,v,.138),a,0,b,linen,7020,slot+i,phase+j);
    const light=(slot+seed)%5===1?warm:cool;
    const sash=(seed>>>6)%9===0?oak:linen;
    const pane=(u,v,c)=>V(W,p(u,v,.073),a,0,b,c);
    rect(W,l-.122,r+.122,y-.126,t+.114,.04,chalk);
    if(W)W.q(pane(l,y,inside),pane(r,y,inside),pane(r,t,light),pane(l,t,light));
    if(W)W.q(id(l,y,.193,.211),id(r,y,.807,.211),id(r,t,.807,.814),id(l,t,.193,.814));
    if(!D||!bar)return;
    const c=seed&1||w<2?x:x+.241;
    rect(D,c-.062,c+.062,y,t,.173,sash);
    rect(D,l,r,t-.416,t-.322,.176,sash);
    if(w>2&&((seed+slot)&3)===0){
      const k=(seed&1?l+.426:r-.462);
      rect(D,k-.036,k+.036,y,t-.413,.166,sash);
    }
    Q(D,[p(l-.146,y-.084,.046),p(r+.146,y-.084,.046),
      p(r+.146,y-.113,.251),p(l-.146,y-.113,.251)],0,1,0,linen);
  }
  return {p,rect,window};
}

function joinery(g){
  const {D,half:w,run:r,foot:y,eave}=g;
  for(const d of signs){
    const face=plane(g,d),end=plane(g,d,true),front=d>0;
    const xs=front?[-6.037,-2.743,2.743,6.037]:[-5.732,0,5.732];
    for(const x of xs)face.window(x,y+(front?1.011:1.373),front?2.047+((g.seed>>>1)%4)*.1:1.668,front?1.803:1.378,front);
    end.window(-1.497,y+1.263,1.692,1.58,true);
    if(!D)continue;
    for(const [side,len] of [[face,w],[end,r]]){
      side.rect(D,-len,len,g.base,y-.079,.037,plinth);
      side.rect(D,-len,len,y-.078,y+.106,.048,cream);
      for(const k of signs)side.rect(D,k*len,k*(len-.262),y+.107,eave,.054,linen);
    }
    end.rect(D,-.567,.567,eave+.134,eave+1.243,.049,chalk);
    end.rect(D,-.424,.424,eave+.263,eave+1.096,.102,metal);
    for(const t of [.481,.697,.908])end.rect(D,-.441,.441,eave+t,eave+t+.074,.166,shade);
  }
}

// A second, lower pitch over the door. The canopy projects above head
// height. The doorstep returns into the plinth, close to the wall.
function entrance(g){
  const {W,D,Q,foot:y,cover,seed}=g;
  const {p,rect}=plane(g,1);
  const top=g.eave+.024,lip=y+2.846,len=1.524,e=1.079;
  const m=(top-lip)/len,q=1/hypot(m,1);
  rect(W,-.878,.878,y-.08,y+2.744,.066,linen);
  rect(W,-.716,.716,y,y+2.565,.115,seed&2?redwood:oak);
  Q(W,[p(-len,lip-.134,e),p(len,lip-.134,e),p(0,top-.134,e)],0,0,1,shade);
  for(const d of signs){
    const u=d*len;
    Q(W,[p(0,top,0),p(u,lip,0),p(u,lip,e),p(0,top,e)],m*q*d,q,0,cover,clay);
    Q(W,[p(0,top,e),p(u,lip,e),p(u,lip-.134,e),p(0,top-.134,e)],0,0,1,chalk);
    if(!D)continue;
    Q(D,[p(u,lip,0),p(u,lip-.134,0),p(u,lip-.134,e),p(u,lip,e)],d,0,0,linen);
    Q(D,[p(0,top-.134,0),p(u,lip-.134,0),p(u,lip-.134,e),p(0,top-.134,e)],
      -m*q*d,-q,0,shade);
    const side=d*1.088;
    Q(D,[p(side,y-.294,.02),p(side,y-.294,.38),p(side,y,.38),p(side,y,.02)],d,0,0,plinth);
    const x=.328*d;
    rect(D,x-.27,x+.27,y+.228,y+.81,.144,redwood);
    rect(D,x-.27,x+.27,y+.981,y+2.288,.144,soot);
    rect(D,x-.225,x+.225,y+1.056,y+2.201,.176,inside);
  }
  if(!D)return;
  rect(D,-.146,-.079,y+.816,y+1.026,.191,linen);
  rect(D,-1.088,1.088,y-.294,y,.38,plinth);
  Q(D,[p(-1.088,y,.015),p(1.088,y,.015),p(1.088,y,.38),p(-1.088,y,.38)],0,1,0,cream);
}

// A plastered flue with a rain lip and a dark opening, tucked
// just behind the ridge. Its foot extends through the sloping tiles.
function chimney(g){
  const {Q,W,D,seed,top}=g;
  const x=(seed&4?1:-1)*(4.966+.597*((seed>>>5)%4)),v=-1.131;
  const h=top+.486+.079*((seed>>>2)%7),w=seed&8 ? .238:.302;
  const colour=(seed>>>5)%7===2?shade:chalk;
  const band=(B,y,t,r,c)=>{
    for(const d of signs){
      const a=v+r*d,b=x+r*d;
      Q(B,[[x-r,y,a],[x+r,y,a],[x+r,t,a],[x-r,t,a]],0,0,d,c);
      Q(B,[[b,y,v-r],[b,y,v+r],[b,t,v+r],[b,t,v-r]],d,0,0,c);
    }
  };
  const lid=(B,y,r,c)=>Q(B,[[x-r,y,v-r],[x+r,y,v-r],[x+r,y,v+r],[x-r,y,v+r]],0,1,0,c);
  band(W,top-1.06,h,w,colour);
  lid(W,h,w,linen);
  if(!D)return;
  band(D,h-.16,h+.031,w+.052,plinth);
  lid(D,h+.031,w+.052,shade);
  lid(D,h+.049,w-.043,soot);
}
