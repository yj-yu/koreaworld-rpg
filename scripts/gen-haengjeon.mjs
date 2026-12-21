// Namhansanseong Temporary Palace. Local +Z points down the slope.
// See audit/regional-landmarks/namhansanseong-halls.md for the two surveys.
import sharp from 'sharp';
import {PNG} from 'pngjs';
import {createHeritageBuilder,addBox,addQuad,addStrut,addEntasisPillar} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';
import {register} from './lib/namhansanseong.mjs';

const halls=[
  {id:'gwangju-naehaengjeon',name:'남한산성 행궁 내행전',title:'Naehaengjeon Inner Hall, Namhansanseong',
    x:17934.98,z:9713.4,dem:358.65,angle:1.33,half:9.98,depth:7.1,way:873374982,
    F:1.08,steps:7,drop:.18,posts:[-8,-4.6,-1.65,1.65,4.6,8]},
  {id:'gwangju-oehaengjeon',name:'남한산성 행궁 외행전',title:'Oehaengjeon Outer Hall, Namhansanseong',
    x:17963.84,z:9720.63,dem:357.02,angle:1.423,half:10.13,depth:7.38,way:872196111,
    F:.96,steps:15,drop:.19,posts:[-8.17,-6.29,-3.98,-1.42,1.42,3.98,6.29,8.17]}
];
for(const hall of halls)await build(hall);

async function build({id,name,title,x,z,dem,angle,half,depth,way,F,steps,drop,posts}){
  const inner=posts.length===6,X=posts.at(-1),Z=depth-2.07,H=F+(inner?3.52:3.41),E=H+.96;
  const L=10.6,both=[-1,1],red=0x84372b,oak=0x603327,green=0x215b49,blue=0x347d79,slate=0x454650;
  const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),coll=[],plat=[],uv=[],flowerUV=[];
  const box=(...a)=>addBox(b,...a),bar=(...a)=>addStrut(b,...a),quad=(...a)=>addQuad(b,...a);
  const tile=(a,c,d,e,side)=>{
    if(quad(a,c,d,e,0xffffff,1))for(const [u,,v] of [a,c,d,e])uv.push(...(side?[v/2.1,u/2.1]:[u/2.1,v/2.1]));
  };
  // One painted atlas for paper lattice, beam ends, inscriptions and screen.
  function panel(a,c,d,e,l,t,r,h){
    if(quad(a,c,d,e,0xffffff,2))flowerUV.push(l,h,r,h,r,t,l,t);
  }
  function face(a,c,y,h,v,...tex){
    panel([a,y,v],[c,y,v],[c,h,v],[a,h,v],...tex);
  }
  const round=n=>+n.toFixed(5),lip=6.65;
  function surface(w,a,d,y){
    const pts=[[-w,a],[w,a],[w,d],[-w,d]].map(([u,v])=>[
      round(u*Math.cos(angle)+v*Math.sin(angle)),round(v*Math.cos(angle)-u*Math.sin(angle))]);
    plat.push({pts,slope:[round(y),0,0]});
    coll.push([-w,w,round(a),round(d),round(y)]);
  }
  // Deep footing on the downhill corner. The apron and boards meet at
  // one flush threshold. Split the foundation into staggered courses.
  surface(L,-6.4,lip,F);
  const base=inner?-1.54:-3.5;
  box(-L,L,base,F-.04,-6.4,lip,0x716d63);
  for(let j=0;F-j*.41>base;j++){
    const y=F-j*.41;
    for(let i=0;i<10;i++){
      const u=-L+2.4*i-(j%2)*1.2,r=Math.min(L,u+2.4);
      if(r<=-L||u>=L)continue;
      box(Math.max(-L,u)+.007,r-.007,y-.402,y,lip-.13,lip+.025,(i+j)%3?0xbeb5a6:0xaaa396);
    }
  }
  box(-L,L,F-.045,F,-6.4,lip-.13,0xc3b8a4);
  for(let i=0;i<steps;i++){
    const v=lip+i*.4,y=F-(i+1)*drop;
    surface(1.98,v,v+.4,y);
    box(-1.98,1.98,y-2,y,v,v+.4,i%2?0xb7ad9b:0xc3bbab);
    for(const s of both){
      box(s*1.98,s*2.29,y-2,y+.084,v,v+.4,0xa89f90);
      coll.push([s<0?-2.29:1.98,s<0?-1.98:2.29,round(v),round(v+.4),round(y+.084)]);
    }
  }
  // Wide boards in the central hall and a closed wall at its far end.
  const opening=posts.at(-1-(inner?1:2));
  for(let i=0;i<32;i++){
    const u=opening*(i/16-1);
    box(u,u+opening/16-.009,F,F+.012,-Z,Z+.17,[0x885233,0x976444,0x9c6a48][i%3]);
  }
  box(-X,X,H,H+.22,-Z,Z,oak,0,{bottom:true});
  coll.push([-X,X,-Z,Z,H+.34,angle,H-.35],[-X,X,-Z-.17,-Z+.17,H]);
  for(const s of both){
    coll.push([s<0?-X:opening,s<0?-opening:X,-Z,Z,H]);
    box(s*opening,s*X,F,H,-Z,Z,0x5c3528);
    for(let i=0;i<4;i++){
      const v=Z*(i/2-1);
      box(s*X,s*(X+.05),F+.51,H-.51,v+.13,v+Z/2-.13,green);
      for(let j=0;j<3;j++){
        const a=v+.18+j*(Z/2-.36)/3,c=a+(Z/2-.36)/3-.036,u=s*(X+.061);
        panel([u,F+.85,a],[u,F+.85,c],[u,H-.62,c],[u,H-.62,a],0,0,.25,.5);
      }
    }
    for(const v of [-Z/2,0,Z/2])addEntasisPillar(b,s*X,v,F,H,.207,.217,.188,red,12);
    for(let i=0;i<posts.length-1;i++){
      const a=posts[i],c=posts[i+1],v=s*Z;
      if(s>0&&a>=-opening&&c<=opening)continue;
      box(a,c,F,H,v-.081,v+.081,red);
      const count=inner?5:4;
      for(let j=0;j<count;j++){
        const w=(c-a-.34)/count,u=a+.17+j*w;
        box(u,u+w-.019,F+.54,H-.45,v+s*.081,v+s*.142,green);
        face(u+.043,u+w-.062,F+.96,H-.53,v+s*.15,inner?.25:0,0,inner?.5:.25,.5);
        box(u+.039,u+w-.052,F+.17,F+.45,v+s*.081,v+s*.1,blue);
      }
    }
    for(const u of posts){
      box(u-.265,u+.265,F,F+.19,s*Z-.265,s*Z+.265,0xb6ad99);
      addEntasisPillar(b,u,s*Z,F+.19,H,.212,.229,.186,red,16);
      coll.push([u-.23,u+.23,s*Z-.23,s*Z+.23,H]);
      for(let j=0;j<4;j++){
        const y=H-.29+j*.234,d=Z+.18+j*.217;
        box(u-.109,u+.109,y,y+.186,s*(d-.27),s*(d+.25),green);
        box(u-.34-j*.105,u+.34+j*.105,y+.092,y+.182,s*(d-.12),s*(d+.13),j%2?blue:red);
        face(u-.095,u+.095,y,y+.18,s*(d+.257),.75,.25,1,.5);
      }
      bar([u,H+.33,s*Z],[u,E-.25,s*(depth-.28)],.126,green);
    }
    for(const [y,color] of [[-.38,red],[-.25,blue],[-.12,green],[.01,red],[.14,green],[.27,blue],[.4,red]])
      box(-X-.21,X+.21,H+y,H+y+.13,s*Z,s*(Z+.19),color);
    for(let i=0;i<40;i++){
      const u=X*(i/20-1);
      face(u,u+X/20,H-.225,H+.028,s*(Z+.202),.75,.25,1,.5);
    }
    box(s*opening-.076,s*opening+.076,F,H,-Z,Z,red);
  }
  for(const u of posts){
    box(u-.15,u+.15,H-.22,H,-Z,Z,red,0,{bottom:true});
    for(const v of [-2.65,0,2.65])box(u-.24,u+.24,H-.31,H-.22,v-.21,v+.21,green,0,{bottom:true});
  }
  for(let i=-3;i<=3;i++)box(-X,X,H-.13,H,i*1.5-.06,i*1.5+.06,oak,0,{bottom:true});
  // Brass fittings and rebated frames on the timber shutters.
  for(const s of both){
    for(let i=0;i<posts.length-1;i++){
      const u=posts[i],end=posts[i+1];
      if(s===1&&u>=-opening&&end<=opening)continue;
      const count=inner?5:4,w=(end-u-.34)/count;
      for(let j=0;j<count;j++){
        const x=u+.17+w*j,v=s*(Z+.161);
        for(const h of [.65,.87]){
          box(x+.036,x+w-.053,F+h,F+h+.03,v,v+s*.023,0x3d735e);
        }
        const a=x+(j%2?.048:w-.099);
        box(a,a+.04,F+.715,F+.837,v,v+s*.035,0x332923);
      }
    }
    // Stepped stone blocks on the exposed end returns.
    for(let j=0;F-j*.41>base;j++){
      for(let i=0;i<7;i++){
        const a=-6.4+i*1.97,y=F-j*.41;
        box(s*L,s*(L+.029),y-.399,y,a,Math.min(a+1.953,lip),j%3?0xb5ad9e:0x9f998f);
      }
    }
    for(let i=0;i<steps;i++){
      const a=lip+.4*i,y=F-(i+1)*drop;
      for(let j=0;j<4;j++){
        const h=y-j*.4;
        box(s*2.29,s*2.306,h-.39,h,a+.006,a+.395,j%2?0x9a9182:0xb6ac9d);
      }
    }
  }
  // Door panels face into the hall as well. The front three bays stay open.
  for(const s of both){
    const u=s*(opening-.082);
    for(let j=0;j<8;j++){
      const a=-Z+.16+j*(2*Z-.32)/8,c=a+(2*Z-.32)/8-.056;
      panel([u,F+.41,a],[u,F+.41,c],[u,H-.51,c],[u,H-.51,a],.25,0,.5,.5);
      bar([u,F+.25,a],[u,H-.38,a],.045,green);
    }
    for(const v of [-Z+.23,0,Z-.26]){
      box(s*opening,s*(opening-.135),F+.2,H,v-.135,v+.135,red);
    }
    for(let j=0;j<4;j++){
      const a=1.68+j*(opening-1.82)/4,c=a+(opening-1.82)/4-.032;
      box(s*a,s*c,F+.06,H-.4,-Z+.09,-Z+.135,green);
      face(s*(a+.035),s*(c-.035),F+.51,H-.53,-Z+.143,.25,0,.5,.5);
    }
    // Leaf folded back at the front reveal, with a circular iron pull.
    for(const x of [s*(opening-.37),s*(posts[posts.length>>1]-.49)]){
      const v=Z-.39;
      box(x-.25,x+.25,F+.045,H-.41,v-.095,v,green);
      face(x-.208,x+.208,F+.63,H-.47,v+.008,.25,0,.5,.5);
      const ring=i=>[x+.157*s+.051*Math.cos(i*Math.PI/6),F+1.35+.051*Math.sin(i*Math.PI/6),v+.029];
      for(let i=0;i<12;i++)bar(ring(i),ring(i+1),.014,0x312820);
      coll.push([x-.25,x+.25,v-.095,v,H-.41]);
    }
    // A strip of vent brickwork below the sill.
    for(let i=0;i<31;i++){
      const x=s*(.12+i*.26);
      for(let j=0;j<2;j++){
        const a=x+s*j*.13,t=Z+.18,y=F+.026+j*.082;
        quad([a,y,t],[a+s*.237,y,t],[a+s*.237,y+.063,t],[a,y+.063,t],0x524d43);
      }
    }
  }
  for(let i=0;i<6;i++){
    const u=(i-3)*.56,v=-Z+.39+(i%2)*.085,d=-Z+.39+((i+1)%2)*.085;
    panel([u,F+.14,v],[u+.56,F+.14,d],[u+.56,H-.47,d],[u,H-.47,v],
      inner?i/6:0,inner?.503:0,inner?(i+1)/6:.25,inner?.997:.5);
    bar([u,F+.13,v],[u,H-.46,v],.024,oak);
    bar([u,F+.135,v],[u+.56,F+.135,d],.042,oak);
    bar([u,H-.46,v],[u+.56,H-.46,d],.042,oak);
  }
  box(-1.73,1.73,F,F+.11,-Z,-Z+.57,oak);
  coll.push([-1.73,1.73,-Z,-Z+.57,H]);
  if(!inner){
    for(const [i,x] of posts.slice(1,-1).entries()){
      const v=Z+.245;
      box(x-.135,x+.135,H-1.55,H-.23,v-.041,v,0x44291c);
      face(x-.125,x+.125,H-1.54,H-.24,v+.01,.507+i*21/512,.003,.543+i*21/512,.497);
    }
  }
  // Painted underside of the cross beams and bracket groups at each return.
  for(const s of both){
    for(let j=0;j<=4;j++){
      const v=Z*(j/2-1);
      for(let k=0;k<3;k++){
        const a=X+.264*k,y=H-.18+.22*k;
        box(s*a,s*(a+.48),y,y+.17,v-.12,v+.12,green);
        box(s*(a+.23),s*(a+.42),y+.1,y+.223,v-.42,v+.42,k===1?red:blue);
      }
    }
    for(let j=0;j<5;j++){
      const a=-Z+j*2*Z/5,c=a+2*Z/5;
      box(s*X,s*(X+.218),H-.24,H+.36,a,c,green);
    }
  }
  for(const x of posts.slice(1,-1)){
    for(let i=-3;i<=3;i++){
      const v=i*1.5;
      box(x-.21,x+.21,H-.318,H-.233,v-.33,v+.33,green,0,{bottom:true});
      panel([x-.18,H-.326,v-.18],[x+.18,H-.326,v-.18],[x+.18,H-.326,v+.18],[x-.18,H-.326,v+.18],.75,.25,1,.5);
    }
  }
  templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak,rafters:56,hipWidth:3.22},false,half,depth,E+2.65);
  for(const s of both){
    for(let i=0;i<=56;i++){
      const u=half*(i/28-1),v=s*(depth+.089),y=E+.76*Math.abs(u/half)**5-.28;
      face(u-.073,u+.073,y-.073,y+.073,v,.75,.25,1,.5);
    }
    // Raised tile rolls stop at the hip instead of passing through it.
    // Sample the same curved roof used by templeRoof, with a light crown.
    for(let i=-31;i<=31;i++){
      const x=i*half/32,f=Math.abs(x/half)**5;
      const start=Math.abs(x)<=half-3.22?0:1-(half-Math.abs(x))/6.44;
      const point=(j,k)=>{
        const t=start+(1-start)*j/8;
        const y=E+.76*f+(2.65-.47*f)*(1-t)**1.53;
        return [x+k*.079,y+(k===0?.069:.003),s*t*depth];
      };
      for(let j=0;j<8;j++)for(const k of both)
        quad(point(j,0),point(j,k),point(j+1,k),point(j+1,0),k===1?0x555861:0x41434a);
    }
    const ridge=half-3.22;
    for(const k of both){
      const hip=t=>{
        const u=ridge+3.22*t,f=(u/half)**5;
        return [s*u,E+.76*f+(2.65-.47*f)*(.5-.5*t)**1.53+.083,k*depth*(.5+.5*t)];
      };
      for(let j=0;j<12;j++)bar(hip(j/12),hip((j+1)/12),.091,0xddd4bc);
      for(let j=0;j<5;j++){
        const [u,y,v]=hip(.49+.106*j);
        bar([u,y,v],[u,y+.19,v],.136,slate);
        bar([u,y+.14,v],[u+s*.11,y+.3,v+k*.115],.102,slate);
        bar([u,y+.265,v+k*.1],[u+s*.177,y+.231,v+k*.18],.068,slate);
      }
    }

    bar([0,E+2.85,0],[s*ridge,E+2.93,0],.18,0xd8d0bb);
    bar([s*(ridge-.29),E+2.95,0],[s*(ridge+.2),E+3.21,0],.136,slate);
  }
  const texture=await atlas(inner);
  function finish(doc){
    const [body,roof,paint]=doc.getRoot().listMeshes().map(m=>m.listPrimitives()[0]);
    const light=new PNG({width:128,height:4});
    for(const [j,values] of [[255,218,166],[250,116,67],[73,224,195],[162,180,204]].entries())
      for(let i=0;i<128;i++)light.data.set([...values.map(c=>Math.round(c*(i/127)**.455)),255],4*(128*j+i));
    body.getMaterial().getEmissiveTexture().setImage(PNG.sync.write(light));
    body.getMaterial().setEmissiveFactor([.76,.72,.68]);
    paint.getMaterial().getBaseColorTexture().setImage(texture);
    paint.getMaterial().setEmissiveFactor([.47,.39,.28]);
    roof.getMaterial().setEmissiveTexture(roof.getMaterial().getBaseColorTexture()).setEmissiveFactor([.16,.18,.23]);
    const pos=body.getAttribute('POSITION'),wash=body.getAttribute('TEXCOORD_0'),color=body.getAttribute('COLOR_0');
    for(let i=0;i<pos.getCount();i++){
      const [u,y,v]=pos.getElement(i,[]),[r,g,k]=color.getElement(i,[]);
      const gain=y>E?.22:y<F+.03?(v>lip?.36+.052*Math.cos((v-lip)*Math.PI/.4):.28):y>H-.44?.68:.37+.32*Math.cos(u*1.15)**2;
      const band=r>g*2?1:g>r*1.5?2:y>E?3:0;
      wash.setElement(i,[gain*Math.max(r,g,k),(band+.5)/4]);
    }
  }
  const stats=await writeTemple({id,b,uv,F,labels:[],flowerUV,finishGeometry:finish});
  console.log(id,stats.triangles,stats.bytes,stats.maxY);
  const photo=inner?'10_(13956679728)':'06_(13956678988)';
  const notes='Original geometry and textures by scripts/gen-haengjeon.mjs. OpenStreetMap contributors (ODbL) way '+way+
    '. Commons Korea_Namhansanseong_Fortress_'+photo+'.jpg for reference. Estimated height, finishes, interior, lighting and DEM approach.';
  register({id,name,title,angle,x,z,dem,L,notes,stats,coll,plat});
}

function atlas(inner){
  const petals=Array.from({length:12},(_,i)=>'<ellipse transform="rotate('+30*i+')" cy="-32" rx="11" ry="20" fill="#c96142" stroke="#ffe2ae" stroke-width="2"/>').join('');
  // Six photographed verse boards on the outer hall. Inside, a stylised
  // five-peak folding screen fills the lower half of the same atlas.
  const verses=['千里煙霞壽域春','萬民歌舞康衢月','民皆元氣太和中','春在聖人方寸裏','禁林長住萬年春','聖代初回三古俗'];
  const paper=verses.map((line,i)=>'<g transform="translate('+(269+21*i)+' 0)"><rect x="-10" width="20" height="256" fill="#eee6d4"/>'+
    Array.from(line,(ch,j)=>'<text y="'+(34+j*35)+'" font-size="20" text-anchor="middle" font-family="Noto Serif CJK KR" font-weight="bold" fill="#241c18">'+ch+'</text>').join('')+'</g>').join('');
  const pine=(x,s)=>'<g transform="translate('+x+' 474) scale('+s+' 1)"><path d="M0 0Q23 -34 0 -66L12 -104M5 -39L-19 -83M5 -56L42 -74" stroke="#9e512f" stroke-width="7" fill="none"/>'+
    [[-18,-83],[12,-102],[42,-76],[18,-63]].map(([a,b])=>'<ellipse cx="'+a+'" cy="'+b+'" rx="24" ry="12" fill="#163d35" stroke="#b49f67" stroke-width="2"/>').join('')+'</g>';
  const painting='<rect y="256" width="512" height="256" fill="#182e46"/><circle cx="82" cy="302" r="22" fill="#f4e0b4"/><circle cx="430" cy="302" r="22" fill="#e96a44"/>'+
    [0,1,2,3,4].map(i=>{
      const x=48+i*104,y=279+Math.abs(i-2)*31;
      return '<g transform="translate('+x+' '+y+')">'+[0,1,2,3].map(j=>'<path transform="translate(0 '+j*14+')" d="M-99 175Q-44 59 -25 22Q0 -21 25 22Q54 88 99 175" fill="'+(j%2?'#174950':'#26766c')+'" stroke="#b49256" stroke-width="3"/>').join('')+'</g>';
    }).join('')+'<rect y="463" width="512" height="49" fill="#213f5a"/>'+
    Array.from({length:9},(_,i)=>'<path d="M-12 '+(466+i*6)+'q12 -7 24 0'+('t24 0'.repeat(22))+'" fill="none" stroke="#bbd2bd" stroke-width="2"/>').join('')+pine(34,1)+pine(478,-1);
  return sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'+
    '<defs><pattern id="lattice" width="16" height="10" patternUnits="userSpaceOnUse"><rect width="16" height="10" fill="#e6d9b6"/><path d="M0 10V0H16" fill="none" stroke="#1d473b" stroke-width="6"/></pattern></defs>'+
    '<rect width="512" height="512" fill="#20574b"/><rect width="128" height="256" fill="url(#lattice)"/>'+
    '<rect x="131" y="3" width="122" height="250" fill="#ebe6d2"/>'+
    '<g transform="translate(448 192)"><circle r="59" fill="#16403c" stroke="#d7b672" stroke-width="4"/>'+petals+'<circle r="16" fill="#e9bc66"/></g>'+
    (inner?painting:paper)+'</svg>')).png().toBuffer();
}
