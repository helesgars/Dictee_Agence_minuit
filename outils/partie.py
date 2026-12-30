import sys,json,re;sys.path.insert(0,'/home/claude/outils')
from base import jeu
V='/home/claude/vues/'
def lettres(p,t):
    for c in t:
        if c==' ':p.click('[data-f=esp]')
        else:
            if c.isupper():p.click('[data-f=maj]')
            p.locator(f'.clavier button[data-k="{c.lower()}"]').click()
def attendu(p): return p.evaluate("window.__dit.at(-1)")
def suite(p): p.click('[data-suite]:visible')
def partie(p,erreurs={},snap=None,maxi=200):
    """joue jusqu'à l'écran de fin ; erreurs : {mot: faute} écrites une fois"""
    vu=set();n=0
    while n<maxi:
        n+=1;p.wait_for_timeout(90)
        cons=p.locator('.consigne').first.inner_text() if p.locator('.consigne').count() else ''
        k=re.sub(r'\d+','',cons)[:18]
        if snap and k not in vu:vu.add(k);p.screenshot(path=f'{V}{snap}-{len(vu)}.png')
        if p.locator('button:has-text("Retour en ville")').count(): p.screenshot(path=V+(snap or 'x')+'-fin.png');suite(p);p.wait_for_selector('.bureau');return
        if cons.startswith('Touche'):
            for b in p.locator('.lettre[data-i]').all():
                if not p.locator('[data-suite]').is_visible(): b.click()
            suite(p)
        elif cons.startswith('Remets'):
            while not p.locator('[data-suite]').is_visible():
                p.click('[data-aide]') if p.locator('[data-aide]').is_visible() else None
                p.locator('.vrac .vise').first.click()
            suite(p)
        elif cons.startswith('Complète'):
            p.wait_for_timeout(120);m=p.evaluate("window.__dit.at(-1)")
            L=p.evaluate("[...document.querySelectorAll('.lettres .lettre')].map(e=>e.dataset.c)");base=len(L)
            mot=m[-base:]
            for i,c in enumerate(L):
                if c is not None:
                    p.locator(f'.clavier button[data-k="{mot[i].lower()}"]').click() if not mot[i].isupper() else (p.click('[data-f=maj]'),p.locator(f'.clavier button[data-k="{mot[i].lower()}"]').click())
            suite(p)
        elif p.locator('.saisie').count():
            p.wait_for_timeout(120);m=p.evaluate("window.__dit.filter(t=>!/[.!?:]$/.test(t)).at(-1)")
            t=erreurs.pop(m,m) if 'Réécris' not in cons and 'photograph' not in cons else m
            lettres(p,t);p.click('[data-f=ok]')
        elif p.locator('[data-suite]:visible').count(): suite(p)
    raise SystemExit('partie sans fin : '+cons)
