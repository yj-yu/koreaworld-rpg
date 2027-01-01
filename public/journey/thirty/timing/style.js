export const style = `
.ts-window {color:#ecf5ff;font-size:15px;line-height:1.5}
.ts-window .tw-box {
  padding:14px;
  background:#172940;
  border:1px solid #46637b;
  border-radius:13px;
  margin:10px 0;
  min-width:0;
}
.ts-window h3,.ts-window h4 {margin:0 0 8px;color:#a4efd8;font-size:17px}
.ts-window p {margin:6px 0 10px}
.ts-window .tw-help {color:#c5d8ec;font-size:14px}
.ts-window .tw-banner {background:#3f342c;color:#ffe0a4;padding:10px;border-radius:10px}
.ts-window .tw-row {display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:8px 0}
.ts-window .tw-row button {flex:auto}
.ts-window .tw-range {
  margin:0;
  width:100%;
  min-height:44px;
  accent-color:#a4efd8;
  direction:ltr;
}
.ts-window .tw-track {
  width:100%;
  display:grid;
  grid-template-columns:repeat(61,1fr);
  height:24px;
  align-items:stretch;
  overflow:hidden;
  background:#0a1525;
  border-radius:5px;
  padding:0 7px;
}
.ts-window .tw-tick {position:relative;border-bottom:4px solid transparent}
.ts-window .tw-marked {border-bottom-color:#ffe59f}
.ts-window .tw-match {background:#61cdb1}
.ts-window .tw-other {
  background:repeating-linear-gradient(135deg,#feab81,#feab81 2px,#834230 2px,#834230 4px)
}
.ts-window .tw-tick.tw-head::before {
  content:"";
  position:absolute;
  inset:0 0;
  outline:2px solid white;
  z-index:1;
}
.ts-window .tw-scale {
  display:flex;
  justify-content:space-between;
  color:#bed2eb;
  font-size:14px;
  font-variant-numeric:tabular-nums;
}
.ts-window .tw-columns {
  display:grid;
  gap:12px;
  grid-template-columns:repeat(auto-fit,minmax(min(345px,100%),1fr));
  align-items:start;
}
.ts-window .tw-chip {
  padding:5px 8px;
  border-radius:6px;
  border:1px solid #476882;
  color:#dceafb;
  font-size:14px;
}
.ts-window .tw-bad {color:#ffd29a;background:#4a2e29;border-color:#da9067}
.ts-window .tw-match-message {color:#94f3cb}
.ts-window .tw-record {padding:10px 0;border-top:1px solid #405974}
.ts-window .tw-record strong {display:block;color:#ffe3a2}
.ts-window .tw-detail {
  display:grid;
  grid-template-columns:1fr auto;
  gap:4px 12px;
  margin:8px 0;
  font-size:14px;
}
.ts-window dd {margin:0;font-variant-numeric:tabular-nums}
.ts-window summary {min-height:44px;cursor:pointer;padding:10px 0;color:#c0dff9}
.ts-window button:disabled {opacity:.6;cursor:default!important}
.ts-window .tw-compare {
  display:grid;
  grid-template-columns:1fr 1fr;
  gap:10px;
}
.ts-window .tw-difference {padding:8px;background:#302f3d;border-radius:8px}
@media (max-width:440px) {
  .ts-window .tw-box {padding:10px}
  .ts-window .tw-compare {grid-template-columns:1fr}
}
`;
