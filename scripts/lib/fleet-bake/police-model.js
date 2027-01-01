// Patrol car markings and in-flight upgrade. The body, livery and light bar are in cars.js (patrolLivery, patrolBar, patrolPrints).
// Side and hood markings follow the Korean patrol livery colours with a generic badge (no agency emblem); each door carries its own print.
import * as THREE from 'three';
const T = THREE;
let printMaterial;
function markings(){
  if(printMaterial)return printMaterial;
  const canvas=document.createElement("canvas");canvas.width=1024;canvas.height=512;
  const c=canvas.getContext("2d");
  function fill(color,points){
    c.fillStyle=color;c.beginPath();c.moveTo(...points[0]);for(const p of points.slice(1))c.lineTo(...p);c.closePath();c.fill();
  }
  c.save();c.translate(128,124);
  function shield(color,s){
    c.save();c.scale(s,s);c.fillStyle=color;c.beginPath();c.moveTo(0,-111);
    c.bezierCurveTo(44,-110,81,-99,107,-88);c.bezierCurveTo(100,15,77,78,0,116);
    c.bezierCurveTo(-77,78,-100,15,-107,-88);c.bezierCurveTo(-81,-99,-44,-110,0,-111);c.fill();c.restore();
  }
  // [BLDG-A] V39 generic badge (same as public/data/fleet-meta.json after scripts/patches/police-badge.mjs): white-rimmed blue shield, white
  // five-point star and bar; the eagle and Taegeuk roundel (an agency-like emblem) are gone. The Node bake stubs this canvas (decal UVs only).
  shield("#f4f6f8",1);shield("#1d4fa8",.93);
  const star=[[0,-54],[11.8,-20.2],[47.6,-19.5],[19,2.2],[29.4,36.5],[0,16]];
  for(const sign of [-1,1]){c.save();c.scale(sign,1);fill("#f4f6f8",star);c.restore();}
  fill("#f4f6f8",[[-34,44],[34,44],[34,51],[-34,51]]);
  c.fillStyle="#fff";c.textAlign="center";c.font="bold 19px Arial";c.fillText("POLICE",0,67);c.restore();
  c.fillStyle="#16347e";c.textAlign="center";c.font="900 77px Arial, sans-serif";c.fillText("POLICE",610,99);
  c.font='900 96px "Apple SD Gothic Neo","Malgun Gothic",sans-serif';c.fillText("경찰",610,226);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  printMaterial=new T.MeshStandardMaterial({map,roughness:.59,alphaTest:.16,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  return printMaterial;
}
// Keep the live roots and named parts: pursuit AI holds beacon references and players
// can already have entered, damaged or opened the vehicle while this file was in flight.
function upgrade(root,template){
  const hp=root.userData.conditionHP??100;
  root.userData.wheelContact=template.userData.wheelContact;
  for(const source of template.children){
    const target=root.getObjectByName(source.name);
    if(!target){root.add(source.clone(true));continue;}
    target.geometry=source.geometry;target.material=source.material;
    target.position.copy(source.position);target.castShadow=source.castShadow;target.receiveShadow=source.receiveShadow;
    for(const decoration of source.children)target.add(decoration.clone(true));
  }
  }
function upgradeAll(pending,full,parked,bake){
  for(const ref of pending){
    const actor=ref.deref();if(actor)upgrade(actor,full);
  }
  pending.clear();
  if(parked){parked.dispose();parked.copy(bake());}
}
export { markings, upgradeAll };
export default { markings, upgradeAll };
