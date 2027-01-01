import { teams, sideOf } from './teams.js';

// A small shared decal sheet. Only the two club codes are printed, so
// fictional players don't acquire an invented real-world shirt number.
const colour=n=>'#'+n.toString(16).padStart(6,'0');
export function kit(T,clubs){
  if(typeof document==='undefined')return null;
  const canvas=document.createElement('canvas');
  canvas.width=256;canvas.height=192;
  const c=canvas.getContext('2d');
  if(!c)return null;
  c.textAlign='center';c.textBaseline='middle';
  c.font='italic 900 76px sans-serif';
  for(let i=0;i<2;i++){
    const club=teams[clubs[i]],y=i*96;
    c.fillStyle=colour(club.trim);
    c.fillText(club.code,128,y+51,228);
    c.fillStyle=i?colour(club.cap):'#fffdf3';
    c.fillText(club.code,128,y+46,228);
    c.fillRect(20,y+82,216,5);
  }
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  return map;
}

function mitt(art,b){
  const leather=0x8e4928,dark=0x4c2b20;
  art.skin(b,[[0,-.10,-.02,.04,.034,dark],[0,-.083,-.02,.072,.052,dark],
    [0,-.034,-.015,.10,.055,leather],[0,.039,-.014,.105,.048,leather],
    [0,.08,0,.064,.032,dark]],12);
  for(let i=-2;i<=2;i++){
    const x=i*.039,y=.132-Math.abs(i)*.015,z=.04+i*i*.01;
    art.skin(b,[[x*.7,-.042,.013,.024,.027,dark],[x,.049,z*.52,.026,.031,leather],
      [x*1.15,y-.01,z,.026,.019,0xac6032],[x*1.15,y,z,.017,.017,dark],
      [x*1.15,y+.007,z,.002,.002,leather]],7);
  }
}

function mask(art,b){
  const steel=0x353746;
  for(const x of [-1,1]){
    art.box(b,steel,x*.089,-.011,.086,.014,.186,.046,{rz:-x*.18});
    art.box(b,steel,x*.048,-.035,.143,.007,.13,.008,{rz:-x*.31});
    art.box(b,0x121926,x*.095,.023,.009,.009,.036,.15);
  }
  for(const y of [.073,.003,-.047,-.085]){
    for(let k=-2;k<=2;k++)art.box(b,steel,.04*k,y,.148-.011*k*k,.047,.007,.009,{ry:.39*k});
  }
  art.box(b,0x14182a,0,-.105,.109,.142,.039,.05);
}

// 0 ball, 1 bat, 2 POV mitt, 3..11 fielders. Bones above these only
// carry equipment bound to a live chest or head in the resident skeleton.
const chest=12, catcher=32, umpire=33, pad=34, helmet=36;
export const bones=44;
export function gear(T,art,clubs){
  for(let b=2;b<12;b++)mitt(art,b);
  for(let i=0;i<20;i++){
    const side=sideOf(i+1),pic=[0,side?0:.5,1,side?.5:1];
    for(const sign of [-1,1]){
      const label=new T.PlaneGeometry(.237,.089,8);
      const pos=label.attributes.position;
      for(let j=0;j<pos.count;j++)pos.setZ(j,-2*pos.getX(j)**2);
      label.computeVertexNormals();
      art.geo(chest+i,label,0xffffff,0,.136,sign>0?.214:-.117,{ry:sign>0?0:Math.PI,pic});
    }
  }
  mask(art,catcher);mask(art,umpire);
  for(let i=0;i<2;i++){
    const club=teams[clubs[i]];
    for(let j=0;j<7;j++){
      const width=.17-.011*Math.abs(j-1);
      art.skin(pad+i,[[0,.145-j*.047,.194,width,.038,club.cap],
        [0,.17-j*.047,.20,width,.044,j===1?club.trim:club.cap],
        [0,.195-j*.047,.194,width,.034,club.cap]],12);
    }
    for(let j=0;j<4;j++)art.skin(helmet+4*i+j,[[0,.07,0,.107,.119,club.cap],[0,.127,0,.10,.106,club.cap],
      [0,.155,0,.065,.071,club.cap],[0,.167,0,.003,.003,club.cap]],16);
    for(let j=0;j<4;j++)art.skin(helmet+4*i+j,[[.092,-.016,.006,.012,.034,club.cap],[.097,.083,.006,.013,.069,club.cap]],10);
  }
}

export function fittings(T,rig,cast){
  const matrix=new T.Matrix4(),inv=new T.Matrix4();
  function bind(a,b,name){
    const o=a[name]??=a.d.obj.getObjectByName(name);
    if(!o)return;
    o.updateWorldMatrix(true,false);
    matrix.multiplyMatrices(inv,o.matrixWorld).toArray(rig.mesh.skeleton.boneMatrices,16*b);
  }
  return pic=>{
    rig.mesh.updateWorldMatrix(true,false);
    inv.copy(rig.mesh.matrixWorld).invert();
    for(const q of pic.players){
      const a=cast.get(q.role);
      if(!a?.d?.obj.visible||!(a.d.body?.row>=0)||!a.d.body.seen)continue;
      const side=sideOf(q.role);
      if(q.i%13===1){
        bind(a,pad+side,'Chest');bind(a,catcher,'Head');
      }else{
        bind(a,chest+q.role-1,'Chest');
        if(q.i%13>=9)bind(a,helmet+4*side+q.i%13-9,'Head');
      }
    }
    const plate=cast.get(21);
    if(plate?.d?.body?.row>=0&&plate.d.body.seen)bind(plate,umpire,'Head');
  };
}
