// Jeonbuk Museum of Art, Gui-myeon, Wanju.
// The original hilltop survey contains the three upper halls. Way
// 108175508 (OpenStreetMap contributors, ODbL) also records the wing
// facing the lawn. Use the newer glass lobby at the end of that wing.
import {BUCKET,addBox,addStrut,addBlob} from './lib/heritage-park-kit.mjs';
import {ellipse,farBox,flat,letters,outward,parapet,prism,rect,rib,toWorld,wallFrame} from './lib/modern-kit.mjs';
import {civicGlass} from './lib/civic-glass.mjs';
import {clearLandmarkTrees} from './lib/landmark-tree-clear.mjs';
import {writeOffice} from './lib/songdo-office.mjs';

const x=11373,z=204005,ry=1.5733,door=29.4,entry=32.27;
const step=1.16,sill=3.51,deck=9.38,top=23.96,base=-13.91;
const project=P=>P.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
const plan=project([
  [-74.3,-4.1],[-60.9,-23.4],[.94,-24.23],[3.71,-31.12],[22.99,-31.12],[55.09,-22.2],
  [65.41,-3.19],[65.46,57.42],[-55.89,57.42],[-74.23,39.24]
]);
const facade=civicGlass({seed:108175508,base:[49,96,112],metal:.23,rough:.161,occupancy:.2});
const {b,uv,day,night,entrance,glass,lit}=facade;
const coll=[],plat=[],viewWalls=[],viewColl=[];
const limestone=0xd6d4cf,mist=0xe5e5e2,white=0xf0f1ef,ash=0xbfbdba;
const stone=0xb2afb0,silver=0xbbc9cb,grey=0x8f9796,steel=0x5b737a,iron=0x375058;
const aqua=0x79b4b2,jade=0x488b8c,turquoise=0x538f95,ice=0xbde0e2;
const ink=0x243a44,teal=0x305864,deep=0x28303b,bronze=0xbda57d,wood=0x976c47;
const violet=0x745389,grass=0x829350;
const box=(...a)=>addBox(b,...a);
const rod=(a,d,r,c)=>addStrut(b,a,d,r,c);
const face=(Q,c)=>b.pushQuad(0,...Q,c);
const front=(a,d,y,h,v)=>[[a,y,v],[d,y,v],[d,h,v],[a,h,v]];
const back=(a,d,y,h,v)=>front(a,d,y,h,v).reverse();
const flank=(a,d,y,h,u)=>[[u,y,d],[u,y,a],[u,h,a],[u,h,d]];
function solid(pts,h,low){
  viewColl.push(coll.length);
  coll.push({pts,h,low});
}
function block(a,d,p,q,y,h,c,r=c){
  const P=rect(a,d,p,q);
  prism(b,P,y,h,c,{roofHex:r,bottom:y>0});
  solid(P,h,y>0?y:undefined);
}

// The front facade crosses a steep, uneven hillside. On the coarse
// grid the south door can be several metres above the grass, while
// on the high resolution grid the grass reaches right up to it.
// Three profiles meet at the colonnade. Keep their crowns level at
// each door. Let the slopes disappear into the surrounding soil.
// Each row is [depth, south height, lobby height]. The southern and
// northern ends also fall away laterally, clear of the roads.
const slope=.476;
const levels=[
  [12,4.48,4.37],[18.24,sill,3.48],[23.92,sill,2.79],
  [31.51,sill-slope*(31.51-23.92),step],[37.68,sill-slope*(37.68-23.92),step],
  [54.89,sill-slope*(54.89-23.92),step-.388*(54.89-37.68)]
];
function patch(P,a,bx,bz){
  // Slope coefficients are relative to the landmark pivot in world
  // coordinates. The rendered triangles and the walking mesh share edges.
  const pts=outward(P),[dx,dz]=toWorld(bx,bz,ry);
  plat.push({pts:project(pts),slope:[a,dz,0,dx]});
}
const surfaces=[];
function course(A,B,C,D,L){
  const [u,y,v]=A,[d,h]=B,[,k,w]=C,[,g]=D;
  const dd=d-u,dv=w-v;
  if(!(dd>0&&dv>0))throw Error('Terrace order');
  const P=[[u,v],[d,v],[d,w],[u,w]],at=(a,t)=>[a,L(a,t),t];
  const dx=(h-y)/dd,dz=(k-h)/dv;
  if(Math.abs(k-h-(g-y))<.000001){
    patch(P,y-dx*u-dz*v,dx,dz);
  }else{
    patch(P.slice(0,3),y-dx*u-dz*v,dx,dz);
    const x=(k-g)/dd,z=(g-y)/dv;
    patch([P[0],P[2],P[3]],y-x*u-z*v,x,z);
  }
  // Split the paving along the same diagonal as the two planes.
  // Clipping a colour boundary must not leave a lip in the lawn.
  function clip(Q,side){
    const gap=([x,z])=>side*((x-u)/dd-(z-v)/dv),R=[];
    for(let j=0;j<Q.length;j++){
      const p=Q[j],q=Q[(j+1)%Q.length];
      const m=gap(p),n=gap(q);
      if(m>=0)R.push(p);
      if(m*n<0)R.push(p.map((x,i)=>x+(q[i]-x)*m/(m-n)));
    }
    return R;
  }
  const cut=(p,q,K)=>[p,...K.filter(t=>t>p&&t<q),q];
  const X=cut(u,d,[-51.3,-9.14,18.41,25.91,32.87,40.81,51.02]);
  const Z=cut(v,w,[18.03,20.17,23.63,29.7,35.54,37.18,45.44]);
  for(let i=1;i<X.length;i++)for(let j=1;j<Z.length;j++){
    const a=(X[i-1]+X[i])/2,t=(Z[j-1]+Z[j])/2;
    const lobby=a>=18.41&&a<40.81&&t>=29.7&&t<37.18;
    const lane=a>=25.91&&a<32.87&&t>=37.18;
    const gallery=a>=-51.3&&a< -9.14&&t<23.63;
    const crossing=t>=20.17&&t<23.63&&a<25.91;
    const turn=a>=18.41&&a<25.91&&t>=20.17&&t<35.54;
    const terrace=t<18.03&&a>40.81&&a<51.02;
    const c=lane||crossing?stone:lobby||gallery||turn||terrace?0xc1c0b9:grass;
    for(const s of [-1,1]){
      const R=clip(rect(X[i-1],X[i],Z[j-1],Z[j]),s).reverse().map(p=>at(...p));
      for(let n=2;n<R.length;n++)b.pushTri(0,R[0],R[n-1],R[n],c);
    }
  }
  surfaces.push({u,d,v,w,L});
}
function strip(a,d,Y0,Y1,rows=levels){
  for(let j=1;j<rows.length;j++){
    const v=rows[j-1][0],w=rows[j][0];
    const p=Y0(rows[j-1]),q=Y1(rows[j-1]),r=Y1(rows[j]),t=Y0(rows[j]);
    const L=(x,z)=>{
      const i=(x-a)/(d-a),k=(z-v)/(w-v);
      return i>k?p+(q-p)*i+(r-q)*k:p+(t-p)*k+(r-t)*i;
    };
    // Finish below the soil before the bend of the access road.
    if(a===-72.21&&w===54.89){
      const dx=(q-p)/(d-a),dz=(r-q)/(w-v);
      patch([[a,v],[d,v],[d,w]],p-a*dx-v*dz,dx,dz);
      b.pushTri(0,[a,p,v],[d,r,w],[d,q,v],grass);
    }else course([a,p,v],[d,q,v],[d,r,w],[a,t,w],L);
  }
}
const west=([v,y])=>y,east=([v,y,h])=>h;
strip(-72.21,-55.29,row=>west(row)-8.91,west);
strip(-55.29,-8.54,west,west);
strip(-8.54,19.33,west,east);
strip(19.33,49.81,east,east);
strip(49.81,63.19,east,row=>east(row)-6.58);
const returns=[[-1.71,-2.62,-2.05],levels[0]];
strip(-72.21,-55.29,row=>west(row)-8.91,west,returns);
strip(-55.29,-49.91,west,west,returns);
strip(35.89,49.81,east,east,returns);
strip(49.81,63.19,east,row=>east(row)-6.58,returns);
function height(u,v){
  const plane=surfaces.find(p=>u>=p.u&&u<=p.d&&v>=p.v&&v<=p.w);
  if(!plane)throw Error('Outside approach '+[u,v]);
  return plane.L(u,v);
}

// A low stone gallery steps out into the lawn. The three white
// upper halls are separated by two glazed slots rather than copied
// as one large, flat museum block.
block(-51.63,-8.16,-13.74,18.64,base,deck,limestone,ash);
block(-8.16,21.64,-13.74,12.18,base,deck,stone,grey);
block(5.11,21.78,-28.43,-13.7,base,17.02,limestone,grey);
block(15.11,52.46,-20.5,-4.06,base,16.15,limestone,stone);
block(21.64,49.92,-4.06,8.71,base,deck,teal,stone);
block(21.64,36.83,8.71,18.54,base,deck,teal,steel);
block(21.64,36.83,18.54,entry,base,deck-.46,teal);
block(-8.16,21.64,12.18,18.67,8.24,deck,mist,ash);
block(-58.24,-51.63,12.11,18.69,8.22,deck,mist);
block(-58.27,-57.14,12.11,18.69,base,8.22,limestone);

// Slender piers frame the route behind the glazing. The southern
// opening also stays open beneath the short end span.
for(let j=0;j<4;j++){
  const u=-3.37+j*6.75;
  for(const v of [13.04,18.22]){
    const t=height(u,v);
    block(u-.294,u+.294,v-.313,v+.313,base,8.252,limestone);
    box(u-.33,u+.33,t-.043,t+.139,v-.345,v+.345,stone);
    box(u-.36,u+.36,8.052,8.31,v-.355,v+.355,ash);
  }
}
for(let j=0;j<14;j++){
  const a=-7.71+2.071*j;
  flat(b,rect(a,a+2.026,12.27,18.55),8.219,white,{up:false});
  if(j%2===0)lit([[a+.4,8.21,15.56],[a+1.64,8.21,15.56],[a+1.64,8.21,15.68],[a+.4,8.21,15.68]],'lobby');
}
for(let i=0;i<24;i++){
  const a=-7.84+1.235*i;
  face(front(a,a+.022,8.32,9.316,18.689),stone);
}
// Return the joints into the shaded arcade. The small service panels
// follow the sloping slab and do not close the gap between the piers.
for(let j=0;j<=24;j++){
  const u=-8.15+j*1.226;
  face(front(u,u+.027,3.92,8.26,12.217),ash);
  if(j%3===1){
    box(u-.103,u+.104,6.73,7.136,12.183,12.302,steel);
    lit(front(u-.089,u+.089,6.777,7.072,12.319),'warm');
  }
}
for(let i=0;i<8;i++){
  const y=4.381+i*.534;
  face(front(-8.12,21.61,y,y+.024,12.208),ash);
}
for(const t of [-6.16,8.39,18.77]){
  box(t,t+1.232,4.14,5.58,12.194,12.277,grey);
  for(let i=0;i<8;i++){
    const y=4.209+i*.164;
    face(front(t+.073,t+1.159,y,y+.128,12.285),0x798687);
  }
  box(t+.584,t+.644,4.18,5.55,12.264,12.296,silver);
}
viewWalls.push([-8.16,21.64,12.18,12.32,4.1,8.28]);
// The wall jogs where the service wing meets the rear stairs.
const halls=[[-57.73,-42.56,-20.58,17.27],[-29.28,-13.78,-20.57,17.15],[-.92,14.79,-20.31,17.62]];
for(const [i,[a,d,p,q]] of halls.entries()){
  const h=top-[.28,.1,0][i],P=rect(a,d,p,q);
  // The end hall rests on the hillside but leaves a gate at the front.
  if(i===0){
    block(a,d,p,.91,base,deck,ash);
    block(a,-51.63,.91,12.11,8.22,deck,mist);
  }else block(a,d,p,-13.74,base,deck,ash);
  prism(b,P,deck,h-.26,mist,{roofHex:grey});
  parapet(b,P,h-.26,.26,white,{t:.202});
  solid(P,h,deck);
  for(let j=0;j<4;j++){
    const f=wallFrame(P[j],P[(j+1)%4]),{at,L}=f;
    const pane=(u,w,y,t,r)=>[at(w,y,r),at(u,y,r),at(u,t,r),at(w,t,r)];
    // Each limestone tile has a cool, narrow horizontal joint and
    // a lighter vertical joint picked up by the opposite colonnade.
    for(let k=1;k<18;k++){
      const y=deck+(h-deck)*k/18;
      face(pane(.043,L-.043,y-.027,y+.007,.017),ash);
    }
    const count=j%2?24:10;
    for(let k=1;k<count;k++){
      const u=k*L/count;
      face(pane(u-.012,u+.012,deck,h-.25,.019),0xc9cacb);
    }
    // The lighting rail at the coping stands away from the stone.
    rib(b,f,0,L,h-.37,h-.183,.011,.114,white);
    if(j===2&&i!==1)for(let k=0;k<5;k++){
      const u=1.53+k*(L-3.06)/4;
      rib(b,f,u-.049,u+.049,h-.147,h+.004,0,.743,steel);
      rib(b,f,u-.229,u+.229,h-.161,h-.025,.638,.798,iron);
      lit(pane(u-.202,u+.202,h-.153,h-.112,.807),'warm');
    }
  }
  // Clerestories and catwalks on the roof.
  for(const u of [a+1.73,d-4.94]){
    const R=rect(u,u+3.21,p+2.38,q-2.45);
    prism(b,R,h-.262,h-.145,steel,{roofHex:teal});
    for(let k=0;k<9;k++){
      const v=p+2.54+k*(q-p-5.15)/9;
      flat(b,rect(u+.179,u+3.031,v,v+(q-p-6.97)/9),h-.096,k%2?turquoise:0x7698a4);
      box(u-.053,u+3.26,h-.18,h-.056,v-.093,v+.023,silver);
    }
  }
  box(a+.8,d-.8,h-.27,h-.16,p+.59,p+1.51,ash);
}
const name='전북도립미술관';
letters(b,'도립미술관',{x:-21.53,y:20.78,z:17.222,h:1.793,hex:bronze,weight:.114,depth:.245,track:.316});

// Original printed screens on the two end bays. A quiet background
// picks up the ridge line, and a second layer is broken into strips.
// The panels use no exhibition image or institutional mark.
for(const [index,hue] of [[0,[jade,teal,ice]],[2,[0xc37847,0xccaf67,0x983f36]]]){
  const [a,d,,v]=halls[index];
  const y=deck+.41,h=top-.81;
  box(a+.392,d-.392,y,h,v+.029,v+.154,white);
  const u=i=>a+.62+i*(d-a-1.24)/31;
  const curve=i=>index===0?12.82+2.02*Math.cos(i*.233)+.8*Math.sin(i*.85):16.3+2.94*Math.sin(i*.214)+.69*Math.sin(i*.59);
  for(let j=0;j<31;j++){
    const x=u(j),t=u(j+1)-.039,m=curve(j),n=curve(j+1);
    const panel=(r,p,q,s,c)=>face([[x,r,v+.177],[t,p,v+.177],[t,q,v+.177],[x,s,v+.177]],c);
    panel(y+.27,y+.27,n-.08,m-.08,hue[j%5===0?2:0]);
    panel(m+.06,n+.06,n+.67,m+.67,hue[1]);
    if(j%3===1)panel(m+.97,n+.97,n+1.47,m+1.47,hue[2]);
  }
  const u0=u(index?9:21),y0=index?20.13:17.15;
  const p=i=>[u0+1.92*Math.cos(i*Math.PI/12),y0+1.92*Math.sin(i*Math.PI/12),v+.206];
  for(let j=0;j<24;j++)b.pushTri(0,[u0,y0,v+.206],p(j),p(j+1),hue[index?2:1]);
}

// Welcome lounge. The panes are exceptionally tall, with a stair
// rising behind the glass on the return. Use one unbroken reflection
// across the outer wall. At night the treads take light from the rail.
// Columns 0 to 383 in the lowest 18 storeys are reserved for it.
for(let j=0;j<216;j++)for(let i=0;i<384;i++){
  const x=i/384,y=j/216,k=4*((511-j)*512+i);
  const stairs=x>.663&&x<.935;
  const climb=stairs?.088+Math.floor((x-.663)*91)*.028:-2;
  const forest=.34+.048*Math.sin(x*27)+.066*Math.cos(x*9.31)+.013*Math.sin(x*117);
  const branch=y<forest||Math.abs(x-.114-.023*y)<.005||Math.abs(x-.557+.059*y)<.004;
  const display=j>25&&j<64&&(i>38&&i<73||i>191&&i<232);
  const glow=y>climb&&y<climb+.015,rail=stairs&&Math.abs(y-.235-(x-.663)*2.544)<.008;
  const pane=i%24,shade=18*Math.cos(7*x+1.66*y)+11*Math.cos(y*8.21-x*29)+25*y+9*(pane>2&&pane<5);
  // A second, recessed row of frames should not line up with the
  // outer mullions. Leave a rail above the information counter and
  // a line of small downlights recessed in the ceiling.
  const upper=j>87&&j<109;
  const frame=pane<2||j===169||j===73||i<250&&(j===109||j===85||upper&&i%8===5);
  const dots=j>176&&j<180&&i%32>13&&i%32<17;
  const truss=j>188&&(Math.abs(i%32-16-.65*(j-189))<.86||Math.abs(i%32-16+.65*(j-189))<.86);
  const table=i<249&&(j>17&&j<22&&i%56>10||j<18&&[16,47].includes(i%56));
  const color=rail||glow||truss?[161,183,179]:table?[142,117,85]:dots?[227,217,189]:
    branch?[40,73,70]:upper?[71,112,134]:[54,100,111];
  const light=frame?.04:glow||dots?1:rail||upper?.49:display?.74:y<climb?.15:
    j>199?.62:table?.26:.31+.093*Math.sin(x*42);
  for(let n=0;n<3;n++){
    const base=frame?[49,63,65][n]:color[n]+shade+22*display;
    day.data[k+n]=Math.min(248,Math.max(12,Math.round(base)));
    night.data[k+n]=Math.round([248,218,158][n]*light);
  }
}
function lobby(P,a,d,y,h){
  if(!b.pushQuad(BUCKET.WATER,...P,0xffffff))throw Error('Empty lounge glazing');
  const u=x=>(.5+383*x)/512,v=t=>(511.5-215*t)/512;
  uv.push(u(a),v(y),u(d),v(y),u(d),v(h),u(a),v(h));
}
const panel=entrance({left:7,top:34,leaves:4,slot:1,glow:1.04});
const south=entrance({left:134,top:34,leaves:4,slot:2,glow:.77});
function sliding(u,v,y,n,fill){
  const span=1.275*n;
  const a=u-span*.5;
  for(let i=0;i<n;i++){
    const x=a+1.275*i,d=x+1.275;
    fill(front(x+.039,d-.039,y+.053,y+2.862,v+.074),i);
    box(x-.037,x+.037,y-.013,y+2.88,v+.022,v+.185,silver);
    box(x,d,y+.018,y+.134,v+.044,v+.2,steel);
    box(x+.046,d-.046,y+1.06,y+1.165,v+.034,v+.152,ice);
    for(let j=0;j<3;j++){
      const t=x+.404+j*.198;
      face(front(t,t+.084,y+1.083,y+1.138,v+.159),i===1||i===2?jade:steel);
    }
    const k=i%2?x+.146:d-.146;
    box(k-.022,k+.022,y+.64,y+1.646,v+.18,v+.251,iron);
    for(const h of [.682,1.538])box(k-.032,k+.032,y+h,y+h+.062,v+.117,v+.223,silver);
  }
  // The white jambs stand proud of the handles. Their inner edges
  // are part of the wall even at shin height.
  for(const t of [a-.069,a+span+.069]){
    box(t-.147,t+.147,y-.383,y+3.23,v-.04,v+.359,white);
    solid(rect(t-.147,t+.147,v-.04,v+.359),y+3.23,y-.383);
  }
  box(a-.207,a+span+.207,y+2.836,y+3.274,v-.027,v+.393,mist);
  box(u-.34,u+.34,y+2.86,y+3.052,v+.292,v+.465,iron);
  lit(front(u-.124,u+.124,y+2.91,y+2.945,v+.477),'sky');
  for(const k of [-1,1]){
    const t=u+span*.264*k;
    lit(front(t-.941,t+.941,y+2.926,y+2.989,v+.403),'warm');
  }
  solid(rect(a-.226,a+span+.226,v-.039,v+.394),y+3.274,y+2.834);
  viewWalls.push([a-.228,a+span+.228,v,v+.359,y,y+3.253],
    // When the boom rises, keep the last ten centimetres in front of
    // the transom sensor free, even when it stops just below the soffit.
    [a-.221,a+span+.221,v,v+.58,y+2.726,y+3.278]);
}
sliding(door,entry,step,4,panel);
const L=21.64,R=36.83,low=step+.02,high=deck-.46;
const paneX=u=>(u-L)/(R-L)*.671;
const paneY=y=>(y-low)/(high-low);
for(const [a,d,y] of [[L,door-2.686,low],[door-2.686,door+2.686,step+3.22],[door+2.686,R,low]])
  lobby(front(a,d,y,high,entry+.045),paneX(a),paneX(d),paneY(y),1);
// Side returns are independent faces. The first landing can be seen
// from both the lawn and the side of the lounge.
lobby(flank(17.88,entry,low,high,R+.048),.67,1,0,1);
lobby(flank(entry,18.67,low,high,L-.048),.672,1,0,1);
for(let i=0;i<=16;i++){
  const x=L+i*(R-L)/16;
  const y=Math.abs(x-door)<2.72?step+3.24:step;
  box(x-.029,x+.029,y,high,entry+.039,entry+.159,i%4?iron:steel);
  if(i===16)continue;
  const v=entry-i*.824;
  box(R+.034,R+.168,step,high,v-.041,v+.041,iron);
  box(L-.168,L-.032,step,high,v-.041,v+.041,iron);
}
for(const h of [step+3.294,step+6.67]){
  box(L-.069,R+.096,h,h+.073,entry+.058,entry+.183,iron);
  for(const u of [L-.108,R+.108])box(u-.063,u+.063,h,h+.073,18.35,entry+.118,iron);
}
block(L-.173,R+.173,18.54,entry+.186,high,deck,mist,ash);
box(L-.191,R+.196,deck-.475,deck-.403,entry+.146,entry+.236,silver);
for(const v of [28.21,28.69]){
  const u=R+.186;
  box(u-.038,u+.039,step-.035,deck+.13,v-.033,v+.03,steel);
}
viewWalls.push([L,R,entry,entry+.187,step,high],
  [L-.174,L,18.54,entry,step,high],[R,R+.179,18.54,entry,step,high]);

// The stair window sits behind a narrow diagonal rail. Its supports
// end at the vertical steel fins rather than on the inclined grass.
for(const [a,k] of [[L,-1],[R,1]]){
  const u=a+.19*k;
  const at=(r,y)=>[u,step+1.034+4.842*r+y,k===1?30.45-r*11.81:20.31+r*11.37];
  for(const h of [0,.771,.986])rod(at(0,h),at(1,h),h===.986?.036:.022,silver);
  for(let i=0;i<=14;i++){
    rod(at(i/14,-.11),at(i/14,.982),.026,iron);
    const [x,y,z]=at(i/14,0);
    rod([x,y,z],[a,y,z],.041,silver);
  }
}
// A metal drip edge and vent slots surround the black roof of the
// lounge. Local rooftop heights are included in the camera volumes.
const rim=rect(L-.135,R+.148,18.61,entry+.15);
parapet(b,rim,deck,.167,mist,{t:.153});
solid(rim,deck+.167,deck-.02);
for(let i=0;i<9;i++){
  const x=L+.33+i*1.804;
  flat(b,rect(x,x+.036,18.81,32.17),deck+.023,steel);
}
for(const u of [L+.273,R-.793]){
  for(let i=0;i<8;i++){
    const v=19.59+1.541*i;
    box(u,u+.517,deck,deck+.09,v,v+1.32,grey);
    for(let j=0;j<7;j++)flat(b,rect(u+.043,u+.47,v+.071+j*.177,v+.16+j*.177),deck+.097,iron);
  }
}
for(const u of [L+.17,R-.17])for(let i=0;i<5;i++){
  const y=step+1.36+i*1.23;
  box(u-.092,u+.092,y,y+.093,entry+.037,entry+.214,grey);
}
// South gallery and library entrance below a rolled zinc awning.
// The narrow rail at the top of the canopy follows the terrace.
const southDoor=-45.18;
sliding(southDoor,18.64,sill,4,south);
const galleryWindows=[[-50.91,-48.09],[-42.21,-38.61],[-36.41,-24.74],[-23.54,-15.27],[-13.93,-9.04]];
for(const [i,[a,d]] of galleryWindows.entries()){
  const n=Math.round((d-a)/1.35);
  glass(front(a,d,sill+.519,8.346,18.701),n,2,i*9,19);
  box(a-.075,d+.075,sill+.402,sill+.645,18.626,18.961,white);
  for(let j=0;j<=n;j++){
    const t=a+(d-a)*j/n;
    box(t-.046,t+.046,sill+.54,8.46,18.68,18.8,steel);
  }
  box(a,d,6.782,6.889,18.68,18.81,silver);
}
glass(front(southDoor-2.74,southDoor+2.74,sill+3.243,8.36,18.706),4,1,32,27);
const canopy=(u,t)=>[u,7.412+1.023*Math.cos(t*Math.PI/2),18.63+2.71*Math.sin(t*Math.PI/2)];
for(let i=0;i<14;i++){
  const p=i/14,q=(i+1)/14;
  const Q=[canopy(-51.21,q),canopy(-8.44,q),canopy(-8.44,p),canopy(-51.21,p)];
  face(Q,i===13?aqua:ice);
  face([...Q].reverse().map(([x,y,z])=>[x,y-.082,z]),jade);
}
box(-51.23,-8.42,7.319,7.424,21.306,21.366,aqua);
for(let j=0;j<18;j++){
  const u=-51.16+2.51*j;
  for(let i=0;i<5;i++)rod(canopy(u,i/5),canopy(u,(i+1)/5),.027,silver);
}
solid(rect(-51.21,-8.44,18.64,21.35),8.53,7.294);
viewWalls.push([-51.43,-8.27,18.64,18.957,sill,8.377]);

// Sea-green clerestories between the halls. They sit far behind
// the name wall and continue into the long north wing.
for(const [a,d,v,n] of [[-42.56,-29.28,1.65,8],[-13.78,-.92,1.41,8],[14.79,49.88,7.69,22]]){
  block(a,d,-12.96,v,deck-.051,16.3,steel,ash);
  const step=(d-a)/n;
  for(let i=0;i<n;i++){
    const u=a+i*step,t=u+step;
    glass(front(u+.025,t-.025,deck+.44,12.87,v+.061),1,1,i+12,29);
    lit(front(u+.03,t-.03,12.96,15.17,v+.068),i%6===2?'sky':'frost');
    glass(front(u+.03,t-.03,15.23,16.19,v+.064),1,1,i+6,30);
    box(u-.036,u+.036,deck+.24,16.24,v+.051,v+.152,steel);
  }
  box(a-.049,d+.049,12.816,13.03,v-.078,v+.68,ice);
  box(a,d,15.145,15.24,v+.031,v+.146,jade);
  box(a-.051,d+.051,16.17,16.44,v-.433,v+.283,silver);
}
// The upper bridge ends in a projecting bay towards the terrace.
block(18.84,33.54,7.55,13.11,9.63,16.12,teal,ash);
for(const u of [19.41,32.96]){
  block(u-.342,u+.342,12.89,13.772,9.39,13.52,violet);
  box(u-.425,u+.425,13.47,13.706,12.88,13.82,grey);
}
for(let j=0;j<9;j++){
  const u=18.92+1.621*j;
  glass(front(u+.037,u+1.58,9.69,13.21,13.176),2,1,j*2,25);
  lit(front(u+.049,u+1.565,13.39,15.89,13.196),j%3?'frost':'sky');
  box(u-.051,u+.043,9.5,16.06,13.136,13.31,jade);
}
box(18.83,33.54,13.13,13.52,12.94,13.98,ice);
box(18.807,33.586,15.93,16.26,12.82,13.51,white);
block(36.83,49.91,8.71,17.93,base,deck-.21,teal,jade);
for(let j=0;j<62;j++){
  const y=deck-.171-j*.157;
  face(front(36.84,49.86,y-.119,y,17.954),j%4?turquoise:aqua);
  face(flank(8.7,17.98,y-.119,y,49.94),aqua);
}
block(36.83,50.02,8.71,18.08,deck-.21,deck,mist);
block(35.07,36.84,7.66,15.22,deck,15.06,white);
block(47.81,49.96,7.66,15.22,deck,15.06,mist);
block(35.07,49.96,7.66,15.22,15.06,16.96,white,ash);
block(36.84,47.81,7.66,13.55,deck,15.06,teal,grey);
glass(front(36.841,47.8,9.46,15.03,13.591),8,2,44,30);
for(let j=0;j<7;j++){
  const u=36.87+j*1.817;
  box(u-.051,u+.051,9.39,15.09,13.57,13.77,j===1||j===5?violet:iron);
}
for(let j=0;j<10;j++){
  const t=j*Math.PI/10,h=t+Math.PI/10;
  const at=(u,r)=>[u,14.471+.438*Math.cos(r),15.12+1.277*Math.sin(r)];
  face([at(36.31,h),at(48.32,h),at(48.32,t),at(36.31,t)],j<5?ice:aqua);
}
box(36.31,48.32,14.018,14.922,13.6,15.12,aqua);

// Brushed steel panels on the end wall collect a second, more
// distant reflection from the lawn. Each projecting mullion returns
// around the corner of the north reading room.
for(let j=0;j<10;j++){
  const u=36.91+j*1.42;
  face(front(u,u+.024,2.39,9.19,17.972),teal);
  if(j%2){
    box(u-.075,u+.074,3.67,4.34,17.925,18.107,steel);
    lit(front(u-.063,u+.063,3.722,3.866,18.121),'amber');
  }
}
viewWalls.push([36.76,49.91,17.93,18.131,2.24,9.28]);
for(let i=0;i<7;i++){
  const v=-20.04+i*2.99;
  glass(flank(v+2.799,v,4.44,7.32,-57.778),2,1,12+i,20);
  box(-57.983,-57.717,4.265,4.464,v-.074,v+2.84,silver);
  box(-57.857,-57.719,4.41,7.395,v-.124,v+.011,steel);
}
viewWalls.push([-57.99,-57.73,-20.21,.84,4.25,7.42]);
// The low wall on the north side forms a series of bays. The view
// between them remains open at eye level.
block(49.87,52.21,3.01,18.33,7.12,8.02,mist,ash);
for(const v of [3.51,8.33,13.04,17.92])block(51.32,52.26,v-.31,v+.31,base,7.17,limestone);
function railing(A,B,n){
  const f=wallFrame(A,B),{at,L}=f;
  const P=s=>[at(s,deck+.13,.003),at(s+L/n-.041,deck+.13,.003),
    at(s+L/n-.041,deck+1.066,.003),at(s,deck+1.066,.003)];
  for(let i=0;i<n;i++){
    const u=L*i/n;
    rib(b,f,u-.028,u+.028,deck-.09,deck+1.186,0,.097,jade);
    // A narrow strip of frosted glass below two open rails.
    const q=P(u+.021);
    const a=at(u+.021,deck+.353,.003),d=at(u+L/n-.02,deck+.353,.003);
    lit([q[1],q[0],a,d],'frost');
  }
  for(const [y,k] of [[.58,.039],[.86,.042],[1.12,.083]])rib(b,f,0,L,deck+y,deck+y+k,.017,.144,aqua);
}
railing([21.69,18.529],[-57.98,18.529],43);
railing([49.84,17.81],[37.06,17.81],7);
railing([-57.96,18.5],[-57.96,1.36],10);
railing([49.83,8.63],[49.83,17.81],5);
railing([-21.55,18.49],[-21.55,3.33],8);

// The hillside shows more of the rear and gable walls on some
// terrain grids. Stone joints give these returns the same scale as
// the entrance face.
for(const [a,d,v,n] of [[-57.74,-42.57,-20.58,8],[-42.53,-29.34,-13.74,7],
  [-29.22,-13.79,-20.57,8],[-13.69,-.93,-13.74,7],[-.91,5.06,-20.31,3],
  [5.15,21.71,-28.43,9],[21.87,52.42,-20.5,17]]){
  const pitch=(d-a)/n,h=v===-13.74?9.38:15.98;
  for(let i=0;i<n;i++){
    const u=a+pitch*i;
    face(back(u,u+.032,1.4,h,v-.027),grey);
    if(h>10&&i%5!==1){
      glass(back(u+.149,u+pitch-.152,11.89,13.73,v-.07),1,1,i,31);
      box(u+.075,u+pitch-.073,11.707,11.94,v-.33,v-.022,silver);
    }
  }
  for(let j=0;j<10;j++){
    const y=h-.937*j;
    face(back(a,d,y-.034,y,v-.028),ash);
  }
}
for(let j=0;j<3;j++){
  const u=6.14+j*4.97;
  box(u,u+4.39,5.95,11.41,-28.49,-28.412,iron);
  for(let i=0;i<13;i++){
    const y=6.29+i*.362;
    face(back(u+.21,u+4.18,y,y+.27,-28.53),steel);
  }
  box(u-.081,u+4.48,11.37,11.62,-30.18,-28.38,grey);
}
solid(rect(6.06,20.57,-30.18,-28.43),11.62,11.37);
for(let j=0;j<8;j++){
  const v=-19.51+j*1.863;
  glass(flank(v,v+1.61,6.54,15.52,52.514),1,2,54+j,23);
  box(52.49,52.77,6.46,15.62,v-.12,v-.045,jade);
}
for(let i=0;i<3;i++){
  const u=23.62+8.44*i,t=-17.45;
  box(u,u+6.34,16.12,16.91,t,t+9.67,stone);
  box(u+.12,u+6.22,16.84,17.07,t+.12,t+9.55,steel);
  for(let k=0;k<13;k++){
    const v=t+.32+.708*k;
    flat(b,rect(u+.36,u+5.93,v,v+.484),17.083,grey);
  }
}

// Stone beds punctuate the grass beside the public path. The work
// on the south plinth is our own study in folded and patinated metal.
// Make the plinth deep enough for the cross slope of the lawn.
{
  const x=-37.06,v=25.78,y=height(x,v)+.594;
  block(x-1.109,x+1.109,v-.797,v+.797,y-1.11,y,ash,limestone);
  box(x-.91,x+.91,y,y+.14,v-.58,v+.58,iron);
  for(let i=0;i<3;i++){
    const u=x+(i-1)*.523,t=v-.294+i*.271;
    const edge=(du,dz,dy)=>[u+du,y+dy,t+dz];
    const fold=[edge(-.21,-.19,.113),edge(.21,-.19,.113),
      edge(.49,.36,1.107),edge(.15,.41,1.24),
      edge(-.147,-.089,1.91+.166*i),edge(-.316,-.284,1.517+.164*i)];
    const back=fold.map(([a,h,b])=>[a-.091,h,b+.111]);
    for(let j=0;j<fold.length;j++){
      const k=(j+1)%fold.length;
      face([fold[j],back[j],back[k],fold[k]],bronze);
    }
    for(const [s,c] of [[fold,[jade,teal,bronze][i]],[back,steel]]){
      const panel=Q=>face(s===fold?Q:Q.reverse(),c);
      panel([s[0],s[1],s[2],s[3]]);
      panel([s[3],s[2],s[4],s[5]]);
    }
  }
  solid(rect(x-.963,x+.963,v-.549,v+.679),y+2.249,y);
  for(let i=0;i<11;i++){
    const u=x-1.86+i*.146,w=v-.643+.117*i;
    addBlob(b,{x:u,y:height(u,w)+.218,z:w,rx:.409,ry:.372,rz:.467,
      midHex:i%3?0x6e883b:0x819942,sub:0,seed:741+i});
  }
}
// The short light shelves under the rolling canopy alternate with
// vertical stone reveals around the library windows.
for(const x of [-50.72,-42.27,-38.51,-31.07,-24.32,-20.57,-15.14,-9.42]){
  box(x-.39,x+.39,7.392,7.54,18.65,19.28,steel);
  lit([[x-.34,7.38,18.932],[x+.34,7.38,18.932],[x+.34,7.38,19.214],[x-.34,7.38,19.214]],'warm');
}
for(const x of [-51.32,-37.58,-24.2,-14.56,-8.56]){
  box(x-.284,x+.284,sill-.37,7.95,18.61,18.854,limestone);
  for(let i=0;i<7;i++){
    const y=sill+.313+.531*i;
    face(front(x-.269,x+.269,y,y+.019,18.875),ash);
  }
}
// Two paving bands align with the doors. The central blocks are the
// only parts raised more than a centimetre above the stone.
for(const [u,v,y,L] of [[door,entry,step,37.38],[southDoor,18.64,sill,23.55]]){
  flat(b,rect(u-2.54,u+2.54,v+.134,v+1.391),y+.017,steel);
  for(let j=0;j<12;j++){
    const t=v+.17+j*.096;
    flat(b,rect(u-2.48,u+2.48,t,t+.039),y+.023,grey);
  }
  for(let j=0;j<4;j++){
    const a=u-.18+j*.1;
    flat(b,rect(a,a+.056,v+1.59,L-.39),y+.029,0xd9aa39);
  }
  for(let j=0;j<10;j++){
    const a=u-.583+.12*j;
    for(let k=0;k<3;k++){
      const t=L-.33+.109*k;
      flat(b,rect(a,a+.079,t,t+.079),y+.032,0xe1bd50);
    }
  }
}
for(let i=0;i<13;i++){
  const u=18.73+i*1.781;
  flat(b,rect(u,u+.03,32.61,37.6),step+.013,grey);
}
for(let i=0;i<24;i++){
  const u=-51.12+i*1.842;
  flat(b,rect(u,u+.034,18.75,23.61),sill+.013,grey);
}
for(let i=0;i<9;i++){
  const v=37.87+i*1.844;
  const at=(x,z)=>[x,height(x,z)+.016,z];
  face([at(25.92,v),at(25.92,v+.043),at(32.86,v+.043),at(32.86,v)],grey);
}
// Small shielded lights lead to the entrance across the lower lawn.
for(const u of [25.17,33.68])for(let i=0;i<3;i++){
  const v=38.86+3.71*i;
  const y=height(u,v);
  const P=ellipse(u,v,.099,.099,8);
  prism(b,P,y-.36,y+.677,steel,{roofHex:iron});
  for(let j=0;j<8;j++){
    const a=P[j],d=P[(j+1)%8],f=wallFrame(a,d);
    lit([f.at(f.L,y+.497,.012),f.at(0,y+.497,.012),f.at(0,y+.589,.012),f.at(f.L,y+.589,.012)],'warm');
  }
  coll.push({pts:P,h:y+.682});
}
const far=[
  farBox(-29.91,2.45,43.47,32.38,base,deck-base,'#d9d7d3',ry),
  farBox(7.14,-.78,30.6,25.92,base,deck-base,'#b3b4b0',ry),
  farBox(21.62,-5.91,61.68,23.16,deck,7.03,'#91b8c0',ry),
  farBox(13.47,-21.08,16.67,14.7,base,17.02-base,'#bab8b2',ry),
  farBox(33.61,-12.34,37.36,16.32,base,16.15-base,'#d6d4cf',ry),
  farBox(35.76,6.96,28.3,21.99,base,deck-base,'#7daaa9',ry),
  farBox(29.23,25.1,15.19,14.34,base,deck-base,'#436c70',ry),
  farBox(6.81,15.425,29.89,6.49,8.24,deck-8.24,'#d9dbd7',ry),
  ...halls.map(([a,d,p,q],i)=>farBox((a+d)/2,(p+q)/2,d-a,q-p,i?deck:base,top-(i?deck:base),'#e5e5e2',ry))
];
await writeOffice({id:'jeonbuk-art-museum',name,title:'Jeonbuk Museum of Art',gu:'전북 완주군',
  x,z,ry,deck,top,dem:158.86,groundOffset:[...toWorld(door,entry,ry),0],
  plan,coll,viewColl,viewWalls,plat,far,walls:far.map(()=>0),radius:96,
  treeOffset:toWorld(door,36.49,ry),treeRadius:23.34,excludeYards:true,preserveYardRows:true,
  ...facade,shareVertices:true,glassShadow:true,packColors:true,
  notes:'Original model, abstract panels and glass by scripts/gen-jeonbuk-art-museum.mjs. OpenStreetMap contributors (ODbL), way 108175508. Estimated heights, openings, roof details and landscaping. See audit/regional-landmarks/jeonbuk-art-museum.md.'});
clearLandmarkTrees({name,x,z,ry},[
  [-44.07,-7.89,21.43,'남쪽'],[-18.57,-5.75,18.64,'중앙'],[8.37,-14.43,21.45,'하역장'],
  [27.1,-5.95,20.84,'전시동'],[44.83,-8.13,18.25,'북쪽'],
  [-45.28,17.29,17.82,'회랑'],[-20.11,16.91,18.62,'차양'],[4.74,14.86,20.05,'기둥'],
  [29.32,10.29,17.96,'현관'],[47.33,13.52,11.15,'부속동'],
  [-65.9,31.27,7.48,'남쪽 보도'],[-58.35,41.4,3.26,'남쪽 잔디'],
  [-50.52,54.67,7.26,'회랑 동쪽'],[-40.37,52.62,6.47,'전시장 앞뜰'],
  [-28.47,38.26,4.31,'잔디 사잇길'],[61.42,-22.4,6.78,'하역장 외곽'],
  [61.35,1.73,4.15,'북측 통로'],[59.42,11.87,4.02,'북측 보도'],
  [60.26,25.27,5.23,'북측 산책로'],
  [49.62,22.73,6.56,'북쪽 잔디'],[-45.18,34.48,9.3,'미술관 앞길'],[-52.4,37.53,5.61,'회랑 앞길'],
]);
