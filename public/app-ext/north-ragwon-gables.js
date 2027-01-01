import {pan,grill,slate,wood} from './north-ragwon-paint.js';
import {rod} from './north-moorings.js';

const shell=0xfff8e9,cream=0xe6dece,shadow=0x594841;

function rake(k,h,x,y,z,trim){
  rod(k,[x,h,z],[0,h+y,z],.126,trim);
  rod(k,[x,h-.173,z-.043],[0,h+y-.173,z-.043],.074,shadow);
}

// A raised round vent sits inside a smaller, recessed triangle.
function vent(k,y,z){
  const xy=(i,r,f)=>{
    const a=i*Math.PI/8;
    return [r*Math.sin(a),y+r*Math.cos(a),z+f];
  };
  const louvre=v=>[329+23*v[0]/.394,167-20*(v[1]-y)/.394,0,0];
  for(let i=0;i<16;i++){
    const a=xy(i,.469,0),b=xy(i+1,.469,0),p=xy(i,.394,.08),q=xy(i+1,.394,.08);
    k.face(b,a,p,q,shell);
    k.face(a,b,xy(i+1,.469,-.104),xy(i,.469,-.104),cream);
  }
  for(let i=0;i<16;i++){
    const a=xy(i,.392,.075),b=xy(i+1,.392,.075);
    k.face(b,a,[0,y,z+.076],null,0x6f6d62,louvre(a));
  }
  k.front(0,y,z+.082,.544,.544,0xffffff,grill);
}

function pediment(k,z,h,rise,w,color,rich){
  const p=[0,h+rise,z];
  k.face([-w,h,z],[w,h,z],p,null,color,null,.838);
  if(!rich)return;
  k.box(0,h+.067,z+.061,2*w,.17,.22,shell);
  for(const s of [-1,1])rake(k,h+.065,s*w,rise,z+.106,shell);
  vent(k,h+.79,z+.05);
}

// In the long blocks the outer and inner ridges alternate by 40 cm.
// Ridge caps close the textured tile courses at their high end.
export function tiled(k,w,d,h,roof,oak,rich,porch){
  const y=h-.052,x=.5*w+.346,z=.5*d+.336;
  const front=z+(porch?1.484:0),drop=oak?1.92:2.19;
  const wall=oak?0xbe8055:0xe6decb;
  for(const s of [-1,1]){
    const a=x*s;
    k.face([a,y,front],[a,y,-z],[0,y+drop,-z],[0,y+drop,front],roof,pan,.836);
    k.face([a,y-.151,front],[a,y-.151,-z],[0,y+drop-.151,-z],[0,y+drop-.151,front],shadow);
    k.face([a,y-.145,front],[a,y-.145,-z],[a,y,-z],[a,y,front],0x6d5c51);
    k.face([a,y-.151,front],[0,y+drop-.151,front],[0,y+drop,front],[a,y,front],roof);
    k.face([a,y-.151,-z],[0,y+drop-.151,-z],[0,y+drop,-z],[a,y,-z],roof);
    if(!rich)continue;
    const c=oak?0x88583c:shell;
    k.box(s*(w*.5+.151),y-.166,(front-z)*.5,.32,.21,front+z,c);
    k.box(s*(w*.5+.216),y-.2,(front-z)*.5,.263,.101,front+z,cream);
    k.box(s*(w*.5+.134),h*.483,-d*.47,.107,h*.972,.124,c);
    for(const t of [.25,2.98,5.99])k.box(s*(w*.5+.14),t,-d*.47,.12,.052,.16,shadow);
  }
  k.box(0,y+drop+.024,(front-z)*.5,.274,.151,front+z+.13,roof);
  const peak=y-.24;
  pediment(k,front-.22,peak,drop-.048,x-.27,wall,rich&&!oak);
  k.face([-w*.5,h,-d/2],[0,peak+drop-.05,-d/2],[w*.5,h,-d/2],null,wall);
  if(rich&&oak){
    k.front(0,peak+.64,front-.19,1.6,.76,0xffffff,grill);
    k.box(0,peak+.184,front-.16,w,.122,.14,0x774a32,wood);
  }
  if(!porch)return;
  k.box(0,h-.279,d/2+.72,w-.24,.289,1.73,shell);
  k.box(0,h-.147,d/2+1.486,w-.12,.281,.18,cream);
}

export function roofDeck(k,w,d,y){
  k.box(0,y,0,w+.27,.194,d+.27,shell);
  for(const s of [-1,1]){
    k.box(0,y+.247,d*.5*s,w+.208,.46,.181,cream);
    k.box(s*w*.5,y+.247,0,.181,.463,d-.18,0xf7f5f0);
  }
  k.box(-w*.23,y+.56,-1.72,2.84,1.051,3.2,0x95999a,slate);
  k.box(-w*.23,y+1.12,-1.72,3.13,.139,3.4,shell);
  k.box(1.946,y+.309,-1.327,1.35,.475,1.2,0x777771);
  k.front(1.946,y+.325,-.711,1.08,.351,shell,grill);
}
