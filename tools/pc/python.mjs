// One repository-wide executable selector for the UE checks, the local
// game server and both PC archives. Keep paths and arguments separate.
import { spawn } from 'node:child_process';
import { python } from '../../scripts/lib/python.mjs';

const task=spawn(python,['-B',...process.argv.slice(2)],{stdio:'inherit',windowsHide:true});
const stop=()=>{ if(task.exitCode===null && !task.killed) task.kill(); };
process.once('SIGTERM',stop);
process.once('SIGINT',stop);
task.once('error',error=>{
  console.error('Cannot start Python. Set PYTHON to the Python 3 executable.',error.message);
  process.exitCode=1;
});
task.once('close',(code,signal)=>{
  process.removeListener('SIGTERM',stop);
  process.removeListener('SIGINT',stop);
  if(!process.exitCode) process.exitCode=code??(signal==='SIGINT'?130:1);
});
