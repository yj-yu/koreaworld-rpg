import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
const epoch=Date.UTC(2019,0,1);
export function museumWards(root){
  const input=JSON.parse(readFileSync(resolve(root,'data/places/museum-wards.json'),'utf8'));
  if(input.source!=='https://www.data.go.kr/data/15017323/standard.do'||
     input.license!=='이용허락범위 제한 없음'||input.fields.join('/')!=='name/lat/lon/date/province/district/ward')throw Error('Review museum ward source');
  const keys=new Map();
  for(const [name,y,x,date,province,city,ward] of input.rows){
    const key=JSON.stringify([name,y,x]);
    if(keys.has(key)||!/^[가-힣]{1,5}구$/.test(ward)||!city.endsWith('시'))throw Error('Ambiguous museum ward');
    keys.set(key,{date,province,city,ward});
  }
  return {
    group(province,rows,facts){
      const wards=Object.create(null);
      rows.forEach(([city,name,y,x],i)=>{
        const key=JSON.stringify([name,y,x]),item=keys.get(key);
        if(!item)return;
        if(province!==item.province||city!==item.city||
          epoch+Math.floor(facts[i]/4096)*86400000!==Date.parse(item.date))throw Error('Museum address changed');
        (wards[item.ward]??=[]).push(i);
        keys.delete(key);
      });
      return Object.keys(wards).length?wards:undefined;
    },
    finish(){if(keys.size)throw Error('Stale museum wards');},
  };
}
