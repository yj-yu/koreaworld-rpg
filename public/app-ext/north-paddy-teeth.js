import { pair,iron,wet,alloy,soil,edge,rust } from './north-paddy-forge.js';
import { mud } from './north-paddy-enamel.js';

// The drawbar runs back under the cab to a triangular three-point
// hitch. Offset the teeth on the two rows to comb the entire strip.
export function harrow(k){
  const {box,pipe,strut,face}=k;
  box(0,.752,-1.303,1.009,.167,.248,iron,mud);
  pipe([-.515,1.078,-1.398],[.515,1.078,-1.398],.052,alloy);
  strut([0,1.087,-1.317],[0,.987,-1.899],.051,.047,iron);
  box(0,.998,-1.881,.186,.108,.113,rust);
  for(const s of pair){
    const pin=[s*.578,.279,-2.429],lift=[s*.435,.913,-1.543];
    strut([s*.41,.783,-1.345],pin,.085,.056,wet);
    strut([s*.414,1.067,-1.396],lift,.05,.087,iron);
    pipe(lift,[s*.498,.538,-1.858],.034,alloy);
    strut([s*.064,.992,-1.859],pin,.067,.043,soil);
    strut(pin,[s*1.08,.245,-2.78],.071,.044,wet);
    strut([s*.109,.937,-1.922],[s*.731,.234,-2.784],.052,.053,soil);
    box(s*.943,.204,-2.596,.072,.091,.451,wet);
    pipe([s*.508,.273,-2.421],[s*.652,.273,-2.421],.048,iron,7,edge);
  }
  for(let j=0;j<2;j++){
    const z=-2.398-j*.392;
    box(0,.229,z,2.504,.108,.083,soil,mud);
    box(0,.284,z,2.51,.016,.091,edge);
    for(let i=0;i<15;i++){
      const x=(i-7)*.162+(j-.5)*.075;
      strut([x,.201,z],[x,.004,z-.088],.031,.031,wet);
      box(x,.232,z+.047,.032,.088,.013,iron);
    }
  }
  // The small piece of red cloth marks this field machine.
  const px=-.534,pz=.286;
  pipe([px,1.218,pz],[px,3.03,pz],.012,alloy,6);
  const pt=(t,h)=>[px-.113*t+.036*Math.sin(t*11),3.003-.346*h+.038*Math.sin(t*6)-.056*t,pz-.526*t];
  for(let i=0;i<9;i++){
    const t=i/9,u=(i+1)/9;
    const a=pt(t,0),b=pt(t,1),c=pt(u,1),d=pt(u,0);
    face(a,b,c,d,0xc83c32,null,.78);face(d,c,b,a,0xbe352b,null,.79);
  }
}
