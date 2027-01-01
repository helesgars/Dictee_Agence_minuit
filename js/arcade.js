/* Les trois jeux d'action. Chacun reconstitue un mot, lettre après lettre. Aucune défaite possible :
   une mauvaise lettre fait juste « pouf ». Le mot affiché ne contient jamais que des lettres justes. */
const Arcade = (() => {
  const PROCHES = { a: 'àâe', à: 'aâ', â: 'aà', b: 'dp', c: 'çsk', ç: 'csz', d: 'tb', e: 'éèa', é: 'èêe', è: 'éêe', ê: 'éèe', ë: 'eé', f: 'vp', g: 'jq', h: 'nk', i: 'yîl', î: 'iï', ï: 'iî', j: 'gi', k: 'cq', l: 'it', m: 'n', n: 'm', o: 'ôau', ô: 'oa', p: 'bq', q: 'kg', r: 'lt', s: 'cçz', t: 'dl', u: 'ùûo', ù: 'uû', û: 'uù', v: 'fb', w: 'v', x: 'sz', y: 'i', z: 's', œ: 'oe' };
  const FREQ = 'eaisntrlouédcpmgbfhv';
  /** n leurres : d'abord les lettres que l'on confond, puis des lettres courantes. */
  function leurres(l, n) { const b = l.toLowerCase(), t = Moteur.melanger([...(PROCHES[b] || '')]).slice(0, 2); for (const x of Moteur.melanger([...FREQ])) { if (t.length >= n) break; if (x !== b && !t.includes(x)) t.push(x); } return Moteur.melanger(t.slice(0, n)).map(x => l === b ? x : x.toUpperCase()); }

  /** Mot en construction : passe seul les espaces, apostrophes et traits d'union. */
  let serie = 0;                                   // bonnes lettres d'affilée, d'un mot à l'autre
  const multiple = () => serie >= 12 ? 3 : serie >= 5 ? 2 : 1;
  function mot(c, zone, suivi) {
    const L = [...c.mot]; let n = 0, fautes = 0, rate = 0; const saute = () => { while (n < L.length && /[ '-]/.test(L[n])) n++; }; saute();
    // on ne montre que les lettres trouvées et une seule case : le nombre de lettres serait un indice
    const fixe = l => `<span class="fx">${l === ' ' ? '&nbsp;' : ech(l)}</span>`;
    const dessine = () => { zone.innerHTML = `${c.article ? `<span class="fx">${ech(c.article)}</span>` : ''}${L.slice(0, n).map((l, i) => /[ '-]/.test(l) ? fixe(l) : `<span class="on${i === n - 1 ? ' neuf' : ''}">${ech(l)}</span>`).join('')}${n < L.length ? '<span class="ici"></span>' : ''}`; }; dessine();
    return { get lettre() { return L[n]; }, get fini() { return n >= L.length; }, get fautes() { return fautes; }, get part() { return n / L.length; }, get aide() { return rate >= 2; }, essaie(l) { if (l === L[n]) { n++; rate = 0; saute(); dessine(); Sons.jouer(n >= L.length ? 'mot' : 'lettre'); suivi(true); return true; } fautes++; rate++; Sons.jouer('pouf'); suivi(false); return false; } };
  }
  const JEUX = {
    toits: { nom: 'Course sur les toits', but: 'Touche l\'écran pour sauter. Deux fois pour sauter plus haut. Attrape les lettres dans l\'ordre !' },
    ombres: { nom: 'Chasse aux ombres', but: 'Des ombres cachent les lettres aux fenêtres. Touche la bonne avant qu\'elle disparaisse !' },
    coffre: { nom: 'Le coffre-fort', but: 'L\'aiguille tourne. Touche l\'écran quand elle passe sur la bonne lettre !' }
  };
  const LANCE = { toits, ombres, coffre }; const ajouter = (id, infos, f) => { JEUX[id] = infos; LANCE[id] = f; };
  /** Lance un jeu. Renvoie { fautes, pieces, lettres, serie } ou null si l'enfant quitte. */
  function jouer(type, c, { niveau = 0, etape = '' } = {}) {
    return new Promise(ok => {
      const entier = (c.article ? c.article + (c.article.endsWith("'") ? '' : ' ') : '') + c.mot, x = Biblio.expliquer(c.mot, c.cat, c.article);
      // le contexte : « faim » ou « fin » ? Une phrase à trou à l'écran, lue par la voix ; à défaut, la nature, la famille et le faux ami
      const jumeaux = (x.homophones || []).filter(h => h !== c.mot), contexte = x.sens ? Jeu.trou(x.sens, c.mot) : `${ech(Jeu.NAT[c.cat] || 'Écoute bien le mot')}${x.famille?.length ? `, de la famille de « ${ech(x.famille[0])} »` : ''}.${jumeaux.length ? ` Attention, ce n'est pas « ${ech(jumeaux[0])} ».` : ''}`;
      Voix.taire(); const dire = (seul = false) => Voix.dire(seul || !x.sens ? entier : [entier, x.sens], { silence: 350 });
      App().onkeydown = null; App().innerHTML = `<div class="arcade"><div class="hud"><button class="rond" data-q aria-label="Arrêter">${ic('croix')}</button><div class="aw" aria-live="polite"></div><span class="serie" hidden></span><span class="bourse">${ic('piece')}<b>0</b></span><button class="rond" data-s aria-label="Réécouter le mot">${ic('son')}</button></div><p class="contexte">${contexte}</p><div class="aire"></div><p class="astuce">${etape ? `<b>${etape}</b> ` : ''}${JEUX[type].but.replace(/ !/g, '\u00a0!')}</p></div>`;
      let lettres = 0, record = serie; const montre = () => { const s = $('.arcade .serie'); if (!s) return; s.hidden = serie < 3; s.textContent = `Série ${serie}${multiple() > 1 ? ' : pièces ×' + multiple() : ''}`; s.classList.toggle('fort', multiple() > 1); };
      const suivi = bon => { if (bon) { serie++; lettres++; record = Math.max(record, serie); pieces += multiple() + (m.fini ? 5 : 0); const b = $('.arcade .bourse b'); if (b) b.textContent = pieces; if (serie === 5 || serie === 12) Sons.jouer('serie'); } else serie = 0; montre(); };
      const aire = $('.aire'), m = mot(c, $('.aw'), suivi); montre(); let pieces = 0, fini = false, arret = () => {}, pause = false;
      const api = { m, niveau, gagne: n => { pieces += n; { const b = $('.arcade .bourse b'); if (b) b.textContent = pieces; } Sons.jouer('piece'); }, enPause: () => pause, bravo: () => { if (fini) return; fini = true; $('.astuce').innerHTML = `<b>${ech(entier)}</b> : bien joué !`; $('.astuce').classList.remove('vu'); dire(true); setTimeout(() => { arret(); Sons.musique(false); ok({ fautes: m.fautes, pieces, lettres, serie: record }); }, 1900); } };
      App().onclick = async e => {
        if (e.target.closest('[data-s]')) dire();
        if (e.target.closest('[data-q]') && !fini) { pause = true; const r = await fenetre('<h2>On fait une pause ?</h2><p>L\'affaire t\'attendra : tu pourras la reprendre où tu en es.</p>', [['Continuer', 'non', 'p'], ['Arrêter', 'oui']]); if (r.v === 'oui') { fini = true; arret(); Sons.musique(false); ok(null); } else pause = false; }
      };
      setTimeout(() => { if (!fini) { dire().then(() => { if (!fini && App().contains(aire)) Sons.musique(true); }); } }, 250); setTimeout(() => { if (!fini) $('.arcade .astuce')?.classList.add('vu'); }, 9000);
      arret = LANCE[type](aire, api);
    });
  }

  /* ================= course sur les toits ================= */
  let ambiance = Math.random() * 4 | 0;
  const CIELS = [['#0f3b45', '#174f5b', '#113f4a'], ['#1c3558', '#38557d', '#28446b'], ['#20163f', '#43306b', '#31224f'], ['#14313d', '#24505a', '#1a424c']];       // nuit claire, neige, feux d'artifice, pluie
  function toits(aire, api) {
    const cv = document.createElement('canvas'); aire.append(cv); const g = cv.getContext('2d', { alpha: false }), H = 600; let W = 1000, e = 1, dpr = 1, haut = 0, fonds = []; const amb = api.niveau === 0 ? 0 : ambiance++ % 4, CIEL = CIELS[amb];
    const T = Dessins.teteChat(), tete = new Image(); tete.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(T.svg);
    let g0 = 1 + (Math.random() * 2e9 | 0);           // une ville différente à chaque course
    const al = () => (g0 = (g0 * 16807) % 2147483647) / 2147483647;
    function taille() {
      const r = aire.getBoundingClientRect(); dpr = Math.min(1.5, devicePixelRatio || 1); cv.width = Math.max(2, r.width * dpr); cv.height = Math.max(2, r.height * dpr); e = Math.min(cv.height / H, cv.width / (r.width < 620 ? 640 : 860)); W = cv.width / e; haut = cv.height - H * e;
      // deux décors peints une seule fois, puis simplement décalés
      fonds = [[CIEL[1], 210, .18], [CIEL[2], 130, .4]].map(([c, h, v]) => { const f = document.createElement('canvas'); f.width = 1400; f.height = 420; const x = f.getContext('2d'); x.fillStyle = c; for (let i = 0; i < 1400;) { const l = 70 + al() * 80, k = h * (.6 + al() * .7); if (i + l > 1400) break; x.fillRect(i, 420 - k, l, k); if (al() > .5) { x.beginPath(); x.moveTo(i - 6, 420 - k); x.lineTo(i + l / 2, 380 - k); x.lineTo(i + l + 6, 420 - k); x.fill(); } x.save(); x.fillStyle = '#ffd97255'; for (let n = 0; n < 5; n++) if (al() > .4) x.fillRect(i + 10 + al() * (l - 26), 440 - k + al() * k * .5, 9, 12); x.restore(); i += l; } return { f, v }; });
    }
    taille(); const ro = new ResizeObserver(taille); ro.observe(aire);
    const v0 = 255 + Math.min(6, api.niveau) * 12; let cam = 0, t = 0, vie = true, tutoriel = api.niveau === 0;
    const chat = { x: 0, y: 380, vy: 0, sauts: 0, sol: true, parapluie: 0, roule: 0 };
    const toitures = [{ x: -400, l: 1500, y: 470, c: 0 }], lampions = [], pieces = [], eclats = [], pigeons = []; let rates = 0, tampon = 0, prochaine = 700, pluie = amb === 3; const ressorts = [], bonus = [], feux = []; let aimant = 0, ecart = 0, prime = false; const ami = Dessins.imageAmi(), sillage = Dessins.trainee(), passe = []; const voleur = { y: 470, vy: 0, pas: 470 };
    const COUL = ['#8a4a5e', '#3f7f63', '#5a5f94', '#a0623f', '#2b7480'];
    let butin = 0, part = 0;                       // pièces ramassées depuis la dernière bonne lettre : au-delà de 15, il faut avancer dans le mot
    function toit() { const avant = pieces.length; const d = toitures.at(-1), trou = 80 + al() * (60 + Math.min(5, api.niveau) * 10), y = Math.max(410, Math.min(510, d.y + (al() - .5) * 90)), l = 520 + al() * 520; toitures.push({ x: d.x + d.l + trou, l, y, c: toitures.length % 5 }); if (api.niveau >= 1 && al() > .45) pigeons.push({ x: d.x + d.l + trou + l * .55, y, envol: 0 }); const px = d.x + d.l + trou / 2; for (let i = -2; i <= 2; i++) pieces.push({ x: px + i * 38, y: y - 125 + i * i * 13 });
      const dx = d.x + d.l + trou; if (al() > .55) { const x = dx + l * .3; ressorts.push({ x, y, t: 0 }); for (let i = 0; i < 4; i++) pieces.push({ x: x + 70 + i * 42, y: y - 250 - Math.sin(i / 3 * 3.14) * 70 }); } else if (al() > .5 && aimant <= 0) bonus.push({ x: px, y: y - 190 }); if (butin >= 15) pieces.length = avant; }
    const solA = x => { const r = toitures.find(r => x >= r.x && x <= r.x + r.l); return r ? r.y : null; };
    /** Écrit sur un groupe de lanternes la lettre attendue maintenant, et des leurres. */
    function etiquette(groupe) {
      const l = api.m.lettre; if (!l) return; const t = Moteur.melanger([l, ...leurres(l, groupe.length - 1)]);
      if (rates >= 3) { const i = t.indexOf(l), k = groupe.length - 2; [t[i], t[k]] = [t[k], t[i]]; }      // après trois passages sans succès : à hauteur d'un seul saut
      groupe.forEach((o, i) => { o.l = t[i]; o.bon = t[i] === l; o.neuf = .35; });
    }
    function vague() {
      const l = api.m.lettre; if (!l) return; const nb = api.niveau >= 3 && al() > .4 ? 3 : 2; let x = prochaine; let r = toitures.find(r => x + 40 < r.x + r.l && x - 40 > r.x); while (!r) { x += 40; if (x > toitures.at(-1).x + toitures.at(-1).l - 60) toit(); r = toitures.find(r => x + 40 < r.x + r.l && x - 40 > r.x); }
      const hs = nb === 3 ? [52, 158, 296] : [158, 296];            // au début, courir sans sauter ne touche aucune lettre
      const groupe = hs.map(h => ({ x, y: r.y - h, p: al() * 6, vague: x, neuf: 0 })); etiquette(groupe); for (let i = ressorts.length; i--;) if (ressorts[i].x > x - 380 && ressorts[i].x < x + 50) ressorts.splice(i, 1); lampions.push(...groupe); prochaine = x + v0 * (2 - Math.min(.35, api.niveau * .05));
    }
    const pouf = (x, y, c, n = 12) => { for (let i = 0; i < n; i++) { const a = al() * 6.3, v = 60 + al() * 170; eclats.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, t: .6, c, r: 3 + al() * 5 }); } };
    const saut = () => { if (api.enPause() || !vie) return; if (chat.sol || chat.sauts < 2) { chat.vy = chat.sol ? -770 : -730; chat.sauts = chat.sol ? 1 : 2; if (!chat.sol) chat.roule = 1; chat.sol = false; chat.parapluie = 0; tutoriel = false; Sons.jouer('saut'); } else tampon = .16; };
    aire.onpointerdown = ev => { ev.preventDefault(); saut(); }; const touche = ev => { if (ev.key === ' ' || ev.key === 'ArrowUp') { ev.preventDefault(); if (!ev.repeat) saut(); } }; addEventListener('keydown', touche);
    let av = performance.now(), id = 0, message = null;
    function tour(now) {
      if (!vie) return; id = requestAnimationFrame(tour); const dt = Math.min(.034, (now - av) / 1000); av = now; if (!api.enPause()) avance(dt); dessine();
    }
    function avance(dt) {
      t += dt; tampon -= dt; cam += v0 * dt; chat.x = cam + W * .22; while (toitures.at(-1).x + toitures.at(-1).l < cam + W + 900) toit(); while (toitures.length > 2 && toitures[0].x + toitures[0].l < cam - 200) toitures.shift();
      if (!api.m.fini && prochaine < cam + W + 120) vague();
      const av2 = chat.y; chat.vy += (chat.parapluie ? 260 : 2050) * dt; if (chat.parapluie) chat.vy = Math.min(chat.vy, 130); chat.y += chat.vy * dt; const s = solA(chat.x);
      if (s !== null && chat.vy >= 0 && chat.y >= s && av2 <= s + 26) { chat.y = s; chat.vy = 0; chat.sol = true; chat.sauts = 0; chat.parapluie = 0; if (tampon > 0) { tampon = 0; saut(); } } else if (chat.sol && (s === null || s > chat.y + 2)) { chat.sol = false; chat.sauts = Math.max(1, chat.sauts); } else if (s !== null && chat.sol) chat.y = s;
      if (chat.y > H + 60) { chat.y = -40; chat.vy = 60; chat.parapluie = 1; chat.sauts = 1; chat.sol = false; }     // tombé : il revient en parapluie
      sillage.avance(dt, chat.x - 30, chat.y - 26); passe.push(chat.y); if (passe.length > 40) passe.shift();
      if (chat.roule) chat.roule = Math.max(0, chat.roule - dt * 2.4);
      if (api.m.part !== part) { part = api.m.part; butin = 0; }
      const cy = chat.y - 34; for (const p of pieces) if (!p.pris && Math.abs(p.x - chat.x) < 40 && Math.abs(p.y - cy) < 46) { p.pris = true; butin++; api.gagne(1); }
      for (const r of ressorts) { if (r.t > 0) r.t -= dt; if (chat.sol && Math.abs(r.x - chat.x) < 26) { r.t = .35; chat.vy = -1120; chat.sol = false; chat.sauts = 1; chat.roule = 1; Sons.jouer('ressort'); } }
      for (const b of bonus) if (!b.pris && Math.abs(b.x - chat.x) < 48 && Math.abs(b.y - cy) < 58) { b.pris = true; aimant = 9; message = { t: 'Aimant à pièces !', x: b.x, y: b.y - 40, d: 1.2 }; Sons.jouer('serie'); }
      if (aimant > 0) { aimant -= dt; for (const p of pieces) if (!p.pris) { const dx = chat.x - p.x, dy = cy - p.y, d = Math.hypot(dx, dy); if (d < 330) { const v = Math.min(d, 760 * dt); p.x += dx / d * v + v0 * dt * .9; p.y += dy / d * v; } } }
      { // le voleur : chaque bonne lettre rapproche Virgule
        const vise = api.m.fini ? 62 : 150 + (W * .7 - 150) * (1 - api.m.part); if (!ecart) ecart = W * .7; ecart += (vise - ecart) * Math.min(1, dt * (api.m.fini ? 5 : 1.6)); const vx = chat.x + ecart, sv = solA(vx); if (sv !== null) voleur.pas = sv; voleur.vy += 2050 * dt; voleur.y += voleur.vy * dt; if (voleur.y >= voleur.pas) { voleur.y = voleur.pas; voleur.vy = 0; if (!api.m.fini && solA(vx + 26) === null) voleur.vy = -640; }
        if (api.m.fini && !prime && ecart < 75) { prime = true; pouf(vx, voleur.y - 40, '#ffd043', 26); api.gagne(5); message = { t: 'Attrapé ! + 5', x: vx, y: voleur.y - 130, d: 1.4 }; } }
      if (amb === 2 && Math.random() < dt * .9) { const x = Math.random() * W, y = 60 + Math.random() * 170, c = ['#ff6f59', '#ffd972', '#7fe0ae', '#8cc8ff', '#e79be0'][Math.random() * 5 | 0]; feux.push({ x, y, c, t: 0 }); } for (const f of feux) f.t += dt; while (feux.length && feux[0].t > 1.3) feux.shift();
      for (const p of pigeons) { if (p.envol) p.envol += dt; else if (Math.abs(p.x - chat.x) < 38 && Math.abs(p.y - 20 - cy) < 52) { p.envol = .01; if (chat.vy > 60) { chat.vy = -700; chat.sauts = 1; chat.sol = false; const plus = butin < 15 ? 3 : 0; butin += 3; if (plus) api.gagne(plus); message = { t: plus ? 'Boing ! + 3' : 'Boing !', x: p.x, y: p.y - 90, d: 1 }; } } }
      for (const l of lampions) {
        if (l.pris || l.eteint) continue; const dx = Math.abs(l.x - chat.x), dy = Math.abs(l.y - cy);
        if (l.x < chat.x - 60) { if (l.bon) rates++; lampions.forEach(o => { if (o.vague === l.vague) o.eteint = true; }); continue; }
        if (dx > (l.bon ? 56 : 34) || dy > (l.bon ? 56 : 40)) continue;                  // plus indulgent avec la bonne lettre
        l.pris = true; lampions.forEach(o => { if (o.vague === l.vague) o.eteint = true; });
        if (api.m.essaie(l.l)) {
          rates = 0; pouf(l.x, l.y, '#ffd972', 16);
          if (api.m.fini) { lampions.forEach(o => { o.eteint = true; }); chat.vy = -820; chat.sol = false; pouf(l.x, l.y - 60, '#ff6f59', 30); api.bravo(); }
          else for (const v of new Set(lampions.filter(o => !o.eteint).map(o => o.vague))) etiquette(lampions.filter(o => o.vague === v));
        } else { pouf(l.x, l.y, '#8fb9bb'); message = { t: 'Atchoum ! Cherche encore', x: l.x, y: l.y - 60, d: 1.2 }; }
        break;
      }
      for (const o of lampions) if (o.neuf > 0) o.neuf -= dt;
      for (const a of [lampions, pieces, pigeons, ressorts, bonus]) while (a.length && a[0].x < cam - 120) a.shift(); for (const p of eclats) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 420 * dt; p.t -= dt; } for (let i = eclats.length; i--;) if (eclats[i].t <= 0) eclats.splice(i, 1); if (message && (message.d -= dt) <= 0) message = null;
    }
    const rond = (x, y, l, h, r) => { g.beginPath(); g.roundRect(x, y, l, h, r); g.fill(); };
    function dessine() {
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = CIEL[0]; g.fillRect(0, 0, cv.width, cv.height); g.setTransform(e, 0, 0, e, 0, haut); g.fillStyle = '#ffe9ad'; g.beginPath(); g.arc(W * .78, 105, 52, 0, 7); g.fill(); g.fillStyle = '#f5d583'; g.beginPath(); g.arc(W * .78 - 16, 92, 10, 0, 7); g.arc(W * .78 + 16, 122, 13, 0, 7); g.fill();
      g.fillStyle = '#ffffffaa'; for (let i = 0; i < 26; i++) g.fillRect((i * 137 + 40) % W, (i * 71) % (260 + haut / e) - haut / e, 2.5, 2.5);
      for (const f of feux) { const k = f.t / 1.3, r = 95 * Math.sqrt(k); g.globalAlpha = 1 - k; g.fillStyle = f.c; for (let i = 0; i < 16; i++) { const a = i * .3927; g.beginPath(); g.arc(f.x + Math.cos(a) * r, f.y + Math.sin(a) * r + k * k * 34, 4, 0, 7); g.arc(f.x + Math.cos(a) * r * .55, f.y + Math.sin(a) * r * .55 + k * k * 34, 3, 0, 7); g.fill(); } g.globalAlpha = 1; }
      for (const f of fonds) { let x = -((cam * f.v) % 1400); while (x < W) { g.drawImage(f.f, x, H - 420); x += 1400; } }
      g.save(); g.translate(-cam, 0);
      for (const r of toitures) { if (r.x > cam + W || r.x + r.l < cam) continue; g.fillStyle = '#061f26'; g.fillRect(r.x + 14, r.y + 20, r.l - 28, H); g.fillStyle = COUL[r.c]; g.beginPath(); g.moveTo(r.x, r.y); g.lineTo(r.x + r.l, r.y); g.lineTo(r.x + r.l - 12, r.y + 34); g.lineTo(r.x + 12, r.y + 34); g.fill(); g.fillStyle = '#ffffff22'; for (let x = r.x + 20; x < r.x + r.l - 30; x += 44) g.fillRect(x, r.y + 6, 26, 5); g.fillStyle = '#ffd97266'; for (let x = r.x + 40; x < r.x + r.l - 60; x += 92) g.fillRect(x, r.y + 60, 26, 34); if (amb === 1) { g.fillStyle = '#eef6fb'; g.beginPath(); g.roundRect(r.x - 3, r.y - 2, r.l + 6, 12, 6); g.fill(); } }
      for (const r of ressorts) { const h = r.t > 0 ? 26 : 14; g.fillStyle = '#ff6f59'; g.beginPath(); g.ellipse(r.x, r.y - h, 30, 7, 0, 0, 7); g.fill(); g.strokeStyle = '#dfe9ea'; g.lineWidth = 4; g.beginPath(); for (let i = 0; i <= 6; i++) g.lineTo(r.x + (i % 2 ? 14 : -14), r.y - h * i / 6); g.stroke(); }
      for (const b of bonus) if (!b.pris) { g.save(); g.translate(b.x, b.y + Math.sin(t * 4) * 5); g.rotate(.3); g.lineWidth = 11; g.strokeStyle = '#ff5a4d'; g.beginPath(); g.arc(0, 0, 16, Math.PI, 0); g.lineTo(16, 10); g.moveTo(-16, 0); g.lineTo(-16, 10); g.stroke(); g.strokeStyle = '#fff'; g.beginPath(); g.moveTo(16, 10); g.lineTo(16, 18); g.moveTo(-16, 10); g.lineTo(-16, 18); g.stroke(); g.restore(); }
      { // le voleur
        const x = chat.x + ecart, y = voleur.y, c = Math.sin(t * 19) * 11; g.save(); g.translate(x, y); g.lineCap = 'round'; g.strokeStyle = '#0b1f26'; g.lineWidth = 9; g.beginPath(); g.moveTo(-3, -24); g.lineTo(-3 + c, -4); g.moveTo(3, -24); g.lineTo(3 - c, -4); g.stroke(); g.fillStyle = '#c79a5b'; g.beginPath(); g.arc(-20, -46, 17, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.roundRect(-14, -58, 28, 36, 10); g.fill(); g.fillStyle = '#22313a'; for (let i = 0; i < 3; i++) g.fillRect(-14, -52 + i * 11, 28, 5); g.fillStyle = '#f2c49b'; g.beginPath(); g.arc(3, -70, 14, 0, 7); g.fill(); g.fillStyle = '#0b1f26'; g.fillRect(-11, -76, 29, 9); g.beginPath(); g.arc(3, -76, 15, Math.PI, 0); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(3, -71, 2.6, 0, 7); g.arc(12, -71, 2.6, 0, 7); g.fill(); if (prime) { g.fillStyle = '#ffd972'; g.font = '700 26px sans-serif'; g.textAlign = 'center'; for (let i = 0; i < 3; i++) g.fillText('★', 3 + Math.cos(t * 6 + i * 2.1) * 26, -98 + Math.sin(t * 6 + i * 2.1) * 6); } g.restore(); }
      g.fillStyle = '#ffd043'; for (const p of pieces) if (!p.pris) { const l = 9 * Math.abs(Math.cos(t * 4 + p.x)) + 3; g.beginPath(); g.ellipse(p.x, p.y, l, 12, 0, 0, 7); g.fill(); }
      for (const p of pigeons) { const y = p.y - 16 - p.envol * 260, x = p.x + p.envol * 180; g.fillStyle = '#9fb4bd'; g.beginPath(); g.ellipse(x, y, 18, 13, -.2, 0, 7); g.arc(x - 14, y - 14, 9, 0, 7); g.fill(); if (p.envol) { g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 20, y - 30 * Math.sin(t * 26)); g.lineTo(x + 12, y + 4); g.fill(); } g.fillStyle = '#ff6f59'; g.beginPath(); g.moveTo(x - 23, y - 15); g.lineTo(x - 31, y - 12); g.lineTo(x - 22, y - 10); g.fill(); g.fillStyle = '#0b1f26'; g.fillRect(x - 18, y - 17, 3, 3); }
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '700 38px Andika,sans-serif';
      for (const l of lampions) { if (l.pris) continue; const y = l.y + Math.sin(t * 2.4 + l.p) * 5; g.globalAlpha = l.eteint ? .18 : 1; g.strokeStyle = '#04181d'; g.lineWidth = 3; g.beginPath(); g.moveTo(l.x, y - 34); g.lineTo(l.x, y - 48); g.stroke(); if (l.bon && api.m.aide && !l.eteint) { g.fillStyle = '#ffd97244'; g.beginPath(); g.arc(l.x, y, 54 + Math.sin(t * 7) * 5, 0, 7); g.fill(); } g.fillStyle = l.neuf > 0 ? '#ffd972' : '#fff3cf'; { const k = l.neuf > 0 ? l.neuf * 26 : 0; rond(l.x - 31 - k, y - 34 - k, 62 + 2 * k, 68 + 2 * k, 20); } g.fillStyle = '#ff6f59'; rond(l.x - 20, y - 40, 40, 9, 4); rond(l.x - 20, y + 31, 40, 9, 4); g.fillStyle = '#0b2b33'; g.fillText(l.l, l.x, y + 1); g.globalAlpha = 1; }
      sillage.dessine(g);
      if (ami && ami.i.complete && ami.i.naturalWidth) { const d = passe[Math.max(0, passe.length - 17)] ?? chat.y; ami.vole ? g.drawImage(ami.i, chat.x - 108, d - 112 + Math.sin(t * 5) * 9, 52, 52) : g.drawImage(ami.i, chat.x - 112, Math.min(d, 640) - 46 - Math.abs(Math.sin(t * 12)) * 7, 50, 50); }
      // Virgule
      const y = chat.y, p = t * 17, pat = chat.sol ? Math.sin(p) * 13 : 9; g.save(); g.translate(chat.x, y - 30); if (chat.roule) g.rotate(-chat.roule * 6.283); else g.rotate(Math.max(-.25, Math.min(.3, chat.vy / 2600)));
      if (T.pelage === '#eef3f2') { g.shadowColor = '#0006'; g.shadowBlur = 4; } g.strokeStyle = g.fillStyle = T.pelage; g.lineCap = 'round'; g.lineWidth = 10; g.beginPath(); g.moveTo(-34, -8); g.quadraticCurveTo(-60, -10 + Math.sin(t * 8) * 10, -58, -36 + Math.sin(t * 8) * 8); g.stroke();
      const cou = Dessins.tenue.cou; if (cou === 'ailes') { g.fillStyle = '#dff3ff'; g.strokeStyle = '#8cc8ff'; g.lineWidth = 2; const b = Math.sin(t * (chat.sol ? 6 : 22)) * 12; g.beginPath(); g.moveTo(-4, -8); g.quadraticCurveTo(-34, -62 - b, -46, -34 - b); g.quadraticCurveTo(-36, -14, -4, -4); g.fill(); g.stroke(); g.strokeStyle = g.fillStyle = T.pelage; }
      g.lineWidth = 9; for (const [x, s] of [[-24, 1], [-14, -1], [14, 1], [24, -1]]) { g.beginPath(); g.moveTo(x, 6); g.lineTo(x + pat * s, 27); g.stroke(); } g.beginPath(); g.ellipse(-2, 0, 38, 19, 0, 0, 7); g.fill(); if (cou === 'cape') { g.fillStyle = '#a3234f'; g.beginPath(); g.moveTo(24, -16); g.quadraticCurveTo(-20, -34, -62, -14 + Math.sin(t * 11) * 9); g.quadraticCurveTo(-46, 4, -56, 14 + Math.sin(t * 11 + 1) * 8); g.quadraticCurveTo(-8, 6, 24, 4); g.fill(); } if (tete.complete && tete.naturalWidth) g.drawImage(tete, 4, -62, 62, 80); g.restore();
      if (chat.parapluie) { Dessins.parapluie(g, chat.x, y - 110, 48); }
      for (const q of eclats) { g.globalAlpha = Math.max(0, q.t / .6); g.fillStyle = q.c; g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fill(); } g.globalAlpha = 1;
      if (message) { g.font = '700 26px Andika,sans-serif'; g.fillStyle = '#fff'; g.fillText(message.t, cam + W * .5, message.y - (1.2 - message.d) * 30); } g.restore();
      if (amb === 1) { g.fillStyle = '#ffffffcc'; g.beginPath(); for (let i = 0; i < 55; i++) { const x = (i * 97 + t * -70 + Math.sin(t + i) * 22) % (W + 40), y2 = (i * 53 + t * 95) % (H + haut / e) - haut / e, k = x < 0 ? x + W + 40 : x; g.moveTo(k + 3, y2); g.arc(k, y2, 2 + i % 3, 0, 7); } g.fill(); }
      if (aimant > 0) { const x = W * .22, y = chat.y - 34; g.strokeStyle = `rgba(255,217,114,${Math.min(.8, aimant / 2)})`; g.lineWidth = 3; g.beginPath(); g.arc(x, y, 62 + Math.sin(t * 9) * 6, 0, 7); g.stroke(); }
      if (pluie) { g.strokeStyle = '#bfe3ea55'; g.lineWidth = 2; g.beginPath(); for (let i = 0; i < 60; i++) { const x = (i * 97 + t * 500) % (W + 60) - 30, y2 = (i * 53 + t * 900) % H; g.moveTo(W - x, y2); g.lineTo(W - x - 8, y2 + 22); } g.stroke(); }
      if (tutoriel && t > .8) { g.font = '700 30px Andika,sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.fillText('Touche pour sauter !', W / 2, 210 + Math.sin(t * 5) * 6); }
    }
    id = requestAnimationFrame(tour);
    api.test = { chat, lampions, saut, toitures }; Arcade.test = { ...api.test, api };
    return () => { vie = false; cancelAnimationFrame(id); ro.disconnect(); removeEventListener('keydown', touche); };
  }

  /* ================= chasse aux ombres ================= */
  function ombres(aire, api) {
    const nb = innerWidth > innerHeight ? 10 : 9; aire.innerHTML = `<div class="facade ${nb === 9 ? 'haute' : ''}">${Array.from({ length: nb }, (_, i) => `<button class="fen" data-f="${i}" aria-label="Fenêtre"><span class="omb"></span></button>`).join('')}</div>`;
    const F = $$('.fen', aire), etat = F.map(() => null); let vie = true, tic = 0, avant = -1; const duree = Math.max(1900, 3000 - api.niveau * 120);
    const ombre = (l, k) => `<svg viewBox="0 0 100 100" aria-hidden="true"><path d="${['M8 100c0-52 10-78 42-78s42 26 42 78z', 'M10 100c-4-40 8-64 18-66L22 14l20 12h16l20-12-6 20c10 2 22 26 18 66z', 'M12 100c0-36 6-50 14-56V14h48v30c8 6 14 20 14 56zM16 40h68v8H16z'][k]}" fill="#06191f"/>${l === null ? '' : ''}<circle cx="38" cy="${k === 2 ? 58 : 46}" r="5" fill="#ffd972"/><circle cx="62" cy="${k === 2 ? 58 : 46}" r="5" fill="#ffd972"/></svg>${l ? `<b>${ech(l)}</b>` : ''}`;
    let dues = 0, bonnes = 0;                       // une souris dorée toutes les deux bonnes lettres : attendre n'en fait pas venir
    const souris = '<svg viewBox="0 0 100 100" aria-hidden="true"><ellipse cx="50" cy="70" rx="30" ry="22" fill="#ffd043"/><circle cx="30" cy="46" r="13" fill="#ffd043"/><circle cx="66" cy="44" r="13" fill="#ffd043"/><circle cx="42" cy="66" r="4" fill="#0b1f26"/><circle cx="58" cy="66" r="4" fill="#0b1f26"/><circle cx="50" cy="75" r="4" fill="#ff6f59"/></svg>';
    const cache = i => { etat[i] = null; F[i].classList.remove('ouv', 'aide', 'rit'); };
    function sort(i, l, or) { etat[i] = { l, or, fin: performance.now() + duree * (or ? .7 : 1) }; $('.omb', F[i]).innerHTML = or ? souris : ombre(l, Math.random() * 3 | 0); F[i].classList.add('ouv'); F[i].classList.toggle('aide', !or && l === api.m.lettre && api.m.aide); F[i].setAttribute('aria-label', or ? 'Souris dorée' : 'Lettre ' + l); }
    const boucle = setInterval(() => {
      if (!vie || api.enPause() || api.m.fini) return; const n = performance.now(); etat.forEach((e, i) => { if (e && n > e.fin) cache(i); }); tic++; if (tic % 2) return;
      const libres = Moteur.melanger(F.map((_, i) => i).filter(i => !etat[i] && i !== avant)), vues = etat.filter(e => e && !e.or); if (vues.length >= 4 || !libres.length) return;
      const i = libres[0]; if (!vues.some(e => e.l === api.m.lettre) && (vues.length >= 1 || Math.random() < .5)) sort(i, api.m.lettre); else if (dues > 0 && Math.random() < .4) { dues--; sort(i, '', true); } else { const l = leurres(api.m.lettre, 5).find(x => !vues.some(e => e.l === x)); if (l) sort(i, l); } avant = i;
    }, 240);
    aire.onpointerdown = ev => {
      const b = ev.target.closest('.fen'); if (!b || api.enPause() || api.m.fini) return; const i = +b.dataset.f, x = etat[i]; if (!x) return;
      if (x.or) { api.gagne(5); cache(i); return; }
      if (api.m.essaie(x.l)) { if (++bonnes % 2 === 0) dues = 1; b.classList.add('pris'); setTimeout(() => b.classList.remove('pris'), 450); api.gagne(2); etat.forEach((_, k) => cache(k)); if (api.m.fini) api.bravo(); }
      else { b.classList.add('rit'); etat[i] = { ...x, fin: performance.now() + 350, l: '' }; }
    };
    Arcade.test = { etat, F, api }; return () => { vie = false; clearInterval(boucle); };
  }

  /* ================= coffre-fort ================= */
  function coffre(aire, api) {
    aire.innerHTML = `<div class="coffre"><svg viewBox="-160 -160 320 320" role="img" aria-label="Cadran du coffre"><rect x="-156" y="-156" width="312" height="312" rx="26" fill="#2b4a55"/><circle r="142" fill="#0b2b33"/><circle r="136" fill="#d9e6e4"/><g class="sect"></g><circle r="74" fill="#0f3b45"/><g class="aig"><path d="M-7 0L0-122 7 0z" fill="#ff6f59"/></g><circle r="26" fill="#ffd972"/><circle r="9" fill="#0b2b33"/></svg><button class="b p g">Stop !</button></div>`;
    const N = 8, S = $('.sect', aire), A = $('.aig', aire), svg = $('svg', aire); let L = [], a = 0, sens = 1, vie = true, av = performance.now(), id = 0, bloque = 0, vit = 95 + Math.min(6, api.niveau) * 9;
    function pose() { const l = api.m.lettre; if (!l) return; L = Moteur.melanger([l, ...leurres(l, N - 1)]); S.innerHTML = L.map((x, i) => { const b = i * 360 / N, r = b * Math.PI / 180, d = 180 / N * Math.PI / 180; return `<path data-i="${i}" d="M${Math.sin(r - d) * 76} ${-Math.cos(r - d) * 76}L${Math.sin(r - d) * 134} ${-Math.cos(r - d) * 134}A134 134 0 0 1 ${Math.sin(r + d) * 134} ${-Math.cos(r + d) * 134}L${Math.sin(r + d) * 76} ${-Math.cos(r + d) * 76}A76 76 0 0 0 ${Math.sin(r - d) * 76} ${-Math.cos(r - d) * 76}z" fill="${api.m.aide && x === l ? '#ffd972' : i % 2 ? '#fff' : '#e2f3ee'}"/><text x="${Math.sin(r) * 106}" y="${-Math.cos(r) * 106}" text-anchor="middle" dominant-baseline="central" font-family="Andika" font-weight="700" font-size="36" fill="#0b2b33">${ech(x)}</text>`; }).join(''); }
    pose();
    const vise = () => Math.round((((a % 360) + 360) % 360) / (360 / N)) % N;
    function stop() {
      if (!vie || api.enPause() || api.m.fini || performance.now() < bloque) return; const i = vise(), s = $(`[data-i="${i}"]`, S), bon = L[i] === api.m.lettre; bloque = performance.now() + (bon ? 420 : 480);
      if (api.m.essaie(L[i])) { s.setAttribute('fill', '#7fe0ae'); api.gagne(2); sens = -sens; vit = Math.min(190, vit + 5); svg.classList.add('ok'); setTimeout(() => { svg.classList.remove('ok'); if (api.m.fini) { aire.firstChild.classList.add('ouvert'); api.bravo(); } else pose(); }, 340); }
      else { vit = Math.max(60, vit - 16); svg.classList.add('non'); setTimeout(() => { svg.classList.remove('non'); if (api.m.aide) pose(); }, 340); }
    }
    aire.onpointerdown = ev => { ev.preventDefault(); stop(); }; const touche = ev => { if (ev.key === ' ') { ev.preventDefault(); if (!ev.repeat) stop(); } }; addEventListener('keydown', touche);
    let der = -1; const tour = n => { if (!vie) return; id = requestAnimationFrame(tour); const dt = Math.min(.05, (n - av) / 1000); av = n; if (api.enPause() || api.m.fini || n < bloque) return; a += sens * vit * dt; A.setAttribute('transform', `rotate(${a.toFixed(1)})`); const v = vise(); if (v !== der) { der = v; Sons.jouer('clic'); } }; id = requestAnimationFrame(tour);
    Arcade.test = { stop, api, get lettre() { return L[vise()]; } }; return () => { vie = false; cancelAnimationFrame(id); removeEventListener('keydown', touche); };
  }
  return { jouer, JEUX, ajouter, leurres, test: null };
})();
