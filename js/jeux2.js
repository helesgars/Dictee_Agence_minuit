/* Deux autres jeux d'action : le musée la nuit (labyrinthe) et le lance-pelote (adresse).
   Mêmes règles que les premiers : aucune défaite, et l'écran ne montre jamais combien de lettres il reste. */
(() => {
  const toile = (aire, redim) => {
    const cv = document.createElement('canvas'); aire.append(cv); const g = cv.getContext('2d', { alpha: false });
    const o = { cv, g, l: 0, h: 0, d: 1 }; const f = () => { const r = aire.getBoundingClientRect(); o.d = Math.min(1.5, devicePixelRatio || 1); o.l = Math.max(2, r.width); o.h = Math.max(2, r.height); cv.width = o.l * o.d; cv.height = o.h * o.d; redim(o); };
    f(); const ro = new ResizeObserver(f); ro.observe(aire); o.fin = () => ro.disconnect(); o.point = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }; return o;
  };
  const tete = () => { const T = Dessins.teteChat(), i = new Image(); i.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(T.svg); return { T, i }; };
  const boucle = (api, avance, dessine) => { let vie = true, id = 0, av = performance.now(); const t = n => { if (!vie) return; id = requestAnimationFrame(t); const dt = Math.min(.034, (n - av) / 1000); av = n; if (!api.enPause()) avance(dt); dessine(); }; id = requestAnimationFrame(t); return () => { vie = false; cancelAnimationFrame(id); }; };
  const hasardDe = l => l[Math.random() * l.length | 0];
  function etincelles() { const E = []; return { E, jette(x, y, c, n, v = 150) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.3, k = v * (.4 + Math.random()); E.push({ x, y, vx: Math.cos(a) * k, vy: Math.sin(a) * k, t: .6, c, r: 3 + Math.random() * 4 }); } }, avance(dt) { for (let i = E.length; i--;) { const p = E[i]; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 300 * dt; if ((p.t -= dt) <= 0) E.splice(i, 1); } }, dessine(g) { for (const p of E) { g.globalAlpha = Math.max(0, p.t / .6); g.fillStyle = p.c; g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); } g.globalAlpha = 1; } }; }

  /* ================= le musée la nuit ================= */
  function musee(aire, api) {
    const C = tete(), F = etincelles(), D4 = [[1, 0], [0, 1], [-1, 0], [0, -1]]; let nx, ny, mur, fond = null, c = 40, ox = 0, oy = 0;
    const r0 = aire.getBoundingClientRect(); [nx, ny] = r0.width > r0.height * 1.15 ? [15, 9] : [9, 13];
    /* plan : des couloirs creusés au hasard, puis presque tous les culs-de-sac ouverts pour pouvoir contourner les gardiens */
    mur = Array.from({ length: ny }, () => Array(nx).fill(1)); const libre = (x, y) => x > 0 && y > 0 && x < nx - 1 && y < ny - 1 && !mur[y][x];
    (() => { const p = [[1, 1]]; mur[1][1] = 0; while (p.length) { const [x, y] = p.at(-1), v = D4.filter(([a, b]) => { const X = x + 2 * a, Y = y + 2 * b; return X > 0 && Y > 0 && X < nx - 1 && Y < ny - 1 && mur[Y][X]; }); if (!v.length) { p.pop(); continue; } const [a, b] = hasardDe(v); mur[y + b][x + a] = 0; mur[y + 2 * b][x + 2 * a] = 0; p.push([x + 2 * a, y + 2 * b]); }
      for (let y = 1; y < ny; y += 2) for (let x = 1; x < nx; x += 2) if (D4.filter(([a, b]) => libre(x + a, y + b)).length === 1) { const v = D4.filter(([a, b]) => !libre(x + a, y + b) && x + a > 0 && y + b > 0 && x + a < nx - 1 && y + b < ny - 1); if (v.length) { const [a, b] = hasardDe(v); mur[y + b][x + a] = 0; } } })();
    const cases = []; for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (libre(x, y)) cases.push([x, y]);
    const entree = [1, ny - 2], cle = (x, y) => y * nx + x, chat = { x: 1, y: ny - 2, cx: 1, cy: ny - 2, nx: 1, ny: ny - 2, sens: 1, abri: 2.5, bouge: false }; let but = null, dir = null, lettres = [], pieces = [], t = 0, message = null, attente = 0, debut = true, prises = 0; const ami = Dessins.imageAmi(), sillage = Dessins.trainee(), passe = [];             // plus on est repéré, plus la lampe est courte
    /** Plus court chemin ; évite les autres lettres quand c'est possible. Renvoie les cases à parcourir. */
    function chemin(de, a, evite) {
      const vu = new Map([[cle(...de), null]]), f = [de]; while (f.length) { const q = f.shift(); if (q[0] === a[0] && q[1] === a[1]) { const r = []; let k = q; while (k) { r.unshift(k); k = vu.get(cle(...k)); } return r.slice(1); } for (const [x, y] of D4) { const n = [q[0] + x, q[1] + y], k = cle(...n); if (libre(...n) && !vu.has(k) && !(evite && evite.has(k) && !(n[0] === a[0] && n[1] === a[1]))) { vu.set(k, q); f.push(n); } } } return null;
    }
    const occupe = () => new Set(lettres.map(l => cle(l.x, l.y)));
    function seme() {
      const l = api.m.lettre; lettres = []; if (!l) return; const S = Moteur.melanger([l, ...Arcade.leurres(l, api.niveau >= 3 ? 4 : 3)]);
      for (let essai = 0; essai < 80; essai++) {
        const P = []; for (const q of Moteur.melanger(cases)) { if (P.length === S.length) break; const de = chemin([chat.cx, chat.cy], q); if (de && de.length >= 4 && Math.abs(q[0] - 1) + Math.abs(q[1] - ny + 2) > 1 && P.every(p => Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) >= 3)) P.push(q); }
        if (P.length < S.length) continue; const i = S.indexOf(l), ev = new Set(P.filter((_, k) => k !== i).map(p => cle(...p))); if (!chemin([chat.cx, chat.cy], P[i], ev) && essai < 79) continue;
        lettres = P.map((p, k) => ({ x: p[0], y: p[1], l: S[k], bon: S[k] === l, neuf: .4 })); break;
      }
      if (!lettres.some(x => x.bon)) { const q = hasardDe(cases.filter(q => q[0] !== chat.cx || q[1] !== chat.cy)); lettres = [{ x: q[0], y: q[1], l, bon: true, neuf: .4 }]; }
      const o = occupe(); if (pieces.length < 6) for (const q of Moteur.melanger(cases)) { if (pieces.length >= 9) break; if (!o.has(cle(...q)) && !pieces.some(p => p.x === q[0] && p.y === q[1])) pieces.push({ x: q[0], y: q[1] }); }
    }
    const loin = q => Math.abs(q[0] - entree[0]) + Math.abs(q[1] - entree[1]);
    const gardiens = Array.from({ length: api.niveau >= 4 ? 2 : 1 }, (_, i) => { const q = hasardDe(cases.filter(q => loin(q) > (nx + ny) / 2 && (q[0] & 1) && (q[1] & 1))); return { x: q[0], y: q[1], cx: q[0], cy: q[1], d: hasardDe(D4), nx: q[0], ny: q[1], pause: i * .8, v: 1.7 + Math.min(6, api.niveau) * .12 }; });
    seme();
    /** Cases éclairées par la lampe : jusqu'à trois cases devant, arrêtée par les murs. */
    const lumiere = q => { const r = []; let x = Math.round(q.x), y = Math.round(q.y); for (let i = 0; i < Math.max(1, 3 - prises); i++) { x += q.d[0]; y += q.d[1]; if (!libre(x, y)) break; r.push([x, y]); } return r; };
    const marche = (o, v, dt, suivant) => {
      let reste = v * dt; while (reste > 0) { const dx = o.nx - o.x, dy = o.ny - o.y, d = Math.abs(dx) + Math.abs(dy); if (d < 1e-6) { o.cx = o.nx; o.cy = o.ny; const n = suivant(); if (!n) return false; o.nx = n[0]; o.ny = n[1]; continue; } const p = Math.min(reste, d); o.x += Math.sign(dx) * p; o.y += Math.sign(dy) * p; if (p === d) { o.x = o.nx; o.y = o.ny; } reste -= p; } return true;
    };
    function avance(dt) {
      t += dt; F.avance(dt); if (message && (message.d -= dt) <= 0) message = null; if (chat.abri > 0) chat.abri -= dt; for (const l of lettres) if (l.neuf > 0) l.neuf -= dt; if (attente > 0) { attente -= dt; return; } if (api.m.fini) return;
      chat.bouge = marche(chat, 4.7, dt, () => {
        const ici = [chat.cx, chat.cy]; let n = null; if (dir) { n = [ici[0] + dir[0], ici[1] + dir[1]]; if (!libre(...n)) n = null; } else if (but) { const ev = new Set(lettres.filter(l => l.x !== but[0] || l.y !== but[1]).map(l => cle(l.x, l.y))), r = chemin(ici, but, ev) || chemin(ici, but); n = r && r[0]; if (!n) but = null; }
        if (n && n[0] !== ici[0]) chat.sens = n[0] > ici[0] ? 1 : -1; return n;
      });
      if (chat.bouge) { passe.push([chat.x, chat.y]); if (passe.length > 22) passe.shift(); } { const [x, y] = px(chat.x, chat.y); sillage.avance(dt, x, y + c * .2, chat.bouge); }
      for (const p of pieces) if (Math.abs(p.x - chat.x) + Math.abs(p.y - chat.y) < .5) { p.pris = true; api.gagne(1); } pieces = pieces.filter(p => !p.pris);
      const l = lettres.find(l => Math.abs(l.x - chat.x) + Math.abs(l.y - chat.y) < .42 && (!but || but[0] === l.x && but[1] === l.y));      // en route vers ailleurs, on enjambe les autres lettres
      if (l) { if (api.m.essaie(l.l)) { F.jette(...px(l.x, l.y), '#ffd972', 18); if (!api.m.fini) { lettres = []; seme(); } else { lettres = []; F.jette(...px(chat.x, chat.y), '#ff6f59', 34, 260); api.bravo(); } } else { F.jette(...px(l.x, l.y), '#8fb9bb', 10); lettres = lettres.filter(x => x !== l); message = { t: 'Pouf ! Ce n\'était pas celle-là.', d: 1.4 }; } but = but && l.x === but[0] && l.y === but[1] ? null : but; }
      for (const q of gardiens) {
        if (q.pause > 0) { q.pause -= dt; continue; }
        marche(q, q.v, dt, () => { const o = D4.map(d => [q.cx + d[0], q.cy + d[1], d]).filter(n => libre(n[0], n[1]) && loin(n) > 3), sans = o.filter(n => n[2][0] !== -q.d[0] || n[2][1] !== -q.d[1]), n = hasardDe(sans.length ? sans : o.length ? o : D4.map(d => [q.cx + d[0], q.cy + d[1], d]).filter(n => libre(n[0], n[1]))); q.d = n[2]; return n; });
        const vu = Math.abs(q.x - chat.x) + Math.abs(q.y - chat.y) < .7 || lumiere(q).some(([x, y]) => Math.abs(x - chat.x) + Math.abs(y - chat.y) < .5);
        if (vu && chat.abri <= 0 && !api.m.fini) { F.jette(...px(chat.x, chat.y), '#fff3cf', 12); Object.assign(chat, { x: 1, y: ny - 2, cx: 1, cy: ny - 2, nx: 1, ny: ny - 2, abri: 3 }); but = dir = null; passe.length = 0; prises++; q.pause = 1.2; attente = .5; message = { t: '« Oh, un chat ! » Le gardien te ramène à l\'entrée.', d: 2.4 }; Sons.jouer('miaou'); break; }
      }
    }
    const px = (x, y) => [ox + (x + .5) * c, oy + (y + .5) * c];
    function decor(o) {
      c = Math.floor(Math.min(o.l / nx, o.h / ny)); ox = (o.l - c * nx) / 2; oy = (o.h - c * ny) / 2; fond = document.createElement('canvas'); fond.width = o.cv.width; fond.height = o.cv.height; const g = fond.getContext('2d'); g.scale(o.d, o.d); g.fillStyle = '#0b2b33'; g.fillRect(0, 0, o.l, o.h);
      const cadres = ['#ff6f59', '#7fe0ae', '#ffd972', '#8cc8ff', '#d59be0'];
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) { const X = ox + x * c, Y = oy + y * c; if (!mur[y][x]) { g.fillStyle = (x + y) & 1 ? '#e6d3ae' : '#dcc698'; g.fillRect(X, Y, c, c); } }
      for (let y = 0; y < ny; y++) for (let x = 0; x < nx; x++) if (mur[y][x]) {
        const X = ox + x * c, Y = oy + y * c; g.fillStyle = '#6d3550'; g.fillRect(X, Y, c + .5, c + .5); g.fillStyle = '#8a4a5e'; g.fillRect(X, Y, c + .5, c * .72);
        if (libre(x, y + 1)) { g.fillStyle = '#4c2438'; g.fillRect(X, Y + c * .86, c + .5, c * .14); if ((x * 7 + y * 5) % 3 === 0) { g.fillStyle = '#f0c65a'; g.fillRect(X + c * .2, Y + c * .12, c * .6, c * .54); g.fillStyle = cadres[(x + y * 3) % 5]; g.fillRect(X + c * .27, Y + c * .19, c * .46, c * .4); g.fillStyle = '#0b2b33aa'; g.beginPath(); (x + y) % 2 ? g.arc(X + c * .5, Y + c * .42, c * .11, 0, 7) : (g.moveTo(X + c * .3, Y + c * .57), g.lineTo(X + c * .5, Y + c * .3), g.lineTo(X + c * .7, Y + c * .57)); g.fill(); } }
      }
      const [ex, ey] = [ox + c, oy + (ny - 2) * c]; g.fillStyle = '#2f7a68'; g.fillRect(ex + c * .1, ey + c * .16, c * .8, c * .68); g.fillStyle = '#7fe0ae'; g.fillRect(ex + c * .18, ey + c * .24, c * .64, c * .52);
    }
    const o = toile(aire, decor), g = o.g;
    function dessine() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(fond, 0, 0); g.setTransform(o.d, 0, 0, o.d, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle';
      if (but && !api.m.fini) { const [x, y] = px(...but); g.strokeStyle = '#ff6f59'; g.lineWidth = 3; g.beginPath(); g.arc(x, y, c * (.36 + .05 * Math.sin(t * 8)), 0, 7); g.stroke(); }
      for (const p of pieces) { const [x, y] = px(p.x, p.y); g.fillStyle = '#c98a00'; g.beginPath(); g.ellipse(x, y, c * .13 * Math.abs(Math.cos(t * 3 + p.x)) + 2, c * .15, 0, 0, 7); g.fill(); g.fillStyle = '#ffd043'; g.beginPath(); g.ellipse(x, y - 1.5, c * .12 * Math.abs(Math.cos(t * 3 + p.x)) + 1, c * .13, 0, 0, 7); g.fill(); }
      for (const q of gardiens) for (const [i, [a, b]] of lumiere(q).entries()) { const [x, y] = px(a, b); g.fillStyle = `rgba(255,196,40,${.62 - i * .13})`; g.fillRect(x - c / 2, y - c / 2, c, c); }
      for (const l of lettres) { const [x, y0] = px(l.x, l.y), y = y0 + Math.sin(t * 3 + l.x) * 2, k = c * .4 + (l.neuf > 0 ? l.neuf * 20 : 0); if (l.bon && api.m.aide) { g.fillStyle = '#ff6f5966'; g.beginPath(); g.arc(x, y, c * .56 + Math.sin(t * 7) * 3, 0, 7); g.fill(); } g.fillStyle = '#0b2b33'; g.beginPath(); g.arc(x, y + 3, k, 0, 7); g.fill(); g.fillStyle = l.neuf > 0 ? '#ffd972' : '#fff'; g.beginPath(); g.arc(x, y, k, 0, 7); g.fill(); g.fillStyle = '#0b2b33'; g.font = `700 ${Math.round(c * .52)}px Andika,sans-serif`; g.fillText(l.l, x, y + 1); }
      for (const q of gardiens) { const [x, y] = px(q.x, q.y), s = c / 60, b = q.pause > 0 ? 0 : Math.sin(t * 9) * 2; g.save(); g.translate(x, y + b * s); g.scale(s, s); g.fillStyle = '#26456f'; g.beginPath(); g.roundRect(-17, -4, 34, 30, 10); g.fill(); g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(0, -13, 14, 0, 7); g.fill(); g.fillStyle = '#17304f'; g.beginPath(); g.arc(0, -17, 15, Math.PI, 0); g.fill(); g.fillRect(-19, -18, 38, 5); g.fillStyle = '#ffd972'; g.fillRect(-4, -28, 8, 6); g.fillStyle = '#0b1f26'; g.beginPath(); g.arc(-5 + q.d[0] * 3, -9, 2.4, 0, 7); g.arc(5 + q.d[0] * 3, -9, 2.4, 0, 7); g.fill(); g.fillStyle = '#5b4a3a'; g.fillRect(-7, -4, 14, 4); g.fillStyle = '#333'; g.fillRect(q.d[0] * 18 - 5, 6 + q.d[1] * 8, 10, 8); g.restore(); }
      sillage.dessine(g, c / 60); if (ami && ami.i.complete && ami.i.naturalWidth) { const q = passe[0] || [1, ny - 2], [x, y] = px(...q), k = c * .62; if (Math.abs(q[0] - chat.x) + Math.abs(q[1] - chat.y) > .3) g.drawImage(ami.i, x - k / 2, y - k * (ami.vole ? .85 + .08 * Math.sin(t * 5) : .4), k, k); }
      const [x, y] = px(chat.x, chat.y), s = c / 74; g.save(); if (chat.abri > 0) g.globalAlpha = .55 + .4 * Math.sin(t * 16); g.translate(x, y - (chat.bouge ? Math.abs(Math.sin(t * 13)) * c * .08 : 0)); g.scale(s * chat.sens, s); g.strokeStyle = g.fillStyle = C.T.pelage; g.lineCap = 'round'; g.lineWidth = 9; g.beginPath(); g.moveTo(-20, 20); g.quadraticCurveTo(-44, 18, -38, -4 + Math.sin(t * 6) * 5); g.stroke(); g.beginPath(); g.ellipse(-4, 22, 24, 14, 0, 0, 7); g.fill(); if (C.i.complete && C.i.naturalWidth) g.drawImage(C.i, -26, -44, 58, 75); g.restore();
      F.dessine(g); const mot = message ? message.t : debut && t < 5 ? 'Touche l\'endroit où Virgule doit aller' : ''; if (mot) { g.font = `700 ${Math.max(17, Math.min(26, o.l / 28))}px Andika,sans-serif`; const l = g.measureText(mot).width + 36; g.fillStyle = '#0b2b33ee'; g.beginPath(); g.roundRect(o.l / 2 - l / 2, 10, l, 46, 16); g.fill(); g.fillStyle = '#fff'; g.fillText(mot, o.l / 2, 34); }
    }
    let tient = false; const vise = e => { const [x, y] = o.point(e), a = Math.floor((x - ox) / c), b = Math.floor((y - oy) / c); dir = null; if (libre(a, b)) but = [a, b]; else { const p = cases.map(q => [q, Math.hypot(q[0] - (x - ox) / c + .5, q[1] - (y - oy) / c + .5)]).sort((m, n) => m[1] - n[1])[0]; if (p[1] < 1.3) but = p[0]; } };
    aire.onpointerdown = e => { e.preventDefault(); if (api.enPause()) return; tient = true; debut = false; vise(e); }; aire.onpointermove = e => { if (tient) vise(e); }; aire.onpointerup = aire.onpointercancel = () => { tient = false; };
    const FL = { ArrowRight: 0, ArrowDown: 1, ArrowLeft: 2, ArrowUp: 3 }, bas = e => { if (e.key in FL) { e.preventDefault(); dir = D4[FL[e.key]]; but = null; debut = false; } }, haut = e => { if (e.key in FL && dir === D4[FL[e.key]]) dir = null; }; addEventListener('keydown', bas); addEventListener('keyup', haut);
    const stop = boucle(api, avance, dessine); Arcade.test = { api, type: 'musee', chat, gardiens, get lettres() { return lettres; }, va: (x, y) => { but = [x, y]; }, ecran: (x, y) => px(x, y), chemin, cases };
    return () => { stop(); o.fin(); removeEventListener('keydown', bas); removeEventListener('keyup', haut); aire.onpointermove = aire.onpointerup = null; };
  }

  /* ================= le lance-pelote ================= */
  function pelote(aire, api) {
    const ami = Dessins.imageAmi(), C = tete(), F = etincelles(); let W = 1000, H = 600, e = 1, t = 0, tire = null, message = null, essais = 0, dore = 2, bonnes = 0, dues = 0; const G = 620, balles = [], ballons = [], COUL = ['#ff6f59', '#5fcf9a', '#8cc8ff', '#e79be0', '#ffa94d'];
    let ciel = null; const o = toile(aire, o => { e = Math.min(o.h / 600, o.l / 600); W = o.l / e; H = o.h / e; ciel = null; }), g = o.g, base = () => [W / 2, H - 118];
    const nb = api.niveau >= 4 ? 5 : 4, pas = () => Math.min(92, (H * .6 - 70) / (nb - 1));
    for (let i = 0; i < nb; i++) ballons.push({ x: W * (.15 + .7 * Math.random()), rang: i, v: (i % 2 ? 1 : -1) * (34 + Math.random() * 26 + Math.min(6, api.niveau) * 5), l: '', p: Math.random() * 6, c: COUL[i % 5], neuf: 0 });
    const Y = b => 66 + b.rang * pas() + Math.sin(t * 1.6 + b.p) * 6;
    function etiquette() { const l = api.m.lettre; if (!l) return; const S = Moteur.melanger([l, ...Arcade.leurres(l, nb - 1)]); ballons.forEach((b, i) => { b.l = S[i]; b.bon = S[i] === l; b.neuf = .4; b.eclate = 0; }); } etiquette();
    /** Direction du tir : on tire en arrière comme avec un lance-pierre ; pousser vers la cible marche aussi. */
    const elan = () => { if (!tire) return null; let dx = tire.x0 - tire.x, dy = tire.y0 - tire.y; const d = Math.hypot(dx, dy); if (d < 14) return null; if (dy > 0) { dx = -dx; dy = -dy; } const k = Math.min(150, d), v = 380 + k * 4.6; return { vx: dx / d * v, vy: Math.min(-120, dy / d * v), k, dx: dx / d, dy: dy / d }; };
    const vole = (b, dt) => { b.vy += G * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x < 16 && b.vx < 0 || b.x > W - 16 && b.vx > 0) b.vx *= -.86; };
    function lance(v) { if (balles.length >= 3 || api.m.fini) return; const [x, y] = base(); balles.push({ x, y, vx: v.vx, vy: v.vy, r: 0, trace: [] }); essais++; Sons.jouer('saut'); }
    function avance(dt) {
      t += dt; F.avance(dt); if (message && (message.d -= dt) <= 0) message = null; if (dues) dore -= dt; if (dore < 0) { dore = 2; dues = 0; ballons.push({ or: true, x: -50, rang: nb - .4, v: 150, p: 0, c: '#ffd043', l: '', neuf: 0 }); }
      for (const b of ballons) { b.x += b.v * dt; if (!b.or && (b.x < 46 && b.v < 0 || b.x > W - 46 && b.v > 0)) b.v *= -1; if (b.neuf > 0) b.neuf -= dt; if (b.eclate > 0) b.eclate -= dt; } for (let i = ballons.length; i--;) if (ballons[i].or && (ballons[i].x > W + 60 || ballons[i].pris)) ballons.splice(i, 1);
      for (const b of balles) {
        b.trace.push([b.x, b.y]); if (b.trace.length > 9) b.trace.shift(); b.r += dt * 9; vole(b, dt);
        const q = !api.m.fini && ballons.filter(q => !(q.eclate > 0) && Math.hypot(q.x - b.x, (Y(q) - b.y) * .92) < (q.bon ? 58 : q.or ? 54 : 46)).sort((m, n) => Math.hypot(m.x - b.x, Y(m) - b.y) - Math.hypot(n.x - b.x, Y(n) - b.y))[0]; if (!q) continue; b.fin = true; const y = Y(q); F.jette(q.x, y, q.c, 22, 210);
        if (q.or) { q.pris = true; api.gagne(5); message = { t: 'Ballon doré ! + 5', d: 1.2 }; continue; }
        if (api.m.essaie(q.l)) { if (++bonnes % 2 === 0) dues = 1; api.gagne(1); if (api.m.fini) { ballons.forEach(x => { x.eclate = 9; F.jette(x.x, Y(x), x.c, 14, 200); }); api.bravo(); } else { ballons.filter(x => !x.or).forEach(x => { if (x !== q) x.neuf = .4; }); etiquette(); } } else { q.eclate = 1.6; message = { t: 'Pouf ! Vise une autre lettre.', d: 1.3 }; }
      }
      for (let i = balles.length; i--;) if (balles[i].fin || balles[i].y > H + 40) balles.splice(i, 1);
    }
    function peintCiel() { ciel = document.createElement('canvas'); ciel.width = o.cv.width; ciel.height = o.cv.height; const x = ciel.getContext('2d'); x.scale(o.d * e, o.d * e); const d = x.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#1b2456'); d.addColorStop(1, '#6a3f7d'); x.fillStyle = d; x.fillRect(0, 0, W, H); x.fillStyle = '#ffffffb0'; for (let i = 0; i < 40; i++) x.fillRect((i * 137.5) % W, (i * 83) % (H * .7), 2.5, 2.5);
      const rx = W * .8, ry = H - 190, R = 130; x.strokeStyle = '#3b2658'; x.lineWidth = 7; x.beginPath(); x.arc(rx, ry, R, 0, 7); for (let i = 0; i < 8; i++) { x.moveTo(rx, ry); x.lineTo(rx + Math.cos(i * .785) * R, ry + Math.sin(i * .785) * R); } x.moveTo(rx - 70, H); x.lineTo(rx, ry); x.lineTo(rx + 70, H); x.stroke(); for (let i = 0; i < 8; i++) { x.fillStyle = COUL[i % 5]; x.beginPath(); x.arc(rx + Math.cos(i * .785) * R, ry + Math.sin(i * .785) * R, 13, 0, 7); x.fill(); }
      const tx = W * .16; x.fillStyle = '#3b2658'; x.fillRect(tx - 80, H - 130, 160, 130); for (let i = 0; i < 6; i++) { x.fillStyle = i % 2 ? '#fff3cf' : '#ff6f59'; x.beginPath(); x.moveTo(tx, H - 230); x.lineTo(tx - 105 + i * 35, H - 120); x.lineTo(tx - 70 + i * 35, H - 120); x.fill(); } x.fillStyle = '#251a3d'; x.fillRect(0, H - 34, W, 34); }
    function dessine() {
      if (!ciel) peintCiel(); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(ciel, 0, 0); g.setTransform(o.d * e, 0, 0, o.d * e, 0, 0); g.textAlign = 'center'; g.textBaseline = 'middle'; const [bx, by] = base(), v = elan();
      for (const b of ballons) { if (b.eclate > 0) continue; const y = Y(b), k = 1 + (b.neuf > 0 ? b.neuf * .4 : 0); if (b.bon && api.m.aide) { g.fillStyle = '#ffd97266'; g.beginPath(); g.arc(b.x, y, 58 + Math.sin(t * 7) * 4, 0, 7); g.fill(); } g.strokeStyle = '#ffffff88'; g.lineWidth = 2; g.beginPath(); g.moveTo(b.x, y + 38); g.quadraticCurveTo(b.x + Math.sin(t * 3 + b.p) * 8, y + 52, b.x, y + 64); g.stroke(); g.fillStyle = b.c; g.beginPath(); g.ellipse(b.x, y, 36 * k, 41 * k, 0, 0, 7); g.fill(); g.beginPath(); g.moveTo(b.x - 6, y + 46); g.lineTo(b.x + 6, y + 46); g.lineTo(b.x, y + 38); g.fill(); g.fillStyle = '#ffffff66'; g.beginPath(); g.ellipse(b.x - 15, y - 18, 7, 11, .5, 0, 7); g.fill(); if (b.or) { g.fillStyle = '#7a5200'; g.font = '700 30px Andika,sans-serif'; g.fillText('+5', b.x, y + 2); } else { g.fillStyle = '#fff'; g.beginPath(); g.arc(b.x, y + 2, 24, 0, 7); g.fill(); g.fillStyle = '#0b2b33'; g.font = '700 36px Andika,sans-serif'; g.fillText(b.l, b.x, y + 3); } }
      const px = v ? bx - v.dx * v.k * .42 : bx, py = v ? by - v.dy * v.k * .42 : by; // pelote tirée en arrière
      if (v) { const s = { x: bx, y: by, vx: v.vx, vy: v.vy }; g.fillStyle = '#fff'; for (let i = 0; i < 15; i++) { for (let k = 0; k < 3; k++) vole(s, .018); g.globalAlpha = 1 - i / 17; g.beginPath(); g.arc(s.x, s.y, 5 - i * .2, 0, 7); g.fill(); } g.globalAlpha = 1; }
      // Virgule, assise derrière son lance-pierre
      if (C.i.complete && C.i.naturalWidth) { g.fillStyle = C.T.pelage; g.beginPath(); g.ellipse(bx - 84, H - 48, 34, 30, 0, 0, 7); g.fill(); g.strokeStyle = C.T.pelage; g.lineWidth = 10; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx - 112, H - 40); g.quadraticCurveTo(bx - 146, H - 44, bx - 138, H - 78 + Math.sin(t * 4) * 7); g.stroke(); g.drawImage(C.i, bx - 122, H - 158, 76, 98); }
      if (ami && ami.i.complete && ami.i.naturalWidth) g.drawImage(ami.i, bx + 62, H - (ami.vole ? 128 + Math.sin(t * 4) * 8 : 88) - (api.m.fini ? Math.abs(Math.sin(t * 9)) * 26 : 0), 62, 62);
      g.strokeStyle = '#a0623f'; g.lineWidth = 13; g.lineCap = 'round'; g.beginPath(); g.moveTo(bx, H - 26); g.lineTo(bx, by + 44); g.lineTo(bx - 27, by + 4); g.moveTo(bx, by + 44); g.lineTo(bx + 27, by + 4); g.stroke(); g.strokeStyle = '#ffd972'; g.lineWidth = 5; g.beginPath(); g.moveTo(bx - 27, by + 2); g.lineTo(px, py); g.lineTo(bx + 27, by + 2); g.stroke();
      const laine = (x, y, a) => Dessins.laine(g, x, y, 17, a);
      for (const b of balles) { g.strokeStyle = '#ff9d8c'; g.lineWidth = 3; g.beginPath(); b.trace.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); laine(b.x, b.y, b.r); } if (balles.length < 3 && !api.m.fini) laine(px, py, t);
      F.dessine(g); const m = message ? message.t : !essais ? 'Tire la pelote vers le bas, vise, puis lâche !' : ''; if (m) { g.font = '700 25px Andika,sans-serif'; const l = g.measureText(m).width + 32, y = H * .66; g.fillStyle = '#1b1235dd'; g.beginPath(); g.roundRect(W / 2 - l / 2, y - 22, l, 44, 15); g.fill(); g.fillStyle = '#fff'; g.fillText(m, W / 2, y + 1); }
      if (!essais && !tire) { const k = (t % 1.6) / 1.6; g.globalAlpha = 1 - k * .6; g.fillStyle = '#fff'; g.beginPath(); g.arc(bx + 6, by + 10 + k * 62, 12, 0, 7); g.fill(); g.globalAlpha = 1; }
    }
    const P = ev => o.point(ev).map(v => v / e); aire.onpointerdown = ev => { ev.preventDefault(); if (api.enPause()) return; const [x, y] = P(ev); tire = { x0: x, y0: y, x, y, id: ev.pointerId }; try { aire.setPointerCapture(ev.pointerId); } catch { /* sans gravité */ } };
    aire.onpointermove = ev => { if (tire && ev.pointerId === tire.id) [tire.x, tire.y] = P(ev); }; aire.onpointerup = ev => { if (!tire || ev.pointerId !== tire.id) return; const v = elan(); tire = null; if (v) lance(v); else message = { t: 'Garde le doigt appuyé, tire, puis lâche.', d: 1.8 }; }; aire.onpointercancel = () => { tire = null; };
    const stop = boucle(api, avance, dessine); Arcade.test = { api, type: 'pelote', ballons, balles, lance, Y, base, G, vole, ech: () => e };
    return () => { stop(); o.fin(); aire.onpointermove = aire.onpointerup = aire.onpointercancel = null; };
  }
  Arcade.ajouter('musee', { nom: 'La nuit au musée', but: 'Touche l\'endroit où aller. Ramasse les bonnes lettres sans passer dans la lampe des gardiens !' }, musee);
  Arcade.ajouter('pelote', { nom: 'Le lance-pelote', but: 'Tire la pelote en arrière, vise le ballon de la bonne lettre, puis lâche !' }, pelote);
})();
