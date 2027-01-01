// The former Paekhwa hermitage, Changsong's county school and the principal
// magistrate's hall in Kanggye. The three exteriors share a granite and
// timber palette but use distinct site plans and visitor paths.
import { TEX, PI, TAU, cos, sin, max, min, abs, round, tint, mix } from './model-kit.mjs';

const sides=[-1,1],seq=n=>Array.from({length:n},(_,i)=>i);
const noise=i=>sin(26.931*i+cos(14.274*i+.405)*10.191);
const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(x,y,w,h)=>[uv(x,y+h),uv(x+w,y+h),uv(x+w,y),uv(x,y)];
const cell=TEX.dorm,stone=patch(4,4,87,78),writing=patch(99,4,65,51),scutes=patch(172,4,79,78);
const turf=patch(4,90,74,46),courses=patch(86,90,89,46),lime=patch(183,90,68,46);
const tiles=patch(5,145,69,55),paint=patch(82,145,81,24),peony=patch(82,176,81,24);
const paper=patch(171,144,37,56),lattice=patch(216,145,36,54),lotus=patch(4,208,71,42);
const courtTitle=patch(99,62,65,20),relicTitle=patch(82,207,86,45),schoolTitle=patch(174,207,78,45);
const rock=0xcac5ba,bark=0x614532,vermilion=0xa34830,umber=0x71382b;
const at=(p,h)=>[p[0],h,p[2]];
const quad=(m,a,b,c,d,col,skin=lime)=>m.face(a,b,c,d,col,cell,skin);
const front=(m,x,z,w,y,h,col,skin=lime)=>quad(m,[x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z],col,skin);

function slab(m,x,z,w,d,y,h,col,skin=lime,top=col,cap=skin) {
  const a=x-w/2,b=x+w/2,c=z-d/2,e=z+d/2;
  const p=[[a,y,e],[b,y,e],[b,y,c],[a,y,c]],q=p.map(v=>at(v,h));
  for(let i=0;i<4;i++){
    const j=(i+1)%4;
    quad(m,p[i],p[j],q[j],q[i],i%2?tint(col,.91):col,skin);
  }
  quad(m,...q,top,cap);
}

function terrace(m,x,z,w,d,y,h,c,base=c,surface=lime) {
  m.tread(x,z,w,d,h);
  slab(m,x,z,w,d,y,h,base,lime,c,surface);
}

// All landings include the full usable width. Only the high side of a
// riser is visible, so the top and the two cheeks have no coplanar seams.
function stairs(m,x,z,w,d,high,low,n,col,trim=true) {
  const width=d/n,rise=(high-low)/n,l=x-w/2,r=x+w/2;
  for(let i=0;i<n;i++){
    const a=z+i*width,b=z+(i+1)*width,h=high-(i+1)*rise;
    m.tread(x,(a+b)/2,w,width,h);
    const c=tint(col,1+.04*noise(i+2));
    quad(m,[l,h,b],[r,h,b],[r,h,a],[l,h,a],c);
    if(i)front(m,x,a,w,h,rise,tint(c,.76));
    for(const u of [l,r])quad(m,[u,low-.41,a],[u,low-.41,b],[u,h,b],[u,h,a],tint(c,.82));
    if(trim&&m.near){
      // A narrow, slightly projecting bullnose and a joint between blocks.
      const dx=(i%2-.5)*.435;
      m.box(x,b+.016,w+.04,.063,h-.064,h+.014,tint(col,1.049));
      quad(m,[x+dx,h+.018,b-.041],[x+dx+.033,h+.018,b-.041],
        [x+dx+.033,h+.018,a+.05],[x+dx,h+.018,a+.05],tint(c,.71));
    }
  }
}

// A profile is an ordered series of [height, radius, shade, optional relief].
// A horizontal shoulder between two different radii needs no interior caps.
function turned(m,x,z,levels,color,n=8,ratio=1,scale=1,origin=0,finish=true) {
  const rim=([h,r])=>seq(n).map(i=>{
    const a=TAU*(i+.5)/n;
    return [x+scale*r*cos(a),origin+scale*h,z+scale*r*ratio*sin(a)];
  });
  let p=rim(levels[0]);
  for(let j=1;j<levels.length;j++){
    const q=rim(levels[j]),[,,k=1,texture=stone]=levels[j];
    for(let i=0;i<n;i++){
      const b=(i+1)%n,c=tint(color,k*(1+.036*noise(i+13*j)));
      quad(m,p[b],p[i],q[i],q[b],c,texture);
    }
    p=q;
  }
  if(finish)for(let j=0;j<n;j++)m.tri(p[j],p[(j+1)%n],[x,p[j][1],z],color,cell,stone);
}

function pebble(m,x,z,w,d,y,h,c,n=7) {
  if(m.near&&min(w,d)<.085){
    // Preserve the narrow toes and eye sockets after 2 cm quantization.
    const p=seq(5).map(i=>[x+max(w,.042)*cos(i*TAU/5),y+h*.536,z+max(d,.042)*sin(i*TAU/5)]);
    for(let i=0;i<5;i++){
      const a=p[i],b=p[(i+1)%5];
      m.tri(a,b,[x,y,z],tint(c,.784));
      m.tri(b,a,[x,y+h,z],c);
    }
  }
  else if(m.near)turned(m,x,z,[[-.08*h,.68*w],[.5*h,w,.81],[.81*h,.864*w],[h,.576*w,1.08]],c,n,d/w,1,y);
  else m.ring(x,z,w,d,y-h*.71,w*.59,d*.58,y+h,tint(c,.75),5);
}

function leaves(m,x,y,z,r,h,spin,col) {
  const n=m.near?7:5;
  const skirt=seq(n).map(i=>{
    const a=TAU*i/n+spin,b=r*(1+.174*noise(spin+i));
    return [x+b*cos(a),y+h*.22*noise(i*32+spin),z+.86*b*sin(a)];
  });
  const crown=[x+r*.136,y+h,z-r*.136];
  for(let i=0;i<n;i++){
    const a=skirt[i],b=skirt[(i+1)%n];
    m.tri(a,b,[x,y-h*.65,z],tint(col,.72));
    if(!m.near)m.tri(b,a,crown,col);
    else {
      const u=mix(a,crown,.32),v=mix(b,crown,.32);
      u[1]+=.27*h;v[1]+=.27*h;
      quad(m,b,a,u,v,tint(col,1+.073*noise(i+spin)),turf);
      m.tri(v,u,crown,tint(col,1.07));
    }
  }
}

function wood(m,trees) {
  for(const [i,[x,z,y,h,evergreen]] of trees.entries()){
    const k=.0185*h,tx=h*.045*noise(79+i),tz=h*.059*noise(8+i);
    const p=[x,y-.26*h,z],q=[x+tx,y+h*.45,z+tz],t=[x+tx*.55,y+h*.917,z+tz*1.3];
    const col=evergreen?[0x436341,0x456846,0x3f5f3d][i%3]:[0x729044,0x547432,0x708043][i%3];
    if(!m.near){
      m.beam(p,t,2*k,bark);
      leaves(m,q[0],q[1]+.206*h,q[2],h*.272,h*.394,i,col);
      continue;
    }
    m.beam(p,q,k*1.961,bark,6);
    m.beam(q,t,k*1.384,tint(bark,.86),6);
    m.rect(x+tx*.243,z+tz*.243,k*2.625+abs(tx)*.41,k*2.625+abs(tz)*.41,y+h*.728);
    const branches=[];
    for(let j=0;j<7;j++){
      const pos=j/7,r=h*(.218-.103*pos),a=(61*i+j)*2.3998;
      const start=mix(q,t,j*.119),end=[start[0]+r*cos(a),start[1]+h*(.026+.136*pos),start[2]+r*sin(a)];
      const elbow=mix(start,end,.606);elbow[1]-=k*1.47;
      m.beam(start,elbow,k*.926,bark);
      m.beam(elbow,end,k*.646,bark);
      branches.push([...end,r,a,pos]);
    }
    const fill=()=>{
      for(const [u,v,w,r,a,s]of branches){
        leaves(m,u,v,w,r,evergreen?r*.5:r*.875,a,tint(col,.85+.23*s));
        if(s<.42)leaves(m,u+r*.52*sin(a),v+.22*r,w-.56*r*cos(a),r*.58,r*.361,a+5,tint(col,1.08));
      }
      leaves(m,...t,h*.113,h*.153,i,tint(col,1.115));
    };
    if(evergreen)fill();
    else m.foliage(fill);
  }
}

function fern(m,x,z,y,r,id) {
  if(!m.near)return;
  const c=[0x56763c,0x859344,0x496d43,0x70813c][id%4];
  for(let i=0;i<6;i++){
    const a=id+i*2.3998,d=r*(.71+noise(i+id*4)*.211);
    const u=cos(a),v=sin(a);
    const base=[x,y-.078,z],tip=[x+u*d,y+d*.58,z+v*d];
    const dir=s=>[x+u*d*.545+v*d*.201*s,y+d*.8,z+v*d*.545-u*d*.201*s];
    m.tri(base,dir(1),dir(-1),tint(c,.78));
    m.tri(tip,dir(-1),dir(1),tint(c,1.11));
  }
}

function shrub(m,x,z,y,r,i) {
  if(!m.near)return;
  for(let j=0;j<3;j++){
    const a=i+j*2.0944;
    leaves(m,x+.44*r*cos(a),y+r*.38,z+r*.32*sin(a),r*.764,r*(.58+.18*noise(i+j)),a,
      [0x627b32,0x7a8646,0x637f3c,0x4b743b][(i+j)%4]);
  }
  fern(m,x+.86*r,z+.45*r,y,r*.664,i);
}

// Paekhwa. The two bell monuments lead into the clearing. The larger tablet
// is the one published at 5.41 m, with a 2.76 x 1.05 x 0.43 m inscribed shaft.
function tortoise(m,s,color,broken) {
  const granite=(x,z,w,d,y,h,k,n)=>pebble(m,s*x,s*z,s*w,s*d,s*y,s*h,tint(color,k),n);
  slab(m,0,.074*s,1.93*s,2.464*s,-.128,.104*s,tint(color,.824),stone);
  if(m.near){
    turned(m,0,-.08*s,[[.096,.764],[.234,.938,.84],[.329,.959,.9],[.354,.91,.69],
      [.672,.791,.812,scutes],[.89,.62,.98,scutes],[.987,.42]],color,14,1.185,s);
    for(const a of sides)for(const b of sides){
      const x=a*.697,z=b*.784-.061;
      granite(x,z,.20,.247,.097,.372,.92,8);
      for(let j=0;j<4;j++){
        const w=x+a*(.11-j*.076),q=z+b*(.114+j*.028);
        granite(w,q,.058,.121,.106,.175+.04*j,.93+j*.04,5);
      }
    }
    // Segmented neck and muzzle, with a chipped snout on the lower tablet.
    granite(0,.848,.309,.326,.26,.618,.825);
    granite(0,1.021,.261,.342,.54,.429,.943);
    if(!broken){
      granite(0,1.142,.289,.333,.698,.387,1.015,8);
      granite(0,1.358,.206,.142,.704,.171,.963);
      granite(0,1.346,.233,.179,.853,.198,1.075);
      for(const a of sides){
        granite(a*.208,1.259,.091,.088,.878,.095,.59,6);
        granite(a*.212,1.28,.049,.056,.919,.063,1.21,6);
        granite(a*.115,1.48,.052,.048,.925,.065,.62,5);
        m.beam([s*a*.224,1.006*s,1.321*s],[s*a*.254,1.062*s,1.154*s],.086*s,tint(color,1.016),5);
        granite(a*.21,.968,.097,.129,.951,.223,.934);
      }
    }
  }else{
    m.ring(0,0,.924*s,1.154*s,.096*s,.532*s,.626*s,.963*s,tint(color,.79),7,color);
    granite(0,1.078,.309,.359,.546,.51,.95);
  }
  m.rect(0,.216*s,1.871*s,2.554*s,1.118*s);
}

function cloud(m,x,z,y,w,h,s,color) {
  // A lobed, low-relief cloud tablet, carved on both faces.
  const p=[[-.5,.11],[-.435,.427],[-.292,.575],[-.181,.724],[-.084,.89],
    [.016,1],[.169,.831],[.262,.596],[.41,.531],[.501,.263],[.49,0],[-.491,0]];
  for(const sign of sides){
    const at=([a,b],t)=>[x+w*a,y+h*b,z+t*s*.327];
    for(const [i,pt] of p.entries()){
      const next=p[(i+1)%p.length];
      m.tri(at(pt,sign),at(next,sign),at([0,.37],sign),color,cell,stone);
      if(sign>0)quad(m,at(pt,-1),at(next,-1),at(next,1),at(pt,1),tint(color,.93),stone);
    }
    if(!m.near)continue;
    for(const a of sides){
      const path=[[-.031,.744],[.151,.57],[.308,.428],[.398,.22],[.283,.127],[.16,.219],[.237,.329]];
      for(let i=1;i<path.length;i++){
        const f=([u,v])=>at([a*u,v],1.068*sign);
        m.beam(f(path[i-1]),f(path[i]),s*.083,tint(color,i%2?.74:.84),5);
      }
    }
    pebble(m,x,z+sign*.317*s,.128*s,.064*s,y+.269*h,.208*s,tint(color,1.082),6);
  }
}

function dragonFrieze(m,w,z,y,color) {
  const path=[[-.457,.246],[-.367,.139],[-.183,.141],[-.124,.262],[.052,.33],[.228,.445],
    [.292,.579],[.194,.594],[.068,.489],[-.116,.444],[-.243,.571],[-.346,.509],[-.299,.352]];
  function emboss(pts,d,c){
    const p=pts.map(([x,t])=>[x*w,y+t,z+.046]);
    for(let j=1;j<p.length;j++)m.beam(p[j-1],p[j],d,tint(color,c+.045*noise(j)),5);
  }
  emboss(path,.116,.836);
  emboss([[.112,.29],[.244,.178],[.389,.223],[.358,.449]],.088,.911);
  pebble(m,-.269*w,z+.099,.14,.102,y+.229,.188,tint(color,1.066),8);
  pebble(m,-.258*w,z+.192,.053,.039,y+.323,.058,tint(color,.57),6);
  for(const a of [-1,1]){
    const x=.412*a*w;
    emboss([[a*.38,.581],[a*.457,.559],[a*.427,.406]],.076,.975);
    pebble(m,x,z+.069,.081,.054,y+.051,.083,tint(color,.92),5);
  }
}

function memorial(m,kind) {
  const main=kind===0,s=[1,.887,.71][kind];
  const c=[0xc6bdae,0xb9ad9c,0xbbad95][kind];
  const end=[3.92,3.062,1.973][kind],w=1.05*s,d=.43*s;
  tortoise(m,s,tint(c,.878),kind===2);
  if(m.near){
    slab(m,0,0,1.447*s,.831*s,.86*s,1.028*s,tint(c,.918),stone);
    slab(m,0,0,1.272*s,.633*s,1.028*s,1.16*s,c,lotus);
  }
  slab(m,0,0,w,d,(m.near?1.16:.86)*s,end,0xd2cdc7,lime);
  if(m.near)for(const a of sides)front(m,0,a*(d*.5+.026),w-.091,1.16*s+.081,end-1.16*s-.162,0xddd8d4,writing);
  if(!main){
    cloud(m,0,0,end-.024,1.692*s,.996*s,s,tint(c,1.044));
    m.rect(0,0,w+.12,d+.11,end+.996*s,1.12*s);
    return;
  }
  slab(m,0,0,1.49,.834,3.92,4.712,c,stone);
  if(m.near){
    slab(m,0,0,1.425,.73,3.843,3.951,tint(c,.914),lotus);
    for(const a of seq(4)){
      m.frame(0,0,a*PI/2,()=>dragonFrieze(m,a%2?.77:1.462,a%2?.747:.418,3.938,c));
    }
    turned(m,0,0,[[4.711,.492],[4.796,.53,.848],[4.968,.392,1.026,lotus],
      [5.018,.196,.96],[5.058,.228],[5.188,.265,.968],[5.31,.159],[5.41,.059]],c,12);
    for(const a of sides)pebble(m,.305*a,0,.164,.151,5.037,.205,c);
  }else m.ring(0,0,.519,.471,4.704,.164,.145,5.41,tint(c,.813),6);
  m.rect(0,0,w,d,5.41,1.16);
}

function bell(m,s,c) {
  slab(m,0,0,1.818*s,1.788*s,-.156,.193*s,tint(c,.982),stone);
  m.rect(0,0,1.804*s,1.764*s,2.918*s);
  if(!m.near){
    m.ring(0,0,.78*s,.78*s,.188*s,.656*s,.656*s,2.02*s,tint(c,.871),7,c);
    m.ring(0,0,.664*s,.664*s,1.964*s,.11*s,.11*s,2.92*s,tint(c,.91),7,c);
    return;
  }
  turned(m,0,0,[[.191,.711],[.266,.755,.87],[.323,.805,.947],[.398,.805,.88,lotus],
    [.425,.766,.72],[.752,.785,.804],[1.262,.764,.907],[1.592,.711,.958],
    [1.883,.583],[1.991,.497],[2.043,.55,.756],[2.111,.534,1.052],[2.236,.39,1.022,lotus],
    [2.44,.272,1.021],[2.491,.295,.93],[2.53,.192,.818],[2.631,.232],
    [2.776,.171,1.119],[2.918,.078,1.012]],c,16,1,s);
}

function octagonal(m,s,c,style) {
  const base=.117*s;
  slab(m,0,0,s*1.635,s*1.682,-.179,base,c,stone);
  m.rect(0,0,1.631*s,1.664*s,3.996*s);
  if(!m.near){
    const r=style%2?.637:.595;
    turned(m,0,0,[[.113,.721],[1.689,.48,.84],[2.429,r,.97],[2.571,.782],
      [3.22,.296],[3.969,.104]],tint(c,.89),7,1,s);
    return;
  }
  const lower=tint(c,style%2?.844:.789);
  turned(m,0,0,[[.11,.734],[.247,.761,.835],[.34,.697,.944],[.593,.657,.92,lotus],
    [.684,.608],[.729,.478,1.045],[1.199,.478,.976],[1.235,.622,.779],[1.371,.707,.918,lotus],
    [1.612,.723,1.008,lotus],[1.673,.683,.974],[1.716,.421,.922]],lower,8,1,s);
  const r=style%2?.638:.608;
  turned(m,0,0,[[1.701,r*.736],[1.809,r*.921,.883],[2.084,r],
    [2.329,r*.927],[2.513,r*.787,1.034]],tint(c,1.08),14,1,s);
  // Each roof corner and end ridge is cut into the stone. The radially
  // corrugated lip is higher at the ribs than it is between them.
  const path=[[2.447,.465],[2.512,.825],[2.601,.858],[2.729,.647],[3.034,.418],[3.151,.324]];
  const point=(a,[h,r],hip)=>[r*s*cos(a),(h+(hip?.042:0))*s,r*s*sin(a)];
  for(let j=0;j<8;j++){
    const t=TAU*(j+.5)/8;
    for(const sign of sides){
      const corner=t+sign*PI/8;
      for(let i=1;i<path.length;i++){
        const a=path[i-1],b=path[i];
        quad(m,point(t,a),point(corner,a,true),point(corner,b,true),point(t,b),
          tint(c,[0,.674,.861,1.035,.957,1.067][i]),stone);
        if(sign>0&&i>2)m.beam(point(corner,a,true),point(corner,b,true),s*.067,tint(c,1.035),5);
      }
    }
  }
  const cap=[[3.066,.342],[3.171,.352,.893]];
  for(let j=0;j<4;j++){
    const y=3.187+j*.164,r=.288-.035*j;
    cap.push([y,r*.84,.811],[y+.049,r,.992],[y+.138,r*.929,1.035]);
  }
  cap.push([3.909,.121,1.027],[3.996,.056,.983]);
  turned(m,0,0,cap,tint(c,.912),8,1,s);
}

function yardMarker(m,tablet) {
  if(tablet){
    slab(m,0,0,1.84,.851,-.22,.444,0xcdbda6,stone);
    slab(m,0,0,1.524,.536,.409,1.732,0xdfd4c4,stone);
    front(m,0,.308,1.289,.655,.968,0xf8f3ea,relicTitle);
    m.rect(0,0,1.844,.849,1.732);
  }else{
    slab(m,0,0,1.564,.121,.834,1.782,0x886b47);
    front(m,0,.085,1.472,.88,.84,0xf8f2e8,schoolTitle);
    for(const a of sides)m.box(.548*a,0,.083,.083,-.36,.889,0x646753);
    m.rect(0,0,1.524,.122,1.782);
  }
}

export function paekhwaStupas(m) {
  m.tread(0,0,20.42,28.43,.054);
  slab(m,0,0,20.42,28.43,-.39,.041,0x695536,lime,0x9cb764,turf);
  if(m.near)for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++){
    const x=i*2.916,z=j*3.157,pt=(u,v)=>[x+u*1.458,.062,z+v*1.5785];
    const c=tint(0xb2d99c,.962+.062*noise(i+7*j));
    quad(m,pt(-1,1),pt(1,1),pt(1,-1),pt(-1,-1),c,turf);
  }
  for(const [x,z,k,a] of [[.084,-2.68,0,-1.36],[-4.256,2.544,1,-1.591],[2.655,-8.433,2,-.243]])
    m.frame(x,z,a,()=>memorial(m,k));
  for(const [x,z,s,c] of [[-3.813,8.312,.978,0xafa192],[-4.087,5.592,.911,0xc1b7ac]])
    m.frame(x,z,-.022,()=>bell(m,s,c));
  for(const [i,[x,z,s,c]] of [
    [4.819,3.574,.921,0xd8cfc1],[4.488,.853,.989,0xb8ada0],
    [-4.18,-5.79,.919,0xd4c8ba],[-3.515,-8.564,.824,0xbeb296],[-.569,-9.541,.779,0xd1c3af],
  ].entries())m.frame(x,z,-.047+i*.026,()=>octagonal(m,s,c,i));
  wood(m,[[-8.318,-6.21,0,10.85,1],[-7.22,1.65,0,8.47],[-9.03,9.3,0,11.3,1],
    [-5.481,-12.53,0,9.4,1],[.944,-12.204,0,12.958,1],[5.91,-11.65,0,10.77],
    [8.317,-4.526,0,12.93,1],[8.803,2.654,0,11.4,1],[8.327,8.31,0,8.882],
    [-6.35,12.553,0,7.427],[-8.457,-11.902,0,8.542]]);
  if(!m.near)return;
  m.frame(8.829,11.049,.799,()=>yardMarker(m,true));
  for(let i=0;i<11;i++){
    shrub(m,(i%2?1:-1)*(8.4+noise(i)*.82),-11+2*i,.049,.746+.422*noise(35+i),i);
    shrub(m,-8.354+i*1.585,-12.685+noise(63+i)*.515,.03,.872+.283*noise(i+67),i+53);
  }
  // The two deep, continuous beds are outside the walking loop. Leave
  // a break between them at the stream-side approach to the clearing.
  for(const a of sides)m.rect(9.132*a,-1.98,4.83,23.814,1.658);
  m.rect(0,-13.279,22.946,4.614,1.719);
  for(let i=0;i<21;i++){
    const x=i<7?-9.55:i<14?9.63:2.846*(i-17);
    const z=i<14?-11+(i%7)*3.096:-13.37;
    const r=1.42+.4*noise(i*6);
    leaves(m,x,.686,z,r,1.44+.54*noise(61+i),i,0x375637);
    leaves(m,x-.536,1.462,z+.448,r*.856,1.176+.354*noise(55+i),11+i,0x496d44);
  }
  // The field photographs show narrow, widely spaced edging stones. Keep
  // them flush with the grass so the bases can be viewed on all sides.
  for(const [x,z,n]of [[-2.664,3.551,17],[3.009,.201,14],[-5.669,-8.933,8]]){
    for(let i=0;i<n;i++){
      const a=x+noise(i+119)*.033,b=z+.427*i;
      slab(m,a,b,.291,.39,.021,.09,tint(rock,1+.133*noise(i+2)),stone);
      if(i%4===1)fern(m,a-.201,b,.057,.212,17+i);
    }
  }
  // A run of worn stones at the woodland turn leads
  // to the roadside. The grade falls ~0.9 m from here to the mapped trail.
  m.frame(17.66,17.4,-1.252,()=>{
    for(let i=0;i<10;i++){
      const y=.078-.058*max(0,i-1),w=1.62+.125*noise(17+i),z=i*.728;
      terrace(m,0,z,w,.674,y-.316,y,tint(rock,.932+.087*noise(i+41)),0xa09075,stone);
      for(const a of sides)fern(m,a*1.007,z,y-.039,.299,i+4+a);
    }
  });
  for(let i=0;i<34;i++){
    const x=noise(i+14)*1.915+(i%2?7.715:-7.715);
    fern(m,x,11.971*sin(i*2.488),.056,.229+.047*noise(i+25),i);
  }
}

// Each hall is drawn from the post centres out. Gabled ritual buildings
// have deep bargeboards. The open lecture hall and Kanggye hall have hips.
function roof(m,width,depth,y,rise,type) {
  const hip=type==='magistrate'||type==='lecture';
  const court=type==='magistrate',small=type==='wing';
  const W=width/2,D=depth/2,drop=hip?.421:.372;
  const turn=hip?(court?.85:.682):small?.336:.446;
  const joint=.573,rake=hip?D*.548:0;
  const levels=m.near?[0,.148,.351,joint,.797,1]:[0,.265,joint,1];
  function frontTile(u,t,s){
    const lift=abs(u)**4;
    const w=W-rake*(1-(1-min(1,t/joint))**1.25);
    return [w*u,y+rise*(.354*t+.646*t*t)+turn*lift*(1-.523*t),
      s*(1-t)*(D+lift*(hip?.18:.051)*(1-t))];
  }
  function hipTile(u,t,s){
    const [x,h,z]=frontTile(s,t,1);
    const dip=(1-u*u)*(1-t/joint)**2;
    return [x-s*.147*dip,h-turn*.831*dip,u*z];
  }
  function plane(curve,rows,count,principal) {
    const strip=t=>seq(count+1).map(i=>curve(2*i/count-1,t));
    let a=strip(0);
    const edge=a;
    const [underW,underD]=court?[11.594,5.517]:hip?[8.357,3.47]:small?[3.886,2.97]:[6.14,4.13];
    const inside=p=>[p[0]*underW/W,y-.766+(p[1]-y)*.299,p[2]*underD/D];
    const seat=p=>[p[0]*.884,y-1.026,p[2]*.847];
    for(let j=1;j<rows.length;j++){
      const b=strip(rows[j]);
      for(let i=0;i<count;i++){
        quad(m,a[i],a[i+1],b[i+1],b[i],tint(0xdadce1,1+.046*noise(j*46+i)),tiles);
      }
      a=b;
    }
    for(let i=0;i<count;i++){
      const p=edge[i],q=edge[i+1],u=at(p,p[1]-.13),v=at(q,q[1]-.13);
      m.face(p,q,v,u,0x373637);
      if(!m.near)continue;
      const e=at(p,p[1]-drop),f=at(q,q[1]-drop);
      quad(m,u,v,f,e,0xf3d6bf,paint);
      quad(m,e,f,inside(q),inside(p),court?0x65a786:0xb38a6e,peony);
      const inner=inside(p),end=inside(q);
      quad(m,inner,end,seat(end),seat(inner),court?0xf9dba1:0xc98758,paint);
    }
    if(!m.near)return;
    for(let i=0;i<count*5;i++){
      const u=2*(i+.523)/(count*5)-1;
      const p=curve(u,0),q=curve(u,.167);
      const dx=q[0]-p[0],dz=q[2]-p[2],k=.059/Math.hypot(dx,dz);
      const side=(v,t,h)=>[v[0]+t*k*dz,v[1]+h,v[2]-t*k*dx];
      // Cylindrical cover tiles cast a narrow shadow down the curved plane.
      if(principal||i%2===0){
        let prev;
        for(const t of rows){
          const e=curve(u,t),l=side(e,-1,.026),h=at(e,e[1]+.098),r=side(e,1,.026);
          if(prev){
            m.face(prev[0],prev[1],h,l,0x686a6c);
            m.face(prev[1],prev[2],r,h,0x414345);
          }else{
            const end=at(e,e[1]-.054);
            m.tri(l,h,end,0xb6ae98);m.tri(h,r,end,0x8b897c);
          }
          prev=[l,h,r];
        }
      }
      if(!principal&&i%2)continue;
      const post=inside(p),head=at(p,p[1]-drop+.04);
      const sh=at(post,post[1]-.086);
      m.beam(head,sh,.14,court?0x256f5b:0x7c4439);
      const bottom=side(head,0,-.092);
      quad(m,side(sh,-1,-.088),side(sh,1,-.088),side(bottom,1,0),side(bottom,-1,0),0xffd8c4,peony);
      const mask=side(head,0,.026);
      mask[0]-=dx*k*.558;mask[2]-=dz*k*.558;
      quad(m,side(mask,-1.3,-.095),side(mask,1.3,-.095),side(mask,1.3,.071),side(mask,-1.3,.071),0xffccaf,paint);
    }
  }
  const count=m.near?max(5,round(width/1.63)):(small?3:6);
  for(const sign of sides){
    plane((u,t)=>frontTile(u,t,sign),levels,count,sign===1);
    if(hip)plane((v,t)=>hipTile(v,t,sign),levels.filter(t=>t<=joint),m.near?round(depth/1.61):3,false);
    const start=hip?joint:0,point=(s,t)=>frontTile(sign,t,s);
    const peak=point(1,1),edge=point(1,start);
    const base=hip?edge[1]-.16:y-1.047;
    const origin=[peak[0],base,0];
    const faceColor=hip?(court?0x863f2b:0x784431):0x716052;
    for(const end of sides){
      const p=point(end,start),b=at(p,base);
      m.tri(b,p,origin,faceColor,cell,lime);
      let prev=p;
      for(const t of levels.filter(a=>a>start)){
        const q=point(end,t);
        m.tri(prev,q,origin,tint(faceColor,.924+.06*noise(11*t)),cell,lime);
        if(m.near){
          m.beam(at(prev,prev[1]-.111),at(q,q[1]-.111),.214,hip?0xede0c4:0x493c30);
          m.beam(at(prev,prev[1]+.097),at(q,q[1]+.097),.218,0x737573);
        }
        prev=q;
      }
      if(hip&&m.near){
        let old=null;
        for(const t of levels.filter(a=>a<=joint)){
          const v=point(end,t),u=at(v,v[1]+.122);
          if(old)m.beam(old,u,.245,0x7d7b73,6);
          old=u;
        }
      }
    }
    if(m.near){
      const u=[peak[0]+sign*.063,base,edge[2]],v=[u[0],base,-edge[2]];
      m.beam(u,v,.20,hip?0x833d2d:0x50382e);
      m.beam([u[0],base,0],[u[0],peak[1]-.169,0],.176,hip?0xab573b:0x775439);
      // Individual gable boards stop at the bending top chord.
      for(const s of sides)for(let i=1;i<(hip?6:9);i++){
        const a=i/(hip?6:9),b=point(s,start+(1-start)*a);
        m.beam([u[0],base,b[2]],[u[0],b[1]-.174,b[2]],.069,tint(faceColor,.724));
      }
    }
  }
  const n=m.near?10:4;
  for(let i=0;i<n;i++){
    const a=frontTile(2*i/n-1,1,1),b=frontTile(2*(i+1)/n-1,1,1);
    m.beam(at(a,a[1]+.126),at(b,b[1]+.126),.285,0x86857d);
    if(m.near)m.beam(at(a,a[1]+.295),at(b,b[1]+.295),.114,0x9f9988);
  }
  if(m.near)for(const s of sides){
    const p=frontTile(s,1,1);
    turned(m,p[0],0,[[.11,.213],[.28,.186,.926],[.368,.209,1.045],[.576,.107]],0x737470,7,.788,1,p[1]);
  }
}

function paintedBeam(m,x,z,w,d,y,h,c=0x874233,skin=paint) {
  m.box(x,z,w,d,y,y+h,c);
  if(m.near)for(const s of sides)front(m,x,z+s*(d*.5+.024),w,y,h,0xf8e8ce,skin);
}

// Two orders of projecting bracket arms. Each visible post is seated on a
// separate stone foot and carries its own carved block of painted timber.
function column(m,x,z,foot,head,r,rich,open) {
  if(!m.near){
    m.box(x,z,1.79*r,1.79*r,foot,head,vermilion);
    return;
  }
  if(open)m.rect(x,z,r*2.08,r*2.08,head);
  turned(m,x,z,[[foot-.049,1.486*r],[foot+.12,1.458*r],[foot+.213,1.14*r]],rock,8);
  m.ring(x,z,r*1.079,r*1.079,foot+.187,r*.89,r*.89,head,rich?0x9e3e29:0x964733,9,null);
  const a=head-.36;
  m.box(x,z,r*2.24,r*2.24,a,a+.165,0x31594d);
  if(!rich)return;
  m.box(x,z,r*2.45,r*2.45,a+.197,a+.433,0x713329);
  for(let j=0;j<2;j++){
    const u=a+.118+.213*j,d=.566+j*.322,w=.683+j*.384;
    paintedBeam(m,x,z,w,.259,u,.165,0x844331,j?paint:peony);
    m.box(x,z+.319,.229,d,u+.047,u+.254,0x364f46);
    const end=z+.31+d/2;
    m.beam([x,u+.131,end-.133],[x,u+.242,end+.138],.143,0xab633f);
    front(m,x,end+.197,.19,u+.198,.143,0xffdebe,paint);
  }
}

function cornice(m,w,d,y,bays,open=false) {
  const dx=w/bays;
  // A finished, shadowed underside is visible from the open teaching floor.
  m.box(0,0,w+.638,d+.61,y,y+.562,0x52382a);
  if(!m.near)return;
  for(const s of sides){
    m.frame(0,s*d*.5,s<0?PI:0,()=>{
      for(let i=0;i<bays;i++){
        const x=(i-(bays-1)/2)*dx;
        paintedBeam(m,x,.47,dx,.289,y+.079,.262,0x7b4034);
        paintedBeam(m,x,.875,dx,.338,y+.371,.151,0x3b5d4d,peony);
      }
    });
  }
  if(!open)return;
  for(let i=0;i<bays;i++){
    const x=(i-(bays-1)/2)*dx;
    for(const s of sides){
      const p=[x-dx*.5,y-.032,.02*s],q=[x+dx*.5,y-.032,.02*s];
      quad(m,p,q,[q[0],q[1],s*d*.5],[p[0],p[1],s*d*.5],0xb6956b,peony);
    }
    if(i)m.box(x-dx*.5,0,.282,d+1.246,y-.335,y+.037,0x345747);
  }
}

function screenBay(m,x,z,w,y,h,n) {
  const dx=w/n;
  for(let i=0;i<n;i++){
    const u=x+(i-.5*(n-1))*dx;
    front(m,u,z+.046,dx-.018,y,h,0xe5e8ea,paper);
    if(!m.near)continue;
    m.box(u-dx/2,z+.069,.057,.08,y-.05,y+h+.05,0x857465);
    for(const t of [.043,.267,.884,.96])m.box(u,z+.078,dx-.01,.061,y+t*h-.029,y+t*h+.033,0x9aa094);
    if(n===4){
      for(let j=-1;j<2;j++){
        const rib=u+j*.235*dx;
        front(m,rib,z+.128,.032,y+.286*h,.587*h,0xa1a99c);
      }
    }
    m.box(u+dx*.382,z+.127,.041,.038,y+.608,y+.825,0x4b3c29);
  }
  if(m.near)m.box(x+w/2,z+.069,.057,.08,y-.05,y+h+.05,0x857465);
}

function shrine(m,small) {
  const w=small?6.71:11.15,d=small?4.62:7.1,n=small?2:3;
  const y=1.46,top=small?4.158:4.556;
  const r=small?.144:.178,dx=w/n,z=d/2;
  const W=small?10.025:14.17,D=small?7.585:9.47;
  const rise=small?1.854:2.163;
  slab(m,0,0,w+.671,d+.626,y-.13,y+.336,0xd6ab70);
  slab(m,0,0,w,d,y+.314,top+.294,0xf1e7d4);
  m.rect(0,0,w+.378,d+.322,top+rise+.811);
  for(const a of sides){
    if(m.near){
      for(const t of [y+.357,top-.744,top-.223])m.box(0,a*z,w,.115,t,t+.118,0x91472e);
      for(const t of [y+.361,top-.771,top-.262])m.box(a*w/2,0,.123,d,t,t+.126,0x84402e);
      m.box(a*w/2,0,r*1.713,r*1.713,y+.12,top,0x7e3927);
    }
    m.frame(0,z*a,a<0?PI:0,()=>{
      for(let i=0;i<=n;i++){
        const x=i*dx-w*.5;
        if(m.near)column(m,x,0,y+.054,top,r,a>0,false);
        if(i===n||a<0)continue;
        screenBay(m,x+dx/2,0,dx*(small?.484:.731),y+.459,top-y-1.073,small?2:4);
        if(m.near){
          paintedBeam(m,x+dx/2,.07,dx-.174,.177,top-.514,.164,0x4d6254,peony);
          for(let j=0;j<2;j++){
            const hook=x+dx*(.321+j*.355);
            m.beam([hook,top-.402,.197],[hook,top-.578,.237],.041,0x493621);
          }
        }
      }
    });
  }
  cornice(m,w,d,top,n);
  roof(m,W,D,top+.971,rise,small?'wing':'sanctum');
}

function lectureHall(m) {
  const w=15.4,d=5.6,dx=w/5,z=d/2,top=3.327;
  // Open on all sides. The painted beams can be seen from below the
  // retaining bank, and between them one sees the Daesong Hall terrace.
  terrace(m,0,0,16.13,6.26,-.009,.236,0xb8855b,0x916443);
  for(const s of sides)m.frame(0,z*s,s<0?PI:0,()=>{
    for(let i=0;i<6;i++)column(m,(i-2.5)*dx,0,.233,top,.173,true,true);
  });
  for(const s of sides)m.frame(s*w/2,0,-s*PI/2,()=>{
    column(m,0,0,.233,top,.159,true,true);
    if(m.near)paintedBeam(m,0,0,d,.26,top-.307,.23,0x813f2b);
  });
  cornice(m,w,d,top,5,true);
  roof(m,19.45,10.45,top+1.025,2.091,'lecture');
  if(!m.near)return;
  for(let i=0;i<5;i++)for(let j=0;j<8;j++){
    const x=(i-2)*dx,v=(j-3.5)*d/8;
    const p=(u,t)=>[x+u*(dx/2-.014),.259,v+t*(d/16-.014)];
    quad(m,p(-1,1),p(1,1),p(1,-1),p(-1,-1),tint(0xcd996a,1+.079*noise(j+8*i)),lime);
  }
  // A narrow timber sill lines the downhill edge. Enter through either
  // gable or from the level court behind it.
  m.rect(0,2.865,15.611,.173,.827);
  m.box(0,2.865,15.579,.157,.267,.406,0x793c2e);
  m.box(0,2.865,15.579,.13,.736,.827,0x8b4937);
  for(let i=0;i<15;i++)m.box((i-7)*w/15,2.865,.105,.114,.395,.753,0x98573b);
}

function retaining(m,x,z,w,d,low,high,ground) {
  terrace(m,x,z,w,d,low,high,ground,0x898373);
  if(!m.near)return;
  for(let i=0;i<4;i++){
    const width=i%2?d:w,depth=i%2?w:d;
    m.frame(x,z,i*PI/2,()=>{
      const n=round(width/3.269),count=max(1,round((high-low)/1.397));
      const step=width/n,vertical=(high-low)/count;
      for(let j=0;j<n;j++){
        const a=-width/2+step*(j+.5);
        for(let k=0;k<count;k++){
          front(m,a,depth/2+.023,step,low+k*vertical,vertical,tint(0xf8f1e7,.959+.063*noise(i+j+k)),courses);
        }
        m.box(a,depth/2-.029,step-.047,.219,high-.147,high+.022,tint(rock,.982+.078*noise(i*j)));
      }
    });
  }
}

function wall(m,x,z,w,angle,base) {
  m.frame(x,z,angle,()=>{
    const y=base+1.778;
    slab(m,0,0,w,.351,base-.292,y,0xc9ab7a);
    m.rect(0,0,w,.358,y+.252);
    m.box(0,0,w+.068,.651,y,y+.138,0x4f4d47);
    if(!m.near)return;
    const count=round(w/1.934);
    for(const sign of sides)for(let j=0;j<count;j++){
      const p=-w*.5+j*w/count,q=p+w/count;
      quad(m,[p,y+.138,.319*sign],[q,y+.138,.319*sign],[q,y+.324,0],[p,y+.324,0],0xe7d9d3,tiles);
      front(m,(p+q)/2,.203*sign,q-p,base,.389,0xf1e6d9,courses);
    }
  });
}

export function changsongSchool(m) {
  // The present-day school lies on a south-facing slope above Changsong.
  // Separate flights connect the hillside, open classroom and shrine.
  retaining(m,-1.45,9.84,40.32,27.26,-2.796,.044,0xe2c193);
  retaining(m,-1.45,-14.251,40.32,20.922,-2.282,1.46,0xdaba8f);
  stairs(m,9.323,23.47,3.164,5.805,.044,-2.263,13,0xc3bba9);
  stairs(m,-1.465,-3.79,2.748,3.04,1.46,.044,7,rock);
  m.frame(-1.465,-15.725,0,()=>shrine(m,false));
  m.frame(11.786,-10.823,PI/2+.025,()=>shrine(m,true));
  m.frame(-14.711,-11.18,-PI/2+.051,()=>shrine(m,true));
  m.frame(-3.45,19.09,.026,()=>lectureHall(m));
  wall(m,18.285,4.071,31.31,PI/2,.05);
  wall(m,-21.015,5.47,30.19,PI/2,.05);
  wood(m,[[16.4,16.442,.044,7.4,1],[14.423,6.94,.044,6.612],
    [10.908,-20.24,1.46,9.784,1],[-15.229,-20.663,1.46,10.641,1],
    [-11.614,-2.13,.044,7.531],[-17.422,8.537,.044,9.623],
    [-16.42,27.62,-2.322,7.514,1],[-13.876,33.815,-2.596,5.617],
    [14.199,35.032,-2.395,7.72]]);
  if(!m.near)return;
  // Adapt the steepest part of the approach below the forecourt to the
  // measured game grade. The hiking steps are a playable interpretation.
  for(let i=0;i<42;i++){
    const z=49.974+i*.256;
    const y=-4.065-.1945*min(i,32)-.159*max(0,min(i-32,6))-.127*max(0,i-38)-(i===41?.061:0);
    terrace(m,i===41?15.152:15.263,z+.128,i===41?1.31:1.782,.256,y-.673,y,tint(0xc8b18c,.94+.086*noise(i+57)),0x968370,stone);
    const reach=i===41?1.291:1.759;
    const centre=i===41?15.152:15.263;
    // Individual weathered noses keep shallow risers visible from below.
    m.box(centre,z+.251,reach,.062,y-.047,y+.008,tint(0xbeab91,.925+.115*noise(i+33)));
    const gap=centre+.178*noise(i+18);
    front(m,gap,z+.28,.026,y-.187,.148,0x423724);
    if(!(i%3))for(const a of sides){
      const x=15.263+a*1.082;
      fern(m,x,z,y-.223,.341,i+3+a);
    }
  }
  // Only the bases of the former three-bay inner gate remain.
  for(const a of sides)for(let i=0;i<4;i++){
    const x=-1.465+(i-1.5)*2.635,z=7.4+a*1.237;
    turned(m,x,z,[[.02,.32],[.158,.306,.842],[.211,.232]],tint(rock,.944+.114*noise(i+a)),8);
  }
  m.frame(-9.42,-1.377,-.362,()=>yardMarker(m,false));
  for(const a of sides){
    for(let j=0;j<9;j++){
      const x=-1.45+a*(18.237+.427*noise(j)),z=-2.091+j*2.78;
      const r=.565+.24*noise(j+66);
      shrub(m,x,z,.036,r,61+j+a);
      m.rect(x,z,2.22*r,1.964*r,1.263);
    }
    for(let j=0;j<12;j++){
      const x=-1.465+a*(1.982+j*1.416),z=-3.453;
      pebble(m,x,z,.409,.223,.033,.186,tint(rock,1+.154*noise(j+a)),6);
      fern(m,x+.296,z+.42,.05,.255,j+5+a);
    }
  }
  for(let i=0;i<18;i++){
    const x=9.322+.161*max(i-7,0),z=29.834+i*.57;
    const w=1.913+.226*noise(66+i);
    terrace(m,x,z,w,.508,-2.587,-2.263,tint(0xcebd99,.97+.083*noise(i+92)),rock,stone);
    if(i%2)fern(m,x+1.217,z,-2.346,.259,13+i);
  }
  for(let i=0;i<11;i++){
    const x=-19.332+2.324*i,z=24.047+.331*noise(i+73);
    shrub(m,x,z,-2.378,.706+.244*noise(i-44),i+7);
    fern(m,x+1.173,z+.638,-2.291,.548,i+46);
  }
}

// The magistrate's hall has an even eight bays rather than a centre bay.
// A wraparound timber walk and two parallel timber stairs serve the front.
const pier=.402,deck=1.158,gatePitch=21.8/8,postTop=4.725;
function balcony(m,x,z,w) {
  const low=deck+.03,high=deck+.798;
  m.rect(x,z,w,.176,high);
  m.box(x,z,w,.118,low,low+.241,0x773229);
  m.box(x,z,w,.105,low+.42,low+.501,0x97442d);
  m.beam([x-w/2,high,z],[x+w/2,high,z],.115,0x953c2b,6);
  const count=round(w/.609);
  for(let i=0;i<=count;i++){
    const a=x+w*(i/count-.5),c=tint(0x943d2b,1+.088*noise(i+x));
    // Pinched lower neck and curved arms beneath the round handrail.
    const contour=[[-.093,-.091],[.091,-.091],[.104,.103],[.051,.208],
      [.079,.298],[.073,.477],[.037,.603],[.072,.732],[-.087,.731],
      [-.082,.562],[-.069,.336],[-.083,.192],[-.091,.101]];
    const anchor=(k,side)=>{
      const [u,v]=contour[k%contour.length];
      return [a+side*.06,low+v,z+u+.03];
    };
    for(const s of sides){
      for(let j=0;j<contour.length;j++){
        const p=anchor(j,s),q=anchor(j+1,s);
        m.tri(p,q,[a+s*.06,low+.287,z+.021],tint(c,.91));
        if(s>0)m.face(p,q,anchor(j+1,-1),anchor(j,-1),c);
      }
    }
    for(const s of sides)m.beam([a,high-.169,z],[a+s*.134,high-.069,z+.036],.103,tint(c,1.093));
  }
}

function timberSteps(m,x,z) {
  const w=1.826,n=4,d=.361;
  for(let i=0;i<n;i++){
    const a=z+i*d,y=deck-(deck-pier)*(i+1)/n;
    m.tread(x,a+d/2,w,d,y);
    m.box(x,a+d/2,w,d,y-.089,y,tint(0x9a432e,1+.07*noise(i+21)));
    if(i)m.box(x,a+.032,w,.089,y-.039,y+.121,0x6a3025);
  }
  for(const s of sides){
    const pos=x+s*(w/2+.043);
    m.beam([pos,deck+.066,z],[pos,pier+.017,z+d*n],.095,0x783829);
    for(let j=0;j<2;j++){
      const t=j*.5+.25;
      m.rect(pos,z+n*d*t,.104,n*d/2,deck+.16-(t-.25)*(deck-pier));
    }
  }
}

function jadeDoors(m,w,d,n,side) {
  const dx=w/n;
  const y=deck+.193,top=postTop-.519;
  for(let i=0;i<n;i++){
    const x=(i+.5)*dx-w/2,z=d/2;
    const gap=side?.422:.328;
    const width=dx-gap;
    const count=side?3:4;
    for(let j=0;j<count;j++){
      const u=x+(j-.5*(count-1))*width/count;
      front(m,u,z+.037,width/count-.057,y,top-y-.721,0xe0ede8,lattice);
      if(m.near){
        m.box(u,z+.051,width/count-.058,.083,y-.164,y+.051,0x245947);
        m.box(u,z+.055,width/count-.058,.082,top-.791,top-.679,0x215e50);
        front(m,u,z+.107,width/count-.177,y-.126,.135,0xcdb797,paint);
        m.box(u-width/count*.5,z+.065,.07,.09,y-.16,top-.695,0x28604e);
      }
    }
    if(!m.near)continue;
    m.box(x+width/2,z+.065,.063,.089,y-.148,top-.691,0x265b4a);
    m.box(x,z+.067,width+.178,.143,top-.702,top-.568,0x723223);
    front(m,x,z+.041,width,top-.561,.424,0xc4d4c7,lattice);
    const bars=14;
    for(let j=0;j<bars;j++)for(const s of sides){
      const u=x-width*.5+(j+.5)*width/bars;
      // Crossed timber bars on the transom above the tall green shutters.
      m.beam([u-.107*s,top-.564,z+.079],[u+.107*s,top-.138,z+.079],.033,0x245744);
    }
    m.box(x,z+.044,width+.145,.143,top-.111,top+.056,0x85402f);
  }
}

function wingedDragon(m) {
  // The corner ornament projects out from the second bracket, beneath the
  // soffit. Its shape and markings were modelled from an oblique photograph.
  const h=postTop-.038;
  const profile=[[.099,.258,.296],[.328,.284,.268],[.512,.171,.222],[.652,.123,.218],
    [.786,.092,.179],[.877,.131,.229],[1.028,.211,.275],[1.137,.177,.197],[1.232,.174,.144]];
  function ring(j,t){
    const [z,r,u]=profile[j],a=t*TAU/8;
    return [r*cos(a),h+u+r*.803*sin(a),z];
  }
  for(let j=1;j<profile.length;j++)for(let k=0;k<8;k++){
    const tint=[0x387b5d,0xeacc96,0xa55432,0xc69144,0x9e4a36,0xdba352,0x7c9c61,0x458976][j-1];
    m.face(ring(j-1,k),ring(j-1,k+1),ring(j,k+1),ring(j,k),tint);
    if(j===profile.length-1)m.tri(ring(j,k),ring(j,k+1),[0,h+.153,1.306],0x538467);
  }
  for(const a of sides){
    // The low viewpoint exposes the underside. Give the jaw its own red
    // beard, ivory teeth, a curling whisker and the trailing cloud cutout.
    const curve=(pts,w,c)=>{
      const p=([x,y,z])=>[x*a,h+y,z];
      for(let i=1;i<pts.length;i++)m.beam(p(pts[i-1]),p(pts[i]),w,tint(c,1+.078*noise(i)));
    };
    curve([[.073,.086,1.091],[.052,.021,.961],[.086,-.037,.778],
      [.168,.052,.674],[.212,.089,.784]],.104,0xad4836);
    curve([[.087,.165,1.235],[.135,.061,1.334],[.215,.033,1.346],
      [.274,.079,1.285],[.322,.156,1.193]],.042,0xe9ae54);
    curve([[.126,.199,1.138],[.243,.153,1.19],[.33,.209,1.122],
      [.352,.28,1.048],[.26,.275,.92]],.045,0x9f3730);
    curve([[.151,.045,.627],[.217,.078,.486],[.3,.023,.366],
      [.306,-.082,.232],[.241,-.145,.227],[.187,-.084,.291]],.102,0xc58155);
    curve([[.137,.095,.596],[.217,.149,.47],[.314,.105,.345],
      [.354,-.061,.216],[.318,-.126,.161]],.047,0x568675);
    curve([[.145,.361,.883],[.287,.429,.801],[.309,.554,.711]],.076,0xc77843);
    m.ring(.102*a,1.209,.029,.03,h-.065,.048,.047,h+.106,0xead4a2,4);
    m.ring(.088*a,1.162,.039,.031,h+.063,.037,.043,h+.106,0xeee4c6,5);
    const horn=[[.12,.368,.86],[.112,.471,.704],[.193,.604,.655],[.183,.652,.564]];
    for(let i=1;i<horn.length;i++){
      const p=([x,y,z])=>[x*a,h+y,z];
      m.beam(p(horn[i-1]),p(horn[i]),.048,0xe4b457,5);
    }
    m.beam([.081*a,h+.471,.975],[.215*a,h+.334,.933],.056,0x973c28);
    m.ring(a*.178,1.061,.056,.068,h+.323,.048,.048,h+.413,0xebc765,6);
    m.ring(a*.183,1.093,.032,.032,h+.329,.039,.034,h+.388,0x2f211a,5);
    const jaw=[[.153,.12,.89],[.141,.022,1.147],[.093,.071,1.289],[.064,.136,1.33]];
    for(let i=1;i<jaw.length;i++){
      const q=([x,t,z])=>[x*a,h+t,z];
      m.beam(q(jaw[i-1]),q(jaw[i]),.056,0xaa4733);
    }
    m.beam([.08*a,h+.166,1.219],[.139*a,h+.054,1.225],.053,0xead0a5);
    m.beam([.099*a,h+.201,1.241],[.246*a,h+.181,1.196],.047,0xd9ad63);
    for(let i=0;i<3;i++){
      const j=3+i;
      m.beam(ring(j,a<0?4:0),ring(j+1,a<0?4:0),.066,i%2?0xd28b42:0x489067);
    }
  }
}

function magistratesOffice(m){
  const w=21.8,d=9.8,aw=w/2,ad=d/2;
  const insideW=17.863,insideD=6.034;
  terrace(m,0,0,22.426,10.354,deck-.238,deck,0xbb7c58,0x763626);
  slab(m,0,0,insideW,insideD,deck-.036,postTop+.316,0x723123);
  m.rect(0,0,insideW+.161,insideD+.174,postTop+.316);
  for(const sign of sides){
    m.frame(0,0,sign<0?PI:0,()=>{
      jadeDoors(m,insideW,insideD,7,false);
      for(let i=0;i<=8;i++)column(m,(i-4)*gatePitch,ad,pier,postTop,.211,true,true);
    });
    m.frame(0,0,sign*PI/2,()=>{
      jadeDoors(m,insideD,insideW,3,true);
      for(let i=-1;i<=1;i++)column(m,i*(d/4),aw,pier,postTop,.211,true,true);
      if(m.near){
        paintedBeam(m,0,aw+.242,d,.312,postTop-.28,.246,0x813b2e);
        for(let i=-2;i<2;i++)paintedBeam(m,(i+.5)*d*.25,aw+.679,d*.25,.203,
          postTop+.211,.216,0x285543,peony);
      }
    });
  }
  cornice(m,w,d,postTop,8);
  roof(m,28.91,14.81,postTop+1.071,3.48,'magistrate');
  if(!m.near)return;
  for(const a of sides)for(const b of sides){
    m.frame(aw*a,ad*b,Math.atan2(-a,b),()=>{
      m.box(0,.386,.27,1.206,postTop+.121,postTop+.322,0x3d765d);
      wingedDragon(m);
    });
  }
  // Lining boards and transverse beams above the four faces of the walk.
  for(const a of sides){
    for(const [angle,w,z,n]of [[a<0?PI:0,21.93,4.074,8],[a*PI/2,6.02,9.966,3]]){
      m.frame(0,0,angle,()=>{
        for(let i=0;i<n;i++){
          const x=(i-(n-1)/2)*w/n;
          for(let j=0;j<3;j++){
            const q=(u,v)=>[x+u*.5*w/n,postTop-.106,z+(j-1)*.629+v*.308];
            quad(m,q(-1,-1),q(1,-1),q(1,1),q(-1,1),0xbcb0a2,j===1?peony:paint);
          }
          if(i)m.box(x-w/(2*n),z,.228,2.253,postTop-.32,postTop+.078,0x2a5b4d);
        }
      });
    }
  }
  // The two staircases share the intervening front column.
  for(const i of [.5,1.5])timberSteps(m,i*gatePitch,5.178);
  balcony(m,-2*gatePitch,5.096,4*gatePitch-.119);
  balcony(m,3*gatePitch,5.096,2*gatePitch-.119);
  m.frame(0,-5.093,PI,()=>balcony(m,0,0,w+.118));
  for(const a of sides)m.frame(11.05*a,0,-a*PI/2,()=>balcony(m,0,0,d+.403));
  for(const s of sides){
    for(let i=0;i<8;i++){
      const x=(i-3.5)*gatePitch,z=4.085*s;
      m.box(x,z,gatePitch-.05,1.917,deck-.021,deck+.021,tint(0xab6945,1+.08*noise(i+s)));
      for(let j=-2;j<3;j++){
        const v=z+.351*j;
        m.face([x-1.332,deck+.039,v],[x+1.332,deck+.039,v],
          [x+1.332,deck+.039,v+.031],[x-1.332,deck+.039,v+.031],0x78402a);
      }
    }
  }
}

function museumPlaques(m) {
  for(let i=0;i<3;i++){
    const x=1.383*(i-1);
    slab(m,x,0,1.339,.382,-.163,.142,0xd9d6ce);
    slab(m,x,0,1.249,.132,.135,1.218,0xcbc5b9);
    for(const sign of sides)slab(m,x+sign*.577,0,.109,.261,.126,1.232,0xe1ddd6);
    front(m,x,.102,.986,.849,.249,0xebebeb,i===0?courtTitle:writing);
    front(m,x,.104,.956,.317,.445,0xddd9d1,writing);
  }
}

export function kanggyeHall(m) {
  // Respect the alignment of the existing city block. The adjoining
  // residence and the smaller pavilion are not part of this footprint.
  retaining(m,0,0,27.482,13.562,-.422,pier,0xdcbb91);
  stairs(m,2.712,6.781,6.015,.964,pier,0,3,rock);
  magistratesOffice(m);
  wood(m,[[15.571,-11.516,0,11.64,1],[-16.611,-6.716,0,12.386],
    [-16.047,2.461,0,12.145],[13.626,-14.4,0,10.292],[-9.752,-13.062,0,11.018],
    [17.024,4.398,0,11.561],[4.182,-13.946,0,12.021]]);
  if(!m.near)return;
  m.frame(-8.727,8.077,.017,()=>museumPlaques(m));
  for(let i=0;i<17;i++){
    const x=-11.598+1.414*i,z=-10.856+.454*noise(i+31);
    shrub(m,x,z,0,.793+.278*noise(i+12),42+i);
  }
  for(const s of sides){
    for(let j=0;j<4;j++)fern(m,s*(15.813+.764*noise(j+21)),.134+j*1.725,0,.417,j+52);
    // The stone plinth projects from the short sides of the building.
    for(let i=0;i<7;i++){
      const z=(i-3)*1.935;
      slab(m,s*13.732,z,.127,1.876,-.016,.328,tint(0xcab994,1+.081*noise(i+s)),stone);
    }
  }
}
