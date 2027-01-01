// Eight towers of the east complex at Daenong, Cheongju.
// OpenStreetMap contributors (ODbL), ways 475572656...475572662 and 475572730.
// The map is used for plans. Heights by tier are shown in the review.
import {ShapeUtils,Vector2} from 'three';
import {edges} from './lib/residential-shell.mjs';
import {highriseAtlas} from './lib/highrise-atlas.mjs';
import {addBox,addQuad,addStrut,addPolyFrustum} from './lib/heritage-park-kit.mjs';

const anchor=[39768,102379],ground=58.85;
// The eastern boundary bends in to retain the 64 m officetel next door.
const outline=[[-27.5,87.7],[-26.5,67.5],[-23.3,5.4],[-19.3,-12.4],[-10.1,-19.4],[132.3,-19.6],[158.1,-14.0],[163.9,-9.0],[166.5,9.3],[166.85,44.7],[166.85,134.1],[179.8,174.4],[165.6,182.6],[159.5,184.0],[92.0,191.8],[-8.8,184.7],[-20.3,173.3]];
// Local centre, elevation relative to the northwestern tower, floors and footprint.
const towers=[
  [0,0,0.0,45,[[-10.1,-19.4],[0.4,-5.2],[6.8,-5.2],[18.8,-16.4],[24.0,-11.2],[11.8,0.4],[21.2,8.9],[9.1,20.1],[3.9,18.4],[2.5,14.4],[-3.6,14.1],[-9.8,19.6],[-13.6,18.4],[-21.1,8.3],[-23.3,5.4],[-13.1,-2.1],[-16.9,-4.3],[-14.5,-6.0],[-19.3,-12.4]]],
  [73,3,-2.28,45,[[-11.6,-18.4],[-1.4,-7.7],[7.9,-8.0],[17.3,-17.3],[21.9,-11.2],[11.7,-2.4],[20.5,6.2],[8.3,18.2],[2.6,12.3],[-5.9,13.3],[-9.9,17.2],[-21.3,5.4],[-9.6,-6.1],[-16.7,-13.4]]],
  [143,0,-4.48,45,[[-10.7,-19.6],[1.5,-6.9],[7.9,-7.6],[15.1,-14.0],[20.9,-9.0],[13.4,-2.8],[23.5,9.3],[8.8,20.3],[3.2,14.4],[-4.4,15.6],[-9.4,20.5],[-23.0,6.4],[-14.0,-2.4],[-16.3,-4.8],[-14.3,-6.7],[-19.0,-11.6]]],
  [143,83,-4.19,42,[[-12.9,-20.1],[0.8,-6.5],[13.3,-19.4],[20.7,-12.1],[11.3,-2.4],[22.0,8.2],[10.5,20.1],[4.4,14.0],[-1.3,13.0],[-9.0,20.8],[-22.9,7.0],[-14.3,-1.8],[-17.6,-5.1],[-14.4,-8.4],[-19.4,-13.4]]],
  [156,165,-4.37,39,[[-16.3,-19.0],[-5.7,-7.0],[4.9,-7.5],[9.9,-16.4],[14.4,-12.1],[8.2,-5.3],[23.8,9.4],[9.6,17.6],[3.5,19.0],[-1.0,14.0],[-5.7,15.2],[-10.7,19.7],[-21.9,7.1],[-14.2,0.2],[-24.6,-11.5]]],
  [83,171,-2.08,39,[[-13.8,-20.4],[0.1,-6.1],[12.8,-18.6],[19.6,-11.5],[11.2,-3.2],[22.0,7.9],[9.0,20.8],[1.6,13.1],[-4.0,13.1],[-9.2,18.3],[-21.8,5.2],[-11.2,-5.3],[-19.9,-14.3]]],
  [1,167,0.48,39,[[-14.1,-17.6],[-2.7,-6.3],[9.1,-18.4],[16.6,-11.0],[9.8,-4.1],[21.6,7.5],[15.2,14.0],[6.7,17.6],[1.0,11.9],[-3.9,11.6],[-9.8,17.7],[-21.3,6.3],[-10.2,-5.1],[-18.4,-13.2]]],
  [-4,82,0.34,42,[[-16.2,-21.6],[0.3,-6.6],[10.8,-18.4],[15.9,-13.8],[9.2,-6.2],[22.8,6.1],[9.0,21.8],[-2.7,11.2],[-9.3,18.6],[-23.5,5.7],[-13.1,-6.0],[-22.5,-14.5]]],
];
const id='cheongju-bokdae-east';
const pearl=0xe6e3d8,cream=0xf0eeea,ash=0x928c86,pewter=0x747981,slate=0x354959;
const blue=0x375573,gold=0xb29872,brick=0x9d6556,brown=0x544344,bronze=0x806b5e;
const tau=2*Math.PI;
// Three panes of casement glass and the recess below them. Several floors
// share the same curtains, but their lamps switch independently.
function paint(x,y){
  if(y>=360){
    const u=x%8,v=(y-360)%12;
    const cut=u===0||v===0||v===1,f=.38+.52*Math.sin(tau*x/64)**2;
    if(y<372)return [cut?[49,60,65]:[81+4*u,111+4*u,123+2*u],
      cut?[11,17,21]:[230,174,108].map(c=>c*(v<9?f:f*.52))];
    const seam=u===0||v===0;
    const tint=(x>>3)%7*1.88+(seam?-18:0);
    return [[155+tint,139+tint,118+tint],[28,23,17].map(c=>c*(v/12+.55))];
  }
  const i=x>>3,j=44-(y>>3),u=x%8,v=y%8;
  const cold=(i>>1)%3===2;
  const unit=i>>1;
  const lamp=(unit*53+j*61+unit*j*5+unit*unit*7+(i%2)*6)%83;
  const fabric=(i*37+(j>>1)*19)%73;
  const frost=(fabric%5===0&&u<5)||(fabric%9===4&&v<4);
  const glass=(i<24?u>=1&&u<7:u>2&&u<6)&&v>0&&v<6;
  const mullion=u===4&&i<24;
  const facade=glass||v===6&&u>0&&u<7;
  if(!facade){
    const shade=(v===0?16:2)+(u===7?7:0)+(i%4===0?8:0);
    const base=i<24?[238,237,229]:[211,213,213];
    return [base.map(k=>k-shade),[14,17,22]];
  }
  if(!glass||mullion)return [[102,108,112],[15,17,23]];
  const dark=lamp>16;
  const glaze=(frost?21:0)+((i+j*19)%11)-5+(u<3?11:0)+.53*j;
  const light=cold?[180,209,231]:[255,206,134];
  // Keep each channel inside the unsigned PNG range, even for white blinds.
  const factor=Math.min(1,.63+.17*(u%3)+.06*Math.sin(x*31.9)-(v===5?.24:0));
  return [[45,72,97].map(c=>c+glaze),dark?[16,24,37]:light.map(c=>c*factor)];
}

const kit=highriseAtlas(anchor[0],{paint,trim:[232,181,103]});
const {b,face,litQuad}=kit,coll=[],far=[],walls=[];
const box=(...args)=>addBox(b,...args);
const beam=(...args)=>addStrut(b,...args);
const quad=(...args)=>addQuad(b,...args);
function flat(path,y,c,up=true){
  const tris=ShapeUtils.triangulateShape(path.map(p=>new Vector2(...p)),[]);
  for(const tri of tris){
    if(up)tri.reverse();
    b.pushTri(0,...tri.map(i=>[path[i][0],y,path[i][1]]),c);
  }
}
const band=(p,l,r,y,h,d,c)=>quad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const lit=(p,l,r,y,h,d,c='trim')=>litQuad(p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d),c);
const glaze=(p,l,r,y,h,d,x,v,w,t)=>face([p(l,y,d),p(l,h,d),p(r,h,d),p(r,y,d)],x,v,w,t);
function course(p,l,r,y,h,a,d,c){
  band(p,l,r,y,h,d,c);
  for(const t of [l,r])quad(p(t,y,a),p(t,y,d),p(t,h,d),p(t,h,a),c);
  for(const t of [y,h])quad(p(l,t,a),p(l,t,d),p(r,t,d),p(r,t,a),t===y?slate:c);
}
// The long faces of the wings have recessed balcony windows. Short ends
// carry narrow service glazing. Each frame turns with the surveyed wall.
const threshold=[-.62,-.56,.57,-.28,-.5,-.2,-.52,-.45];
function faces(path,idx,base,deck,floors,entry){
  const storey=(deck-base-.46)/floors,skirt=base+2*storey+.43;
  const y0=skirt,top=deck-.03,rows=floors-2;
  edges(b,path,(i,len,pos)=>{
    const p=(v,y,d=0)=>pos(v/len,y,d),m=len/2;
    const depth=len>9?.42:.25;
    const small=len<=5.8;
    const returnWall=len>5.8&&len<11.48;
    const solid=small||returnWall&&i%3===0;
    const wide=!solid&&len>11.2;
    const wall=small?0xb5b6b7:idx%3===0?0xe7e3d9:pearl;
    band(p,0,len,-8.18,base-.66,.014,brown);
    band(p,0,len,base-.66,skirt,0,pewter);
    glaze(p,0,len,base-.65,skirt,.029,i%4*32,372,Math.max(8,8*Math.ceil(len/1.27)),12);
    band(p,0,len,skirt,deck,0,wall);
    band(p,0,len,skirt-.27,skirt+.054,.123,cream);
    if(len>6){
      const v=base+3.61;
      band(p,0,len,v-.17,v+.17,.161,pearl);
      band(p,0,len,v-.32,v-.17,.165,bronze);
    }
    if(!small){
      const n=Math.max(1,Math.round(len/4.33));
      for(let j=0;j<n;j++){
        const l=(j+.087)*len/n,r=(j+.913)*len/n;
        // Some of the space along the outer walls is plant, some is a
        // residential lobby. The upper panes always have a masonry sill.
        if(i!==entry&&(i+j+idx)%3===1){
          band(p,l+.19,r-.19,base+1.62,base+2.79,.074,slate);
          for(const h of [1.78,2.16,2.54])band(p,l+.22,r-.22,base+h,base+h+.087,.138,pewter);
        }else{
          const u=i===entry?.031:.243;
          glaze(p,l+u,r-u,base+(i===entry?-.78:.34),base+3.22,.064,(i+j*3)%25*8,360,32,12);
        }
        glaze(p,l+.139,r-.139,base+3.98,skirt-.53,.08,(i*17+j*3+idx)%21*8,(idx*71+i*19+j*13)%39*8,16,8);
        band(p,(l+r)*.5-.065,(l+r)*.5+.065,base-.36,skirt-.5,.12,bronze);
        band(p,l,r,base+3.04,base+3.17,.142,slate);
      }
      if(i%2===0)lit(p,.48,len-.48,skirt-.43,skirt-.37,.16,'shop');
    }
    if(!small&&len>7.1){
      for(const u of [.24,len-.24]){
        band(p,u-.174,u+.174,base-.97,skirt,.24,brown);
        band(p,u-.113,u+.113,base-.91,skirt,.262,bronze);
      }
    }
    if(solid){
      if(len>4.16){
        const c=(i%2?.31:.69)*len;
        glaze(p,c-.747,c+.747,y0+.13,top,.083,192+(idx%8)*8,0,8,8*rows);
        for(const u of [c-.88,c+.88])band(p,u-.087,u+.087,skirt,deck,.19,cream);
      }
      band(p,len*.31,len*.31+.16,y0,deck,.068,ash);
      return;
    }
    const inset=wide?.93:.54;
    const width=len-2*inset;
    const count=Math.max(1,Math.round(width/(wide?2.33:2.12)));
    const x=wide?(i*13+idx*17)%(25-count):(24+(idx*7+i*3)%(9-count));
    glaze(p,inset,len-inset,y0,top,.067,x*8,0,count*8,8*rows);
    for(let j=0;j<=count;j++){
      const u=inset+j*width/count;
      const edge=j===0||j===count;
      const raised=edge||j%3===2;
      const a=edge?.21:raised?.16:.091;
      if(raised)course(p,u-a,u+a,y0,deck+.19,.012,depth,edge?pearl:cream);
      else band(p,u-a,u+a,y0,top,.123,pearl);
    }
    // The vertical piers step back at the top. Each wing has its own
    // shadow line under the cornice and a short run of indirect light.
    course(p,.14,len-.14,top-.54,deck+.31,.036,depth+.14,pearl);
    lit(p,.63,len-.63,top-.68,top-.594,.192,'shop');
    if(wide){
      const u=i%2?len-.61:.61;
      band(p,u-.159,u+.159,skirt,deck,.231,i%4?0x71889a:bronze);
      for(const floor of [12,24,36]){
        const y=base+floor*storey+.431;
        band(p,.139,len-.139,y-.082,y+.082,.21,0xe3e5e5);
      }
    }
    if(wide){
      // Recessed joints remain legible from the service paths. Only the
      // first five residential levels need individual projecting sills.
      for(let floor=0;floor<=5;floor++){
        const y=skirt+floor*storey;
        band(p,inset,len-inset,y+.054,y+.237,.176,cream);
        if(floor<5)band(p,inset,len-inset,y+.946,y+1.035,.144,pewter);
      }
      for(let j=0;j<count;j+=2){
        const v=inset+(j+.5)*width/count;
        band(p,v-.058,v+.058,skirt,skirt+5*storey,.124,ash);
      }
      const w=i%2?.57:len-.57;
      band(p,w-.187,w+.187,deck-6.8,deck+.17,.27,idx%3===0?blue:pewter);
      lit(p,w-.071,w+.071,deck-4.82,deck-.82,.31,'steel');
    }
    if(i===entry)porch(p,m,base+threshold[idx],skirt);
  });
}
function porch(p,m,y,h){
  const w=3.3,s=y+4.12;
  band(p,m-w,m+w,y-.61,h-.63,.17,slate);
  for(let j=0;j<4;j++){
    const u=m-3.19+j*1.596;
    lit(p,u+.087,u+1.511,y-.52,s-.16,.24,j===0||j===3?'shop':'lobby');
    band(p,u,u+.084,y-.62,s,.31,bronze);
    band(p,u,u+1.597,y+2.87,y+3.02,.37,brown);
    if(j===1||j===2){
      const v=m+(j===1?-.16:.16);
      band(p,v-.054,v+.054,y+.61,y+1.76,.46,bronze);
    }
  }
  course(p,m-w-.67,m+w+.67,s,s+.31,.08,3.26,bronze);
  for(const d of [1.12,2.81])litQuad(p(m-w,s-.043,d),p(m+w,s-.043,d),
    p(m+w,s-.043,d+.117),p(m-w,s-.043,d+.117));
  for(const q of [-1,1]){
    const u=m+q*3.6;
    course(p,u-.27,u+.27,y-1.17,h-.24,.036,.72,brown);
    beam(p(u,s+.27,3.11),p(u,h-.44,.6),.062,pewter);
    lit(p,u-.128,u+.128,y+.53,s-.39,.809,'trim');
  }
  lit(p,m-w,m+w,s+.104,s+.182,3.31,'glass');
  // Sliding door sensor, illuminated transom and the recessed call panel.
  band(p,m-.41,m+.41,y+2.749,y+3.169,.43,slate);
  lit(p,m-.086,m+.086,y+2.914,y+3.008,.509,'red');
  band(p,m+2.71,m+3.17,y+1.04,y+1.83,.558,pewter);
  lit(p,m+2.78,m+3.09,y+1.51,y+1.74,.59,'steel');
  band(p,m+2.79,m+3.1,y+1.21,y+1.32,.611,brown);
  for(const x of [-1,1])lit(p,m+2.91*x-.141,m+2.91*x+.141,y+3.25,s-.26,.32,'trim');
}
// Stepped lift overrun and two open frames. Square inset vents distinguish
// the plant rooms from the window bays below the parapet.
function crown(a,d,h,peak,idx){
  const r=idx%3===2?5.04:5.71;
  const head=peak-1.18;
  const add=(x,v,t,l,z,w,c)=>box(a+x,a+v,t,l,d+z,d+w,c);
  add(-r,r,h,head,-4.84,5.3,pearl);
  add(-r-.28,r+.28,head-.34,head+.16,-5.11,5.58,cream);
  add(-r+.26,r-.26,head+.13,head+.37,-4.31,4.63,pewter);
  const p=(x,y,z)=>[a+x,y,d+z];
  for(const n of [1,-1]){
    const z=n===1?5.34:-4.88;
    const g=(u,v,w)=>p(u,v,z+w*n);
    band(g,-4.06,4.06,h+1.53,head-1.28,.06,slate);
    for(let j=0;j<9;j++){
      const y=h+1.68+.285*j;
      band(g,-3.86,3.86,y,y+.094,.139,pewter);
    }
    for(const x of [-3.73,0,3.73])band(g,x-.086,x+.086,h+1.38,head-1.16,.19,bronze);
    lit(g,-4.36,4.36,head-.6,head-.498,.11);
    const x=7.36*n;
    for(const c of [-3.86,4.12])add(x-.43,x+.43,h,peak-.33,c-.49,c+.49,cream);
    add(x-.48,x+.48,peak-.69,peak,-4.4,4.63,pearl);
    add(Math.min(4.16*n,x),Math.max(4.16*n,x),head-.24,head+.36,1.47,4.52,pearl);
    const k=(u,y,v)=>p(x+v*n,y,u);
    lit(k,-3.86,4.12,peak-.58,peak-.48,.528,'lobby');
    for(const z of [-3.86,4.12]){
      const P=(u,y,v)=>[a+x+u,y,d+z+Math.sign(z)*(.497+v)];
      lit(P,-.245,.245,h+.51,peak-.88,.04,'steel');
    }
    for(const z of [-2.44,.14,2.72]){
      add(x-.3,x+.3,h,h+1.33,z-.73,z+.73,ash);
      add(x-.24,x+.24,h+1.29,h+1.41,z-.57,z+.57,slate);
    }
  }
  // Two staggered runs of louvres over the core and four painted end
  // panels picked up by low blue light. The hazard lamp has its own post.
  for(const z of [-3.03,2.68]){
    for(let t=0;t<8;t++){
      const x=-4.49+t*1.11;
      flat([[x+a,d+z-.66],[x+a+.92,d+z-.66],[x+a+.92,d+z+.66],[x+a,d+z+.66]],head+.42,slate);
    }
  }
  for(const n of [1,-1]){
    for(const z of [-3.79,3.72]){
      const p=(u,y,r)=>[a+n*(7.83+r),y,d+z+u];
      band(p,-.35,.35,h+1.12,peak-.46,.04,blue);
      lit(p,-.24,.24,h+1.63,peak-.84,.132,'steel');
    }
  }
  add(-1.2,2.12,head+.34,head+.71,-.16,2.63,pewter);
  add(-1.08,1.99,head+.63,head+.74,-.05,2.48,slate);
  add(-.14,.14,head+.14,peak-.25,-4.41,-4.14,slate);
  const g=(x,y,z)=>p(x,y,z-4.46);
  lit(g,-.154,.154,peak-.37,peak-.07,0,'red');
  coll.push({pts:[[-r,-4.84],[r,-4.84],[r,5.3],[-r,5.3]].map(([x,z])=>[x+a,d+z]),low:h,h:head});
  far.push(['b',a,h,d,15.47,peak-h,10.67,0,pearl]);
  walls.push(0);
}
// The round garden lies to the west of the gap between the middle towers.
// Keep the central paving on grade so the ring of seats needs no barrier.
const plat=[];
const pathY=(x,z)=>-.908-.031*(x-39)+.0036*(z-77);
function court(){
  const outline=[],N=36;
  const point=(j,r,dy=0)=>{
    const t=j*tau/N,x=39+r*Math.cos(t),z=77+r*Math.sin(t);
    return [x,pathY(x,z)+dy,z];
  };
  const centre=point(0,0);
  function edge(i,j,l,r,c,h=0){
    quad(point(i,l,h),point(j,l,h),point(j,r,h),point(i,r,h),c);
  }
  for(let i=0;i<N;i++){
    const j=i+1;
    const a=point(i,12.8);
    outline.push([a[0],a[2]]);
    b.pushTri(0,centre,point(j,5.8),point(i,5.8),[0x64848d,0x628fa4,0x608899][i%3]);
    edge(i,j,5.8,8.24,0xc5b29c);
    edge(i,j,8.24,12.8,i%3===0?0xad8974:0xb5987d);
    for(const radius of [3.82,5.72,9.52,11.86])edge(i,j,radius,radius+.105,cream,.022);
    quad(point(i,12.8),point(i,12.8,-.42),point(j,12.8,-.42),point(j,12.8),ash);
    if(i%3===0)litQuad(point(i,8.45,.029),point(i+.32,8.45,.029),
      point(i+.32,8.64,.029),point(i,8.64,.029),'trim');
    if(i%9<2||i%9>6)continue;
    for(const r of [9.77,10.49]){
      quad(point(i,r),point(j,r),point(j,r,.4),point(i,r,.4),ash);
    }
    edge(i,j,9.77,10.49,ash,.4);
    for(const r of [9.69,9.92,10.15,10.38])edge(i,j,r,r+.184,bronze,.479);
    litQuad(point(i+.06,9.74,.276),point(j-.06,9.74,.276),
      point(j-.06,9.74,.337),point(i+.06,9.74,.337),'shop');
    if(i%9===2||i%9===6){
      const v=i%9===2?i:j;
      quad(point(v,9.77),point(v,10.49),point(v,10.49,.42),point(v,9.77,.42),ash);
    }
    const path=[point(i,9.77),point(j,9.77),point(j,10.49),point(i,10.49)];
    coll.push({pts:path.map(([x,,z])=>[x,z]),low:-2,h:point(i,10,.48)[1]});
  }
  plat.push({pts:outline,slope:[-.908,.0036,-77,-.031,-39]});
  for(const [x,z] of [[28,66],[50,66],[28,88],[50,88],[39,53],[39,101],[69,77],[9,76]]){
    const y=pathY(x,z);
    box(x-.24,x+.24,y-.22,y+.61,z-.24,z+.24,slate);
    beam([x,y+.55,z],[x,y+3.57,z],.079,pewter);
    box(x-.42,x+.42,y+3.39,y+3.61,z-.42,z+.42,bronze);
    for(const s of [-1,1]){
      litQuad([x-.28,y+2.97,z+s*.27],[x+.28,y+2.97,z+s*.27],
        [x+.28,y+3.4,z+s*.27],[x-.28,y+3.4,z+s*.27]);
      litQuad([x+s*.28,y+2.97,z-.27],[x+s*.28,y+2.97,z+.27],
        [x+s*.28,y+3.4,z+.27],[x+s*.28,y+3.4,z-.27]);
    }
  }
}

function avenue(){
  // Keep the sightlines across the space between the towers. Plant in
  // short groups, alternating broad deciduous tops with narrow crowns.
  for(const [x,z,count] of [[18,59,3],[52,58,3],[23,96,2],[52,95,3],[75,68,3],
    [72,94,4],[90,66,4],[97,94,3],[26,137,2],[47,137,2],[92,129,3],[102,41,2]]){
    const y=pathY(x,z);
    const width=count*3.29;
    box(x,x+width,y-.54,y+.32,z,z+2.29,ash);
    box(x+.096,x+width-.096,y+.29,y+.55,z+.096,z+2.19,0x64784a);
    coll.push({pts:[[x,z],[x+width,z],[x+width,z+2.29],[x,z+2.29]],low:y-.54,h:y+.61});
    for(let j=0;j<count;j++){
      const cx=x+1.55+j*3.29,cz=z+1.06+.36*Math.cos(j*4),h=y+.51;
      const narrow=(j+x)%3===1,r=narrow?1.24:1.97,level=narrow?2.87:2.27;
      const green=[0x537645,0x738449,0x416452,0x678d56][(j+x+z)%4];
      beam([cx,h,cz],[cx,h+level,cz],.132,brown);
      const leaf=(y0,y1,r0,r1,c,capTop=false,capBot=false)=>
        addPolyFrustum(b,{cx,cz,y0:h+y0,y1:h+y1,r0,r1,sides:6,hex:c,altHex:green,capTop,capBot});
      leaf(1.23,level,r*.42,r,0x577348,false,true);
      leaf(level,level+(narrow?2.63:1.72),r,r*.29,green,true);
    }
  }
}
for(const [i,[a,d,base,floors,points]] of towers.entries()){
  const path=points.map(([x,z])=>[+(a+x).toFixed(2),+(d+z).toFixed(2)]);
  const peak=base+3*floors+6,deck=peak-7.26;
  coll.push({pts:path,low:-8.18,h:deck});
  flat(path,deck,pewter);
  let entry=0,rank=-Infinity;
  const centre=[72-a,80-d];
  edges(b,path,(j,len,p)=>{
    const [x,,z]=p(0,0),[u,,v]=p(1,0);
    const score=((v-z)*centre[0]-(u-x)*centre[1])/len+.65*len;
    if(len>11.48&&score>rank){entry=j;rank=score;}
  });
  faces(path,i,base,deck,floors,entry);
  for(const s of [-1,1]){
    far.push(['b',a,-8.18,d,40.36,deck+8.18,15.71,s*Math.PI/4,pearl]);
    walls.push(1);
  }
  crown(a,d,deck,peak,i);
}
court();
avenue();
await kit.write({id,x:anchor[0],z:anchor[1],top:141,plat,coll,far,walls,plan:outline,radius:256,
  gu:'충북 청주시',dem:ground,treeRadius:15,name:'청주 두산위브지웰시티',title:'Doosan We\'ve Gwell City, Cheongju',
  assetName:'East apartment towers in Bokdae-dong, Cheongju (청주 복대동 동쪽 주거동)',
  notes:'Original exterior by scripts/gen-cheongju-bokdae-east.mjs. Footprints by OpenStreetMap contributors (ODbL). Distribution of storeys, dimensions, facade and lighting estimated. See audit/regional-landmarks/cheongju-bokdae-east.md.'});
