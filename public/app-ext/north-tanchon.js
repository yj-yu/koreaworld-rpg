// South side of the ticket hall at Tanchon Chongnyon. The origin is
// halfway along the platform elevation of w1025520335. Use the original
// district windows on both sides and keep the three-metre passage open.
import homes from './north-homes.js';

export default Object.assign(draw,homes);
const {abs,min,max,fround,cos,sin,PI}=Math;
const x=170075.06,z=-320396.515,y=7;
const r=7.960013083*PI/180,c=cos(r),s=sin(r);
const sides=[-1,1],plain=5000;
const rgb=n=>[n>>16,n>>8&255,n&255].map(v=>(v/255)**2.2);
const snow=rgb(0xf7f7ef),porcelain=rgb(0xecefeb),lime=rgb(0xe2e6e3);
const zinc=rgb(0xa7b7b8),stone=rgb(0x888f8d),sill=rgb(0xcdd9dc);
const blue=rgb(0x729aaa),rim=rgb(0x517485),shade=rgb(0x253842);
const pane=rgb(0x597682),ink=rgb(0x273237),tiles=rgb(0x93a19f);
const lining=[0xa29e8e,0xe3cfab,0xabc0ba,0x77989b,0x678c8f,0x555f65].map(rgb);
const ring=[[-33.082,0],[33.168,.016],[33.323,-13.322],[-32.914,-13.242]];

function draw(...args){
  const [b,W,D,coll,base,,,box,quad]=args;
  const {pts,h,k,hEst}=b;
  if(k!==1||h!==15||!hEst||pts.length!==8)return homes(...args);
  // Check all the corners before replacing the estimated volume, even
  // when the same worker is asked for a more distant mesh.
  for(let i=0;i<4;i++){
    const [u,v]=ring[i];
    if(abs(pts[i*2]-x-u*c+v*s)>.14||abs(pts[i*2+1]-z-u*s-v*c)>.14)return homes(...args);
  }
  const at=(u,t,v)=>[fround(x+u*c-v*s),fround(y+t),fround(z+u*s+v*c)];
  const face=(B,p,i,j,l,col)=>quad(B,p.map(q=>at(...q)),i*c-l*s,j,l*c+i*s,col,plain);
  const solid=(B,u,t,v,w,H,d,col)=>box(B,...at(u,t,v),w,H,d,col,c,s,plain,true);
  const g={W,D,face,at,solid,win:0};
  const low=min(-.38,base-y-.23);
  for(const n of sides){
    solid(W,n*19.3,low,-6.63,27.64,8.066-low,13.26,lime);
    solid(W,n*19.3,7.76,-6.63,27.86,.337,13.56,porcelain);
    solid(W,n*19.3,8.097,-6.63,28.02,.144,13.81,zinc);
    solid(W,n*3.49,low,-6.63,4.04,9.884-low,15.12,porcelain);
    solid(W,n*19.3,low,-6.63,27.64,.68-low,13.37,stone);
    solid(W,n*3.49,low,-6.63,4.04,.68-low,15.24,stone);
  }
  solid(W,0,3.735,-6.63,2.946,6.149,15.12,porcelain);
  solid(W,0,low,-6.63,2.948,.49-low,15.12,tiles);
  solid(W,0,9.884,-6.63,11.41,.186,15.52,sill);
  solid(W,0,10.07,-6.63,11.82,.177,15.83,porcelain);
  for(const n of sides)elevation(g,n);
  crown(g);
  if(D){
    corridor(g);
    contacts(g,coll);
  }
  return true;
}

// A right-handed local frame on each wall. Distances increase outwards.
function wall(g,x,z,ca,sa=0){
  const {W,D,face,at}=g;
  const p=(u,t,d)=>[x+ca*u-sa*d,t,z+ca*d+sa*u];
  function band(B,u,t,d,w,h,col){
    const a=u-w/2,b=u+w/2;
    face(B,[p(a,t,d),p(b,t,d),p(b,t+h,d),p(a,t+h,d)],-sa,0,ca,col);
  }
  function ledge(u,t,w,l,d,col){
    const a=u-w/2,b=u+w/2;
    face(D,[p(a,t,d),p(b,t,d),p(b,t,l),p(a,t,l)],0,1,0,col);
    band(D,u,t-.098,d,w,.098,col);
  }
  function glass(u,t,w,h,metal,id,kind='wing'){
    const j=g.win++,L=u-w/2;
    const emit=(a,b)=>W.v(...at(...p(L+w*a,t+h*b,.062)),
      -sa*c-ca*s,0,ca*c-sa*s,pane,7020,j+.148+a*.691,7853.152+b*.691);
    band(W,u,t-.069,.027,w+.17,h+.14,shade);
    W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
    const tall=kind==='high',door=kind==='door';
    if(!D)return;
    if(!tall&&!door&&id%4!==1){
      const side=id%2?1:-1,q=id%7===0?.37:.16;
      band(D,u+side*w*(.5-q/2),t,.098,w*q,h*(id%3===0?.952:.726),lining[id%6]);
    }
    for(const n of sides)band(D,u+n*w/2,t-.062,.12,.097,h+.137,metal);
    for(const a of [0,1,...(tall?[.267,.52,.768]:[door?.681:.75])])
      band(D,u,t+a*h-.049,.122,w,.094,metal);
    if(tall||door||id%3!==2)band(D,u,t,.137,.076,h,metal);
    if(door){
      for(const n of sides){
        band(D,u+n*.113,t+.73,.187,.04,.289,ink);
        band(D,u+n*w*.25,t,.176,w*.461,.592,sill);
      }
    }else ledge(u,t-.066,w+.23,0,.26,metal);
    if(!tall&&!door)band(D,u,t+h-.124,.092,w-.086,.074,rim);
  }
  return {glass,band,ledge};
}

function elevation(g,n){
  const {W,D,solid}=g;
  const z=n===1?0:-13.26,v=z+n*.93;
  const mid=wall(g,0,v,n),wing=wall(g,0,z,n);
  // Three tall bays set in a deeper, almost square middle block.
  mid.glass(0,4.272,2.24,4.16,sill,0,'high');
  for(const k of sides){
    mid.glass(k*2.735,.533,1.47,2.988,sill,0,'door');
    mid.glass(k*2.735,4.272,1.595,4.16,sill,0,'high');
    solid(W,k*1.368,.49,v+n*.156,.256,8.155,.421,snow);
    solid(W,k*3.784,.491,v+n*.146,.351,8.152,.394,snow);
    for(let i=0;i<7;i++){
      const u=k*(7.342+i*3.96);
      for(let j=0;j<2;j++){
        const t=i===5&&j===0?.532:1.357+j*3.112;
        const door=i===5&&j===0;
        wing.glass(u,t,door?1.968:1.771,door?2.671:1.826,blue,i+j*7+(k+1)*12,door?'door':'wing');
      }
    }
    // The carmine panels and the central tablet are painted close up.
    if(n===1){
      solid(W,k*16.76,8.238,z-.363,21.627,1.291,.409,porcelain);
      solid(W,k*16.76,9.529,z-.363,21.81,.097,.61,zinc);
      if(D)for(let i=0;i<6;i++)
        solid(D,k*(6.77+i*3.945),8.164,z-.943,.106,1.036,1.064,stone);
    }
    if(D){
      for(const dx of [5.736,31.73]){
        solid(D,k*dx,.108,z+n*.125,.113,7.64,.153,zinc);
        for(const t of [.796,4.053,7.295])solid(D,k*dx,t,z+n*.136,.183,.083,.175,stone);
      }
      for(const t of [.74,4.046,7.072,7.671]){
        wing.band(D,k*19.31,t,.047,27.6,.068,sill);
        wing.band(D,k*19.31,t+.062,.056,27.6,.057,snow);
      }
      for(const t of [1.442,3.673,6.586,8.78,9.632])mid.band(D,k*4.687,t,.04,1.546,.063,sill);
      solid(D,k*27.142,3.56,z+n*.37,3.333,.163,1.364,sill);
    }
  }
  const end=wall(g,n*33.12,-6.63,0,-n);
  for(const i of [-1,0,1])for(const t of [1.357,4.469])
    end.glass(i*3.684,t,1.688,1.827,blue,i+9);
  solid(W,0,8.484,v+n*.161,8.312,.223,.623,snow);
  solid(W,0,3.76,v+n*.253,7.884,.197,.738,sill);
  solid(W,0,3.946,v+n*.134,7.646,.28,.435,snow);
  if(!D)return;
  solid(D,0,3.872,v+n*.476,3.697,.68,.147,porcelain);
  solid(D,0,4.553,v+n*.483,3.802,.059,.234,zinc);
  solid(D,0,3.731,v+n*.178,2.926,.108,.433,shade);
  if(n===1){
    // Two standoffs behind the clock are visible through the glazing.
    for(const t of [5.28,6.67])solid(D,0,t,v+.337,1.042,.103,.528,rim);
    solid(D,0,5.093,v+.627,2.147,2.147,.24,rim);
    solid(D,0,5.122,v+.733,2.089,2.089,.145,snow);
  }else{
    solid(W,0,3.663,v-1.237,9.07,.22,2.617,sill);
    for(const k of sides){
      solid(D,k*3.914,.482,v-2.05,.301,3.19,.292,porcelain);
      solid(D,k*3.914,.458,v-2.05,.474,.477,.47,stone);
    }
  }
}

function crown({W,D,solid}){
  solid(W,0,10.242,-3.18,6.392,1.448,7.436,lime);
  solid(W,0,11.69,-3.18,6.721,.207,7.75,zinc);
  solid(W,0,10.242,.598,3.118,3.843,1.16,porcelain);
  solid(W,0,14.085,.598,3.638,.201,1.596,sill);
  if(!D)return;
  solid(D,0,10.71,1.199,2.574,2.916,.233,stone);
  solid(D,0,10.78,1.33,2.45,2.79,.103,lime);
  for(const n of sides){
    solid(D,n*1.445,10.242,1.202,.168,3.85,.281,snow);
    solid(D,n*12.132,8.224,-8.143,1.23,.796,1.037,sill);
    solid(D,n*12.132,9.02,-8.143,1.46,.129,1.233,stone);
  }
  solid(D,0,14.286,.61,.079,2.286,.085,stone);
  solid(D,0,14.286,.61,.266,.274,.262,zinc);
}

function corridor(g){
  const {D,solid}=g;
  solid(D,0,3.649,-6.63,2.923,.097,15.113,lime);
  // Ticket openings with a continuous writing shelf on the west wall.
  for(const k of sides){
    const wallFace=wall(g,-1.47*k,-6.63,0,-k);
    const {band,ledge}=wallFace;
    band(D,0,.493,.032,15.091,1.056,zinc);
    band(D,0,1.542,.066,15.091,.102,rim);
    for(const u of [-2.52,2.52]){
      band(D,u,1.571,.078,2.497,1.517,rim);
      band(D,u,1.659,.106,2.349,1.349,k>0?shade:sill);
      if(k>0){
        for(let i=-4;i<=4;i++)band(D,u+i*.241,1.747,.14,.032,1.309,zinc);
        ledge(u,1.608,2.676,.034,.315,stone);
      }else for(let i=0;i<7;i++)
        band(D,u,1.792+i*.163,.14,2.156,i===6?.137:.037,blue);
    }
  }
  for(const v of [-12.37,-9.37,-6.37,-3.37,-.37]){
    solid(D,0,3.493,v,2.921,.147,.106,sill);
    solid(D,0,3.431,v,1.159,.066,.243,snow);
  }
}

function contacts({at,win},coll){
  function rect(a,b,l,f,h,rt,w=0){
    const pts=new Float32Array(8),xs=[],zs=[];
    for(const [i,[u,v]] of [[a,l],[a,f],[b,f],[b,l]].entries()){
      const [x,,z]=at(u,0,v);
      pts[2*i]=x;pts[2*i+1]=z;xs.push(x);zs.push(z);
    }
    const hit={pts,x0:min(...xs),x1:max(...xs),z0:min(...zs),z1:max(...zs),
      k:1,top:y+h,gw:false,win:w,proceduralFacade:0};
    if(rt!=null)Object.assign(hit,{bx:hit.x0,bz:hit.z0,rt:y+rt});
    coll.push(hit);
  }
  for(const k of sides){
    const end=k*19.3;
    rect(end-13.986,end+13.986,-13.49,.213,8.241);
    rect(k*3.486-2.061,k*3.486+2.061,-14.343,1.078,10.247,null,k===1?win:0);
    rect(k*3.914-.246,k*3.914+.246,-16.477,-15.997,3.663);
    for(const v of [-14.346,1.08])rect(k*1.368-.14,k*1.368+.14,v-.189,v+.189,8.707);
    for(const v of [-14.567,.334])
      rect(k*27.142-1.67,k*27.142+1.67,v-.69,v+.69,3.723,3.56);
  }
  for(const v of [-9.15,-4.11])rect(-1.492,-1.151,v-1.34,v+1.34,1.616);
  rect(-1.482,1.482,-14.19,.942,10.247,3.43);
  rect(-4.539,4.539,-16.775,-14.142,3.883,3.663);
  rect(-3.38,3.38,-7.056,.705,11.897,10.21);
  rect(-1.828,1.828,-.208,1.386,14.286,10.226);
}
