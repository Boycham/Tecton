// A small static server for the tests: serves the site folder as GitHub Pages would.
// One change: it takes "upgrade-insecure-requests" out of the page's security policy, because over plain http on this
// machine Safari and Firefox would turn every file request into https and load nothing.   node serve.js [port]
const http=require('http'),fs=require('fs'),path=require('path');
const ROOT=path.resolve(__dirname,'..'),PORT=+process.argv[2]||8770;
const TYPES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.glb':'model/gltf-binary',
  '.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.txt':'text/plain; charset=utf-8','.md':'text/markdown; charset=utf-8'};
http.createServer((req,res)=>{
  let rel;try{rel=decodeURIComponent(new URL(req.url,'http://x').pathname)}catch(e){res.writeHead(400);return res.end()}
  if(rel.endsWith('/'))rel+='index.html';
  const file=path.join(ROOT,rel);
  if(file!==ROOT&&!file.startsWith(ROOT+path.sep)){res.writeHead(403);return res.end()}
  fs.readFile(file,(err,buf)=>{
    if(err){res.writeHead(404,{'Content-Type':'text/plain'});return res.end('not found')}
    const ext=path.extname(file).toLowerCase();
    if(ext==='.html')buf=Buffer.from(buf.toString('utf8').replace(/;\s*upgrade-insecure-requests/,''));
    res.writeHead(200,{'Content-Type':TYPES[ext]||'application/octet-stream','Cache-Control':'no-store'});res.end(buf)});
}).listen(PORT,'127.0.0.1',()=>console.log('site on http://127.0.0.1:'+PORT));
