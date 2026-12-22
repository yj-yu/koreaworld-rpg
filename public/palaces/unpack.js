import {MeshoptDecoder} from '../lib/meshopt_decoder.js';

self.onmessage=async({data:{id,count,size,data,mode,filter}})=>{
  try{
    await MeshoptDecoder.ready;
    const result=new Uint8Array(count*size);
    MeshoptDecoder.decodeGltfBuffer(result,count,size,data,mode,filter);
    self.postMessage({id,result},[result.buffer]);
  }catch{self.postMessage({id})}
};
