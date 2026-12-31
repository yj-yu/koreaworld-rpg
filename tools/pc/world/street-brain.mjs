// PC presentation only. The original city chooses where a resident goes,
// their relationships and their income. This observer can describe an
// event but has no command path back to the simulation.
import { MindService,PooledBrain } from '../../../research/seoulsim/society/mind-service.mjs';
import { LLMBrain,RuleBrain } from '../../../research/seoulsim/society/llm.mjs';

import { streetMemory } from './street-memory.mjs';
export { mindBudget } from './street-memory.mjs';

// A local model is optional and selected explicitly. Do not auto-detect
// processes, read API keys, log conversations or follow redirects.
export function localBrain(config,request=globalThis.fetch) {
  const rule=new RuleBrain();
  if (!config.local) return rule;
  const endpoint='http://127.0.0.1:8000/v1';
  const local=new LLMBrain({model:config.model,endpoint,timeoutMs:2400,maxTokens:90,temperature:.35,
    kinds:['thought'],fetchFn:async (url,params)=>{
      if (url!==endpoint+'/chat/completions') throw Error('Unexpected inference route');
      const r=await request(url,{...params,redirect:'error',credentials:'omit'});
      if (!r.ok) throw Error('Inference failed');
      return r;
    }});
  // Run inference only for the nearest active set. Use an opaque key to
  // split the budget. LLMBrain sends only the short, synthetic messages.
  return {
    name:'local',get failures(){return local.failures;},
    quota:0,
    ask(kind,key,messages,fallback,check) {
      if (kind!=='thought' || !this.quota) return rule.ask(kind,key,messages,fallback,check);
      this.quota--;
      const safe=obj=>check(obj) && /^[가-힣a-zA-Z ,.?!]{1,48}$/.test(obj.thought);
      return local.ask(kind,key,messages,fallback,safe);
    }
  };
}

export function neighbours(config,request) {
  const engine=localBrain(config,request);
  const pool=new PooledBrain(engine,{concurrency:4,cache:0});
  const profiles=()=>({name:'시민',place:'동네',job:'',age:''});
  const city=new MindService({hot:config.hot,cold:config.cold,brain:pool,profileOf:profiles});
  return streetMemory(config,city,engine);
}
