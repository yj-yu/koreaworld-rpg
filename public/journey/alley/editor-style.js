export const editorStyle = `
#alley-day .ac-sweep-map {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
#alley-day .ac-sweep-map > div {display:grid;justify-items:center;padding:4px;border-radius:7px;color:#273036}
#alley-day .ac-sweep-map [data-light=lit] {background:#ffca62}
#alley-day .ac-sweep-map [data-light=outside] {background:#dceee0}
#alley-day .ac-sweep-map [data-light=shadow] {background:#c2c9dd}
#alley-day .ac-sweep-map [data-on-route=true] {box-shadow:inset 0 0 0 3px #953e1c}
#alley-day .ac-sweep-results {display:grid;gap:5px;grid-template-columns:repeat(auto-fit,minmax(min(155px,100%),1fr))}
#alley-day .ac-sweep-results button {font-size:13px}
#alley-day .ac-evidence button[aria-pressed=true] {background:#224657;color:white}

#alley-day .ac-water-map {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:3px}
#alley-day .ac-water-map > div {display:flex;align-items:center;justify-content:space-around;min-height:34px;padding:4px 1px;border-radius:6px}
#alley-day .ac-water-map [data-wet=false] {background:#ede1ca}
#alley-day .ac-water-map [data-wet=true] {background:#b7dbe7;color:#133d52}
#alley-day .ac-water-map [data-here=true] {box-shadow:inset 0 0 0 3px #aa3f21}
#alley-day .ac-water-map small {font-size:12px}
#alley-day .ac-water-axis {display:flex;gap:3px;overflow-x:auto;padding:4px 1px;scrollbar-width:thin}
#alley-day .ac-water-axis button {
  position:relative;flex:1 0 34px;height:108px;min-width:34px;padding:0;background:white;
  display:flex;align-items:end;justify-content:center;gap:2px;padding-bottom:27px
}
#alley-day .ac-water-axis button small {position:absolute;bottom:4px;font-size:12px;color:var(--ink)}
#alley-day .ac-water-axis span {width:8px;background:#8b8471;border-radius:2px}
#alley-day .ac-water-axis .ac-adjusted {background:#20798c}
#alley-day .ac-water-axis [data-danger=true] {border-bottom:3px solid #ac3b20}
#alley-day .ac-water-detail {padding:8px;background:#e1eef0;border-radius:8px}
#alley-day .ac-pump-warning {color:#913d27}
#alley-day .ac-evidence input[type=range] {width:100%;min-width:0;accent-color:#15565b}
#alley-day .ac-evidence {grid-template-columns:minmax(0,1fr)}
#alley-day .ac-evidence ol button {width:100%;margin:4px 0;font-weight:400}
#alley-day .ac-evidence:not(:empty) {display:grid;gap:7px;margin-top:12px}
#alley-day .ac-evidence > button {display:grid;gap:3px;text-align:left;background:#fbf9f0}
#alley-day .ac-evidence > button span {font-size:13px;font-weight:400}
#alley-day .ac-evidence ul {margin:0;padding-left:20px}

#alley-day .ac-blocks .ac-create {grid-column:1/-1;border-top-color:#34645e;background:#e4efeb}
#alley-day .ac-panes {display:grid;grid-template-columns:1fr 1fr;gap:20px;margin:16px 0}
#alley-day .ac-editor :is(.ac-tools,.ac-canvas) {min-width:0}
#alley-day .ac-grid {display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;margin-bottom:12px}
#alley-day .ac-grid button {padding:5px 1px;display:flex;flex-direction:column;justify-content:space-between;align-items:center;min-height:82px;background:#e6d5bd;font-size:12px}
#alley-day .ac-grid small {align-self:flex-start;padding-left:4px}
#alley-day .ac-grid strong {font-size:16px}
#alley-day .ac-grid [data-tile="0"] {background:#fffefa;border-style:dashed}
#alley-day .ac-grid :is([data-tile="8"],[data-tile="1"]) {background:#dce6df}
#alley-day .ac-grid :is([data-tile="5"],[data-tile="7"]) {background:#f5c3a8}
#alley-day .ac-grid :is([data-tile="4"],[data-tile="6"]) {background:#c2dbe4}
#alley-day .ac-editor [aria-pressed=true] {box-shadow:inset 0 0 0 3px #125960;border-color:#125960}
#alley-day .ac-palette {display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:5px;margin:12px 0}
#alley-day .ac-palette strong {grid-column:1/-1}
#alley-day .ac-palette button {padding:6px;font-size:14px}
#alley-day .ac-palette small {display:block;font-size:12px;font-weight:400}
#alley-day .ac-editor :is(label,select,textarea) {display:block;font:inherit;color:inherit}
#alley-day .ac-editor label {min-width:0;max-width:100%}
#alley-day .ac-editor :is(select,textarea) {background:white;padding:8px;border:1px solid #77877d;border-radius:8px;max-width:100%}
#alley-day .ac-editor textarea {width:100%;font-family:monospace;overflow-wrap:anywhere}
#alley-day .ac-editor .ac-row {margin:8px 0}
#alley-day .ac-report:not(:empty) {padding:12px;background:#d3e9d9;border-radius:10px}
#alley-day .ac-report[data-error=true] {background:#ffdfbc}
@media(max-width:740px) {
  #alley-day .ac-panes {grid-template-columns:minmax(0,1fr);gap:4px}
  #alley-day .ac-grid {gap:3px}
  #alley-day .ac-grid button {font-size:11px;min-height:72px}
  #alley-day .ac-grid strong {font-size:14px}
}
`;
