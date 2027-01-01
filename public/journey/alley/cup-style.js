export const cupStyle = `
#alley-day .ac-cup-board {display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px;margin:12px 0}
#alley-day .ac-cup-rounds {display:grid;grid-template-columns:repeat(auto-fit,minmax(min(238px,100%),1fr));gap:10px}
#alley-day :is(.ac-cup-event,.ac-cup-results,.ac-cup-panel) {
  background:#fffefa;border:1px solid var(--line);border-radius:13px;min-width:0;padding:14px
}
#alley-day .ac-cup-event {background:#e0ede2}
#alley-day .ac-cup-event > strong {display:block;margin-top:14px}
#alley-day .ac-cup-rounds button {
  display:flex;width:100%;justify-content:space-between;margin-top:6px;align-items:center
}
#alley-day .ac-cup-rounds button[aria-pressed=true] {border-color:#196064;background:#d2eee6}
#alley-day .ac-cup-table {border-collapse:collapse;font-size:14px;width:100%;text-align:center;margin:10px 0}
#alley-day .ac-cup-table caption {font-weight:750;padding:5px}
#alley-day .ac-cup-table :is(th,td) {padding:6px 3px;border-bottom:1px solid #d6ded9}
#alley-day .ac-cup-table tr.ac-winner {background:#ffe6b3}
#alley-day .ac-cup-table td:last-child {color:#174a46;font-weight:750}
#alley-day .ac-cup details {margin-top:12px}
#alley-day .ac-cup summary {color:#195452;font-weight:700;cursor:pointer;padding:9px 0}
#alley-day .ac-cup :is(select,textarea) {
  font:inherit;display:block;max-width:100%;background:#fff;color:#263832;
  padding:9px 6px;border:1px solid #67877e;border-radius:7px;margin:4px 0 8px
}
#alley-day .ac-cup label {min-width:0;max-width:100%;font-weight:600;font-size:14px}
#alley-day .ac-cup textarea {width:100%;font:14px/1.45 monospace;resize:vertical;overflow-wrap:anywhere}
#alley-day .ac-cup-preview:not(:empty) {padding:12px;margin-top:8px;background:#f4f1df;border-radius:9px}
#alley-day .ac-cup-preview button {margin:5px}
#alley-day .ac-cup-edit {display:flex;gap:10px;align-items:center;border-top:1px solid #d4dbd5;padding:9px 0;flex-wrap:wrap}
#alley-day .ac-cup-edit .ac-row {margin-left:auto}
#alley-day .ac-cup .ac-row {margin:8px 0}
#alley-day .ac-blocks button.ac-games {border-top-color:#994423;background:#fce5c3}
#alley-day .ac-cup-table .ac-brief-title {display:none}
#alley-day .ac-cup-momentum {display:grid;gap:4px;border-top:1px solid var(--line);padding:9px 0}
#alley-day .ac-cup-bars {margin:8px 0;font-size:14px}
#alley-day .ac-cup-bars span {display:block;background:#1a7776;height:7px;border-radius:5px;margin:3px 0 7px}
#alley-day .ac-cup-bars div+div span {background:#bd532e}
@media(max-width:440px), (min-width:741px) and (max-width:970px) {
  #alley-day .ac-cup-table :is(th,td):nth-child(3),#alley-day .ac-cup-table .ac-full-title {display:none}
  #alley-day .ac-cup-table .ac-brief-title {display:inline}
  #alley-day .ac-cup-table :is(th,td) {white-space:nowrap}
}
@media(max-width:740px){
  #alley-day .ac-cup-board {grid-template-columns:minmax(0,1fr)}
  #alley-day .ac-cup :is(.ac-cup-panel,.ac-cup-results,.ac-cup-event) {padding:10px}
  #alley-day .ac-cup-edit {gap:4px}
  #alley-day .ac-cup-edit label {width:100%}
  #alley-day .ac-cup select {width:100%}
  #alley-day .ac-cup-table {font-size:13px}
}
`;
