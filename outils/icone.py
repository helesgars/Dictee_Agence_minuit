from playwright.sync_api import sync_playwright
with sync_playwright() as p:
    b=p.chromium.launch();pg=b.new_page(viewport={'width':512,'height':512});js=open('/home/claude/agence-minuit/js/dessins.js').read()
    pg.set_content('<body style="margin:0"></body>');pg.evaluate("s=>{const D=new Function(s+';return Dessins')();document.body.innerHTML=`<svg width=512 height=512 viewBox='0 0 512 512'><rect width=512 height=512 fill='#0f3b45'/><circle cx=300 cy=205 r=140 fill='#ffe9ad'/><path d='M0 400h512v112H0z' fill='#061f26'/>${D.chat(112,110,3.2)}</svg>`}",js)
    pg.screenshot(path='/home/claude/agence-minuit/img/icone-512.png')
    from PIL import Image;Image.open('/home/claude/agence-minuit/img/icone-512.png').resize((192,192),Image.LANCZOS).save('/home/claude/agence-minuit/img/icone-192.png')
