// The boat landing north of the Bipa causeway, Rason. Local u points
// from shore to sea along OSM w453024151, positive v to starboard.
// Decks stay fixed at the moorings so every stair has a stable tread.
import { footprint, workshop } from './north-display-kit.js';

const { min,max,sin,cos,PI,abs,hypot,round,floor,ceil }=Math;
const blue=0x277db4,navy=0x203c58,sea=0x267561,tar=0x2b3033;
const chalk=0xfffdf1,white=0xffffff,steel=0xb7c5c7,beige=0xe0d7bb;
const rust=0x814939,iron=0x493e38,glass=0x355768,reed=0xe3c89b;
const orange=0xe45a28,black=0x182332;
const walk=1.562,roof=3.902,beam=1.19,shore=-10.08,end=83.74;
const height=(roof-walk)/14,run=(67.86-64.22)/14;
const side=4.37,bow=54.1;
const boards=[6,6,266,115],plates=[284,6,170,51],slats=[284,68,170,51];

function paint(T){
  const pixels=new Uint8Array(512*128*4).fill(255);
  function fill([x,y,w,h],value){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const k=((127-y-j)*512+x+i)*4;
      const grain=((i*157+j*67+i*j*29+98471)%23)-11;
      const [r,g,b]=value((i+.5)/w,(j+.5)/h,grain);
      pixels[k]=min(255,r);pixels[k+1]=min(255,g);pixels[k+2]=min(255,b);
    }
  }
  const span=x=>abs(x-round(x));
  fill(boards,(u,v,d)=>{
    const n=u*13,i=floor(n),x=span(n),y=span(v*3+.5*(i%2));
    const grain=d+6*sin(91*n+1.85*sin(v*7+n))+7*sin(i*19.2);
    const chip=x<.058&&sin(v*65+i*4)+d*.046>.78;
    const nail=span(v-.5)<.432&&span(v*2-.12)<.034&&abs(x-.213)<.062;
    if(nail)return [68,75,71];
    if(chip)return [143+d,129+d,95+d];
    const t=grain+(x<.038?-47:x<.086?23:0)+8*y;
    return [93+t,142+t,108+t];
  });
  fill(plates,(u,v,d)=>{
    const weld=span(u)<.01||span(v)<.038;
    const y=1-v;
    const spot=sin(64*u+v*.64)+.7*cos(95*u+4*v)+d*.03;
    if(spot>1.53+y*.51&&v>.44)return [171+d,99+d,53+d];
    const t=d*.43+y*46+(weld?-44:0);
    return [193+t,196+t,199+t];
  });
  fill(slats,(u,v,d)=>{
    const n=u*11,t=span(n)<.04?-50:15*cos(floor(n)+6)+d*.561;
    return [196+t,165+t,112+t];
  });
  const tex=new T.DataTexture(pixels,512,128);
  tex.colorSpace=T.SRGBColorSpace;tex.generateMipmaps=true;
  tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;
  tex.needsUpdate=true;
  return tex;
}

// Square section in a plane normal to the segment, including vertical
// stays. Most ends are under another member, a pad or the waterline.
function rod(kit,[x,y,z],[u,v,w],r,col){
  const a=u-x,b=v-y,c=w-z,n=hypot(a,b,c),h=hypot(a,c);
  const q=h?-c*r/h:r,s=h?a*r/h:0;
  const dx=s*b/n,dy=(q*c-s*a)/n,dz=-q*b/n;
  const p=(i,j,k)=>[x+i*a+j*q+k*dx,y+i*b+k*dy,z+i*c+j*s+k*dz];
  for(const [i,j] of [[1,1],[1,-1],[-1,-1],[-1,1]])
    kit.face(p(0,i,j),p(1,i,j),p(1,j,-i),p(0,j,-i),col,null,.84);
}

// Vertical rings. The same profile makes dark rubber fenders and the
// four pale bands around the orange life buoys.
function ring(kit,x,y,z,r,thick,buoy=false,front=false){
  const n=buoy?16:12,m=5;
  function pt(i,j){
    const a=i*2*PI/n,b=j*2*PI/m,q=r+thick*cos(b);
    if(front)return [x+thick*sin(b),y+q*sin(a),z+q*cos(a)];
    return [x+q*cos(a),y+q*sin(a),z+thick*sin(b)];
  }
  for(let i=0;i<n;i++)for(let j=0;j<m;j++)
    kit.face(pt(i,j),pt(i+1,j),pt(i+1,j+1),pt(i,j+1),
      buoy?i%4===0?chalk:orange:j===2?black:tar,null,.826);
}

// Low chain rail along the first run, then the blue handrail in the
// boarding photographs. Stop the starboard rail at the gangway.
function landing(kit,block){
  const start=shore,n=24;
  for(let i=0;i<n;i++){
    const x=start+(end-start)*i/n,u=start+(end-start)*(i+1)/n;
    const mid=(x+u)/2,d=u-x;
    kit.face([x,walk,beam],[u,walk,beam],[u,walk,-beam],[x,walk,-beam],white,boards);
    kit.box(mid,walk-.153,0,d-.003,.296,2.325,iron);
    kit.box(x,walk-.354,0,.173,.224,2.551,rust);
    for(const sign of [-1,1]){
      const z=sign*1.086;
      kit.box(mid,walk-.105,sign*beam,d-.006,.224,.079,sea);
      if(x<.6)continue;
      kit.box(x,.514,z,.153,1.784,.163,iron);
      kit.box(x,.523,z,.173,.173,.183,rust);
      rod(kit,[x,.217,z],[u,1.317,z],.056,rust);
      rod(kit,[x,1.307,z-sign*.113],[u,.226,z-sign*.113],.056,iron);
      if(i%2===0||sign===1&&i>14){
        const a=x+.418,k=sign*1.291;
        ring(kit,a,.781,k,.284,.093);
        for(const dir of [-1,1])
          rod(kit,[a,.987,k],[a+dir*.228,1.426,k-sign*.106],.027,tar);
      }
    }
  }
  kit.box(end-.06,.649,0,.174,1.779,2.46,iron);
  for(const sign of [-1,1]){
    function rail(a,b){
      const n=ceil((b-a)/3.168),v=beam*sign;
      block(a,b,v-.063,v+.063,walk,1.012);
      for(let i=0;i<=n;i++){
        const x=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
        const h=walk+1.008;
        kit.box(x,h-.556,v,.087,1.112,.087,blue);
        kit.box(x,h+.027,v,.122,.06,.122,i%5===0?chalk:navy);
        if(i===n)break;
        const mid=(u+x)/2;
        kit.box(mid,h,v,u-x,.063,.073,blue);
        for(const y of [h-.341,h-.627]){
          rod(kit,[x,y,v],[mid,y-.059,v],.013,steel);
          rod(kit,[mid,y-.059,v],[u,y,v],.013,steel);
        }
      }
    }
    if(sign===1){rail(-4.91,68.37);rail(70.16,end);}
    else rail(-4.91,end);
  }
  block(end-.09,end,-beam,beam,walk,1.02);
  for(const y of [walk+.372,walk+.672,walk+1.008])
    kit.box(end-.035,y,0,.072,.064,beam*2,blue);
  // Cleats under the handrail and rope leads to the launch.
  for(const [x,u] of [[51.57,bow+.41],[79.38,74.742]]){
    kit.box(x,walk+.092,1.063,.118,.184,.098,black);
    kit.box(x,walk+.179,1.063,.33,.065,.073,iron);
    rod(kit,[x,walk+.143,1.066],[(x+u)/2,1.324,2.135],.023,reed);
    rod(kit,[(x+u)/2,1.324,2.135],[u,walk+.066,side-1.04],.023,reed);
  }
}

// White seal marker and a ring of beach stones by the landward end.
function marker(kit,block){
  const x=-8.52,z=3.481,y=1.494;
  block(x-.454,x+.418,z-.428,z+.429,y,1.772);
  // Height, centre leaning towards the jetty, radii.
  const rings=[
    [-.195,0,.486,.454],[.184,.011,.46,.423],[.524,.077,.378,.36],
    [.928,.178,.319,.295],[1.287,.188,.273,.267],[1.538,.134,.304,.282],
    [1.717,.093,.253,.228],[1.802,.112,.152,.134],[1.835,.139,.041,.038]
  ];
  function pt(i,j){
    const [h,d,a,b]=rings[i],angle=j*PI/7;
    return [x+d+a*cos(angle),y+h,z+b*sin(angle)];
  }
  for(let j=0;j<14;j++){
    for(let i=1;i<rings.length;i++){
      const a=pt(i-1,j),b=pt(i-1,j+1),c=pt(i,j+1),d=pt(i,j);
      const col=i===1?0xc5c0af:i<6?0xece8d7:chalk;
      kit.face(a,b,c,null,col);kit.face(a,c,d,null,col);
    }
    kit.face(pt(8,j),pt(8,j+1),[x+.139,y+1.849,z],null,chalk);
  }
  for(const s of [-1,1]){
    const a=x-.184,b=z+s*.133;
    kit.barrel(a,b,[[y+1.59,.026,iron],[y+1.649,.031,iron],[y+1.664,.013]],8);
    kit.barrel(x-.217,z+s*.067,[[y+1.413,.051,chalk],[y+1.482,.109,chalk],[y+1.549,.053]],9);
    rod(kit,[x-.303,y+1.424,z],[x-.296,y+1.458,z+.07*s],.009,iron);
    kit.box(x-.197,y+1.652,z+s*.135,.014,.013,.014,white);
  }
  kit.box(x-.321,y+1.536,z,.047,.059,.074,iron);
  for(let i=0;i<16;i++){
    const angle=i*PI/8,a=x+.946*cos(angle),b=z+.95*sin(angle);
    const r=.132+.016*sin(i),stone=[beige,chalk,0xa09a82][i%3];
    kit.barrel(a,b,[[y-.106,r*.85,stone],[y+.037,r,stone],[y+.123,r*.59]],6);
  }
}

// A raked stem and a flatter transom. The spray strake, waterline and
// raised bulwark follow the same stations. Split twisted panels so the
// normals still agree at the two ends of the launch.
function hull(kit){
  // Station, half breadth and sheer at the bow.
  const lines=[[bow,.19,.319],[54.63,.943,.217],[55.56,1.679,.114],
    [56.91,1.989,.038],[59.04,2.087,0],[62.36,2.11,0],[65.6,2.11,0],
    [68.6,2.11,0],[71.66,2.08,0],[74.88,1.944,.038]];
  for(const s of [-1,1]){
    let prev;
    for(const [x,w,rise] of lines){
      const p=(h,k,d=0)=>[x+rise*d,h,side+s*k];
      const rail=walk+rise;
      const pts=[p(-.73,w*.69,3.82),p(.179,w*.803,2.68),p(.349,w*.87,2.47),
        p(.467,w*.879,2.19),p(rail-.266,w-.061,.27),p(rail-.229,w+.012,.26),
        p(rail-.105,w+.028,.096),p(rail-.082,w),p(rail,w),p(walk,0)];
      const shades=[black,navy,blue,chalk,iron,blue,navy,chalk,sea];
      if(!prev||x===74.88){
        const axis=([u,y])=>[u,y,side];
        for(let i=0;i<=7;i++)
          kit.face(axis(pts[i]),pts[i],pts[i+1],axis(pts[i+1]),shades[i]);
        kit.face(axis(pts[8]),pts[8],pts[9],null,sea);
      }
      if(prev){
        for(let i=0;i<shades.length;i++){
          const a=prev[i],b=pts[i],c=pts[i+1],d=prev[i+1];
          if(i===3)kit.face(a,b,c,d,white,plates,.785);
          else {
            kit.face(a,b,c,null,shades[i]);
            kit.face(a,c,d,null,shades[i]);
          }
        }
        if(x<57.1){
          const a=prev[8],b=pts[8],top=v=>[v[0],v[1]+.694,v[2]];
          rod(kit,a,top(a),.026,blue);
          rod(kit,top(a),top(b),.031,blue);
        }
      }
      prev=pts;
    }
    for(const u of [57.42,62.01,66.91,72.42]){
      const z=side+s*2.142;
      ring(kit,u,.893,z,.25,.076);
      rod(kit,[u,1.094,z],[u,1.562,z-.144*s],.031,tar);
    }
  }
}

// The passenger cabin has two banks of pale seats and wood panels.
// Leave the windows open to the light behind the narrow blue frames.
function cabin(kit){
  const start=56.56,back=64.22,w=1.756;
  const glassTop=3.288,sill=2.45;
  kit.box((start+back)/2,walk+.024,side,back-start,.044,3.57,0x268375);
  kit.box(back-.04,2.58,side,.08,2.04,w*2,white,slats);
  kit.box(60.39,roof-.114,side,7.912,.218,3.943,chalk);
  kit.box(60.39,roof-.182,side,7.936,.051,3.992,blue);
  // Three sloping windscreens separated by cream-coloured mullions.
  kit.box(start-.035,2.043,side,.073,.964,3.567,chalk);
  kit.box(start-.082,2.419,side,.056,.096,3.612,blue);
  kit.box(start+.066,3.533,side,.092,.38,3.566,chalk);
  for(let i=-1;i<=1;i++){
    const z=side+i*1.175;
    kit.face([start-.098,2.481,z+.548],[start-.098,2.481,z-.548],
      [start+.033,3.388,z-.548],[start+.033,3.388,z+.548],glass,null,.51);
    for(const s of [-1,1]){
      const v=z+s*.564;
      rod(kit,[start-.103,2.445,v],[start+.036,3.426,v],.034,chalk);
    }
    rod(kit,[start-.096,2.596,z-.243],[start-.027,3.017,z+.107],.012,black);
  }
  for(const s of [-1,1]){
    const z=side+s*w;
    kit.box(60.393,(sill+walk)/2,z,7.666,sill-walk,.077,chalk);
    kit.box(60.393,glassTop+.197,z,7.666,.394,.082,chalk);
    kit.box(60.393,2.025,z+s*.051,7.69,.098,.043,blue);
    for(const y of [sill,glassTop])
      kit.box(60.393,y,z,7.699,.085,.121,steel);
    for(let i=0;i<=7;i++){
      const x=start+(back-start)*i/7;
      kit.box(x,2.869,z,.108,.893,.116,i%2===0?chalk:steel);
      if(i===7)continue;
      if(i===0){
        kit.box(x+.553,2.862,z,.989,.778,.034,glass);
        continue;
      }
      kit.box(x+.101,2.883,z-s*.062,.141,.782,.086,0xab655a);
      kit.box(x+.936,2.883,z-s*.062,.172,.782,.086,0xa45451);
      for(const a of [.321,.744]){
        const p=[x+a-.245,3.269,z-s*.02],q=[x+a+.245,3.269,z-s*.02];
        kit.face(p,q,[x+a,3.105,z-s*.064],null,0xda9793);
      }
    }
    // Bench cushions and headrests are visible from the pier.
    for(let j=0;j<9;j++){
      const x=58.07+j*.667,z=side+s*1.127;
      kit.box(x,1.962,z,.59,.154,.588,0x6fc4e3);
      kit.box(x,2.244,z+s*.256,.59,.592,.136,0x81cef0);
      kit.box(x,1.787,z,.084,.378,.418,navy);
    }
    const b=side+s*1.921;
    for(let i=0;i<=8;i++)kit.box(start+i*.946,2.004,b,.041,.888,.048,blue);
    for(const h of [2.02,2.436])kit.box(60.36,h,b,7.639,.046,.046,blue);
  }
}

// Use the same gangway width, stair nosings and upper landing as the
// walking surface. The open stern is reached from the starboard gate.
function decks(kit,block){
  const rail=(x,z,u,v,h,h1=h)=>{
    const n=max(1,ceil(hypot(u-x,v-z)/1.64));
    for(let i=0;i<=n;i++){
      const t=i/n,a=x+(u-x)*t,b=z+(v-z)*t,y=h+(h1-h)*t;
      kit.box(a,y+.462,b,.056,1.007,.056,blue);
    }
    for(const y of [.356,.665,.972])
      rod(kit,[x,h+y,z],[u,h1+y,v],y>.8?.031:.021,blue);
    const d=.047;
    block(min(x,u)-d,max(x,u)+d,min(z,v)-d,max(z,v)+d,min(h,h1),abs(h1-h)+.985);
  };
  const left=side-1.906,right=side+1.906;
  // Upper gallery with two seats against each side, a brass lamp
  // above the mast and a pair of ring buoys on the forward rail.
  rail(56.53,left,56.53,right,roof);
  for(const s of [-1,1]){
    const z=side+s*1.904;
    rail(56.53,z,64.22,z,roof);
    rail(64.22,z,64.22,side+s*.726,roof);
    rail(64.23,side+s*.726,67.86,side+s*.726,roof,walk);
    for(const a of [58.53,61.58]){
      const k=side+s*1.49;
      kit.box(a,roof+.444,k,2.368,.094,.484,white,slats);
      kit.box(a,roof+.693,k+s*.212,2.368,.314,.058,white,slats);
      for(const d of [-.924,.924])kit.box(a+d,roof+.211,k,.056,.422,.408,navy);
    }
    ring(kit,56.461,roof+.544,side+s*1.375,.277,.061,true,true);
    ring(kit,63.309,roof+.563,z+.051,.274,.058,true);
  }
  kit.box(56.712,roof+1.452,side,.104,2.924,.104,chalk);
  kit.box(56.712,roof+1.745,side,.218,.104,.545,iron);
  for(const s of [-1,1])kit.barrel(56.712,side+s*.207,[
    [roof+1.774,.071,0xffc95b],[roof+1.933,.064,navy],[roof+1.952,.089]],7);
  block(56.601,56.838,side-.109,side+.109,roof,2.91);

  kit.box(69.265,walk-.063,1.787,1.802,.124,1.266,0x83ab94);
  for(const x of [68.37,70.16])rail(x,1.19,x,left,walk);
  rail(67.86,left,68.37,left,walk);
  rail(70.16,left,74.588,left,walk);
  rail(74.588,left,74.588,right,walk);
  rail(67.86,right,74.588,right,walk);
  for(const s of [-1,1]){
    rail(67.86,side+s*.726,67.86,side+s*1.906,walk);
    kit.box(66.04,walk+.119,side+s*.833,3.647,.237,.144,blue);
  }
  for(let i=0;i<14;i++){
    const x=67.86-run*(i+.5),y=walk+height*(i+1);
    kit.box(x,y-height/2,side,run+.006,height,1.445,chalk);
    kit.box(x,y-.012,side,run+.011,.029,1.454,sea);
    kit.box(x+run*.411,y+.004,side,.051,.009,1.462,0xffd371);
  }
  // Five horizontal bands on a short folded flag. Keep the white disc
  // and the red star on the same cloth from both sides of the pier.
  const mast=roof+2.841;
  const t=(u,v,d=0)=>[56.712+.848*u,mast-v*.424-u*.066,side+.105*sin(u*4.681)+d];
  const red=0xc02939,edge=0x214188;
  for(const [a,b,k] of [[0,.167,edge],[.167,.195,chalk],[.195,.805,red],[.805,.833,chalk],[.833,1,edge]]){
    for(let i=0;i<9;i++){
      const p=i/9,q=(i+1)/9;
      kit.face(t(p,a),t(q,a),t(q,b),t(p,b),k);
    }
  }
  for(const s of [-1,1]){
    for(const [n,d,col] of [[18,.006,chalk],[10,.012,red]]){
      const pt=i=>{
        const a=i*2*PI/n,r=n===18?.219:i%2===0?.209:.084;
        return t(1/3+sin(a)*r*.5,.5-cos(a)*r,d*s);
      };
      for(let i=0;i<n;i++)kit.face(t(1/3,.5,d*s),pt(i),pt(i+1),null,col);
    }
  }
}

// Line coils on the bow, cleats and a rack of orange flotation vests
// beside the stair. Keep these inside the rails outside the walk.
function equipment(kit){
  for(const s of [-1,1]){
    const x=55.729,z=side+s*.73,y=walk+.079;
    kit.box(x,y,z,.148,.139,.13,navy);
    kit.box(x,y+.094,z,.426,.063,.104,black);
    const p=i=>{
      const a=i*PI/6,r=.211-i*.002;
      return [x+r*1.31*cos(a),walk+.095+i*.002,z+r*sin(a)];
    };
    for(let i=0;i<30;i++)rod(kit,p(i),p(i+1),.021,reed);
    // An aft pair on the gunwale just outside the stern rail.
    kit.box(74.733,walk+.089,side+1.083*s,.093,.163,.121,navy);
    kit.box(74.733,walk+.186,side+1.083*s,.104,.04,.353,black);
  }
  const z=side-1.46;
  kit.box(65.967,2.167,z+.194,2.631,1.208,.37,white,slats);
  kit.box(65.967,2.822,z+.09,2.734,.114,.625,navy);
  for(let i=0;i<4;i++){
    const x=65.028+i*.61;
    rod(kit,[x,2.759,z],[x,2.541,z],.024,steel);
    for(const s of [-1,1]){
      const u=x+.138*s;
      kit.box(u,2.29,z-.088,.252,.573,.147,orange);
      kit.box(u,2.618,z-.074,.189,.131,.138,orange);
      kit.box(u,2.465,z-.169,.146,.079,.022,beige);
    }
    for(const h of [2.107,2.277])kit.box(x,h,z-.174,.54,.051,.046,tar);
    kit.box(x,2.323,z-.156,.043,.507,.045,black);
  }
}

// One contiguous walk, including the open stern, the companionway and
// the forward viewing deck. Rails keep the player off the closed cabin
// and stop a sideways step from the jetty to the roof.
export function deckAt(u,v){
  if(u>=shore&&u<=end&&abs(v)<=beam)return walk;
  if(u>=68.37&&u<=70.16&&v>=beam&&v<=side)return walk;
  if(abs(v-side)>1.906)return;
  if(u>=67.86&&u<=74.588)return walk;
  if(u>=56.53&&u<=64.22)return roof;
  if(u>64.22&&u<67.86&&abs(v-side)<=.726)
    return walk+height*ceil((67.86-u)/run);
}

export function createScenery({T,scene,collider,sites:[origin]}){
  const {x,z,angle}=origin,a=angle*PI/180,c=cos(a),s=sin(a);
  const bounds=[];
  let gone=false,mesh;
  const centre=(u,v,y)=>({x:x+c*u-s*v,z:z+s*u+c*v,angle,y});
  const surface=footprint(centre(37,0,walk),48,-1.4,6.8,roof+1);
  surface.floor=(a,b)=>{
    if(!mesh)return;
    return deckAt((a-x)*c+(b-z)*s,(b-z)*c-(a-x)*s);
  };
  function block(l,r,t,b,y,h){
    const p=centre((l+r)/2,0,y);
    bounds.push(footprint(p,(r-l)/2,t,b,h));
  }
  function* build(){
    const kit=workshop(T,128,[487,33,0,0]);
    kit.place(0,0,0,angle);
    landing(kit,block);yield;
    hull(kit);yield;
    cabin(kit);yield;
    decks(kit,block);equipment(kit);yield;
    marker(kit,block);yield;
    const geo=kit.finish(),map=paint(T);
    const mat=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide});
    mesh=new T.Mesh(geo,mat);
    mesh.name='KP Bipa sightseeing pier';
    mesh.position.set(x,0,z);
    mesh.receiveShadow=true;mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const job=build();
  const ready=Promise.resolve().then(()=>{
    if(gone)return;
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    mesh.geometry.dispose();mesh.material.map.dispose();mesh.material.dispose();
    mesh=null;
  }};
}
