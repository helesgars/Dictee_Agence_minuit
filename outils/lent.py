# téléphone avec réseau lent et sans voix française : le mot doit quand même s'entendre
import time,threading,http.server,functools,os,sys
from playwright.sync_api import sync_playwright
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a):pass
    def do_GET(s):
        if '/voix/' in s.path:
            r=s.headers.get('Range');f=s.translate_path(s.path);d=open(f,'rb').read();deb=200000
            if r:
                a,b=r.split('=')[1].split('-');a=int(a);b=int(b or len(d)-1);p=d[a:b+1];s.send_response(206);s.send_header('Content-Range',f'bytes {a}-{b}/{len(d)}')
            else:p=d;s.send_response(200)
            s.send_header('Content-Type','audio/mpeg');s.send_header('Content-Length',str(len(p)));s.end_headers()
            try:
                for i in range(0,len(p),20000):s.wfile.write(p[i:i+20000]);time.sleep(20000/deb)
            except Exception:pass
            return
        super().do_GET()
srv=http.server.ThreadingHTTPServer(('127.0.0.1',8230),functools.partial(H,directory='/home/claude/agence-minuit'));threading.Thread(target=srv.serve_forever,daemon=True).start()
with sync_playwright() as q:
    b=q.chromium.launch(args=['--autoplay-policy=no-user-gesture-required']);c=b.new_context(viewport={'width':390,'height':760},service_workers=sys.argv[1] if len(sys.argv)>1 else 'block');p=c.new_page();p.on('console',lambda m:m.type=='warning' and print('   ',m.text[:120]))
    p.add_init_script("window.__joue=[];const P=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(){const t=performance.now();this.addEventListener('playing',()=>__joue.push([Math.round(t),Math.round(this.duration*100)/100]),{once:true});return P.call(this)}")
    p.goto('http://127.0.0.1:8230/');p.wait_for_timeout(1500)
    for t in ['une cathédrale','le roi','le duc','la faim']:
        t0=time.time();p.evaluate("t=>{window.__n=__joue.length;window.__t0=performance.now();return Voix.dire(t)}",t);print(t,'joué :',p.evaluate("__joue.slice(__n).map(x=>[Math.round(x[0]-__t0)+' ms',x[1]+' s'])"),f'{time.time()-t0:.1f}s')
