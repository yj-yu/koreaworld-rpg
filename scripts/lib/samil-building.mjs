// Samil Building after the 2020 restoration. Preserve the long, narrow
// modules of Kim Chung-up's curtain wall and the independent north core.
// https://junglim.com/31-bldg-renovation/
// https://www.vmspace.com/project/project_view.html?base_seq=MzgzMQ%3D%3D
// The renovation interview gives the 900 mm I-section spacing, 3.3 m
// floor pitch and the pair of cornerstones under the entrance.
// https://economychosun.com/site/data/html_dir/2021/06/14/2021061400018.html
import {roofStairs} from './roof-stairs.mjs';
import {splitPalette} from './split-palette.mjs';
import {officeKit} from './teheran-office.mjs';
import {shopfront} from './yeouido-facades.mjs';
import {roofTerraces} from './roof-terraces.mjs';

// The restoration retained the bronze colour of the original glazing.
// https://jasanglass.com/story/view/42
// The colour ramp, reflected skyline and occupied suites are estimates.
function bronzeFacade(cell){
  const mix=(a,b,t)=>a.map((v,i)=>Math.round(v+(b[i]-v)*t));
  const tone=(a,k)=>a.map(v=>Math.min(255,Math.round(v*k)));
  function noise(x,y){
    let n=Math.imul(x+71,374761393)+Math.imul(y+19,668265263);
    n=Math.imul(n^(n>>>13),1274126177);
    return ((n^(n>>>16))>>>0)/4294967296;
  }
  cell('office',0,0,424,411,(u,v,i,j)=>{
    const row=Math.floor(j/11),col=Math.floor(i/10),x=i%10,y=j%11;
    const pane=noise(col,row),suite=noise(Math.floor((col+row%4)/5),row+31);
    // Carry the same reflections across bays. A small offset at each
    // gasket breaks the edges without sliding the light off its floor.
    const a=u+.006*(pane-.5);
    const edge=a<.16?.59:a<.22?.73:a<.38?.46:a<.56?.65:a<.79?.77:.55;
    const light=Math.exp(-(((a-.68)/.18)**2))+.32*Math.exp(-(((a-.17)/.034)**2));
    const sky=mix([107,91,78],[142,144,148],Math.max(0,.68-v));
    let day=mix([44,36,33],sky,.23+.41*(1-v)+.27*light);
    if(v>edge)day=mix(day,[35,32,31],.4+.13*noise(Math.floor(a*23),2));
    day=tone(day,.88+.18*pane);
    const lit=suite>.59 && pane>.075;
    let night=lit?tone(suite>.83?[186,203,210]:[244,197,136],.65+.25*pane):[7,7,9];
    // Partly drawn shades, individual ceiling fixtures and dark desks.
    if(y<1+Math.floor(6*pane**5)){
      day=mix(day,[183,170,150],.16);
      night=tone(night,.39);
    }
    if(lit && y===2 && x>1 && x<8)night=tone(night,1.28);
    if(y>=6 && x>=4 && pane<.51)night=tone(night,.42);
    if(y>=8 || y===0)return [[50,43,40],[3,3,4]];
    if(x===0 || x===9)return [tone(day,.54),tone(night,.13)];
    return [day,night];
  });
}

const ink=0x1c1c1f,web=0x272527,corten=0x453a37,lip=0x60524b;
const frame=0x303135,steel=0x65666a,pewter=0xb3b2ab,brass=0xbea17a;
const datum=7.1,rows=29,pitch=3.3,cap=datum+rows*pitch,roofY=cap+.5;
const slab=[-18.11,21.49,-2.26,19.34],core=[-9.77,5.09,-10.96,.36];
const fix=v=>+v.toFixed(3);

// Each floor has its own transom, recessed liner and rolled edge. The
// continuous steel webs project through the spandrels. On the longer
// faces wrap only the two outer bays of the 42-column office atlas.
function curtain(k,w,bays,start){
  const {surface,end,cap:lid,length:l}=w;
  const bay=l/bays;
  for(let a=0;a<bays;){
    const first=(a+start)%42,n=Math.min(bays-a,42-first);
    surface(a*bay,(a+n)*bay,datum,cap,0,k.uv('office',first/42,(first+n)/42,30/37,1/37));
    a+=n;
  }
  for(let i=0;i<rows;i++){
    const y=datum+i*pitch;
    surface(0,l,y,y+1.02,.017,frame);
    surface(0,l,y+.031,y+.16,.031,ink);
    surface(0,l,y+.92,y+1.07,.036,corten);
    k.detail(()=>lid(0,l,y+1.07,0,.036,lip));
  }
  for(let i=0;i<=bays;i++){
    const a=i*bay;
    const left=Math.max(0,a-.091),right=Math.min(l,a+.091);
    // The dark inner flange masks the glass gasket. Let the web
    // continue back into the reveal even in the standard draw range.
    surface(Math.max(0,a-.133),Math.min(l,a+.133),datum,cap,.052,ink);
    surface(left,left+.024,datum,cap,.226,lip);
    surface(left+.024,right,datum,cap,.226,corten);
    end(left,datum,cap,.185,.226,lip);
    end(right,datum,cap,.226,.185,web);
    end(a-.014,datum,cap,0,.185,ink);
    end(a+.014,datum,cap,.185,0,web);
    lid(left,right,datum,.226,.185,ink);
    k.detail(()=>{
      surface(right,left,datum,cap,.185,ink);
      if(i)end(a-.133,datum,cap,0,.052,web);
      if(i<bays)end(a+.133,datum,cap,.052,0,web);
      lid(a-.014,a+.014,datum,.185,0,ink);
    });
  }
  w.extrusion(0,l,datum-.14,datum+.08,-.04,.253,ink,corten,web);
  w.extrusion(0,l,cap-.14,roofY,-.041,.26,web,lip,ink);
  surface(0,l,cap+.275,cap+.351,.272,steel);
}

function tower(k,deck,h){
  const [l,r,a,b]=slab,[L,R,A,B]=core;
  const plan=[[l,a],[L,a],[L,A],[R,A],[R,a],[r,a],[r,b],[l,b]];
  const walls=k.sides(plan);
  deck.volume(k.rect(...slab),datum,roofY);
  deck.volume(k.rect(...core),datum,h,0);
  deck.proxy(slab,datum,roofY,0x34383e);
  deck.proxy(core,datum,h,0x454448);
  k.roof([[l,a],[L,a],[L,B],[R,B],[R,a],[r,a],[r,b],[l,b]],roofY,0x96938b);
  for(const [edge,bays,start] of [[0,9,19],[4,18,7],[5,24,16],[6,44,41],[7,24,3]]){
    const w=walls[edge];
    curtain(k,w,bays,start);
    deck.edge(w,.07,w.length-.07,roofY,.62);
  }

  // Close all four outside turns. Each flange ends on its own wall.
  // A folded sheet links the two returns above the lobby and at the cap.
  for(const i of [5,6,7,0]){
    const w=walls[(i+7)%8],v=walls[i];
    const left=y=>w.p(w.length,y,.226),right=y=>v.p(0,y,.226);
    const y=datum-.14;
    k.face([left(y),left(roofY),right(roofY),right(y)],web);
    k.face([left(roofY),v.p(0,roofY),right(roofY)],lip);
    k.face([left(y),right(y),v.p(0,y)],ink);
  }

  // The offset lift and stair enclosure was reclad in metal. Blind,
  // jointed panels keep the back of the block distinct from the offices.
  const machine=k.sides(k.rect(...core));
  for(const [i,w] of machine.entries()){
    const {surface,length:d}=w;
    const bottom=i===2?roofY:datum;
    const n=Math.round(d/1.46);
    surface(0,d,bottom,h,0,ink);
    for(let j=0;j<n;j++){
      const p=j*d/n+.022,q=(j+1)*d/n-.022;
      surface(p,q,bottom,h-.11,.028,j%4===1?0x4d4b4a:0x444447);
    }
    if(i!==2){
      for(let j=1;j<=rows;j++){
        const y=datum+j*pitch;
        surface(0,d,y-.041,y+.016,.056,web);
      }
    }
    for(const y of [roofY+1.15,roofY+4.49]){
      const x=i===2?d*.5+.65:.42;
      surface(x,d-.42,y,y+1.88,.072,k.uv('vent'));
      for(let j=0;j<=4;j++){
        const t=x+(d-.42-x)*j/4;
        w.extrusion(t-.055,t+.055,y-.06,y+1.94,.022,.149,frame,steel);
      }
    }
    if(i===2){
      const mid=R+.45;
      w.extrusion(0,mid-1.55,h-.34,h,-.075,.16,web,pewter);
      w.extrusion(mid+1.55,d,h-.34,h,-.075,.16,web,pewter);
    }else w.extrusion(0,d,h-.34,h,-.075,.16,web,pewter);
  }
  k.roof(k.rect(...core),h,0xb4b1a8);
  // A game stair links the lift stop to the lower roof without
  // cutting off the route between the two cooling banks.
  roofStairs({...k,volume:deck.volume},[-.45,B],[0,1],roofY,h,
    {from:6,to:26,clearance:2.7});
  const service=machine[2];
  service.surface(2.08,3.53,roofY,roofY+2.56,.09,ink);
  service.surface(2.16,3.45,roofY+.065,roofY+2.47,.101,steel);
  service.extrusion(2.34,2.39,roofY+.91,roofY+1.38,.081,.183,pewter);
  service.surface(2.44,3.17,roofY+2.74,roofY+2.87,.097,k.uv('light'));

  // Keep the centre of the landing open. The service walk follows
  // the edge of the taller enclosure, above the lower office roof.
  for(const w of machine)w.cap(.22,w.length-.22,h+.019,-.42,-.22,0xe1dcca);
  // Shallow seams, flush drains and a protective paving strip trace the
  // route from the riser door to both cooling units. The workers' paths
  // are flush, including where a player can cross the floor joints.
  const paint=(l,r,a,b,y,color)=>k.roof(k.rect(l,r,a,b),y,color);
  for(let i=1;i<11;i++){
    const x=l+3.6*i;
    paint(x-.027,x+.027,B+.04,b-.24,roofY+.012,steel);
  }
  for(let i=1;i<6;i++){
    const z=a+3.6*i;
    paint(l+.24,r-.24,z-.027,z+.027,roofY+.023,steel);
  }
  for(const x of [-15.4,18.76])for(const z of [9.92,18.6]){
    paint(x-.29,x+.29,z-.17,z+.17,roofY+.041,frame);
    k.detail(()=>{
      for(let i=-3;i<=3;i++)
        paint(x+.069*i-.015,x+.069*i+.015,z-.16,z+.16,roofY+.055,steel);
    });
  }
  for(let i=-2;i<=2;i++){
    const x=(L+R)/2+i*2.53;
    paint(x-.021,x+.021,A+.46,B-.46,h+.013,0x98948e);
  }
  for(let i=0;i<30;i++){
    const x=-12.66+i*.914;
    paint(x,x+.88,5.67,6.72,roofY+.046,0xc0bdb7);
  }
  for(let i=0;i<6;i++){
    const z=.48+i*.861;
    paint(1.65,2.92,z,z+.83,roofY+.046,0xc0bdb7);
  }
  for(const x of [-12.3,14.7]){
    const z=3.73,y=roofY+1.76;
    deck.volume(k.rect(x-2.9,x+2.9,z-1.63,z+1.63),roofY,y);
    k.plant(x,z,5.8,3.26,roofY,1.76);
    // Chase against the inner side of the fan housing, clear of the path.
    // Its full height also blocks movement at the casing.
    const bounds=x<0?[x+2.9,-8.46,z-.62,z+.62]:[8.88,x-2.9,z-.62,z+.62];
    const ch=deck.box(bounds,roofY,y-.57,steel,0x969fa2);
    k.detail(()=>{
      const side=ch[2];
      side.surface(.13,side.length-.13,roofY+.19,y-.75,.026,k.uv('vent'));
      for(let i=1;i<5;i++){
        const p=bounds[0]+i*side.length/5;
        paint(p-.027,p+.027,z-.62,z+.62,y-.551,pewter);
      }
    });
  }
  return [fix((L+R)/2),fix((A+B)/2)];
}

// The solid street shell stays behind the glass. Project the helicoidal
// stair onto the inner side of the shop window as a shallow relief,
// behind the outer piers. The stair and soffit read through the glazing
// without adding a transparent batch or opening an unusable interior.
function hall(k,w,level){
  const m=w.length/2,p=w.length/22;
  const center=m+6*p;
  const l=center-2*p,r=center+2*p;
  const bottom=level(w.p(center,0,.08));
  const glass=(a,b,y,Y,d,t)=>w.surface(a,b,y,Y,d,t);
  glass(l,r,bottom-.48,datum-1.53,.078,k.uv('lobby',.22,.53,.979,.01));
  glass(l,r,bottom-.48,bottom+.19,.091,frame);
  for(const t of [l+.34,r-.4]){
    glass(t-.261,t+.261,bottom-.19,datum-1.53,.096,steel);
    glass(t-.216,t+.161,bottom-.19,datum-1.53,.112,pewter);
  }
  // The projecting cantilever meets the top flight at the landing.
  const top=bottom+4.21,mid=center-.26,turn=i=>i*Math.PI/20;
  const radius=2.36,landing=mid-radius*Math.cos(turn(36));
  glass(l,landing,top,top+.22,.132,frame);
  glass(l,landing,top+.22,top+.89,.136,k.uv('liner',0,.31,.69,.29));
  glass(l,landing,top+.89,top+.97,.14,pewter);
  const inner=mid-.86*Math.cos(turn(36));
  glass(landing,inner,top+.04,top+.32,.116,frame);
  glass(landing,inner,top+.32,top+.89,.116,pewter);
  glass(mid-.105,mid+.105,bottom,top+.18,.134,pewter);
  const helix=(i,r,y=0)=>{
    const a=turn(i);
    return w.p(mid-r*Math.cos(a),top+(i-36)*.113+y,.14+r*.017*Math.sin(a));
  };
  // Curved white stringer, shadowed return and a narrow handrail.
  for(let i=0;i<36;i++){
    const ribbon=(r,a,b,t)=>{
      const f=[helix(i,r,a),helix(i,r,b),helix(i+1,r,b),helix(i+1,r,a)];
      if(i>=20)f.reverse();
      k.face(f,t);
    };
    ribbon(radius,0,.22,steel);
    ribbon(radius,.22,.89,k.uv('liner',.015,.105,.69,.29));
    ribbon(radius,.89,.97,pewter);
    ribbon(.86,.04,.32,frame);
    k.detail(()=>{
      ribbon(.86,.32,.89,pewter);
      if(i%2===0 && Math.abs(Math.cos(turn(i)))>.11){
        const a=Math.cos(turn(i))>0?radius:.86,b=a===radius?.86:radius;
        k.face([helix(i,a,.128),helix(i,a,.193),helix(i,b,.193),helix(i,b,.128)],brass);
      }
    });
  }
  for(let i=-2;i<=2;i++){
    const t=center+i*p;
    w.extrusion(t-.092,t+.092,level(w.p(t,0,.13))-.42,datum-.31,.079,.211,web,lip);
    glass(t-.027,t+.027,bottom+.16,datum-.37,.227,lip);
  }
}

function coffers(k,w){
  // The continuous lit grid is visible at the ceiling through both
  // storeys. Rows narrow and recede behind the transom.
  const n=Math.round(w.length/.9),p=w.length/n;
  for(let i=0;i<n;i++){
    const x=(i+.5)*p;
    const d=Math.abs(x-w.length/2)<5?.121:.073;
    w.surface(x-p/2,x+p/2,datum-1.53,datum-.57,d,ink);
    for(const [y,h] of [[.65,.318],[1.03,.227],[1.31,.153]]){
      const span=p*.452;
      w.surface(x-span,x+span,datum-y-h,datum-y,d+.014,k.uv('light',.12,.88,.89,.16));
    }
  }
}

// One luminous coffered ceiling over the doors, carried into the upper
// lobby lights. Keep all six thresholds on the local paving as it falls
// towards Cheonggyecheon. The surveyed floor and roads stay untouched.
function entrance(k,w,coll,world,level){
  const m=w.length/2;
  const at=(x,d,y=0)=>w.p(m+x,y,d);
  const pane=(l,r,y,Y,d,c)=>w.surface(m+l,m+r,y,Y,d,c);
  const beam=(l,r,y,Y,d,D,c,t=c,u=c)=>w.extrusion(m+l,m+r,y,Y,d,D,c,t,u);
  const porch=[...world(at(0,1.2)).map(fix),3.2];
  const walk=level(at(0,1.2)),sill=level(at(0,.3)),high=walk+4.27,low=high-.26;
  const volume=(r,d,D,y,h)=>{
    const pts=[[-r,d],[r,d],[r,D],[-r,D]].map(([a,b])=>{
      const [u,,v]=at(a,b);
      return [fix(u),fix(v)];
    });
    coll.unshift({pts,low:fix(y),h:fix(h),lift:0});
  };
  volume(4.91,-.26,.26,sill-.62,datum);
  volume(5.46,.09,3.44,low,high);
  pane(-4.91,4.91,sill-.5,datum-.28,.103,k.uv('lobby'));
  for(let i=-4;i<=4;i++){
    const t=i*1.08;
    beam(t-.034,t+.034,sill-.41,datum-.22,.088,.167,frame);
  }
  for(const t of [-4.75,4.75]){
    beam(t-.165,t+.165,sill-.47,datum-.22,.069,.25,web,lip);
    pane(t-.041,t+.041,sill+.18,datum-.38,.263,lip);
  }
  for(const y of [low-.08,datum-.41])
    beam(-4.91,4.91,y,y+.126,.079,.199,ink,steel);
  beam(-5.4,5.4,low+.038,high-.026,.071,3.39,frame,steel,ink);
  beam(-5.46,5.46,low,high,3.33,3.44,web,lip);
  pane(-5.34,5.34,low+.078,low+.117,3.456,pewter);
  for(let i=-6;i<6;i++){
    const a=i*.9;
    for(let j=0;j<4;j++){
      const d=.28+j*.75;
      w.cap(m+a+.048,m+a+.852,low+.021,d+.698,d+.043,k.uv('light'));
    }
    k.detail(()=>beam(a+.412,a+.488,high-.036,high-.006,.12,3.298,lip));
  }

  const head=sill+2.77;
  beam(-3.34,3.34,head,head+.21,.071,.32,ink,steel);
  pane(-3.18,3.18,head+.063,head+.124,.334,k.uv('light'));
  for(let i=-3;i<3;i++){
    const a=i*1.08,b=a+1.08,mid=(a+b)/2;
    const door=level(at(mid,.31));
    pane(a,b,door-.18,head,.26,k.uv('lobby',(i+6)/12,(i+7)/12,.97,.51));
    beam(a-.04,a+.04,door-.26,head,.095,.308,frame,steel);
    beam(a+.042,b-.042,door+.102,door+.185,.22,.279,steel);
    pane(a+.04,b-.04,door+1.37,door+1.421,.274,pewter);
    const t=i%2?b-.193:a+.193;
    beam(t-.026,t+.026,door+.79,door+1.82,.359,.412,brass,pewter);
    for(const y of [door+.874,door+1.678])
      beam(t-.021,t+.021,y,y+.055,.243,.365,steel);
    const edge=(x,d,dy)=>at(x,d,level(at(x,d))+dy);
    for(let j=0;j<4;j++){
      const l=a+j*.27,r=l+.27;
      k.face([edge(l,.235,.071),edge(r,.235,.071),edge(r,.425,.071),edge(l,.425,.071)],pewter);
      k.face([edge(l,.425,-.21),edge(l,.425,.071),edge(r,.425,.071),edge(r,.425,-.21)],steel);
    }
  }
  beam(3.2,3.28,sill-.37,head,.095,.308,frame,steel);

  // Paired dates at the base of the jambs mark the old and new work.
  for(const [x,year] of [[4,'1969'],[-4,'2020']]){
    beam(x-.515,x+.515,sill-.31,sill+1.09,.082,.214,frame,steel);
    k.detail(()=>k.nameplate(w,m+x,sill+.54,.236,.198,year));
  }
  return porch;
}

export async function samilBuilding(site){
  const k=officeKit({...site,blueGlass:true,joinLetters:true,encodeAtlas:splitPalette},bronzeFacade);
  const {x,z,ry,ground}=site,c=Math.cos(ry),s=Math.sin(ry);
  const world=([u,,v])=>[x+c*u+s*v,z+c*v-s*u];
  const base=ground(x,z),level=p=>ground(...world(p))-base;
  const skin=shopfront(k,site,datum);
  const coll=[{...skin,lift:false}],far=[],walls=[];
  const deck=roofTerraces(k,coll,far,walls);
  const sides=k.sides(skin.pts);

  for(const [i,w] of sides.entries()){
    const count=Math.round(w.length/1.8);
    for(let j=0;j<count;j++){
      const a=j*w.length/count;
      if(i===1 && Math.abs(a-w.length/2)<5)continue;
      const main=j%4===0;
      const depth=main?.114:.092,r=main?.134:.043;
      const foot=level(w.p(a,0,.1));
      const l=Math.max(.014,a-r);
      w.extrusion(l,a+r,foot-.41,datum-.28,.032,depth,main?web:frame,lip);
      if(main)k.detail(()=>w.surface(l,l+.034,foot-.12,datum-.33,.126,steel));
    }
    w.surface(0,w.length,datum-.61,datum-.33,.077,ink);
  }
  const porch=entrance(k,sides[1],coll,world,level);
  hall(k,sides[1],level);
  for(const i of [0,1,2])coffers(k,sides[i]);
  const landing=tower(k,deck,site.h);
  return {asset:await k.finish(),coll,far,walls,porch,landing};
}
