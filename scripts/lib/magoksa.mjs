// Commons references: Magoksa_Deagwangbojeon.JPG, Magoksa_Daewoongjeon.JPG,
// 20140809_마곡사_대광보전.jpg. Estimated dimensions from OSM footprints.
// The pagoda in the courtyard is already a separate game landmark.
import {addBlob,addBox,addEntasisPillar,addPolyFrustum,addQuad,addStrut,createHeritageBuilder} from './heritage-park-kit.mjs';
import {templeRoof,seatedAltar,writeTemple} from './sansa-halls.mjs';

const both=[-1,1],oak=0x976246,green=0x346354,red=0x864335,ivory=0xdecbb0;
const stone=0xb1a797,shadow=0x796f61,cap=0xd4c9b6,gold=0xd9a45e;
const ry=-.06, c=Math.cos(ry),s=Math.sin(ry);
const rotate=(x,z)=>[x*c+z*s,z*c-x*s].map(n=>+n.toFixed(4));
const rect=(a,b,d,e)=>[rotate(a,b),rotate(d,b),rotate(d,e),rotate(a,e)];
const stairs=[
  {x:0,z:6.5,w:3,n:5,run:.34,top:1.02,rise:.17},
  {x:-10.5,z:-15,w:2.6,n:22,run:8.5/22,top:5.42,rise:.2},
  {x:0,z:-21.5,w:3,n:4,run:.34,top:6.27,rise:.17}
];
const plat=[
  {pts:rect(-12,-6.5,10,6.5),h:1.02},
  {pts:rect(-14,-38,14,-15),h:5.42},
  {pts:rect(-8,-33.5,8,-21.5),h:6.27},
];
for(const {x,z,w,n,run,top,rise} of stairs)for(let i=0;i<n;i++){
  plat.push({pts:rect(x-w/2,z+i*run,x+w/2,z+(i+1)*run),h:+(top-(i+1)*rise).toFixed(2)});
}
export const magoksaSite={
  lat:36.559205958,lon:127.012129335,ry,plat,
  exclusionOutline:[...rect(-14,-38,14,-15).slice(0,3),rotate(10,-15),rotate(12,8.3),rotate(-12,8.3),rotate(-12,-15),rotate(-14,-15)],
  coll:[
    [-8.5,-.74,4.41,4.99,11],[.74,8.5,4.41,4.99,11],
    [-8.5,8.5,-4.99,-4.4,11],[-8.5,-8,-4.5,4.5,11],[8,8.5,-4.5,4.5,11],
    [-7.91,-5.03,-2.28,2.28,5.2],[-6.8,6.8,-32.4,-22.6,19.5],
    [-14,-11.8,-17,-15,5.42],[-9.2,14,-17,-15,5.42]
  ]
};

export async function buildMagoksaDaegwangbojeon(addPine){
  const b=createHeritageBuilder({waterOpts:{rough:.88,metal:.02}});
  for(const [x,z,scale,seed] of [[-11,-31,1.45,604],[11,-22,1.58,605],[10,-34,1.21,606],[-10,-20,1.28,607]]){
    addPine(b,{x,z,scale,seed,y:5.42});
  }
  const uv=[],labels=[],flowerUV=[],doors=[];
  const box=(x,y,z,w,h,d,color)=>addBox(b,x-w/2,x+w/2,y,y+h,z-d/2,z+d/2,color,0,{bottom:y>3});
  const bar=(a,d,r,color)=>addStrut(b,a,d,r,color);
  const tile=(a,d,e,f,side)=>{
    addQuad(b,a,d,e,f,0xffffff,1);
    for(const [x,,z] of [a,d,e,f])uv.push(...(side?[z/2.1,x/2.1]:[x/2.1,z/2.1]));
  };
  // Stepped granite terraces with offset joints.
  function terrace(x,z,w,d,y,rows){
    box(x,-6.4,z,w-.16,y+6.21,d-.16,shadow);
    box(x,y-.19,z,w,.19,d,cap);
    const h=(y-.19-(rows===2&&y>5?5.42:0))/rows;
    for(let i=0;i<rows;i++){
      const n=Math.round(w/1.4)+i%2;
      for(let j=0;j<n;j++)box(x+((j+.5)/n-.5)*w,y-.19-(i+1)*h,z+d/2-.04,w/n-.026,h-.02,.12,[stone,0xa3998b,0xbab09d][(i+j*5)%3]);
    }
  }
  terrace(-1,0,22,13,1.02,2);
  terrace(0,-26.5,28,23,5.42,9);
  terrace(0,-27.5,16,12,6.27,2);
  for(const {x,z,w,n,run,top,rise} of stairs){
    for(let i=0;i<n;i++)box(x,-.35,z+(i+.5)*run,w,top-(i+1)*rise+.35,run,i%2?stone:cap);
    for(const k of both)bar([x+k*w/2,top,z],[x+k*w/2,top-n*rise,z+n*run],.113,stone);
  }
  function hall(cz,X,Z,F,H,E,half,depth,peak,bays,upper=false){
    const main=cz===0;
    for(const side of [false,true])for(const sign of both){
      const U=side?Z:X,V=side?X:Z,n=side?3:bays,pitch=2*U/n;
      const p=(u,y,d)=>side?[sign*(V+d),y,cz-sign*u]:[sign*u,y,cz+sign*(V+d)];
      const block=(u,y,d,w,h,t,col)=>box(...p(u,y,d),side?t:w,h,side?w:t,col);
      for(let i=0;i<n;i++){
        const u=(i+.5)*pitch-U;
        const window=side?i===(sign>0?0:n-1):sign>0;
        const open=main&&!side&&sign>0&&i===2;
        if(!window||upper)block(u,F,0,pitch,H-F,.16,upper?0xc6b382:ivory);
        else{
          const w=(pitch-.34)/4;
          for(let j=0;j<4;j++){
            if(open&&(j===1||j===2))continue;
            const a=u+(j-1.5)*w;
            block(a,F,0,w,H-F,.135,oak);
            const bottom=F+.58,top=H-.24;
            const face=[p(a-w*.43,bottom,.073),p(a+w*.43,bottom,.073),p(a+w*.43,top,.073),p(a-w*.43,top,.073)];
            if(main)doors.push(face);
            else addQuad(b,...face,ivory);
            if(main)for(const y of [bottom,top-.14,(bottom+top)/2])block(a,y,.098,w,.069,.068,red);
            if(main)block(a+w*.31,bottom+.38,.132,.063,.136,.047,shadow);
          }
        }
      }
      block(0,H,0,2*U,E-H,.25,red);
      for(const [i,color] of [green,gold,oak,green].entries())block(0,H+i*.31,.19+i*.11,2*U+.45,.136,.18,color);
      for(let i=0;i<=n;i++){
        if(side&&(i===0||i===n))continue;
        const [x,,z]=p(i*pitch-U,F,0);
        box(x,F,z,.65,.14,.65,stone);
        addEntasisPillar(b,x,z,F+.14,H,.215,.25,.19,main?oak:red,main?10:7);
      }
      const count=n*(main?(sign>0?3:2):1);
      for(let j=0;j<=count;j++){
        const u=j*2*U/count-U;
        for(let i=0;i<(main?3:2);i++){
          const y=H-.17+i*.4,d=.23+i*.32;
          block(u,y,d,.215,.19,.45+d*.56,i===1?red:green);
          block(u,y+.136,d,.49+i*.21,.12,.24,i===1?green:oak);
          if(main)block(u,y+.04,d*1.28+.225,.146,.11,.031,gold);
        }
        bar(p(u,H+.35,.15),p(u,E-.12,1.12),.09,green);
      }
      if(!side&&sign>0&&!upper){
        block(0,H-.55,.39,2.74,.85,.2,0x312119);
        addQuad(b,p(-1.31,H-.51,.51),p(1.31,H-.51,.51),p(1.31,H+.26,.51),p(-1.31,H+.26,.51),0xffffff,2);
        labels.push(main?'殿寶光大':'殿寶雄大');
      }
    }
    box(0,H,cz,2*X,.16,2*Z,0x71462f);
    templeRoof({b,bar,tile,small:false,X,Z,H,E,green,oak,rafters:main?44:0},false,half,depth,peak,false,cz);
  }
  hall(0,8.25,4.7,1.02,5.24,6.71,11.46,7.83,10.42,5);
  hall(-27.5,6.54,4.55,6.27,9.75,11.13,9.25,7.37,13.65,5);
  hall(-27.5,4.86,3.15,11.38,14.4,15.83,7.78,6.18,19.04,3,true);
  // The Vairocana image sits at the west end facing east, across the hall.
  const at=([x,y,z])=>[-4.56+z*1.33,1.02+(y-1.02)*1.33,-x*1.33];
  seatedAltar({F:1.02,H:4.18,green,
    box:(x,y,z,w,h,d,col)=>box(...at([x,y,z]),d*1.33,h*1.33,w*1.33,col),
    bar:(a,d,r,col)=>bar(at(a),at(d),r*1.33,col),
    oval:(x,y,z,rx,ry,rz,hex)=>{
      const [a,v,c]=at([x,y,z]);
      addBlob(b,{x:a,y:v,z:c,rx:rz*1.33,ry:ry*1.33,rz:rx*1.33,hex,jit:0,sub:1});
    },
    disc:(x,y,z,h,r,t,hex)=>{
      const [cx,y0,cz]=at([x,y,z]);
      addPolyFrustum(b,{cx,cz,y0,y1:y0+h*1.33,r0:r*1.33,r1:t*1.33,sides:16,hex});
    }
  });
  // Coffered ceiling and painted panel behind the west altar.
  for(let j=-5;j<=5;j++)box(j*1.54,5.01,0,.157,.23,9.42,green);
  for(let j=-3;j<=3;j++)box(0,5.05,j*1.41,16.5,.19,.14,red);
  box(-8.1,1.1,0,.15,3.92,6.12,0x58332a);
  for(let j=-3;j<=3;j++){
    box(-8,1.43,j*.82,.085,3.25,.746,green);
    box(-7.947,1.56,j*.82,.032,2.98,.645,0x922f26);
  }
  for(const k of both){
    box(-6.84,1.91,k*1.64,.56,.07,.56,gold);
    box(-6.84,1.98,k*1.64,.158,.55,.158,ivory);
    addBlob(b,{x:-6.84,y:2.61,z:k*1.64,rx:.055,ry:.106,rz:.055,hex:0xffe4a3,jit:0,sub:1});
  }
  for(let i=0;i<28;i++)box((i-13.5)*.58,1.02,0,.576,.065,9.26,i%2?0x886045:0x92684a);
  for(const face of doors){
    addQuad(b,...face,0xffffff,2);
    flowerUV.push(0,.996,.125,.996,.125,.504,0,.504);
  }
  return writeTemple({b,id:'gongju-magoksa-daegwangbojeon',uv,labels,F:1.02,flowerUV});
}
