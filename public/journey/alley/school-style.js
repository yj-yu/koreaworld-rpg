export const schoolStyle = `
#alley-day .ac-blocks .ac-training {
  display:grid;
  grid-column:1/-1;
  background:#e1eddc;
  border-top-color:#417654;
  min-height:0;
  padding:13px 18px;
  gap:4px;
}
#alley-day .ac-school progress {display:block;width:100%;height:12px;accent-color:#306651}
#alley-day .ac-school h3 {margin:18px 0 9px}
#alley-day .ac-school [aria-pressed=true] {color:#fff;background:#20565a}
#alley-day .ac-lesson-list {display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px}
#alley-day .ac-lesson-list button {
  display:flex;flex-direction:column;justify-content:flex-start;align-items:flex-start;
  gap:6px;padding:13px;text-align:left;border-top:4px solid #477c85
}
#alley-day .ac-lesson-list strong {font-size:17px}
#alley-day .ac-lesson-list small {font-weight:550}
#alley-day .ac-lesson-list [data-passed=solo] {background:#dcebd9;border-top-color:#436345}
#alley-day .ac-lesson-list [data-passed=guided] {background:#ffedcb;border-top-color:#ab622c}
#alley-day .ac-lesson-goal {margin-bottom:10px;padding:14px;background:#fff0cf;border-radius:12px}
#alley-day .ac-lesson-goal strong {color:#643a21}
#alley-day button.ac-attempt {background:#ebe9df;border:1px dashed #887c6c}
@media(max-width:820px){
  #alley-day .ac-lesson-list {grid-template-columns:repeat(2,minmax(0,1fr))}
}
@media(max-width:380px){
  #alley-day .ac-lesson-list {grid-template-columns:minmax(0,1fr)}
}
`;
