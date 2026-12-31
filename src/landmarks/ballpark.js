// Generated on approach. One shell, one close detail batch, two painted
// surfaces and the same variable-detail seat shells as the Sangam bowl.
import { BufferAttribute, BufferGeometry, Color, DoubleSide, Float32BufferAttribute,
  Group, Mesh, MeshBasicMaterial, MeshStandardMaterial, Vector3 } from 'three';
import { seatBank } from './grandstand.js';
import { planPark, matchLayout, frame, surfaceAt, home, run, rise, front, gate, mix, inset, span } from './ballpark-plan.js';
import { aggregate, turf, signs, netting } from './ballpark-paint.js';

const pos=(p,y)=>[p[0],y,p[1]];
const white='#e5e1d7', concrete='#aca9a1', steel='#677079', ink='#25303c', dark='#151e29';
const tint=new Color();

function batch() {
  const points=[], colors=[], uv=[], idx=[];
  function quad(a,b,c,d,col,shade=1,coords) {
    const j=points.length/3;
    points.push(...a,...b,...c,...d);
    tint.set(col);
    for(let i=0;i<4;i++){
      const k=(i<2 ? shade : 1)*255;
      colors.push(Math.min(255,k*tint.r),Math.min(255,k*tint.g),Math.min(255,k*tint.b));
    }
    if(coords)uv.push(...coords);
    idx.push(j,j+1,j+2,j,j+2,j+3);
  }
  const flat=(a,b,c,d,y,col,k)=>quad(pos(a,y),pos(b,y),pos(c,y),pos(d,y),col,k);
  const panel=(a,b,y,h,col,k=.65)=>quad(pos(a,y),pos(b,y),pos(b,h),pos(a,h),col,k);
  function box(x,z,w,d,y,h,col) {
    const a=[x-w/2,z+d/2], b=[x+w/2,z+d/2], c=[b[0],z-d/2], f=[a[0],c[1]];
    flat(a,b,c,f,y+h,col);flat(f,c,b,a,y,col,.6);
    panel(a,b,y,y+h,col); panel(b,c,y,y+h,col);
    panel(c,f,y,y+h,col); panel(f,a,y,y+h,col);
  }
  function beam(p,q,width,col) {
    const x=new Vector3(...p), axis=new Vector3(...q).sub(x).normalize();
    const v=new Vector3(Math.abs(axis.y)>.95?1:0,Math.abs(axis.y)>.95?0:1,0);
    const u=axis.clone().cross(v).normalize().multiplyScalar(width*.5);
    v.crossVectors(axis,u);
    const corners=[u.clone().add(v),u.clone().sub(v),u.clone().add(v).negate(),v.clone().sub(u)];
    const end=(a,i)=>[a[0]+corners[i].x,a[1]+corners[i].y,a[2]+corners[i].z];
    for(let j=0;j<4;j++){
      const k=(j+1)%4;
      quad(end(p,j),end(q,j),end(q,k),end(p,k),col,.83);
    }
  }
  function mesh(parent,name,material) {
    const g=new BufferGeometry();
    g.setAttribute('position',new Float32BufferAttribute(points,3));
    g.setAttribute('color',new BufferAttribute(new Uint8Array(colors),3,true));
    if(!uv.length && material.map) {
      for(let k=0;k<points.length;k+=3){
        const x=points[k],y=points[k+1],z=points[k+2];
        uv.push((x+.41*z)/3,(y+.37*z)/3);
      }
    }
    if(uv.length)g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    g.setAttribute('normal',new BufferAttribute(Int8Array.from(g.attributes.normal.array,x=>Math.round(127*x)),3,true));
    g.computeBoundingSphere();
    const m=new Mesh(g,material);
    m.name=name;m.receiveShadow=true;
    parent.add(m);
    return m;
  }
  return {quad,flat,panel,box,beam,mesh,get count(){return points.length/3;}};
}

function board(batch,a,b,y,h,x,top,w,height) {
  const l=(x+2)/1024,r=(x+w-2)/1024,u=1-(top+2)/1024,v=1-(top+height-2)/1024;
  batch.quad(pos(a,y),pos(b,y),pos(b,h),pos(a,h),0xffffff,1,[l,v,r,v,r,u,l,u]);
}

// Details that break up the uniform pitch of the tiers.
function railing(b,a,c,h,paint=steel) {
  for(const y of [.5,1.02])b.beam(pos(a,h+y),pos(c,h+y),.046,paint);
  const n=Math.ceil(span(a,c)/2.2);
  for(let j=0;j<n;j++){
    const foot=mix(a,c,j/n);
    b.beam(pos(foot,h),pos(foot,h+1.03),.053,paint);
  }
}

function sectionShell(site,s,body,fine,letters,lights) {
  const {a,b,side,opening,high,out,i,back,band,railHeight,qty,topY,club}=s;
  const far=back, behind=back-1.4, bottom=out?railHeight:0;
  const lower=qty*(out ? .32 : rise)+bottom;
  const upper=topY+site.rows[1]*.452;
  const top=high?upper:lower;
  const f=a(far),g=b(far), lip=out?0:front;
  const classic=site.form==='open'||site.form==='cantilever';
  const cladding=classic ? '#b4b6ae' : site.form==='box' ? '#b2997d' : white;
  const palette=site.colors, fascia=site.accent;
  const outer=(d,y,h,color,k)=>body.panel(a(d),b(d),y,h,color,k);
  // The raked underside is still visible from the street and the main portal.
  const underside=(d,j,h,k)=>body.quad(pos(a(d),h),pos(b(d),h),pos(b(j),k),pos(a(j),k),concrete,.48);
  if(!opening) {
    body.panel(f,g,-22,Math.min(3.7,top),i%2 ? '#989994':'#bdb8b1',.36);
    const windows=high?3:1;
    for(let j=0;j<windows;j++){
      const y=3.5+(top-3.5)*j/windows, h=3.5+(top-3.5)*(j+1)/windows;
      if(h<=y)continue;
      body.panel(f,g,y,h,classic?'#777e7c':'#405464',.26);
      // Horizontal slab edges on older grounds, aluminium sunshades on the newer boxes.
      if(classic || site.form==='box') {
        outer(far+.15,y,y+1.03,cladding,.57);
        for(let k=0;k<4;k++) fine.beam(pos(a(far+.19),y+1.12+.14*k),pos(b(far+.19),y+1.12+.14*k),.065,steel);
      }
      outer(far+.05,h-.98,h+.13,j===1?fascia:concrete);
      for(let k=0;k<6;k++){
        const point=mix(f,g,k/6);
        fine.beam(pos(point,y),pos(point,h),.095,steel);
        if(j===0 && k%2===0) lights.panel(mix(f,g,(k+.16)/6),mix(f,g,(k+.88)/6),h-1.24,h-1.16,'#e4dfbd');
      }
    }
    body.beam(pos(a(far-1.8),-7),pos(a(far+.38),top+.7),.67,white);
    if(!out) {
      for(const t of [.06,.94]) {
        const low=mix(a(far+.12),b(far+.12),t);
        const head=mix(a(far+1.01),b(far+1.01),t);
        body.beam(pos(low,-2),pos(head,top+.58),classic ? .65 : .32,cladding);
        if(classic)body.beam(pos(low,1.5),pos(mix(f,g,.5),top-.36),.36,concrete);
      }
      if(site.form==='eagle'||site.form==='octagon'||site.form==='fan'){
        for(let k=0;k<9;k++){
          const t=(k+.5)/9;
          fine.beam(pos(mix(a(far+.41),b(far+.41),t),4.8),pos(mix(a(far+.74),b(far+.74),t),top-.96),
            .14,(k+i)%3?cladding:fascia);
        }
      }
    }
    body.beam(pos(f,top+.44),pos(g,top+.44),.72,white);
    body.flat(a(band),b(band),g,f,lower,concrete,.46);
    body.panel(a(lip),b(lip),bottom-.22,bottom+.3,dark);
    if(!out) {
      // Narrow service doors and louvred gates between the concrete ribs.
      const l=mix(f,g,.16),r=mix(f,g,.72);
      body.panel(mix(l,a(far+.3),.21),mix(r,b(far+.3),.21),-.24,2.95,ink);
      for(let k=1;k<8;k++)fine.beam(pos(l,k*.34),pos(r,k*.34),.054,steel);
      if(i%2===0)board(letters,side>0?a(far+.24):b(far+.24),side>0?b(far+.24):a(far+.24),3.32,4.38,0,850,1024,76);
    }
  }
  if(!out) {
    body.flat(a(0),b(0),b(front),a(front),0,concrete,.57);
    if(opening){
      body.flat(a(front+13*run),b(front+13*run),g,f,4.32,steel,.67);
      body.panel(a(front+13*run),b(front+13*run),4.32,14*rise,concrete);
      outer(far,4.32,upper,ink);
    } else underside(front,band,-.3,lower-.6);
    // Club glazing, sunken balcony, fascia, section numbers and safety rail.
    if(high){
      const glass=club+1.64;
      outer(glass,lower,topY-.52,'#324755',.38);
      for(let j=0;j<7;j++){
        const p=mix(a(glass),b(glass),j/7);
        fine.beam(pos(p,lower),pos(p,topY-.4),.092,'#a8b0ae');
        if(j%2)lights.panel(mix(a(glass-.07),b(glass-.07),j/7),mix(a(glass-.07),b(glass-.07),(j+.83)/7),topY-1.6,topY-1.46,'#e9d7ae');
      }
      outer(club-.1,topY-1.2,topY+.42,fascia,.8);
      const d=club-.19;
      if(i%3===1)board(letters,side<0?a(d):b(d),side<0?b(d):a(d),topY-1.05,topY+.29,0,850,1024,76);
      const l=a(d),r=b(d),mark=mix(l,r,.5);
      if(i%3!==1 && !opening) board(letters,inset(mark,side<0?l:r,.49),inset(mark,side<0?r:l,.49),topY-1.03,topY+.29,64*i,926,64,98);
      railing(fine,a(club),b(club),topY+.12);
      underside(club,behind,topY-.38,upper-.72);
      body.flat(a(back-3),b(back-3),g,f,upper,concrete);
    }
  } else {
    // Padded outfield wall and the yellow cap at the home run line.
    const {field:p,end:q,eye,picnic}=s;
    body.panel(p,q,-.17,railHeight,site.monster&&side>0&&s.index<4?'#193044':'#074038',.52);
    body.beam(pos(p,railHeight),pos(q,railHeight),.113,'#f3ca37');
    body.flat(p,q,b(0),a(0),railHeight,'#315443');
    for(let k=0;k<6;k++) {
      const point=mix(p,q,k/6);
      fine.beam(pos(point,0),pos(point,railHeight),.031,'#112e2c');
    }
    if(s.index===0 || (side===1&&s.index===11)){
      const x=s.index===11?336:side<0?0:672;
      const t=side<0?p:q,u=side<0?q:p;
      const shift=v=>[v[0],v[1]+.12];
      board(letters,shift(mix(t,u,.17)),shift(mix(t,u,.83)),.57,1.94,x,754,336,96);
    }
    if(eye) {
      outer(1,railHeight,railHeight+6.5,'#112722');
      body.flat(a(1),b(1),g,f,railHeight+6.5,'#22392b');
    } else if(picnic) {
      body.flat(a(band),b(band),g,f,lower+.04,'#618946');
      for(const t of [.23,.7]) {
        const point=mix(a(band+3),b(band+3),t);
        const [x,z]=point;
        fine.box(x,z,2.4,1.1,lower+.68,.14,'#935a37');
        for(const sign of [-1,1])fine.box(x,z+sign*.91,2.25,.37,lower+.36,.13,'#ac774b');
        fine.beam(pos(point,lower),pos(point,lower+3),.07,white);
        const rim=j=>[x+1.72*Math.sin(j*Math.PI/4),lower+2.23,z+1.72*Math.cos(j*Math.PI/4)];
        for(let j=0;j<8;j++)fine.quad(rim(j),rim(j+1),pos(point,lower+3),pos(point,lower+3),j%2?white:fascia);
      }
    }
    if(site.monster && side===1 && s.index<4) {
      for(let y=2.8;y<7.8;y+=.34) fine.beam(pos(p,y),pos(q,y),.057,'#427596');
      for(let k=0;k<5;k++) {
        const point=mix(p,q,k/5);
        fine.beam(pos(point,2.6),pos(point,8),.14,'#2d5268');
      }
    }
  }
  // Roof profiles: separate cantilevers and tension members, with a sawtooth
  // leading edge for the membrane canopy in Munhak. Sajik leaves the bowl open.
  if(!out && i<site.cover && high) {
    const pleat=site.form==='pleats', cant=site.form==='cantilever', box=site.form==='box';
    const depth=site.form==='open'?5:box?12:cant?14:pleat?22:18;
    const y=upper+(site.form==='open'?2.6:5);
    const outerEdge=t=>mix(f,g,t);
    const roof=(t,u)=>{
      const inset=depth+(site.form==='crescent'?4-i*.61:0)+(pleat?1.9*Math.sin(i):0);
      const p=mix(outerEdge(t),mix(a(far-inset),b(far-inset),t),u);
      return pos(p,y+u*(cant?1.7:.85)+(pleat?2.7*Math.sin(t*Math.PI)*(1-u*.3):0));
    };
    for(let k=0;k<6;k++){
      const l=k/6,r=(k+1)/6;
      body.quad(roof(l,0),roof(r,0),roof(r,1),roof(l,1),site.roof,k%2 ? .79 : .92);
      fine.beam(roof(l,0),roof(l,1),.085,steel);
      body.beam(roof(l,1),roof(r,1),.32,white);
    }
    // Press box glazing and two roof purlins spanning every bay.
    for(const t of [.32,.68]){
      const l=roof(0,t),r=roof(1,t);
      l[1]-=.23;r[1]-=.23;
      fine.beam(l,r,.17,steel);
    }
    body.beam(pos(f,upper-1),roof(0,0),.52,steel);
    body.beam(pos(f,upper),pos(g,upper),.93,white);
    if (i<3 && !opening){
      const u=far-2.2;
      outer(u,upper,upper+2.9,'#374856');
      outer(u-.12,upper+2.83,upper+3.19,cladding);
      for(let j=0;j<6;j++){
        const v=mix(a(u),b(u),j/6);
        fine.beam(pos(v,upper),pos(v,upper+2.91),.084,white);
      }
    }
    const chord=roof(0,.06);chord[1]-=1.68;
    body.beam(chord,roof(0,1),.29,ink);
    for(let j=0;j<6;j++){
      const p=roof(0,j/6);p[1]-=1.7*(1-j/6);
      fine.beam(p,roof(0,(j+1)/6),.11,steel);
    }
    if(pleat||site.form==='octagon'){
      const apex=pos(f,y+7);
      body.beam(roof(0,0),apex,.29,white);
      body.beam(apex,roof(0,.81),.095,white);
    }
    const l=roof(0,1),r=roof(1,1);
    l[1]-=.48;r[1]-=.48;
    lights.beam(l,r,.18,'#fbf9ec');
  }
}

function terraces(section,fine,body,site) {
  const {a,b,side,out,opening}=section;
  for(const {base,y,dy,level,rows,left,right,first,count} of section.tiers){
    const start=base+first*run,stop=base+count*run;
    // Coloured riser ribbons stand in for the chairs beyond the detail radius.
    body.quad(pos(a(start),y+first*dy-.1),pos(b(start),y+first*dy-.1),
      pos(b(stop),y+count*dy-.1),pos(a(stop),y+count*dy-.1),site.colors[level+1],.45);
    for(const row of rows) {
      const {depth:d,h}=row,e=d+run;
      const l=left(d), r=right(d), u=left(e), v=right(e);
      fine.panel(l,r,h-dy,h,'#646568',.47);
      fine.flat(l,r,v,u,h,'#858588',1.45);
      fine.flat(mix(l,u,.45),mix(r,v,.45),v,u,h+.002,'#4b4e52',.46);
      if(opening)continue;
      // A half rise per step. Yellow nosings and rail breaks mark each aisle.
      for(const [edge,limit] of [[a,left],[b,right]]){
        for(let k=0;k<2;k++){
          const t=d+run*k*.5, last=t+run*.5, step=h-(1-k)*dy*.5;
          fine.panel(edge(t),limit(t),step-.5*dy,step,steel);
          fine.flat(edge(t),limit(t),limit(last),edge(last),step,white,.6);
          fine.flat(edge(t),limit(t),limit(t+.069),edge(t+.069),step+.006,'#efbd59');
        }
      }
      if(row.row%4===1 && row.row+2<count && (out || level || section.i!==2)) {
        const p=mix(a(d),left(d),.86), q=mix(a(d+2*run),left(d+2*run),.86);
        fine.beam(pos(p,h),pos(p,h+.83),.049,steel);
        fine.beam(pos(p,h+.83),pos(q,h+2*dy+.83),.054,steel);
        fine.beam(pos(q,h+2*dy),pos(q,h+2*dy+.83),.049,steel);
      }
    }
    if(!opening && !out && !level)railing(fine,left(base),right(base),.12);
  }
}

function homeGate(plan,site,body,fine,letters,lights) {
  const z=plan.door,throat=home+site.stop;
  const inside=throat+front+13*run;
  body.flat([-gate,z],[gate,z],[gate,throat],[-gate,throat],.006,'#bdb9ac',.58);
  body.flat([-gate,throat],[gate,throat],[gate,throat-3.4],[-gate,throat-3.4],.012,'#a56c4e');
  for(const side of [-1,1]){
    const x=side*gate;
    body.panel([x,throat],[x,z],-1,5,concrete,.44);
    body.panel([x*.997,throat],[x*.997,z],.78,1.51,site.accent);
    for(let j=0;j<z-throat;j+=3.8) {
      fine.box(x*.982,throat+j,.17,.28,0,4.64,steel);
      fine.box(x*.805,throat+j,.07,3.78,.014,.005,'#ffda93');
      if(throat+j>inside)lights.box(side*2.2,throat+j,.17,1.75,4.22,.07,'#fff3d4');
    }
    for(let i=0;i<2;i++) {
      const u=side*(2.49+i*1.35);
      fine.box(u,z-2.46,.36,1.11,0,.96,'#454c54');
      fine.box(u,z-2.46,.39,1.15,.95,.08,steel);
      lights.box(u,z-2.04,.19,.18,1.04,.03,'#82ffb0');
    }
    for(let j=0;j<2;j++){
      const d=z-5.1-j*10;
      fine.box(x*.992,d,.11,2.1,.12,2.61,'#152631');
      board(letters,[x*.96,d-1.77*side],[x*.96,d+1.77*side],2.76,3.57,side>0?0:512,656,512,98);
    }
    body.box(side*(gate+.36),z,.83,1.12,-5,11.1,white);
    body.box(side*8.24,z,6.6,.9,-5,10.8,ink);
    for(let j=0;j<3;j++) {
      const x=side*(6.16+j*2.04);
      fine.box(x,z+.54,1.87,.13,.89,1.76,'#526e7f');
      fine.box(x,z+.69,1.94,.71,.88,.14,concrete);
      fine.box(x,z+.58,1.98,.19,2.71,.13,white);
    }
  }
  for(let i=0;i<22;i++){
    const v=throat+i*(z-throat)/22;
    fine.flat([-gate,v],[gate,v],[gate,v+.019],[-gate,v+.019],.014,'#68675e');
  }
  for(let x=-4;x<=4;x+=2){
    fine.flat([x,throat],[x+.017,throat],[x+.017,z],[x,z],.014,'#646158');
  }
  // Open ends, with separate inward and outward signs.
  for(const v of [inside-.25,z+2.76]) {
    fine.box(0,v,5.42,.09,3.18,1.13,ink);
    for(const x of [-2.44,2.44])fine.box(x,v,.072,.085,4.28,.45,white);
  }
  board(letters,[-2.64,inside-.18],[2.64,inside-.18],3.24,4.31,0,552,512,104);
  board(letters,[2.64,z+2.68],[-2.64,z+2.68],3.29,4.35,512,552,512,104);
  body.box(0,z,24,1.4,4.35,4.3,ink);
  body.box(0,z+1,25,5,4.3,.24,white);
  lights.box(0,z+3,24,.16,4.25,.09,'#fff4cc');
  board(letters,[-10.5,z+.74],[10.5,z+.74],5.27,8.05,0,422,1024,130);
  board(letters,[-2.64,z+2.83],[2.64,z+2.83],3.29,4.35,0,552,512,104);
  board(letters,[2.64,inside-.34],[-2.64,inside-.34],3.24,4.31,512,552,512,104);
}

// Fit the treads to streamed street height. Handrails follow the slope
// while their posts keep their height above the nearest tread.
function entranceFlight(plan,group,material) {
  const b=batch(),{door:z,approach,steps}=plan;
  for(let j=0;j<steps;j++){
    const t=z+j*approach/steps,e=t+approach/steps,y=-j/steps;
    b.flat([-6,t],[6,t],[6,e],[-6,e],y,'#c8c7bd');
    b.panel([-6,e],[6,e],y-1/steps,y,'#7d7976');
    b.flat([-6,e-.05],[6,e-.05],[6,e],[-6,e],y+.00012,j%8===0?'#eec06b':'#9f9d96');
    for(const x of [-6,6])b.panel([x,t],[x,e],-2,y,'#a19d94');
  }
  const rails=b.count;
  for(const side of [-1,1]) {
    const x=side*5.74;
    for(const y of [.59,1.04])b.beam([x,y,z],[x,y,z+approach],.079,steel);
    const n=Math.ceil(approach/1.85);
    for(let k=0;k<=n;k++){
      const v=z+approach*k/n;
      b.beam([x,-.025,v],[x,1.07,v],.084,steel);
    }
  }
  const {geometry}=b.mesh(group,'Approach',material);
  const points=geometry.attributes.position;
  const height=Float32Array.from({length:points.count},(_,i)=>points.getY(i));
  return {
    geometry,
    fit(drop) {
      for(let i=0;i<points.count;i++)points.setY(i,i<rails
        ? height[i]*drop : height[i]-drop*(points.getZ(i)-z)/approach);
      points.needsUpdate=true;
      geometry.computeBoundingSphere();
    },
  };
}

// Backstop cables and screen follow the two foul sides. The centre span
// starts above the four-metre opening, so the tunnel is clear all the way.
function backstop(plan,body) {
  const net=batch();
  for(const side of [-1,1]){
    for(const bay of plan.sections) {
      if(bay.side!==side || bay.i>=5)continue;
      const a=bay.a(.07), b=bay.b(.07), d=span(a,b);
      const low=4.45, y=15-Math.max(0,bay.i-2)*1.75;
      const h=15-Math.max(0,bay.i-1)*1.75;
      if(bay.i>0)body.beam(pos(b,0),pos(b,h+.13),.112,ink);
      body.beam(pos(a,y),pos(b,h),.061,steel);
      body.beam(pos(a,low),pos(b,low),.045,steel);
      net.quad(pos(a,low),pos(b,low),pos(b,h),pos(a,y),white,1,
        [0,0,d*8,0,d*8,(h-low)*8,0,(y-low)*8]);
    }
  }
  return net;
}

function diamond(site,plan,body,fine,letters,lights,grass) {
  const base=27.432*Math.SQRT1_2;
  const uv=p=>[.5+p[0]/180,.5-p[1]/180];
  const center=[0,0];
  for(let i=0;i<plan.inside.length;i++){
    const l=plan.inside[i],r=plan.inside[(i+1)%plan.inside.length];
    grass.quad(pos(center,0),pos(l,0),pos(r,0),pos(center,0),0xffffff,1,[...uv(center),...uv(l),...uv(r),...uv(center)]);
    body.panel(l,r,-22,-.015,'#79766e');
  }
  for(let i=0;i<3;i++){
    const x=(i-1)*base,z=i===1?home-2*base:home-base;
    const pts=[[x-.312,z],[x,z-.312],[x+.312,z],[x,z+.312]];
    fine.flat(...pts,.104,white);
    for(let j=0;j<4;j++)fine.panel(pts[j],pts[(j+1)%4],0,.104,white);
  }
  // Five sides of home plate, the rubber and a graded pitching mound.
  fine.box(0,home-.32,.432,.215,0,.021,white);
  fine.flat([-.216,home-.215],[.216,home-.215],[0,home],[0,home],.021,white);
  for(let i=0;i<40;i++){
    const point=(j,r,y)=>[Math.sin(j*Math.PI/20)*r,y,home-18.44+Math.cos(j*Math.PI/20)*r];
    fine.quad(point(i,2.74,0),point(i+1,2.74,0),point(i+1,.84,.251),point(i,.84,.251),'#ad6947',.93);
    fine.quad(point(i,.84,.251),point(i+1,.84,.251),point(i+1,0,.251),point(i,0,.251),'#a56344');
  }
  fine.box(0,home-18.44,.61,.152,.25,.023,white);
  for(const side of [-1,1]){
    const pole=plan.fences[side<0?0:1][0];
    body.beam(pos(pole,0),pos(pole,22),.207,'#f4bb1d');
    for(let i=0;i<30;i++){
      const t=6+i*.54;
      fine.beam(pos(pole,t),[pole[0]-.84*side,t,pole[1]-.84],.034,'#fcc32e');
    }
    // Crisp chalk at ground level even when the turf mip is coarse.
    const end=site.fence[side===1?4:0]*Math.SQRT1_2;
    const point=(d,w)=>[side*(d+w),home-d+w];
    fine.flat(point(1.4,-.042),point(end,-.042),point(end,.042),point(1.4,.042),.012,white);
    for(const x of [.37,1.59]){
      fine.box(side*x,home-.195,.094,1.94,0,.016,white);
    }
    for(const v of [home-1.11,home+.72])fine.box(side*.98,v,1.22,.095,0,.015,white);
    // Recessed benches behind a low padded fence with two open ends.
    const a=[side*18,home+5],b=[side*36,home-13],p=(t,v)=>{
      const q=mix(a,b,t);
      return [q[0]+side*v,q[1]+v];
    };
    body.panel(p(0,3),p(1,3),-.2,2.88,ink);
    for(const t of [0,1]){
      body.panel(p(t,.64),p(t,3),0,2.81,ink);
      fine.beam(pos(p(t,.64),0),pos(p(t,.64),2.86),.19,white);
    }
    for(let i=0;i<5;i++){
      const d=i*.21+.18;
      fine.panel(p(0,3.01),p(1,3.01),d,d+.12,site.accent);
    }
    board(letters,p(side>0 ? .21 : .79,3.025),p(side>0 ? .79 : .21,3.025),1.33,2.46,0,850,1024,76);
    body.flat(a,b,p(1,3),p(0,3),2.81,site.accent);
    body.panel(a,b,2.43,2.86,site.accent);
    board(letters,p(side>0 ? .76 : .24,-.02),p(side>0 ? .24 : .76,-.02),2.46,2.84,0,850,1024,76);
    for(const y of [.45,1.13])fine.beam(pos(p(.05,2),y),pos(p(.95,2),y),.35,'#bb9974');
    for(let j=0;j<=8;j++)fine.beam(pos(p(j/8,0),0),pos(p(j/8,0),2.7),.084,steel);
    fine.panel(p(.05,0),p(.95,0),0,.84,'#15483e');
    fine.beam(pos(p(.05,0),.85),pos(p(.95,0),.85),.142,'#22614f');
  }
  // Box-section floodlight masts with cross braces, a service platform
  // and individual luminaires aimed into the field.
  for(const side of [-1,1])for(const index of [4,10,17]) {
    const bay=plan.sections.find(s=>s.side===side&&s.i===index);
    const [x,z]=bay.a(bay.back+.35),h=bay.out?36:43;
    for(const dx of [-1,1]){
      body.beam([x+dx*1.4,-2,z],[x+dx*.78,h,z],.36,steel);
      for(let y=0;y<h-3;y+=3)fine.beam([x+dx*(1.4-y*.014),y,z],[x-dx*(1.4-y*.014),y+3,z],.088,steel);
    }
    const l=Math.hypot(x,z), at=(v,d)=>[x+v*z/l-d*x/l,z-v*x/l-d*z/l];
    body.panel(at(-5,0),at(5,0),h-1,h+3,ink);
    fine.beam(pos(at(-5,.2),h-1),pos(at(5,.2),h-1),.25,steel);
    for(let j=0;j<12;j++)for(let k=0;k<4;k++){
      const y=h-.81+k*.95,u=-4.83+j*.823;
      lights.panel(at(u,.24),at(u+.61,.24),y,y+.63,'#fff8eb');
    }
  }
  const w=site.screen, x=site.hand*(w*.5+9), z=home-site.fence[2]-10+Math.abs(x)*.15;
  const h=w>40?16:12;
  body.box(x,z,w+2,2.2,11,h+2,ink);
  for(const side of [-1,1])body.box(x+side*w*.31,z,1.8,1.9,-3,15,steel);
  board(letters,[x-w/2,z+1.16],[x+w/2,z+1.16],12,12+h,0,0,1024,422);
  body.beam([x-w*.5,12+h,z+1.3],[x+w*.5,12+h,z+1.3],.196,site.accent);
}

function seatRows(plan,site,parent,material) {
  const bank=seatBank(parent,site.capacity,material);
  const palette=site.colors.map(x=>new Color(x)), c=new Color();
  let seed=1988;
  for(const {l,r,pitch,count,h,level,row,i,side} of plan.rows) {
    const dist=span(l,r), dx=(l[0]-r[0])*side/dist, dz=(l[1]-r[1])*side/dist;
    const tone=level===1 ? 2+(row>8?1:0) : i>=12 ? 4 : row<4 ? 0 : 1;
    for(let j=0;j<count;j++){
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const p=mix(l,r,(.07+pitch*(j+.5))/dist);
      // Sectors wider than the number sheet are numbered from the central aisle.
      const number=1+(count>64&&j>=count/2?j-Math.ceil(count/2):j);
      const shade=(.64+seed/4294967296*.31)*(i<site.cover&&level===1 ? .72 : 1);
      const color=tone===3&&!site.terrace?2:tone;
      bank.add(p[0],h,p[1],dx,dz,Math.min(1.09,pitch/.461),number,c.copy(palette[color]).multiplyScalar(shade));
    }
  }
  return bank.finish();
}

export function* buildPark(site,paint={aggregate,turf,signs,netting}) {
  const plan=planPark(site), axes=frame(site);
  const body=batch(),fine=batch(),letters=batch(),lights=batch(),grass=batch();
  for(const s of plan.sections) {
    sectionShell(site,s,body,fine,letters,lights);
    terraces(s,fine,body,site);
    if(s.i%4===3)yield;
  }
  homeGate(plan,site,body,fine,letters,lights);
  diamond(site,plan,body,fine,letters,lights,grass);
  yield;
  const group=new Group();
  group.name=site.name;
  group.position.set(site.offset[0],0,site.offset[1]);
  group.rotation.y=-axes.a;
  const solid=(roughness,color)=>new MeshStandardMaterial({
    vertexColors:true,side:DoubleSide,roughness,emissive:color,emissiveIntensity:0,
  });
  const stone=solid(.83,0x474951), plastic=solid(.57,0x343743);
  stone.map=paint.aggregate?.() ?? null;
  const field=new MeshStandardMaterial({side:DoubleSide,roughness:1,map:paint.turf(site,plan),
    emissive:0xffffff,emissiveIntensity:0});
  field.emissiveMap=field.map;
  yield;
  const display=new MeshBasicMaterial({map:paint.signs(site)});
  const bulb=new MeshBasicMaterial({vertexColors:true,side:DoubleSide});
  const meshNet=new MeshBasicMaterial({color:0x172029,map:paint.netting?.() ?? null,
    side:DoubleSide,transparent:true,opacity:.53,depthWrite:false});
  const screen=backstop(plan,body).mesh(group,'Backstop',meshNet);
  const hull=body.mesh(group,'Stadium shell',stone);
  const stairs=entranceFlight(plan,group,stone);
  const pitch=grass.mesh(group,'Grass and infield',field);
  const screens=letters.mesh(group,'Signs',display);
  const lighting=lights.mesh(group,'Floodlights',bulb);
  hull.castShadow=true;
  yield;
  const detail=fine.mesh(group,'Terraces',stone);
  const eye=new Vector3();
  const samples=[[0,0]];
  for (const s of plan.sections){
    samples.push(s.a(0),s.a(front));
    for(const k of [.33,.67])samples.push(mix([0,0],s.a(0),k));
  }
  samples.push([-5,plan.door],[5,plan.door],[0,plan.door]);
  const offsets=samples.map(p=>axes.map(...p));
  const street=axes.map(0,plan.door+plan.approach);
  let chairs=null,drop=1;
  stairs.fit(drop);
  return {
    group,
    match:matchLayout(site,plan),
    walls:plan.walls.map(w=>({...w,pts:w.pts.map(p=>axes.map(...p))})),
    elevation(x,z,ground) {
      let high=-Infinity;
      for (const [u,v] of offsets) high=Math.max(high,ground(x+u,z+v));
      const start=ground(x+street[0],z+street[1]);
      const y=Math.max(high+.96,start+.45);
      if (!Number.isFinite(y))return null;
      if (drop!==y-start) stairs.fit(drop=y-start);
      return y;
    },
    floor(x,z) {
      const [u,v]=axes.local(x,z);
      return surfaceAt(plan,u,v,drop);
    },
    update(parent,camera,light,visible) {
      stone.emissiveIntensity=.61*light;
      field.emissiveIntensity=.66*light;
      bulb.color.setScalar(.92+light*2);
      display.color.setScalar(.85+light*.38);
      const p=parent.position, x=camera.x-p.x, z=camera.z-p.z;
      const distance=Math.hypot(x,camera.y-p.y,z);
      if(!visible||distance>430) {
        screen.visible=detail.visible=false;
        if(distance>480 && chairs) { chairs.dispose(); chairs=null; }
        return;
      }
      screen.visible=distance<175;
      detail.visible=true;
      if(!chairs)chairs=seatRows(plan,site,group,plastic);
      const [u,v]=axes.local(x,z);
      chairs.update(eye.set(u,camera.y-p.y,v),light);
    },
    dispose() {
      chairs?.dispose();
      for(const m of [hull,stairs,pitch,screens,lighting,detail,screen]) m.geometry.dispose();
      for(const mat of [stone,plastic,field,display,bulb,meshNet]) {
        mat.map?.dispose();
        mat.dispose();
      }
      group.removeFromParent();
    },
  };
}
