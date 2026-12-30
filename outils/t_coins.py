import json,sys,subprocess,time,random,base64
from playwright.sync_api import sync_playwright
F=json.load(open('/home/claude/outils/fiches.json'))
s=subprocess.Popen([sys.executable,'/home/claude/outils/serveur.py','/home/claude/agence-minuit','8123']);time.sleep(1)
B={"9":("117002bb",3,[(1145,185),(1169,2062),(261,2110),(245,155)]),"7":("735f7c29",0,[(257,190),(1283,153),(1299,592),(237,614)]),"8":("735f7c29",0,[(154,783),(1340,760),(1358,1292),(129,1290)]),"9*":("735f7c29",0,[(204,1567),(1349,1573),(1369,2160),(185,2130)])}
# décalages (haut, droite, bas, gauche) en fraction de la taille ; + = déborde, - = rogne
CAS={'exact':(0,0,0,0),'déborde 2%':(.02,)*4,'déborde 4%':(.04,)*4,'haut +8%':(.08,.01,.01,.01),'haut +15%':(.15,.02,.02,.02),'rogne 1%':(-.01,)*4,'haut -2%':(-.02,0,0,0),'haut -3%':(-.03,0,0,0),'gauche -6%':(0,0,0,-.06),'gauche -12%':(0,0,0,-.12),'gauche +6%':(.02,0,0,.06)}
CAS['rectangle droit']='rect';CAS['rectangle +3%']='rect3';CAS['rectangle +6%']='rect6'
random.seed(4)
for i in range(3): CAS['tremblé %d'%i]='r'
if len(sys.argv)>1 and sys.argv[1]!='tout': CAS={k:v for k,v in CAS.items() if k in sys.argv[1].split(';')}
tot=[0,0,0,0]
try:
  with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page();pg.route('**/essai.html',lambda r:r.fulfill(content_type='text/html',body='<meta charset=utf-8><base href="http://127.0.0.1:8123/"><input type=file id=f><script src="lib/ocr/tesseract.min.js"></script><script src="js/ocr.js"></script>'))
    pg.goto('http://127.0.0.1:8123/essai.html')
    for k,(f,sens,q) in B.items():
      pg.set_input_files('#f',f'/mnt/user-data/uploads/{f}-image.jpg')
      pg.evaluate("(async s=>{let c=await OCR.charger(document.getElementById('f').files[0]);window.C=OCR.tourner(c,s);window.E=c.width/1659;window.H0=c.width})",sens)
      for n,d in CAS.items():
        # coins dans l'image tournée : hg, hd, bd, bg
        W,H=1659,2212
        P=[(y,W-x) for x,y in q] if sens==3 else list(q)
        w=P[1][0]-P[0][0];h=P[3][1]-P[0][1]
        if d=='r': P2=[(x+random.uniform(-.02,.02)*w,y+random.uniform(-.03,.03)*h) for x,y in P]
        elif d[:4]=='rect':
          e=float(d[4:] or 0)/100;X=[x for x,_ in P];Y=[y for _,y in P];x0,x1,y0,y1=min(X)-e*w,max(X)+e*w,min(Y)-e*h,max(Y)+e*h;P2=[(x0,y0),(x1,y0),(x1,y1),(x0,y1)]
        else:
          t,r,bb,g=d;P2=[(P[0][0]-g*w,P[0][1]-t*h),(P[1][0]+r*w,P[1][1]-t*h),(P[2][0]+r*w,P[2][1]+bb*h),(P[3][0]-g*w,P[3][1]+bb*h)]
        r=pg.evaluate("async q=>{let Q=q.map(([x,y])=>({x:x*E,y:y*E}));if(OCR.ajuster&&!window.SANS)Q=OCR.ajuster(C,Q);const T=OCR.redresser(C,Q);const r=await OCR.lire(T);return {e:Fiche.analyser(r.lignes).map(e=>[e.cat,Fiche.texte(e)]),s:r.structure,l:r.lignes.map(l=>l.texte).slice(0,3),i:window.IMG?r.image.toDataURL():''}}",P2)
        att=[(c,x) for c,l in F[k[0]].items() for x in l.split(', ')];lu=[tuple(x) for x in r['e']];tx=[x for _,x in lu]
        m=[x for _,x in att if x not in tx];ok=len(att)-len(m);cat=sum(a in lu for a in att);prem=att[0][1] in tx;tot[0]+=ok;tot[1]+=len(att);tot[2]+=cat;tot[3]+=not prem
        if m or cat<len(att): print(f"{k:3}{n:13}{ok}/{len(att)} cat {cat} {'PREMIER MANQUE' if not prem else ''} sep {r['s']['sep']:.2f} bandes {len(r['s']['bandes'])} manque {m[:6]} | trop {[x for x in tx if x not in [y for _,y in att]][:4]} | {r['l'][0][:60]!r}")
finally: s.terminate()
print('TOTAL mots',tot[0],'/',tot[1],'avec catégorie',tot[2],'; premier nom perdu',tot[3],'fois')
