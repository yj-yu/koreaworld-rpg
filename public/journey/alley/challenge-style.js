export const challengeStyle = `
#alley-day .ac-postcard {
  grid-column:1/-1;
  padding:11px 14px;
  border:1px solid #99bcb2;
  border-radius:13px;
  background:#e2f0eb;
  margin:8px 0;
  min-width:0;
}
#alley-day .ac-postcard summary {cursor:pointer;font-weight:750;color:#164e4b;padding:6px 0}
#alley-day .ac-postcard :is(textarea,select) {
  display:block;
  font:inherit;
  color:var(--ink);
  background:#fffefa;
  border:1px solid #659487;
  border-radius:8px;
  padding:9px;
  max-width:100%;
}
#alley-day .ac-postcard textarea {margin:10px 0;width:100%;font:15px/1.45 monospace;resize:vertical}
#alley-day .ac-postcard label {min-width:0;max-width:100%;display:block}
#alley-day .ac-postcard button {display:block;background:#fffefa;padding:9px 12px;margin:8px 0;min-height:42px;border:1px solid #87ada3}
#alley-day .ac-postcard button.ac-primary {background:#20565a;color:#fff}
#alley-day .ac-postcard small {display:block;font-weight:500;color:#315956}
#alley-day .ac-postcard .ac-guest-info strong {font-size:17px}
#alley-day :is(.ac-race-status,.ac-race-compare) {display:grid;gap:8px;border-radius:12px;padding:12px;background:#e1ede4;margin:8px 0}
#alley-day .ac-race-status .ac-row {justify-content:space-between}
#alley-day .ac-race-columns {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}
#alley-day .ac-race-runner {display:grid;gap:5px;padding:9px;border-radius:8px;background:#fffefa;border-top:4px solid #217377}
#alley-day .ac-race-runner + .ac-race-runner {border-top-color:#bb573b}
#alley-day .ac-race-steps {position:relative;display:flex;gap:6px;overflow:auto;max-width:100%}
#alley-day .ac-race-steps button {flex:none;max-width:85%;font-size:13px}
#alley-day .ac-race-steps button[aria-current] {color:white;background:#24565c}
#alley-day .ac-stage .ac-pin.ac-mine {outline:3px solid #00655e;outline-offset:1px}
#alley-day .ac-stage .ac-pin.ac-other {box-shadow:0 0 0 2px #fff7de,0 0 0 5px #bd440b}
#alley-day .ac-stage .ac-pin.ac-other.ac-mine {outline-offset:5px}
#alley-day .ac-race-compare {grid-template-columns:minmax(0,1fr)}
`;
