// Three separate residential lots at Brighten Yeouido. Building 103 is
// an officetel. The south and east apartments have different inner wings.
// The local plan follows each corner of the street shell, except for the
// shallow projecting bays which recur only at selected levels above it.
import { officeKit } from './teheran-office.mjs';
import { brightenSquare } from './brighten-square.mjs';
import { brightenPanels, bays } from './brighten-panels.mjs';
import { panelField, shopfront, soffit } from './yeouido-facades.mjs';

const chalk=0xe3e3df,edge=0xc4c7c4,white=0xf9f9f4,slate=0x7c878b;
const iron=0x52616d,ink=0x23313b,cap=0xa9aba8;

// Profile, distant solid rectangles, canopy wall and projecting window runs.
// Endpoints progress clockwise in the game map (south is positive z).
const profiles={
  103:{
    plan:[[-22,-32.1],[1.75,-32.1],[1.75,-11.7],[24.1,-11.7],[24.1,32.9],[-4,32.9],[-4,10.7],[-22,10.7]],
    mass:[[-22,1.75,-32.1,10.7],[1.75,24.1,-11.7,10.7],[-4,24.1,10.7,32.9]],
    lobby:[[14,32.92],[-1,32.92]],crown:151.6,terraces:[],
  },
  101:{
    plan:[[-24.8,-2.17],[-3.4,-2.17],[-3.4,-20.13],[7.93,-20.13],[7.93,-3],[10,-3],[10,-6.26],
      [18.3,-6.26],[18.3,9.05],[27.54,9.05],[27.54,20.65],[-9.4,20.65],[-9.4,9.05],[-24.8,9.05]],
    mass:[[-24.8,18.3,-2.17,9.05],[-9.4,27.54,9.05,20.65],[-3.4,7.93,-20.13,-2.17],[10,18.3,-6.26,-2.17]],
    lobby:[[-24.8,8.72],[-24.8,-1.84]],crown:166.1,
    terraces:[[0,.18],[1,.32],[3,.73],[7,.24],[10,.13],[10,.72],[12,.32]],
  },
  102:{
    plan:[[-23.2,-1.6],[-13.6,-1.6],[-13.6,-9.87],[-1.96,-9.87],[-1.96,-19.47],[9.37,-19.47],
      [9.37,-9.87],[19.82,-9.87],[19.82,9.79],[28.92,9.79],[28.92,21.35],[-8.1,21.35],[-8.1,9.79],[-23.2,9.79]],
    mass:[[-23.2,-1.6,-1.6,9.79],[-1.96,9.37,-19.47,-9.87],[-13.6,19.82,-9.87,-1.6],
      [-1.6,19.82,-1.6,9.79],[-8.1,28.92,9.79,21.35]],
    lobby:[[-1.58,-19.55],[8.98,-19.55]],crown:166.1,
    terraces:[[0,.41],[2,.3],[4,.29],[7,.62],[10,.16],[10,.78],[12,.28]],
  },
};
function rimVolume(w,a,b,low,high,depth,d){
  const pts=[[a,d],[b,d],[b,depth],[a,depth]].map(([t,r])=>{
    const [x,,z]=w.p(t,0,r);
    return [+x.toFixed(3),+z.toFixed(3)];
  });
  return {pts,low:+low.toFixed(3),h:+high.toFixed(3)};
}

// Recesses in the apartments are grouped vertically in white boxes.
// There are no continuous balcony strips down the exterior.
function balcony(kit,coll,w,c,width,y,h,room){
  const l=c-width/2,r=c+width/2,z=1.42;
  const {extrusion,cap,surface}=w;
  extrusion(l,r,y,y+.29,-.02,z,chalk,edge,slate);
  extrusion(l,r,y+h-.27,y+h,-.02,z,chalk,white,slate);
  for(const x of [l,r-.29])extrusion(x,x+.29,y+.29,y+h-.27,-.02,z,chalk);
  // Keep the interior clear of the panel joints behind the bay.
  surface(l+.28,r-.28,y+.27,y+h-.26,.34,kit.uv('sliding'+room));
  surface(l+.29,r-.29,y+.29,y+1.28,z-.13,0x526976);
  surface(l+.29,r-.29,y+.32,y+.41,z-.11,iron);
  surface(c-.035,c+.035,y+.41,y+1.23,z-.095,edge);
  cap(l+.29,r-.29,y+1.31,z-.19,z-.08,iron);
  surface(l+.29,r-.29,y+1.22,y+1.31,z-.08,edge);
  cap(l+.64,r-.64,y+h-.29,.91,.79,kit.uv('light'));
  coll.push(rimVolume(w,l,r,y,y+h,z,-.03));
}

export async function brightenTower(site){
  const {wing,h,ry}=site,home=wing!==103;
  const {plan,mass,lobby,crown,terraces}=profiles[wing];
  const rows=home?47:46,plinth=home?8.65:10.76,step=(crown-plinth)/rows;
  const {paint,blocks}=brightenPanels(wing,rows);
  const kit=officeKit(site,paint);
  const {roof,block,sides,strip,uv,entry,plant,helipad,finish}=kit;
  const coll=[{pts:plan,h:crown,low:plinth}],walls=sides(plan);
  soffit(kit,plan,plinth,edge);
  roof(plan,crown,slate);
  for(const [i,w] of walls.entries()){
    const n=Math.max(1,Math.round(w.length/(home?3.41:2.79)));
    const pitch=w.length/n;
    const a=(wing*17+i*7)%(bays-n+1);
    w.surface(0,w.length,plinth,crown,0,uv('windows',a/bays,(a+n)/bays));
    for(const u of [.05,w.length-.05]){
      w.extrusion(u-.11,u+.11,plinth,crown,-.03,.18,chalk,white);
    }
    // Real depth in the major returns and at staggered frame joints.
    const seen=new Set();
    for(let j=0;j<rows-2&&n>1;j+=3){
      const cell=blocks[rows-j-1][a+(2*i+wing+j)%n];
      if(seen.has(cell))continue;
      seen.add(cell);
      // Use the partition that was painted into the facade. A raised
      // panel may turn at a bay edge but never through a window.
      const y=plinth+(rows-cell.y-cell.h)*step;
      const l=Math.max(0,cell.x-a)*pitch;
      const r=Math.min(n,cell.x+cell.w-a)*pitch;
      const offset=.18+(i%3)*.037;
      w.extrusion(l+.02,r-.02,y-.24,y+.23,-.02,offset,chalk,white,edge);
      const x=(i+j)%2?r-.23:l+.23;
      w.extrusion(x-.19,x+.19,y+.23,y+cell.h*step-.24,-.02,offset,chalk,white);
    }
    // Pale border and ventilation slots on the low roof enclosure.
    w.extrusion(0,w.length,crown-.29,crown+1.22,-.22,.06,edge,white);
    w.surface(w.length,0,crown,crown+1.22,-.23,iron);
    if(w.length>6){
      w.surface(.39,w.length-.39,crown+.06,crown+.86,.079,uv('vent'));
      for(let j=1;j<n;j++)w.surface(j*pitch-.22,j*pitch+.22,crown,crown+1.1,.11,chalk);
    }
    coll.push(rimVolume(w,0,w.length,crown-.2,crown+1.22,.06,-.22));
  }
  for(const [i,ratio] of terraces){
    const w=walls[i];
    const count=Math.max(1,Math.round(w.length/3.41));
    const pitch=w.length/count,t=(Math.floor(ratio*count)+.5)*pitch;
    for(let j=(i*5+wing)%6;j<rows;j+=6+(i%3)){
      balcony(kit,coll,w,t,Math.min(4.38,pitch+.13),plinth+j*step,step,(j+i+wing)%3);
    }
  }

  // The irregular ground-floor retail and collision polygon is retained.
  const street=shopfront(kit,site,plinth);
  coll.push(street,...entry(...lobby,site.threshold,plinth));
  for(const w of sides(street.pts)){
    const len=w.length;
    const bays=Math.max(1,Math.round(len/4.18));
    const wall=w.p(len*.5,0);
    const front=Math.hypot(wall[0]-site.door[0],wall[2]-site.door[1])<12;
    const shade=home?chalk:edge;
    w.extrusion(0,len,plinth-.65,plinth-.12,-.05,.24,shade,white);
    if(!front){
      for(let j=0;j<bays;j++){
        const u=len*(j+.5)/bays;
        if(len>1.5)w.extrusion(u-.33,u+.33,-3.35,plinth-.66,-.05,.215,chalk,white);
      }
      if(len>2)w.extrusion(0,len,plinth*.51,plinth*.51+.48,-.06,.18,chalk,white,slate);
    }
  }
  // A separate landing on each building. The officetel has long dark
  // photovoltaic arrays above both plates and no painted heliport.
  const far=mass.map(r=>[...r,5,crown,home?0x9aa6a8:0x929da3]);
  const gear=(x,z,w,d,y,dy)=>{
    plant(x,z,w,d,y,dy);
    coll.push([x-w/2,x+w/2,z-d/2,z+d/2,y+dy+.064,ry,y]);
  };
  const panels=(l,r,a,b,rows,cols)=>{
    block(l,r,a,b,crown,crown+.43,iron,ink);
    panelField(kit,l+.04,r-.04,a+.04,b-.04,crown+.486,rows,cols);
    coll.push([l,r,a,b,crown+.486,ry,crown]);
  };
  if(home){
    const [u,v]=site.landing;
    coll.push(helipad(u,v,13.8,12.9,crown,h,0xd3d0be));
    panels(wing===101?-24.1:-22.51,-5.24,-.68,8.18,7,13);
    panels(-7.1,wing===101?26.7:28.2,11.03,19.86,7,16);
    gear(u,-11,8.7,11.7,crown,3.55);
    gear(14.21,3.6,5.56,8.28,crown,2.61);
    far.push([u-6.9,u+6.9,v-6.45,v+6.45,crown,h,0xacaea8]);
  }else{
    brightenSquare(kit,site,coll);
    const core=[-13.2,-5.1,-15.6,4.5];
    block(...core,crown,h,iron,cap);
    for(const w of sides(kit.rect(...core))){
      w.surface(.36,w.length-.36,crown+.31,h-.23,.035,uv('vent'));
      w.extrusion(0,w.length,h-.32,h+.01,-.06,.06,chalk,white);
    }
    coll.push([...core,h,ry,crown]);
    far.push([...core,crown,h,iron]);
    panels(-21.4,-14.12,-31.1,9.9,24,6);
    panels(-13.5,.53,-31.1,-18.1,8,10);
    panels(14.07,23.37,-10.92,32.22,23,8);
    panels(-3.18,13.21,18.41,32.22,8,13);
    gear(5.1,-6.67,12.3,6.5,crown,3.75);
    gear(1.4,3.1,6.38,6,crown,2.1);
  }
  return {asset:await finish(),coll,far,walls:far.map((_,i)=>i===far.length-1?0:-14)};
}
