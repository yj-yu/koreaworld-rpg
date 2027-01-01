import assert from 'node:assert/strict';
import * as T from '../src/three-ns.js';
import {batch} from '../public/airports/geometry.js';
import {terminalInterior} from '../public/airports/terminal.js';
import {kioskX,bagDropX} from '../public/airports/kiosk.js';

const labels=[],lights=[],doors=[],skip={quad(){}};
const security=batch(T,new T.Group(),new T.MeshStandardMaterial({vertexColors:true}));
terminalInterior({t:{door:0,u:1,v:0}},{
  pt:(_,x,z,y)=>[x,y,z],
  label:(text,points,board)=>labels.push({text,points,board}),
  box:(_,x,z,w,l,y,h)=>doors.push({x,z,w,l,y,h}),
  light:{quad:(...args)=>lights.push(args.slice(0,4))},
  security,trim:skip,panes:skip,sleeve:skip,barrier:skip,lightbox(){}
});

for(const [pattern,offset] of [[/셀프 수속.*Check-in/,kioskX],[/수하물 위탁.*Bag Drop/,bagDropX]]){
  const signs=labels.filter(s=>pattern.test(s.text));
  assert.equal(signs.length,2);
  assert.equal(signs[0].text,signs[1].text,'one atlas cell for both lanes');
  for(const side of [-1,1]){
    const x=side*offset;
    const {points:[left,right,top],board}=signs.find(s=>Math.sign(s.points[0][0])===side);
    assert.ok(board&&left[0]<right[0],'readable from the entrance');
    assert.ok(Math.abs((left[0]+right[0])/2-x)<1e-6);
    const backing=doors.find(box=>box.x===x&&box.y===left[1]&&box.w>1);
    assert.ok(backing&&left[2]>backing.z+backing.l/2,'text clears the supporting panel');
    assert.ok(Math.abs(top[1]-backing.y-backing.h)<1e-6);
    if(offset!==bagDropX)continue;
    // At the near end of the bag-drop zone, fit the full sign into a
    // portrait 390 by 844 viewport with a 66° vertical field of view.
    assert.ok(backing.w/2 < (13.27-left[2])*Math.tan(33*Math.PI/180)*390/844);
    const screen=lights.filter(face=>face.every(([u,y,z])=>Math.abs(u-x)<.3&&
      y>=1.18&&y<=1.65&&z>11.68&&z<11.70));
    assert.equal(screen.length,7,'screen and bag glyph use only front faces');
  }
}
assert.equal(labels.filter(s=>s.text==='↑   탑승구   Gate 01').length,2,
  'the stairs and the upper lounge share the same gate cell');
console.log('Bilingual regional kiosk and baggage signs passed');
