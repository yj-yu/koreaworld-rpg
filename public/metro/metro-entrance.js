import { entrySlope } from './metro-concourse.js';
import { facilities } from './seoul-facilities.js';
import { phase as beltPhase, LANE, TREAD } from './metro-escalator.js';
export { beltPhase };

export function roofCode(station,exit,type) {
  const slope=entrySlope({s:station,number:exit?.[3],pin:exit});
  return type+(slope<0?0:slope>0?16:32);
}
export function exitProfile(station,exit) {
  const ref=exit?.[3], row=facilities[station.name]?.roof?.[ref];
  // The two pins labelled 1 at Seoul Station cannot both be identified
  // from the inventory alone. Keep duplicate and unknown refs estimated.
  if (!row || station.regional || station.exits.filter(e=>e[3]===ref).length!==1)
    return {type:7,width:1};
  // Stay inside the footprint cleared by fitEntrance. Width is a ratio
  // applied to the portal, walking trigger and structure, never the depth.
  const width=row[1]?Math.min(1,Math.max(.76,row[1]/3.76)):1;
  return {type:station.name==='강변' && ref==='4'?8:row[0],width};
}

// Shared topology for all entrances. The geometry tag distinguishes the
// head frame (present even without a canopy), roof, mullions and trim.
// Instance attributes keep the existing two draw calls for the street.
export function entranceShell(T,boxes,meta,banner,numbers) {
  const steel=0xaab3b7, dark=0x283139, light=0xd0d7d7;
  const parts=[],panes=[],tags=[],glassTags=[];
  function add(tag,...specs) {for(const spec of specs){parts.push(spec);tags.push(tag);}}
  function pane(tag,...specs) {for(const spec of specs){panes.push(spec);glassTags.push(tag);}}
  // The kerb, glazing and ribs across the rear belong only to a
  // descending stairwell. Surface exits open into a walk-through gallery.
  for(let i=0;i<17;i++) add([2,5,10,11].includes(i)?6:0,meta.canopy[i]);
  add(0,
    [3.98,.58,.21,0,2.86,-2.88,dark],[4,.047,.241,0,3.16,-2.88,steel],
    [4,.043,.245,0,2.55,-2.88,0xff00ff],
    [3.3,.017,.36,0,.091,-2.79,0xe4b846]);
  for(let j=-4;j<=4;j++) add(0,[.018,.013,.35,j*.358,.1,-2.79,0xbb9228]);
  for(const s of [-1,1]) {
    const x=1.78*s;
    add(0,[.227,2.62,.274,x,1.312,-2.799,steel],
      [.236,.32,.287,x,.16,-2.799,dark],[.118,2.13,.022,x,1.443,-2.94,light],
      [.162,.28,.035,x,1.34,-2.963,dark],[.105,.085,.04,x,1.39,-2.968,0xfac632],
      // Stainless channel for the flood boards: 60 cm of boards as at the
      // low-lying Seoul stations, above a sill (section estimated).
      [.045,.78,.14,s*1.644,.54,-2.8,0xc3cacd],[.01,.77,.052,s*1.619,.545,-2.8,dark]);
    // The escalator rails come up to the pavement at the lip.
    for(const x of [.345,1.4]) add(6,[.09,.09,1.75,s*x,.46,-1.84,dark,Math.atan2(.17,.30)]);
    add(1,[.123,.15,5.68,x,2.715,-.01,dark],[.053,.09,5.68,s*1.868,2.75,-.01,steel],
      [.082,.026,4.92,s*.996,2.646,.06,0x00ff00]);
    add(1,[.115,1.76,.13,x,1.84,2.609,steel]);
    add(2,[.044,.051,5.22,s*1.731,1.48,.03,steel]);
    for(const z of [-2.52,-.83,.86]) {
      add(2,[.107,1.749,.106,s*1.729,1.834,z,steel],
        [.027,1.652,.12,s*1.668,1.822,z,dark]);
    }
    pane(2,[.034,1.695,5.16,s*1.727,1.836,.03,0x829ba1]);
    add(3,[.34,3.829,1.9,s*1.857,1.903,1.93,0xa0533b],
      [.41,.38,2.01,s*1.827,.19,1.9,0x545756]);
  }
  add(6,[.6,.8,1.75,0,.02,-1.84,light,Math.atan2(.17,.30)]);
  // Split the roof and end ribs so older bowed sheets have a real arc.
  for(let j=0;j<8;j++) {
    const x=(j-3.5)*.482;
    pane(4,[.483,.043,5.72,x,2.84,-.055,0x739998]);
    for(const z of [-2.56,.03,2.64]) add(4,[.483,.102,.11,x,2.765,z,steel]);
  }
  add(8,[.083,1.736,.105,0,1.823,2.62,steel],[3.48,.046,.08,0,1.48,2.63,steel]);
  pane(8,[3.39,1.69,.035,0,1.834,2.61,0x69959e]);
  add(3,[4.06,.76,1.85,0,3.426,1.93,0xac5c40],[4.1,.126,1.96,0,3.84,1.93,steel],
    [3.53,.12,.15,0,2.70,2.625,0x34434c]);
  for(let i=-4;i<=4;i++) add(9,[.053,1.78,.06,i*.43,1.869,2.526,light]);
  add(3,[4.07,.15,1.933,0,3.03,1.92,light],[3.57,.175,.28,0,2.79,2.59,steel],
    [3.54,.17,4.03,0,2.905,-.72,0x778181]);
  for(let j=0;j<5;j++) add(3,[4.07,.012,.018,0,3.18+j*.136,1.,0x874331]);
  for(const s of [-1,1]) add(3,[.129,2.83,.15,s*1.673,1.417,.96,steel]);
  // Instances flagged as elevated show a rising first flight through
  // the head frame. Keep the tactile strip and real exit number level.
  // The belt into the station keeps to the right as seen from the street.
  for(let i=-1;i<=10;i++) for(const lane of [1,-1]) {
    const z=-2.6+(i+.5)*.42, y=(i+1)*.225;
    if(i===(lane>0?10:-1)) continue;
    add(lane>0?10:11,[2*TREAD,.23,.422,-lane*LANE,y-.115,z,i%2?0x7d878d:0x929ca2]);
  }
  add(5,[3.12,.19,1.05,0,2.155,2.115,0x969ea1]);
  add(5,[.68,.8,4.77,0,1.5,-.5,light,-Math.atan2(2.25,4.2)],
    [.76,.08,4.77,0,1.98,-.5,dark,-Math.atan2(2.25,4.2)]);
  for(const s of [-1,1]) add(5,[.09,.08,4.77,s*1.4,1.98,-.5,dark,-Math.atan2(2.25,4.2)],
    [.09,.08,1.05,s*1.4,3.135,2.11,dark]);
  // Level access has a threshold, a recessed vestibule and glazed
  // entrance doors. No cut in the pavement or descending handrails.
  add(7,[3.16,.062,5.1,0,.046,-.04,0x959b9c],
    [.34,.017,4.94,0,.085,-.11,0xe4b846],
    [3.29,.34,.18,0,2.38,2.13,dark],[3.03,.085,.12,0,2.21,2.019,0xf2f6f3]);
  for(const s of [-1,1]) {
    add(7,[.105,2.27,.16,s*1.52,1.14,2.13,dark],
      [.062,2.24,.085,s*.94,1.13,2.13,steel],[.55,.16,.09,s*1.21,1.02,2.13,0xe4b846]);
    pane(7,[.52,2.08,.035,s*1.22,1.12,2.14,0x587b84]);
  }
  function tag(g,ids) {
    const a=new T.BufferAttribute(new Float32Array(g.attributes.position.count),1);
    ids.forEach((id,i)=>a.array.fill(id,i*36,i*36+36));
    if(ids===tags) a.array.fill(2,a.count-12);
    return g.setAttribute('aPart',a);
  }
  return {solid:tag(boxes(parts,banner.concat(numbers)),tags),glass:tag(boxes(panes),glassTags)};
}

export const roofVertex=[
  ['common','attribute float aPart,aRoof;uniform float beltPhase;'],
  ['begin_vertex',`
    float roof=mod(aRoof,16.);
    bool up=aRoof>=16. && aRoof<32.;
    if (aPart==5.) {
      if(!up) transformed=vec3(0.);
    }
    else if (aPart>9.5) {
      // Escalator steps slide under the landing at the top and the kerb below.
      if(!up) transformed=vec3(0.);
      else {
        transformed.yz+=(aPart>10.5?-1.:1.)*beltPhase*vec2(.225,.42);
        transformed.y=min(transformed.y,2.245);
      }
    }
    else if (aPart==6.) { if(aRoof>=16.) transformed=vec3(0.); }
    else if (aPart==8.) { if(aRoof>=16. || roof<.5 || roof==5. || roof==8.) transformed=vec3(0.); }
    else if (aPart==9.) { if(aRoof>=16. || roof!=8.) transformed=vec3(0.); }
    else if (aPart==7.) { if(aRoof<32.) transformed=vec3(0.); }
    else if ((roof<.5 && aPart>.5) || (aPart==3. && roof!=8.) ||
        (aPart==2. && (roof==5. || roof==8.))) transformed=vec3(0.);
    else if(aPart==4.) {
      float f=position.x/1.928;
      if(roof==1.) transformed.y+=.374*(1.-f*f);
      if(roof==2.) transformed.y+=.22*(1.-abs(f));
      if(roof==4.) transformed.y+=.34*(.5-position.z/5.8);
      if(roof==5.) transformed.y+=.11*(1.-f*f);
    }
    if(up && aPart!=5. && aPart<9.5 && transformed.z> -2.6) {
      float rise=clamp((position.z+2.6)/4.2,0.,1.)*2.25;
      if(position.y>.12 || abs(position.x)>1.55) transformed.y+=rise;
    }
    if(roof==4. && aPart==1.) transformed.y+=.34*(.5-position.z/5.8);
    if(roof==4. && aPart==2. && position.y>2.51) transformed.y+=.34*(.5-position.z/5.8);
  `]
];
