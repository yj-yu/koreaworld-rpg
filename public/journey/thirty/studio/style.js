export const styles = `
.ts-studio {
  container-type: inline-size;
  font: 400 15px/1.5 system-ui, sans-serif;
  color: #eef6ff;
  text-align: left;
  word-break: keep-all;
  overflow-wrap: anywhere;
  --mint: #91e6d1;
  --edge: #435971;
  --quiet: #becde0;
  --gold: #ffd28b;
}
.ts-studio * { box-sizing: border-box; }
.ts-studio p, .ts-studio h3, .ts-studio h4, .ts-studio blockquote { margin: 0; }
.ts-studio h3 { font-size: 1.1em; }
.ts-studio h4 { font-size: 1em; }
.ts-studio button {
  color: #edf4fd;
  background: #213750;
  padding: .48em .6em;
  border: 1px solid #536d89;
  border-radius: 9px;
  min-height: 42px;
  font: inherit;
  font-weight: 600;
  white-space: normal;
  cursor: pointer;
  touch-action: manipulation;
}
.ts-studio button:disabled { cursor: default; opacity: .50; }
.ts-studio button:enabled:hover { border-color: var(--gold); }
.ts-studio button[aria-pressed="true"] {
  border-color: var(--mint);
  color: var(--mint);
  background: #183e47;
  box-shadow: inset 0 0 0 1px var(--mint);
}
.ts-studio :is(button, input, summary):focus-visible { outline: 3px solid #fff; outline-offset: 2px; }
.ts-studio .ts-studio-summary {
  display: flex;
  gap: 4px 10px;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
}
.ts-studio .ts-studio-summary strong { color: var(--mint); font-variant-numeric: tabular-nums; }
.ts-studio .ts-studio-intro { margin: 6px 0 12px; }
.ts-studio .ts-studio-tabs, .ts-studio .ts-studio-modes, .ts-studio .ts-studio-tools,
.ts-studio .ts-studio-actions, .ts-studio .ts-studio-stepper {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 5px;
}
.ts-studio .ts-studio-tools { grid-template-columns: 1fr 1.35fr; }
.ts-studio .ts-studio-stepper {
  align-items: center;
  text-align: center;
  grid-template-columns: 1fr 1.5fr 1fr;
  font-variant-numeric: tabular-nums;
}
.ts-studio .ts-studio-stepper strong { color: var(--gold); font-size: 1.13em; }
.ts-studio .ts-studio-guest { border-bottom: 3px solid var(--tone); }
.ts-studio .ts-studio-guest b { color: var(--tone); }
.ts-studio .ts-studio-guest small { display: block; font-weight: 500; }
.ts-studio .ts-studio-columns {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
  margin-block: 15px;
}
.ts-studio .ts-studio-editor, .ts-studio .ts-studio-monitor {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ts-studio .ts-studio-editor .ts-studio-summary,
.ts-studio .ts-studio-effect, .ts-studio .ts-studio-location,
.ts-studio .ts-studio-impact, .ts-studio .ts-studio-muted, .ts-studio small {
  font-size: .91em;
  color: var(--quiet);
}
.ts-studio blockquote {
  color: var(--gold);
  padding: 9px 11px;
  border-left: 3px solid;
  background: #ffda8810;
}
.ts-studio .ts-studio-location, .ts-studio .ts-studio-bulletin { color: var(--gold); }
.ts-studio .ts-studio-range { width: 100%; accent-color: var(--mint); height: 28px; margin: 0; cursor: pointer; }
.ts-studio .ts-studio-hint { color: var(--gold); }
.ts-studio .ts-studio-notice, .ts-studio .ts-studio-pinned { color: var(--mint); }
.ts-studio .ts-studio-apply, .ts-studio .ts-studio-finish { background: var(--mint); color: #102a34; }
.ts-studio .ts-studio-chart svg { width: 100%; height: auto; display: block; }
.ts-studio .ts-studio-issue, .ts-studio .ts-studio-issues { color: #ffb2b7; }
.ts-studio .ts-studio-issues:empty { display: none; }
.ts-studio .ts-studio-confirmed {
  border: 1px solid var(--edge);
  padding: 10px;
  border-radius: 9px;
  background: #192d44;
}
.ts-studio .ts-studio-confirmed ol { font-size: .91em; padding-left: 1.45em; margin-block: 7px; }
.ts-studio .ts-studio-confirmed li + li { margin-top: 5px; }
.ts-studio .ts-studio-help { font-size: .94em; color: var(--quiet); }
.ts-studio .ts-studio-help p { margin-bottom: 7px; }
.ts-studio .ts-studio-help summary { color: var(--gold); cursor: pointer; padding-block: 11px; }
.ts-studio .ts-studio-finish[hidden] { display: none; }
@container (max-width: 620px) {
  .ts-studio .ts-studio-columns { grid-template-columns: minmax(0, 1fr); }
  .ts-studio :is(.ts-studio-actions, .ts-studio-modes, .ts-studio-tabs) button {
    padding-inline: 3px;
    font-size: .91em;
  }
}
`;
