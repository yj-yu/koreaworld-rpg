export const styles=`
.wv-room {container:wavebench / inline-size;font-variant-numeric:tabular-nums;--edge:#39526d;--teal:#83f0dc;--goal:#ffcd7e}
.wv-room .wv-status {position:absolute;clip-path:inset(50%);overflow:hidden;width:1px;height:1px}
.wv-room .wv-body,.wv-room .wv-grid,.wv-room .wv-stack,.wv-room .wv-panel,.wv-room .wv-well {display:grid;align-content:start;gap:10px}
.wv-room .wv-body * {min-width:0}
.wv-room .wv-panel {padding:12px;border-radius:16px;background:#18243a;border:1px solid #304867}
.wv-room .wv-well {background:#0b1426;border-radius:12px;padding:10px;gap:6px}
.wv-room .wv-line,.wv-room .wv-controls,.wv-room .wv-legend,.wv-room .wv-hint {display:flex;align-items:center;gap:7px;flex-wrap:wrap}
.wv-room .wv-line {justify-content:space-between}
.wv-room .wv-legend {justify-content:center;font-size:14px;gap:12px}
.wv-room .wv-hero {width:100%;display:block;background:#081222;border-radius:11px}
.wv-room .wv-hint {color:var(--goal);background:#362e25;padding:10px;border-radius:12px}
.wv-room .wv-hint span {flex:1 1 140px}
.wv-room .wv-label {font-size:19px;letter-spacing:-.03em}
.wv-room .wv-help {font-size:14px;color:#c3d3e9}
.wv-room .wv-mint {color:var(--teal)}
.wv-room .wv-gold {color:var(--goal)}
.wv-room .wv-pair,.wv-room .wv-split {display:grid;grid-template-columns:1fr 1fr;align-items:center;gap:8px}
.wv-room .wv-dose {display:grid;grid-template-columns:44px 1fr 44px;gap:5px;align-items:center;text-align:center;background:#101b30;border-radius:12px;padding:6px}
.wv-room .wv-dose span {display:block;font-size:13px;color:#c6d3e7}
.wv-room .wv-dose strong {font-size:18px}
.wv-room .wv-read {display:grid;grid-template-columns:1fr 1fr 1fr;align-items:center;text-align:center;font-size:14px;gap:3px}
.wv-room .wv-slider {display:grid;align-items:center;font-size:14px;color:#bfcfe5}
.wv-room .wv-slider input {width:100%;padding:2px;accent-color:var(--teal);cursor:pointer}
.wv-room .wv-dial {width:76px;height:76px;display:block}
.wv-room .wv-disc {display:flex;align-items:center;justify-content:center;gap:8px}
.wv-room .wv-details summary {cursor:pointer;padding:8px;color:var(--teal)}
#kw-light .wv-room button {padding:6px 10px}
#kw-light .wv-room .wv-dose button {font-size:21px;padding:3px}
#kw-light .wv-room [aria-pressed=true] {box-shadow:inset 0 0 0 1px var(--teal);background:#123d47;border-color:var(--teal)}
#kw-light .wv-room button.wv-guide {border:2px solid var(--goal);box-shadow:0 0 11px #ffcd7e55}
@container wavebench (min-width:684px) {
  .wv-room .wv-grid {grid-template-columns:minmax(0,1.44fr) minmax(280px,1fr);gap:14px}
  .wv-room .wv-panel {padding:15px;gap:12px}
}
@container wavebench (max-width:400px) {
  .wv-room .wv-panel {padding:7px}
  .wv-room .wv-read {font-size:13px}
  .wv-room .wv-split {grid-template-columns:1fr}
  .wv-room .wv-split .wv-hero {width:min(100%,230px);margin:auto}
}
`;
