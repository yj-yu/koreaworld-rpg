export const css = `
#kw-light .kw-sh-room {
  container-type: inline-size;
  color: #f8f4e8;
  font-variant-numeric: tabular-nums;
  --muted: #b3c3d9;
  --aqua: #83f0dc;
  --gold: #ffcd7e;
}
#kw-light .kw-sh-room svg {
  width: 100%;
  height: auto;
  display: block;
}
#kw-light .kw-sh-room h3, #kw-light .kw-sh-room p { margin: 0; }
#kw-light .kw-sh-room .kw-sh-goal { margin: 6px 0 12px; color: var(--muted); }
#kw-light .kw-sh-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 4px 10px;
  flex-wrap: wrap;
}
#kw-light .kw-sh-heading strong { color: var(--aqua); }
#kw-light .kw-sh-columns {
  display: grid;
  grid-template-columns: minmax(0,1.16fr) minmax(0,1fr);
  gap: 20px;
  align-items: start;
}
#kw-light .kw-sh-gallery, #kw-light .kw-sh-bench {
  display: flex;
  flex-direction: column;
  gap: 9px;
  min-width: 0;
}
#kw-light .kw-sh-bench {
  padding: 13px;
  background: #18243a;
  border: 1px solid #394861;
  border-radius: 15px;
}
#kw-light .kw-sh-lesson, #kw-light .kw-sh-hint { color: var(--gold); }
#kw-light .kw-sh-dials { display: grid; gap: 6px; }
#kw-light .kw-sh-dial {
  display: grid;
  align-items: center;
  grid-template-columns: minmax(0,1fr) minmax(168px,1.15fr);
  gap: 4px;
  padding: 4px 5px;
  border: 1px solid #405574;
  border-radius: 12px;
  background: #111e33;
}
#kw-light .kw-sh-dial > span { padding-left: 4px; }
#kw-light .kw-sh-dial.tip {
  background: #503d2a;
  border-color: var(--gold);
}
#kw-light .kw-sh-bar, #kw-light .kw-sh-inspection {
  display: grid;
  grid-template-columns: 44px minmax(0,1fr) 44px;
  gap: 4px;
  text-align: center;
  align-items: center;
}
#kw-light .kw-sh-bar button, #kw-light .kw-sh-inspection button { font-size: 19px; padding: 0; }
#kw-light .kw-sh-bar strong { color: var(--aqua); font-size: .93em; }
#kw-light .kw-sh-bar.single { grid-template-columns: minmax(0,1fr) 44px; }
#kw-light .kw-sh-choices, #kw-light .kw-sh-history, #kw-light .kw-sh-legend {
  display: flex;
  align-items: stretch;
  gap: 6px;
  flex-wrap: wrap;
}
#kw-light .kw-sh-choices > *, #kw-light .kw-sh-history > *, #kw-light .kw-sh-legend span {
  flex: 1;
  padding-inline: 5px;
  text-align: center;
}
#kw-light .kw-sh-room button[aria-pressed="true"]:not(.kw-sh-window) {
  box-shadow: inset 0 0 0 1px var(--aqua);
  color: var(--aqua);
  border-color: var(--aqua);
  background: #18404d;
}
#kw-light .kw-sh-room .kw-sh-follow { background: var(--aqua); color: #112436; }
#kw-light .kw-sh-message { color: var(--aqua); }
#kw-light .kw-sh-room small {
  color: var(--muted);
  font-size: .92em;
}
#kw-light .kw-sh-readout {
  font-size: .93em;
  color: var(--muted);
}
#kw-light .kw-sh-ray { margin-inline: auto; width: min(100%, 400px); }
#kw-light .kw-sh-aperture {
  position: relative;
  width: min(100%, 435px);
  align-self: center;
}
#kw-light .kw-sh-glass {
  position: absolute;
  inset: 15%;
  display: grid;
  grid-template-columns: repeat(var(--count),minmax(0,1fr));
  grid-template-rows: repeat(var(--count),minmax(0,1fr));
}
#kw-light .kw-sh-glass button.kw-sh-window {
  min-width: 0;
  min-height: 0;
  padding: 0;
  border: 0;
  border-radius: 12%;
  background: transparent;
}
#kw-light .kw-sh-glass .kw-sh-window:is(:hover,:focus-visible) {
  outline: 2px solid white;
  outline-offset: -2px;
}
#kw-light .kw-sh-room .kw-sh-caption { color: var(--muted); text-align: center; }
#kw-light .kw-sh-thumbs { display: flex; gap: 5px; justify-content: center; }
#kw-light .kw-sh-thumbs > div {
  width: min(25%, 104px);
  min-width: 0;
  text-align: center;
  font-size: .92em;
}
#kw-light .kw-sh-thumbs svg { margin-block: 4px; }
#kw-light .kw-sh-legend span {
  font-size: .91em;
  font-weight: 650;
  padding-block: 5px;
  border-radius: 6px;
  border: 1px solid #4a5f78;
}
#kw-light .kw-sh-details { margin-top: 12px; }
#kw-light .kw-sh-details summary { cursor: pointer; padding-block: 10px; color: var(--gold); }
#kw-light .kw-sh-details p { margin-bottom: 9px; color: var(--muted); }
@container (max-width: 665px) {
  #kw-light .kw-sh-columns { grid-template-columns: minmax(0,1fr); gap: 14px; }
  #kw-light .kw-sh-bench { padding: 9px; }
}
@container (max-width: 360px) {
  #kw-light .kw-sh-dial { font-size: .91em; grid-template-columns: minmax(0,1fr) 151px; }
  #kw-light .kw-sh-history, #kw-light .kw-sh-choices { font-size: .93em; }
}
`;
