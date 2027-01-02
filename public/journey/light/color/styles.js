export const styles = `
.kw-color {container:colorbench / inline-size; font-variant-numeric:tabular-nums; --sky:#83f0dc; --sun:#ffcd7e; --edge:#384e69}
.kw-color .co-body {display:grid; gap:11px}
.kw-color .co-body * {min-width:0}
.kw-color .co-caption,.kw-color .co-action,.kw-color .co-reading,.kw-color .co-controls {display:flex; align-items:center; flex-wrap:wrap; gap:7px}
.kw-color .co-caption {justify-content:space-between}
.kw-color .co-action {justify-content:center}
.kw-color .co-stack,.kw-color .co-duet,.kw-color .co-panel {display:grid; gap:9px; align-content:start}
.kw-color .co-panel {padding:12px; background:#18243a; border:1px solid #304460; border-radius:16px}
.kw-color .co-title {font-size:19px; letter-spacing:-.03em}
.kw-color .co-quiet {color:#c0cede; font-size:14px}
.kw-color .co-mint {color:var(--sky)}
.kw-color .co-gold {color:var(--sun)}
.kw-color .co-callout {color:var(--sun); background:#342e29; border-radius:12px; padding:8px 12px; display:flex; flex-wrap:wrap; align-items:center; gap:10px}
.kw-color .co-callout span {flex:1 1 175px}
.kw-color .co-live {position:absolute;width:1px;height:1px;clip-path:inset(50%);overflow:hidden}
.kw-color .co-reading {gap:6px; justify-content:center; font-size:14px}
.kw-color .co-reading b {font-family:ui-monospace,monospace; letter-spacing:-.04em}
.kw-color .co-swatch {border:1px solid #f8f4e877; border-radius:5px; width:20px; height:20px; display:inline-block; flex:none}
.kw-color .co-pair,.kw-color .co-tabs {display:grid; grid-template-columns:1fr 1fr; text-align:center; gap:7px}
.kw-color .co-tabs {grid-template-columns:repeat(3,minmax(0,1fr))}
.kw-color .co-channel {font-size:18px}
.kw-color .co-hero {width:100%; display:block; background:#080f21; border-radius:12px}
.kw-color .co-tile {background:#0d1729; padding:9px; border-radius:12px; display:grid; gap:6px}
.kw-color .co-plate,.kw-color .co-meter {display:grid; grid-template-columns:46px 1fr 46px; align-items:center; text-align:center; gap:8px}
.kw-color .co-meter {grid-template-columns:20px 1fr 63px; font-size:14px}
.kw-color .co-track {position:relative; background:#071122; height:11px; border-radius:6px}
.kw-color .co-track span {display:block; height:100%; border-radius:6px}
.kw-color .co-track i {position:absolute; top:-4px; height:19px; width:3px; background:white; box-shadow:0 0 0 1px #121a2d; border-radius:2px}
.kw-color .co-mid {display:flex; align-items:center; justify-content:center; gap:6px; flex-wrap:wrap}
.kw-color .co-bank {display:grid; gap:8px}
.kw-color .co-fader {display:grid; grid-template-columns: minmax(0,1fr) 44px 26px 44px; align-items:center; gap:6px; text-align:center}
.kw-color .co-lens {display:flex; align-items:center; gap:6px; flex-wrap:wrap; font-size:14px}
.kw-color .co-lens .co-swatch {width:27px; height:28px; line-height:26px; font-weight:800}
.kw-color .co-board {position:relative; background:#071122; border-radius:12px}
.kw-color .co-board svg {position:absolute; inset:0; width:100%; height:100%}
.kw-color .co-slot {display:flex; flex-direction:column; align-items:center; font-size:13px; gap:2px}
.kw-color .co-board .co-slot {position:absolute; transform:translate(-50%,-50%)}
.kw-color .co-slot .co-swatch {width:40px; height:23px; font-size:15px; font-weight:800}
.kw-color .co-window {position:absolute; transform:translate(-50%,-50%); border:2px solid #e7ecff; border-radius:16px 16px 4px 4px; text-align:center; font-weight:800; width:31px; line-height:38px}
.kw-color .co-matrix {display:grid; gap:6px; grid-template-columns:18px 1fr 1fr; align-items:center; text-align:center; font-size:14px}
.kw-color .co-key {display:grid; grid-template-columns:repeat(auto-fill,minmax(107px,1fr)); gap:7px}
.kw-color .co-key .co-tile {font-size:13px; padding:6px; gap:3px; text-align:center}
.kw-color .co-diagram {display:block; width:100%; max-width:320px; margin:auto}
.kw-color .co-tabs svg {width:100%; max-width:64px; display:block; margin:auto}
.kw-color .co-tabs .co-mid {margin-top:4px; gap:4px}
#kw-light .kw-color button {padding:6px 9px}
#kw-light .kw-color .co-slot {padding:4px; line-height:1.15; width:50px}
#kw-light .kw-color .co-knob {font-size:22px; padding:4px}
#kw-light .kw-color button[aria-pressed=true] {border-color:var(--sky); background:#143e48; box-shadow:inset 0 0 0 1px var(--sky)}
#kw-light .kw-color .co-highlight {border:2px solid var(--sun); box-shadow:0 0 14px #ffcd7e55}
#kw-light .kw-color :focus-visible {outline:3px solid var(--sun); outline-offset:2px; z-index:2}
.kw-color summary {cursor:pointer; padding:8px; color:var(--sky)}
@container colorbench (min-width:675px) {
  .kw-color .co-duet {grid-template-columns:minmax(0,1.33fr) minmax(287px,1fr); gap:14px; align-items:start}
  .kw-color .co-panel {padding:16px; gap:13px}
}
@container colorbench (max-width:350px) {
  .kw-color .co-panel {padding:7px}
  .kw-color .co-reading {font-size:13px; gap:4px}
  .kw-color .co-lens {gap:3px; font-size:13px}
  .kw-color .co-fader {gap:3px}
  .kw-color .co-tabs {gap:4px}
}
`;
