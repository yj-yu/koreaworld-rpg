// Shared by the live receipt and the closed, offline stadium painter.
export const domeSource='models/heroes/gocheok-dome';
export const hallId='halls/gocheok-dome';
export const domeInputs=['shapes',...['hall','plan','seats','stands','mesh','field','signs','roof']
  .map(n=>'gocheok-'+n)].map(n=>'public/places/'+n+'.js');
export const gateFiles=['sites/jamsil-hall','sites/jamsil-plan','sites/shape','sites/kit',
  'lib/canvas-rest','lib/paint-turns','lib/build-turn'].map(x=>'public/'+x+'.js');
export const fanInputs=['sites/jamsil-football/stands','sites/jamsil-football/clock',
  'visit/rig','grounds/figures','grounds/sound','nature/kit'].map(x=>'public/'+x+'.js');
fanInputs.push('public/sites/jamsil-football/supporters.webp','public/people/switch.js');
export const hallInputs=[...domeInputs,...gateFiles,...fanInputs];
