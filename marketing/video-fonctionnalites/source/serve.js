const http=require('http'),fs=require('fs'),path=require('path');
const DIST=path.join(__dirname,'dist');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript','.css':'text/css','.png':'image/png','.jpg':'image/jpeg','.json':'application/json','.ttf':'font/ttf','.woff2':'font/woff2','.ico':'image/x-icon'};
module.exports=(port)=>new Promise(ok=>{const s=http.createServer((q,r)=>{let f=path.join(DIST,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(DIST)||!fs.existsSync(f)||fs.statSync(f).isDirectory())f=path.join(DIST,'index.html');r.writeHead(200,{'Content-Type':T[path.extname(f)]||'application/octet-stream'});fs.createReadStream(f).pipe(r);});s.listen(port,()=>ok(s));});
