import {workshop,footprint} from './north-display-kit.js';
import {median} from './north-kaesong-median.js';
import {rod} from './north-moorings.js';
import {blank,panels,directionPaint} from './north-kaesong-panels.js';

const paint=0xf8f4e5,coat=0xebe9da,seam=0x9b988c;
const metal=0xb5b8ad,bolt=0x737571,rust=0x976543;
const edges=[-1,1],bars=[5.97,7.01],span=6;

function mast(g,x,foot){
  g.place(x,0,0,0);
  g.box(0,foot-.022,0,.68,.382,.66,0x8e8b81);
  g.box(0,foot+.177,0,.64,.052,.621,0xb5ad9a);
  g.box(0,foot+.224,0,.42,.046,.42,seam);
  for(const i of edges)for(const j of edges){
    g.box(.157*i,foot+.269,.157*j,.055,.065,.055,j===i?rust:bolt);
  }
  g.barrel(0,0,[[foot+.241,.19,metal],[foot+.296,.19,coat],
    [foot+.331,.132,paint],[foot+.612,.129,coat],[1.33,.128,paint],
    [7.283,.112,seam],[7.289,.123,coat],[7.333,.123,paint],[7.343,.09]],12);
  for(const y of bars){
    // Saddles wrap the tubes. The pair of tabs carries a bolt on each side.
    g.barrel(0,0,[[y-.087,.121,metal],[y-.07,.135,coat],[y+.058,.135,paint],[y+.07,.122]],10);
    for(const d of edges){
      g.box(d*.143,y,0,.106,.098,.056,coat);
      g.box(d*.168,y,.033,.042,.042,.069,bolt);
    }
  }
}

function rail(g,y){
  const pt=(x,i)=>{
    const a=i*Math.PI*.25;
    return [x,y+Math.cos(a)*.047,.158+Math.sin(a)*.047];
  };
  for(let i=0;i<8;i++)g.face(pt(-6.19,i),pt(-6.19,i+1),pt(6.19,i+1),pt(6.19,i),paint);
  for(const d of edges){
    g.box(6.18*d,y,.158,.038,.096,.096,metal);
    g.box(6.023*d,y,.16,.135,.133,.111,coat);
    g.box(6.023*d,y,.226,.036,.036,.035,bolt);
    for(const xx of [5.42,1.565]){
      g.box(xx*d,y,.158,.036,.117,.114,seam);
      g.box(xx*d+.027,y,.158,.025,.117,.114,metal);
    }
  }
}

function panel(g,x,i){
  const width=i===1?2.85:2.439,h=1.697;
  g.place(x,6.49,0,0);
  // Folded lip, dull back and two hat channels visible from the return road.
  g.box(0,0,.291,width,h,.07,metal);
  g.box(0,0,.333,width-.013,h-.014,.012,seam);
  g.front(0,0,.341,width-.019,h-.018,0xffffff,panels[i]);
  for(const d of edges){
    const u=(width/2-.38)*d;
    g.box(u,0,.234,.126,h-.091,.043,0x85877f);
    g.box(u,0,.222,.054,h-.073,.042,coat);
    g.box(0,d*(h/2-.055),.245,width-.121,.044,.044,0xc7cabb);
    for(const v of bars){
      g.box(u,v-6.49,.141,.17,.174,.044,metal);
      for(const j of edges)g.box(u+.058*j,v-6.49,.109,.032,.031,.018,bolt);
    }
  }
}

function frame(T,site){
  const g=workshop(T,256,blank);
  mast(g,-span,site.median-site.y);
  mast(g,span,site.shoulder-site.y);
  g.place(0,0,0,0);
  for(const y of bars)rail(g,y);
  for(let i=0;i<=11;i++){
    const x=(i-5.5)*.972;
    const a=i%2?1:0;
    rod(g,[x-.486,bars[a],.124],[x+.486,bars[1-a],.124],.023,i%3?coat:metal);
  }
  for(const d of edges){
    rod(g,[d*5.42,5.97,.165],[d*5.42,7.01,.165],.027,coat);
    rod(g,[d*5.34,7.017,.157],[d*5.423,7.017,.157],.037,rust);
  }
  for(const [i,x] of [-3.155,0,3.155].entries())panel(g,x,i);
  return g.finish();
}

export function createScenery({T,scene,sites,collider,terrain}){
  const [site]=sites;
  const {x,y,z,angle}=site,a=angle*Math.PI/180;
  const map=directionPaint(T),material=new T.MeshLambertMaterial({map,vertexColors:true});
  const mesh=new T.Mesh(frame(T,site),material);
  mesh.name='KP Kaesong road gantry';
  mesh.position.set(x,y,z);
  mesh.rotation.y=-a;
  mesh.receiveShadow=true;
  // Only the two plinths touch the ground. Keep both lanes open.
  const hits=edges.map(d=>footprint({
    x:x+Math.cos(a)*span*d,z:z+Math.sin(a)*span*d,angle,y:d<0?site.median:site.shoulder
  },.34,-.33,.33,7.48));
  scene.add(mesh);
  collider?.addExtra(hits);
  let closed=false,strip;
  const ready=terrain(-39,-45).then(tile=>{
    if(closed||!tile)return;
    strip=median(T,site,tile);
    scene.add(strip.shrubs);
    collider?.addExtra(strip.hits);
  });
  function dispose(){
    if(closed)return;
    closed=true;
    if(strip){
      const {shrubs,hits}=strip;
      collider?.removeExtra(hits);
      shrubs.removeFromParent();
      globalThis.__koopRest?.discard?.(shrubs.geometry);
      shrubs.geometry.dispose();shrubs.material.map.dispose();shrubs.material.dispose();
      strip=null;
    }
    mesh.removeFromParent();
    collider?.removeExtra(hits);
    globalThis.__koopRest?.discard?.(mesh.geometry);
    mesh.geometry.dispose();map.dispose();material.dispose();
  }
  return {ready,dispose};
}
