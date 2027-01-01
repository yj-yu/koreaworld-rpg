// The two northern courtyards of the temporary palace. Coordinates in metres.
import sharp from 'sharp';
import {createHeritageBuilder,addBox,addQuad,addStrut,addEntasisPillar} from './lib/heritage-park-kit.mjs';
import {templeRoof,writeTemple} from './lib/sansa-halls.mjs';
import {register} from './lib/namhansanseong.mjs';
import {palaceLight} from './lib/palace-light.mjs';

await build({id:'gwangju-jwaseungdang',name:'남한산성 행궁 좌승당',title:'Jwaseungdang, Namhansanseong',
  x:17938.55,z:9681.01,dem:362.46,angle:-.218,half:8.87,depth:4.29,way:873374983,
  hip:2.08,X:7.25,Z:2.94,lip:4.05,F:1.42,steps:12,drop:.19,photo:'20_(14143512334)'});
await build({id:'gwangju-iljanggak',name:'남한산성 행궁 일장각',title:'Iljanggak, Namhansanseong',
  x:17968.39,z:9692.05,dem:359.26,angle:-.215,half:5.6,depth:2.71,way:893880486,
  hip:0,X:4.45,Z:1.65,lip:2.74,F:.86,steps:15,drop:.195,photo:'08_(14140405272)'});

async function build({id,name,title,x,z,dem,angle,half,depth,way,hip,X,Z,lip,F,steps,drop,photo}){
  const b=createHeritageBuilder({waterOpts:{rough:.86,metal:.01}}),coll=[],plat=[],uv=[],flowerUV=[];
  const box=(...a)=>addBox(b,...a),bar=(...a)=>addStrut(b,...a),quad=(...a)=>addQuad(b,...a);
  const red=0x873a2c,oak=0x5e3227,green=0x205847,jade=0x488878,both=[-1,1];
  const L=half-.32,H=F+(hip?3.94:3.02),E=H+.68,rise=hip?2.01:1.57;
  const bays=hip?5:4,span=2*X/bays,base=hip?-2.1:-1.6,deck=F+(hip?.88:.27);
  const round=n=>+n.toFixed(5);
  function surface(w,a,d,y){
    const pts=[[-w,a],[w,a],[w,d],[-w,d]].map(([u,v])=>[
      round(u*Math.cos(angle)+v*Math.sin(angle)),round(v*Math.cos(angle)-u*Math.sin(angle))]);
    plat.push({pts,slope:[round(y),0,0]});
    coll.push([-w,w,round(a),round(d),round(y)]);
  }
  surface(L,-lip,lip,F);
  box(-L,L,base,F-.018,-lip,lip,0x766e62);
  box(-L,L,F-.18,F,-lip,lip,0xcabea9);
  for(const s of both){
    for(let j=0;F-.18-j*.39>base;j++){
      const y=F-.18-j*.39;
      for(const end of [false,true]){
        const limit=end?lip:L;
        for(let a=-limit-(j%2)*.88;a<limit;a+=1.76){
          const l=Math.max(a,-limit)+.009,r=Math.min(a+1.76,limit)-.009;
          const color=[0xada597,0xb7ab98,0xa79c8b][Math.abs(Math.floor(a)+j)%3];
          if(end)box(s*L,s*(L+.035),y-.38,y,l,r,color);
          else box(l,r,y-.38,y,s*lip,s*(lip+.035),color);
        }
      }
    }
  }
  for(let i=0;i<steps;i++){
    // The downhill end of the first steps sits over 1.5 m above the slope.
    // Carry the stone down to the plinth base without lifting the treads.
    const a=lip+.4*i,y=F-(i+1)*drop,bottom=Math.min(base,y-1.5);
    surface(1.32,a,a+.4,y);
    box(-1.32,1.32,bottom,y,a,a+.4,i%2?0xb6aa97:0xc1b7a6);
    for(const s of both){
      box(s*1.32,s*1.53,bottom,y+.05,a,a+.4,0xa19a90);
      coll.push([s*1.425-.105,s*1.425+.105,a,a+.4,y+.05]);
    }
  }
  // Raised end room, open air below the boards, recessed doors behind the porch.
  const front=hip?Z-1.22:Z-.23;
  box(-X,X,deck-.17,deck,-Z,Z,oak,0,{bottom:true});
  box(-X,X,deck,H,-Z,front,0x49291c);
  box(hip?-X+span:-X,X,F,deck-.17,-Z,front,0xc5baa1);
  coll.push([-X,X,-Z,Z,H]);
  for(let i=0;i<11;i++){
    const a=front+i*(Z-front)/11;
    box(-X,X,deck,deck+.03,a,a+(Z-front)/11-.011,i%2?0x96593c:0x875031);
  }
  function paint(p,l,t,r,h){
    if(quad(...p,0xffffff,2))flowerUV.push(l,h,r,h,r,t,l,t);
  }
  function post(u,v){
    box(u-.205,u+.205,F,deck-.09,v-.205,v+.205,0xbfb7a8);
    addEntasisPillar(b,u,v,deck-.09,H,.146,.153,.131,red,12);
  }
  function shutter(start,width,at,n){
    for(let i=0;i<n;i++){
      const l=start+i*width/n+.017,r=start+(i+1)*width/n-.017;
      const a=deck+.24,d=H-.42;
      paint([at(l,a),at(r,a),at(r,d),at(l,d)],.004,.006,.493,.743);
      for(const u of [l,r])bar(at(u,deck+.04),at(u,H-.37),.033,green);
      for(const h of [a,a+.18,d-.16,d])bar(at(l,h),at(r,h),.036,green);
      const k=i%2?l+.07:r-.07;
      bar(at(k,a+.42),at(k,a+.53),.019,0x33261c);
    }
  }
  for(const s of both){
    const v=s>0?front:-Z;
    for(let i=0;i<=bays;i++){
      const u=-X+i*span;
      post(u,s*Z);
      if(i<bays){
        const inset=hip?.135:.48;
        shutter(u+inset,span-2*inset,(k,h)=>[k,h,v+s*.045],hip?4:2);
      }
      for(let k=0;k<3;k++){
        const a=H-.22+.21*k,t=s*(Z+.19*k);
        box(u-.14,u+.14,a,a+.18,t-.35,t+.35,k===1?red:green);
        box(u-.34,u+.34,a+.13,a+.23,t-.13,t+.13,jade);
      }
    }
    // Painted beam returns and rafter seats around the corner posts.
    for(let i=0;i<bays;i++){
      const a=-X+i*span+.16,d=a+span-.32,v=s*(Z+.24);
      for(let j=0;j<2;j++){
        const y=H-.34+.45*j;
        paint([[a,y,v],[d,y,v],[d,y+.27,v],[a,y+.27,v]],.002,.757,.998,.995);
      }
      for(let j=0;j<=4;j++){
        const u=a+(d-a)*j/4;
        box(u-.069,u+.069,H+.37,H+.61,v-.17,v+.17,j%2?oak:green);
      }
      if(!hip){
        for(const k of both){
          const u=k===1?d-.18:a+.18,t=s>0?front:-Z;
          box(u-.19,u+.19,deck,H-.33,t,t+s*.081,red);
          for(let j=0;j<5;j++)box(u-.168,u+.168,deck+.08+j*.43,deck+.11+j*.43,t+s*.08,t+s*.09,oak);
        }
      }
    }
    if(hip){
      for(let j=0;j<3;j++){
        const a=-Z+j*2*Z/3,d=a+2*Z/3,u=s*(X+.14);
        for(let k=0;k<2;k++){
          const y=H-.31+k*.42;
          paint([[u,y,a],[u,y,d],[u,y+.25,d],[u,y+.25,a]],.002,.757,.998,.995);
        }
      }
      for(let j=0;j<=3;j++){
        const v=-Z+j*2*Z/3;
        for(let k=0;k<3;k++){
          const x=s*(X+.21*k),y=H-.15+k*.21;
          box(x-.27,x+.27,y,y+.185,v-.092,v+.092,k===1?red:green);
          box(x-.13,x+.13,y+.09,y+.22,v-.36,v+.36,jade);
        }
      }
    }else{
      // Split the tall end wall with bands of brick and inset fieldstone.
      for(let j=0;j<4;j++)for(let k=0;k<10;k++){
        const a=-Z+.18+k*.28+.12*(j%2),y=F+.17+j*.14;
        box(s*(X+.064),s*(X+.078),y,y+.106,a,a+.244,0x615e57);
      }
      for(let j=0;j<6;j++)for(let k=0;k<10;k++){
        const u=s*(X+.079),v=-Z+.24+k*.27+.12*(j%2),y=F+.88+j*.22;
        const tint=[0xa99a82,0x9d8a74,0x968876][(k+j*2)%3];
        quad([u,y-.06,v-.108],[u,y-.095,v+.064],[u,y+.039,v+.11],[u,y+.071,v-.056],tint);
      }
      for(let k=0;k<3;k++)box(s*X,s*(X+.093),H-.96+k*.23,H-.78+k*.23,-Z,front,oak);
    }
    for(let j=0;j<4;j++){
      const t=s*(Z+.064*j);
      box(-X-.21,X+.21,H-.38+j*.22,H-.16+j*.22,t-.13,t+.13,[green,red,green,jade][j]);
    }
    box(s*(X-.1),s*(X+.1),H-.38,E-.1,-Z,Z,green);
    if(hip){
      for(let j=0;j<3;j++){
        const a=-Z+j*2*Z/3;
        if(j)post(s*X,a);
        shutter(a+.13,2*Z/3-.26,(v,h)=>[s*(X+.045),h,v],3);
      }
    }else{
      box(s*X,s*(X+.065),F,H-.34,-Z,front,0xddd2b9);
      for(let j=-10;j<=10;j++){
        const a=j*.23;
        box(s*half,s*(half+.06),H+.12+.12*Math.abs(a),E+.22+(rise-.47)*(1-Math.abs(a)/depth)**1.53,a-.088,a+.088,red);
      }
    }
  }
  // Solid stair abutments and a granite landing below the porch.
  for(const s of both)for(let j=0;j<steps;j++){
    const a=lip+j*.4,y=F-(j+1)*drop;
    for(let i=0;i<4;i++){
      const top=y+.05-i*.35;
      box(s*1.53,s*1.55,top-.341,top,a+.006,a+.394,i%2?0x938679:0xb6aa97);
    }
  }
  if(hip){
    for(let i=0;i<3;i++){
      const w=1.15-i*.11,t=Z+.51-i*.17,y=F+.19*i;
      box(-w,w,y,y+.19,Z,t,0xc3b9a6);
      coll.push([-w,w,Z,t,y+.19]);
    }
  }
  function tile(a,c,d,e,side){
    if(quad(a,c,d,e,0xffffff,1))for(const [u,,v] of [a,c,d,e])uv.push(...(side?[v/2,u/2]:[u/2,v/2]));
  }
  const rafters=hip?48:32;
  templeRoof({b,bar,tile,small:!hip,X,Z,H,E,green,oak,rafters,hipWidth:hip},false,half,depth,E+rise);
  for(const s of both){
    for(let i=0;i<=rafters;i++){
      const u=half*(2*i/rafters-1),v=s*(depth+.09),y=E+.76*Math.abs(u/half)**5-.28;
      paint([[u-.071,y-.071,v],[u+.071,y-.071,v],[u+.071,y+.071,v],[u-.071,y+.071,v]],.5,0,1,.75);
      const start=hip&&Math.abs(u)>half-hip?1-(half-Math.abs(u))/(2*hip):0;
      const point=(j,k)=>{
        const t=start+(1-start)*j/8,f=Math.abs(u/half)**5;
        return [u+k*.075,E+.76*f+(rise-.47*f)*(1-t)**1.53+(k?.01:.079),s*t*depth];
      };
      if(start<1)for(let j=0;j<8;j++)for(const k of both)
        quad(point(j,0),point(j,k),point(j+1,k),point(j+1,0),k===1?0x51535c:0x393e49);
    }
  }
  const petals=Array.from({length:10},(_,i)=>'<ellipse transform="rotate('+36*i+')" cy="-63" rx="19" ry="42" fill="#ce6849" stroke="#f2d290" stroke-width="6"/>').join('');
  const texture=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 342" preserveAspectRatio="none">'+
    '<defs><pattern id="bars" width="32" height="13" patternUnits="userSpaceOnUse"><rect width="32" height="13" fill="'+(hip?'#928e77':'#d2c9ad')+'"/><path d="M0 13V0H32" fill="none" stroke="#21473b" stroke-width="8"/></pattern></defs>'+
    '<rect width="512" height="256" fill="#1a493e"/><rect width="256" height="256" fill="url(#bars)"/>'+
    '<g transform="translate(384 128)"><circle r="114" fill="#174038" stroke="#ebce77" stroke-width="7"/>'+petals+'<circle r="30" fill="#e9b45c"/></g>'+
    '<rect y="256" width="512" height="86" fill="#1e574a" stroke="#ecbd74" stroke-width="7"/>'+
    [0,1].map(k=>'<g transform="translate('+(512*k)+' 298) scale('+(1-2*k)+' 1)">'+
      '<path d="M0 -35H115Q139 -35 164 0Q139 35 115 35H0Z" fill="#b44734" stroke="#161f23" stroke-width="6"/>'+
      '<path d="M0 -21H96L128 0L96 21H0" fill="#487d75" stroke="#edd18c" stroke-width="6"/>'+
      '<g transform="translate(55 0) scale(.31)">'+petals+'<circle r="24" fill="#ecc572"/></g>'+
      '<path d="M166 0Q202 -52 232 0Q203 52 166 0Z" fill="#aa422c" stroke="#6fb499" stroke-width="5"/></g>').join('')+'</svg>')).png().toBuffer();
  const stats=await writeTemple({id,b,uv,F,labels:[],flowerUV,finishGeometry:palaceLight({F,H,E,lip,texture})});
  console.log(id,stats.triangles,stats.bytes,stats.maxY);
  const notes='Original geometry and textures by scripts/gen-side-halls.mjs. OpenStreetMap contributors (ODbL) way '+way+
    '. Architectural reference, Commons Korea_Namhansanseong_Fortress_'+photo+'.jpg. Estimated dimensions, DEM approach, finishes and lighting.';
  register({id,name,title,angle,x,z,dem,L,notes,stats,coll,plat,r:Math.ceil(half+6),exclusionRadius:Math.ceil(half)});
}
