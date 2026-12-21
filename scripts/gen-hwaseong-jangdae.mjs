// Suwon Hwaseong. Commons Q482423_Seojangdae_A01.jpeg,
// 수원_화성_동장대_연무대.jpg, Dongjangdae,_Suwon_Hwaseong.jpg,
// Dongjangdae_-_2008-11-02_-_Nighttime.JPG. Estimated sections and washes.
// Preserve the mapped platform polygons and use local +Z for each plaque.
import fs from 'node:fs';
import {addBox,addQuad,addStrut,addEntasisPillar,addPolyFrustum,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';
import {markHeritageGlb} from './lib/heritage-watermark.mjs';

const worldFile='public/data/world-static.json',catalogFile='public/data/landmarks-meta.json';
const world=JSON.parse(fs.readFileSync(worldFile)),catalog=JSON.parse(fs.readFileSync(catalogFile));
const both=[-1,1],ash=0xbdb4a3,cream=0xd9cbb0,red=0x893324,green=0x246354;
const gold=0xe3a94e,teal=0x388783,slate=0x444951,ink=0x332821,oak=0x734934;
for(const west of [true,false]){
  const id='palace-kr-jangdae-'+(west?'seo':'dong');
  const hero=world.heroLandmarks.find(e=>e.id===id),meta=catalog.meta.find(e=>e.id===id);
  const angle=west?Math.PI/2-.0592:.5686;
  const F=west?.76:1.85,X=west?3.84:6.69,Z=west?3.84:4.85;
  const H=F+(west?3.53:3.33),E=H+1.04;
  const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[];
  const box=(x,y,z,w,h,d,col)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,col);
  const bar=(p,q,r,col)=>addStrut(b,p,q,r,col);
  const quad=(...args)=>addQuad(b,...args);
  const tile=(p,q,r,t,side)=>{
    if(quad(p,q,r,t,0xffffff,1))for(const [x,,z] of [p,q,r,t])uv.push(...(side?[z/2.24,x/2.24]:[x/2.24,z/2.24]));
  };
  // Recess the core behind staggered stone joints. Retain a terrain skirt.
  const W=west?4.65:7.59,D=west?4.65:6.23;
  box(0,-3,0,2*W-.1,F+2.83,2*D-.1,0x827b70);
  for(let i=0;i<(west?4:7);i++)for(const s of both)for(const side of [true,false]){
    const span=side?D-.12:W,edge=(side?W:D)-.06;
    for(let a=-span,j=0;a<span-.01;j++){
      const end=Math.min(span,a+(j===0&&i%2?.93:1.76)),l=end-a-.018;
      const mid=(a+end)/2;
      box(side?s*edge:mid,F-.58-i*.39,side?mid:s*edge,side?.12:l,.38,side?l:.12,[ash,0xafa695,0xc5bcaa][(i+j)%3]);
      a=end;
    }
  }
  box(0,F-.21,0,W*2+.14,.21,D*2+.14,cream);
  for(let i=-8;i<=8;i++)box(0,F+.002,i*Z/8,2*X,.046,Z/8-.014,i%2?0x986445:0x855638);
  if(west){
    for(const x of [-2.76,0,2.76])for(let i=0;i<6;i++)
      box(x,-1.32,D+.18+i*.32,x?1.36:2.02,2.06-i*.19,.34,ash);
    box(0,F,0,3.48,.4,3.48,0x5c544f);
    for(let i=0;i<3;i++)box(0,F,1.88+i*.27,1.69,.41-i*.13,.3,cream);
  }else{
    // Central horse ramp between the two flanking stone stairways.
    const toe=D+3.1;
    quad([-1.57,F,D],[1.57,F,D],[1.57,-.44,toe],[-1.57,-.44,toe],ash);
    for(const s of both){
      for(let i=0;i<11;i++)box(2.33*s,-1.9,D+.15+i*.28,1.5,F+1.88-i*.21,.293,i%2?ash:cream);
      // Projecting stone cheeks with rounded, carved ends.
      const cheek=(i,dx,dy)=>[s*3.28+dx,F+.23-i*.194+dy+.47*Math.sin(Math.PI*i/11),D+i*.284];
      for(let i=0;i<11;i++){
        for(const sign of both){
          const w=.19*sign;
          quad(cheek(i,w,0),cheek(i+1,w,0),cheek(i+1,w,-.58),cheek(i,w,-.58),ash);
        }
        quad(cheek(i,-.19,0),cheek(i,.19,0),cheek(i+1,.19,0),cheek(i+1,-.19,0),cream);
        bar(cheek(i,0,.03),cheek(i+1,0,.03),.044,ash);
      }
      box(3.28*s,-.47,toe,.54,.51,.55,ash);
      for(const x of [1.56,3.12]){
        const p=(d,t)=>[s*x+d,F+.23-2.29*t,D+3.1*t];
        quad(p(-.13,0),p(.13,0),p(.13,1),p(-.13,1),cream);
        for(const u of [-.13,.13])quad(p(u,0),p(u,1),[s*x+u,-1.9,toe],[s*x+u,-1.9,D],ash);
      }
    }
  }

  function frame(x,z,n,m,f,h,upper=false){
    for(const side of [false,true])for(const sign of both){
      const U=side?z:x,V=side?x:z,count=side?m:n;
      const p=(u,y,d)=>side?[sign*(V+d),y,u]:[u,y,sign*(V+d)];
      const block=(u,y,d,w,t,l,col)=>{
        const [a,,c]=p(u,y,d);
        box(a,y,c,side?l:w,t,side?w:l,col);
      };
      for(let i=0;i<=count;i++){
        const u=U*(2*i/count-1);
        if(side&&(i===0||i===count))continue;
        const [cx,,cz]=p(u,0,0);
        const base=upper?0:west&&(!side||i===1)?.94:.32;
        if(base){
          block(u,f,0,.69,.13,.69,ash);
          addPolyFrustum(b,{cx,cz,y0:f+.13,y1:f+base,r0:.44,r1:.37,sides:4,hex:cream});
        }
        addEntasisPillar(b,cx,cz,f+base,h+.04,.224,.235,.19,red,10);
        for(let j=0;j<3;j++){
          block(u,h-.24+.293*j,.18+j*.235,.28,.25,.56,green);
          block(u,h-.04+.293*j,.16+j*.235,.55+.18*j,.094,.49,j===1?red:teal);
          block(u,h-.15+.293*j,.47+j*.235,.12,.08,.035,gold);
        }
      }
      // Layered ties, painted beam ends and nested lozenges.
      block(0,h-.15,0,U*2+.67,.89,.29,green);
      for(const [i,col] of [red,teal,cream,green].entries())block(0,h-.13+i*.21,.18+i*.096,2*U+.98,i===2?.044:.12,.26,col);
      for(let j=0;j<count;j++)for(const k of both){
        const u=U*((2*j+1+k*.57)/count-1);
        for(const [r,col] of [[.181,cream],[.139,red],[.095,teal],[.04,gold]]){
          const d=.65-r*.26;
          quad(p(u-r*1.7,h+.24,d),p(u,h+.24+r,d),p(u+r*1.7,h+.24,d),p(u,h+.24-r,d),col);
        }
      }
      if(upper){
        block(0,f,0,2*U,h-f,.11,0x302c22);
        for(let j=-12;j<=12;j++)for(const k of both){
          const a=j*U/6,lo=Math.max(-U,a-U/2),hi=Math.min(U,a+U/2);
          if(hi-lo>.01)bar(p(lo,f+(h-f)*(.5+k*(lo-a)/U),.08),p(hi,f+(h-f)*(.5+k*(hi-a)/U),.08),.021,green);
        }
      }
    }
    box(0,h+.45,0,x*2,.26,z*2,0x493429);
    for(let j=-3;j<=3;j++)box(j*x/4,h+.16,0,.18,.31,z*2,green);
  }
  frame(X,Z,west?3:5,3,F,H);
  if(west){
    // Both roof skirts sweep up at four corners. The upper roof converges
    // on a single finial.
    function skirt(y,span,inner,high,n){
      for(let face=0;face<4;face++){
        const a=face*Math.PI/2,s=Math.sin(a),c=Math.cos(a);
        const p=(u,t,offset=0)=>{
          const d=span*(1-t)+inner*t;
          const lift=.7*Math.abs(u)**4*(1-t);
          return [d*(c*u+s),y+lift+high*t**1.64+offset,d*(c-s*u)];
        };
        for(let j=0;j<n;j++){
          const u=2*j/n-1,v=2*(j+1)/n-1;
          for(let l=0;l<6;l++){
            const a=l/6,d=(l+1)/6;
            tile(p(u,a),p(v,a),p(v,d),p(u,d),face%2);
            if(j===0)bar(p(u,a,.09),p(u,d,.09),.145,slate);
          }
          quad(p(u,0),p(v,0),p(v,0,-.21),p(u,0,-.21),slate);
          quad(p(u,0,-.21),p(v,0,-.21),p(v,.45,-.32),p(u,.45,-.32),oak);
          bar(p(u,0,-.255),p(u,.45,-.36),.084,green);
          bar(p(u,-.009,-.253),p(u,.009,-.253),.067,cream);
        }
      }
    }
    skirt(E,5.62,1.72,1.52,38);
    frame(1.78,1.78,1,1,6.64,8.29,true);
    skirt(9.34,3.53,.07,2.29,26);
    for(let j=0;j<7;j++){
      const r=.418-.046*j;
      addPolyFrustum(b,{y0:11.48+.19*j,y1:11.68+.19*j,r0:r,r1:r*.62,sides:12,hex:slate});
    }
    bar([0,12.69,0],[0,13,0],.047,ink);
    for(const x of both)for(const z of both)addEntasisPillar(b,1.52*x,1.52*z,F+.36,H+.1,.22,.232,.19,red,10);
    for(const s of both){
      for(let i=-3;i<=3;i++)box(s*1.69,F+.4,i*.52,.077,.65,.077,red);
      for(const h of [.52,1.02])box(s*1.69,F+h,0,.107,.09,3.4,oak);
    }
  }else{
    templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak,rafters:46},false,8.78,6.77,9.22);
  }

  // Circular tile ends and alternating lotus centres on the two long eaves.
  const eaves=(half,depth,e,n)=>{
    for(const s of both)for(let i=0;i<=n;i++){
      const u=i*2/n-1,y=e+(west?.7*u**4:.76*Math.abs(u)**5);
      const p=(t,r,d)=>[u*half+r*Math.cos(t),y-.089+r*Math.sin(t),s*(depth+d)];
      for(let k=0;k<8;k++){
        const a=k*Math.PI/4,c=(k+1)*Math.PI/4;
        b.pushTri(0,p(0,0,.097),p(a,.085,.094),p(c,.085,.094),slate);
        quad(p(a,.085,.094),p(c,.085,.094),p(c,.085,-.115),p(a,.085,-.115),0x56575b);
      }
      quad(p(0,.045,.1),p(Math.PI/2,.045,.1),p(Math.PI,.045,.1),p(1.5*Math.PI,.045,.1),i%2?cream:ash);
    }
  };
  if(west){
    eaves(5.62,5.62,E,38);
    eaves(3.53,3.53,9.34,26);
  }else{
    eaves(8.78,6.77,E,60);
    for(const x of both)for(const z of both){
      for(let j=0;j<3;j++){
        const t=j*.067;
        const y=E+.76*(1-t)**5+(9.22-E-.47*(1-t)**5)*(t*1.5)**1.53;
        addPolyFrustum(b,{cx:x*(8.78-8.78*t),cz:z*6.77*(1-1.5*t),y0:y+.04,y1:y+.35,r0:.124,r1:.079,sides:6,hex:slate});
      }
    }
  }
  const y=west?7.51:H-.48,d=west?2.08:Z+.74,w=west?1.46:1.19;
  box(0,y-.068,d,2*w+.14,.86,.13,ink);
  for(const h of [y-.05,y+.74])box(0,h,d+.079,2*w+.06,.047,.05,gold);
  quad([-w,y,d+.077],[w,y,d+.077],[w,y+.74,d+.077],[-w,y+.74,d+.077],0xffffff,2);

  function finish(doc){
    const [body,roof,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
    const wash=body.getAttribute('TEXCOORD_0'),positions=body.getAttribute('POSITION');
    const color=body.getAttribute('COLOR_0');
    for(let i=0;i<positions.getCount();i++){
      const [x,y,z]=positions.getElement(i,[]),[r,g]=color.getElement(i,[]);
      const foot=y>F+.09&&y<F+.36&&r>.48&&Math.abs(Math.abs(z)-Z)<.47;
      const intensity=foot&&!west?.96:y<=F+.08?.107*r:y<H-.25?r*(.12+.54*Math.exp((F-y)*.82)):Math.max(r,g)*.52;
      wash.setElement(i,[Math.min(.99,Math.max(.008,intensity)),r>g*1.6?.75:.25]);
    }
    body.getMaterial().setEmissiveFactor(west?[.59,.44,.28]:[.58,.45,.33]);
    sign.getMaterial().setEmissiveFactor([.64,.56,.44]);
    const c=Math.cos(angle),s=Math.sin(angle);
    for(const mesh of [body,roof,sign])for(const key of ['POSITION','NORMAL']){
      const data=mesh.getAttribute(key);
      for(let i=0;i<data.getCount();i++){
        const [x,y,z]=data.getElement(i,[]);
        data.setElement(i,[x*c+z*s,y,z*c-x*s]);
      }
    }
  }
  const stats=await writeTemple({b,id,uv,labels:[west?'臺將城華':'臺武鍊'],F,finishGeometry:finish});
  const top=+stats.maxY.toFixed(2);
  hero.h=+top.toFixed(1);
  meta.coll[0].h=top;
  const far=catalog.farShapes[id]=[];
  const rect=(y,x,z,h,color)=>far.push(['b',0,y,0,x*2,h,z*2,angle,color]);
  const cap=(y,r,t,h)=>far.push(['f',0,y,0,r*1.414,r*1.414,t*1.414,t*1.414,h,4,angle,slate]);
  rect(-1,W,D,F+1,ash);
  for(const u of [-X,X])for(const v of [-Z,Z]){
    far.push(['b',u*Math.cos(angle)+v*Math.sin(angle),F,v*Math.cos(angle)-u*Math.sin(angle),.44,E-F,.44,angle,red]);
  }
  rect(H,X,Z,E-H,green);
  if(west){
    cap(E,5.62,1.72,1.52);
    rect(6.7,1.78,1.78,2.64,red);
    cap(9.34,3.53,.08,2.29);
    rect(11.63,.16,.16,top-11.63,slate);
  }else far.push(['f',0,E,0,12.42,9.57,8.31,.25,top-E,4,angle,slate]);
  console.log(id,top,stats.triangles,markHeritageGlb(id,'public/'+meta.glb));
}
fs.writeFileSync(worldFile,JSON.stringify(world,null,2)+'\n');
fs.writeFileSync(catalogFile,JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
