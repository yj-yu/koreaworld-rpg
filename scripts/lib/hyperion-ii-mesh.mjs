import {rowMesh} from './landmark-row-mesh.mjs';
import {panes} from './hyperion-ii-glass.mjs';

export function meshFor(row){
  return rowMesh(row,panes(row.side==='east'));
}
