import json,sys,subprocess,time
from playwright.sync_api import sync_playwright
F=json.load(open('/home/claude/outils/fiches.json'))
s=subprocess.Popen([sys.executable,'/home/claude/outils/serveur.py','/home/claude/agence-minuit','8123']);time.sleep(1)
K=3072/1659
cas={"9":("117002bb",[(245,155),(1145,185),(1169,2062),(261,2110)]),"7*":("735f7c29",[(257,190),(1283,153),(1299,592),(237,614)]),"8*":("735f7c29",[(154,783),(1340,760),(1358,1292),(129,1290)]),"9*":("735f7c29",[(204,1567),(1349,1573),(1369,2160),(185,2130)])}
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.on('console',lambda m:print('>',m.text) if m.type=='error' else None)
    pg.goto('http://127.0.0.1:8123/README.txt' if 0 else 'http://127.0.0.1:8123/js/ocr.js')
    pg.goto('about:blank');pg.route('**/essai.html',lambda r:r.fulfill(content_type='text/html',body='<meta charset=utf-8><base href="http://127.0.0.1:8123/"><input type=file id=f><script src="lib/ocr/tesseract.min.js"></script><script src="js/ocr.js"></script>'))
    pg.goto('http://127.0.0.1:8123/essai.html')
    tot=0
    for k,(f,q) in cas.items():
      if len(sys.argv)>1 and k not in sys.argv[1:]: continue
      pg.set_input_files('#f',f'/mnt/user-data/uploads/{f}-image.jpg')
      r=pg.evaluate("""async([q,K,tourne])=>{let c=await OCR.charger(document.getElementById('f').files[0]);let t=performance.now();
        const e=c.width/3072; q=q.map(([x,y])=>({x:x*K*e,y:y*K*e})); let sens=await OCR.orientation(c);
        const t1=performance.now();
        for(let i=0;i<sens;i++){const H=c.height;c=OCR.tourner(c,1);q=q.map(p=>({x:H-p.y,y:p.x}));}
        // réordonne : haut-gauche en premier
        let i0=0;q.forEach((p,i)=>{if(p.x+p.y<q[i0].x+q[i0].y)i0=i});q=[0,1,2,3].map(i=>q[(i0+i)%4]);
        const T=OCR.redresser(c,q);const r=await OCR.lire(T);
        return {sens,struct:r.structure,ent:Fiche.analyser(r.lignes).map(e=>[e.cat,Fiche.texte(e)]),brut:r.lignes.map(l=>[l.cat,l.texte]),ms:[t1-t,performance.now()-t1],img:r.image.toDataURL('image/png')}}""",[q,K,k])
      import base64;open(f'/home/claude/dl/npm/work/ocr{k[0]}{len(k)}.png','wb').write(base64.b64decode(r['img'].split(',')[1]))
      att=[(c,w) for c,l in F[k[0]].items() for w in l.split(', ')]
      lu=[tuple(x) for x in r['ent']]; txt=[w for _,w in lu]
      ok=sum(1 for c,w in att if w in txt); okc=sum(1 for a in att if a in lu)
      print(k,'sens',r['sens'],'struct',r['struct'],'ms',r['ms']);print(f'   {ok}/{len(att)} mots exacts, {okc}/{len(att)} avec la catégorie, {len(lu)} lus')
      print('   manquants',[w for c,w in att if w not in txt],'en trop',[w for w in txt if w not in [x for _,x in att]])
      if ok<len(att): print('   ',r['brut'])
finally: s.terminate()
