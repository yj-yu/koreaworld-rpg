import { tube } from './north-haean-tube.js';

const frame=0x136053,seat=0x17645d,bolt=0xc7b890;

// Each link has four facets across the wire and an open centre.
// Turning alternate links by a quarter turn makes the chain readable
// both along the rail and through the sides of the frame.
function link(g){
  function point(i,a,b){
    const t=(i+.5)*Math.PI/4;
    const lift=Math.sin(t)>0 ? .023 : -.023;
    return [(a+.018)*Math.cos(t),lift+(a+.018)*Math.sin(t),b];
  }
  for(let i=0;i<8;i++){
    const section=k=>[point(k,.006,0),point(k,0,.006),point(k,-.006,0),point(k,0,-.006)];
    const p=section(i),q=section(i+1);
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      g.face(p[j],q[j],q[k],p[k],j===0?0x808281:0x454943);
    }
  }
}

function sling(g,put,stop,x,z){
  put(x,0,z);
  // Follow the bottom and sides of the same bent rubber belt.
  const cut=(j,v,b)=>[.32*j,.485+.138*j*j+b,v];
  for(let i=-6;i<6;i++){
    const a=i/6,b=(i+1)/6;
    for(const [u,v,y,color] of [[a,b,.013,seat],[b,a,-.013,0x164337]]){
      g.face(cut(u,.117,y),cut(v,.117,y),cut(v,-.117,y),cut(u,-.117,y),color);
    }
    for(const sign of [-1,1]){
      const u=sign>0?a:b,v=sign>0?b:a;
      g.face(cut(u,.117*sign,-.013),cut(v,.117*sign,-.013),cut(v,.117*sign,.013),cut(u,.117*sign,.013),0x2a7860);
    }
  }
  stop(x,z,.334,.65);
  for(const s of [-1,1]){
    put(x,0,z);
    g.box(s*.302,.627,0,.053,.023,.193,bolt);
    g.box(s*.321,.644,0,.024,.042,.154,0x817968);
    for(const v of [-.056,.056]){
      g.barrel(s*.295,v,[[.636,.009,0x3e463f],[.647,.009]],6);
      tube(g,[[s*.322,.658,v],[s*.337,.705,0]],.009,bolt,6);
    }
    g.box(s*.366,2.277,0,.043,.103,.058,0x8e855d);
    g.box(s*.366,2.22,0,.033,.054,.042,0x414844);
    for(let i=0;i<23;i++){
      put(x+s*(.336+i*.03/22),.724+i*.066,z,i%2?18:108);
      link(g);
    }
  }
}

export function swings(g,put,stop){
  for(const x of [-1.67,0,1.67]){
    put(x,0,0);
    g.barrel(0,0,[[-.12,.112,0x99917b],[.069,.112,0xbcb09a],[.081,.094,0x3b6956],
      [.09,.055,0x244739],[.27,.054,frame],[2.443,.054,0x267365],
      [2.477,.044,0x43867a],[2.489,.019]],12);
    stop(x,0,.085,2.47);
  }
  for(const s of [-1,1]){
    const x=s*.835,z=s*.075;
    put(x,0,z);
    tube(g,[[-.835,2.321,-z],[-.56,2.321,0],[.56,2.321,0],[.835,2.321,-z]],.035,frame,10);
    for(const u of [-.366,.366])tube(g,[[u-.032,2.321,0],[u+.032,2.321,0]],.044,0x818875,10);
    sling(g,put,stop,x,z);
  }
}
