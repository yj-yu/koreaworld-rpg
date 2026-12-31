// Transient corrections to the two existing street rigs. Pose the original
// clip with and without the requested motion. Only changed joint chains
// cross the private link. Gameplay stays in the original simulation.
import * as THREE from 'three';
import { createBody } from '../../../public/people/pose.js';
import { createPoser } from '../../../public/people/poser.js';
import { at,umbrellaGrip } from '../../../public/people/gestures.js';
import { actions,cues } from './conversations.mjs';
import { armRoom } from './arm-room.mjs';
import { exchangeTarget,grip,holdsPhone } from './handset.mjs';

export const armJoints=['L','R'].flatMap(s=>['Shoulder','UpperArm','LowerArm','Wrist'].map(n=>n+'.'+s));
export const fittedJoints=armJoints.concat(['L','R'].flatMap(s=>['Index','Middle','Ring','Pinky','Thumb']
  .flatMap(name=>Array.from({length:name==='Thumb'?3:4},(_,i)=>name+(i+1)+'.'+s))));
export const stanceJoints=['Hips','Abdomen','Torso','Chest','Neck','Head',
  'UpperLeg.L','LowerLeg.L','Foot.L','UpperLeg.R','LowerLeg.R','Foot.R'];
export const fittedStance=stanceJoints.concat('Toe.L','Toe.R');
const quantum=4096;
const motion=new WeakMap();
const carry={w:1,run:o=>o.fingers(o.side,'phone')};
const pinch={run:o=>o.fingers(o.side,'pinch')};

function touch(point,side,t,w,scale,fitted) {
  const {x,y,z,palm,height,width,fingers,hand}=point;
  const h=fitted?scale:scale*height,d=fitted?scale:scale*width;
  const arg={point:[x/d,y/h,z/d],palm,fingers:fingers||[0,1,0],hand:hand||'palm',via:point.via};
  if (point.pole) {
    arg.pole=point.pole;
    return {side,w:point.weight??Math.min(1,w/.8),run:o=>o.hand(o.side,arg)};
  }
  return at('touch',t,{side,w:point.steady?Math.min(1,w/.53):w,arg});
}

// The fitted head is rigid. Send the same basis as wear.mjs for the
// duration of a bend, including its new pivot for the adjoining skin.
function headPose(body) {
  const m=body.joint('Head',new THREE.Matrix4()).elements,bytes=Buffer.alloc(48);
  const values=[m[10],-m[8],-m[9],-m[2],m[0],m[1],-m[6],m[4],m[5],-100*m[14],100*m[12],100*m[13]];
  for (let i=0;i<12;i++) bytes.writeFloatLE(values[i],4*i);
  return bytes;
}

function offsets(joints,posed,rest) {
  const bytes=Buffer.alloc(joints.length*24);
  let offset=0;
  for (const joint of joints) for (let i=joint;i<joint+12;i++) {
    const value=Math.round((posed[i]-rest[i])*quantum);
    if (!(Math.abs(value)<=6*quantum)) throw Error('Invalid gesture movement');
    bytes.writeInt16LE(value,offset);offset+=2;
  }
  return bytes;
}

// Keep both feet planted. The original stoop gets the actor close, then
// flex a little further to reach the actual phone between the knees.
function recover(o) {
  // Shift the weight toward the toes before extending the arm. A shorter
  // reach should come from the knees, without stretching the wrist.
  o.hips(0,-.165*o.leg,.02*o.scale);
  // Bring the reaching shoulder forward while keeping the face over
  // the phone. Open that knee a little more than the supporting one.
  const turn=o.side==='L'?-.4:.4;
  o.spine(.45,turn);o.head(-.13,-turn*.5);
  for (const s of ['L','R']) {
    const bone='Foot.'+s,spread=s===o.side?.8:.42;
    o.foot(s,o.joint(bone).slice(),o.turned(bone),o.w,[s==='L'?spread:-spread,0,1]);
  }
  if (o.arg.brace) o.hand(o.other,{at:'knee',level:true,off:[.045,.03,.025],palm:[0,-1,0],
    fingers:[-.22,-.35,.94],pole:[1,.2,-.35],hand:'loose'});
  // Keep the occupied hand beside the knee without opening the grip.
  else o.hand(o.other,{at:'air',level:true,via:'wrist',off:[.4,-.3,.35],keep:true,
    palm:[-1,0,0],fingers:[0,-.45,1],pole:[1,-.7,0]});
  // Route the forearm in front of the knee on the way down and back.
  // The arc vanishes at both ends so the fingertip meets the real mark.
  const [x,y,z]=o.arg.point,arc=4*o.w*(1-o.w)*o.scale;
  o.hand(o.side,{point:[x,y+.16*arc,z+.35*arc],via:'index',palm:[-.4,-.8,0],
    fingers:[-.1,-.9,.5],pole:[.2,1,-.3],hand:'loose'});
}

// The earpiece is about 6 cm above the centre of the phone. Aim
// the grip below and ahead of it, with the mouthpiece by the cheek.
// The hand follows the body scale, the phone keeps its physical size.
function handCall(o) {
  const {width,height,yaw,bend,pivot,scale,fitted}=o.arg;
  const sign=o.side==='L'?1:-1,turn=sign*yaw;
  // Turning to the phone shortens the distance from the shoulder.
  // Bring the wrist forward to give the forearm room. In props.js
  // the long axis is atan(.42) ahead of the fingers.
  const tilt=.73+.8*Math.min(.7,Math.max(0,turn));
  const a=Math.sin(tilt-.3976),b=Math.cos(tilt-.3976);
  const ear=o.spot('ear.'+o.side);
  const x=.085*o.scale+.011/width,z=(.06/width+.02)*Math.sin(tilt)+.014*o.scale*a;
  const y=-(.06/height+.02)*Math.cos(tilt)-.014*o.scale*b;
  // A crowd face turns inside the walking clip. KoopFaces then
  // nods it a quarter turn further than the arm. A fitted head turns
  // and nods about its own pivot after the step (KoopCloseup).
  const pitch=fitted ? 1.25*bend : pivot ? .25*bend : 0;
  const C=Math.cos(pitch),S=Math.sin(pitch);
  const c=Math.cos(turn),s=Math.sin(turn),u=fitted?1:c,v=fitted?0:s;
  const [px,py,pz]=fitted?o.joint('Head'):[0,(pivot?.[2]||0)/scale,(pivot?.[1]||0)/scale];
  function rotate(axis,point=false) {
    let [x,y,z]=o.along('Head',axis);
    if (point) { x+=ear[0]-px;y+=ear[1]-py;z+=ear[2]-pz; }
    const up=C*y-S*z,front=S*y+C*z;
    const X=fitted?c*x+sign*s*front:x,Z=fitted?c*front-sign*s*x:front;
    return point?[X+px,up+py,Z+pz]:[sign*X,up,Z];
  }
  o.hand(o.side,{point:rotate([sign*(u*x+v*z-.085*o.scale),y,u*z-v*x],true),via:'grip',hand:'phone',
    palm:rotate([-sign*u,0,v]),fingers:rotate([-sign*a*v,b,-a*u]),pole:[.58,-1,.2]});
}
// Read with one hand, leaving the other free to follow the gait.
function handRead(o) {
  const [x,y,z]=o.joint('Head'),k=o.scale;
  o.hand(o.side,{point:[x+(o.side==='L'?.055:-.055)*k,y-.245*k,z+.365*k],via:'grip',hand:'phone',
    palm:[-.135,.657,-.742],fingers:[-.36,.69,.627],pole:[.35,-1,-.17]});
}
function handset(name,side,w,arg) {
  return {side,w,arg,run:name==='call'?handCall:handRead};
}

function solver(bank,rig,fitted) {
  const {bones,leg,bodyY,scale,clips}=rig;
  const body=createBody(THREE,bank,{bones,leg,bodyY,seed:rig.seed,age:rig.age});
  const relax=armRoom(body,rig.rest);
  const poser=createPoser(bank,{bones:body.bones,list:bones,leg,bodyY});
  const joints=(fitted?fittedJoints:armJoints).map(name=>body.names.indexOf(name)*12);
  if (joints.some(j=>j<0)) throw Error('Missing arm joint');
  const rest=new Float32Array(bones.length*12),posed=new Float32Array(rest.length);
  const walk=bank.clips.get(clips.walk),idle=bank.clips.get(clips.idle);
  const run=bank.clips.get(clips.run);
  // The four standing phone rows use standScreen on the street rig.
  // Fitted outfits have the same idle clock, with sixteen plain rows.
  const screen=fitted?idle:bank.clips.get('standScreen');
  const clip=mode=>mode===-1?screen:mode===2?run:mode?walk:idle;
  const phase=(mode,p)=>mode>0?p:.6*(1-Math.cos(Math.PI*2*p))/clip(mode).T;
  const spine=['Body','Hips','Abdomen','Torso','Chest'].map(k=>[body.bones[k],new THREE.Quaternion()]);
  const start=new THREE.Vector3();
  const stance=(fitted?fittedStance:stanceJoints).map(name=>body.names.indexOf(name)*12);
  const canBend=stance.every(j=>j>=0);
  let blend,phone,leaflet,skewer,umbrella,cup,bag,tote;
  return (row,gait,name,side,t,w,contact,prior,phones,load)=>{
    if (contact?.stance && !canBend) return;
    const [,frac,from,before,fade]=gait;
    const walking=row<16?1:row>=32?2:row>=20?-1:0;
    const p=(row-(walking===1?0:walking===2?32:walking===-1?20:16)+frac)/(walking>0?16:4);
    if (!clip(walking) || fade && !clip(from)) return;
    // The PC crowd and fitted outfits sample the same stride. Never let
    // a previous caller's hand or a different wardrobe affect this one.
    const play=neutral=>{
      const current=neutral && walking===-1?0:walking,last=neutral && from===-1?0:from;
      body.play(clip(current),phase(current,p),fade?clip(last):null,
        fade?phase(last,before):0,1-(fade||0));
      relax((current===0 || fitted && current===-1?1-(fade||0):0)+
        (last===0 || fitted && last===-1?fade||0:0));
    };
    play();
    poser.apply({},[]);
    body.world(0,0,0,0,scale);
    body.write(rest,0);
    let device;
    const paper=name==='flyer',snack=name==='snack',rain=name==='umbrella';
    if (phones && (!load || bagPartner(name,contact?.folded))) {
      if (name==='cup') device=cup??=grip(body,bones,scale,'cup');
      else if (rain) device=umbrella??=grip(body,bones,scale,'umbrella');
      else if (snack) device=skewer??=grip(body,bones,scale,'skewer');
      else if (paper) device=leaflet??=grip(body,bones,scale,'flyer');
      else device=phone??=grip(body,bones,scale);
      if (contact?.transfer || contact?.ground) device.startPass(side);
    }
    for (const [bone,q] of spine) q.copy(bone.quaternion);
    start.copy(body.bones.Body.position);
    // standScreen already lifts the arm during a short stride fade.
    // Keep the sampled base for the offsets, but reach from relaxed
    // shoulders once, at the pace of the hand rather than the feet.
    const neutral=!fitted && (walking===-1 || fade && from===-1);
    if (neutral) play(true);
    // Street selfies include a second person. Keep the same wrist
    // angle through the start of the transition to reviewing the shot.
    const dual=contact?.right?.phone;
    const gripping=(contact?.device || dual) && {yaw:contact.yaw||0,bend:contact.bend||0,pivot:rig.pivot,scale,fitted,
      width:scale*(fitted?1:contact.width),height:scale*(fitted?1:contact.height)};
    const opts={side:side<0?'L':'R',w:prior?1:w};
    if (name==='selfie') opts.arg={pair:true};
    if (name==='map_point') opts.arg={age:t*2};
    if (name==='knocked_down' && t>1) opts.off=t-1;
    if (contact?.spare!=null) opts.arg={one:contact.spare===1,none:contact.spare===0};
    if (contact?.impact) {
      const {offer}=contact.impact;
      if (offer) {
        offer.height=scale*(fitted?1:contact.height);
        offer.width=scale*(fitted?1:contact.width);
      }
      opts.arg=contact.impact;
    }
    const change=prior || dual && contact.right.previous;
    if (change) {
      // Solve both poses from the same step. A wave leans the spine,
      // which would otherwise displace the target of the reaching arm.
      blend??=(fitted?fittedJoints:armJoints).map(k=>({
        right:k.endsWith('.R'),q:body.bones[k].quaternion,from:new THREE.Quaternion(),to:new THREE.Quaternion()
      }));
      const before=gripping?handset(change.name,dual?'R':opts.side,change.w,gripping):
        at(change.name,change.t,{side:opts.side,w:change.w,arg:change.name==='selfie'?{pair:true}:undefined});
      poser.apply({},[before]);
      for (const joint of blend) joint.from.copy(joint.q);
      play(neutral);
    }
    const holding=phones && !load && name!=='cup' && !rain && !paper && !snack && !contact?.transfer && !contact?.ground && !holdsPhone(name);
    const gripSide=holding && name==='thumb_up'?1:side;
    const pose=holding?[{...carry,side:gripSide<0?'L':'R'}]:[];
    // A wave can turn the spine temporarily. Solve the occupied wrist
    // first, against the same shoulders as in the unaccompanied walk.
    if (load) pose.push(at(load===3?'tote':'bag',0,{side:'R',w:1}));
    if (gripping && !dual) pose.push(handset(name,opts.side,opts.w,gripping));
    else if (rain) {
      const {x,y,z,width,height}=contact;
      const d=fitted?scale:scale*width,h=fitted?scale:scale*height;
      pose.push(at('umbrella_share',0,{side:side<0?'L':'R',w,arg:{
        point:[x/d,y/h,z/d],axis:contact,unit:1/d,vertical:1/h}}));
    } else if (name==='cup') {
      const {u,ice,right}=contact;
      if (dual) pose.push(handset(right.name,'R',change?1:right.w,gripping));
      else if (right) pose.push(at(right.name,right.t,{side:'R',w:right.w}));
      const height=fitted?1:contact.height,width=fitted?1:contact.width;
      pose.push(at('cup',0,opts));
      // The mouth meets a straw or the front edge of a paper lid.
      // Offsets are metres on the existing mesh in people/props.js.
      contact.tilt=ice?-.43:-.56;
      if (u>0) pose.push({side:'L',w:u,run:o=>{
        const [x,y,z]=o.spot('mouth');
        const h=ice?.135:.064,d=ice?.008:-.035;
        const c=Math.cos(contact.tilt),s=Math.sin(contact.tilt);
        const q=contact.target=[x*scale+(ice?.006:0)/width,
          y*scale-(c*h-s*d)/height,z*scale+(.004-s*h-c*d)/width];
        o.hand('L',{point:[q[0]/scale+.014*o.scale,q[1]/scale+.007*o.scale,q[2]/scale+.0145*o.scale],
          palm:[-1,.06,-.08],fingers:[-.43,.47,.75],hand:'cup',via:'grip',pole:[.68,-1,.05]});
      }});
    } else if (snack) {
      // The immutable prop keeps its physical size even for a taller
      // street model. Fitted skeletons already include the body scale.
      const span=1/(scale*(fitted?1:contact.height));
      const width=fitted?1:contact.width/contact.height;
      pose.push(at(name,t,{...opts,arg:{span,width}}));
    } else if (paper) {
      // street-scenes.js holds the leaflet in a low cup pose. Extend
      // from it without opening the thumb and index finger in between.
      pose.push(at('cup',0,opts));
      if (t) pose.push({side:opts.side,w:w*t,run:o=>{
        const x=contact?.swing??0,z=Math.sqrt(1-x*x);
        o.hand(o.side,{off:[-.16+.78*x,-.22,.78*z],palm:[-.25,.95,0],
          fingers:[x-.05,.10,z],pole:[.4,-1,-.3],hand:'pinch'});
      }});
      pose.push({...pinch,...opts});
    } else if (contact?.ground) {
      const {x,y,z,width,height,brace}=contact;
      const d=fitted?scale:scale*width,h=fitted?scale:scale*height;
      // Clear the ground while the wrist rotates into and out of the grip.
      const edge=fitted?(side<0?.012:.009):.0165*rig.height*height;
      const clearance=edge+.52*(1-w)*w**6;
      // The director supplies a single weight for the descent and the
      // ascent. Evaluate the authored crouch at its planted middle pose.
      pose.push(at(name,1.2,opts),{...opts,run:recover,
        // The rigid hand rests on its edge. The fitted hands reach with
        // their fingertips, with different bends on either wrist.
        arg:{point:[(x+(fitted?.018:.012)*side)/d,(y+clearance)/h,(fitted?z:z-.02)/d],brace}});
    } else if (contact?.stance || contact?.spare!=null) pose.push(at(name,t,opts));
    else if (contact?.local) pose.push(at(name,t,{...opts,arg:{point:contact.local}}));
    else if (contact) {
      pose.push(touch(contact,opts.side,t,opts.w,scale,fitted));
      if (contact.via==='grip' && t>0 && t<1.6)
        pose.push(at('talk_hand',t,{side:side<0?'R':'L',w:.33*w*Math.sin(t*Math.PI/1.6)**2}));
      if (contact.other) pose.push(touch(contact.other,side<0?'R':'L',t,opts.w,scale,fitted));
    } else if (name) pose.push(at(name,t,opts));
    poser.apply({},pose);
    if (change) for (const {q,from,to,right} of blend) {
      to.copy(q);
      // Leave the walking arm or the steady drink untouched.
      if (!gripping || right===(dual || side>0)) q.slerp(from,1-(dual?contact.right.w:w));
    }
    // The original stance and FAC1 already articulate the spine. Keep
    // the shoulders attached there even if the recipe also leans forward.
    if (!contact?.stance) {
      for (const [bone,q] of spine) bone.quaternion.copy(q);
      body.bones.Body.position.copy(start);
    }
    body.world(0,0,0,0,scale);
    body.write(posed,0);
    if (contact?.stance) {
      contact.stance.push(offsets(stance,posed,rest));
      if (fitted) contact.stance.push(headPose(body));
    }
    if (device) {
      const target=contact && fitted?{...contact,height:1,width:1}:contact;
      if (target?.ground) target.lift=t>=1.25;
      phones.push(device.pose(gripSide,name,target,w));
      if (dual) {
        phone??=grip(body,bones,scale);
        phones.push(phone.pose(1,contact.right.name,null,contact.right.w));
      }
    }
    if (load) {
      const prop=load===3?(tote??=grip(body,bones,scale,'tote')):(bag??=grip(body,bones,scale,'handbag'));
      // At the join use both original stride phases. A shoulder strap
      // travels less than a hand grip. The lag and swing are estimates.
      const arc=(x)=>Math.sin((x-.09)*Math.PI*2);
      const swing=(walking===1?arc(p)*(1-fade):0)+(from===1 && fade?arc(before)*fade:0);
      phones.push(prop.pose(1,'bag',{arc:(load===3?.033:.083)*swing},1));
    }
    // Return finger ownership to the poser before the next actor.
    if (change) for (const {q,to} of blend) q.copy(to);
    return offsets(joints,posed,rest);
  };
}

function sample(bank,rig,fitted,row,gait,name,side,t,w,contact,prior,phones,load) {
  if (!rig || !(w || prior || phones)) return;
  if (!motion.has(rig)) motion.set(rig,solver(bank,rig,fitted));
  const solve=motion.get(rig);
  // Use the endpoint directly. A second solve and interpolation can
  // change the last bit of a quantized rotation at the handoff.
  if (prior && w===0) return solve(row,gait,prior.name,side,prior.t,prior.w,contact?.device?contact:null,null,phones,load);
  return solve(row,gait,name,side,t,w,contact,w===1?null:prior,phones,load);
}

// Two palms share a target in metres. Project it back through each person's
// yaw and proportions. The existing arm solver limits shoulder and wrist
// travel. Never shift a foot, stretch a limb or chase a departing partner.
function palms(frame,rigs,request,width,other,readFit) {
  const [i,code,side,t,w,,,j]=request;
  const action=actions[code-1],clasp=action==='take',hug=action==='hug';
  if (other?.[7]!==i || other[1]!==code || i===j || !Number.isInteger(j) ||
      frame.actors[j]?.[1]!=='citizen' || !clasp && !hug && action!=='high_five')
    throw Error('Unpaired greeting');
  const a=frame.actors[i],b=frame.actors[j];
  const height=a[8],k=b[8];
  if (!(height>=.4 && height<=2 && k>=.4 && k<=2)) return;
  const dx=b[3]-a[3],dz=b[5]-a[5],length=Math.hypot(dx,dz);
  if (hug ? !(length>.31 && length<.55 && Math.abs(a[4]-b[4])<.17) :
      !(length>.45 && length<1.32 && Math.abs(a[4]-b[4])<.24)) return;
  const x=dx/length,z=dz/length,c=Math.cos(a[6]),s=Math.sin(a[6]);
  const localX=x*c-z*s,localZ=x*s+z*c;
  const facing=Math.min(localZ,-x*Math.sin(b[6])-z*Math.cos(b[6]));
  if (facing<.8) return;
  const h=rigs.get(a[2].split('_')[0]).height*height;
  const bh=rigs.get(b[2].split('_')[0]).height*k;
  if (hug) {
    if (facing<.93 || Math.abs(h-bh)>.36 || length>.32*Math.min(h,bh)) return;
    // Let the taller person reach above the other person's elbows.
    // Break ties with the stable actor id, never the live draw order.
    const upper=h===bh?a[0]>b[0]:h>bh;
    const level=upper?.816:.645;
    const y=Math.min(a[4]+h*level,b[4]+bh*level)-a[4];
    const hand=s=>{
      // Open both arms before closing around the back. A palm wraps
      // closer to the body here than when supporting a walking friend.
      const lateral=s*(.123+.26*(1-w));
      const reach=length-shoulderDepth(frame,j,s,readFit,bh,.044)-(upper?.018:.024);
      return {
        x:localX*reach-localZ*lateral,y,z:localZ*reach+localX*lateral,
        height,width:height*width,palm:[-.12,-.05,-1],fingers:[-1,upper?-.18:.25,.09],
        pole:upper?[1,.11,.16]:[1,-.32,.32]
      };
    };
    return {...hand(side),other:hand(-side)};
  }
  // Allow the longer arm to cover slightly more of the shared distance.
  const span=length*h/(h+bh),across=.08*(other[2]-side);
  if (clasp) {
    // Each right palm faces up to meet the other person's left palm.
    // Lift the joined hands slightly on the same beat, then let go.
    if (length>(h+bh)*.35 || Math.abs(h-bh)>.42 || facing<.93) return;
    const phase=Math.min(1,Math.max(0,((t+other[3])*.5-.56)/.91));
    const y=Math.min(a[4]+h*.71,b[4]+bh*.71)-a[4]+.027*Math.sin(Math.PI*phase);
    // A slight stagger leaves room for both thumbs. Keep the lower
    // hand open and let the upper fingers rest across it.
    const reach=span-.04;
    const hand=s=>{
      const lateral=s*.17-.012;
      return {
        x:localX*reach-localZ*lateral,y:y-.0095*s,z:localZ*reach+localX*lateral,
        height,width:height*width,palm:[0,s,0],fingers:[-s*localX,.2-s*.05,localZ]
      };
    };
    return {...hand(side),other:hand(-side)};
  }
  const away=Math.min(1,Math.max(0,(Math.abs((t+other[3])*.5-.58)-.055)/.3));
  const release=away*away*(3-2*away);
  const reach=span-.009-.095*release;
  const y=Math.min(a[4]+h*.95,b[4]+bh*.95)-a[4]-.065*release;
  return {x:localX*reach+localZ*across,y,z:localZ*reach-localX*across,
    height,width:height*width,palm:[-side*localX,0,localZ]};
}

// KWO1 has sixteen samples of each clip, including the four-step idle.
// Use the same transition as the supported person's body, even if the
// helpers are on a different foot or still in their crowd outfits.
function shoulderDepth(frame,j,side,readFit,height,estimate=.026) {
  const slot=readFit && frame.near?.find(r=>r[0]===j);
  const track=slot && readFit(slot[1],slot[2])?.back;
  const gait=track && frame.gait.find(g=>g[0]===j);
  const fallback=-estimate*height;
  if (!gait) return fallback;
  const row=Number(frame.actors[j][2].split('_')[1]);
  const [,frac,from,before,fade]=gait;
  const depth=(walk,phase)=>{
    const offset=(walk?0:32)+(side<0?1:0);
    const value=phase*16,i=Math.floor(value),k=value-i;
    return (1-k)*track[offset+2*(i%16)]+k*track[offset+2*((i+1)%16)];
  };
  const current=depth(row<16,(row<16?row+frac:(row-16+frac)*4)/16);
  const z=fade?current*(1-fade)+depth(from,before)*fade:current;
  return z>-.1*height && z<.04*height?z-.013:fallback;
}

// The street rig leans from the waist after skinning (KoopFaces.h).
// Target the shared point before that rotation. The fitted portrait
// only nods at the neck and still needs the original hand position.
function crowdGrip(point,rig,posture) {
  const tilt=posture<.5?-posture*.14:(posture-.5)*.44;
  if (!tilt || !rig?.pivot) return point;
  const [,head,waist]=rig.pivot,c=Math.cos(tilt),s=Math.sin(tilt);
  const y=point.y/point.height-waist,z=point.z/point.width-head;
  return {...point,y:(waist+y*c+z*s)*point.height,z:(head+z*c-y*s)*point.width,
    palm:[-.9,-.3*s,-.3*c],fingers:[0,-c+.15*s,s+.15*c]};
}

// Both walkers must still be able to reach the shared point on this
// step. Use the same grip and finger direction as people/habits.js.
function handInHand(frame,rigs,request,width,other) {
  const [i,code,side,,w,,,j]=request;
  let x=request[8],y=request[9],z=request[10];
  const a=frame.actors[i],b=frame.actors[j];
  if (!Number.isInteger(j) || i===j || b?.[1]!=='citizen' || other?.length!==11 ||
      other[1]!==code || other[2]!==-side || other[4]!==w || other[7]!==i ||
      other[8]!==x || other[9]!==y || other[10]!==z) throw Error('Unpaired walking hands');
  if (!(Math.cos(a[6]-b[6])>.32 && Math.abs(a[4]-b[4])<.24)) return;
  // A child often trails by half a step. Bring the grip a few
  // centimetres forward, within the child's reach, on both rigs.
  const leader=side<0?a:b,follower=side<0?b:a;
  const family=follower[2].startsWith('kr-child-');
  let behind=0;
  if (family) {
    const s=Math.sin(leader[6]),c=Math.cos(leader[6]);
    behind=Math.max(0,(leader[3]-x)*s+(leader[5]-z)*c-.03);
    const dx=x-follower[3],dz=z-follower[5],cf=Math.cos(follower[6]),sf=Math.sin(follower[6]);
    const push=Math.max(0,Math.min(behind*.2,.45-dx*sf-dz*cf,.02-dx*cf+dz*sf));
    x+=s*push;
    z+=c*push;
  }
  // Lift the grip slightly as the trailing arm stretches. A low target
  // at full extension would leave one hand swinging below the other.
  const span=Math.hypot(a[3]-b[3],a[5]-b[5]);
  let lift=Math.min(.14,(span-.46)*.72),ceiling=Infinity;
  let contact;
  for (const p of [a,b]) {
    const k=p===a?side:-side;
    const [arch,row]=p[2].split('_');
    const dx=x-p[3],dz=z-p[5],c=Math.cos(p[6]),s=Math.sin(p[6]);
    const across=dx*c-dz*s,forward=dx*s+dz*c,up=y-p[4],height=p[8];
    const h=rigs.get(arch)?.height*height;
    if (!(row<20 && height>=.4 && height<=2 && -k*across>-.03 && -k*across<.53 &&
          Math.abs(forward)<.48 && up>h*.27 && up<h*.8)) return;
    // Estimate a low, bent elbow for the taller walker and limit
    // the grip to the shorter one's shoulder area, even on slopes.
    if (family) {
      const elbow=.53*h+.32*behind+.21*Math.max(0,span-.54);
      lift=Math.max(lift,elbow-up);
      ceiling=Math.min(ceiling,.875*h-up);
    } else lift=Math.min(lift,.74*h-up);
    if (p===a) contact={family,x:across,y:up,z:forward,height,width:height*width,
      palm:[-.9,0,-.3],fingers:[0,-1,.15],hand:'loose',via:'grip'};
  }
  contact.y+=Math.max(0,Math.min(lift,ceiling));
  return contact;
}

// The two helpers in a walking group each steady the nearer shoulder
// blade. Estimate the contact in the supported person's frame, then
// transform it into the helper's. Keep the elbow behind the two backs.
function steadyBack(frame,rigs,request,width,readFit) {
  const [i,,side,,w,,,j]=request,a=frame.actors[i],b=frame.actors[j];
  if (!Number.isInteger(j) || i===j || b?.[1]!=='citizen') throw Error('Missing walking partner');
  const dx=b[3]-a[3],dz=b[5]-a[5],c=Math.cos(a[6]),s=Math.sin(a[6]);
  const across=dx*c-dz*s,forward=dx*s+dz*c;
  const turn=b[6]-a[6],cos=Math.cos(turn),sin=Math.sin(turn);
  if (!(cos>.45 && across*side<-.22 && Math.abs(across)<.84 && Math.abs(forward)<.5 &&
        Math.abs(a[4]-b[4])<.2 && a[8]>=.4 && a[8]<=2 && b[8]>=.4 && b[8]<=2)) return;
  const h=rigs.get(a[2].split('_')[0]).height*a[8];
  const bh=rigs.get(b[2].split('_')[0]).height*b[8];
  const y=b[4]-a[4]+.742*bh;
  if (!(y>.56*h && y<.94*h)) return;
  // Lift past the hip first, then move the palm in from behind. Simply
  // rotating up from a forward arm swing cuts through the other person.
  const loose=1-w;
  const near=side*(.082*bh+.2*loose);
  const back=shoulderDepth(frame,j,side,readFit,bh)-.32*loose*(.32+.92*w);
  return {
    x:across+cos*near+sin*back,y:y-.52*loose,z:forward-sin*near+cos*back,
    height:a[8],width:a[8]*width,palm:[-side*sin,-.1,cos],
    fingers:[cos,2*w-1,side*sin],steady:true
  };
}

// Project the posed sheet from the promoter's basis into the walker's.
function leafletTarget(a,width,side,w,b,[u,h,v]) {
  const y=b[4]-a[4]+h;
  const c=Math.cos(b[6]),s=Math.sin(b[6]),dx=b[3]-a[3]+u*c+v*s,dz=b[5]-a[5]+v*c-u*s;
  const cs=Math.cos(a[6]),sn=Math.sin(a[6]),x=dx*cs-dz*sn,z=dx*sn+dz*cs;
  // A distant offer stays a gesture. Let the arm fold back in front
  // of the chest instead of chasing the sheet past the shoulder.
  const weight=Math.min(1,w/.62)*(1-THREE.MathUtils.smoothstep(Math.hypot(x,z),.82,1.46));
  const ahead=Math.max(.245,z),across=Math.max(.2,-side*x);
  return {x:-side*across,y,z:ahead,height:a[8],width:a[8]*width,via:'index',hand:'pinch',palm:[0,1,0],
    fingers:[across-.16,.07,ahead],pole:[.5,-1,-.25],weight};
}

// GST1: records sorted by the base actor index. Each carries just two facial
// weights, optionally eight crowd matrices and another 46 for a pinned fit.
// npc-places rotates the pole away from the face before closing it.
// During a hand change the two grips are nine centimetres apart.
function canopyGrip(values,height,width) {
  const [,,side,t,,,,x,y,z,tilt,pitch,mix,helper]=values;
  return {x,y,z,mix,height,width,...umbrellaGrip(x,side,t,mix,helper,tilt,pitch)};
}

// Only the span and the cloth colour differ from the shared table.
function canopyStyle(phase,mix,colour) {
  const data=Buffer.alloc(8);
  const fold=THREE.MathUtils.clamp((phase-.15)/1.1,0,1);
  data.writeFloatLE(mix>=0?1+.2*mix:1-.86*fold);
  const c=new THREE.Color(colour);
  data[4]=Math.round(255*c.r);data[5]=Math.round(255*c.g);data[6]=Math.round(255*c.b);
  return data;
}

const freeHand=new Set(['talk_hand','wave_small','wave','point','thumb_up'].map(n=>cues[n][0]));
// A free-hand point or wave carries no device of its own.
const bagPartner=(name,closed)=>!closed && (name==='cup' || name==='umbrella' || holdsPhone(name));
const phoneCode=code=>code===cues.phone[0] || code===cues.call[0];
const beforePhone=name=>name==='phone'?'call':'phone';
// A drink stays in the left hand. The right may answer a speaker,
// or move a phone between the ear and the display. Keep supporting
// clients that have installed just one of the two meshes.
function takeaway(raw,cups,devices) {
  const [i,,left,u,w,brow,jaw,kind,right,t,strength]=raw;
  const phone=phoneCode(right),change=raw.length===14;
  if (raw.length!==11 && !change || !raw.every(Number.isFinite) ||
      left!==-1 || w!==1 || u<0 || u>1 || (kind!==4 && kind!==5) ||
      (phone ? u!==0 || !strength && !change : right ? !freeHand.has(right) : t!==0 || strength!==0) ||
      change && (!phone || raw[11]!==-1 || raw[12]!==t || raw[13]!==1) ||
      t<0 || t>6 || strength<0 || strength>1) throw Error('Invalid gesture');
  if (!cups) {
    const reply=[i,right,1,t,strength,brow,jaw];
    if (change) reply.push(-1,t,1);
    return reply;
  }
  if (phone && !devices) return [i,raw[1],left,0,1,brow,jaw,kind,0,0,0];
  // Do not solve and interpolate a hidden endpoint. In particular,
  // rounded wrist rotations can otherwise drift on the first sample.
  if (change && (strength===0 || strength===1))
    return [i,raw[1],left,0,1,brow,jaw,kind,strength?right:cues[beforePhone(actions[right-1])][0],t,1];
  return raw;
}
export function gestureBlock(frame,bank,rigs,readFit,devices,stance,flyers,skewers,umbrellas,cups,bags) {
  if (!frame.gestures?.length || frame.player.mode!=='walk' || frame.player.inside || frame.secondary) return;
  if (frame.gestures.length>12) throw Error('Too many gestures');
  const chunks=[];
  let sheets,replies;
  let cursor=0,previous=-1,carried=0;
  const loads=bags && frame.bags;
  if (loads && (!Array.isArray(loads) || loads.length>frame.gestures.length)) throw Error('Invalid bag count');
  for (const raw of frame.gestures) {
    const values=raw[1]===cues.cup[0]?takeaway(raw,cups,devices):raw;
    const [index,code,side,t,w,brow,voice]=values;
    const action=actions[code-1];
    const ground=action==='pick_up',paper=action==='flyer',snack=action==='snack';
    const bow=action==='bow' || action==='bow_deep';
    const tumble=action==='tumble',bumped=action==='bumped';
    const prone=tumble || action==='knocked_down' || action==='on_stretcher';
    const bend=bumped || ground || bow || action==='lean_knees' || action==='reassure' ||
      prone || action==='by_fallen' || action==='cover_head' || action==='calm_down';
    // An eight-value street reaction carries the number of spare
    // hands, never a partner index. The native matrix count stays fixed.
    const flexible=action==='by_fallen' || action==='cover_head' || action==='calm_down' || action==='lean_knees';
    const loaded=values.length===8 && (flexible || action==='photo');
    const joined=values.length===11 && action==='reach';
    const local=action==='touch',rain=action==='umbrella',coffee=action==='cup';
    const switchPhone=values[7]===-1 && phoneCode(code);
    let prior=!local && values.length===10 && {
      name:switchPhone?beforePhone(action):action==='text'?'selfie':'wave',t:values[8],w:values[9]};
    const held=values.length===9 && values[7]===-1 &&
      (!code || bow?values[8]===side:action==='thumb_up' && side===-1 && values[8]===1);
    const closed=rain && t>=.15+1.1*.995;
    if ((rain ? values.length!==15 || (closed ? w<=0 : w!==1) || t>=2.2 || Math.abs(values[7])>1.5 ||
          values[8]<=.25 || values[8]>=2.4 || Math.abs(values[9])>1.5 ||
          (values[12]===-1 ? Math.abs(values[10])>.8 || Math.abs(values[11])>2.23 :
            Math.abs(values[10])>.4 || Math.abs(values[11])>.4 || t!==0 || values[12]<0 || values[12]>1) ||
          ![-1,0,1].includes(values[13]) || !Number.isInteger(values[14]) || values[14]<0 || values[14]>0xffffff :
        coffee ? false :
        snack ? values.length!==7 || t>=cues.snack[1] :
        paper ? values.length!==7 || t>1 :
        ground ? values.length!==11 || Math.abs(values[7])>.6 || Math.abs(values[8])>.15 ||
          values[9]<.1 || values[9]>.8 || ![0,1].includes(values[10]) :
        local ? values.length!==10 || values.slice(7).some(n=>Math.abs(n)>2) :
        tumble ? w!==1 || (values.length!==9 && values.length!==13) ||
          values[7]<0 || values[7]>1 || ![0,1,2,3].includes(values[8]) ||
          values.length===13 && (values[9]<=0 || values[9]>1 || Math.abs(values[10])>.55 ||
            Math.abs(values[11])>1.8 || Math.abs(values[12])>.55) :
        bumped ? values.length!==11 || Math.abs(values[7])>1 || Math.abs(values[8])>1 ||
          values[9]<0 || values[9]>1 || ![0,1,2].includes(values[10]) :
        loaded ? values[7]!==1 && (!flexible || values[7]!==0) :
        bend ? values.length!==7 && !held :
        values.length!==7 && values.length!==8 && !held && !prior && !joined) || !values.every(Number.isFinite) || !Number.isInteger(index) ||
        values.length===8 && values[7]===-1 ||
        prior && ((values[7]===-1 ? !switchPhone && action!=='wave_small' && action!=='text' : action!=='high_five' && action!=='take') ||
          switchPhone && (prior.t!==t || prior.w!==1) || prior.t<0 || prior.t>6 || prior.w<=0 || prior.w>1) ||
        index<=previous || !Number.isInteger(code) || code<0 || code>actions.length ||
        Math.abs(side)!==1 || t<0 || t>(cues[action]?.[2]??6) || w<0 || w>1 || (!code && w) ||
        brow<0 || brow>1 || voice<0 || voice>1) throw Error('Invalid gesture');
    previous=index;
    while (cursor<frame.gait.length && frame.gait[cursor][0]<index) cursor++;
    const gait=frame.gait[cursor],actor=frame.actors[index];
    if (gait?.[0]!==index || actor?.[1]!=='citizen' || frame.faces[cursor]?.[0]!==index)
      throw Error('Missing gesture actor');
    const [arch,n]=actor[2].split('_'),row=Number(n);
    const paired=!coffee && !rain && !local && !bend && !loaded && values.length>7 && values[7]!==-1;
    const other=paired && frame.gestures.find(g=>g[0]===values[7]);
    const receipt=paired && action==='take' && actions[other?.[1]-1]==='flyer';
    const pass=paired && !receipt && (action==='give' || action==='take' && other?.[1]!==code);
    const width=frame.faces[cursor][5];
    let contact;
    if (bend && !stance && !held || ground && !devices || paper && !flyers) continue;
    // The guest only eats while standing still. A partial stride or a
    // client without the prop must not turn it into an empty-handed bite.
    if (snack && (!skewers || row<16 || row>=20 || gait[4] || !w)) continue;
    const posture=frame.faces[cursor][2];
    const bendAtFace=posture<.5?-posture*.14:(posture-.5)*.44;
    if (coffee) {
      const name=actions[values[8]-1],phone=phoneCode(values[8]);
      contact={u:t,ice:values[7]===4,width:actor[8]*width,height:actor[8],yaw:frame.faces[cursor][1],bend:bendAtFace,
        right:name && {name,phone,t:values[9],w:values[10],
          previous:values.length===14 && {name:beforePhone(name),w:1}}};
    } else if (phoneCode(code))
      contact={device:true,yaw:frame.faces[cursor][1],bend:bendAtFace,height:actor[8],width:actor[8]*width};
    else if (rain) contact=canopyGrip(values,actor[8],actor[8]*width);
    else if (snack) contact={height:actor[8],width:actor[8]*width};
    else if (paper) {
      let accepted;
      for (const g of frame.gestures) {
        if (g.length!==8 || g[7]!==index || actions[g[1]-1]!=='take') continue;
        if (accepted) throw Error('Duplicate flyer reply');
        accepted=g;
      }
      if (accepted) {
        const passer=frame.actors[accepted[0]];
        if (passer?.[1]!=='citizen') throw Error('Missing gesture actor');
        const dx=passer[3]-actor[3],dz=passer[5]-actor[5];
        const cross=dx*Math.cos(actor[6])-dz*Math.sin(actor[6]);
        const swing=THREE.MathUtils.clamp(-side*cross/Math.max(.55,Math.hypot(dx,dz)),-.5,.5);
        contact={swing:swing*Math.min(1,accepted[4]/.68),height:actor[8],width:actor[8]*width,tips:[]};
        (sheets??=new Map()).set(index,contact.tips);
      }
    } else if (receipt) {
      if (values.length!==8 || other.length!==7 || !Number.isInteger(values[7])) throw Error('Invalid flyer reply');
      if (!flyers) continue;
    } else if (tumble) {
      const offer=values.length===13 && {side:side<0?'L':'R',k:values[9],x:values[10],y:values[11],z:values[12]};
      contact={stance:[],width:actor[8]*width,height:actor[8],
        impact:{k:values[7],front:values[8]&1,rise:values[8]&2,offer}};
    } else if (bumped) {
      contact={stance:[],impact:{x:values[7],z:values[8],hard:values[9],one:values[10]===1,none:!values[10]}};
    } else if (ground) contact={ground:true,stance:[],x:values[7],y:values[8],z:values[9],
      brace:values[10],width:actor[8]*width,height:actor[8]};
    else if (loaded) contact={stance:bend?[]:undefined,spare:values[7]};
    else if (bend && stance) contact={stance:[]};
    else if (local) contact={local:values.slice(7)};
    else if (joined) {
      contact=handInHand(frame,rigs,values,width,other);
      if (!contact) continue;
    } else if (paired && action==='reach') {
      contact=steadyBack(frame,rigs,values,width,readFit);
      if (!contact) continue;
    } else if (pass) {
      if (prior || other?.[7]!==index || other.length!==8 || other[3]!==t || Math.abs(other[2])!==1 ||
          actions[other[1]-1] !== (action==='give'?'take':'give')) throw Error('Unpaired handoff');
      if (!devices || !(contact=exchangeTarget(frame,rigs,values,width,action==='give'))) continue;
    } else if (paired) contact=palms(frame,rigs,values,width,other,readFit);
    // A phone owner may blend between the idle, walk and four
    // standScreen rows. No seat, hail, jog or two-person handoff.
    const reading=phoneCode(code) && !paired && (row>=20 && row<24 || gait[4]>0 && gait[2]===-1) &&
      row<24 && (!gait[4] || gait[2]===-1 || gait[2]===0 || gait[2]===1);
    let name=bend && !stance?undefined:paired && !contact && !receipt?'wave_small':action;
    let load=0;
    if (loads?.[carried]?.[0]===index) {
      const pair=loads[carried++];
      if (!Array.isArray(pair) || pair.length!==2 || !Number.isInteger(pair[1]) || pair[1]<1 || pair[1]>4 ||
          raw[1]===cues.cup[0] && raw[8] || !reading && (row>=20 || gait[4] && gait[2]!==0 && gait[2]!==1) ||
          (code ? side!==-1 || !(rain && !values[13] || coffee && !values[8] ||
            phoneCode(code) && !paired || values.length===7 && freeHand.has(code)) : values.length!==7)) throw Error('Invalid bag grip');
      load=pair[1];
      if (closed) contact.folded=true;
      // Missing optional art on the left must not drop the bag on the
      // right, nor the other people in this block. Lose the blend too.
      if (rain && !umbrellas || phoneCode(code) && !devices) {
        name=undefined;contact=undefined;prior=undefined;
      }
    }
    if (reading && !devices?.screen || !devices && (held || holdsPhone(name))) continue;
    const phones=load || (rain ? !closed : coffee || snack || paper || ground || held || holdsPhone(name) || contact?.transfer?.show) ? [] : undefined;
    const fitting=frame.near?.find(r=>r[0]===index);
    // A finder can jog after the owner, and a fall can interrupt a
    // run. Never apply a greeting or paired reach to a running stride.
    const canRun=rain || bumped || prone || held && !code && stance;
    const arms=(!rain || umbrellas || load) && (reading || (row<20 || canRun && row>=32 && row<48) &&
      (!gait[4] || gait[2]===0 || gait[2]===1 || canRun && gait[2]===2)) && (w || prior || held || ground || load);
    function emit(parts,tips) {
      const giver=tips && frame.actors[values[7]];
      const base=tips?leafletTarget(actor,width,side,w,giver,tips[0]):contact;
      const rig=arms && rigs.get(arch);
      const target=joined && base.family?crowdGrip(base,rig,frame.faces[cursor][2]):base;
      const crowd=arms && sample(bank,rig,false,row,gait,name,side,t,w,target,prior,phones,load);
      const close=tips?.[1]?leafletTarget(actor,width,side,w,giver,tips[1]):base;
      const fit=crowd && fitting && sample(bank,readFit?.(fitting[1],fitting[2]),true,row,gait,name,side,t,w,close,prior,phones,load);
      if (!crowd && !brow && !voice) return;
      const h=Buffer.alloc(24);
      h.writeUInt32LE(index);h.writeUInt32LE(actor[0],4);
      h.writeUInt32LE(fit?fitting[2]:0,8);
      const bagOnly=load && !bagPartner(name,closed);
      const propFlag=bagOnly ? 0 : closed ? 64 : phones?.length ?
        (coffee?(contact.ice?256:128)+(contact.right?.phone?2:0):rain?32:snack?16:paper?8:2) : 0;
      if (closed && crowd && !load) umbrellas.used=true;
      if (crowd && reading) devices.read=true;
      h.writeUInt32LE(crowd?1+512*load+propFlag+(contact?.stance?4:0)+(reading?4096:0):0,12);
      h.writeFloatLE(brow,16);h.writeFloatLE(voice,20);
      parts.push(h);
      if (crowd) parts.push(crowd);
      if (fit) parts.push(fit);
      if (crowd && contact?.stance) { parts.push(...contact.stance);stance.used=true; }
      if (phones?.length) {
        parts.push(...phones);
        if (rain && name && !closed) parts.push(canopyStyle(t,contact.mix,values[14]));
        if (load) bags.used=true;
        if (!bagOnly) (coffee?cups:rain?umbrellas:snack?skewers:paper?flyers:devices).used=true;
        if (coffee && contact.right?.phone) devices.used=true;
      }
    }
    if (receipt) {
      // The passer can precede the seller in the frame. Keep the record
      // order and solve the seller just once, even in that case.
      const parts=[];
      chunks.push(parts);
      (replies??=[]).push(()=>{
        const tips=sheets?.get(values[7]);
        if (tips?.length) emit(parts,tips);
      });
    } else emit(chunks);
  }
  if (loads && carried!==loads.length) throw Error('Unmatched bag');
  if (replies) for (const reply of replies) reply();
  const data=replies?chunks.flat():chunks;
  if (data.length) return Buffer.concat(data);
}
