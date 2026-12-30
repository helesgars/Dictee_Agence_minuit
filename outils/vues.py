import sys;sys.path.insert(0,'/home/claude/outils')
from base import jeu
import os;os.makedirs('/home/claude/vues',exist_ok=True)
V='/home/claude/vues/'
with jeu() as p:
    p.wait_for_timeout(500);p.screenshot(path=V+'01.png')
    p.click('[data-a=apprendre]');p.wait_for_timeout(300);p.screenshot(path=V+'02.png')
    p.click('[data-suite]');p.wait_for_timeout(200)
    for i in range(20):
        for b in p.query_selector_all('.lettre[data-i]:not(.trouve)'): b.click()
        break
    p.screenshot(path=V+'03.png')
    p.set_viewport_size({'width':800,'height':1280});p.goto(p.url);p.wait_for_selector('.bureau');p.wait_for_timeout(400);p.screenshot(path=V+'04.png')
