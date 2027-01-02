// The head of a skater: one of the realistic people, built once on the
// development worker. The original head, skin and hair swatches keep the pivot,
// the size and the tones, and the expression curves of the wardrobe move it.
import { BufferGeometry,Color,Float32BufferAttribute,Group,Matrix3,Mesh,Vector3 } from 'three';
import { fabric,model,rgb,mix,tint } from './activity-kit.mjs';
import { fitPerson } from './person.mjs';
import { lookFrom } from '../../../public/people/wardrobe.js';

const {PI,sin,cos,pow}=Math,tau=2*PI;
const css=c=>'#'+(c>>>0).toString(16).padStart(6,'0');
// Where the eyes of the course's own head are, metres from its middle.
const EYES=new Vector3(0,.013,.088);

const REF=[.103,.138,.106];

export async function athletePortrait(p) {
  const [head,hair]=p.head0[0],long=p.head0[0].length>3,hat=p.inline || p.cap0[0].length>0;
  const look=lookFrom({body:long||p.id%4===0?'f':'m',colors:{skin:css(head.colour)}},
    {id:'skater-'+(p.inline?'park-':'rink-')+p.id,age:18+p.id*7%19});
  look.hair={style:long?'pony-low':look.hair.style,colour:new Color(...mix(rgb(hair.colour),[.12,.041,.016],.2)).getHex()};
  look.mood={...look.mood,smile:.35};
  // The knitted hat of the wardrobe only presses the hair down. What is drawn
  // over it is the course's own hat or helmet.
  look.props=hat?[{name:'beanie',colour:'#222222'}]:[];
  const person=await fitPerson(look,'rink');
  try {
    const parts=person.rigid.filter(l=>l.name!=='prop'),v=new Vector3();
    let x=0,y=0,n=0,front=-Infinity;
    for (const {mesh:{geometry:{attributes:{position}}}} of parts.filter(l=>l.name==='eyes'))
      for (let i=0;i<position.count;i++,n++) {
        v.fromBufferAttribute(position,i);
        x+=v.x;y+=v.y;front=Math.max(front,v.z);
      }
    if (!n) throw Error('A skater without eyes');
    const group=new Group();
    group.position.set(EYES.x-x/n,EYES.y-y/n,EYES.z-front);
    const moving=[],still=[neck(person)];
    for (const l of parts) {
      l.mesh.geometry.setAttribute('color',new Float32BufferAttribute(l.colours,3));
      (l.mesh.morphTargetDictionary?moving:still).push(l.mesh.morphTargetDictionary?l.mesh:weld(l));
    }
    group.add(...moving,...still);
    const list=[model(moving,{double:true}),model(still,{double:true})];
    if (hat) list.push(cap(p));
    return list.map(part=>({...part,ref:REF,anchors:[head]}));
  } finally {person.dispose();}
}

function solid(position,normal,color,index) {
  const g=new BufferGeometry();
  for (const [name,a] of Object.entries({position,normal,color})) g.setAttribute(name,new Float32BufferAttribute(a,3));
  g.setIndex(Array.from(index));
  return new Mesh(g);
}
// Locks of hair are cut one by one. Equal points of neighbours become one.
export function weld({mesh:{geometry:{attributes:{position:p,normal:n}}},colours,index}) {
  const seen=new Map(),out=[[],[],[]],to=new Uint32Array(p.count);
  for (let i=0;i<p.count;i++) {
    const row=[p.array,n.array,colours].map(a=>a.subarray(3*i,3*i+3)),key=row.map(a=>Array.from(a,x=>x.toFixed(5)).join()).join();
    if (!seen.has(key)) { seen.set(key,seen.size);row.forEach((a,k)=>out[k].push(...a)); }
    to[i]=seen.get(key);
  }
  return solid(...out,Array.from(index,i=>to[i]));
}
// The neck bends with the body of a citizen. Here it stands still under the
// chin and ends inside the collar of the parka.
function neck(person) {
  const back=person.pose('idle',0).clone().invert(),turn=new Matrix3().getNormalMatrix(back),v=new Vector3();
  const position=[],normal=[],colour=[],index=[];
  for (const l of person.body.filter(x=>x.name==='skin')) {
    const count=l.colours.length/3,p=new Float32Array(3*count),n=new Float32Array(3*count),to=new Map();
    person.place(l,p,n);
    for (let i=0;i<count;i++) {
      v.fromArray(p,3*i).applyMatrix4(back).toArray(p,3*i);
      v.fromArray(n,3*i).applyNormalMatrix(turn).toArray(n,3*i);
    }
    const near=i=>p[3*i+1]>-.13 && Math.hypot(p[3*i],p[3*i+2])<.078;
    for (let i=0;i<l.index.length;i+=3) {
      const t=Array.from(l.index.slice(i,i+3));
      if (!t.every(near)) continue;
      for (const i of t) {
        if (!to.has(i)) {
          to.set(i,position.length/3);
          for (const [a,b] of [[position,p],[normal,n],[colour,l.colours]]) a.push(...b.subarray(3*i,3*i+3));
        }
        index.push(to.get(i));
      }
    }
  }
  if (!index.length) throw Error('A skater without a neck');
  return solid(position,normal,colour,index);
}

function cap(p) {
  const {grid,cord,oval,finish}=fabric(),black=rgb(0x18222e),kit=p.cap0[0];
  if (p.inline) {
    const shell=rgb(kit[0].colour);
    // Vents follow the curvature of the original protective shell.
    const helmet=(a,h,k=1)=>{
      const v=(1-h)*(1.58-.135*cos(a))+.004;
      const r=sin(v)*k;
      return [.111*sin(a)*r,.063+.109*cos(v)*k,-.004+.131*cos(a)*r];
    };
    grid(72,22,(u,v)=>[...helmet(tau*u,v),tint(shell,.87+.11*v+.09*cos(6*tau*u))]);
    grid(72,7,(u,v)=>{
      const [x,y,z]=helmet(tau*u,.03,1+.027*sin(v*PI));
      return [x,y+(v-.5)*.024,z,black];
    });
    for(const side of [-1,1]){
      for(const a of [.29,.72,1.22,1.84,2.52]) grid(6,14,(u,v)=>{
        const angle=side*a+(u-.5)*.14*pow(sin(v*PI),.43);
        return [...helmet(angle,.15+.46*v,1.009),u<.15||u>.85?tint(shell,.58):black];
      },false);
      for (const sign of [-1,1]) cord([[.105*side,.072,sign*.04],[.086*side,-.018,.035+sign*.017],
        [.074*side,-.064,.039],[.043*side,-.098,.048],[0,-.111,.042]],.0042,black);
    }
    oval([0,-.109,.043],[.015,.008,.006],tint(black,1.8));
  } else {
    const wool=rgb(kit[0].colour),band=rgb(kit[1].colour);
    grid(96,22,(u,v)=>{
      const a=tau*u,r=cos(v*PI*.497)*(1+.0082*cos(a*32));
      return [.105*r*sin(a),.048+.123*sin(v*PI/2)-.011*cos(a+3),-.008+.131*r*cos(a),
        tint(wool,.89+.095*sin(27*a)+.055*sin(66*v))];
    });
    grid(128,8,(u,v)=>{
      const a=tau*u,r=.99+.045*sin(v*PI);
      return [.107*r*sin(a),.042+.037*v+.011*cos(a),-.008+.135*r*cos(a),tint(band,.83+.16*cos(a*47))];
    });
    oval([-.004,.175,-.014],[.023,.019,.021],band);
  }
  return model([finish()],{double:true});
}
