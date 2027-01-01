export const css = `
#thirty {
  width:min(944px,96vw);
  height:min(890px,96dvh);
  max-width:100vw;
  max-height:100dvh;
  margin:auto;
  padding:0;
  color:#f5f5ec;
  background:#101d30;
  border:1px solid #627489;
  border-radius:16px;
  box-shadow:0 20px 70px #01091dda;
  font:16px/1.52 system-ui,sans-serif;
  color-scheme:dark;
  text-align:left;
  overflow:hidden;
  word-break:keep-all;
  overflow-wrap:anywhere;
}
#thirty[open] {display:flex;flex-direction:column}
#thirty::backdrop {background:#070e1cc9}
#thirty * {box-sizing:border-box}
#thirty :focus-visible {outline:3px solid #ffe591;outline-offset:2px}
#thirty button {font-family:inherit;touch-action:manipulation}
#thirty .ts-bar {
  padding:8px 14px;
  display:flex;
  align-items:center;
  gap:10px;
  border-bottom:1px solid #34455b;
  background:#14253d;
}
#thirty .ts-heading {flex:1;font-size:17px;font-weight:700;margin:0}
#thirty .ts-notice:not(:empty) {padding:6px 16px;color:#ffe5ae;background:#452f1b;font-size:14px}
#thirty .ts-page {
  flex:1;
  overflow:auto;
  overscroll-behavior:contain;
  padding:clamp(10px,2.5vw,22px);
  scrollbar-gutter:stable;
  scroll-padding:12px;
}
#thirty .ts-action {
  cursor:pointer;
  font:inherit;
  font-size:15px;
  font-weight:650;
  background:#223951;
  color:#f6faff;
  border:1px solid #607992;
  border-radius:10px;
  padding:9px 13px;
  min-width:44px;
  min-height:44px;
  line-height:1.4;
  text-align:center;
  white-space:normal;
  transition:background .15s;
}
#thirty .ts-action:disabled {opacity:.55;cursor:default}
#thirty .ts-action[hidden] {display:none}
#thirty .ts-accent,#thirty .ts-action[aria-pressed=true] {
  color:#0a2a2d;
  background:#91ebce;
  border-color:#91ebce;
}
#thirty .ts-row {display:flex;align-items:center;flex-wrap:wrap;gap:10px;margin:12px 0}
#thirty .ts-row > button {flex:1 1 auto}
#thirty .ts-hub h3 {color:#fff6df;font-size:21px;margin:18px 0 8px;line-height:1.35}
#thirty .ts-hub p {margin:6px 0 12px;color:#cedaea;font-size:15px}
#thirty .ts-hub .ts-kicker {color:#9fefd6;font-size:14px;font-weight:750;letter-spacing:.03em}
#thirty .ts-hub .ts-hero {
  border-radius:15px;
  overflow:hidden;
  position:relative;
  background:linear-gradient(115deg,#263c59,#2e375a);
  display:grid;
  grid-template-columns:1.3fr 1fr;
  align-items:end;
}
#thirty .ts-hero > div {padding:18px}
#thirty .ts-hero h3 {margin:6px 0;font-size:clamp(21px,3vw,29px)}
#thirty .ts-hero svg {width:100%;display:block}
#thirty .ts-list {
  display:grid;
  grid-template-columns:repeat(auto-fit,minmax(min(330px,100%),1fr));
  gap:10px;
}
#thirty .ts-action.ts-ticket {display:flex;align-items:center;gap:14px;text-align:left}
#thirty .ts-ticket b {
  display:grid;
  place-items:center;
  border-radius:50%;
  width:40px;
  height:40px;
  flex-shrink:0;
  background:#153043;
  border:2px solid #78dcc0;
  color:#aaf5da;
  font-variant-numeric:tabular-nums;
}
#thirty .ts-ticket small {display:block;color:#c5d8ea;font-size:14px;margin-top:4px;font-weight:400}
#thirty .ts-ticket em {display:block;font-style:normal;color:#ffdc97;font-size:14px;margin-top:6px}
#thirty .ts-panel {border:1px solid #455972;border-radius:12px;padding:12px;margin:10px 0}
#thirty .ts-panel h3 {font-size:17px;margin:0 0 6px}
#thirty .ts-table {display:grid;grid-template-columns:1.25fr 1fr 1fr;align-items:center;gap:8px;font-size:14px}
#thirty .ts-table button {padding:8px 4px;font-size:14px}
#thirty .ts-table strong {text-align:center;color:#a8eed6}
#thirty .ts-unit small {display:block;color:#c5d8eb;font-size:13px}
#thirty .ts-filter {flex:1 1 160px;min-width:0;font-size:14px}
#thirty .ts-filter input,#thirty .ts-filter select {display:block;width:100%;margin-top:5px;padding:8px;min-height:44px;background:#223951;border:1px solid #607992;color:#f6faff;border-radius:9px;font:inherit}
#thirty .ts-hub details {margin:14px 0}
#thirty .ts-hub summary {cursor:pointer;min-height:44px;padding:10px 0;color:#a8eed6}
@media(hover:hover) {
  #thirty .ts-action:hover {background:#375574}
  #thirty .ts-accent:hover,#thirty .ts-action[aria-pressed=true]:hover {background:#b4fde2}
}
@media(max-width:640px),(max-height:480px) {
  #thirty {width:100vw;height:100dvh;border:0;border-radius:0}
  #thirty .ts-page {scrollbar-gutter:auto;padding-bottom:max(16px,env(safe-area-inset-bottom))}
  #thirty .ts-bar {padding:6px 10px;gap:8px}
  #thirty .ts-heading {font-size:15px}
  #thirty .ts-bar button {padding:8px}
}
@media(max-width:640px) {
  #thirty .ts-hub .ts-hero {grid-template-columns:1fr}
  #thirty .ts-hero svg {max-height:105px;margin-left:auto;width:auto;max-width:100%}
  #thirty .ts-hero > div {padding:14px 14px 0}
  #thirty .ts-action.ts-ticket {gap:10px;padding:10px}
}
@media(prefers-reduced-motion:reduce) {
  #thirty .ts-action {transition:none}
}
`;
