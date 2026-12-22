// The two site photographs show one elevated glazed link on each
// side of the court. Its level and the inside finishes are estimates.
import { soffit } from './yeouido-facades.mjs';

const fixed=n=>+n.toFixed(4);
const k=Math.SQRT1_2;
const cream=0xe1d5b9,lintel=0xc8b18c,granite=0x8a887c;
const slate=0x334345,bronze=0x845a3f,brass=0xc5a169,light=0xede6d8;

// Distance along the link, then distance across it. The origin is
// the corner of the taller building facing its lower neighbour.
const point=(s,v)=>[fixed(-19.34+(v-s)*k),fixed(21.64+(v+s)*k)];
export const bridgeStop=()=>point(4.18,0);
const box=(a,b,c,d)=>[point(a,c),point(a,d),point(b,d),point(b,c)];

function lobby(kit,side,y){
  const {length:l,p}=side;
  const [x,,z]=p(l,0),[u,,v]=p(0,0);
  const inner=kit.strip([x,z],[u,v]);
  const {surface,extrusion:rib}=inner,mid=l/2;
  surface(0,l,y,y+3.19,0,cream);
  for(let j=1;j<8;j++){
    const a=l*j/8;
    surface(a-.012,a+.012,y,y+3.19,.024,lintel);
  }
  rib(0,l,y,y+.14,.01,.12,slate);
  rib(mid-1.16,mid+1.16,y+.014,y+2.51,-.07,.069,bronze,brass);
  for(const direction of [-1,1]){
    const s=mid+.531*direction;
    surface(s-.512,s+.512,y+.022,y+2.427,.085,slate);
    surface(s-.427,s+.427,y+.39,y+2.3,.1,kit.uv('reveal',0,.72));
    const a=mid+direction*.142;
    rib(a-.039,a+.039,y+.87,y+1.46,.097,.167,brass);
    const t=mid+direction*1.347;
    surface(t-.054,t+.054,y+.49,y+2.16,.084,kit.uv('liner'));
  }
  kit.nameplate(inner,mid,y+2.57,.106,.455,'34F');
}

export function skyPassage(kit,site,coll,far,walls){
  const {roof,uv,sides,pane}=kit;
  const {deck:y}=site;
  const low=fixed(y-.66),ceil=fixed(y+3.17),top=fixed(y+3.66);
  const left=.92,right=7.54,half=2.06;
  // The ends bear on the two shafts. The walkable interior begins
  // beyond the projecting corner piers at both ends.
  const plan=box(-2.36,9.61,-half,half);
  const wall=(pts,low,h,lift=false)=>coll.push({pts,low,h,lift});
  soffit(kit,plan,low,slate);
  roof(plan,y,granite);
  soffit(kit,plan,ceil,light);
  roof(plan,top,granite);
  wall(plan,low,y,1);
  wall(plan,ceil,top);
  const room=box(left,right,-half,half);
  for(const [i,w] of sides(room).entries()){
    const {length:l,surface,extrusion:rib,p,cap}=w;
    if(i%2===0){
      lobby(kit,w,y);
      const ends=i===0?box(-2.36,left,-half,half):box(right,9.61,-half,half);
      wall(ends,y,ceil);
      for(const t of sides(ends).slice(1).filter((_,j)=>!(j%2))){
        t.surface(0,t.length,low,top,0,lintel);
        t.surface(0,t.length,y+.1,ceil-.03,.02,cream);
        t.surface(0,t.length,ceil+.12,top-.18,.029,slate);
      }
      continue;
    }
    const z=i===1?half:-half;
    wall(box(left,right,z-.116,z+.116),y,ceil);
    pane([p(0,y+.19),p(0,ceil-.17),p(l,ceil-.17),p(l,y+.19)],0x508883);
    rib(-.09,l+.09,low,y+.26,-.12,.15,cream,light,slate);
    surface(l,0,y,y+.26,-.12,bronze);
    surface(0,l,low+.08,low+.21,.174,slate);
    rib(-.09,l+.09,ceil-.14,top,-.12,.16,cream,light,slate);
    surface(l,0,ceil-.14,ceil,-.12,lintel);
    surface(0,l,ceil+.029,ceil+.113,.186,uv('liner'));
    for(let j=0;j<=4;j++){
      const a=l*j/4;
      rib(a-.078,a+.078,y+.17,ceil,-.14,.14,slate,brass);
      surface(a+.078,a-.078,y+.21,ceil-.14,-.14,bronze);
      surface(a-.037,a+.037,y+.26,ceil-.14,.159,brass);
    }
    rib(0,l,y+.99,y+1.065,-.22,.054,bronze,brass);
    surface(l,0,y+.99,y+1.065,-.221,brass);
    cap(0,l,ceil-.032,-.69,-.84,uv('liner'));
    cap(0,l,y+.017,-.83,-.3,slate);
    cap(0,l,y+.021,-.83,-.765,brass);
    cap(0,l,y+.019,-1.79,-1.71,light);
  }
  for(let j=0;j<8;j++){
    const a=left+(right-left)*j/8;
    roof(box(a+.023,a+(right-left)/8-.023,-1.23,1.23),y+.014,j%2?0xc7bfac:0xd0c7b3);
  }
  const [x,z]=point(3.625,0);
  far.push([x-5.985,x+5.985,z-half,z+half,low,top,slate,Math.PI/4]);
  walls.push(0);
}
