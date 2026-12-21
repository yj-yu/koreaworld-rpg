// Build a fitted portrait once on the development worker. The original
// head and skin swatches establish the pivot, size and tone. The same
// sculpt and expression curves used by the wardrobe animate the face.
import { faceRig } from './portrait.mjs';
import { fabric,model,rgb,mix,tint } from './activity-kit.mjs';

const {PI,sin,cos,pow,max}=Math,tau=2*PI;
const ring=(n,at)=>Array.from({length:n+1},(_,j)=>at(j/n));

export function athletePortrait(p) {
  const [head,hair]=p.head0[0],tone=rgb(head.colour),id=p.id;
  const seed=(id+1)*132.73+(p.inline?13.5:8.7);
  const long=p.head0[0].length>3,brown=rgb(hair.colour);
  const shade=mix(brown,[.12,.041,.016],.12+.14*sin(seed));
  const bind={profile:{body:long||id%4===0?'f':'m',fs:[1,2,3,4][id%4],
    face:1+(id+3)%9,ns:1+id%4,brow:1+id%5,mouth:[1,3,6,7][id%4]},
    skin:tone,hair:shade,eye:[0,.013,.088],temples:true};
  const portrait=faceRig(bind,{
    jaw:sin(seed)*.53,chin:.4*cos(2*seed),warmth:.13,eye:.26+.17*cos(seed),
    tilt:.3*sin(2*seed),arch:.34*sin(seed+.4),mouth:.19*cos(seed),lipRatio:.23,
    tip:.21*sin(seed-.6),underEye:.32,tint:.12,smile:.46,flush:.28,alar:-.15
  },'crowd',true);
  try {
    const surface=portrait.getObjectByName('skin');
    const features=portrait.children.filter(m=>m!==surface);
    const ref=[.103,.138,.106];
    const solid=model([surface]);
    const detail=model(features,{double:true});
    const trim=cap(p,shade,long,seed);
    return [solid,detail,trim].map(part=>({...part,ref,anchors:[head]}));
  } finally {
    for (const m of portrait.children) {m.geometry.dispose();m.material.dispose();}
  }
}

function cap(p,hair,long,seed) {
  const {grid,cord,oval,finish}=fabric(),beanie=!p.inline && p.cap0[0].length>0;
  const coverage=beanie || p.inline,black=rgb(0x18222e),kit=p.cap0[0];
  const strand=(a,v)=>{
    const ca=cos(a),front=max(0,ca);
    const hem=1.69-.43*front+.97*max(0,-ca)+.035*sin(a*7+seed)-.06*front*cos(a*4+.55);
    const polar=hem*(1-v)+.005,swirl=a+.18*v+.08*sin(PI*v);
    const r=sin(polar)*(1+.027*sin(a*12+seed)+.014*sin(a*31));
    const x=(.094+v*.002)*sin(swirl)*r;
    const y=.019+(coverage?.113:.124)*cos(polar);
    const z=-.002+(.111+.006*front)*cos(swirl)*r;
    return [x,y,z];
  };
  grid(112,26,(u,v)=>{
    const a=tau*u,shine=.19*pow(max(0,sin(a*15+v*3)),2);
    return [...strand(a,v),tint(hair,.74+.52*v+shine+.12*sin(234*a))];
  });
  // Fine, gently curved locks over the brow and beside the ears.
  for(let k=0;k<(coverage?25:52);k++) {
    const a=1.94*sin(k*3.8352),light=tint(hair,.8+.24*cos(seed+k*4));
    const end=.012+.024*pow(cos(a),4);
    grid(3,10,(u,v)=>{
      const t=(1-v)*.41,angle=a+.16*v+.07*sin(seed+k)*v;
      const [x,y,z]=strand(angle+.068*(u-.5)*(1-v*v),t);
      return [x*1.005,y-end*pow(v,3.2),z+.0025*sin(PI*v)+.0015,light];
    },false,true);
  }
  if(long) {
    oval([0,-.044,-.116],[.057,.092,.046],hair,22);
    oval([0,-.119,-.148],[.042,.084,.036],tint(hair,.87),18);
    for(let j=0;j<28;j++) {
      const a=tau*j/28;
      cord(ring(6,t=>[.042*sin(a+t)*(.98-.58*t),-.058-.147*t,
        -.116-.039*t+.038*cos(a+t)]),v=>.0046*(1-v*.92),tint(hair,1+.29*sin(j*11)),5);
    }
    oval([0,-.112,-.141],[.046,.008,.044],black,16);
  }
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
  } else if (beanie) {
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
