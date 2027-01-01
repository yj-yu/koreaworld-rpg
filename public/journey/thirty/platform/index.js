import {workshop} from './session.js';
import {board} from './board.js';
import {words} from './words.js';
import {style} from './style.js';

function el(tag,cls,...items) {
  const node = document.createElement(tag);
  node.className = cls || '';
  node.append(...items.filter(x=>x!=null));
  return node;
}

export function mount({root,level,en,hold,data,save,finish}) {
  const model = workshop(level,hold,data);
  const {site} = model;
  const t = pair=>pair[Number(en)];
  const w = key=>t(words[key]);
  const materials = ['gap','step','deck'];
  const action = (id,label,fn,disabled=false,pressed=null,cls='')=>{
    const button = el('button','ts-p-action '+cls,label);
    button.type = 'button';
    button.dataset.platform = id;
    button.disabled = disabled;
    if (pressed!=null) button.setAttribute('aria-pressed',String(pressed));
    button.addEventListener('click',fn);
    return button;
  };
  const p = (s,cls='')=>el('p',cls,s);
  const row = (...nodes)=>el('div','ts-p-row',...nodes);
  const block = (...nodes)=>el('section','ts-p-block',...nodes);
  const muted = s=>p(s,'ts-p-muted');
  const ratio = report=>report.reached+' / '+site.riders.length;
  const timing = trip=>!trip.steps.length ? w('missing') :
    Math.abs(trip.due-trip.arrival)+(en?'':' ')+w(trip.ok?'early':'late');
  const fmt = seconds=>seconds+' s';
  const note = el('div','ts-p-muted');
  note.setAttribute('role','status');
  const panel = el('div','ts-platform');
  root.replaceChildren(el('style','',style),panel);
  let selected = 0;
  let confirming = false;
  let preview = false;
  let active = true;
  const details = new Set();

  function expand(id,title,...children) {
    const fold = el('details','',el('summary','',title),...children);
    fold.open = details.has(id);
    fold.ontoggle = ()=>{
      if (!fold.isConnected) return;
      if (fold.open) details.add(id);
      else details.delete(id);
    };
    return fold;
  }

  function set(i) {
    selected = i;
    confirming = false;
    render();
  }

  function refresh(message) {
    save(model.draft);
    confirming = false;
    render(message);
  }

  function change(i,value) {
    if (!model.edit(i,value)) return;
    selected = i;
    refresh(w('built')+' '+w('onTime')+' '+ratio(model.report));
  }

  function hint() {
    const step = model.recommend();
    if (step) {
      selected = step.i;
      confirming = false;
      render(w('hint')+' '+(step.i+1)+' / '+w(materials[step.value]));
    }
  }

  function controls() {
    const {plan,report,hint:step} = model;
    const left = site.budget-report.cost+plan[selected];
    const choices = materials.map((key,value)=>action(
      'link-'+value,w(key)+' '+value,()=>change(selected,value),
      value>left,plan[selected]===value));
    const plots = site.plots.map((num,i)=>action('site-'+i,num+' '+w(materials[plan[i]]),
      ()=>set(i),false,selected===i));
    const box = block(
      el('div','ts-p-metric',w('select'),el('strong','',w('material')+' '+report.cost+' / '+site.budget)),
      row(...plots),muted(w('tools')+' / '+(selected+1)),row(...choices));
    if (left<2) box.append(muted(w('quota')));
    box.append(row(
      action('undo',w('undo'),()=>{ model.rewind(-1); refresh(w('undoDone')); },!model.undo),
      action('redo',w('redo'),()=>{ model.rewind(1); refresh(w('redoDone')); },!model.redo),
      action('reset',w('reset'),()=>{ confirming=true; render(); },!model.undo && !model.redo && !report.cost)));
    if (confirming) box.append(p(w('confirm')),row(
      action('cancel',w('cancel'),()=>{ confirming=false; render(); }),
      action('clear',w('clear'),()=>{ model.reset(); refresh(); })));
    if (report.solved) {
      box.append(p(w('ready')+' '+w('total')+' '+fmt(report.seconds),'ts-p-pass'),
        row(action('finish',w('finish'),()=>{ if (active) finish(model.result); },false,null,'ts-p-next')));
    } else {
      const help = row(action('hint',w('hint'),hint));
      if (step) {
        if (step.gain>0) box.append(muted(w('repair')));
        help.append(action('apply',w('apply')+' '+(step.i+1)+' / '+w(materials[step.value]),
          ()=>change(step.i,step.value),false,null,'ts-p-next'));
      }
      box.append(help);
    }
    box.append(note);
    return box;
  }

  function journey() {
    const {trips} = model.report;
    const box = block(el('div','ts-p-metric',w('onTime'),el('strong','',ratio(model.report))),
      muted(w('person')));
    trips.forEach((trip,i)=>{
      const {rider:r} = trip;
      const button = action('traveller-'+i,r.id+' '+t(r.label),
        ()=>{model.select(i);refresh();},false,i===model.focus,'ts-p-person');
      button.append(el('b',trip.ok?'ts-p-pass':'ts-p-warn',timing(trip)));
      box.append(button);
    });
    const trip = trips[model.focus];
    const {rider,steps,due,arrival} = trip;
    box.append(p(w(rider.flat?'flat':'feet')+' / '+w(rider.connection?'fixed':'moving')),
      muted(w('start')+' '+fmt(rider.at)+' / '+w('walk')+' '+fmt(rider.pace)),
      p(w('due')+' '+fmt(due)+' / '+w('arrive')+' '+(steps.length?fmt(arrival):w('missing'))));
    if (!steps.length) return box;
    function cellName(cell) {
      return String.fromCharCode(65+(cell%site.width))+(1+Math.floor(cell/site.width));
    }
    const wait = steps.reduce((a,s)=>a+s.delay,0);
    const here = steps[model.tick-1];
    const describe = s=>{
      const terrain = ({'^':'step','=':'ride','~':'crossing'})[s.ground] || 'pavement';
      return cellName(s.cell)+' / '+w(terrain)+' '+fmt(s.travel)+
        (s.delay?' + '+w('wait')+' '+fmt(s.delay):'')+' → '+fmt(s.arrival);
    };
    const seek = n=>{ model.travel(n); render(); };
    box.append(muted(w('distance')+' '+steps.length*5+' m / '+w('wait')+' '+fmt(wait)),
      el('h3','',w('walkLog')+' '+model.tick+' / '+steps.length),
      p(here?describe(here):cellName(trip.start)+' / '+w('depart')+' '+fmt(rider.at),'ts-p-pass'),
      row(action('prev',w('prev'),()=>seek(model.tick-1),model.tick===0),
        action('next',w('next'),()=>seek(model.tick+1),model.tick===steps.length),
        action('last',w('latest'),()=>seek(steps.length),model.tick===steps.length)),
      expand('log',w('log'),el('ol','',...steps.map(s=>el('li','',describe(s))))));
    return box;
  }

  function key() {
    const {signal,lift} = site;
    return expand('key',w('rules'),p(w('key')),p(w('stairs')),
      signal && p(w('signal')+' '+[signal.offset,signal.cycle,signal.open].map(fmt).join(' / ')),
      lift && p(w('lift')+' '+[lift.offset,lift.cycle,lift.ride].map(fmt).join(' / ')),
      muted(w('model')));
  }

  function compare() {
    const box = block(action('compare',w('other'),()=>{preview=!preview;render();},false,preview));
    if (preview) {
      const report = model.alternate;
      box.append(p(w(hold?'alt0':'alt30')+' '+ratio(report)),
        ...report.trips.map(s=>muted(s.rider.id+' '+t(s.rider.label)+' / '+timing(s))),
        p(t(site.lesson)),muted(w('noCredit')));
    }
    return box;
  }

  function render(message='') {
    if (!active) return;
    const id = panel.contains(document.activeElement) ? document.activeElement.dataset.platform : '';
    const focus = id && panel.querySelector('[data-platform="'+id+'"]');
    const header = el('div','',p(w('goal')),p(t(site.note),'ts-p-warn'),muted(w(hold?'hold':'normal')),key());
    const cols = el('div','ts-p-layout',
      el('div','',board(model,selected,set),controls()),
      el('div','',journey(),compare()));
    panel.replaceChildren(header,cols);
    note.textContent = message;
    if (focus) {
      const target = panel.querySelector('[data-platform="'+id+'"]:enabled') ||
        panel.querySelector('[data-platform="finish"],[data-platform="hint"]');
      target?.focus({preventScroll:true});
    }
  }
  render(model.restored?'':w('restored'));
  return ()=>{ active=false; };
}
