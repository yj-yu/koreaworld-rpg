export const style = `
#kw-light .lm-room {
  container-type: inline-size;
  color: #f8f4e8;
  font-size: 15px;
  line-height: 1.42;
  overflow-wrap: anywhere;
  --lm-mint: #83f0dc;
  --lm-amber: #ffcd7e;
  --lm-dim: #b3c3d9;
  --lm-stroke: #425a76;
}
#kw-light .lm-room * { min-width: 0; box-sizing: border-box; }
#kw-light .lm-room h3 { margin: 0; }
#kw-light .lm-room button { min-height: 44px; min-width: 44px; }
#kw-light .lm-room .lm-header, #kw-light .lm-room .lm-tools, #kw-light .lm-room .lm-stamps,
#kw-light .lm-room .lm-events li {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
#kw-light .lm-room .lm-goal { margin-block: 6px 12px; }
#kw-light .lm-room .lm-tools { justify-content: flex-start; }
#kw-light .lm-room .lm-tools button { padding-inline: 10px; }
#kw-light .lm-room .lm-status { color: var(--lm-amber); padding-block: 5px; }
#kw-light .lm-room .lm-status:empty { padding-block: 3px; }
#kw-light .lm-room .lm-layout, #kw-light .lm-room .lm-figure,
#kw-light .lm-room .lm-side, #kw-light .lm-room .lm-card {
  display: grid;
  gap: 10px;
  align-items: start;
}
#kw-light .lm-room .lm-card {
  padding: 12px;
  background: #18243a;
  border: 1px solid #30465f;
  border-radius: 14px;
}
#kw-light .lm-room .lm-plane { position: relative; margin: 9px; }
#kw-light .lm-room .lm-drawing { display: block; width: 100%; height: auto; border-radius: 14px; }
#kw-light .lm-room .lm-spot {
  display: block;
  position: absolute;
  margin: -22px 0 0 -22px;
  padding: 0;
  width: 44px;
  height: 44px;
  border: 2px solid transparent;
  border-radius: 50%;
  background: transparent;
}
#kw-light .lm-room .lm-spot:focus-visible { outline-offset: -1px; }
#kw-light .lm-room .lm-keys {
  display: grid;
  gap: 7px;
  grid-template-columns: repeat(auto-fit,minmax(64px,1fr));
}
#kw-light .lm-room .lm-device { padding: 6px; font-size: 17px; }
#kw-light .lm-room .lm-chosen { border-color: var(--lm-mint); }
#kw-light .lm-room .lm-hint { outline: 2px solid var(--lm-amber); outline-offset: 1px; }
#kw-light .lm-room .lm-cyan, #kw-light .lm-room .lm-met { color: var(--lm-mint); }
#kw-light .lm-room .lm-amber { color: var(--lm-amber); }
#kw-light .lm-room .lm-muted { color: var(--lm-dim); font-size: 14px; }
#kw-light .lm-room .lm-alert { color: #ffaaa2; }
#kw-light .lm-room .lm-stamps { justify-content: flex-start; gap: 6px; }
#kw-light .lm-room .lm-stamps span {
  display: grid; place-items: center; width: 30px; height: 30px; border-radius: 50%;
  color: var(--lm-dim); border: 1px solid var(--lm-stroke); font-weight: 700;
}
#kw-light .lm-room .lm-stamps .lm-sealed { color: #092c29; background: var(--lm-mint); }
#kw-light .lm-room .lm-table { width: 100%; border-collapse: collapse; font-variant-numeric: tabular-nums; }
#kw-light .lm-room .lm-table th, #kw-light .lm-room .lm-table td {
  padding: 6px 2px; text-align: center; border-bottom: 1px solid #334c66;
}
#kw-light .lm-room .lm-notes { margin-top: 9px; }
#kw-light .lm-room .lm-notes summary {
  min-height: 44px; cursor: pointer; padding: 10px 12px;
  border: 1px solid var(--lm-stroke); border-radius: 11px; color: var(--lm-dim);
}
#kw-light .lm-room .lm-notes > strong { display: block; margin-block: 9px; }
#kw-light .lm-room .lm-events { list-style: none; padding: 0; }
#kw-light .lm-room .lm-events li { border-top: 1px solid #334860; padding-block: 5px; }
#kw-light .lm-room .lm-dial { display: grid; gap: 9px; align-items: center; grid-template-columns: 46px 1fr 46px; }
#kw-light .lm-room .lm-dial button { padding: 3px; font-size: 19px; }
#kw-light .lm-room .lm-scale {
  height: 17px; position: relative;
  background: repeating-linear-gradient(90deg, #637c99 0 1px, transparent 1px 6.25%);
  border-bottom: 1px solid #637c99;
}
#kw-light .lm-room .lm-pointer {
  position: absolute; width: 5px; top: -4px; bottom: -4px;
  background: var(--lm-amber); transform: translateX(-50%); border-radius: 3px;
}
@container (min-width: 680px) {
  #kw-light .lm-room .lm-layout { grid-template-columns: minmax(0,1.55fr) minmax(270px,1fr); gap: 16px; }
  #kw-light .lm-room .lm-side { padding-top: 9px; }
}
@media (prefers-reduced-motion: no-preference) {
  #kw-light .lm-room .lm-pulse { animation: lm-flow 3s linear infinite; }
  @keyframes lm-flow { to { stroke-dashoffset: -62; } }
}
`;
