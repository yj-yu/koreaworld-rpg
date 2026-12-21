import { makePlate } from './metro-signs.js';
import { WALL } from './metro-transfer.js';

const steel=0x8394a0, enamel=0xe4eaec, frame=0x40474d, seal=0x22272b;
const tips=[-1,1], centres=[-9.6,-4.8,0,4.8,9.6];

// One canvas and one draw for a row of matching door decals. Leaf decals
// live beneath the moving group and slide behind the upright jambs.
function row(T,parent,kind,w,h,x,y,z) {
  const {panel,paint}=makePlate(T,parent,kind,w,h,x,y,z,Math.PI);
  const copies=new T.InstancedMesh(panel.geometry,panel.material,centres.length);
  copies.name=panel.name;
  panel.removeFromParent();
  centres.forEach((u,i)=>{
    panel.position.x=u+x;
    panel.updateMatrix();
    copies.setMatrixAt(i,panel.matrix);
  });
  parent.add(copies);
  return paint;
}

// The five accessible doorways use the same pitch and centre as platformStep.
// The outer car doors beyond the end walls have no platform-side opening.
export function buildScreen(T,parent,mesh,glass,line,y,edge,low) {
  const root=new T.Group(), fixed=[], panes=[], bulbs=[], leaves=[];
  root.name=low?'metro-half-height':'metro-full-height';
  parent.add(root);
  const top=low?1.65:2.24, width=2*WALL, colour=parseInt(line.color.slice(1),16);
  const light=new T.MeshBasicMaterial({toneMapped:false});
  let diagram;
  if(!low) {
    fixed.push([width,1.32,.256,0,y+2.924,edge-.061,enamel],
      [width,.056,.3,0,y+2.397,edge-.067,colour],
      [width,.028,.283,0,y+2.286,edge-.062,steel],
      [width,.036,.285,0,y+2.913,edge-.051,steel],
      [width,.095,.29,0,y+3.532,edge-.063,frame]);
    diagram=row(T,root,'neighbours',3.22,.41,0,y+2.657,edge-.198);
  }
  for(let i=0;i<=centres.length;i++) {
    const a=i===0?-WALL:centres[i-1]+1.022;
    const b=i===centres.length?WALL:centres[i]-1.022;
    const w=b-a,x=(a+b)/2, sill=low ? .292 : .218;
    fixed.push([w,sill,.143,x,y+sill/2,edge-.129,low?enamel:steel],
      [w,.061,.158,x,y+.039,edge-.129,seal],
      [w,.04,.158,x,y+sill,edge-.129,frame],
      [w,.089,.155,x,y+top-.038,edge-.129,low?enamel:frame],
      [w,.081,.048,x,y+1.129,edge-.128,0x536563],
      [.051,top,.13,x,y+top/2,edge-.13,frame]);
    panes.push([w,top-sill-.05,.026,x,y+(top+sill)/2,edge-.13,0xffffff]);
    if(!low) fixed.push([.017,1.211,.018,x,y+2.946,edge-.193,0xb3bdc2]);
    for(const s of tips) {
      const u=x+s*w*.25;
      fixed.push([.263,.039,.019,u,y+1.132,edge-.164,0xe0e8de],
        [.199,.032,.058,u,y+.92,edge-.19,steel],
        [.031,.143,.038,u+.094*s,y+.854,edge-.21,frame]);
    }
  }
  for(const x of centres) {
    fixed.push([2.066,.024,.39,x,y+.013,edge-.102,steel],
      [2.031,.008,.036,x,y+.027,edge-.187,seal],
      [2.02,.008,.022,x,y+.027,edge-.25,frame]);
    for(const s of tips) {
      const u=x+s*1.025;
      fixed.push([.115,top,.122,u,y+top/2,edge-.169,low?enamel:frame],
        [.022,top,.034,u-s*.041,y+top/2,edge-.235,steel],
        [.145,.143,.149,u,y+.073,edge-.173,steel],
        [.079,.252,.016,u,y+1.256,edge-.239,seal],
        [.044,.063,.021,u,y+1.27,edge-.249,0xb83e29]);
      if(low) bulbs.push([.093,.051,.086,u,y+top+.022,edge-.169,0xffffff]);
    }
    if(!low) for(const dx of [-.103,0,.103]) {
      fixed.push([.075,.075,.035,x+dx,y+2.326,edge-.211,steel]);
      bulbs.push([.052,.052,.026,x+dx,y+2.326,edge-.235,0xffffff]);
    }
  }
  mesh(root,fixed);
  mesh(root,panes,glass,true);
  mesh(root,bulbs,light);
  for(const s of tips) {
    const leaf=new T.Group(), metal=[], glasswork=[];
    leaf.name='metro-screen-leaf';
    root.add(leaf);
    leaves.push(leaf);
    for(const x of centres) {
      const u=x+s*.504, sill=low ? .228 : .136;
      metal.push([1.004,sill,.069,u,y+sill/2,edge-.013,low?0xe2bc45:steel],
        [1.004,.074,.071,u,y+sill+.026,edge-.013,frame],
        [1.004,.057,.07,u,y+top-.031,edge-.013,low?0xe2bc45:seal],
        [.027,top,.078,x+s*.016,y+top/2,edge-.014,seal],
        [.017,top,.075,x+s*.039,y+top/2,edge-.015,steel],
        [.036,top,.077,x+s*.99,y+top/2,edge-.014,frame],
        [.945,.083,.037,u,y+1.129,edge-.014,0x4c5b59]);
      glasswork.push([.961,top-sill-.079,.027,u,y+(top+sill)/2,edge-.012,0xffffff]);
    }
    mesh(leaf,metal);
    mesh(leaf,glasswork,glass,true);
    row(T,leaf,'caution',.699,.177,s*.48,y+1.312,edge-.046)();
  }
  let last,stopIndex;
  function route(run,index) {
    if(!diagram || (last===run.id && stopIndex===index)) return;
    last=run.id; stopIndex=index;
    const stops=run.order;
    diagram(stops[index],stops[index+1] || (run.lap?stops[1]:null),line,
      stops[index-1] || (run.lap?stops.at(-2):null));
  }
  function move(open,ready) {
    light.color.setHex(open>0 && open<1?0xffba38:ready || open===1?0x32ce89:0xb9c2be);
    leaves[0].position.x=-open*1.04;
    leaves[1].position.x=open*1.04;
  }
  function dispose() {
    root.removeFromParent();
    root.traverse(o=>{
      if(!o.isMesh) return;
      if(o.isInstancedMesh) o.dispose();
      o.geometry.dispose();
      if(o.material.map) {
        o.material.map.dispose();
        o.material.dispose();
      }
    });
    light.dispose();
  }
  return {low,route,move,dispose};
}
