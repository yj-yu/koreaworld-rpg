// Plaza outside Haeju Hotel. The view from the square shows red paving,
// two planting beds, a newspaper case, bare flagpoles and low posts.
// Their spacing, curb widths and planting are estimates.
import {footprint,plotHeight,workshop} from './north-display-kit.js';
import {bicycle} from './north-parked-bike.js';
import {parkMesh} from './north-park-kit.js';

const {PI,abs,sin,cos,min,max,round,floor,ceil,hypot}=Math;
const white=0xffffff,porcelain=0xe0dfd3,light=0xd6d5d0,grey=0x898882;
const slate=0x595b56,iron=0x474b46,ash=0x726a62,wood=0x534537,soil=0x52473d;
const green=0x435d40,fir=0x334b39,leaf=0x5b734c;
const pipe=0x838481,drum=0xd8d2b8,gold=0xb69854;
const red=[32,56,192,144],pale=[280,24,88,92],granite=[404,6,42,18];
const news=[261,140,245,112],bush=[401,36,92,96];
const sides=[-1,1];
const left=-34.347,right=34.233,near=7.546,far=67.41;
const west=-10.737,east=6.434,aisle=22.41,field=32.584;
const lampSites=[[-17.762,35.63],[19.786,35.43],[-30.842,57.29],[30.144,57.332]];
const poles=[-30.526,-26.298,-22.07,-17.842,-13.614];

function* sheet(T){
  const data=new Uint8Array(512*256*4).fill(255);
  const at=(i,j)=>(255-j)*2048+i*4;
  const shade=(col,g)=>col.map(t=>min(255,max(0,t+g)));
  const lip=t=>abs(t-round(t));
  function fill([x,y,w,h],paint){
    for(let i=-3;i<w+3;i++)for(let j=-3;j<h+3;j++){
      const u=(i+.5)/w,v=(j+.5)/h,k=at(x+i,y+j);
      const g=((i*163+j*89+i*j*53+8114)%173-86)*.193;
      const col=paint(u,v,g,i,j);
      data[k]=col[0];data[k+1]=col[1];data[k+2]=col[2];
      if(col[3]!=null)data[k+3]=col[3];
    }
  }
  // Staggered red blocks with clipped corners. The rectangular repeat
  // is an even number of rows so the courses meet at every seam.
  fill(red,(u,v,g)=>{
    const x=10*u,y=8*v;
    let dist=5,code;
    for(let k=-1;k<=1;k++){
      const j=round(y)+k,a=x+(j&1)*.5;
      const l=abs(a-round(a)),m=abs(y-j);
      const d=max(l*2,m*1.6+.8*l);
      if(d<dist){
        dist=d;
        code=((round(a)+80)%10)*13+((j+64)%8)*7;
      }
    }
    const grain=sin(code*23.1)*10+cos(code*47.7)*6;
    const seam=dist>.94?-46:dist>.898?-15:0;
    return shade([164,108,95],g*.76+grain+seam);
  });
  // Continue each paving pattern into the margin. Without it the white
  // backing shows through the mip levels at glancing angles.
  function repeat([x,y,w,h],padding){
    for(let i=-padding;i<w+padding;i++)for(let j=-padding;j<h+padding;j++){
      if(i>=0&&i<w&&j>=0&&j<h)continue;
      const a=at(x+(i+w)%w,y+(j+h)%h);
      data.copyWithin(at(x+i,y+j),a,a+4);
    }
  }
  repeat(red,32);
  yield;
  fill(pale,(u,v,g)=>{
    const d=min(lip(u*2),lip(v*2)),i=floor(u*2)+3*floor(v*2);
    return shade([148,144,134],g*.64+4*cos(17*i)-(d<.016?31:0));
  });
  repeat(pale,22);
  fill(granite,(u,v,g)=>shade([185,179,166],g*1.744+sin(35*u+4*v)*5));
  yield;
  // Nine-pixel headings for the five illustrations in the case.
  const type={
    해:[69,229,5,501,7,229,277,277,229],
    주:[254,16,40,198,0,511,16,16,16],
    농:[128,128,254,16,511,0,124,130,124],
    공:[254,2,18,18,511,0,124,130,124],
    장:[500,68,167,276,4,124,130,130,124],
    학:[68,500,231,276,228,0,254,2,2],
    교:[254,2,2,2,2,74,72,72,511],
    마:[4,500,276,276,279,276,276,500,4],
    을:[124,130,124,511,254,2,254,128,254],
    소:[16,16,40,68,130,0,16,16,511],
    식:[66,66,162,274,2,0,254,2,2]
  };
  const {해,주,농,장,공,학,교,마,을,소,식}=type;
  const titles=[[해,주,소,식],[농,장,소,식],[공,장,소,식],[학,교,소,식],[마,을,소,식]];
  fill(news,(u,v,g)=>{
    const x=u*5-floor(u*5),y=v*2-floor(v*2);
    const p=floor(u*5)+floor(v*2)*5;
    const margin=x<.047||x>.948||y<.036||y>.952;
    let col=[224,220,206];
    if(margin)col=[151,165,154];
    else if(x>.091&&x<.915&&y>.058&&y<.921){
      const strong=p%3===1?[138,52,39]:[44,57,57];
      if(y<.241){
        const a=floor(x*49)-5,b=floor(y*56)-4;
        if(p<5){
          const letter=titles[p][floor(a/10)];
          if(letter&&b>=0&&b<9&&a%10<9&&(letter[b]&(256>>(a%10))))col=strong;
        }else if(lip(y*18)<.345&&lip(x*17)<.41&&x<.89-lip(y*9)*.36)col=strong;
      }else if(y<.275)col=y<.257?strong:col;
      else if((p%2===0?x<.62:x>.428)&&y<.589){
        const q=x-(p%2? .428:.1);
        if(p===1||p===6||p===8){
          col=y>.447+.061*sin(17*q)?[73,95,62]:[137,157,166];
          if(y>.493)col=lip(q/(y-.402)*2)<.269?[135,142,79]:[87,122,68];
        }else if(p===2||p===5){
          const flue=abs(q-.351)<.024||abs(q-.434)<.023;
          col=y>.489+.024*sin(53*q)?[86,94,91]:flue&&y>.301?[156,80,48]:[144,169,180];
        }else if(p===0||p===3||p===7){
          const roof=p===3? .392+.164*abs(q-.256):.392+sin(q*9)*.064;
          col=y>roof?(lip(q*21)<.34&&lip(y*26)<.28?[65,80,88]:[173,121,83]):[111,149,172];
        }else col=y>.5-.043*sin(8*q)?[52,97,130]:y>.441+.052*sin(13*q)?[176,160,125]:[143,170,185];
      }else{
        // Ragged columns and short subheadings on the lower half.
        const r=floor(y*21),a=x*3-floor(x*3);
        if(r===14&&a>.05&&a<.887)col=strong;
        else if(r!==13&&lip(y*21)<.302&&a>.088&&a<.907+.073*sin(r*17+p)
          &&lip(x*21+y*3)>.091)col=[63,65,60];
      }
    }
    return shade(col,g*.419);
  });
  yield;
  fill(bush,(u,v,g)=>{
    const a=u*2-1,b=v*2-1,t=Math.atan2(b,a);
    const inside=hypot(a,b)+.08*sin(t*17)+.017*g<.805;
    const n=g*2.31+sin(u*74+v*17)*12;
    return [...shade([211,218,191],n-17*v),inside?255:0];
  });

  const map=new T.DataTexture(data,512,256);
  map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=true;
  map.anisotropy=4;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.needsUpdate=true;return map;
}

// Fit the paving to the 10 m terrain triangles. Retain the heights of
// every corner to put the player on the visible triangle, even on the
// roughly three metre drop across the square.
function* paving(kit,read){
  const cells=[];
  function* area(l,r,a,b,h,art){
    const nx=ceil((r-l)/3.411)*2,nz=ceil((b-a)/2.673)*2;
    const dx=(r-l)/nx,dz=(b-a)/nz,I=nx+1;
    const levels=new Float32Array(I*(nz+1));
    const point=(i,j)=>{
      const u=l+dx*i,v=a+dz*j;
      const y=levels[j*I+i]=read(u,v)+h;
      return [u,y,v];
    };
    const [x,y,w,d]=art;
    for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
      const p=point(i,j+1),q=point(i+1,j+1),t=point(i+1,j),s=point(i,j);
      const uv=[x+(i%2)*w*.5,y+(1-j%2)*d*.5,w*.5,d*.5];
      kit.face(p,q,t,s,white,uv);
      function kerb(A,B){
        const low=([u,y,v])=>[u,y-h-.053,v];
        kit.face(B,A,low(A),low(B),grey);
      }
      if(!i)kerb(s,p);
      if(!j)kerb(t,s);
      if(i===nx-1)kerb(q,t);
      if(j===nz-1)kerb(p,q);
      if(i===nx-1&&j%8===7)yield;
    }
    cells.push((u,v)=>{
      if(u<l-1e-6||u>r+1e-6||v<a-1e-6||v>b+1e-6)return;
      const f=max(0,(u-l)/dx),g=max(0,(v-a)/dz);
      const i=min(nx-1,floor(f)),j=min(nz-1,floor(g));
      const k=i+j*I,t=f-i,z=g-j;
      return t+z>1?levels[k+I]*(1-t)+levels[k+I+1]*(t+z-1)+levels[k+1]*(1-z)
        :levels[k]*(1-t-z)+levels[k+1]*t+levels[k+I]*z;
    });
  }
  yield* area(left,west,near,aisle,.119,red);
  yield* area(east,right,near,aisle,.119,red);
  yield* area(west,east,near,aisle,.035,pale);
  yield* area(left,right,aisle,field,.035,pale);
  yield* area(left,right,field,far,.054,red);
  return (u,v)=>{
    for(const cell of cells){
      const h=cell(u,v);
      if(h!=null)return h;
    }
  };
}

function lamp({barrel,face}){
  barrel(0,0,[[-.133,.178,slate],[.034,.189,grey],[.523,.109,grey],[.541,.113,slate],
    [.618,.086,pipe],[.636,.066,pipe],[2.893,.044,iron],[2.945,.072,iron],
    [3.011,.169,slate],[3.042,.169,grey],[3.061,.135]],9);
  function at(j,h,r){
    const a=-j*PI/6;
    return [cos(a)*r,h,sin(a)*r];
  }
  const lit=[480,25,0,0];
  for(let j=0;j<12;j++){
    face(at(j,3.04,.123),at(j+1,3.04,.123),at(j+1,3.134,.256),at(j,3.134,.256),drum,lit,.821);
    face(at(j,3.134,.256),at(j+1,3.134,.256),at(j+1,3.312,.271),at(j,3.312,.271),porcelain,lit);
  }
  barrel(0,0,[[3.309,.282,light],[3.347,.287,grey],[3.408,.083,pipe],
    [3.431,.073,pipe],[3.491,.026]],12);
}

function flagpole({barrel,box},i){
  const h=11.526+(i===2? .356:0);
  barrel(0,0,[[-.141,.196,grey],[.123,.182,light],[.176,.098,pipe],
    [.689,.096,porcelain],[.713,.071,light],[h,.049,gold],[h+.078,.072,gold],
    [h+.15,.024]],7);
  box(.103,1.715,0,.128,.044,.032,pipe);
  box(.167,(h+1.715)/2,0,.013,h-1.715,.014,light);
}

function guidePost({barrel}){
  barrel(0,0,[[-.068,.163,slate],[.071,.199,grey],[.57,.108,light],
    [.605,.107,porcelain],[.668,.049]],7);
}

// Five boards under one low canopy. The printed blocks give the layout
// of a public display, with no claim about the papers shown that day.
function casework({box,front}){
  for(const k of sides){
    box(2.607*k,.467,0,.196,1.247,.294,grey);
    box(2.607*k,.105,0,.401,.236,.483,slate);
    box(3.273*k,1.632,0,.217,1.939,.482,light);
    front(3.273*k,1.623,.243,.114,1.764,porcelain);
  }
  box(0,1.638,-.057,6.501,1.663,.181,slate);
  box(0,2.629,0,7.176,.161,1.318,light);
  box(0,2.711,0,7.261,.058,1.416,grey);
  box(0,2.498,0,6.769,.132,.61,porcelain);
  box(0,.765,0,6.678,.197,.521,white,granite);
  box(0,.865,0,6.551,.058,.565,porcelain);
  front(0,1.657,.045,6.331,1.508,white,news);
  for(let i=1;i<5;i++)box((i-2.5)*1.264,1.654,.131,.062,1.546,.184,light);
  for(let j=-3;j<=3;j++)box(j*.877,1.627,-.164,.721,1.068,.062,j%2?grey:pipe);
}

// Low striped edges, a recessed bed and a higher row of evergreens.
// Set the posts into the paving instead of levelling the ground.
function planting(kit,place,index,clumps){
  const {box,barrel,face}=kit;
  const [l,r]=index===0?[-32.243,-11.876]:[7.711,23.906];
  place((l+r)*.5,9.068,r-l+.13,2.058,1.929);
  const n=ceil((r-l)/.536),w=(r-l)/n;
  for(let i=0;i<n;i++){
    const u=l+w*(i+.5);
    place(u,9.068);
    box(0,.069,0,w+.004,.21,1.839,soil);
    for(const k of sides){
      const paint=i%2?slate:porcelain;
      box(0,.091,k*.972,w+.006,.24,.164,paint);
    }
    if(!i||i===n-1)box((i?1:-1)*w*.5,.081,0,.142,.246,2.067,light);
  }
  for(const i of [2,6]){
    const u=l+(i+.42)*(r-l)/8;
    place(u,9.251);
    const h=1.711+.173*sin(u*24);
    barrel(0,0,[[.13,.067,wood],[.861,.049,wood],[h,.028]],5);
    for(let j=0;j<6;j++){
      const t=j*2.4,d=sin(t)*.633,f=cos(t)*.633;
      const x=.017*sin(t+1.567),z=.017*cos(t+1.567);
      const y=1.431+j*.085,a=h+.818+.21*sin(t);
      face([-x,y,-z],[x,y,z],[d+x*.37,a,f+z*.37],[d-x*.37,a,f-z*.37],ash);
      clumps.push([u+d,a,9.251+f,.947,j*2.19,leaf,true]);
    }
  }
  for(let i=0;i<28;i++){
    const u=l+.54+(r-l-1.08)*i/27,v=9.053+.29*sin(i*5.51);
    const h=.79+.144*cos(u*4)+(i%11===0? .64:0);
    clumps.push([u,h,v,.66+.24*cos(u*1.975),i*3.72,i%4===1?fir:green,false]);
  }
}

function shrub(kit,[,h,,r,t,color,high]){
  for(let j=0;j<(high?6:5);j++){
    const a=t+j*2.41,c=cos(a),s=sin(a);
    const x=s*r*.372,z=c*r*.372,w=r*(.914+.16*cos(a)),y=high?h-.25:h*.58;
    const lean=.48*cos(a*3);
    const mark=(u,d)=>[x+c*u-s*d*lean,y+d,z+s*u+c*d*lean];
    const v=high? .791:h*.624;
    kit.face(mark(-w,-v),mark(w,-v),mark(w,v),mark(-w,v),color,bush,.618);
  }
}

// Two anonymous readers, as seen from the opposite side of the square.
// The nearer reader has a cloth cap, the other carries a document case.
function reader(kit,cap){
  const hair=cap?0x51473f:0x28252a,skin=cap?0xbb8969:0xc99573;
  const coat=cap?0x656a6a:0x334454,pants=cap?0x383e48:0x34343d;
  const shoe=0x272a2a,felt=0x343b41,trim=0x22252a,caseLeather=0x664231;
  const a=cap? .076:-.118,c=cos(a),s=sin(a),stature=cap?1:.968;
  const point=(u,h,v)=>[c*u-s*v,h*stature,s*u+c*v];
  function section(rows,n=8){
    let last;
    for(const [u,h,v,w,d,col] of rows){
      const row=[];
      for(let i=0;i<n;i++){
        const t=-2*PI*i/n;
        row.push(point(u+w*cos(t),h,v+d*sin(t)));
      }
      if(last)for(let i=0;i<n;i++){
        const j=(i+1)%n;
        kit.face(last[i],last[j],row[j],null,col,null,.86);
        kit.face(last[i],row[j],row[i],null,col,null,.86);
      }
      last=row;
    }
    const [u,h,v,,,col]=rows[rows.length-1];
    for(let i=0;i<n;i++)kit.face(point(u,h,v),last[i],last[(i+1)%n],null,col);
  }
  for(const sign of sides){
    const u=sign*.117,v=sign*(cap? .062:-.086);
    section([[u,-.02,v-.041,.08,.154],[u,.032,v-.042,.081,.156,trim],
      [u,.084,v-.041,.079,.146,shoe],[u,.115,v,.07,.083,shoe]]);
    section([[u,.076,v,.093,.105],[u,.293,v+.014,.086,.084,pants],
      [u,.425,v-.04,.073,.079,pants],[u,.488,v-.038,.071,.082,shoe],
      [u,.732,v*.48,.097,.104,pants],[u*.903,.902,0,.109,.112,pants]]);
  }
  section([[0,.781,.014,.19,.139],[0,.807,.015,.199,.146,trim],
    [0,.853,.019,.205,.152,coat],[0,1.042,-.009,.184,.126,coat],
    [.019,1.263,-.058,.229,.143,coat],[.02,1.366,-.063,.232,.148,coat],
    [.018,1.433,-.077,.164,.118,coat],[.017,1.456,-.072,.109,.093,felt]],10);
  section([[.022,1.406,-.087,.064,.056],[.03,1.489,-.125,.069,.071,skin],
    [.028,1.497,-.151,.074,.106,skin],[.028,1.575,-.147,.096,.117,skin],
    [.026,1.637,-.143,.101,.113,skin],[.023,1.681,-.145,.089,.104,hair],
    [.021,1.713,-.14,.069,.084,hair],[.02,1.726,-.133,.022,.04,hair]],10);
  section([[.024,1.532,-.079,.081,.054],[.025,1.612,-.091,.105,.083,hair],
    [.025,1.653,-.097,.098,.073,hair]]);
  for(const sign of sides){
    kit.box(...point(.027+sign*.043,1.602,-.25),.024,.012,.014,shoe);
    kit.box(...point(.028+sign*.091,1.576,-.143),.027,.055,.031,skin);
  }
  kit.box(...point(.027,1.571,-.264),.03,.041,.034,skin);
  if(cap){
    section([[.021,1.626,-.144,.115,.131],[.021,1.669,-.14,.123,.139,felt],
      [.016,1.721,-.124,.113,.115,coat],[.007,1.748,-.112,.067,.081,coat]],10);
    section([[.025,1.62,-.26,.102,.097],[.025,1.638,-.259,.108,.112,felt]]);
  }
  // Join tapered sleeves to the cuffs, even when the arm is extended.
  function sleeve(rings){
    let last;
    for(let i=0;i<rings.length;i++){
      const [x,y,z,r,color]=rings[i];
      const p=rings[max(0,i-1)],q=rings[min(i+1,rings.length-1)];
      const a=q[0]-p[0],b=q[1]-p[1],d=q[2]-p[2];
      const len=hypot(a,b,d),side=hypot(b,d);
      const row=[];
      for(let j=0;j<8;j++){
        const t=j*PI/4,l=r*cos(t),k=r*sin(t);
        row.push(point(x+l*side/len,y-l*a*b/(len*side)+k*d/side,z-l*a*d/(len*side)-k*b/side));
      }
      if(last)for(let j=0;j<8;j++){
        const k=(j+1)%8;
        kit.face(last[j],last[k],row[k],null,color,null,.847);
        kit.face(last[j],row[k],row[j],null,color,null,.847);
      }
      last=row;
    }
  }
  // Hands folded behind the back and one finger on the lower row.
  for(const sign of sides){
    const x=sign*.23;
    const start=[[x*.867,1.331,-.062,.071],[x,1.291,-.052,.083,coat]];
    if(cap){
      const h=sign>0? .929:.874,u=sign*.011;
      sleeve([...start,[x*1.131,1.07,.113,.071,coat],[x*.471,h+.051,.193,.061,coat],
        [x*.289,h+.023,.213,.052,felt],[u,h,.22,.04,skin],[u-sign*.037,h-.026,.206,.021,skin]]);
    }else if(sign<0){
      sleeve([...start,[x*1.218,1.065,-.031,.066,coat],[-.282,.919,-.059,.059,coat],
        [-.281,.874,-.062,.057,felt],[-.28,.823,-.067,.049,skin],[-.28,.774,-.066,.032,skin]]);
    }else{
      sleeve([...start,[.269,1.113,-.246,.07,coat],[.277,1.109,-.312,.063,coat],
        [.285,1.134,-.498,.054,coat],[.282,1.147,-.527,.054,felt],
        [.282,1.154,-.578,.047,skin],[.282,1.157,-.612,.021,skin]]);
      kit.box(...point(.269,1.162,-.634),.022,.029,.097,skin);
    }
    // Lapels and a folded collar seen over the shoulders.
    const shade=cap?0x515454:0x293749;
    const p=point(.019,1.386,.053),q=point(.019+sign*.103,1.438,-.032);
    kit.face(p,point(.019+sign*.107,1.367,.04),q,null,shade);
    kit.face(p,q,point(.019,1.458,.023),null,shade);
  }
  if(!cap){
    const x=-.28;
    kit.box(...point(x,.529,-.059),.098,.311,.463,caseLeather);
    kit.box(...point(x,.66,-.059),.116,.079,.464,wood);
    for(const k of sides){
      kit.box(...point(x,.737,-.059+k*.087),.032,.112,.019,caseLeather);
      kit.box(...point(x-.069,.619,-.059+k*.166),.029,.052,.044,gold);
    }
    kit.box(...point(x,.78,-.059),.039,.036,.189,wood);
  }
}

// A small, unfiltered mask lights the shades without a second mesh.
function lanterns(T){
  const pixels=new Uint8Array(32*16*4);
  for(let x=29;x<31;x++)pixels.fill(255,(14*32+x)*4,(14*32+x+1)*4);
  const map=new T.DataTexture(pixels,32,16);
  map.needsUpdate=true;
  return map;
}

export function createScenery({T,scene,sites:[site],terrain,collider}){
  const {x,z,y,angle}=site,tx=floor(x/1000),tz=floor(z/1000);
  const a=angle*PI/180,c=cos(a),s=sin(a),bounds=[];
  const surface=footprint(site,34.5,near,far,.24);
  let mesh,pavement,cut,first,job,day,season,gone=false,stage='summer';
  surface.floor=(px,pz)=>{
    if(!mesh)return;
    const u=c*(px-x)+s*(pz-z),v=c*(pz-z)-s*(px-x);
    const d=pavement(u,v);
    if(d!=null)return y+d;
  };
  function watch(read,hour,now=Date.now()){
    if(!mesh)return;
    mesh.material.emissiveIntensity=hour!=null&&(hour<6||hour>=18)?1.41:0;
    const today=floor((now+32400000)/86400000);
    if(!read||today===day&&read===season)return;
    season=read;day=today;
    const {k}=read(now,site.lat,y);
    if(k===stage)return;
    stage=k;
    const g=mesh.geometry;
    g.setDrawRange(0,k==='bare'?cut:g.index.count);
    if(k==='bare')return;
    const rgb=g.attributes.color;
    const tone=new T.Color(k==='autumn'?0xd4933f:k==='summer'?leaf:0x9dba63);
    for(let j=first;j<rgb.count;j++){
      const w=(j-first)%4<2? .618:1;
      rgb.setXYZ(j,tone.r*w,tone.g*w,tone.b*w);
    }
    rgb.clearUpdateRanges();
    rgb.addUpdateRange(first*3,(rgb.count-first)*3);
    rgb.needsUpdate=true;
  }
  function* build(tile){
    const kit=workshop(T,256,[499,16,0,0]),clumps=[];
    const level=plotHeight(tx,tz,tile);
    kit.place(0,0,0,angle);
    pavement=yield* paving(kit,(u,v)=>level(x+c*u-s*v,z+s*u+c*v)-y);
    function place(u,v,w=0,d=0,h=0){
      const ox=c*u-s*v,oz=s*u+c*v,ground=pavement(u,v);
      kit.place(ox,ground,oz,angle);
      if(w){
        const p={x:x+ox,z:z+oz,y:y+ground,angle};
        const b=footprint(p,w*.5,-d*.5,d*.5,h);
        if(w>10)b.low-=.36;
        bounds.push(b);
      }
    }
    for(const [u,v] of lampSites){
      place(u,v,.336,.336,3.482);
      lamp(kit);
    }
    for(const [i,u] of poles.entries()){
      place(u,16.149,.264,.264,11.54);
      flagpole(kit,i);
    }
    yield;
    for(const [l,r] of [[-31.684,-12.167],[8.189,23.231]]){
      for(let i=0;i<=5;i++){
        place(l+(r-l)*i/5,10.621,.297,.297,.658);
        guidePost(kit);
      }
    }
    place(28.733,11.448,6.754,.613,2.743);
    casework(kit);
    place(30.892,12.057,1.86,.587,1.17);
    kit.place(0,0,0,angle);
    bicycle(kit,pavement,30.892,12.057,0x325969);
    yield;
    place(26.672,12.431,.632,.533,1.757);
    reader(kit,true);
    place(28.882,12.412,.715,.577,1.684);
    reader(kit,false);
    yield;
    for(let i=0;i<2;i++){
      planting(kit,place,i,clumps);
      yield;
    }
    // Leave the shrubs green. Only the four taller crowns turn and fall.
    for(const high of [false,true]){
      if(high)first=kit.count;
      for(const b of clumps){
        if(b[6]!==high)continue;
        place(b[0],b[2]);
        shrub(kit,b);
      }
    }
    yield;
    const map=yield* sheet(T);
    const g=kit.finish();
    cut=g.index.array.indexOf(first);
    g.setDrawRange(0,g.index.count);
    const model=yield* parkMesh(T,g,first);
    first=model.first;
    mesh=model.mesh;
    mesh.material.map=map;
    mesh.material.alphaTest=.388;
    mesh.material.emissiveMap=lanterns(T);
    mesh.material.emissive.setHex(0xffc774);
    mesh.material.emissiveIntensity=0;
    mesh.name='KP Haeju Hotel square';
    mesh.position.set(x,y,z);mesh.receiveShadow=true;mesh.castShadow=true;
    mesh.updateMatrix();mesh.matrixAutoUpdate=false;
    scene.add(mesh);
    collider?.addExtra(bounds);
  }
  const ready=terrain(tx,tz).then(tile=>{
    if(gone)return;
    job=build(tile);
    if(globalThis.__koopWork)return globalThis.__koopWork.run(job);
    while(!job.next().done){ /* synchronous source viewer */ }
  });
  return {ready,surface,watch,dispose(){
    if(gone)return;
    gone=true;
    if(!mesh){job?.return();return;}
    collider?.removeExtra(bounds);
    scene.remove(mesh);
    globalThis.__koopRest?.discard(mesh.geometry);
    mesh.geometry.dispose();mesh.material.map.dispose();
    mesh.material.emissiveMap.dispose();mesh.material.dispose();
    mesh=pavement=null;
  }};
}
