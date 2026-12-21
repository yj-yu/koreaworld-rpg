// Namhansanseong gates. See audit/regional-landmarks/gwangju-jihwamun.md
// plus namhansanseong-north-west.md and gwangju-jwaikmun.md in the same directory.
// Local +Z faces out of the fortress. All distances are metres above or
// relative to the DEM sample at the centre of the mapped gatehouse.
import {palaceEntrance,couplets,palaceLettering} from './lib/hannamru.mjs';
import sharp from 'sharp';
import fs from 'node:fs';
import {PNG} from 'pngjs';
import {addBlob,addKoreanPine,addZelkovaTree,addBox,addQuad,addStrut,addEntasisPillar,createHeritageBuilder} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';
// One source for each portal, apron and collision surface. Keep the south gate
// as the scale reference. Additional measurements are listed in the site audit.
const gates=[
  {key:'south',id:'gwangju-jihwamun',name:'남한산성 남문 지화문',title:'Jihwamun South Gate, Namhansanseong',
    angle:-.234,x:17978,z:10359.5,dem:370.57,width:3.35,height:4.75,D:4.3,stones:17,threshold:1.94,
    rise:6.26,L:16,X:5.67,Z:3.03,bays:3,half:7.91,depth:5.06,roof:2.58,plaque:'門和至'},
  {key:'north',id:'gwangju-jeonseungmun',name:'남한산성 북문 전승문',title:'Jeonseungmun North Gate, Namhansanseong',
    angle:2.41,x:18246.8,z:9421.8,dem:369.65,width:3.06,height:3.64,D:3.85,stones:10,threshold:1.01,
    rise:5.03,L:13,X:3.94,Z:2.16,bays:2,half:6,depth:3.8,roof:2.18,steps:18,drop:.179,plaque:''},
  {key:'west',id:'gwangju-uigmun',name:'남한산성 서문 우익문',title:'Uigmun West Gate, Namhansanseong',
    angle:-1.9,x:17474.5,z:9081.5,dem:451.82,width:1.46,height:2.1,D:2.95,stones:5,threshold:.77,
    rise:4.39,L:11,X:3.12,Z:1.25,bays:1,half:4.78,depth:2.76,roof:1.8,steps:13,drop:.18,plaque:'門翼右'},
  {key:'east',id:'gwangju-jwaikmun',name:'남한산성 동문 좌익문',title:'Jwaikmun East Gate, Namhansanseong',
    angle:.46,x:19068.36,z:10233.16,dem:311.8,width:3.1,height:4,D:3.48,stones:9,threshold:1.01,
    rise:5.34,L:12,X:3.62,Z:2.02,bays:2,half:5.36,depth:3.56,roof:2.01,steps:12,drop:.15,plaque:'門翼左'},
  {key:'palace',id:'gwangju-hannamru',name:'남한산성 행궁 한남루',title:'Hannamru Gate, Namhansanseong Temporary Palace',
    angle:.75,x:18027.98,z:9758.26,dem:348.54,threshold:.53,rise:3.96,L:13,X:4.54,Z:2.59,
    bays:2,half:7.42,depth:4.72,roof:2.03,steps:5,drop:.19,plaque:'樓南漢'},
];
for(const gate of gates)await build(gate);

async function build({key,id,name,title,angle,x,z,dem,width,height,D,stones,threshold,
  rise,L,X,Z,bays,half,depth,roof,steps,drop,plaque}){
  const south=key==='south',west=key==='west',east=key==='east',palace=key==='palace';
  const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),uv=[],coll=[],plat=[];
  const both=[-1,1],red=0x863626,green=0x20634f,gold=0xe5bb71,teal=0x327d79,slate=0x444951;
  const box=(...args)=>addBox(b,...args);
  const bar=(...args)=>addStrut(b,...args);
  const quad=(...args)=>addQuad(b,...args);
  const tile=(a,c,d,e,side)=>{
    if(quad(a,c,d,e,0xffffff,1))for(const [u,,v] of [a,c,d,e])uv.push(...(side?[v/2.2,u/2.2]:[u/2.2,v/2.2]));
  };
  let seed=1779;
  function rand(){
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    return seed/4294967296;
  }
  const palette=[0x928b80,0xb0ab9e,0x9a9690,0xb2a695,0x928679,0x87827b,0x9d9788,0xa69b8a];
  const granite=()=>palette[Math.floor(rand()*palette.length)];
  const R=palace?0:width/2;
  const F=threshold+rise,outer=R+(west?.39:.55);
  if(palace)palaceEntrance({b,coll,plat,angle,X,Z,F,L,threshold,steps,drop,red,green,teal,slate});
  else stoneGate();
  function stoneGate(){
    const spring=threshold+height-R,wall=0x645f57;
    // On the east approach the rampart climbs from left to right.
    // End each masonry course at the same setback as its parapet.
    const course=rise/14;
    const wings=side=>east?[[0,6,0],[6,8,side],[8,10,2*side],[10,L,4*side]]:[[0,L,0]];
    // The open span is independent of the wall cheeks. Leave the entire
    // passage free at eye height and give its vault a separate lower limit.
    for(const s of both){
      if(east){
        for(const [start,end,level] of wings(s)){
          const u=start||R+.034,y=F+level*course;
          box(s*u,s*end,-4,y,-D,D,wall);
          coll.push([s<0?-end:start||R,s<0?-(start||R):end,-D,D,y+.9]);
        }
        box(s*R,s*(R+.035),spring,F,-D,D,wall);
        continue;
      }
      box(s*(R+.034),s*L,south?-3:-4,F,-D,D,wall);
      box(s*R,s*(R+.035),spring,F,-D,D,wall);
      coll.push([s<0?-L:R,s<0?-R:L,-D,D,F+.9]);
    }
    coll.push([-R,R,-D,D,F+.9,angle,spring]);

    // Subdivide curved faces within a single voussoir. Joints and colour
    // change only at stone boundaries, even on the five-piece west arch.
    for(let stone=0;stone<stones;stone++){
      const pieces=south?1:west?5:3;
      const keyStone=2*stone===stones-1;
      const projection=D+(keyStone?.16:.104+(south?0:rand()*.024));
      for(let segment=0;segment<pieces;segment++){
        const i=stone+segment/pieces,end=stone+(segment+1)/pieces;
        const point=(j,r,v)=>[r*Math.cos(j*Math.PI/stones),spring+r*Math.sin(j*Math.PI/stones),v];
        const a=point(i,R,-D),c=point(end,R,-D),d=point(end,R,D),e=point(i,R,D);
        quad(a,c,d,e,stone%2?0x948976:0xa39a8b);
        for(const s of both){
          const v=s*D;
          const p=point(i,R,v),q=point(end,R,v);
          quad(p,q,[q[0],F,v],[p[0],F,v],wall);
          const out=s*(south&&!keyStone?projection+rand()*.024:projection);
          const gap=south?.006:west?.013:.021;
          const left=i+(segment===0?gap:0),right=end-(segment===pieces-1?gap:0);
          const A=point(left,R,out),B=point(right,R,out);
          const C=point(right,outer,out),E=point(left,outer,out);
          const color=south?(keyStone?0xe0cdb1:stone%3?0xc3b6a0:0xb1a793):
            [0xd8cdb7,0xada28e,0xe0cfab,0xb1a899,0xcbbb9e][stone%5];
          quad(A,B,C,E,color);
          const edges=[[A,B],[C,E]];
          if(segment===pieces-1)edges.push([B,C]);
          if(!segment)edges.push([E,A]);
          for(const [l,r] of edges)quad(l,r,[r[0],r[1],v],[l[0],l[1],v],color);
        }
      }
    }
    // A staggered stone skin follows the round arch. Each stone has a tapered
    // shoulder and a shallow projecting face with independent mineral grain.
    for(const s of both)for(const k of both){
      const jamb=west?2:key==='north'?4:6;
      for(let j=s>0?-2:-8;j<jamb;j++){
        const t=threshold+j*(spring-threshold)/jamb;
        box(k*R,k*(outer+.06*(jamb-1-Math.max(0,j))),t+.009,t+(spring-threshold)/jamb,s*D,s*(D+.14),j%2?0xb7ae9d:0xc4b8a6);
      }
      const edge=y=>y<spring?outer+(south?.31:.06*(jamb-1))*Math.min(1,(spring-y)/(spring-threshold)):
        Math.sqrt(Math.max(0,outer**2-(y-spring)**2));
      const bottom=east?(s>0?-13:-11):south?(s>0?-2:-10):(s>0?-13:-5);
      for(let j=bottom;j<14+(east?4:0);j++){
        const active=wings(k).filter(([,,level])=>j<14+level);
        if(!active.length)continue;
        const start=active[0][0],end=active.at(-1)[1];
        const y=threshold+(F-threshold)*j/14,h=(F-threshold)/14;
        // Individual bed joints wander while neighbours share corner heights.
        const bed=(t,u)=>t+(u>2.6&&t<F-.01?.063*Math.sin(1.25*u+t*3.7)+.029*Math.cos(2*u+t):0);
        for(let u=start||edge(y);u<end-.04;){
          const w=Math.min(end-u,.39+rand()*(east&&s<0?1.95:1.42)),t=s*(D+.021+rand()*.123);
          if(east&&j<Math.floor((s>0?-6:-4)+k*(k>0?u:u+w)*.71)){
            u+=w;
            continue;
          }
          const bevel=Math.min(w*.19,.028+rand()*.072),col=granite();
          const a=k*(u+.008),c=k*(u+w-.008),v=s*D;
          const face=[[a,bed(y,u)+.012,v],[c,bed(y,u+w)+.012,v],[c,bed(y+h,u+w),v],[a,bed(y+h,u),v]];
          const top=face.map(([x,y,z],i)=>[x+(i===0||i===3?k:-k)*bevel*(.5+rand()),y+(i<2?1:-1)*(.015+.052*rand()),t]);
          quad(...top,col);
          for(let i=0;i<4;i++){
            const n=(i+1)%4;
            quad(face[i],face[n],top[n],top[i],i===0?wall:col);
          }
          u+=w;
        }
      }
    }
    // Deep stone returns and the open timber gates folded against the jambs.
    for(const s of both){
      for(let j=0;j<(east?4:12);j++)for(let i=0;i<7;i++){
        const u=-D+i*(2*D/7),y=spring-(j+1)*.63;
        box(s*R,s*(R+.049),y+.013,y+.63,u+.012,u+2*D/7,granite());
      }
      if(!south){
        // Open leaves are recessed along the passage. The ironwork leaves a
        // walking channel even at the narrow west gate.
        const inset=west?.078:.105;
        for(let i=0;i<8;i++){
          const v=.23+R*i/8;
          box(s*(R-inset),s*R,threshold+.035,spring-.03,v,v+R/8-.008,0x6c3326);
        }
        if(east)for(let j=0;j<14;j++)for(let i=0;i<5;i++){
          const u=s*(R-inset-.009),v=.23+i*.31,y=threshold+.092+j*.16;
          quad([u,y,v],[u,y,v+.303],[u,y+.153,v+.303],[u,y+.153,v],(i+2*j)%3?0x3c3533:0x51423a);
        }
        for(const t of [.12,.5,.87]){
          const y=threshold+t*(spring-threshold);
          box(s*(R-inset-.023),s*(R-inset),y,y+.076,.23,R+.23,0x352f28);
          for(let i=0;i<4;i++)box(s*(R-inset-.043),s*(R-inset-.022),y+.019,y+.054,.28+i*R/4,.317+i*R/4,0xc49454);
        }
        continue;
      }
      for(let i=0;i<9;i++)box(s*1.554,s*1.65,-.18,spring-.12,.62+i*.176,.79+i*.176,0x5d3326);
      for(const y of [1.61,2.88,4.42]){
        box(s*1.51,s*1.56,y,y+.109,.59,2.23,0x332e29);
        for(let i=0;i<5;i++)box(s*1.493,s*1.517,y+.032,y+.078,.72+i*.33,.764+i*.33,0xbd9759);
      }
    }
    // Bind the drawn treads to the same
    // rotated platform corners used by platformAt, including the landing.
    const round=v=>+v.toFixed(5);
    function floor(a,d,y,i){
      box(-R,R,y-(south?1.12:2.42),y,a,d,i%2?0xb3aa98:0xc5baa4);
      const pts=[[-R,a],[R,a],[R,d],[-R,d]].map(([u,v])=>[
        round(u*Math.cos(angle)+v*Math.sin(angle)),round(v*Math.cos(angle)-u*Math.sin(angle))]);
      plat.push({pts,slope:[round(y),0,0]});
      coll.push([-R,R,round(a),round(d),round(y)]);
    }
    if(south){
      floor(2.8,4.61,threshold,0);
      for(let i=1;i<=32;i++){
        const v=2.8-i*.42,y=threshold-i*.19;
        floor(v,v+.42,y,i);
        for(const s of both)if(v<-D){
          box(s*R,s*1.96,y-1.18,y+.26,v,v+.42,granite());
          coll.push([s<0?-1.96:R,s<0?-R:1.96,round(v),round(v+.42),round(y+.26)]);
        }
      }
    }else{
      // Rising ground inside, falling terrain outside. Keep the vault level
      // and take the full drop outside the opening on stone treads.
      const lip=D+.29;
      floor(-lip,lip,threshold,0);
      for(let i=1;i<=steps;i++){
        const v=lip+(i-1)*.42,y=threshold-i*drop;
        floor(v,v+.42,y,i);
        for(const s of both){
          box(s*R,s*(R+.29),y-2.32,y+.135,v,v+.42,granite());
          coll.push([s<0?-R-.29:R,s<0?-R:R+.29,round(v),round(v+.42),round(y+.135)]);
        }
      }
    }
    if(east){
      // Pennants above the stepped coping. Fold the blue field and gold
      // edging together so their silhouettes agree from behind as well.
      for(const s of both)for(const [u,,level] of wings(s).slice(1)){
        const x=s*(u+.45),y=F+level*course,v=D-.58;
        bar([x,y,v],[x,y+2.96,v],.056,0x533221);
        bar([x,y+2.93,v],[x,y+3.06,v],.086,gold);
        const cloth=(i,h)=>{
          const t=i/8;
          return [x+s*t*1.19,y+2.84-h*(1.42-.49*t)-.19*t+.075*Math.sin(7*t),v+Math.min(1,4*t)*(.155*Math.sin(8*t+u)+.08*h)];
        };
        for(let i=0;i<8;i++){
          const edge=Math.abs(i-4)*.085,next=Math.abs(i-3)*.085;
          const fold=h=>h>.06&&h<.94?h+next-edge:h;
          for(const [a,d,color] of [[0,.06,gold],[.06,.38+edge,0x243156],[.38+edge,.53+edge,red],[.53+edge,.94,0x202f54],[.94,1,gold]]){
            quad(cloth(i,a),cloth(i+1,fold(a)),cloth(i+1,fold(d)),cloth(i,d),i===7?gold:color);
          }
        }
      }
      // Granite outcrop rising above the right bank and a two-strand
      // hand line just outside the walking channel.
      for(const [u,v,y,r] of [[3.72,4.8,.49,1.75],[5.6,5.22,1.03,1.61],[4.55,6.1,.52,1.44],[6.83,5.3,1.5,1.34]]){
        addBlob(b,{x:u,y,z:v,rx:r,ry:r*1.23,rz:r,hex:0x605e54,sub:1,jit:.31,seed:Math.round(u*100)});
        for(let j=0;j<9;j++){
          const a=j*.48;
          addBlob(b,{x:u+.81*r*Math.cos(a),y:y+rand()*r*.88,z:v+.84*r*Math.sin(a),
            rx:.66,ry:.79,rz:.61,hex:j%2?0x5d584f:0x494743,sub:0,seed:j+321});
        }
        coll.push([u-.77*r,u+.77*r,v-.74*r,v+.74*r,y+r]);
        for(let j=0;j<6;j++)addBlob(b,{x:u+rand()-.5,y:y+r*1.04,z:v+rand()-.5,rx:.52,ry:.23,rz:.47,hex:j%2?0x60733a:0x586532,sub:0,seed:j+87});
      }
      const post=(i,h)=>[R+.13,threshold-i*drop+h,D+.29+(i-.5)*.42];
      for(const i of [2,5,8,11]){
        bar(post(i,.09),post(i,1.04),.062,0x433b32);
        if(i>2)for(const h of [.56,.99]){
          const mid=post(i-1.5,h-.07);
          bar(post(i-3,h),mid,.033,0xd9c59a);
          bar(mid,post(i,h),.033,0xd9c59a);
        }
      }
    }
    // Low brick parapet with dark coping and staggered firing slits.
    for(const s of both){
      if(!south){
        const v=s*(D-.03);
        const sections=east?both.flatMap(k=>wings(k).map(([a,d,n])=>[k<0?-d:a,k<0?-a:d,F+n*course])):[[-L,L,F]];
        for(const [start,end,top] of sections){
          box(start,end,top-.02,top+.77,s*(D-.35),v,0xcabca1);
          for(let row=0;row<7;row++)for(let j=0;j<2.5*(end-start);j++){
            const u=start+j*.4+(row%2)*.2,r=Math.min(end,u+.373);
            const y=top+row*.108;
            quad([u,y,v+s*.008],[r,y,v+s*.008],[r,y+.085,v+s*.008],[u,y+.085,v+s*.008],j%4?0x514c47:0x68615a);
          }
          box(start,end,top+.77,top+.86,s*(D-.38),s*(D+.025),slate);
        }
        continue;
      }
      box(-L,L,F-.02,F+.8,s*3.89,s*4.24,0x4d4844);
      for(let row=0;row<5;row++)for(let j=0;j<64;j++){
        const u=-L+j*.5+(row%2)*.25;
        const a=F+row*.16,v=s*4.259,r=Math.min(L,u+.487);
        quad([u,a,v],[r,a,v],[r,a+.143,v],[u,a+.143,v],j%3?0x82786a:0x766d62);
      }
      for(let i=-7;i<=7;i++)box(i*2.06-.113,i*2.06+.113,F+.29,F+.543,s*4.26,s*4.275,0x262729);
      box(-L,L,F+.8,F+.897,s*3.84,s*4.33,slate);
    }
  }
  // Three bays across the front, paired painted bracket arms and exposed beams.
  const H=F+(south?2.72:west?1.98:2.24),E=H+(south?1.02:.91);
  box(-X,X,F,F+.17,-Z,Z,0x64402b);
  box(-X,X,H,H+.22,-Z,Z,0x523128,0,{bottom:true});
  for(const side of [false,true])for(const s of both){
    const U=side?Z:X,V=side?X:Z;
    const p=(u,y,d)=>side?[s*(V+d),y,-s*u]:[s*u,y,s*(V+d)];
    function block(u,y,d,w,h,t,col){
      const [x,,z]=p(u,y,d),a=(side?t:w)/2,c=(side?w:t)/2;
      box(x-a,x+a,y,y+h,z-c,z+c,col,0,{bottom:true});
    }
    const count=side?bays:3;
    for(let i=0;i<=count;i++){
      const u=!side&&!south?(palace?[-X,-1.77,1.77,X][i]:U*[-1,-.431,.431,1][i]):U*(i*2/count-1);
      if(!side||i>0&&i<count){
        const [x,,z]=p(u,0,0);
        block(u,F+.15,0,.63,.2,.63,0xbdb4a6);
        const scale=south?1:west?.71:.81;
        addEntasisPillar(b,x,z,F+.35,H,.235*scale,.244*scale,.198*scale,red,12);
        block(u,H-.33,0,.54,.34,.51,green);
      }
      for(let j=0;j<3;j++){
        const y=H-.21+j*.265,d=.21+.28*j;
        block(u,y,d,.22,.21,.55,green);
        block(u,y+.112,d,.64+j*.27,.119,.28,j===1?red:teal);
        block(u,y+.035,d+.285,.087,.075,.022,gold);
      }
      bar(p(u,H+.31,.17),p(u,E-.17,1.6),.113,green);
    }
    for(const [h,c] of [[-.27,green],[-.12,red],[.04,teal],[.18,green],[.32,red],[.45,green]])
      block(0,H+h,.136,2*U+.36,.147,.265,c);
    if(south)for(let i=0;i<18;i++){
      const u=U*((i+.5)/9-1);
      for(const k of both)bar(p(u+k*.127,H+.133,.282),p(u,H+.029,.282),.021,gold);
    }
  }
  // The last two atlas rows are shared by the rosettes and the painted
  // crossbeams. The west and east gates have labels above them.
  const flowerUV=[],labels=plaque?[plaque]:[];
  const paint=south?null:await floralAtlas();
  if(south){
    const board=Z+.48;
    box(-1.35,1.35,H-.67,H+.22,board-.19,board,0x302820);
    for(const y of [H-.66,H+.17])box(-1.33,1.33,y,y+.04,board,board+.017,0xc09b58);
    quad([-1.28,H-.61,board+.01],[1.28,H-.61,board+.01],[1.28,H+.16,board+.01],[-1.28,H+.16,board+.01],0xffffff,2);
  }else{
    // Reuse the floral section of the hall atlas on the front and rear
    // cornices and cut a single small rosette for each rafter end.
    const ornament=(s,u,y,d,w,h,span)=>{
      const a=s*(u-w/2),c=s*(u+w/2);
      quad([a,y,s*d],[c,y,s*d],[c,y+h,s*d],[a,y+h,s*d],0xffffff,2);
      const l=plaque&&span===1?.254:.004,r=span-.004,row=plaque||span===1?1:0;
      const t=(row+.01)/2,b=(row+.99)/2;
      flowerUV.push(l,b,r,b,r,t,l,t);
    };
    if(plaque){
      const v=Z+.51;
      box(-.926,.926,H-.61,H+.069,v-.15,v,0x251f1c);
      quad([-.85,H-.55,v+.011],[.85,H-.55,v+.011],[.85,H+.013,v+.011],[-.85,H+.013,v+.011],0xffffff,2);
      for(const k of both)for(let i=0;i<18;i++){
        const u=i*.1-.85;
        bar([u-.043,H-.267+.31*k,v+.01],[u,H-.267+.28*k,v+.01],.019,teal);
        bar([u,H-.267+.28*k,v+.01],[u+.043,H-.267+.31*k,v+.01],.019,gold);
      }
    }
    for(const s of both){
      for(const k of both)for(const u of [.23,.62,.79])
        ornament(s,k*X*u,H-.25,Z+.278,.68,.225,1);
      for(let i=0;i<=32;i++){
        const u=half*(i/16-1),y=E+.76*Math.abs(u/half)**5;
        ornament(s,u,y-.349,depth+.089,.139,.139,.25);
      }
    }
  }
  const lettering=palace?PNG.sync.read(await sharp(palaceLettering()).png().toBuffer()):null;
  if(palace){
    for(let i=1;i<flowerUV.length;i+=2)flowerUV[i]*=.5;
    couplets(b,flowerUV,X,Z);
  }
  templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak:red,rafters:south?40:32,hipWidth:south?2.91:depth*.55},false,half,depth,E+roof);
  if(!south){
    // White plaster ridge caps with raised end tiles. The fascia follows
    // the same eave curve as templeRoof, including the outermost rafters.
    const ridge=half-depth*.55;
    for(const s of both){
      for(let i=0;i<32;i++){
        const edge=j=>{
          const u=half*(j/16-1);
          return [u,E+.76*Math.abs(u/half)**5-.137,s*(depth+.016)];
        };
        bar(edge(i),edge(i+1),.042,0xbeb89f);
      }
      if(palace)for(const k of both)for(let j=0;j<5;j++){
        const t=.56+j*.092,u=s*(ridge+depth*.55*t),v=k*depth*(.5+.5*t);
        const y=E+.76*(u/half)**5*s+(roof-.47*Math.abs(u/half)**5)*(.5-.5*t)**1.53;
        bar([u,y,v],[u,y+.21,v],.144,slate);
        bar([u,y+.17,v],[u+s*.12,y+.31,v+k*.13],.108,slate);
        bar([u,y+.26,v+k*.1],[u+s*.17,y+.24,v+k*.18],.073,slate);
      }
      const peak=E+roof+.19;
      bar([0,peak,0],[s*ridge,peak+.065,0],.148,0xd3c7ae);
      bar([s*(ridge-.34),peak+.09,0],[s*(ridge+.14),peak+.357,0],.123,slate);
      bar([s*(ridge+.14),peak+.357,0],[s*(ridge+.28),peak+.345,0],.091,slate);
    }
  }
  if(!south&&!palace){
    // Tree bases and bank stones follow independent DEM samples in the
    // exterior apron, clear of the stairs and projecting eaves.
    const bank=east?[[-10,5,-3.31],[10,6,3.2],[-6,8,-2.6],[7,8,1.92]]:west?[[ -8,5,1.04],[8,6,-1.53],[-6,7,-.15],[6,7,-1.72]]:
      [[-9,6,-2.9],[9,6,.97],[-6,8,-2.94],[6,8,.18]];
    for(const [i,[u,v,y]] of bank.entries()){
      const scale=i===0?1.26:i===1?(west?1.18:.72):.64;
      const tree=(west||i%2===0)?addKoreanPine:addZelkovaTree;
      tree(b,{x:u,z:v,y:y-.23,detail:'medium',scale,seed:1779+19*i});
      coll.push([u-.19,u+.19,v-.19,v+.19,y+scale*3]);
      for(let j=0;j<7;j++){
        const t=j*2.4;
        addBlob(b,{x:u+Math.cos(t)*1.37,y:y-.32,z:v+Math.sin(t)*.87,
          rx:.78,ry:.65+rand()*.44,rz:.72,hex:j%3?granite():0x68764b,sub:0,seed:754+i*7+j});
      }
    }
  }
  function palaceLight(y,v,lamp,painted){
    if(painted)return .64;
    if(y<=threshold+.01)return v>3.54?.31+.046*Math.cos((v-3.55)*Math.PI/.45):.32;
    return .29+.55*lamp;
  }
  function finish(doc){
    const [body,roof,sign]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
    const mat=body.getMaterial();
    const ramp=new PNG({width:128,height:4});
    const tones=[[255,225,181],[253,104,48],[69,221,192],[158,181,201]];
    for(const [j,rgb] of tones.entries())for(let i=0;i<128;i++){
      ramp.data.set([...rgb.map(c=>Math.round(c*(i/127)**.455)),255],4*(j*128+i));
    }
    mat.getEmissiveTexture().setImage(PNG.sync.write(ramp));
    mat.setEmissiveFactor([.76,.72,.68]);
    const wash=body.getAttribute('TEXCOORD_0'),pos=body.getAttribute('POSITION'),color=body.getAttribute('COLOR_0');
    for(let i=0;i<pos.getCount();i++){
      const [u,y,v]=pos.getElement(i,[]),[r,g,b]=color.getElement(i,[]);
      const lamp=Math.cos((Math.abs(u)-2.84)*Math.PI/6)**4;
      const woods=!palace&&!south&&Math.abs(u)>3.6&&v>D+.2;
      const tread=!palace&&!south&&v>D&&Math.abs(u)<R+.29&&y<=threshold;
      const portal=!palace&&!south&&Math.abs(u)<outer+.11&&Math.abs(v)>=D-.02&&y>threshold;
      const painted=y>F+(palace?-.25:.91)&&(!east||Math.abs(u)<6);
      const band=palace&&r>g*2?1:painted?(r>g*2?1:g>r*1.5?2:y>E?3:0):0;
      const gain=palace?palaceLight(y,v,lamp,painted):east&&v>D+.2&&u>R&&u<7.2?.19:woods?.034:tread?.29+.079*Math.cos((v-D-.29)*Math.PI/.42):
        portal?.58:painted?.68:y>F?.22:Math.abs(u)<(south?1.68:R-.02)?(south?.31:.26+.18*Math.cos(v*4)**2):
        (.23+.43*lamp)*(.4+.6*Math.max(0,1-Math.abs(y-3.5)/7));
      wash.setElement(i,[Math.min(.99,Math.max(.009,gain*Math.max(r,g,b))),(band+.5)/4]);
    }
    roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.16,.16,.19]);
    sign.getMaterial().setEmissiveFactor([.56,.47,.37]);
    if(!south){
      const tex=sign.getMaterial().getBaseColorTexture(),img=PNG.sync.read(tex.getImage());
      img.data.set(paint,labels.length*128*512*4);
      if(plaque)for(let i=0;i<512*128*4;i+=4){
        const value=img.data[i];
        if(value>70){img.data[i+1]=value;img.data[i+2]=Math.round(value*.91);}
      }
      if(plaque){
        // Keep the label at the top and share the bottom row between
        // the rafter rosette and three repeats of the beam decoration.
        PNG.bitblt(img,img,128,256,384,128,128,128);
        img.height=256;
        img.data=img.data.subarray(0,512*256*4);
        const uv=sign.getAttribute('TEXCOORD_0');
        for(const i of [0,1])uv.setElement(i,[i,.5]);
      }
      if(palace){
        PNG.bitblt(img,lettering,0,128,512,128,0,128);
        const uv=sign.getAttribute('TEXCOORD_0');
        for(const i of [0,1])uv.setElement(i,[i,.25]);
      }
      tex.setImage(PNG.sync.write(lettering||img));
      sign.getMaterial().setEmissiveFactor([.4,.38,.31]);
    }
  }
  const stats=await writeTemple({id,b,uv,F,labels,flowerUV,finishGeometry:finish});
  console.log(id,stats.triangles,stats.bytes,stats.maxY);
  register({id,name,title,angle,x,z,dem,L,west,south,east,palace,stats,coll,plat});
}

function register({id,name,title,angle,x,z,dem,L,west,south,east,palace,stats,coll,plat}){
  const read=key=>JSON.parse(fs.readFileSync('public/'+key+'.json'));
  const world=read('data/world-static'),catalog=read('data/landmarks-meta'),trees=read('data/landmark-tree-clear');
  const o=read('chunks/manifest').origin,lat=+(o.lat-z/o.kz).toFixed(7),lon=+(o.lon+x/o.kx).toFixed(7);
  const upsert=(a,v)=>{const i=a.findIndex(t=>t.id===id);if(i<0)a.push(v);else a[i]=v;};
  const glb='models/heroes/'+id+'.glb',h=+stats.maxY.toFixed(2);
  upsert(world.heroLandmarks,{id,name,gu:'경기 광주시',lat,lon,h,exclusionRadius:13,kr:1,est:1});
  world.landmarkDemY[id]=dem;
  upsert(catalog.meta,{id,r:22,far:false,near:620,pre:240,ev:370,approxDims:true,approxFacade:true,emissiveNight:1.18,glb,ry:angle,coll,plat,walkSlope:true,yOff:0});
  const comment='지방 랜드마크 '+name;
  const circle=[lat,lon,south?18:L+2,comment],j=trees.circles.findIndex(c=>c[3]===comment);
  if(j<0)trees.circles.push(circle);else trees.circles[j]=circle;
  if(!read('i18n/en')[name]){
    const file='public/i18n/en.json';
    fs.writeFileSync(file,fs.readFileSync(file,'utf8').trimEnd().slice(0,-1).trimEnd()+',\n  '+JSON.stringify(name)+': '+JSON.stringify(title)+'\n}\n');
  }
  for(const [key,data] of [['world-static',world],['landmark-tree-clear',trees]])fs.writeFileSync('public/data/'+key+'.json',JSON.stringify(data,null,2)+'\n');
  fs.writeFileSync('public/data/landmarks-meta.json',JSON.stringify(catalog,(_,v)=>Object.is(v,-0)?'__NEG_ZERO__':v).replaceAll('"__NEG_ZERO__"','-0'));
  fs.writeFileSync('contributions/assets/'+id+'.json',JSON.stringify({id,kind:'landmark',name:title+' ('+name+')',files:[glb],
    license:'CC-BY-SA-4.0',attribution:'KO-OP (yj-yu/koreaworld-rpg)',author:'yj-yu',ownWork:true,noBrands:true,aiAssisted:true,origin:[lon,lat],
    notes:palace?'Original geometry and painting by scripts/gen-jihwamun.mjs and scripts/lib/hannamru.mjs. OSM contributors (ODbL) way 872196108. Commons 한남루_(2).jpg and 남한산성행궁.jpg. Height, proportions, illumination and approach steps estimated.':
      south?'Original geometry and textures by scripts/gen-jihwamun.mjs. OSM contributors (ODbL) footprint, https://ko.wikipedia.org/wiki/남한산성 and Commons Namhansanseong_South.jpg for proportions. Arch 3.35 by 4.75 by 8.6 m. Estimated wall, roof, lights and DEM access steps.':
      east?'Original mesh by scripts/gen-jihwamun.mjs. OSM contributors (ODbL) way 872191484. https://ko.wikipedia.org/wiki/남한산성 and Commons Namhansanseong_east.jpg and Namhansanseong_eastgate.jpg. Opening 3.1 by 4 m. Estimated gatehouse, wall, steps and lighting.':
      'Original mesh from scripts/gen-jihwamun.mjs. OSM contributors (ODbL), https://ko.wikipedia.org/wiki/남한산성 and Commons 남한산성_'+(west?'서문':'북문')+'_(2).jpg. Estimated wall, gatehouse, approach stairs, lighting and '+(west?'passage length.':'opening dimensions.')},null,2)+'\n');
}

function floralAtlas(){
  const petals=Array.from({length:12},(_,i)=>
    '<ellipse transform="rotate('+30*i+')" cy="-31" rx="10" ry="20" fill="#d87b5b" stroke="#edd8a1" stroke-width="2"/>').join('');
  const svg='<svg xmlns="http://www.w3.org/2000/svg" width="512" height="256">'+
    '<rect width="512" height="256" fill="#205648"/>'+
    '<g transform="translate(64 64)"><circle r="58" fill="#213e47"/>'+petals+
    '<circle r="17" fill="#ebb55c"/><circle r="9" fill="#832f24"/></g>'+
    '<rect y="134" width="512" height="116" fill="#327a73" stroke="#e1ac5d" stroke-width="9"/>'+
    [0,1,2,3].map(i=>'<g transform="translate('+(i*128+64)+' 192)"><path d="M-64 0L0 -51L64 0L0 51Z" fill="#203f52" stroke="#91b795" stroke-width="5"/><g transform="scale(.77)">'+petals+
    '<circle r="14" fill="#ebc77b"/></g></g>').join('')+'</svg>';
  return sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
}
