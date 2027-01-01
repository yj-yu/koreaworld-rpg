import {aftermath} from './north-rice-straw.js';
import {waterlines} from './north-rice-mud.js';
import {loads} from './north-rice-stacks.js';
import {wardrobe} from './north-rice-season.js';
import {workshop} from './north-display-kit.js';
import {parkMesh} from './north-park-kit.js';
import {size,blank} from './north-rice-ink.js';
import {paint} from './north-rice-sheet.js';
import {floor} from './north-rice-tiles.js';
import {edges} from './north-rice-banks.js';
import {rows} from './north-rice-rows.js';

export function* field(T,plots,work){
  const k=workshop(T,size,blank),marks=[];
  for(const p of plots){
    yield* floor(k,p,true);yield* rows(k,p,0);
  }
  marks.push(k.count);
  for(const p of plots)yield* edges(k,p);
  marks.push(k.count);
  for(const p of plots)yield* floor(k,p,false);
  yield* waterlines(k,work);
  marks.push(k.count);
  for(const p of plots)yield* rows(k,p,1);
  marks.push(k.count);
  for(const p of plots)yield* rows(k,p,2);
  marks.push(k.count);
  for(const p of plots)yield* rows(k,p,3);
  marks.push(k.count);
  yield* loads(k,work);
  yield* aftermath(k,work);
  const g=k.finish();
  const cuts=marks.map(v=>g.index.array.indexOf(v));
  let packed,map,ready=false;
  try{
    yield;
    packed=yield* parkMesh(T,g,marks[1]);
    const {first,mesh}=packed;
    yield;
    map=yield* paint(T);
    mesh.name='KP rice fields';
    mesh.material.map=map;mesh.material.alphaTest=.338;
    mesh.castShadow=false;mesh.receiveShadow=true;
    const dress=wardrobe(g,marks,cuts,first);
    dress('bare');
    ready=true;
    return {mesh,dress,dispose(){g.dispose();map.dispose();mesh.material.dispose();}};
  }finally{
    if(!ready){g.dispose();packed?.mesh.material.dispose();map?.dispose();}
  }
}
