// Outer palace gate at Namhansanseong. Local +Z faces the lower court.
// The two wings follow separate footprints, with stepped north foundations.
import sharp from 'sharp';
import {PNG} from 'pngjs';
import {addBox,addQuad,addStrut,addEntasisPillar,createHeritageBuilder,mulberry32} from './lib/heritage-park-kit.mjs';
import {writeTemple} from './lib/sansa-halls.mjs';
import {register} from './lib/namhansanseong.mjs';

const id='gwangju-oesammun',angle=1.38,F=1.02,red=0x85392c,green=0x215d48,blue=0x287571,oak=0x643225;
const both=[-1,1],slate=0x484950,b=createHeritageBuilder({waterOpts:{rough:.84,metal:.01}});
const coll=[],plat=[],uv=[],flowerUV=[],rand=mulberry32(893880483);
const box=(...args)=>addBox(b,...args),bar=(...args)=>addStrut(b,...args),quad=(...args)=>addQuad(b,...args);
function face(a,c,y,h,v,l,t,r,d){
  if(quad([a,y,v],[c,y,v],[c,h,v],[a,h,v],0xffffff,2))flowerUV.push(l,d,r,d,r,t,l,t);
}
const round=n=>+n.toFixed(5);
function floor(a,c,y){
  const w=4.47;
  const pts=[[-w,a],[w,a],[w,c],[-w,c]].map(([u,v])=>[
    round(u*Math.cos(angle)+v*Math.sin(angle)),round(v*Math.cos(angle)-u*Math.sin(angle))]);
  plat.push({pts,slope:[round(y),0,0]});
  coll.push([-w,w,round(a),round(c),round(y)]);
  for(let i=0;i<3;i++){
    const start=-w+i*2.98;
    box(start,start+2.98,y-1.86,y-.018,a,c,0x756f63);
    for(let j=0;j<3;j++){
      const u=start+2.98*j/3;
      box(u+.006,u+.988,y-.163,y,a,c,rand()>.45?0xbbb2a2:0xada69b);
    }
  }
}
floor(-3.45,3.55,F);
for(let i=0;i<10;i++)floor(3.55+i*.42,3.97+i*.42,F-.17*(i+1));
for(let i=0;i<4;i++)floor(-3.87-i*.42,-3.45-i*.42,F-.17*(i+1));

function roof(a,c,depth,eave,rise,gate=false){
  const mid=(a+c)/2,half=(c-a)/2,n=Math.round((c-a)/.29);
  const lift=x=>(gate?.41:.16)*((x-mid)/half)**6;
  for(const s of both){
    const point=(x,j,h=0)=>[x,eave+lift(x)+rise*(1-j/6)**1.5+h,s*depth*j/6];
    for(let j=0;j<6;j++)for(let i=0;i<12;i++){
      const x=a+(c-a)*i/12,u=x+half/6;
      const q=[point(x,j),point(u,j),point(u,j+1),point(x,j+1)];
      if(quad(...q,0xffffff,1))for(const [p,,v] of q)uv.push(p/2.16,v/2.16);
    }
    for(let i=0;i<=n;i++){
      const x=a+(c-a)*i/n,y=eave+lift(x),v=s*depth;
      bar([x,y-.25,v],[x,eave-.19,v*.57],.084,green);
      face(x-.075,x+.075,y-.328,y-.175,v+s*.011,.505,.505,.745,.745);
      const stride=gate?1:2;
    for(let j=0;j<6;j+=stride)for(const k of both){
        const u=x+.084*k,end=j+stride;
        quad(point(x,j,.077),point(u,j),point(u,end),point(x,end,.077),k>0?0x555862:0x383d45);
      }
    }
    for(let i=0;i<12;i++){
      const x=a+half*i/6,u=x+half/6;
      quad(point(x,6),point(u,6),point(u,6,-.18),point(x,6,-.18),slate);
      quad(point(x,6,-.18),point(u,6,-.18),[u,eave-.17,s*depth*.58],[x,eave-.17,s*depth*.58],0x51402c);
    }
    for(const x of [a,c])for(let j=0;j<6;j++){
      const p=point(x,j),q=point(x,j+1);
      quad(p,q,[x,eave-.18,q[2]],[x,eave-.18,p[2]],oak);
      bar(p,q,.115,slate);
    }
  }
  for(let i=0;i<12;i++){
    const x=a+half*i/6,u=x+half/6;
    bar([x,eave+rise+lift(x)+.093,0],[u,eave+rise+lift(u)+.093,0],gate?.164:.119,gate?0xd6cfb8:slate);
  }
}
function wing(a,c,y,depth,n){
  const z=depth-.84;
  const back=-depth-.16;
  box(a,c,-1.84,y,back,3.5,0x534c42);
  // Broad capstones are visible from the stair and at the changes of grade.
  for(let i=0;i<n*2;i++){
    const u=a+(c-a)*i/(2*n),v=a+(c-a)*(i+1)/(2*n);
    box(u+.006,v-.006,y,y+.044,z,3.56,i%3?0xa19786:0xb6aa99);
  }
  // Offset bed joints and rough projecting faces on the retaining wall.
  for(const s of both){
    const wall=s>0?3.5:back;
    for(let j=0;j<(s>0?7:3);j++){
      const bed=u=>y-.43*j+(j===0?0:.054*Math.sin(2*u+j));
      const foot=u=>y-.43*(j+1)+.054*Math.sin(2*u+j+1);
      for(let x=a;x<c-.055;){
        const u=Math.min(c,x+.46+rand()*.91),t=wall+s*(.052+rand()*.096);
        if(foot(x)<-1.86){x=u;continue;}
        const stone=[0x827865,0xaea696,0x968e7b,0x9d9383,0x7a766e][Math.floor(rand()*5)];
        const p=[[x,foot(x),wall],[u,foot(u),wall],[u,bed(u),wall],[x,bed(x),wall]];
        const q=p.map(([x,h],i)=>[x+(i===0||i===3?1:-1)*Math.min((u-p[0][0])*.21,.021+.086*rand()),h+(i<2?1:-1)*(.018+rand()*.063),t]);
        quad(...q,stone);
        for(let k=0;k<4;k++)quad(p[k],q[k],q[(k+1)%4],p[(k+1)%4],k===0?0x5b5346:stone);
        x=u;
      }
    }
    box(a,c,y-.079,y+.015,wall,wall+s*.169,0xbab09c);
  }

  box(a,c,y,y+1.34,-z,z,0xe5dbc6);
  box(a,c,y+1.34,y+2.49,-z,z,red);
  coll.push([a,c,back,3.56,y+3.68]);
  for(const s of both){
    for(let i=0;i<n;i++){
      const x=a+(c-a)*i/n,u=a+(c-a)*(i+1)/n,m=(x+u)/2;
      face(x,u,y,y+1.34,s*(z+.009),0,0,1,.5);
      box(x,x+.119,y+1.31,y+2.58,s*z,s*(z+.116),oak);
      box(m-.524,m+.524,y+1.48,y+2.32,s*z,s*(z+.076),oak);
      for(const k of both){
        const l=m+(k===1?.014:-.47);
        face(l,l+.456,y+1.53,y+2.27,s*(z+.082),.004,.505,.494,.997);
      }
    }
    for(const h of [1.32,2.31,2.45])box(a,c,y+h,y+h+.088,s*z,s*(z+.139),oak);
  }
  roof(a,c,depth,y+2.89,1.12);
}
// Keep all seven bays clear of the adjoining roof at the south end.
// The 3.5 m building in cell (35,19) reaches local u = -19.87 m.
wing(-19.6,-4.47,F,3.05,7);
wing(4.47,13.89,F+.22,2.62,4);
wing(13.89,20.97,F+1.12,2.62,3);
wing(20.97,28.51,F+2.82,2.62,3);

// Folded side leaves and the two central studded doors.
const posts=[-4.31,-1.52,1.52,4.31],H=F+3.4;
for(const x of posts)for(const z of [-2.35,2.35]){
  box(x-.254,x+.254,F,F+.19,z-.254,z+.254,0xb7af9f);
  addEntasisPillar(b,x,z,F+.19,H,.194,.22,.178,red,14);
  coll.push([x-.209,x+.209,z-.209,z+.209,H]);
  for(let j=0;j<4;j++){
    const y=H-.18+j*.209,v=z+Math.sign(z)*(.21+j*.28);
    box(x-.12,x+.12,y,y+.18,v-.265,v+.265,green);
    box(x-.37-j*.16,x+.37+j*.16,y+.081,y+.175,v-.138,v+.138,j===2?red:blue);
  }
}
for(const s of both){
  box(s*4.23,s*4.47,F,H,-2.49,2.49,red);
  for(let i=0;i<10;i++){
    const x=i*.152;
    box(s*x,s*(x+.149),F+.012,H-.15,-.081,.081,i%2?0x743127:0x7d3527);
  }
  for(let i=0;i<12;i++)box(s*4.065,s*4.22,F+.015,H-.15,-.24+.2*i,-.043+.2*i,oak);
  for(const h of [.45,1.31,2.2,2.89]){
    box(0,s*1.52,F+h,F+h+.11,-.16,-.081,oak);
    for(let i=0;i<11;i++){
      const x=s*(.067+i*.137);
      box(x-.032,x+.032,F+h,F+h+.063,.081,.126,0x30261e);
    }
  }
  for(let j=0;j<16;j++){
    const point=i=>[s*.217+.126*Math.sin(i*Math.PI/8),F+1.55+.126*Math.cos(i*Math.PI/8),.169];
    bar(point(j),point(j+1),.029,0x29241e);
  }
  box(s*.161,s*.273,F+1.63,F+1.74,.081,.207,0x3b3023);
  // Two open slatted stands just outside the stone stair.
  const x=s*4.93,y=F+(s>0?.22:0),z=2.89;
  for(const k of both)for(let j=0;j<6;j++){
    const d=j*.118-.295;
    box(x+d-.039,x+d+.039,y,y+.56,z+k*.32-.035,z+k*.32+.035,0x886137);
    box(x+k*.32-.035,x+k*.32+.035,y,y+.56,z+d-.039,z+d+.039,0x93693a);
  }
  for(const h of [.12,.45])for(const k of both){
    box(x-.38,x+.38,y+h,y+h+.063,z+k*.36-.016,z+k*.36+.016,0x453526);
    box(x+k*.36-.016,x+k*.36+.016,y+h,y+h+.063,z-.38,z+.38,0x453526);
  }

  for(let i=0;i<6;i++)box(-4.48,4.48,H-.17+.14*i,H-.03+.14*i,s*2.35,s*2.58,[red,green,blue][i%3]);
  for(let i=0;i<22;i++)face(-4.4+.4*i,-4+.4*i,H-.025,H+.22,s*2.59,.502,.504,.748,.748);
}
for(const x of posts)box(x-.11,x+.11,H-.124,H+.051,-2.32,2.32,oak,0,{bottom:true});
for(let i=-3;i<=3;i++){
  const z=i*.64;
  box(-4.23,4.23,H-.067,H+.058,z-.068,z+.068,0x4c2d27,0,{bottom:true});
  for(const s of both){
    const x=s*3;
    box(x-.21,x+.21,H-.136,H-.066,z-.165,z+.165,green,0,{bottom:true});
  }
}
box(-4.46,4.46,H+.05,H+.25,-2.36,2.36,oak,0,{bottom:true});
coll.push([-1.52,1.52,-.16,.13,H],[-4.46,4.46,-2.42,2.42,H+1,angle,H-.2]);
roof(-5.61,5.61,4.15,H+1,1.59,true);

async function paint(){
  let stones='';
  for(let j=0;j<7;j++)for(let i=-1;i<=13;i++){
    const x=i*40+(j%2)*20+rand()*7,y=16+36.5*j+rand()*6;
    const points=Array.from({length:8},(_,k)=>{
      const t=k*Math.PI/4,r=12+rand()*9;
      return [x+Math.cos(t)*r,y+Math.sin(t)*r*.87].join(',');
    }).join(' ');
    stones+='<polygon points="'+points+'" fill="'+['#a49582','#b5a58a','#b4a99b','#c1ad94'][Math.floor(rand()*4)]+'"/>';
  }
  const petals=Array.from({length:10},(_,i)=>'<ellipse transform="rotate('+36*i+')" cy="-30" rx="12" ry="19" fill="#cd7156" stroke="#ffe0ba" stroke-width="3"/>').join('');
  return sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'+
    '<rect width="512" height="256" fill="#e7dfcd"/>'+stones+'<rect y="256" width="512" height="256" fill="#194935"/>'+
    '<defs><pattern id="frame" width="38" height="22" patternUnits="userSpaceOnUse"><rect x="4" y="3" width="30" height="16" fill="#293333"/></pattern></defs>'+
    '<rect x="11" y="269" width="233" height="230" fill="url(#frame)"/><g transform="translate(320 320)">'+petals+'<circle r="13" fill="#f9c476"/></g></svg>')).png().toBuffer();
}
const texture=await paint();
function finish(doc){
  const [body,tiles,trim]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
  trim.getMaterial().getBaseColorTexture().setImage(texture);
  trim.getMaterial().setEmissiveFactor([.29,.24,.17]);
  tiles.getMaterial().setEmissiveTexture(tiles.getMaterial().getBaseColorTexture()).setEmissiveFactor([.16,.16,.21]);
  const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
  const ramp=new PNG({width:128,height:4});
  for(const [j,values] of [[255,218,166],[250,116,67],[73,224,195],[162,180,204]].entries())
    for(let i=0;i<128;i++)ramp.data.set([...values.map(c=>Math.round(c*(i/127)**.455)),255],4*(128*j+i));
  body.getMaterial().getEmissiveTexture().setImage(PNG.sync.write(ramp));
  body.getMaterial().setEmissiveFactor([.76,.72,.68]);
  for(let i=0;i<pos.getCount();i++){
    const [x,y,z]=pos.getElement(i,[]),[r,g,k]=color.getElement(i,[]);
    const gate=Math.abs(x)<4.48;
    const gain=gate&&y<=F?.33+.05*Math.cos((z-3.55)*Math.PI/.42):
      y>H+1?.17:gate?.59:.19+.27*Math.cos(x*.47)**4;
    wash.setElement(i,[gain*Math.max(r,g,k),((r>g*2?1:g>r*1.5?2:y>H+1?3:0)+.5)/4]);
  }
}
const stats=await writeTemple({id,b,uv,F,labels:[],flowerUV,finishGeometry:finish});
console.log(id,stats.triangles,stats.bytes,stats.maxY);
register({id,name:'남한산성 행궁 외삼문과 행각',title:'Outer Gate and Galleries, Namhansanseong Temporary Palace',
  x:17996.91,z:9724.79,angle,dem:352.66,L:24,r:32,exclusionRadius:19,coll,plat,stats,
  notes:'Original geometry and textures by scripts/gen-oesammun.mjs. OSM contributors (ODbL) ways 893880482, 893880483 and 893880484. Commons Korea_Namhansanseong_Fortress_03_(14143317345).jpg and 04_(13956678708).jpg. Estimated heights, doors, lighting and steps.'});
