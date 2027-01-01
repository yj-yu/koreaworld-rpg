// Facade and roof details shared by the offices, in site-local metres.
import {signStrips} from './sign-strokes.mjs';
import { retailMesh } from './myeong-retail.mjs';
import { officeGlass } from './teheran-glass.mjs';

const {cos,sin,PI}=Math;
const charcoal=0x203044,aluminium=0xafbbc4,steel=0x697e8b,edge=0x415667;
const circle=(x,z,r,n)=>Array.from({length:n},(_,i)=>{
  const a=i*2*PI/n;
  return [x+r*cos(a),z+r*sin(a)];
});
const rect=(a,b,c,d)=>[[a,c],[b,c],[b,d],[a,d]];

// Raised neutral lettering. The centre names are place identifiers.
// There are no corporate badges or proprietary sign images.
const outlines={
  5:'91 21 25 75 86 89 7a 2a',
  6:'81 41 23 29 3a 7a 89 86 75 25',
  T:'11 91/51 5a',
  방:'11 15 55 51/13 53/71 76/73 93/37 67 78 79 6a 3a 29 28 37',
  송:'51 52 24/52 84/54 56/16 96/37 67 78 79 6a 3a 29 28 37',
  0:'31 71 82 89 7a 3a 29 22 31', 2:'23 32 41 71 82 84 28 2a 8a',
  3:'21 71 82 84 75 45/75 86 89 7a 2a', 7:'21 81 82 3a',
  4:'76 16 51 71 7a/76 96', 8:'35 24 22 31 71 82 84 75 35 26 29 3a 7a 89 86 75',
  9:'86 36 25 22 31 71 82 88 6a 3a',
  A:'1a 14 31 71 94 9a/18 98', N:'1a 11 9a 91', C:'91 31 13 18 3a 9a',
  H:'11 1a/91 9a/15 95', O:'31 71 93 98 7a 3a 18 13 31',
  R:'1a 11 71 93 94 76 16/56 9a', 1:'23 51 5a/2a 8a',
  여:'23 43 54 57 48 28 17 14 23/81 8a/63 83/67 87',
  의:'32 62 73 75 66 36 25 23 32/18 78/91 9a',
  도:'81 21 25 85/57 5a/1a 9a',
  우:'31 71 82 84 75 35 24 22 31/17 97/57 5a',
  체:'21 41/13 53/33 35 18/35 58/46 66/61 69/81 8a',
  국:'21 81 84/15 95/55 57/27 87 8a',
  G:'81 21 12 19 2a 8a 86 56',
  S:'81 21 12 14 25 75 86 89 7a 1a',
  I:'21 81/51 5a/2a 8a',
  D:'11 61 83 88 6a 1a 11',
  E:'91 11 1a 9a/15 75', F:'91 11 1a/15 75',
  B:'15 11 71 82 84 75 15/75 86 89 7a 1a 15',
  타:'51 11 19 59/15 55/71 7a/75 95',
  워:'16 66/39 36/71 7a/58 78/21 41 52 53 44 24 13 12 21',
  금:'11 81 84/15 95/27 87 8a 2a 27',
  융:'31 71 82 73 33 22 31/15 95/35 37/75 77/37 77 88 89 7a 3a 29 28 37',
  센:'31 34 16/34 56/44 64/62 66/81 88/28 2a 8a',
  터:'41 11 19 49/15 45/81 8a/65 85',
  아:'23 43 54 57 48 28 17 14 23/71 7a/75 95',
  주:'21 81/51 53 25/53 85/17 97/57 5a',
  빌:'11 15 55 51/13 53/81 85/27 87 88 28 2a 8a',
  딩:'51 11 15 55/81 85/37 77 88 89 7a 3a 29 28 37',
};
export function officeKit(site,facade) {
  const blue=site.blueGlass??(site.id==='gs-tower'||site.id==='seoul-international-tower');
  const {uv,png}=officeGlass(blue,facade);
  const mesh=retailMesh(site.id,0,0,{unitsPerMetre:site.unitsPerMetre??180,roughness:.27,metallic:.18,receiveShadow:true,meshopt:false,panelOpacity:site.panelOpacity});
  const {strip,face,roof,block}=mesh;
  const sides=ring=>ring.map((p,i)=>strip(p,ring[(i+1)%ring.length]));
  function nameplate(wall,s,y,d,height,label=site.sign??site.name) {
    const text=[...label],k=height/11, start=s-(text.length*11-1)*k/2;
    wall.extrusion(start-.45*k,s*2-start+.45*k,y-k,y+height+k,d-.08,d,0x233647,steel);
    wall.surface(s*2-start+.45*k,start-.45*k,y-k,y+height+k,d-.08,edge);
    for(let i=0;i<text.length;i++)for(const path of (site.letters?.[text[i]]??outlines[text[i]]).split('/')) {
      if(site.joinLetters){
        for(const quad of signStrips(path,site.strokeRadius??.54)){
          const x=s*2-start-11*i*k;
          face(quad.map(([u,v])=>wall.p(x-u*k,y+height+v*k,d+.036)),uv('light'));
        }
        continue;
      }
      let last;
      for(const xy of path.split(' ')) {
        const a=start+(11*i+parseInt(xy[0],16))*k,b=y+height-parseInt(xy[1],16)*k;
        if(last){
          const [x,z]=last;
          const h=k*(site.strokeRadius??.54)/Math.hypot(a-x,b-z),u=(a-x)*h,v=(b-z)*h;
          // Strips run clockwise on the plan, right to left when
          // looking at the entrance from the street.
          face([[x-u+v,z-v-u],[a+u+v,b+v-u],[a+u-v,b+v+u],[x-u-v,z-v+u]]
            .map(([m,n])=>wall.p(s*2-m,n,d+.036)),uv('light'));
        }
        last=[a,b];
      }
    }
  }
  function entry(A,B,ground,top,label,sill=ground) {
    const side=strip(A,B);
    const {length:w,extrusion:rib,surface:panel,cap}=side;
    const R=w/2;
    panel(0,w,ground-.38,top,.09,uv('lobby'));
    const rows=4, bays=12;
    for(let i=0;i<=bays;i++){
      const t=i*w/bays, half=i%3===0?.119:.042;
      rib(t-half,t+half,ground-.38,top,.085,.27,i%3===0?aluminium:steel);
    }
    for(let j=1;j<rows;j++){
      const y=ground+(top-ground)*j/rows;
      rib(0,w,y-.05,y+.05,.086,.196,steel,aluminium);
    }
    // On a slope the sill meets the paving at the doors. The canopy
    // still clears the pedestrian lane out by the search pin.
    const y=ground+3.95;
    const bay=w/bays;
    // Three pairs of human-scale doors with fixed sidelights and a
    // glazed transom. Wide structural bays do not make wider door leaves.
    const leaf=Math.min(1.18,bay-.12), head=sill+2.64;
    for(let i=-1;i<=1;i++) {
      const mid=R+2*bay*i;
      for(const j of [-1,1]) {
        const a=mid+(j<0?-leaf:0), b=a+leaf, k=2*i+(j<0?2:3);
        panel(a,b,sill-.24,head,.292,uv('lobby',k/12,(k+1)/12,.97,.51));
        const h=mid+j*.195, jamb=mid+j*leaf;
        rib(jamb-.047,jamb+.047,sill-.24,y-.16,.079,.39,aluminium);
        rib(h-.026,h+.026,sill+.78,sill+1.87,.348,.397,0xe1c697);
        for(const y of [sill+.86,sill+1.78])rib(h-.024,h+.024,y,y+.055,.29,.35,steel);
        rib(a,b,sill+1.29,sill+1.36,.297,.315,0xb4c8ca);
        rib(a,b,sill-.26,sill+.121,.278,.32,steel);
      }
      rib(mid-.032,mid+.032,sill-.24,head,.08,.343,steel);
      rib(mid-leaf,mid+leaf,head,head+.13,.08,.42,edge,aluminium);
      panel(mid-leaf+.06,mid+leaf-.06,head+.028,head+.056,.431,uv('light'));
    }
    rib(R-3*bay,R+3*bay,y-.17,y,.27,.45,edge);
    const x=R-3.78*bay,X=w-x;
    rib(x,X,y+.05,y+.26,.08,3.49,steel,0x708d9a,0x465667);
    rib(x-.16,X+.16,y-.05,y+.31,3.43,3.63,edge,aluminium);
    cap(x+.14,X-.14,y+.02,3.35,3.16,uv('light'));
    for(let j=0;j<8;j++) {
      const t=x+(X-x)*(j+.5)/8;
      cap(t-.37,t+.37,y+.021,1.68,1.52,uv('light'));
      rib(t-.31,t+.31,y+.08,y+.109,3.625,3.65,steel);
    }
    for(let i=0;i<=8;i++){
      const t=x+(X-x)*i/8;
      rib(t-.045,t+.045,y-.07,y+.32,.19,3.42,aluminium);
    }
    nameplate(side,R,y-.35,3.75,.91,label);
    rib(0,w,top-.26,top,.085,.41,edge,aluminium);
    // A street collider can sit behind the new glass. Fit the door plane
    // and the canopy separately so a pedestrian can walk under the latter.
    const volume=(l,r,d,D,low,h)=>{
      const pts=[[l,d],[r,d],[r,D],[l,D]].map(([s,t])=>{
        const [x,,z]=side.p(s,0,t);
        return [+x.toFixed(3),+z.toFixed(3)];
      });
      return {pts,low:+low.toFixed(3),h:+h.toFixed(3)};
    };
    return [volume(0,w,-.62,.292,ground-.38,top),
      volume(x-.16,X+.16,.19,3.63,y-.07,y+.32)];
  }

  function plant(x,z,w,d,y,h) {
    block(x-w/2,x+w/2,z-d/2,z+d/2,y,y+h,steel,0xaeb7b9);
    for(const {length:l,surface} of sides(rect(x-w/2-.025,x+w/2+.025,z-d/2-.025,z+d/2+.025)))
      surface(.15,l-.15,y+.17,y+h-.16,0,uv('vent'));
    for(const cx of [x-w/4,x+w/4]){
      const r=Math.min(w/5,d*.41);
      roof(circle(cx,z,r,16),y+h+.018,charcoal);
      for(let i=-3;i<=3;i++){
        const X=cx+i*r*.25, span=Math.sqrt(r*r-(X-cx)**2);
        block(X-.028,X+.028,z-span,z+span,y+h+.024,y+h+.064,steel);
      }
    }
  }

  function helipad(x,z,w,d,base,Y,tint,{turn=false,ringMark=true}={}) {
    const ring=(r,n=32)=>circle(x,z,r,n);
    const radius=Math.min(w,d)*.44;
    const deck=Y-.028;
    // Service core, ventilated gap and a thin white perimeter beam.
    block(x-w*.32,x+w*.32,z-d*.32,z+d*.32,base,Y-.47,edge,steel);
    for(const a of [-1,1])for(const b of [-1,1]) {
      const u=x+a*(w/2-1.2),v=z+b*(d/2-1.2);
      block(u-.22,u+.22,v-.22,v+.22,base,Y-.23,steel);
    }
    block(x-w/2,x+w/2,z-d/2,z+d/2,Y-.5,deck,aluminium,tint);
    face([[x-w/2,Y-.5,z-d/2],[x+w/2,Y-.5,z-d/2],[x+w/2,Y-.5,z+d/2],[x-w/2,Y-.5,z+d/2]],steel);
    const line=0xf6f3d9, outer=ring(radius), inner=ring(radius-.29);
    if(ringMark)for(let i=0;i<outer.length;i++){
      const j=(i+1)%outer.length;
      face([outer[i],inner[i],inner[j],outer[j]].map(([a,b])=>[a,Y,b]),line);
    }
    for(const side of sides(rect(x-w/2,x+w/2,z-d/2,z+d/2))){
      side.cap(.22,side.length-.22,Y,-.41,-.23,line);
      for(const s of [.5,side.length/2,side.length-.5])
        side.surface(s-.19,s+.19,Y-.41,Y-.14,.018,uv('light'));
    }
    const l=radius*.29,span=radius*.47;
    if(turn){
      for(const Z of [z-l,z+l])roof(rect(x-span,x+span,Z-.26,Z+.26),Y,line);
      roof(rect(x-.25,x+.25,z-l+.26,z+l-.26),Y,line);
    }else{
      for(const X of [x-l,x+l])roof(rect(X-.26,X+.26,z-span,z+span),Y,line);
      roof(rect(x-l+.26,x+l-.26,z-.25,z+.25),Y,line);
    }
    return [x-w/2,x+w/2,z-d/2,z+d/2,Y];
  }
  return {...mesh,uv,sides,rect,circle,nameplate,entry,plant,helipad,finish:async()=>mesh.finish(await png(site.encodeAtlas))};
}
