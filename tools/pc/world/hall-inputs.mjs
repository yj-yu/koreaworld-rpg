// Shared by the live receipt and the closed, offline stadium painter.
export const domeSource='models/heroes/gocheok-dome';
export const hallId='halls/gocheok-dome';
export const hallInputs=['shapes',...['hall','plan','seats','stands','mesh','field','signs','roof']
  .map(n=>'gocheok-'+n)].map(n=>'public/places/'+n+'.js');
