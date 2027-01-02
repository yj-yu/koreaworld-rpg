// Display model, not a navigable vessel or a survey. plaza-sites supplies
// the water, axis, sizes, paint and all 46 pieces. The estimated hull
// stations, curved back, plating, ports and raised neck use the turtle
// version of warship() in scripts/lib/r4-south-coast/hansan.mjs. Keep
// Yeosu's original mast-free silhouette and its own counts of oars/spikes.
import {Kit,mul} from '../../../scripts/lib/park-props/kit.mjs';

export function displayHull(items) {
  const [body,rim,shell,ridge]=items,base=body.y-.6;
  const L=body.s[2]/2,W=body.s[0]/2,H=body.y+body.s[1]/2-base;
  const deck=rim.y+rim.s[1]/2-base,roof=ridge.y+ridge.s[1]/2-base;
  const half=shell.s[2]/2,breadth=shell.s[0]/2;
  const k=new Kit(1),v=(...p)=>k.vec(...p),parts=[];
  function save(slot,uv) {
    for(const f of k.tris.splice(0)) parts.push({...f,slot,uv:uv && f.p.map(uv)});
  }
  function local(it) {
    const a=it.x-body.x,b=it.z-body.z,c=Math.cos(body.yaw),s=Math.sin(body.yaw);
    return [c*a-s*b,it.y-base,s*a+c*b];
  }
  // Widen the gunwale over the keel. The two ends stay within the source
  // box and the upper deck follows the same succession of beam widths.
  const profile=[[-2,.62,.82],[-1,.78,.66],[.4,.8,.62],[1.5,.66,.68],[2.1,.5,.84]];
  const stations=profile.map(([z,w,h])=>[(z-.05)/2.05,w/.8,(h-.62)*1.5]);
  const sides=[-1,1],wood=body.col,trim=mul(wood,.55);
  // Keep a 4 cm shoulder under each end of the vaulted cover. The
  // sharper lower bow still follows the original miniature's profile.
  const shoulder=w=>Math.max(w,(breadth+.04)*2/rim.s[0]);
  const point=(i,s,t)=>{
    const [z,w,h]=stations[i];
    if(t===0) return v(s*W*w*.6,body.y-base-body.s[1]/2,z*L*.8);
    if(t===1) return v(s*(W-.056)*w,H+h,z*(L-.016));
    return v(s*rim.s[0]*.5*shoulder(w),deck,z*rim.s[2]*.5);
  };
  function face(a,b,c,d,col,flip=false) {
    if(flip) k.quad(d,c,b,a,col);
    else k.quad(a,b,c,d,col);
  }
  for(let i=0;i<stations.length-1;i++) {
    for(const s of sides) {
      for(let t=0;t<2;t++)
        face(point(i,s,t),point(i,s,t+1),point(i+1,s,t+1),point(i+1,s,t),t?mul(wood,1.25):wood,s<0);
      const a=point(i,s,1),b=point(i+1,s,1);
      // A thin rubbing strake follows the shear, with its back embedded.
      k.beam(a,b,.11,.12,trim,{skip:'zZ'});
    }
    face(point(i,-1,0),point(i,1,0),point(i+1,1,0),point(i+1,-1,0),trim);
    face(point(i,-1,2),point(i+1,-1,2),point(i+1,1,2),point(i,1,2),wood);
  }
  for(const i of [0,stations.length-1]) for(let t=0;t<2;t++)
    face(point(i,-1,t),point(i,1,t),point(i,1,t+1),point(i,-1,t+1),wood,i===0);
  save(9,({z,y})=>[z,y]);

  // The source uses two shell boxes. Refit their common cross section
  // to the arched surface. Variable-height ends share the exact deck.
  const crown=z=>(roof-deck)*(1-.25*(z/half)**2);
  const steps=12;
  const arc=(z,i)=>v(breadth*Math.cos(i*Math.PI/steps),deck+Math.sin(i*Math.PI/steps)*crown(z),z);
  for(let i=0;i<steps;i++) {
    for(let j=-6;j<6;j++) {
      const a=half*j/6,b=half*(j+1)/6;
      face(arc(a,i),arc(a,i+1),arc(b,i+1),arc(b,i),mul(shell.col,.94+.12*((i+j+6)%2)));
    }
    for(const s of sides) {
      const z=s*half,a=arc(z,i),b=arc(z,i+1),c=v(0,deck,z);
      if(s>0) k.tri(c,a,b,shell.col);
      else k.tri(c,b,a,shell.col);
    }
  }
  save(8,({x,z})=>[z,breadth*Math.acos(Math.min(1,Math.max(-1,x/breadth)))]);
  for(const it of items.slice(4,26)) {
    const [x,y,z]=local(it),start=deck+crown(z)*Math.sqrt(1-(x/breadth)**2)-.08;
    k.cyl([x,start,z],[x,y+it.s[1]/2,z],it.s[0]/2,0,6,it.col);
  }
  save(10);
  // Include the original bow and snout centres. The neck meets the sheer
  // at the stem. Back-swept horns, eyes and muzzle stay inside the head.
  const head=items[26],nose=items[27],gold=head.col,bronze=mul(gold,.65);
  const [,hy,hz]=local(head),[,ny,nz]=local(nose);
  k.tube([[0,H,L-1.25],[0,H+.15,L-.15],[0,hy-.05,hz-.28],[0,hy,hz]],.38,8,bronze);
  k.at([0,hy,hz],[Math.PI/2,0,0],q=>q.lathe([0,0,0],
    [[0,-.72],[.45,-.6],[.58,-.15],[.5,.41],[.32,.63],[0,.65]],9,gold,{smooth:1}));
  k.cyl([0,ny,nz-.61],[0,ny,nz+.48],.36,.26,8,gold);
  k.cyl([0,ny,nz+.47],[0,ny,nz+.49],.16,.16,8,trim);
  k.box([0,ny-.29,nz],[.48,.11,1.09],bronze);
  for(const s of sides) {
    k.cyl([s*.26,hy+.27,hz],[s*.56,hy+.69,hz-.59],.11,.012,7,bronze);
    k.bolt([s*.438,hy+.15,hz+.36],[s,.2,.4],.092,.082,trim);
  }
  save(11);

  // Port and blade use the source longitudinal stations. Its parallel
  // bars become oars ending against the water at the same lateral reach.
  for(const it of items.slice(28)) {
    const [x,,z]=local(it),s=Math.sign(x),along=z*2/rim.s[2];
    const i=stations.findIndex(a=>a[0]>=along),a=stations[i-1],b=stations[i];
    const slope=(shoulder(b[1])-shoulder(a[1]))/(b[0]-a[0]);
    const w=s*.5*rim.s[0]*(shoulder(a[1])+slope*(along-a[0]));
    const angle=Math.atan(s*slope*rim.s[0]/rim.s[2]);
    k.box([w+s*.07,deck-.16,z],[.16,.255,.53],trim,{rot:[0,angle,0]});
    const at=t=>[w+(x-w)*t,deck-.14-(deck-.16)*t,z-it.s[2]*.37*t];
    k.cyl(at(0),at(.8),it.s[0]/2,.055,6,it.col);
    k.beam(at(.74),at(1),.145,.067,it.col);
  }
  save(12);
  return parts;
}
