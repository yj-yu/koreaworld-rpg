// Seooreung. The transverse shrine faces local +Z. A second roof runs along
// the ceremonial axis. See the shrine audits under audit/regional-landmarks.
import sharp from 'sharp';
import {createHeritageBuilder,addBox,addQuad,addStrut,addEntasisPillar} from './heritage-park-kit.mjs';
import {writeTemple} from './sansa-halls.mjs';
import {palaceLight} from './palace-light.mjs';
import {register} from './namhansanseong.mjs';

export async function buildShrine({id,angle,x,z,dem,name,title,notes,myeong=false,gyeong=false,hong=false}){
  const compact=myeong||gyeong||hong;
  const F=gyeong?1.88:1.65,H=F+3.68,E=H+.72,lip=15.3,L=gyeong||hong?7.5:9.1;
  const b=createHeritageBuilder({waterOpts:{rough:.89,metal:.01}}),coll=[],plat=[],uv=[],flowerUV=[];
  const box=(...a)=>addBox(b,...a),bar=(...a)=>addStrut(b,...a),quad=(...a)=>addQuad(b,...a);
  const stone=0xc8baa1,red=0x783228,green=0x234b43,slate=0x464953,oak=0x4a2921,both=[-1,1];
  const round=n=>+n.toFixed(5);
  function surface(a,d,v,t,h){
    const pts=[[a,v],[d,v],[d,t],[a,t]].map(([u,w])=>[
      round(u*Math.cos(angle)+w*Math.sin(angle)),round(w*Math.cos(angle)-u*Math.sin(angle))]);
    plat.push({pts,slope:[round(h),0,0]});
    coll.push([a,d,v,t,round(h)]);
  }
  function panel(a,c,d,e,l,t,r,h){
    if(quad(a,c,d,e,0xffffff,2))flowerUV.push(l,h,r,h,r,t,l,t);
  }
  // Paving extends well past the front roof. Entrance steps sit on the sides.
  surface(-L,L,-4.25,lip,F);
  box(-L,L,-2.42,F-.02,-4.25,lip,0x776e62);
  for(let j=0;j<20;j++)for(let i=0;i<18;i++){
    const x=(i-9)*L/9,z=-4.25+j*(lip+4.25)/20;
    const a=x+.006,d=x+L/9-.006,v=z+.006,t=z+(lip+4.25)/20-.006;
    quad([a,F,v],[a,F,t],[d,F,t],[d,F,v],
      [0x565658,0x696860,0x656468,0x5b5a57,0x656460][(j*11+i*7+i*j)%5]);
  }
  for(const s of both){
    for(let j=0;j<(myeong?6:9);j++){
      const y=F-j*.46;
      for(let i=0;i<=12;i++){
        const a=-L+(i-.5*(j%2))*2*L/12,d=Math.min(L,a+2*L/12);
        if(s===1&&a<L)box(Math.max(-L,a)+.008,d-.008,y-.451,y,lip-.28,lip+.028+.007*((i+j*3)%5),gyeong&&j>=4?((i+j)%2?0x88816f:0x928a76):j===0?stone:[0xaca287,0x978d7c,0xa19985,0xb2a78f,0x9a927f][Math.floor(2.49+2.48*Math.sin(i*52.17+j*29.53+i*j*.79))]);
        if(compact&&s===-1&&a<L&&j<5){
          const left=Math.max(-L,a)+.01,right=d-.01;
          quad([left,y,-4.29],[right,y,-4.29],[right,y-.44,-4.29],[left,y-.44,-4.29],
            j===0?stone:[0xaaa08a,0xbab098,0xaea597][(i+2*j)%3]);
        }
        const v=-4.25+(i-.5*(j%2))*(lip+4.25)/12;
        if(v<lip)box(s*(L-.18),s*(L+.03),y-.45,y,Math.max(-4.25,v)+.009,
          Math.min(lip,v+(lip+4.25)/12)-.009,(i+j)%3?stone:0xa69d8a);
      }
    }
    if(gyeong||hong){
      // The low side of the slope exposes an extra retaining course.
      for(let i=0;i<8;i++){
        const a=i*L/8,d=(i+1)*L/8;
        box(s*(a+.009),s*(d-.009),F-1.97,F-1.8,lip-.04,lip+.132,stone);
        box(s*(a+.009),s*(d-.009),F-.19,F+.016,lip-.12,lip+.123,0xddd4bc);
      }
      const u=s*(L+.118);
      for(const [v,t] of [[-4.25,3.1],[5.65,lip]]){
        box(s*L,u,F-.19,F+.016,v,t,stone);
        box(s*L,u,F-1.97,F-1.8,v,t,stone);
      }
    }
    const count=hong?(s<0?7:10):gyeong?(s<0?7:16):myeong?(s<0?5:11):(s<0?7:13);
    for(let i=0;i<count;i++){
      const u=s*(L+.38*i),w=u+s*.38,y=F-.19*(i+1),bottom=Math.min(y-1.6,-2.42);
      surface(Math.min(u,w),Math.max(u,w),3.25,5.55,y);
      box(u,w,bottom,y,3.25,5.55,i%2?stone:0xb2aa98);
      for(const z of [3.15,5.65]){
        box(u,w,bottom,y+.07,z-.1,z+.1,0xa09583);
        coll.push([Math.min(u,w),Math.max(u,w),z-.1,z+.1,y+.07]);
      }
    }
    box(s*3.4,s*3.63,F,F+.018,2.6,12.37,stone);
  }
  box(-3.63,3.63,F,F+.018,12.37,12.58,stone);
  function post(u,v){
    box(u-.33,u+.33,F,F+.18,v-.33,v+.33,stone);
    box(u-.253,u+.253,F+.18,F+.35,v-.253,v+.253,0xb4a996);
    addEntasisPillar(b,u,v,F+.35,H,.192,.211,.171,red,12);
    if(gyeong||hong){
      addEntasisPillar(b,u,v,F+.35,F+.82,.198,.205,.206,0xe0d8be,12);
      addEntasisPillar(b,u,v,F+.82,F+.90,.209,.21,.21,0x354d5b,12);
    }
    coll.push([u-.28,u+.28,v-.28,v+.28,H]);
    for(let j=0;j<3;j++){
      const y=H-.19+j*.21,r=.32+.12*j;
      box(u-r,u+r,y,y+.145,v-.14,v+.14,j%2?red:green);
      box(u-.14,u+.14,y+.08,y+.21,v-r,v+r,0x3e6254);
    }
  }
  for(const s of both){
    for(const u of compact?[2.02,5.43]:[2.02,5.43,7.34])for(const z of [-3,3])post(s*u,z);
    for(const z of [7.1,11.28])post(s*2.02,z);
    const beam=compact?5.57:7.47;
    for(const v of [-3,3]){
      const t=v>0?1:-1;
      box(s*2.02,s*5.43,F,H,v-.09,v+.09,oak);
      coll.push([Math.min(s*2.02,s*5.43),Math.max(s*2.02,s*5.43),v-.11,v+.11,H]);
      for(let j=0;j<4;j++){
        const a=s*(2.21+j*.766),d=a+s*.737,z=v+t*.104;
        panel([a,F+.28,z],[d,F+.28,z],[d,H-.29,z],[a,H-.29,z],0,0,.49,.994);
        for(const x of [a,d])bar([x,F+.21,z],[x,H-.24,z],.033,green);
        for(const y of [.37,1.23,2.84])bar([a,F+y,z],[d,F+y,z],.04,green);
      }
      if(s===1)box(-beam,beam,H-.27,H+.21,v-.155,v+.155,green);
      if(s===1)box(-beam,beam,H+.21,H+.41,v-.17,v+.17,red);
    }
    // Low rails with narrow turned balusters close off the side offerings.
    for(const v of [-3.18,3.18]){
      for(let i=0;i<=15;i++){
        const u=s*(2.21+i*.202);
        bar([u,F+.15,v],[u,F+.53,v],.027,oak);
      }
      for(const y of [.14,.54])bar([s*2.13,F+y,v],[s*5.31,F+y,v],.06,oak);
    }
    for(let j=0;j<6;j++){
      const v=-3+j;
      for(let k=0;k<3;k++){
        const u=s*5.595;
        box(u-.023,u+.023,F+.04+k*.29,F+.31+k*.29,v+.012,v+.988,(k+j)%2?0xaba08d:0xb0a892);
      }
    }
    box(s*5.32,s*5.55,F,H,-3,3,red);
    box(s*5.55,s*5.58,F,F+.94,-2.96,2.96,0xada18e);
    coll.push([s*5.43-.13,s*5.43+.13,-3,3,H]);
    box(s*1.89,s*2.15,H-.21,H+.29,2.9,11.52,green);
    box(s*1.85,s*2.19,H+.29,H+.47,2.9,11.52,red);
  }
  // The offering porch remains accessible in front of the closed hall.
  if(hong)for(const v of [-3,3]){
    box(-1.92,1.92,F,H,v-.09,v+.09,oak);
    coll.push([-1.92,1.92,v-.11,v+.11,H]);
    for(const s of both)for(let i=-2;i<2;i++){
      const a=i*.91+.016,d=a+.878,z=v+s*.108;
      panel([a,F+.19,z],[d,F+.19,z],[d,H-.26,z],[a,H-.26,z],0,0,.49,.994);
      for(const x of [a,d])bar([x,F+.14,z],[x,H-.22,z],.038,green);
      for(const y of [.21,.97,1.21,2.87])bar([a,F+y,z],[d,F+y,z],.044,green);
      const u=i<0?d-.11:a+.11;
      box(u-.034,u+.034,F+1.04,F+1.16,z-.045,z+.045,0xb09256);
    }
  }
  for(let j=0;j<=7;j++){
    const v=2.55+1.22*j;
    box(-2.21,2.21,H-.1,H+.22,v-.108,v+.108,oak,0,{bottom:true});
    for(const s of both){
      for(let i=0;i<3;i++){
        const u=s*(1.88-.16*i),y=H-.42+i*.1;
        box(u-.13,u+.13,y,y+.123,v-.16,v+.16,i===1?red:green,0,{bottom:true});
        box(u-.05,u+.05,y+.041,y+.093,v-.163,v+.163,0xbc8b52);
      }
    }
  }
  for(let i=-3;i<=3;i++)box(i*2-.11,i*2+.11,H-.12,H+.32,-3,3,oak,0,{bottom:true});
  // Cut the front roof at the two valleys. The intersecting surfaces share a
  // pitch profile and the same points along both diagonal seams.
  const crest=gyeong||hong?0xe7e1d4:stone;
  const halfPorch=hong?3.84:gyeong?3.53:4.42;
  function roof(branch){
    const A=branch?12.99:compact?7.03:8.91,D=branch?halfPorch:4.94,N=hong||gyeong?(branch?23:19):branch?28:24;
    const map=(u,h,v)=>branch?[v,h,u]:[u,h,v];
    function p(u,t,h=0){
      const lift=branch?Math.max(0,(u-5)/7.99):Math.max(0,(Math.abs(u)-halfPorch)/(hong?3.19:gyeong?3.5:compact?2.61:4.49));
      return map(u,E+(hong?1.72:gyeong?1.44:2.06)*(1-Math.abs(t))**1.48+.28*lift**3+h,t*D);
    }
    function tile(...pts){
      if(quad(...pts,0xffffff,1))for(const [x,,z] of pts)uv.push(...(branch?[z/2.2,x/2.2]:[x/2.2,z/2.2]));
    }
    // Under the eave, a fascia and painted brackets join the rafters.
    for(const s of both){
      const low=branch?4.94:-A;
      for(let i=0;i<32;i++){
        const u=low+(A-low)*i/32,w=u+(A-low)/32;
        if(!branch&&s>0&&Math.abs((u+w)/2)<halfPorch)continue;
        quad(p(u,s,-.08),p(w,s,-.08),map(w*.82,E-.24,s*(branch?2:3)),map(u*.82,E-.24,s*(branch?2:3)),oak);
      }
    }
    const start=branch?0:-A;
    for(const s of both){
      const spans=branch?[1]:s>0?both:[0];
      for(const part of spans){
        function point(f,t){
          const a=branch?4.94*t:part===1?halfPorch*t:start,d=!branch&&part===-1?-halfPorch*t:A;
          return p(a+(d-a)*f,s*t);
        }
        for(let i=0;i<16;i++)for(let j=0;j<8;j++){
          const a=i/16,d=(i+1)/16,t=j/8,q=(j+1)/8;
          tile(point(a,t),point(d,t),point(d,q),point(a,q));
        }
      }
      for(let i=0;i<=2*N;i++){
        const u=start+(A-start)*i/(2*N);
        const limit=branch?Math.min(1,u/4.94):s>0?Math.min(1,Math.abs(u)/halfPorch):1;
        if(limit>=1){
          const top=p(u,s,-.18),inner=map(u*.82,E-.26,s*(branch?2:3));
          bar(inner,top,.082,green);
          bar(top,map(u,top[1],s*(D+.08)),.079,0xc4b9a5);
          if(i>0)bar(p(u-(A-start)/(2*N),s,-.082),p(u,s,-.082),.097,slate);
          const cap=map(u,top[1]+.175,s*(D+.074));
          bar(p(u,s),cap,.081,0x645d53);
        }
        if(!limit)continue;
        for(let j=0;j<8;j++){
          const a=j*limit/8,d=(j+1)*limit/8;
          for(const side of both)quad(p(u,a*s,.078),p(u+side*.076,a*s,.012),
            p(u+side*.076,d*s,.012),p(u,d*s,.078),side===1?0x4b4c53:0x353a41);
        }
      }
      if(branch&&s===-1)continue;
      const u=s*A;
      for(let i=-22;i<22;i++){
        const a=i/22,d=(i+1)/22;
        const low=t=>map(u,H-(gyeong&&branch?.61:compact&&branch?.98:.42)+(gyeong&&branch?.7:compact&&branch?1.05:.52)*Math.abs(t)**2,t*D);
        quad(low(a),low(d),p(u,d),p(u,a),[red,0x96594a,0x845043,0x7d3933][(i+22)%4]);
        bar(low(a),p(u,a),compact?.013:.027,compact?0x68342a:oak);
        if(compact&&branch){
          const [x,y,z]=p(u,a,.015);
          bar([x,y,z+.04],[x,y-.026,z+.235],.083,slate);
        }
        bar(p(u,a,.054),p(u,d,.054),.19,crest);
      }
      for(const k of both)bar(map(u,H+.02,k*D),map(u,E+(hong?1.6:gyeong?1.32:1.94),0),.118,oak);
    }
    for(const s of branch?[1]:both){
      for(const k of both){
        for(let i=0;i<4;i++){
          const t=k*(.61+.09*i),[x,y,z]=p(s*A,t,.18);
          bar([x,y,z],[x,y+.193,z],.096,slate);
          bar([x,y+.16,z],map(s*A,y+.32,t*D+k*.12),.074,slate);
        }
      }
      const [x,y,z]=p(s*A,0,.1);
      bar([x,y,z],map(s*(A+.14),y+.41,0),.149,slate);
    }
    for(let i=0;i<24;i++)bar(p(start+(A-start)*i/24,0,.13),p(start+(A-start)*(i+1)/24,0,.13),.162,crest);
  }
  roof(false);
  roof(true);
  const flowers=compact?Array.from({length:3},(_,i)=>
    '<g transform="translate('+(29+34*i)+' 191)"><path d="M0 -14L14 0L0 14L-14 0Z" fill="#204737" stroke="#997246" stroke-width="2"/><circle r="5" fill="#799d85"/></g>').join(''):'';
  const texture=await sharp(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="256" height="256">'+
    '<defs><pattern id="slats" width="18" height="8" patternUnits="userSpaceOnUse"><rect width="18" height="8" fill="'+(compact?'#9da797':'#172621')+'"/><path d="M0 8V0H18" fill="none" stroke="#477261" stroke-width="5"/></pattern></defs>'+
    '<rect width="256" height="256" fill="#355b50"/><rect x="8" y="41" width="110" height="124" fill="url(#slats)"/>'+
    [20,193,235].map(y=>'<path d="M8 '+y+'h110" stroke="#789381" stroke-width="18"/>').join('')+flowers+'</svg>')).png().toBuffer();
  const stats=await writeTemple({id,b,uv,flowerUV,F,labels:[],finishGeometry:palaceLight({F,H,E,lip,texture})});
  console.log(stats.triangles,stats.bytes,stats.maxY);
  register({id,name,gu:'경기 고양시',title,angle,x,z,dem,L:15,stats,coll,plat,r:21,exclusionRadius:12,notes});
}
