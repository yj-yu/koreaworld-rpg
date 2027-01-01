import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createCityDiscovery} from '../public/journey/city-discovery.js';
import {SCENE_R} from '../public/journey/scenic-core.js';
import {provinces} from '../public/journey/local-quiz/load.js';
import {townName} from '../public/journey/local-quiz/towns.js';
import {openPractice} from '../public/journey/local-quiz/practice.js';

// Use the actual dialog callbacks with a controlled network. A delayed
// supplement must not overwrite a review, a new province or a closed game.
function element(tag) {
  return {
    tag,style:{},children:[],events:{},
    classList:{add(){},remove(){},toggle(){},contains(){return false;}},
    appendChild(node) { this.append(node); },
    append(...nodes) { this.children.push(...nodes); },
    replaceChildren() { this.children.length = 0; },
    setAttribute() {}, focus() {}, remove() {},
    addEventListener(k,fn) { this.events[k] = fn; },
    showModal() { this.open = true; },
    close() { this.open = false; this.events.close(); },
  };
}
const before = {setInterval:globalThis.setInterval,document:globalThis.document,fetch:globalThis.fetch};
const pack = prefix=>[1,2,3].map(i=>['강원 영월군','library',prefix+i,prefix+i,'설명','Fact','15013109',prefix+i]);
const response = prefix=>({ok:true,json:()=>pack(prefix)});
const waiting = [];
const flush = ()=>new Promise(resolve=>setImmediate(resolve));
let dialog;
function button(title) {
  const buttons = dialog.children.flatMap(el=>el.children).filter(n=>n.tag==='button');
  const match = buttons.find(n=>n.textContent===title);
  assert(match,title+' missing in '+buttons.map(b=>b.textContent));
  return match.onclick;
}
async function begin() {
  openPractice({en:true,current:'강원 영월군'});
  dialog = document.body.children.at(-1);
  await button('Practise in Yeongwol (3 questions)')();
}
function question() {
  return dialog.children[1].children.find(n=>n.tag==='h2').textContent;
}
function answer(prefix) {
  for (let i=1;i<=3;i++) {
    assert(question().includes(prefix),question());
    button('Libraries')();
    button(i===3?'Results':'Next question')();
  }
}
try {
  globalThis.document = {body:element('body'),createElement:element};
  globalThis.fetch = (url,{signal}={})=>{
    if (url.pathname.endsWith('/packs/gw.json')) return response('First');
    assert(url.pathname.endsWith('/extra/gw.json'));
    return new Promise(resolve=>waiting.push({resolve,signal}));
  };
  await begin();
  assert.equal(waiting.length,0);
  answer('First');
  assert.equal(waiting.length,1);
  waiting[0].resolve(response('Second'));
  await flush();
  const replay = button('Another round');
  replay();
  const current = question();
  replay();
  assert.equal(question(),current);
  answer('Second');
  assert.equal(waiting.length,1);
  button('Another round')();
  answer('First');
  // The next request is still outstanding. The tap must not block.
  button('Another round')();
  assert(question().includes('First'));
  assert.equal(waiting.length,2);
  button('‹ Choose region')();
  assert(waiting[1].signal.aborted);
  waiting[1].resolve(response('Late'));
  await flush();
  button('Close')();
  await begin();
  answer('First');
  waiting[2].resolve({ok:false});
  await flush();
  button('Another round')();
  assert(question().includes('First'));
  button('Close')();
  assert(waiting.at(-1).signal.aborted);
  // The practice shortcut should offer the town printed on the postcard,
  // including landmarks outside any arrival zone and near county borders.
  const {origin:o} = JSON.parse(readFileSync(new URL('../public/chunks/manifest.json',import.meta.url)));
  const toXZ = (lat,lon)=>[(lon-o.lon)*o.kx,(o.lat-lat)*o.kz];
  document.head = element('head');
  document.documentElement = {lang:'en',style:{setProperty(){}}};
  globalThis.setInterval = ()=>({unref(){}});
  globalThis.fetch = ()=>assert.fail('Opening the selector must not request question packs');
  const G = {st:{pos:{}}};
  const cd = createCityDiscovery({G,toXZ,reward:()=>assert.fail('Practice cannot grant rewards')});
  const practice = cd.quizCard().btns.at(-1)[1];
  const towns = new Set(provinces.flatMap(({id})=>{
    const pack = new URL('../public/journey/local-quiz/packs/'+id+'.json',import.meta.url);
    return JSON.parse(readFileSync(pack)).map(row=>row[0]);
  }));
  let outside = 0, border = 0, supported = 0;
  for (const {x,z,city,name} of cd.scenic) {
    cd.core.step(0,0); // Each case starts outside the previous arrival zone.
    G.st.pos = {x,z};
    cd.core.step(x,z);
    const previous = cd.core.current, saved = JSON.stringify(cd.core.saved);

    await practice();
    dialog = document.body.children.at(-1);
    if (towns.has(city)) {
      supported++;
      if (!previous) outside++;
      else if (previous.id !== city) border++;
      button('Practise in '+townName(city,true)+' (3 questions)');
    } else {
      assert.equal(city,'세종');
      assert(!dialog.children[1].children.some(n=>n.textContent?.startsWith('Practise in ')));
    }
    button('Close')();
    assert.equal(cd.core.current,previous,name);
    assert.equal(JSON.stringify(cd.core.saved),saved,name);
  }
  assert(outside && border);
  // Away from the photo radius the ordinary arrival still decides.
  const centre = cd.core.cities.flatMap(c=>c.regions).find(r=>
    towns.has(cd.core.cityAt(r.x,r.z)?.id) && cd.scenic.every(p=>Math.hypot(r.x-p.x,r.z-p.z)>SCENE_R));
  const town = cd.core.cityAt(centre.x,centre.z);
  G.st.pos = centre;
  cd.core.step(centre.x,centre.z);
  await practice();
  dialog = document.body.children.at(-1);
  button('Practise in '+townName(town.id,true)+' (3 questions)');
  button('Close')();
  console.log(supported,'of',cd.scenic.length,'scenic shortcuts, including',outside,'outlying and',border,'border sites');
  console.log('Alternate decks, delayed fetch, double tap, offline replay and cancellation passed');
} finally {
  Object.assign(globalThis,before);
}
