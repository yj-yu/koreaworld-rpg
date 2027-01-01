// Jangsusan Hotel in Pyongsong. A deep entrance canopy, paired balcony
// doors and a blind stair shaft face the river. See docs/NORTH_PHOTOS.md.
// The rear and service court are estimates within way 108919317.
import homes from './north-homes.js';
export default Object.assign(draw,homes);

const {abs,min,fround}=Math;
const rgb=x=>[x>>16,x>>8&255,x&255].map(n=>(n/255)**2.2);
const cream=rgb(0xf4ecd9),porcelain=rgb(0xf7f5e8),sand=rgb(0xe8c3a3);
const ochre=rgb(0xdd9674),coral=rgb(0xcf725a),tile=rgb(0xb85746);
const rose=rgb(0xe5896f),clay=rgb(0xa44639),brick=rgb(0x83362e);
const cherry=rgb(0x622a2b),drain=rgb(0x724339),asphalt=rgb(0x595958);
const ash=rgb(0x827d77),zinc=rgb(0x979491),stone=rgb(0xb7b6aa);
const granite=rgb(0xd4cdbc),plaster=rgb(0xddd9cd),iron=rgb(0x403739);
const blue=rgb(0x416070),teal=rgb(0x405966),foil=rgb(0xd6e2de);
const fabric=[0xd9cbb9,0xabc0bf,0xe7ded0,0xb9c2b3,0xd0baa6].map(rgb);
const black=rgb(0x251f21),bronze=rgb(0xaf834f),sides=[-1,1];

// Origin at the doorway. Four of the returns in the full survey are
// simplified in the building page. Restore them only for this outline.
const hotel=[-98714.5727,-186493.7381,56.97];
const c=-.95046637885,s=-.31082738406;
const outline=[[42.13,-33.4],[-42.95,-23.65],[-42.66,-42.69],[-76.42,-42.69],
  [-76.63,-28.85],[-61.48,-28.85],[-61.71,-11.53],[-78.76,-11.53],
  [-79.08,5.19],[-8.49,0],[-8.68,9.74],[8.6,9.78],[8.83,-10.08],[41.75,-10.12]];
const left=-40.42,pitch=3.51,end=left+pitch*13,high=14.21,tower=17.89;
const rise=3.097,first=4.122,deck=3.813;
const posts=[-6.31,-3.19,3.19,6.31];
const volumes=[
  // left, right, back, front, roof, colour
  [left,5.22,-23.62,-1.256,high,plaster],
  [5.22,10.24,-23.62,.006,tower,coral],
  [-48.82,left,-23.62,-1.84,5.08,tile],
  [-78.94,-48.82,-11.54,5.12,5.26,ochre],
  [-61.54,-42.84,-28.86,-11.54,7.88,sand],
  [-76.55,-42.84,-42.66,-28.86,8.27,ochre],
  [10.24,41.83,-33.32,-10.09,13.91,sand],
  [8.857,10.24,-33.32,-23.62,13.91,coral]
];
function draw(...args){
  const [b,W,D,coll,base,,,box,quad]=args;
  const {pts,h,k,hEst}=b;
  if(k!==0||h!==10||!hEst||pts.length!==28)return homes(...args);
  const [x,z,y]=hotel;
  for(let i=0;i<14;i++){
    const [u,v]=outline[i];
    if(abs(pts[i*2]-x-u*c+v*s)>.134||abs(pts[i*2+1]-z-u*s-v*c)>.134)return homes(...args);
  }
  const at=(u,t,v)=>[fround(x+u*c-v*s),fround(y+t),fround(z+u*s+v*c)];
  const solid=(B,u,t,v,w,h,d,col)=>box(B,...at(u,t,v),w,h,d,col,c,s,5000,true);
  const face=(B,p,nx,ny,nz,col)=>quad(B,p.map(q=>at(...q)),nx*c-nz*s,ny,nz*c+nx*s,col,5000);
  const g={W,D,at,solid,face,win:0};
  const low=min(-.82,base-y-.125);
  for(const [l,r,b,f,h,col] of volumes)solid(W,(l+r)*.5,low,(f+b)*.5,r-l,h-low,f-b,col);
  silhouette(g);
  balconies(g);
  windows(g);
  entrance(g);
  if(D)contacts(g,coll);
  return true;
}

// A wall can face any of the four directions. Depth is outward.
// The procedural light index stays on the wall when close trim leaves.
function wall(g,x,z,a=1,b=0){
  const {W,D,face,at}=g,nx=-b*c-a*s,nz=a*c-b*s;
  const pt=(u,t,d)=>[x+a*u-b*d,t,z+b*u+a*d];
  function sheet(B,u,t,w,h,d,col){
    const l=u-w/2,r=u+w/2;
    face(B,[pt(l,t,d),pt(r,t,d),pt(r,t+h,d),pt(l,t+h,d)],-b,0,a,col);
  }
  function pane(u,t,w,h,seed,deep=false){
    const slot=g.win++,col=seed%3?blue:teal;
    const emit=(i,j)=>W.v(...at(...pt(u+w*(i-.5),t+h*j,.084)),
      nx,0,nz,col,7020,slot+.16+i*.68,7853.15+j*.69);
    sheet(W,u,t-.065,w+.15,h+.147,.043,iron);
    W.q(emit(0,0),emit(1,0),emit(1,1),emit(0,1));
    if(!D)return;
    const tint=fabric[seed%5],frame=deep?iron:cream;
    const pull=(seed%6===3 ? .41:.104+.016*(seed%7))*w;
    if(seed%13!==3)for(const k of sides)sheet(D,u+k*(w-pull)*.5,t+.029,pull,h-.054,.121,tint);
    sheet(D,u,t+h*.774,w+.012,.052,.153,frame);
    if(w>1.4)sheet(D,u,t,.063,h,.143,frame);
    if(deep||seed%6===2){
      sheet(D,u,t-.118,w+.33,.078,.157,deep?ash:plaster);
      sheet(D,u,t+h+.08,w+.309,.063,.153,deep?stone:cream);
    }
  }
  return {sheet,pane};
}

function silhouette({W,D,solid}){
  // The part over the canopy rises one storey. The three deep ribs
  // continue up between the top rooms. A darker dado surrounds the lobby.
  solid(W,-3.404,high-.038,-8.032,17.257,tower-high+.038,13.652,tile);
  solid(W,-.826,tower,-11.737,22.438,.188,23.95,drain);
  solid(W,7.73,-.719,.064,5.02,4.927,.216,brick);
  solid(W,2.48,high+.088,-18.929,4.194,1.267,4.37,ash);
  solid(W,2.48,high+1.355,-18.929,4.47,.137,4.628,zinc);
  solid(W,-17.63,-.69,-.701,45.61,4.78,1.122,brick);
  solid(W,-11.23,high+.039,-11.92,1.31,.221,18.98,ash);
  for(const [j,[l,r,b,f,h]]of volumes.entries()){
    if(j===1||j===7)continue;
    const w=r-l,run=f-b;
    solid(W,(l+r)*.5,h,(f+b)*.5,w+.16,.164,run+.23,asphalt);
    if(!D)continue;
    for(const k of sides){
      solid(D,(l+r)*.5,h+.135,(f+b+k*run)*.5,w,.33,.197,tile);
      solid(D,(l+r+k*w)*.5,h+.145,(f+b)*.5,.218,.32,run,drain);
    }
    if(j<3)continue;
    for(let n=0;n<w-4;n+=10.69){
      solid(D,l+n+2.34,h+.15,b+3.14,.863,.75,.733,stone);
      solid(D,l+n+2.34,h+.89,b+3.14,1.133,.104,.987,iron);
    }
  }
  for(let i=0;i<3;i++){
    const u=5.559+i*2.232;
    solid(W,u,4,.097,.244,tower-4,.287,i===2?tile:sand);
    if(D)for(const k of sides)solid(D,u+k*.131,4.19,.223,.066,13.7,.127,cream);
  }
  for(let i=0;i<4;i++){
    const u=-11.556+i*5.578;
    solid(W,u,high-.19,-.991,.811,tower-high+.263,.519,clay);
    if(D)solid(D,u,16.12,-.724,.309,.802,.096,ochre);
  }
}

function balconies(g){
  const {W,D,solid}=g,span=end-left,mid=(end+left)*.5;
  const rooms=wall(g,0,-1.256);
  // Paired openings alternate narrow and wide leaves. Set the upper
  // glazing back a metre so each floor casts a separate shadow.
  for(let j=0;j<3;j++){
    const t=first+rise*j;
    solid(W,mid,t-.186,-.636,span+.19,.218,1.582,granite);
    solid(W,mid,t+.032,.079,span+.18,.728,.176,j===1?coral:rose);
    if(D){
      solid(D,mid,t+.746,.084,span+.23,.093,.229,sand);
      solid(D,mid,t+.829,.084,span+.17,.038,.214,iron);
      solid(D,mid,t-.121,.166,span+.21,.057,.055,brick);
      for(const k of sides)solid(D,mid+span*.5*k,t+.019,-.678,.161,.749,1.328,rose);
    }
    for(let i=0;i<13;i++){
      const u=left+pitch*(i+.5),k=(i&1)?-1:1,seed=3*i+j+1;
      rooms.pane(u-.48*k,t+.619,1.08,1.861,seed);
      rooms.pane(u+.694*k,t+.123,.739,2.369,seed+23);
      if(!D)continue;
      if((seed*17)%9<6){
        // Air conditioning cabinets sit inside the balcony rail.
        const a=u+k*1.119;
        solid(D,a,t+.701,-.659,.771,.518,.362,porcelain);
        rooms.sheet(D,a-.075,t+.789,.411,.344,.806,zinc);
        rooms.sheet(D,a+.254,t+.972,.177,.069,.824,teal);
      }
      if(seed%11===6)rooms.sheet(D,u-.48*k,t+1.114,.81,.623,.192,black);
      const a=u+pitch*.5;
      solid(D,a,t+.504,.216,.111,.393,.097,drain);
      solid(D,a,t+.614,.273,.073,.206,.061,granite);
    }
  }
  solid(W,mid,13.249,-.538,span+.72,.245,1.91,plaster);
  solid(W,mid,13.477,.254,span+.68,.871,.326,coral);
  solid(W,mid,14.345,.266,span+.813,.098,.401,sand);
  // Ground floor bays and the ribs between the pairs above them.
  const shop=wall(g,0,-.14);
  for(let i=0;i<=13;i++){
    const u=left+i*pitch;
    solid(W,u,-.526,-.04,.295,4.617,.428,tile);
    if(i===0||i===13||i%2===1){
      solid(W,u,4.012,-.645,.343,9.306,1.232,i<8?ochre:tile);
      if(D)for(const k of sides)
        solid(D,u+k*.168,4.132,-.021,.057,9.072,.107,rose);
    }
    if(i===13||u>-5.8)continue;
    const center=u+pitch/2;
    shop.pane(center,.46,3.001,2.375,i*7+2,true);
    shop.sheet(W,center,3.07,2.946,.682,.055,teal);
    if(D)for(const k of sides){
      shop.sheet(D,center+k*.821,3.074,.059,.68,.113,drain);
      shop.sheet(D,center+k*.94,.451,.067,2.4,.166,iron);
    }
  }
  const top=wall(g,0,-1.206);
  for(let i=0;i<3;i++)top.pane(-3.417+i*1.921,14.662,1.423,1.789,i*3);
}

function windows(g){
  const {W,D,solid}=g;
  const annex=wall(g,0,-10.09);
  const span=(41.83-10.24)/9;
  solid(W,26.023,-.15,-10.012,31.57,1.049,.231,brick);
  for(let j=0;j<4;j++){
    const t=.888+3.01*j;
    solid(W,26.055,t+2.375,-9.933,31.702,.69,.765,coral);
    for(let i=0;i<9;i++){
      const u=10.24+(i+.5)*span;
      if(i===7&&!j){
        annex.sheet(W,u,t,1.947,2.452,.156,iron);
        if(D)for(const k of sides)annex.sheet(D,u+k*.434,t+.438,.794,1.676,.194,teal);
      }else{
        annex.pane(u-.604,t+.441,.902,1.724,7*i+j);
        annex.pane(u+.569,t+.059,.732,2.119,7*i+j+3);
      }
      if(j===0)solid(W,u+span*.5,.814,-9.881,.203,12.51,.712,ochre);
    }
  }
  solid(W,26.02,13.09,-9.72,31.763,.92,1.066,tile);
  const back=(x,z,a,b,u,t,n,levels,dx=3.732,dh=3.19)=>{
    const row=wall(g,x,z,a,b);
    for(let i=0;i<n;i++)for(let j=0;j<levels;j++){
      const seed=3*i+j;
      row.pane(u+i*dx,t+j*dh,1.723,1.573,seed);
      if(j===0&&D)row.sheet(D,u+i*dx,t-.313,1.938,.137,.208,ash);
    }
  };
  back(0,-23.62,-1,0,-6.54,4.83,13,3);
  back(0,-33.32,-1,0,-39.46,4.442,8,3);
  back(41.83,0,0,-1,12.46,4.33,6,3,3.658);
  back(10.24,0,0,-1,2.162,2.207,2,5,4.869,3.053);
  back(left,0,0,1,-20.84,6.227,5,2,3.789);
  back(0,-28.86,1,0,-73.59,3.53,3,1);
  back(0,-42.66,-1,0,45.12,4.328,9,1,3.61);
  back(-76.55,0,0,1,-40.36,4.383,3,1);
  back(0,5.12,1,0,-76.85,.912,8,1,3.694);
  const east=wall(g,0,-1.84);
  for(let i=0;i<4;i++)east.sheet(W,-47.41+i*1.8,0,1.738,3.646,.073,i===1?teal:iron);
  solid(W,-44.653,3.71,-1.28,8.452,.52,1.576,clay);
  // The rear roof has a small machinery housing with two louvres.
  solid(W,26.209,14.01,-18.612,7.822,2.614,6.026,rose);
  solid(W,26.209,16.6,-18.612,8.21,.22,6.383,zinc);
  if(D)for(const k of sides){
    solid(D,26.209+k*1.925,15.223,-15.536,1.325,.763,.213,iron);
    for(let i=0;i<4;i++)
      solid(D,26.209+k*1.925,15.284+i*.183,-15.436,1.331,.075,.138,zinc);
  }
}

// Six rises to the double doors. The entrance stays open between
// four heavy piers. Their contacts end at the soffit.
function entrance({W,D,solid}){
  solid(W,0,deck,4.886,17.231,.657,9.853,ochre);
  solid(W,0,deck-.061,4.895,17.322,.125,9.925,tile);
  solid(W,0,deck+.646,4.92,17.306,.146,9.891,granite);
  solid(W,0,-.889,4.168,12.412,.889,8.846,stone);
  for(const u of posts)solid(W,u,-.793,7.434,.783,deck+.795,.858,plaster);
  for(let i=1;i<=5;i++){
    const t=-i*.144,v=8.589+(i-.5)*.392;
    solid(W,0,-1.19,v,12.391,t+1.19,.396,stone);
    if(D)solid(D,0,t-.059,v+.187,12.4,.057,.053,granite);
  }
  // Shallow vestibule with three pairs of dark, glazed doors.
  solid(W,0,-.05,.168,5.887,3.921,.398,iron);
  for(const k of [-1,0,1]){
    const u=k*1.873;
    solid(W,u,.056,.397,1.734,2.527,.088,black);
    if(D){
      solid(D,u,2.665,.406,1.714,.619,.116,k===0?cherry:teal);
      for(const j of sides){
        const x=u+j*.428;
        solid(D,x,.262,.466,.793,2.178,.058,teal);
        solid(D,x,.116,.476,.807,.106,.064,ash);
        solid(D,x-j*.304,.894,.547,.044,.588,.077,bronze);
      }
    }
  }
  for(const k of sides){
    solid(W,k*2.982,0,.291,.313,3.821,.713,ash);
    solid(W,k*5.21,-.037,.204,3.85,3.693,.207,brick);
    solid(W,k*5.115,.577,.366,2.603,1.874,.157,teal);
    solid(W,k*5.115,2.726,.365,2.616,.537,.142,black);
    if(D){
      solid(D,k*5.092,.542,.466,.084,2.021,.063,iron);
      solid(D,k*6.479,-1.217,9.255,.542,1.398,2.714,stone);
      solid(D,k*6.479,.176,9.264,.62,.069,2.79,granite);
    }
  }
}

function contacts({at,win},coll){
  function hit(l,r,b,f,top,under,lights=0){
    const [a,,z]=at(l,0,b),[d,,w]=at(l,0,f);
    const [h,,j]=at(r,0,f),[m,,n]=at(r,0,b);
    const p={pts:new Float32Array([a,z,d,w,h,j,m,n]),
      x0:min(a,d,h,m),x1:Math.max(a,d,h,m),z0:min(z,w,j,n),z1:Math.max(z,w,j,n),
      top:hotel[2]+top,k:0,gw:false,win:lights,proceduralFacade:0};
    if(under!=null)Object.assign(p,{bx:p.x0,bz:p.z0,rt:hotel[2]+under});
    coll.push(p);
  }
  for(let i=0;i<volumes.length;i++){
    const [l,r,b,f,h]=volumes[i];
    hit(l,r,b,i===0 ? .103:f,h,null,i===0?win:0);
  }
  hit(-11.967,5.223,-14.86,-1.205,tower,high-.042);
  hit(-8.656,8.656,.102,9.833,deck+.792,deck-.062);
  hit(-7.153,7.153,.097,.486,deck);
  for(const u of posts)hit(u-.392,u+.392,7.005,7.863,deck);
  for(const k of sides)hit(k*6.48-.306,k*6.48+.306,7.862,10.661,.234);
}
