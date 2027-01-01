import {element} from '../../directory-controls.js';

export const seals = ['✿', '☾', '✧', '▲', '◆', '●'];
const paper = ['#ffc2b5', '#f8d990', '#abdfff', '#a2e3bd', '#ddc0ff', '#ffb68b'];

export function names(t) {
  return [
    t('꽃등', 'Blossom'),
    t('달등', 'Moon'),
    t('별등', 'Star'),
    t('산등불', 'Peak'),
    t('마름등', 'Diamond'),
    t('해등', 'Sun'),
  ];
}

export function ink(node, id) {
  node.style.setProperty('--paper', paper[id]);
}

export function stringLights(parent, ids, label) {
  const cord = element('div', parent, null, 'lp-cord');
  cord.setAttribute('role','img');
  cord.setAttribute('aria-label',label);
  for (const id of ids) {
    const light = element('span', cord, seals[id]);
    ink(light, id);
  }
}

export function decor(parent) {
  element('style', parent, `
.lp-night {
  --cream:#fff0ca;
  --aqua:#a0eddf;
  --rim:#567483;
  font-size:15px;
  line-height:1.5;
  color:#e3edf2;
  overflow-wrap:anywhere;
  isolation:isolate;
}
.lp-night p { margin:6px 0; line-height:1.45; font-size:15px }
.lp-night h3 { color:var(--cream); font-size:19px; margin:8px 0 4px }
.lp-night button[type=button] {
  min-height:44px;
  height:auto;
  width:auto;
  min-width:0;
  margin:0;
  padding:7px 10px;
  border:1px solid var(--rim);
  border-radius:9px;
  background:#234153;
  color:#f3fafc;
  font-size:15px;
  line-height:1.3;
  white-space:normal;
  cursor:pointer;
  touch-action:manipulation;
}
.lp-night button[type=button]:focus-visible { outline:3px solid #fff3b3; outline-offset:2px }
.lp-night button[type=button]:active { filter:brightness(1.23) }
.lp-night button[type=button]:disabled { opacity:.68; cursor:default }
.lp-night .lp-tools { display:flex; gap:7px; flex-wrap:wrap; margin:9px 0 }
.lp-night .lp-tools button { flex:1 0 auto; max-width:100% }
.lp-night .lp-tools .lp-next { background:var(--aqua); color:#102633; font-weight:700 }
.lp-night .lp-tools .lp-guide { background:var(--cream); color:#402825 }
.lp-night .lp-cord {
  display:flex;
  align-items:start;
  justify-content:space-evenly;
  height:54px;
  margin:10px auto;
  border-top:1px solid #ccab72;
  background:radial-gradient(ellipse,#603843 0%,transparent 72%);
}
.lp-night .lp-cord span {
  width:clamp(25px,8vw,42px);
  line-height:30px;
  text-align:center;
  border-radius:38%;
  border-block:3px solid #af6551;
  color:#361b24;
  background:linear-gradient(90deg,#83201533,transparent 32%,#fff4,transparent 68%,#83201533),var(--paper);
  box-shadow:0 2px 12px #ffbc592b;
  font:700 21px/30px system-ui,sans-serif;
}
.lp-night .lp-cord span:nth-child(even) { margin-top:6px }
.lp-night .lp-cord span::after {
  display:block;
  content:"";
  height:7px;
  width:4px;
  margin:0 auto -7px;
  background:#be5941;
  transform:translateY(3px);
}
.lp-night .lp-ok { color:var(--aqua) }
.lp-night .lp-error { color:#ffc2b5 }
.lp-night .lp-ledger { border-left:2px solid var(--rim); padding-left:10px; margin:8px 0 }
.lp-night .lp-ledger p { margin:4px 0 }
.lp-night .lp-status { margin:8px 0; color:#ffdda0; font-weight:600 }
.lp-night .lp-bands {
  display:grid;
  gap:7px;
  margin:10px auto;
  background:linear-gradient(90deg,transparent,#8b43354a 50%,transparent);
  max-width:430px;
}
.lp-night .lp-band {
  display:grid;
  grid-template-columns:44px minmax(0,1fr) 44px;
  align-items:center;
  gap:6px;
}
.lp-night .lp-band button[type=button] { font-size:20px; padding:3px }
.lp-night .lp-band .lp-glow { background:#1b584d; border-color:#86ecca }
.lp-night .lp-cross {
  display:grid;
  grid-template-columns:repeat(5,minmax(0,1fr));
  text-align:center;
  font:700 17px/22px system-ui,sans-serif;
  margin:auto;
  gap:2px;
  padding:3px 4px;
  border-radius:10px;
  background:#0b1a23;
}
.lp-night .lp-cross span {
  color:#162439;
  background:var(--paper);
  border-radius:3px;
  display:block;
}
.lp-night .lp-cross span:nth-child(-n+5) {
  background:none;
  color:var(--paper);
  font-size:14px;
  line-height:18px;
}
.lp-night .lp-tokens {
  display:grid;
  gap:7px;
  grid-template-columns:repeat(auto-fit,minmax(min(100%,84px),1fr));
  margin:6px 0 10px;
}
.lp-night .lp-tokens button[type=button] { padding:6px 4px; border-color:#8199a4 }
.lp-night .lp-tokens .lp-full[type=button] { color:#232738; background:var(--paper) }
.lp-night .lp-tokens .lp-empty[type=button] { background:transparent; border-style:dashed }
.lp-night .lp-tokens .lp-next-slot[type=button] { color:var(--cream); border-color:var(--cream); opacity:1 }
.lp-night .lp-road {
  display:grid;
  gap:6px;
  grid-template-columns:repeat(var(--across),minmax(0,1fr));
  margin:9px auto;
  max-width:380px;
}
.lp-night .lp-road button[type=button] {
  display:flex;
  flex-direction:column;
  align-items:center;
  justify-content:center;
  font-size:16px;
  line-height:20px;
  padding:3px 0;
  border-radius:7px;
  opacity:1;
  background:#192e3f;
  color:#c6dae5;
  border-color:transparent;
  font-variant-numeric:tabular-nums;
}
.lp-night .lp-road button[type=button]:not(:disabled) {
  background:#245455;
  color:white;
  border-color:var(--aqua);
}
.lp-night .lp-road button[type=button].lp-stop { color:#ffe484; background:#5b4441 }
.lp-night .lp-road button[type=button].lp-wall {
  background:repeating-linear-gradient(-45deg,#203641,#203641 5px,#112632 5px,#112632 10px);
}
.lp-night .lp-road .lp-here[type=button] { color:#15212d; background:var(--cream) }
.lp-night .lp-road .lp-signal { color:#ffc2b5 }
.lp-night .lp-road .lp-trace { color:var(--aqua) }
.lp-night .lp-log {
  list-style:none;
  padding:0;
  margin:6px 0;
  display:flex;
  flex-wrap:wrap;
  gap:6px;
}
.lp-night .lp-log li { color:#dfecf3; padding:2px 6px; background:#1c3749; border-radius:4px }
.lp-night summary { cursor:pointer; padding:12px 0; min-height:44px; box-sizing:border-box }
`);
}
