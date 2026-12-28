// Assemble the two Blender detail sets and relight the two foyers in one draw.
// No additional night pass. See gen_hero_culture_gangneung_arts.py.
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { bakeEntryLight, glass } from '../../lib/entry-light.mjs';
import { createLeveled, exportLeveled } from '../../lib/leveled-kit.mjs';
import { markHeritageGlb } from '../../lib/heritage-watermark.mjs';

const id = 'culture-gangneung-arts';
const root = resolve(import.meta.dirname, '../../..');
const { abs, cos, exp, max, min } = Math;
const pool = (x,r) => exp(-(x*x)/(r*r));
const band = (v,a,b,r) => pool(max(a-v,0,v-b),r);

// The historical hall is warm below the deep eave. The new hall catches a
// cooler wash on the high glazing, with the brightest light at the doors.
function lights(x,y,z,r,g,b) {
  const column = band(x,-61.6,-20.42,.35)*band(z,-4.65,3.4,.97);
  const hall = column*band(y,2.04,7.81,.32);
  const door = pool(x+41,4.32);
  const front = band(z,29.5,32.99,.39)*band(x,-10.81,28.7,.63);
  const side = band(x,-10.92,-7.48,.52)*band(z,-6.4,30.5,.88);
  const lobby = max(front,side)*band(y,-.11,4.28,.32);
  const clear = glass(r,g,b) || b>r*1.1 && g>r*1.05;
  const corner = pool(z-21.6,5.18)*band(x,-11.28,-7.29,.4);
  const amber = r>g*1.05 && g>b*1.08;
  let warm = hall*(.048+.132*door)*(.42+.58*pool(z+3.63,2.74));
  let cool = hall*.017;
  if (clear) {
    const leaf = max(pool(x+9.12,.043),pool(z+2.96,.043));
    const panel = max(pool(x+7.5,.034),pool(z-29.5,.034));
    warm += hall*door*(.035+.14*leaf);
    warm += lobby*(.05*panel+.23*corner*leaf)*(.31+.69*pool(y-2.6,1.5));
    cool += lobby*(.056+.027*cos(x*3.11+z*.8))*(.04+.62*panel+.54*leaf);
  }
  warm += lobby*(.008+.024*corner+.026*pool(y-4.19,.4));
  warm += .21*band(y,2.95,4.21,.18)*lobby*(amber ? 1 : .075);
  // The vertical showcase surrounds stay dark. Leave their glass legible.
  cool += pool(z-29.89,.029)*band(y,.45,2.64,.13)*band(x,-3.8,17.38,.05)*.066;
  const curtain = band(y,5,19.9,.1)*max(pool(x+8.4,.45),pool(z-30.4,.42))*band(x,-8.7,28.7,.14);
  if (clear) {
    const pane = max(pool(x+8.4,.03),pool(z-30.4,.03));
    cool += pane*curtain*(.02+.029*cos(x*.85+z*.7)**2+.06*pool(y-5,3));
    warm += pane*curtain*pool(y-10.4,6)*(.005+.03*cos((x-.7*z)*1.15)**4);
  }
  warm += .055*pool(y,.22)*pool(x+10,2.63)*pool(z-21.3,6.3);
  const steps = band(x,-48.4,-33.6,.27)*band(z,4.6,17,.22)*band(y,0,2.49,.3);
  warm += steps*(.016+.042*pool(abs(x+41)-6.7,.83));
  // Keep the original two small Hangul signs readable. Letters and lamps
  // have distinct colours and sit on different planes from the white stone.
  if (r>.72 && g>.72 && b>.69 &&
      ((abs(x+10.82)<.09 && y>4.31 && y<5.31) || (abs(z-30.56)<.1 && y>15))) {
    warm += .25;
    cool += .14;
  }
  if (r>.83 && g>.62 && amber && (y>4.12 || x<-30)) warm += .48;
  return [warm,cool];
}

export async function finishArts(doc) {
  const nodes = doc.getRoot().listNodes();
  if (nodes.length===1 && nodes[0].getExtras().everyDevice) return;
  if (!nodes.some(n=>n.getName()==='Close profiles')) throw Error('Run the arts centre Blender script first');
  const model = createLeveled({flat:'all', matte:{rough:.55, metal:.05}});
  for (const node of nodes) {
    const close = node.getName().startsWith('Close ');
    const builder = close ? model.d : model.b;
    for (const p of node.getMesh().listPrimitives()) {
      const positions = p.getAttribute('POSITION'), normals = p.getAttribute('NORMAL');
      const colour = p.getAttribute('COLOR_0'), indices = p.getIndices().getArray();
      const rgb = Array.from({length:colour.getCount()},(_,i)=>colour.getElement(i,[]).slice(0,3));
      const added = builder.pushIndexedMesh(0,positions.getArray(),normals.getArray(),rgb,indices);
      if (3*added !== indices.length) throw Error('Invalid Blender triangle in '+node.getName());
    }
  }
  const finish = art => bakeEntryLight(art,id+'_panel',lights);
  const metrics = await exportLeveled({...model, everyDevice:true, fineMargin:155}, id,
    {root:resolve(root,'public'), finish});
  metrics.bytes = markHeritageGlb(id,resolve(root,'public/models/heroes/'+id+'.glb'));
  console.log(metrics);
}

function survey(meta) {
  const coll = [
    [-7.59,28.6,-7.27,29.58,22.6],
    [-8.4,-7.49,-7.2,.8,5.01],
    [-9.22,-7.48,17,26.2,3.71],
    [27.68,28.6,29.58,30.4,4.25],
    [-9.4,29.6,-7.2,44,0],
    [-15.2,24.8,-30.8,-10.3,33], [-6.9,26,-10.3,-7.2,17], [0,27,-44,-30.8,24],
    [-57,-23.5,-31,-10.5,17.5], [-60,-25,-46,-31,14.5], [-68,-57,-40,-13,10.5],
    [-61.5,-20.5,-10.5,-4.22,14.6], [-43.15,-38.85,-4.22,-2.83,6.26],
    [-61.5,-20.5,-4.22,4.6,2.1], [-61.5,-49.4,4.6,15,2.106],
    [-32.6,-12.5,4.6,15,2.106], [-49,-33,8.4,14,.9],
    [-49,-9.4,17,31.4,0], [-32.9,-9.4,15,17,0], [-12.5,-9.4,4.6,15,0],
    [-48.14,-47.5,4.6,8.4,2.52], [-34.5,-33.86,4.6,8.4,2.52],
    [-48.64,-48,14,17,1.32], [-34,-33.36,14,17,1.32],
    [-49.4,-47.5,4.6,14,.9], [-34.5,-32.6,4.6,14,.9],
    [-49.4,-48.64,14,17,.9], [-33.36,-32.6,14,17,.9],
    [-61.48,-48.18,4.43,4.53,2.93],[-33.82,-20.58,4.43,4.53,2.93],
    [-9.39,29.55,43.62,43.96,1.05], [29.2,29.54,24.235,43.69,1.05],
    [-9.39,-9.05,31.3,43.8,1.05],
  ];
  const box = (x,z,r,h) => [x-r,x+r,z-r,z+r,h];
  for (let i=0;i<=9;i++) coll.push(box(-60+i*38/9,.35,.623,7.71));
  for (const x of [-52.5,-30.6]) coll.push(box(x,15.47,.115,7.1));
  for (const x of [-48.58,-33.42]) coll.push(box(x,13.18,.106,2.02));
  for (let i=0;i<3;i++) coll.push([-11.69,-9.61,4.774+i*3,7.291+i*3,1.73]);
  for (let i=0;i<4;i++) coll.push([-3.81+i*6.48,-2.09+i*6.48,29.58,29.89,2.88]);
  const viewWalls = [
    [-43.15,-38.85,-4.22,-2.64,5.58,6.26],
    [-10.8,28.6,29.5,33,4.18,5.36], [-10.8,-7.5,.8,29.5,4.18,5.36],
    [-8.51,28.6,-7.2,30.5,4.95,20.3], [-61.5,-20.5,-4.3,3.2,7.52,14.6],
  ];
  const c=cos(meta.ry), s=Math.sin(meta.ry), round=n=>+n.toFixed(7);
  const world = ([x,z]) => [round(c*x+s*z),round(c*z-s*x)];
  // Collision rectangles are local. Platform vertices and both derivatives
  // of a slope are world aligned, measured from the plaza reference.
  const plat = [];
  function floor(l,r,a,b,y=0,gradient=0,toe=0,step=0) {
    const pts = [[l,a],[r,a],[r,b],[l,b]].map(world);
    const slope=[y,round(c*gradient),round(-c*toe)];
    if (gradient) slope.push(round(s*gradient),round(-s*toe));
    if (step) slope.push(step);
    plat.push({pts,slope});
  }
  floor(-61.5,-20.5,-4.4,4.6,2.1);
  floor(-47.5,-34.5,4.6,8.4,1.05,-1.2/3.8,8.4,.15);
  floor(-49.4,-32.6,8.4,14,.9);
  floor(-49.4,-48.14,4.6,8.4,.9);
  floor(-33.86,-32.6,4.6,8.4,.9);
  floor(-49.4,-48.64,14,17,.9,-.3,14);
  floor(-33.36,-32.6,14,17,.9,-.3,14);
  floor(-48,-34,14,17,.15,-.3,17,.15);
  floor(-49,-9.4,17,31.4);
  floor(-32.9,-9.4,15,17);
  floor(-12.5,-9.4,4.6,15);
  floor(-9.4,29.6,-7.2,44);
  floor(-49,-9.4,31.4,44,0,-.12,31.4);
  floor(-23,-9.4,44,55,0,-.12,31.4);
  // The uncut approach cell (169230,-22800) stays outside the 21 edits.
  // Raise the plaza by 53 cm here to join both terrain resolutions.
  return {...meta,groundOffset:[46.0287681,15.3142,-.53],coll,walkSlope:true,plat,
    viewColl:coll.map((_,i)=>i),viewWalls};
}

export function registerArts() {
  for (const [file,field] of [['scripts/regional-landmarks/gangwon/gangneung-coast.json','landmarks'],
                             ['public/data/landmarks-meta.json','meta']]) {
    const path=resolve(root,file), text=readFileSync(path,'utf8');
    const item=JSON.parse(text)[field].find(r=>(r.meta||r).id===id);
    const before=JSON.stringify(item.meta||item), at=text.indexOf(before);
    if (at<0 || at!==text.lastIndexOf(before)) throw Error('Expected one arts venue in '+file);
    const after=JSON.stringify(survey(item.meta||item));
    if (after!==before) writeFileSync(path,text.slice(0,at)+after+text.slice(at+before.length));
  }
  // The existing yard outline protects the columns. One short return
  // keeps parked cars clear of the west corner of the new sloped walk.
  const trees=resolve(root,'public/data/landmark-tree-clear.json');
  const zones=JSON.parse(readFileSync(trees,'utf8'));
  const spot=[37.7718353,128.8959412,3.2,'강릉아트센터 광장 접속부'];
  const tree=zones.circles.findIndex(c=>c[3]===spot[3]);
  zones.circles[tree<0 ? zones.circles.length : tree]=spot;
  writeFileSync(trees, JSON.stringify(zones,null,2)+'\n');

  // Reference cell (169210,-22810) below the junction of the two walks.
  // Only remove high terrain where real DEM data exist. Leave the low
  // detail hillside, roads and neighbouring tile edges untouched.
  const cuts = [[-2,3],[-1,-6],[103,8],[104,5],[105,1],[106,3],[208,19],[209,7],[210,2],[211,3],[313,27],[314,15],[315,3],[316,-3],[317,3],[418,26],[419,14],[420,8],[421,7],[523,31],[524,21]];
  const atlas=resolve(root,'public/data/korea-atlas.json');
  const data=JSON.parse(readFileSync(atlas,'utf8')), list=data.cfg.pads;
  const row=[169,-23,2228,cuts,1,[],[],null,[],1];
  const n=list.findIndex(([x,z,k])=>x===169 && z===-23 && k===2228);
  list[n<0 ? list.length : n] = row;
  writeFileSync(atlas, JSON.stringify(data)+'\n');
}
