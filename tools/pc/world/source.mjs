// One checkout is the game for both development clients. Start the same
// Vite entry, worker graph and public modules as the web developer. Do
// not build a second dist/, open another service, or poll the world tree.
import { realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { performance } from 'node:perf_hooks';

const root=fileURLToPath(new URL('../../../',import.meta.url));
const host='127.0.0.1';
const headers={
  'Referrer-Policy':'no-referrer',
  'Cross-Origin-Resource-Policy':'same-origin',
  'X-Frame-Options':'DENY',
  'Content-Security-Policy':"default-src 'self' data: blob: 'unsafe-inline' 'wasm-unsafe-eval'; frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'"
};

export function sourceOptions() {
  const cacheDir=join(root,'out','pc-dev','vite');
  const allow=[join(root,'index.html'),join(root,'src'),join(root,'public'),
    realpathSync(join(root,'node_modules')),cacheDir];
  return {
    root,cacheDir,envFile:false,logLevel:'error',clearScreen:false,
    // Keep a selected citizen alive until the player closes deliberately.
    // Editing the checkout must never trigger an automatic browser reload.
    server:{host,port:0,strictPort:true,open:false,hmr:false,
      cors:false,headers,fs:{strict:true,allow}},
    plugins:[{
      name:'koop-private-local-play',
      // Vite skips null overrides when merging vite.config.js. Set the
      // option after that merge, before the file watcher is created.
      config({server}) { server.watch=null; },
      configureServer(server) {
        server.middlewares.use((req,res,next)=>{
          const local=host+':'+req.socket.localPort;
          if (req.headers.host!==local || !['GET','HEAD'].includes(req.method) ||
              req.headers.origin && req.headers.origin!=='http://'+local) {
            res.writeHead(403).end();
            return;
          }
          next();
        });
      }
    }]
  };
}

export async function openSource() {
  const start=performance.now();
  const {createServer}=await import('vite');
  const service=await createServer(sourceOptions());
  try {
    await service.listen();
    const bound=service.httpServer.address();
    if (bound.address!==host) throw Error('Local game requires loopback');
    console.log('공통 원본 / Game source',Math.round(performance.now()-start),'ms');
    return {url:'http://'+host+':'+bound.port+'/',close:()=>service.close()};
  } catch (error) {
    await service.close();
    throw error;
  }
}
