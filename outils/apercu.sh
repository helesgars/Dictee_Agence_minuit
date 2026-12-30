A=/home/claude/apercu; rm -rf $A; cp -r /home/claude/agence-minuit $A; cd $A; rm -f sw.js manifest.webmanifest LISEZMOI.md; cp /home/claude/outils/apercu.js js/apercu.js
sed -i '/rel="manifest"/d; s#<script src="js/app.js"></script>#@@#' index.html
python3 - <<'P'
s=open('index.html').read().replace('@@','<script src="js/apercu.js"></script>\n<script src="js/app.js"></script>')
open('index.html','w').write(s)
P
