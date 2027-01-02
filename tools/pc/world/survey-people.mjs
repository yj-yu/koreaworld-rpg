// The inspection player wears a game demo preset. Other outfits are built
// only from the synthetic street in the isolated inspection session.
// Store immutable template files once per content hash. At staging time the
// reader binds each private copy to the session ID of its own camera.
import { createHash } from 'node:crypto';
import { mkdtempSync,readFileSync,rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { faceTable } from './faces.mjs';
import { crowdTables } from './layers.mjs';
import { dresser } from './dresser.mjs';
import { publish } from './protocol.mjs';
import { travelClothes } from './player.mjs';

function save(folder,name,bytes) {
  const hash=createHash('sha256').update(bytes).digest('hex');
  publish(join(folder,hash+'-'+name),bytes);
  return hash;
}

export async function fitSurveyWalkers(frame,read,styles=false,compact=false) {
  const {fitPerson}=await import('./person.mjs');
  const {encodePerson}=await import('./wear.mjs');
  const clothes=[];
  const choices=(frame.candidates??[]).filter(([, ,d])=>d<13)
    .sort((a,b)=>a[2]+a[3]-(b[2]+b[3]) || a[1]-b[1]);
  for (const [actor,token] of choices.slice(0,2)) {
    const fit=read(token);
    if (!fit) continue;
    try {
      const walk=styles?frame.walks?.find(row=>row[0]===actor)?.[1]:0;
      const model=await fitPerson(fit.look,'mini',walk);
      try {
        const {out,expression,finish,handset}=encodePerson(model,1,1,'mini',true,compact);
        if (expression && finish) clothes.push({actor,slot:clothes.length,files:{
          'Outfit.kwo':out,'Expression.kwe':expression,'Palette.kwp':finish,
          ...(handset?{'Handset.kph':handset}:{})
        }});
      } finally { model.dispose(); }
    } catch {
      console.warn('기존 보행자 유지 / Keeping the source walker');
    }
  }
  if (clothes.length) frame.near=clothes.map(({actor,slot})=>[actor,slot,1,frame.actors[actor][0]])
    .sort((a,b)=>a[0]-b[0]);
  return clothes;
}

export function publishSurveyWalkers(folder,clothes) {
  return clothes.map(({actor,slot,files})=>({actor,slot,
    files:Object.fromEntries(Object.entries(files).map(([name,bytes])=>[name,save(folder,name,bytes)]))}));
}

export function surveyPeople(folder) {
  const kits=new Map();
  return async (utc,styles=false)=>{
    const clothes=travelClothes(utc),key=JSON.stringify([clothes,styles]);
    if (kits.has(key)) return kits.get(key);
    const tmp=mkdtempSync(join(tmpdir(),'KOOP-Atlas-Clothes-'));
    const outfit=dresser(tmp,1,'ultra');
    try {
      outfit.set(clothes);
      const {table,faces,walks}=await crowdTables(1,false,styles);
      if (!faces.length || faces.length!==table.readUInt32LE(8)) throw Error('Missing face rig');
      await outfit.idle();
      if (outfit.ready!==1) throw Error('Missing inspection outfit');
      const files={'Citizens.kgc':save(folder,'Citizens.kgc',table),'Faces.kgf':save(folder,'Faces.kgf',faceTable(1,faces))};
      if (walks) files['Walks.kgw']=save(folder,'Walks.kgw',walks);
      for (const name of ['Outfit.kwo','Palette.kwp','Expression.kwe'])
        files[name]=save(folder,name,readFileSync(join(tmp,name)));
      kits.set(key,files);
      return files;
    } finally {
      await outfit.close();
      rmSync(tmp,{recursive:true,force:true});
    }
  };
}
