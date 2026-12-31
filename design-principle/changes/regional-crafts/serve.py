from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
import subprocess,threading,pathlib,mimetypes,functools
@functools.lru_cache(None)
def fetch(rev,path):
 if path=='/':
  return b'<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="/public/ui/controls.css"><link rel="stylesheet" href="/public/ui/screens.css"><body></body></html>'
 if path in ['/node_modules/three/build/three.module.js','/node_modules/three/build/three.core.js']:return pathlib.Path(path[1:]).read_bytes()
 if '..' in path or not path.startswith('/public/') or not path.endswith(('.js','.css','.json')):return None
 r=subprocess.run(['git','show',rev+':'+path[1:]],capture_output=True,env={**__import__('os').environ,'GIT_NO_LAZY_FETCH':'1'})
 if r.returncode:print('missing',path,flush=True);return None
 return r.stdout
class Server(BaseHTTPRequestHandler):
 def log_message(self,*a):pass
 def do_GET(self):
  x=fetch(self.server.rev,self.path)
  if x is None:self.send_error(404);return
  self.send_response(200)
  self.send_header('Content-Type',(mimetypes.guess_type(self.path)[0] or 'text/html')+';charset=utf-8')
  self.end_headers()
  self.wfile.write(x)
for port,rev in [(18571,'6a4ab3d33aba6e30a37c34d7a6c7d6059990d7b2'),(18572,'ef958b9c09928a03307bb5d5944e974e9f906389')]:
 s=ThreadingHTTPServer(('127.0.0.1',port),Server)
 s.rev=rev
 if port==18571:threading.Thread(target=s.serve_forever,daemon=True).start()
 else:s.serve_forever()
