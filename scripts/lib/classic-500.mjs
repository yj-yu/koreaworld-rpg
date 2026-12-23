// The Classic 500 at Konkuk University Station. North A and south B
// share a five-storey street wall. Coordinates in metres, +z south.
// See contributions/assets/the-classic-500.json for geometry sources.
import { retailMesh } from './myeong-retail.mjs';
import { streetGlazing } from './star-city-frontage.mjs';
import { classicSkin } from './classic-skin.mjs';

const ry=-Math.acos(.926),deck=21.45;
export const classicSite={
  id:'the-classic-500',name:'더클래식500',english:'The Classic 500',gu:'광진구',
  previousName:'더클래식500 노유자시설동',kind:7,flags:40,tile:'16_6',index:57,previous:1812*.1,
  key:'4eb6fcc1143ce17b3966d971b298fa8b95f2a6ab294c80042c6a2a53bef5eec1',
  x:8200.9,z:3120.8,h:181.2,ry,r:60,yOff:0,
  landings:[[4.2,-23,50],[3.47,29.75,40]],
  lobby:57,porch:[8223.7,3125.3,12.8],
};
const ink=0x293846,steel=0x667483,bright=0xb5c3cc,ivory=0xd3cabc;
const cladding=0xc2b08d,dark=0x72644f,white=0xf0f1e9;
const box=(l,r,n,s)=>[[l,n],[r,n],[r,s],[l,s]];
const towers=[{
  // The two recessed spines and opposing glass wings give each
  // tower a notched plan. The longer slot faces the other tower.
  h:classicSite.h,
  plan:[[-4.5,-38.8],[12,-38.8],[12,-30],[21.85,-22.25],[28,-22.25],[28,-4.5],
    [18.3,-4.45],[16,1],[10.3,1.2],[10,-4.85],[1.3,-4.55],[1.6,.7],
    [-5.1,1],[-8.1,-3],[-19.8,-2],[-21.5,-20],[-11.9,-20.9]],
  terraceSide:13,core:[7,8,10,11,12],slot:[1,3,6,9,15],
  fins:[0,2,4,13,14,16],tips:[1,4,15],
  far:[[-4.5,12,-38.8,-2],[-20.5,28,-22,-4]],
  plant:[-17,-8.5,-18,-7],
},{
  // 148.3 m is a parallax estimate, not a second 50-storey block.
  h:148.3,
  plan:[[10.1,46],[-4.9,46],[-5,39],[-14.9,27.8],[-18,27.9],[-18,14.8],
    [-6.1,14.5],[-6.2,8.2],[-1.8,8.1],[-1.7,13.9],[9.2,13.7],[9,6.6],
    [15.4,6.5],[15.6,13.9],[28.7,13.7],[28,28.8],[21,28.9]],
  terraceSide:5,core:[6,7,8,10,11,12],slot:[1,3,9,15],
  fins:[0,2,4,5,14,16],tips:[1,4,14],
  far:[[-5,12,14,46],[-18,28,14,28]],
  plant:[16.5,25,16.1,25.5],
}];

export async function classic500() {
  const {uv,png}=classicSkin();
  const {face,strip,roof,block,detail,finish}=retailMesh(classicSite.id,0,0,{
    unitsPerMetre:180,meshopt:false,roughness:.28,metallic:.19,receiveShadow:true,
  });
  const coll=[],far=[[-29,27,-42,44,5,deck,cladding]],walls=[5];
  const sides=plan=>plan.map((p,i)=>strip(p,plan[(i+1)%plan.length]));
  function solid(pts,low,h,lift){
    coll.push({pts,low,h,lift});
  }
  function helipad(x,z,y,h,lift,plan){
    const l=x-10.56,r=x+10.56,n=z-10.56,s=z+10.56;
    // Both decks share a continuous edge. The paint is flush with the slab.
    // Shade the support beneath the existing one-metre overhang.
    const shade=(_,v,z,normal)=>({normal,color:v>y?0x344454:0x879699});
    for(const edge of sides(box(l+1,r-1,n+1,s-1)))
      edge.surface(0,edge.length,y,h-.5,0,shade);
    // One corner of each plinth projects past the kink of the glass
    // wing. Close just that underside, without covering the existing roof.
    const [[a,b],[u,v],[c,d]]=plan.slice(1,4);
    const X=lift?l+1:r-1,Z=lift?s-1:n+1;
    const foot=u+(Z-v)*(a-u)/(b-v),side=v+(X-u)*(d-v)/(c-u);
    face([[foot,y,Z],[X,y,Z],[X,y,side],[u,y,v]],steel);
    face([[l,h-.5,n],[r,h-.5,n],[r,h-.5,s],[l,h-.5,s]],steel);
    face([[l,h,n],[l,h,s],[r,h,s],[r,h,n]],uv('pad'+lift));
    solid(box(l,r,n,s),y,h,lift);
    for(const wall of sides(box(l,r,n,s)))wall.surface(0,wall.length,h-.5,h,0,uv('edge'));
  }

  function tower({plan,h,terraceSide,core,slot,fins,tips,far:boxes,plant},lift){
    const [x,z,floors]=classicSite.landings[lift];
    const y=h-5.4,top=y-6.5;
    const tip=i=>tips.includes(i%plan.length)?y+3.35:y;
    // Fold the two sides of each gable into one joint. Taper the cap
    // to the deck at its ends so it never crosses the walking surface.
    const edges=sides(plan);
    function peak(i){
      const n=plan.length,[x,z]=plan[i%n];
      const a=edges[(i+n-1)%n],b=edges[i%n];
      const d=.26/(1+a.dx*b.dx+a.dz*b.dz);
      return [x-(a.dz+b.dz)*d,tip(i)-.14,z+(a.dx+b.dx)*d];
    }
    for(const [i,wall] of edges.entries()){
      const {length:w,surface,p,cap,end}=wall;
      const material=core.includes(i)?'core':slot.includes(i)?'slot':'suite';
      const columns=Math.max(1,Math.round(w/1.44));
      const width=material==='suite'?columns/24:material==='core'?.75:1;
      const a=material==='suite'?((lift*3+i*5)%(25-columns))/24:0;
      // The pale return beside the pool has a ribbon of short windows.
      // Mirror this strip so both towers turn their dark edge to the west.
      const skin=i===terraceSide?
        ['core',lift?56/72:1,lift?1:56/72]:[material,a,a+width];
      // Each diagonal glass wing meets its dark service slot with a
      // tapered head. A and B have the slot at opposite ends.
      const left=top-(i===2&&!lift?5.2:0),right=top-(i===2&&lift?5.2:0);
      const suite=uv(...skin,1,1-(floors-5)/45);
      const dy=(suite[0][1]-suite[1][1])/(top-deck+.03);
      suite[1][1]+=(top-left)*dy;
      suite[2][1]+=(top-right)*dy;
      face([p(0,deck-.03),p(0,left),p(w,right),p(w,deck-.03)],suite);
      if(lift&&i===terraceSide){
        // Keep the narrow planted ledge behind the white recliners,
        // inside the existing player's stand-off from this wall.
        const [u,v,r,t]=uv('hedge'),head=deck+.89;
        surface(.48,w-.28,deck,head,.24,[v,r,t,u]);
        cap(.48,w-.28,head,0,.24,0x567043);
        end(.48,deck,head,0,.24,0x3e512e);
        end(w-.28,deck,head,.24,0,0x3e512e);
      }
      // The dark edge is a real projecting return. Keep the window
      // lines horizontal even where a light blade rises to the corner.
      if(fins.includes(i)){
        // Each fin meets the solid podium. Leave out the buried bottom cap.
        const endY=tip(i)-.42;
        surface(-.05,.32,deck,endY,.31,uv('spine'));
        cap(-.05,.32,endY,-.05,.31,steel);
        end(-.05,deck,endY,-.05,.31,ink);
        end(.32,deck,endY,.31,-.05,ink);
      }
      const aY=tip(i),bY=tip(i+1),lip=(aY>y||bY>y)?.54:0;
      // Clip horizontal louvres to the angular parapet instead of
      // stretching each course to the tip of the sloping wing.
      // Retain the illuminated outline at distance. Crop out the flat
      // light where a separate angled strip meets this face.
      const pale=i===terraceSide;
      const screen=uv('crown',pale?.91:0,pale?1:.8,1,lip?.1:i===2?.038:0);
      const low=Math.min(left,right),high=Math.max(aY,bY)-lip;
      const bottom=screen[0][1],scale=(bottom-screen[1][1])/(high-low);
      for(const [j,h] of [left,aY-lip,bY-lip,right].entries())
        screen[j][1]=bottom-(h-low)*scale;
      face([p(0,left),p(0,aY-lip),p(w,bY-lip),p(w,right)],screen);
      if(lip) {
        const ridge=peak(aY>y?i:i+1);
        face([p(w,y),ridge,p(0,y)],steel);
        face([p(0,aY),ridge,p(w,bY)],bright);
        face([p(0,aY-lip),p(0,aY),p(w,bY),p(w,bY-lip)],uv('tip'));
      }
    }
    // The arrival court soffit meets the slightly oblique edge of A.
    // Use the actual wall endpoints to keep the underside closed.
    if(!lift){
      const [[a,b],[u,v]]=plan.slice(5,7),low=deck-.03;
      face([[u,low,-13],[a,low,-13],[a,low,b],[u,low,v]],steel);
    }
    roof(plan,y,0x808686);
    solid(plan,deck-.03,y,lift);
    const [l,r,n,s]=plant;
    // Stamp the vents onto the plant room to avoid a second layer of
    // almost coplanar, opaque faces on its sides and lid.
    const room=box(l,r,n,s);
    solid(room,y,y+2.78,lift);
    for(const q of sides(room))q.surface(0,q.length,y,y+2.78,0,uv('vent'));
    face([0,3,2,1].map(i=>[room[i][0],y+2.78,room[i][1]]),uv('plant'));
    helipad(x,z,y,h,lift,plan);
    for(const b of boxes){
      far.push([...b,deck-.03,y,0x4c657c]); walls.push(-14);
    }
    far.push([x-10.56,x+10.56,z-10.56,z+10.56,y,h,bright]);walls.push(0);
  }

  // A and B meet at the centreline. Use one head and soffit to avoid
  // two coincident end caps. The fascia turns under and behind the sign.
  function entrances(){
    const x=21.34,w=8.9,W=2*w,glass=.16,sill=-8/180;
    const {surface,cap,end,p,extrusion:rib}=strip([x,-w],[x,w]);
    for(const lift of [0,1]){
      const start=lift*w,z=start-w/2;
      surface(start,start+w,sill,12.4,0,uv('lobby'));
      // The outer leaves cross a dip in the forecourt. Seat their sill
      // eight mesh units below the datum, within the 5 cm street limit.
      for(const a of [start+1.62,start+4.45]){
        surface(a,a+2.83,sill,3.35,glass,uv('door'));
        for(const b of [1.21,1.62])rib(a+b-.027,a+b+.027,1.03,1.81,glass,.269,ivory);
      }
      end(start+1.62,sill,3.35,0,glass,steel);
      end(start+7.28,sill,3.35,glass,0,steel);
      surface(start,start+.95,3.56,4.36,2.8,ink);
      surface(start+.95,start+w-1.14,3.56,4.36,2.8,uv('letters',1,0));
      surface(start+w-1.14,start+w,3.56,4.36,2.8,uv(lift?'B':'A',1,0));
      solid(box(x-.62,x+glass,z-w/2,z+w/2),0,12.4,lift);
      solid(box(x,x+2.8,z-w/2,z+w/2),4.04,4.36,lift);
    }
    // A shallow metal sill covers the dip next to the central mullion.
    // Its outer edge is below grade throughout the walking lane.
    cap(w-1.62,w+4.45,-7/180,-.02,.82,steel);
    // Splay the two edges back to the narrower street glazing.
    const jamb=(s,t)=>[p(s,sill,-.42),p(s,12.4,-.42),p(t,12.4),p(t,sill)];
    const north=jamb(-.48,0),south=jamb(W+.38,W);
    face(north,steel);
    face([north[1],south[1],south[2],north[2]],steel);
    face(south.reverse(),steel);
    rib(0,W,3.35,3.535,0,.24,bright);
    cap(0,W,4.36,0,2.8,bright);
    cap(0,W,3.56,2.8,2.64,steel);
    surface(W,0,3.56,4.05,2.64,steel);
    const [a,b,c,d]=uv('soffit');
    cap(0,W,4.05,2.64,0,[b,c,d,a]);
    end(0,4.05,4.36,0,2.8,steel);
    end(W,4.05,4.36,2.8,0,steel);
    end(0,3.56,4.05,2.64,2.8,ink);
    end(W,3.56,4.05,2.8,2.64,ink);
  }

  // The south-west lantern flares towards the roof. The glass, mullions
  // and shadows share the folded skin. No bars floating in front of it.
  function lantern({p,length:w}){
    // The visible head rises towards the centre fold in the architect's
    // south-west view. Keep the crest outside the playable deck.
    const line=(drop,out)=>[p(0,deck-drop,out),p(w*.47,deck+1.18-drop,.72+out),p(w,deck-drop,out)];
    const low=line(.15,0),rim=line(.05,.05),high=line(0,0);
    const [b,c,d]=low,a=p(1.02,4.8),e=p(w-2.62,4.8),f=p(w*.45,4.8);
    const [A,B,C,D]=uv('glass',0,.5),[,G,H,E]=uv('glass',.5,1);
    face([a,b,c],[A,B,C]);
    face([a,c,f],[A,C,D]);
    face([f,c,e],[D,G,E]);
    face([c,d,e],[G,H,E]);
    for(const i of [0,1]){
      face([low[i],rim[i],rim[i+1],low[i+1]],bright);
      face([rim[i],high[i],high[i+1],rim[i+1]],white);
    }
    face([low[0],high[0],rim[0]],steel);
    face([low[2],rim[2],high[2]],steel);
    face([high[0],high[2],high[1]],steel);
    // At close range the centre mullion stands proud of both panes.
    // Taper its two returns to the common point under the coping.
    detail(()=>{
      const x=w*.45;
      // Slope the foot up from the soffit to keep the two surfaces
      // separate after the vertices are rounded to mesh units.
      const l=p(x-.09,4.8),r=p(x+.09,4.8),nose=p(x,4.83,.13);
      face([l,c,nose],bright);
      face([nose,c,r],steel);
      face([l,nose,r],ink);
    });
    face([p(0,4.8),b,a],ivory);
    face([e,d,p(w,4.8)],ivory);
  }

  const podiumPlan=[[-28.7,-41.67],[-3.2,-41.67],[-3.2,-46.24],[29.99,-46.71],
    [29.86,-12.73],[23.09,-12.73],[23.09,-9.12],[21.14,-9.12],[21.14,9.11],
    [22.8,9.11],[22.8,12.81],[29.52,12.81],[29.31,46.42],[-12.66,46.72],
    [-12.66,44.15],[-19.88,44.15],[-29.49,41.8],[-29.1,26.5],[-29.01,6.5],
    [-28.98,-9.25],[-28.9,-22.7]];
  function podium(){
    const plan=podiumPlan;
    streetGlazing(classicSite,plan,{strip,face,uv});
    roof(plan,deck,0x968d7d);
    // The 25 m outdoor pool runs across the shared level between the wings.
    // Keep the deck walkable. The water is surface art only.
    const terrace=box(-27,6,-1.6,12.3);
    face([0,3,2,1].map(i=>[terrace[i][0],deck+.01,terrace[i][1]]),uv('planks'));
    const water=box(-23.7,1.3,1.54,7.54);
    face([0,3,2,1].map(i=>[water[i][0],deck+.022,water[i][1]]),uv('pool'));
    // Bent sun loungers on both edges of the timber deck. Each end
    // meets the deck and leaves an open path along the coping.
    for(const z of [-1.34,11.97])for(const x of [-17.4,-13.89,-10.38]){
      const side=z<0?1:-1;
      const p=(u,v,h)=>[x+u*side,deck+h,z+v*side];
      const slat=(a,b,c,d,tint)=>face([p(0,a,b),p(0,c,d),p(.74,c,d),p(.74,a,b)],tint);
      slat(.23,.008,0,.8,steel);
      slat(0,.8,.67,.29,z<0?steel:ivory);
      slat(.67,.29,1.89,.35,z<0?0x65594f:white);
      slat(1.89,.35,1.86,.009,bright);
    }
    const west=[-29,0],east=[21.14,0];
    solid([...plan.slice(0,8),east,west,...plan.slice(19)],4.8,deck,0);
    solid([east,...plan.slice(8,19),west],4.8,deck,1);
    for(const [i,wall] of sides(plan).entries()){
      const {surface,p,length:w}=wall;
      if(i===16){
        lantern(wall);
        continue;
      }
      const panes=i===4||i===10;
      const mat=panes?'glass':i===18?'front':i===17||i===19?'flank':'stone';
      const n=mat==='stone'?Math.max(1,Math.round(w/5.2)):6;
      const spans=Math.ceil(n/6);
      for(let j=0;j<spans;j++){
        surface(j*w/spans,(j+1)*w/spans,4.8,deck,0,uv(mat,0,panes?.5:Math.ceil(n/spans)/6));
      }
      // The upper and lower trims are part of the stone and glass
      // artwork, leaving the lobby and its transoms unobstructed.
      if(i===18){
        // The two slanted reveals at Neungdong-ro are different widths.
        // Close their side returns and horizontal edges against the stone.
        function blade(l,r,L,R,tint){
          const foot=4.825,head=deck-.025;
          const a=p(l,foot,.25),b=p(L,head,.25),c=p(R,head,.25),d=p(r,foot,.25);
          const A=p(l,foot,-.02),B=p(L,head,-.02),C=p(R,head,-.02),D=p(r,foot,-.02);
          face([a,b,c,d],tint);
          face([A,B,b,a],dark);
          face([d,c,C,D],dark);
          face([B,C,c,b],tint);
          face([D,A,a,d],dark);
        }
        blade(.02,1.24,1.73,2.56,0x99866f);
        blade(w-.91,w-.02,w-2.64,w-.02,0xf0ce63);
      }
    }
    entrances();
  }

  // Fold the trim back to the wall. Adjacent lengths meet at the
  // intersection of their offset lines. Bevel the free ends slightly
  // so the return stays clear of the neighbouring pane after rounding.
  function trim(edges,i,profile,colours,join){
    const {length:w,p,dx,dz}=edges[i],n=edges.length;
    function section(s,j){
      const {dx:u,dz:v}=edges[j];
      const offset=join(j)?(dx*v-dz*u)/(1+dx*u+dz*v):s?-.12:.12;
      return profile.map(([d,l,r=l])=>p(s+d*offset,s?r:l,d));
    }
    const a=(i+n-1)%n,b=(i+1)%n;
    const left=section(0,a),right=section(w,b);
    for(const [k,tint] of colours.entries()){
      const A=left[k],B=left[k+1],C=right[k+1],D=right[k];
      // A sloping belt turns into a horizontal one at the mitre.
      // Give the two triangles of that fold their own normals.
      if(A[1]===D[1]&&B[1]===C[1])face([A,B,C,D],tint);
      else{
        face([A,B,C],tint);
        face([A,C,D],tint);
      }
    }
    if(!join(a))face(left.reverse(),steel);
    if(!join(b))face(right,steel);
  }

  function towerRelief({plan,h,terraceSide,core,slot,tips,plant},lift){
    const edges=sides(plan),y=h-5.4,top=y-6.5,base=deck-.03;
    const [x,z,floors]=classicSite.landings[lift],groups=(floors-5)/5;
    const flat=j=>!tips.includes(j)&&!tips.includes((j+1)%plan.length);
    const belts=(i,last)=>!(i===5&&!lift)&&(last||!slot.includes(i));
    for(const [i,wall] of edges.entries()){
      const {length:w,p}=wall;
      // Fold the vertical rails over the joints in the day/night atlas.
      // Leave the narrow terrace ribbon and its hedge unobstructed.
      function rail(x,r,d,head,c){
        const a=p(x-r,deck),b=p(x,deck,d),f=p(x+r,deck);
        const A=p(x-r,head),B=p(x,head,d),F=p(x+r,head);
        face([a,A,B,b],c);
        face([b,B,F,f],ink);
        // The core rails end inside the last belt. Only the rails
        // over the recessed entrance have an exposed foot.
        if(!core.includes(i))face([A,F,B],bright);
        if(!lift&&(i===4&&b[2]>-12.73||i===5&&b[0]>21.14))face([a,b,f],ink);
      }
      if(slot.includes(i)){
        if(w>4)for(const k of [16,32])rail(w*(k+.5)/44,.07,.14,y-.8,steel);
      }else if(core.includes(i)){
        for(const k of [1,2])rail(w*k/3,.13,.16,top-.12,ivory);
      }else if(i!==terraceSide){
        const n=Math.round(w/1.44),start=(lift*3+i*5)%(25-n);
        for(let k=2-start%2;k<n;k+=2)rail(w*(k+1/16)/n,.075,.2,y-.8,steel);
      }
      // Five floors per belt on both towers. Match the clipped window
      // heads on the diagonal wing. Keep A's lift approach flush.
      for(let k=1;k<=groups;k++){
        const last=k===groups;
        if(!belts(i,last))continue;
        const t=last?.62:.34,d=last?.42:.27,b=base+(top-base)*k/groups;
        const clip=last&&i===2;
        const l=clip&&!lift?b-5.2:b,r=clip&&lift?b-5.2:b;
        const join=j=>belts(j,last)&&!(last&&Math.max(i,j)===(lift?3:2));
        trim(edges,i,[[0,l-t,r-t],[d,l,r],[0,l,r]],[last?bright:0x8e9ca6,bright],join);
      }
      if(flat(i))trim(edges,i,[[0,y],[0,y+.24],[-.18,y+.24],[-.18,y]],
        [bright,ivory,steel],flat);
    }
    // Align the six fan cowls with the painted plant-room vents.
    const [l,r,n,s]=plant,lid=y+2.78;
    for(let k=0;k<3;k++)for(const t of [.25,.75]){
      const u=l+(r-l)*(k+.5)/3,v=n+(s-n)*t;
      block(u-1.05,u+1.05,v-1.05,v+1.05,lid,lid+.5,steel,0x3a444b);
    }
    for(const dx of [-1,1])for(const dz of [-1,1]){
      const u=x+9.56*dx,v=z+9.56*dz,t=h-.75;
      const a=[u-.24*dx,t,v],b=[u+.59*dx,t,v+.59*dz],c=[u,t,v-.24*dz];
      const foot=[u,y+.28,v];
      // Each bracket springs from the plinth, even at the overhang.
      face([dx===dz?a:c,foot,b],steel);
      face([b,foot,dx===dz?c:a],bright);
    }
    // Mitre the safety shelves and return the underside to the plinth.
    const pad=sides(box(x-10.56,x+10.56,z-10.56,z+10.56));
    for(let i=0;i<4;i++){
      trim(pad,i,[[-1,h-.75],[1.2,h-.75],[1.2,h-.6],[0,h-.5]],
        [ink,bright,0x9aa3a6],()=>true);
    }
  }

  function podiumRelief(){
    const green=0x55693f,hedge=0x6d8250,joint=0xa99a7d;
    const edges=sides(podiumPlan);
    // Let the folded lantern and the overhanging tower form their
    // own edge at the street corner and recessed arrival court.
    const parapet=i=>i!==16&&i!==5&&i!==6;
    const stone=i=>![4,10,16,17,18,19].includes(i)&&edges[i].length>=2.6;
    const firstStorey=i=>i===7?2:0;
    for(const [i,wall] of edges.entries()){
      const {cap,p,length:w}=wall;
      if(parapet(i))trim(edges,i,[[0,deck-.52],[.2,deck+.95],[-.3,deck+.95],[-.3,deck]],
        [cladding,ivory,joint],parapet);
      if(!stone(i))continue;
      const m=Math.max(1,Math.round(w/5.2)),spans=Math.ceil(m/6);
      const n=spans*Math.ceil(m/spans),bay=w/n,storey=(deck-4.8)/4;
      // Edge 7 runs behind both lobbies. Start at the first complete
      // stone course above the transoms, including the vertical piers.
      for(let j=firstStorey(i);j<4;j++){
        const b=4.8+j*storey,t=b+(j?.16:.42);
        trim(edges,i,[[0,b-(j?.16:0)],[.2,t],[0,t]],[j?ivory:cladding,ivory],
          k=>stone(k)&&j>=firstStorey(k));
        // Stone openings span texels 7..16. Wedge-shaped sills close
        // against the wall along their underside and at both ends.
        for(let k=0;k<n;k++){
          const l=(k+.25)*bay,r=(k+.75)*bay,y=b+storey*7/24;
          const a=p(l,y-.17),A=p(l,y,.3),B=p(r,y,.3),v=p(r,y-.17);
          face([a,A,B,v],ivory);
          cap(l,r,y,0,.3,white);
          face([a,p(l,y),A],joint);
          face([v,B,p(r,y)],joint);
        }
      }
      for(let k=1;k<n;k++){
        const x=k*bay,y=i===7?12.45:5.14,h=deck-.52;
        const a=p(x-.24,y),b=p(x,y,.15),c=p(x+.24,y);
        const A=p(x-.24,h),B=p(x,h,.15),C=p(x+.24,h);
        face([a,A,B,b],cladding);
        face([b,B,C,c],joint);
        face([A,C,B],ivory);
        face([a,b,c],dark);
      }
    }
    // Keep the planters clear of the pool, loungers and landings.
    for(const [l,r,n,s] of [[-26.5,-24.6,14.5,24.5],[-26.5,-23.4,28.5,39],[-10,-6.5,41,43.8],
      [-26.8,-23.6,-39.5,-24],[-20,-7,-40,-37.6],[14.5,27.5,-44.6,-41.4],[24.5,27.2,31,43.5]]){
      block(l,r,n,s,deck,deck+.42,0xb3a78f,green);
      block(l+.4,r-.4,n+.4,s-.4,deck+.42,deck+1.05,green,hedge);
    }
  }

  podium();
  towers.forEach(tower);
  detail(()=>{podiumRelief();towers.forEach(towerRelief);});
  const asset=await finish(await png());
  return {asset,coll,far,walls};
}
