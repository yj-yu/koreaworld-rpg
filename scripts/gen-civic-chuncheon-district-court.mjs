// node scripts/gen-civic-chuncheon-district-court.mjs with Blender 4.3.2 on PATH.
// Retain the mapped L plan, green roofs and hand-drawn Hangul. Front and
// approach based on https://chuncheon.scourt.go.kr/main/new/Main.work and
// https://commons.wikimedia.org/wiki/File:Chuncheon_District_Court-01.jpg
// The official directory lists rooms on 4F. The position of the set-back
// upper room and the rear elevations, finishes and lamps are estimates.
import {execFileSync} from 'node:child_process';
import {mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {registerFiles} from './watermark-assets.mjs';
import {createKit} from './regional-landmarks/gangwon/chuncheon-kit.mjs';
import {createLeveled,exportLeveled} from './lib/leveled-kit.mjs';
import {id,door,posts,top,landing,path,wall,beds,aprons,courtMeta,grade,approachClear} from './regional-landmarks/gangwon/district-court-site.mjs';
import {paint,finish} from './regional-landmarks/gangwon/district-court-light.mjs';

const root=resolve(import.meta.dirname,'..');
const K=createKit({seed:1975,rough:.8});
const L=createLeveled({flat:'all'});
L.b=Object.assign(K.b,{flat:'all'});
L.everyDevice=true;

function roof(){
  const [W,E,N,S,WX,NZ]=wall;
  const off=d=>[[W-d,S+d],[E+d,S+d],[E+d,NZ-d],[WX-d,NZ-d],[WX-d,N-d],[W-d,N-d]];
  const h=11.62;
  K.prism(off(1.28),h,13.25,'#d9d6cd',{top:null,bottom:true});
  K.prism(off(.08),h+.18,h+.25,'#60907f',{sides:false});
  K.prism(off(.95).reverse(),h+.18,13.25,'#cecac0',{top:null,k:.78});
  const P=off(1.28),Q=off(.95);
  P.forEach((a,i)=>K.q(a3(a),a3(P[(i+1)%6]),a3(Q[(i+1)%6]),a3(Q[i]),'#e3dfd9'));
  function a3([x,z]){return [x,13.25,z];}
  K.box(-.8,29.6,h+.24,15.2,-9.2,.6,'#d6d3cb','nsew');
  K.box(-.8,29.6,15,15.2,-9.2,.6,'#86ab93','t');
  for(const z of [-9.2,.35])K.box(-.9,29.7,15.2,15.42,z,z+.32,'#c5c3be','nst');
  for(const [x,z] of [[-12,-5],[-9,-5],[21,-20]])K.cyl(x,z,h+.25,13.84,1.05,1,10,'#aaaead');
  for(let i=0;i<2;i++)K.box(-6+i*2.2,-4.7+i*2.2,h+.25,12.95,-7.6,-6.6,'#b9bcb8');
  K.sign('춘천지방법원',-22.2,11.91,1.06,8.38,'#202933',{weight:.067,gap:.54});
}
function exterior(){
  const tmp=mkdtempSync(join(tmpdir(),'court-'));
  try {
    const src=join(tmp,'plan.json'),dst=join(tmp,'faces.json');
    const slabs=aprons().map(p=>p.face);
    const colors=Object.fromEntries(Object.entries(paint).map(([k,[v]])=>[k,v]));
    writeFileSync(src,JSON.stringify({landing,wall,top,door,posts,beds,path,slabs,colors}));
    execFileSync('blender',['-b','--factory-startup','--disable-autoexec','-t','1','--python-exit-code','1',
      '-P',join(root,'scripts/blender/gen_hero_civic_chuncheon_district_court.py'),'--',src,dst],{stdio:'inherit'});
    for(const [close,colour,a,b,c] of JSON.parse(readFileSync(dst,'utf8')))
      (close?L.d:L.b).pushTri(0,a,b,c,colour);
  } finally {
    rmSync(tmp,{force:true,recursive:true});
  }
}

// Update only this court in the Gangwon source and packed catalogues.
// Other landmarks in these files can contain signed zeroes.
function register(){
  function patch(file,select){
    const target=join(root,file),raw=readFileSync(target,'utf8');
    const [a,b]=select(JSON.parse(raw));
    const old=JSON.stringify(a),i=raw.indexOf(old);
    if(i<0||raw.indexOf(old,i+1)>=0)throw Error(file+' missing unique court row');
    const next=raw.slice(0,i)+JSON.stringify(b)+raw.slice(i+old.length);
    if(next!==raw)writeFileSync(target,next);
  }
  const pick=rows=>[rows.find(p=>p.id===id),courtMeta()];
  patch('scripts/regional-landmarks/gangwon/r3-chuncheon-civic.json',o=>pick(o.landmarks.map(l=>l.meta)));
  patch('public/data/landmarks-meta.json',o=>pick(o.meta));
  const load=f=>JSON.parse(readFileSync(join(root,f),'utf8'));
  const {origin}=load('public/chunks/manifest.json');
  const hero=load('public/data/world-static.json').heroLandmarks.find(h=>h.id===id);
  const path='public/data/landmark-tree-clear.json',data=load(path);
  const marks=approachClear(hero,origin);
  for(const mark of marks){
    const j=data.circles.findIndex(a=>a[3]===mark[3]);
    data.circles[j<0?data.circles.length:j]=mark;
  }
  const prev=readFileSync(join(root,path),'utf8');
  const next=JSON.stringify(data,null,2)+(prev.endsWith('\n')?'\n':'');
  if(prev!==next)writeFileSync(join(root,path),next);
  patch('public/data/korea-atlas.json',({cfg:{pads}})=>{
    const k=pads.findIndex(([x,z,q])=>x===grade[0]&&z===grade[1]&&q===grade[2]);
    return [pads,k<0?[...pads,grade]:pads.with(k,grade)];
  });
}

roof();
exterior();
const result=await exportLeveled(L,id,{root:join(root,'public'),finish});
register();
registerFiles(['public/'+courtMeta().glb]);
console.log(JSON.stringify(result));
