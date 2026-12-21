// See the Ikneung and Myeongneung notes in audit/regional-landmarks. Models face the
// approach in local +Z. Vertical offsets follow the sampled game terrain.
import {execFileSync} from 'node:child_process';
import {statSync} from 'node:fs';
import {NodeIO} from '@gltf-transform/core';
import {PNG} from 'pngjs';
import {weld} from '@gltf-transform/functions';
import {createHeritageBuilder,exportHeritageGlb,addBox,addQuad,addTri,addStrut,addPolyFrustum,addBlob} from './heritage-park-kit.mjs';
import {stoneWash} from './stone-wash.mjs';
import {finishStone} from './stone-grain.mjs';
import {register} from './namhansanseong.mjs';

const {sin,cos,PI}=Math,both=[-1,1],stone=0xc1b9a6,pale=0xd1c9b5,dark=0x908a7b,roof=0x484b4c;

export async function buildGrounds({id,name,title,angle,x,z,clear,notes,gate=false,site}){
  const twins=site==='twins',inwon=site==='inwon';
  const centres=twins?[-4.04,4.04]:[0],radius=site?3.67:6.13;
  const points=[],first=gate?-58:-18;
  for(let j=first;j<=18;j+=2)for(let i=-18;i<=18;i+=2)
    points.push([x+i*cos(angle)+j*sin(angle),z-i*sin(angle)+j*cos(angle)]);
  const heights=JSON.parse(execFileSync(process.execPath,['scripts/palaces/sample-dem.mjs'],{input:JSON.stringify(points)}));
  const dem=heights[9-first*19/2];
  function ground(u,v){
    const a=9+u/2,d=(v-first)/2,i=Math.floor(a),j=Math.floor(d),k=19*j+i;
    const mix=n=>heights[n]*(1-a+i)+heights[n+1]*(a-i);
    return mix(k)*(1-d+j)+mix(k+19)*(d-j)-dem;
  }
  const b=createHeritageBuilder({matteOpts:{rough:.91,metal:0}}),coll=[],plat=[];
  const box=(...a)=>addBox(b,...a),quad=(...a)=>addQuad(b,...a),bar=(...a)=>addStrut(b,...a);
  const block=(u,v,w,d,y,h,color)=>box(u-w/2,u+w/2,y,y+h,v-d/2,v+d/2,color);
  const disc=(u,v,y,h,r,t,color,n=8)=>addPolyFrustum(b,{cx:u,cz:v,y0:y,y1:y+h,r0:r,r1:t,sides:n,hex:color});
  const oval=(u,v,y,rx,rz,ry,color,sub=0)=>addBlob(b,{x:u,y,z:v,rx,ry,rz,hex:color,jit:.025,sub});
  const avoid=(u,v,w,d,h)=>coll.push([u-w,u+w,v-d,v+d,h]);
  if(gate){
    const red=0x993d29,edge=0x6d3024;
    for(const s of both){
      const u=s*2.68,y=ground(u,0);
      block(u,0,1.15,.99,y-.34,.48,dark);
      disc(u,0,y+.13,.31,.56,.49,stone);
      disc(u,0,y+.42,6.49-y,.222,.195,red,24);
      disc(u,0,6.89,.21,.225,.224,edge,24);
      avoid(u,0,.5,.5,7.1);
    }
    for(const y of [5.49,6.23]){
      block(0,0,7.17,.24,y,.25,red);
      for(const s of both){
        block(0,s*.125,7.16,.016,y+.028,.018,edge);
        for(const u of [-3.34,-2.24,2.24,3.34])block(u,s*.13,.039,.011,y+.139,.038,edge);
      }
    }
    for(let i=-4;i<=4;i++){
      const u=i*.473,h=7.29-.042*Math.abs(i);
      block(u,0,.094,.108,5.7,(i===0?6.59:h)-5.7,red);
      if(i)disc(u,0,h,.106,.063,.003,edge,4);
    }
    // A single walking surface per run bridges the narrow joints between stones.
    // Platform points use world axes relative to the gate, d follows the terrain.
    function strip(l,r,b,t,d){
      const pts=[[l,b],[r,b],[r,t],[l,t]].map(([u,v])=>[
        +(u*cos(angle)+v*sin(angle)).toFixed(5),+(v*cos(angle)-u*sin(angle)).toFixed(5)]);
      plat.push({pts,d});
    }
    strip(-.99,.28,-61*.717,1.418,.128);
    strip(.28,.94,-61*.717,1.418,.065);
    strip(.94,14.786,-43.5,-42.12,.084);
    strip(14.1,15.46,-54.882,-43.5,.084);
    for(let i=-61;i<2;i++){
      const a=i*.717,d=a+.701;
      for(const [u,w,h] of [[-.99,.27,.128],[.29,.94,.065]]){
        const top=(x,z)=>[x,ground(x,z)+h,z];
        const lower=([x,y,z])=>[x,y-.26,z];
        const pts=[top(u,a),top(u,d),top(w,d),top(w,a)];
        quad(...pts,[0xaba291,0xaaa18b,0xbab3a6,0xacaaa5][(i+12)%4]);
        for(let j=0;j<4;j++){
          const l=pts[j],r=pts[(j+1)%4];
          quad(l,r,lower(r),lower(l),dark);
        }
      }
    }
    // Stone returns at the shrine lead to the eastern steps.
    for(let i=0;i<14;i++){
      const u=.94+i*.99;
      const p=(x,z)=>[x,ground(x,z)+.084,z];
      quad(p(u,-43.49),p(u,-42.12),p(u+.976,-42.12),p(u+.976,-43.49),i%2?stone:0xb7af9d);
    }
    for(let i=0;i<15;i++){
      const v=-43.5-i*.76;
      const p=(x,z)=>[x,ground(x,z)+.084,z];
      quad(p(14.1,v-.742),p(14.1,v),p(15.46,v),p(15.46,v-.742),i%2?stone:0xb7af9d);
    }
    // A circular three-colour samtaegeuk with opposed, hooked spear tips.
    for(let i=0;i<48;i++){
      const point=(j,v)=>[.315*cos(j*PI/24),6.86+.315*sin(j*PI/24),v];
      quad(point(i,-.08),point(i+1,-.08),point(i+1,.08),point(i,.08),edge);
    }
    for(const s of both){
      for(let k=0;k<3;k++){
        const pt=(j,t)=>{
          const r=.315*t,a=(k+j/16)*2*PI/3+1.55*(1-t)**2;
          return [s*r*cos(a),6.86+r*sin(a),s*.08];
        };
        for(let i=0;i<16;i++)for(let j=0;j<8;j++){
          const color=[0xa94532,0x3d6186,0xe4aa45][k],a=j/8,d=(j+1)/8;
          if(j)quad(pt(i,a),pt(i,d),pt(i+1,d),pt(i+1,a),color);
          else addTri(b,pt(0,0),pt(i,d),pt(i+1,d),color);
        }
      }
      bar([s*.14,7.09,0],[s*.241,7.25,0],.039,red);
      bar([s*.241,7.25,0],[s*.241,7.43,0],.039,red);
    }
    disc(0,0,7.15,.34,.057,.048,red);
    disc(0,0,7.47,.14,.082,.002,red,4);
  }else{
    // Rounded grass crown with a skirt embedded into the hillside.
    for(const centre of centres){
      const height=site?ground(centre,0)+2.27:3.55;
      const ring=(i,j)=>{
        const a=i*PI/32,t=j*PI/24,r=radius*cos(t),u=centre+r*cos(a),v=r*sin(a);
        return [u,ground(u,v)*cos(t)**2+height*sin(t)-(j===0?.34:0),v];
      };
      for(let i=0;i<64;i++){
        for(let j=0;j<11;j++)quad(ring(i,j),ring(i,j+1),ring(i+1,j+1),ring(i+1,j),
          [0x628035,0x668437,0x648337,0x668338][(j*17+i*7+i*j)%4]);
        addTri(b,ring(i,11),[centre,height,0],ring(i+1,11),0x668637);
      }
    }
    // Twelve facets with stone rails, capped uprights and short mid supports.
    function rail(i,h){
      if(twins){
        const j=(i+1)%16,a=(j%8-3)*PI/6,u=(j<8?1:-1)*(4.04+4.1*cos(a)),v=(j<8?1:-1)*4.1*sin(a);
        if(j%8===7){const end=j===7?4.1:-4.1;return [0,ground(0,end)+h,end];}
        return [u,ground(u,v)+h,v];
      }
      const a=(i+.5)*PI/6,r=site?4.07:6.51,u=r*cos(a),v=r*sin(a);
      return [u,ground(u,v)+h,v];
    }
    const pts=[];
    for(let i=0;i<(twins?16:12);i++){
      const [u,y,v]=rail(i,0);
      disc(u,v,y-.22,1.09,.174,.135,stone);
      disc(u,v,y+.85,.135,.199,.171,pale);
      disc(u,v,y+.976,.21,.166,.03,stone);
      for(const h of [.1,.72])bar(rail(i,h),rail(i+1,h),h===.1?.119:.078,pale);
      const [a,d,e]=rail(i+1,0);
      disc((u+a)/2,(v+e)/2,(y+d)/2,.72,.068,.059,dark);
      if(site)disc(u,v,y+.75,.1,.194,.188,dark);
      // Extend the collision outline past the .199 m post caps. The
      // straight runs on the twin enclosure share a centre post.
      const centre=twins&&Math.abs(u)>1?Math.sign(u)*4.04:0;
      const r=site?Math.hypot(u-centre,v):6.51,scale=(r+.21)/r;
      pts.push([+(centre+(u-centre)*scale).toFixed(5),+(v*scale).toFixed(5)]);
    }
    coll.push({pts,h:site?2.27:3.55});
    // Angled rear wall. Sample each section so its footing never floats.
    const corners=twins?[[-11.8,6],[-11.8,-5.4],[-7,-9.1],[7,-9.1],[11.9,-5.4],[11.9,6]]:
      inwon?[[-8,6],[-8,-4.5],[-4.3,-7.9],[4.3,-7.9],[8,-4.5],[8,6]]:[[-9.92,11],[-9.92,-4.8],[-7.03,-9.5],[6.85,-9.5],[9.93,-4.8],[9.93,11]];
    for(let i=1;i<corners.length;i++){
      const [a,c]=corners[i-1],[d,e]=corners[i],len=Math.hypot(d-a,e-c),n=Math.round(len/.64);
      const point=(j,h,k=0)=>{
        const u=a+(d-a)*j/n,v=c+(e-c)*j/n;
        return [u+k*(e-c)/len,ground(u,v)+h,v-k*(d-a)/len];
      };
      for(let j=0;j<n;j++){
        for(const s of both){
          for(let k=0;k<5;k++){
            const l=j+(k%2)*.27,r=Math.min(n,l+.93),h=.073+.193*k;
            quad(point(l,h,s*.245),point(r,h,s*.245),point(r,h+.154,s*.245),point(l,h+.154,s*.245),
              [0x908b80,0xaaa397,0x958f81][(j*7+k)%3]);
          }
          quad(point(j,-.49,s*.235),point(j+1,-.49,s*.235),point(j+1,1.14,s*.235),point(j,1.14,s*.235),j%3?stone:0xafa896);
          quad(point(j,1.14,s*.37),point(j+1,1.14,s*.37),point(j+1,1.38),point(j,1.38),roof);
          for(let k=0;k<2;k++)bar(point(j+k/2,1.38),point(j+k/2,1.14,s*.38),.041,0x56555a);
        }
        const [u,y,v]=point(j+.5,1.38);
        avoid(u,v,.34,.34,y);
      }
    }
    for(const s of both){
      // Pairs of sheep and tigers face outwards beyond the stone enclosure.
      const guardians=twins?[[6,-6,false],[9.45,-3,true],[9.6,.25,false],[9.5,3.7,true]]:
        inwon?[[3.7,-5.75,false],[5.69,-3,true],[5.95,.4,false],[5.76,3.54,true]]:[[5.36,-7.8,false],[8.05,-4.4,true],[8.13,.51,false],[7.89,5.7,true]];
      for(const [u,v,tiger] of guardians){
        const x=s*u,y=ground(x,v);
        block(x,v,1.4,.69,y-.32,.44,dark);
        oval(x,v,y+.43,.64,.285,.33,stone,1);
        oval(x+s*.43,v,y+.73,.236,.215,.247,pale,1);
        for(const k of both){
          oval(x+s*.464,v+k*.17,y+.91,.071,.069,.115,dark);
          if(!tiger)oval(x+s*.368,v+k*.191,y+.81,.123,.07,.122,stone);
          bar([x+s*.19,y+.33,v+k*.19],[x+s*.6,y+.21,v+k*.18],.078,pale);
        }
        avoid(x,v,.71,.37,y+.93);
      }
      const u=s*(twins?8.43:inwon?4.9:5.75),v=site?5.56:7.28,y=ground(u,v);
      block(u,v,.83,.83,y-.32,.55,dark);
      disc(u,v,y+.2,2.34,.202,.185,stone);
      disc(u,v,y+2.52,.22,.283,.29,pale);
      disc(u,v,y+2.74,.32,.267,.025,stone);
      avoid(u,v,.4,.4,y+3.06);
      for(const warrior of [false,true]){
        const x=s*(twins?8.2:5.03),z=site?(warrior?12.8:8.4):(warrior?14:10),h=ground(x,z);
        block(x,z,1.24,1.31,h-.53,.67,dark);
        disc(x,z,h+.135,1.6,.581,.363,stone,12);
        oval(x,z,h+1.52,.372,.522,.42,stone,1);
        oval(x,z,h+2.04,.32,.307,.439,pale,1);
        for(const k of both){
          oval(x-s*.139,z+k*.42,h+1.32,.281,.189,.418,stone,1);
          bar([x-s*.19,h+1.26,z+k*.43],[x-s*.57,h+1.37,z+k*.075],.147,pale);
          bar([x-s*.31,h+2.13,z+k*.05],[x-s*.293,h+2.15,z+k*.17],.022,dark);
        }
        // Carved robe borders dip towards the front. The curved band under
        // the sleeves continues behind the belt on both sides.
        for(let j=0;j<3;j++){
          const pt=i=>{
            const a=i*PI/9,r=.56-j*.042;
            return [x-s*r*cos(a),h+.31+.27*j+.135*sin(a),z+r*sin(a)];
          };
          for(let i=0;i<18;i++)bar(pt(i),pt(i+1),.025,j===1?dark:pale);
        }
        for(const k of both){
          oval(x,z+k*.287,h+2.048,.088,.071,.135,stone,1);
          bar([x-s*.286,h+2.069,z+k*.055],[x-s*.262,h+2.077,z+k*.151],.014,0x6c665d);
          bar([x-s*.49,h+1.32,z+k*.287],[x-s*.22,h+.82,z+k*.399],.051,pale);
          oval(x-s*.54,z+k*.067,h+1.39,.084,.094,.102,pale,1);
          for(let i=0;i<3;i++){
            const y=h+1.4+i*.069;
            bar([x-s*.42,y,z+k*.376],[x-s*.147,y-.45,z+k*.537],.019,dark);
          }
        }
        bar([x-s*.31,h+1.939,z-.096],[x-s*.31,h+1.939,z+.096],.014,0x716a5d);
        oval(x-s*.221,z,h+1.812,.143,.164,.179,stone,1);
        oval(x-s*.315,z,h+2.035,.065,.065,.11,stone);
        disc(x,z,h+2.26,.24,.357,.309,dark,12);
        if(warrior){
          oval(x,z,h+2.444,.32,.32,.2,stone,1);
          disc(x,z,h+2.35,.058,.391,.395,pale,12);
          for(let i=0;i<10;i++){
            const a=i*PI/5;
            oval(x+.334*cos(a),z+.334*sin(a),h+2.292,.037,.037,.037,pale);
          }
          disc(x,z,h+2.6,.15,.101,.061,pale);
          bar([x-s*.58,h+.17,z],[x-s*.58,h+1.62,z],.064,dark);
          block(x-s*.58,z,.133,.46,h+1.18,.087,pale);
        }else{
          block(x+s*.076,z,.362,.538,h+2.736,.082,pale);
          block(x+s*.076,z,.323,.489,h+2.41,.41,stone);
          bar([x-s*.58,h+1.16,z],[x-s*.624,h+1.84,z],.081,pale);
        }
        avoid(x,z,.64,.62,h+2.8);
        // Stone horse behind the figure, head facing the central avenue.
        const a=s*(twins?10.05:6.88),t=ground(a,z);
        block(a,z,2.05,.89,t-.52,.61,dark);
        oval(a,z,t+.92,.823,.335,.401,stone,1);
        for(const f of both)for(const k of both)
          bar([a+f*.53,t+.07,z+k*.19],[a+f*.49,t+.92,z+k*.16],.108,stone);
        for(const k of both){
          oval(a-s*.94,z+.167*k,t+1.352,.043,.028,.033,0x655f54);
          bar([a-s*1.01,t+1.464,z+k*.121],[a-s*1.093,t+1.197,z+k*.124],.026,dark);
          for(const f of both){
            const u=a+f*.525,v=z+k*.18;
            disc(u,v,t+.082,.156,.139,.111,dark);
            oval(u,v,t+.448,.118,.109,.134,stone,1);
          }
        }
        for(let j=0;j<7;j++)bar([a-s*(.55-.036*j),t+1.49-j*.069,z-.098],
          [a-s*(.55-.036*j),t+1.49-j*.069,z+.098],.061,dark);
        bar([a-s*.48,t+.86,z],[a-s*.72,t+1.46,z],.216,stone);
        oval(a-s*.858,z,t+1.32,.327,.183,.205,pale,1);
        for(const k of both)disc(a-s*.756,z+k*.097,t+1.45,.221,.063,.014,stone);
        bar([a+s*.725,t+.985,z],[a+s*.86,t+.216,z],.098,dark);
        avoid(a,z,1,.46,t+1.62);
      }
    }
    for(const u of centres){
      const z=site?5.78:7.58,y=ground(u,z);
      block(u,z,2.75,1.84,y-.46,.61,dark);
      for(const s of both)for(const k of both){
        if(site)oval(u+s*.883,z+k*.515,y+.397,.298,.298,.304,stone,1);
        else disc(u+s*.883,z+k*.515,y+.15,.49,.221,.256,stone);
      }
      block(u,z,2.65,1.75,y+.64,site?.34:.195,pale);
      avoid(u,z,1.33,.88,y+(site?.98:.835));
    }
    const v=site?9.52:11.68,h=ground(0,v);
    if(site){
      // Square lamp. Keep the apertures open in both directions. Each
      // roof edge sweeps up at its corners below a smaller gabled crown.
      const slab=(w,y,t,color)=>block(0,v,w,w,h+y,t,color);
      slab(.84,-.36,.45,dark);
      slab(.72,.09,.65,stone);
      slab(.84,.73,.11,pale);
      slab(.62,.84,.23,dark);
      slab(.86,1.07,.53,stone);
      slab(.89,1.06,.052,pale);
      slab(.87,1.58,.05,pale);
      slab(.54,1.63,.06,stone);
      slab(.54,1.91,.11,stone);
      for(const s of both)for(const k of both)block(.183*s,v+.183*k,.174,.174,h+1.68,.24,pale);
      for(let j=0;j<4;j++){
        const pt=(u,y,r)=>[[u,h+y,v+r],[r,h+y,v-u],[-u,h+y,v-r],[-r,h+y,v+u]][j];
        for(const k of both){
          bar(pt(0,1.17,.439),pt(k*.184,1.34,.439),.021,pale);
          bar(pt(k*.184,1.34,.439),pt(0,1.52,.439),.021,pale);
          bar(pt(k*.364,1.11,.435),pt(k*.364,1.6,.435),.028,pale);
          bar(pt(k*.32,.12,.361),pt(k*.238,.43,.361),.037,pale);
          bar(pt(k*.238,.43,.361),pt(k*.32,.72,.361),.037,pale);
        }
        for(let i=-8;i<8;i++){
          const edge=(n,d)=>pt(n*.084,2.07+d+.157*(n/8)**4,.672);
          quad(edge(i,0),edge(i+1,0),edge(i+1,.14),edge(i,.14),stone);
          quad(edge(i,0),pt(i*.034,2,.272),pt((i+1)*.034,2,.272),edge(i+1,0),dark);
          quad(edge(i,.14),edge(i+1,.14),pt((i+1)*.034,2.47,.272),pt(i*.034,2.47,.272),pale);
          const crest=n=>pt(n*.046,2.41+.23*(1-Math.abs(n)/8)**2,.368);
          bar(crest(i),crest(i+1),.04,stone);
          quad(pt(i*.046,2.28,.368),pt((i+1)*.046,2.28,.368),crest(i+1),crest(i),stone);
        }
      }
      slab(.71,2.29,.15,stone);
      disc(0,v,h+2.43,.23,.45,.109,stone);
      oval(0,v,h+2.753,.167,.167,.164,pale,1);
    }else{
      disc(0,v,h-.34,.63,.619,.56,dark);
      disc(0,v,h+.27,.75,.41,.34,stone);
      disc(0,v,h+1,.16,.55,.55,pale);
      for(const s of both)for(const k of both)block(s*.26,v+k*.26,.16,.16,h+1.16,.59,stone);
      disc(0,v,h+1.75,.104,.693,.703,dark);
      disc(0,v,h+1.85,.4,.731,.29,stone);
      disc(0,v,h+2.25,.161,.339,.301,pale);
      oval(0,v,h+2.519,.247,.247,.191,stone,1);
      disc(0,v,h+2.685,.231,.175,.011,pale);
    }
    avoid(0,v,.55,.55,h+2.916);
  }
  const outPath='public/models/heroes/'+id+'.glb';
  const stats=await exportHeritageGlb(b,{prefix:id,outPath});
  const io=new NodeIO(),doc=await io.read(outPath);
  stoneWash(doc,9,18,gate?[.49,.26,.15]:[.29,.28,.245]);
  finishStone(doc);
  // Keep the three pigments of the gate and the crown grass distinct after dark.
  const prim=doc.getRoot().listMeshes()[0].listPrimitives()[0],mat=prim.getMaterial();
  const rgb=prim.getAttribute('COLOR_0'),wash=prim.getAttribute('TEXCOORD_0');
  const tones=[[246,224,187],[255,84,46],[68,125,213],[255,183,51],[103,147,58]];
  const ramp=new PNG({width:128,height:8});
  for(const [j,color] of tones.entries())for(let i=0;i<128;i++)
    ramp.data.set([...color.map(c=>Math.round(c*(i/127)**.455)),255],4*(128*j+i));
  for(let i=0;i<rgb.getCount();i++){
    const [r,g,b]=rgb.getElement(i,[]),[v]=wash.getElement(i,[]);
    const band=g>r*1.22&&g>b?4:b>r*1.7?2:r>g*2?1:g>b*2?3:0;
    wash.setElement(i,[Math.min(.99,v*(band===2?6:band===4?(site?2.05:1.54):1)),(band+.5)/8]);
  }
  mat.getEmissiveTexture().setImage(PNG.sync.write(ramp));
  mat.setEmissiveFactor(gate?[.49,.46,.48]:site?[.41,.415,.44]:[.32,.31,.32]);
  await doc.transform(weld());
  await io.write(outPath,doc);
  execFileSync('node_modules/.bin/gltfpack',['-i',outPath,'-o',outPath,'-kn','-km','-ke','-vp','16','-vt','16','-vn','8']);
  console.log(id,x,z,dem,stats.triangles,statSync(outPath).size,stats.maxY,coll.length);
  register({id,name,gu:'경기 고양시',title:title+', Seooreung, Goyang',
    angle,x,z,dem,L:gate?5:15,clear,stats,coll,plat,r:gate?59:21,exclusionRadius:gate?4:10,notes});
}
