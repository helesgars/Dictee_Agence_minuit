/* Lecture d'une fiche photographiée. Tout se passe dans la tablette : rien n'est envoyé. */
const OCR = (() => {
  let moteur = null, enCours = null, suivi = () => {};

  async function pret() {
    if (moteur) return moteur;
    if (enCours) return enCours;
    enCours = (async () => {
      const j = await (await fetch('lib/ocr/fra.json')).json();
      const brut = atob(j.gz64), data = new Uint8Array(brut.length);
      for (let i = 0; i < brut.length; i++) data[i] = brut.charCodeAt(i);
      const abs = p => new URL(p, document.baseURI).href;
      // module minimal utilisant les instructions SIMD : absent des très vieux navigateurs
      const simd = WebAssembly.validate(new Uint8Array([0,97,115,109,1,0,0,0,1,5,1,96,0,1,123,3,2,1,0,10,10,1,8,0,65,0,253,15,253,98,11]));
      const options = {
        workerPath: abs('lib/ocr/worker.min.js'),
        corePath: abs(simd ? 'lib/ocr/coeur-simd.js' : 'lib/ocr/coeur-simple.js'),
        workerBlobURL: false, cacheMethod: 'none',
        logger: m => { if (m.status === 'recognizing text') suivi(m.progress); }
      };
      const w = await new Promise((ok, non) => {
        options.errorHandler = e => non(new Error(String(e)));
        Tesseract.createWorker([{ code: 'fra', data }], 1, options).then(ok, non);
      });
      moteur = w;
      return w;
    })();
    try { return await enCours; } catch (e) { enCours = null; throw e; }
  }

  const toile = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); return c; };

  /** Charge la photo dans un canevas (l'orientation EXIF est appliquée par le navigateur). */
  async function charger(fichier) {
    const url = URL.createObjectURL(fichier);
    try {
      const img = new Image(); img.src = url; await img.decode();
      const e = Math.min(1, 4096 / Math.max(img.naturalWidth, img.naturalHeight));
      const c = toile(img.naturalWidth * e, img.naturalHeight * e); c.origine = [img.naturalWidth, img.naturalHeight];
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
      return c;
    } finally { URL.revokeObjectURL(url); }
  }

  function tourner(c, quarts) {
    quarts = ((quarts % 4) + 4) % 4;
    if (!quarts) return c;
    const d = quarts % 2 ? toile(c.height, c.width) : toile(c.width, c.height), g = d.getContext('2d');
    g.translate(d.width / 2, d.height / 2); g.rotate(quarts * Math.PI / 2); g.drawImage(c, -c.width / 2, -c.height / 2);
    return d;
  }

  function reduire(c, largeurMax) {
    const e = Math.min(1, largeurMax / Math.max(c.width, c.height)), d = toile(c.width * e, c.height * e);
    const g = d.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(c, 0, 0, d.width, d.height); return d;
  }

  function gris(c) {
    const p = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
    const g = new Float32Array(c.width * c.height);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) g[i] = .299 * p[j] + .587 * p[j + 1] + .114 * p[j + 2];
    return g;
  }

  /** Flou très large : trois moyennes glissantes successives (proche d'un flou gaussien). */
  function flou(src, w, h, r) {
    let a = Float32Array.from(src), b = new Float32Array(src.length);
    for (let n = 0; n < 3; n++) {
      for (let y = 0; y < h; y++) {
        let s = 0, k = 0; const o = y * w;
        for (let x = 0; x < Math.min(r, w); x++) { s += a[o + x]; k++; }
        for (let x = 0; x < w; x++) {
          if (x + r < w) { s += a[o + x + r]; k++; }
          if (x - r - 1 >= 0) { s -= a[o + x - r - 1]; k--; }
          b[o + x] = s / k;
        }
      }
      const s = new Float64Array(w); let k = 0;
      for (let y = 0; y < Math.min(r, h); y++) { for (let x = 0; x < w; x++) s[x] += b[y * w + x]; k++; }
      for (let y = 0; y < h; y++) {
        if (y + r < h) { for (let x = 0; x < w; x++) s[x] += b[(y + r) * w + x]; k++; }
        if (y - r - 1 >= 0) { for (let x = 0; x < w; x++) s[x] -= b[(y - r - 1) * w + x]; k--; }
        for (let x = 0; x < w; x++) a[y * w + x] = s[x] / k;
      }
    }
    return a;
  }

  /** Niveaux de gris, puis division par la version très floue : ombres et teinte disparaissent. */
  function nettoyer(c) {
    const w = c.width, h = c.height, g = gris(c), f = flou(g, w, h, Math.max(12, Math.round(w / 75)));
    const d = toile(w, h), x = d.getContext('2d'), im = x.createImageData(w, h);
    for (let i = 0, j = 0; i < g.length; i++, j += 4) {
      let v = g[i] / Math.max(1, f[i]);
      v = Math.max(0, Math.min(1, (v - .35) / .6)) * 255;
      im.data[j] = im.data[j + 1] = im.data[j + 2] = v; im.data[j + 3] = 255;
    }
    x.putImageData(im, 0, 0); return d;
  }

  /** Devine le bon sens : direction des lignes, puis lecture rapide dans les deux sens possibles. */
  async function orientation(c) {
    const p = nettoyer(reduire(c, 1000)), w = p.width, h = p.height, g = gris(p);
    const L = new Float32Array(h), C = new Float32Array(w);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = 255 - g[y * w + x]; L[y] += v / w; C[x] += v / h; }
    const saut = t => { let s = 0; for (let i = 2; i < t.length; i++) s += (t[i] - t[i - 2]) ** 2; return s / t.length; };
    const couche = saut(C) > saut(L), essais = couche ? [1, 3] : [0, 2], m = await pret();
    let mieux = essais[0], note = -1;
    await m.setParameters({ tessedit_pageseg_mode: '6' });
    for (const q of essais) {
      const r = await m.recognize(tourner(nettoyer(reduire(c, 1500)), q), {}, { text: true });
      const mots = r.data.text.split(/[\s,./]+/).filter(t => /^[a-zà-ÿœ]{3,}$/i.test(t));
      const n = mots.filter(t => typeof Lexique === 'undefined' || Lexique.connu(t.toLowerCase())).length;
      if (n > note) { note = n; mieux = q; }
    }
    return mieux;
  }

  /** Redresse le quadrilatère choisi au doigt (haut-gauche, haut-droite, bas-droite, bas-gauche). */
  function redresser(c, q, largeur = 2600) {
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    const W = Math.max(dist(q[0], q[1]), dist(q[3], q[2])), H = Math.max(dist(q[0], q[3]), dist(q[1], q[2]));
    const w = largeur, h = Math.max(40, Math.round(largeur * H / W));
    const [p0, p1, p2, p3] = q;
    const dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y;
    const sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y, det = dx1 * dy2 - dx2 * dy1;
    const u = (sx * dy2 - dx2 * sy) / det, v = (dx1 * sy - sx * dy1) / det;
    const a = p1.x - p0.x + u * p1.x, b = p3.x - p0.x + v * p3.x, d = p1.y - p0.y + u * p1.y, e = p3.y - p0.y + v * p3.y;
    const S = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height), s = S.data, sw = c.width, sh = c.height;
    const o = toile(w, h), g = o.getContext('2d'), im = g.createImageData(w, h), t = im.data;
    for (let y = 0, k = 0; y < h; y++) for (let x = 0; x < w; x++, k += 4) {
      const X = x / w, Y = y / h, z = u * X + v * Y + 1;
      const px = Math.max(0, Math.min(sw - 1.001, (a * X + b * Y + p0.x) / z)), py = Math.max(0, Math.min(sh - 1.001, (d * X + e * Y + p0.y) / z));
      const ix = px | 0, iy = py | 0, fx = px - ix, fy = py - iy, i = (iy * sw + ix) * 4;
      for (let n = 0; n < 3; n++)
        t[k + n] = (s[i + n] * (1 - fx) + s[i + 4 + n] * fx) * (1 - fy) + (s[i + sw * 4 + n] * (1 - fx) + s[i + sw * 4 + 4 + n] * fx) * fy;
      t[k + 3] = 255;
    }
    g.putImageData(im, 0, 0); return o;
  }

  /** Pente des lignes de texte dans une tranche horizontale (0 = parfaitement droit), ou null. */
  function pente(g, w, y0, y1) {
    const X = [], Y = []; for (let y = y0; y < y1; y++) for (let x = Math.round(w * .24); x < w * .97; x++) if (g[y * w + x] < 110) { X.push(x); Y.push(y - y0); }
    if (X.length < 250) return null; const m = Math.ceil(w * .08), n = y1 - y0 + 2 * m; let mieux = 0, note = -1, plat = 0;
    for (let i = -28; i <= 28; i++) { const s = i * .0025, H = new Float32Array(n + 2); for (let k = 0; k < X.length; k++) H[Math.round(Y[k] - s * (X[k] - w / 2)) + m]++; let v = 0; for (let k = 1; k < n; k++) v += (H[k] - H[k - 1]) ** 2; if (!i) plat = v; if (v > note) { note = v; mieux = s; } }
    return note > plat * 1.04 ? mieux : 0;
  }
  /** Corrige un cadre posé approximativement : suit la pente réelle des lignes et ajoute une petite marge. */
  function ajuster(c, q) {
    const p = nettoyer(redresser(c, q, 1000)), w = p.width, h = p.height, g = gris(p), pts = [], N = h > 260 ? 4 : 2;
    for (let k = 0; k < N; k++) { const s = pente(g, w, Math.round(h * k / N), Math.round(h * (k + 1) / N)); if (s !== null) pts.push([(k + .5) / N, s]); }
    let a = 0, b = 0;                                   // pente(y) = a + b·y, ajustée sur les tranches lisibles
    if (pts.length) { const mx = pts.reduce((t, x) => t + x[0], 0) / pts.length, my = pts.reduce((t, x) => t + x[1], 0) / pts.length, v = pts.reduce((t, x) => t + (x[0] - mx) ** 2, 0); b = v > .02 ? pts.reduce((t, x) => t + (x[0] - mx) * (x[1] - my), 0) / v : 0; b = Math.max(-.05, Math.min(.05, b)); a = my - b * mx; }
    // passage du cadre (0 à 1) aux points de la photo
    const [p0, p1, p2, p3] = q, dx1 = p1.x - p2.x, dx2 = p3.x - p2.x, dy1 = p1.y - p2.y, dy2 = p3.y - p2.y, sx = p0.x - p1.x + p2.x - p3.x, sy = p0.y - p1.y + p2.y - p3.y, det = dx1 * dy2 - dx2 * dy1, u = (sx * dy2 - dx2 * sy) / det, v = (dx1 * sy - sx * dy1) / det;
    const vers = (X, Y) => { const z = u * X + v * Y + 1; return { x: ((p1.x - p0.x + u * p1.x) * X + (p3.x - p0.x + v * p3.x) * Y + p0.x) / z, y: ((p1.y - p0.y + u * p1.y) * X + (p3.y - p0.y + v * p3.y) * Y + p0.y) / z }; };
    const r = w / h, M = .025, dec = (y, x) => y + (a + b * y) * (x - .5) * r;
    return [vers(-M, dec(-M, -M)), vers(1 + M, dec(-M, 1 + M)), vers(1 + M, dec(1 + M, 1 + M)), vers(-M, dec(1 + M, -M))];
  }

  const mediane = t => { const s = Array.from(t).sort((a, b) => a - b); return s[s.length >> 1]; };

  /** Repère la colonne grise et ses cases : renvoie x de séparation (0 à 1) et les bandes horizontales. */
  function structure(tableau) {
    const p = reduire(tableau, 800), w = p.width, h = p.height, g = gris(p), col = new Float32Array(w);
    // fond clair de chaque colonne : 70e centile, insensible au texte
    for (let x = 0; x < w; x++) { const t = []; for (let y = 0; y < h; y += 2) t.push(g[y * w + x]); t.sort((a, b) => a - b); col[x] = t[t.length * .7 | 0]; }
    let sep = 0, saut = 0; const k = Math.round(w * .025);
    for (let x = Math.round(w * .1); x < w * .45; x++) {
      const av = mediane(col.slice(x - k, x)), ap = mediane(col.slice(x + 1, x + 1 + k)), s = (ap - av) / ap;
      if (s > saut) { saut = s; sep = x; }
    }
    if (saut < .06) return { sep: 0, bandes: [], haut: 0, bas: 1 };
    // interstices blancs entre les cases grises
    const L = new Float32Array(h), x0 = Math.round(sep * .12), x1 = Math.round(sep * .9);
    for (let y = 0; y < h; y++) { const t = []; for (let x = x0; x < x1; x += 2) t.push(g[y * w + x]); L[y] = mediane(t); }
    // haut et bas du tableau : là où la colonne est grise à côté du papier blanc. Le titre au-dessus est ainsi écarté.
    const seuil = 1 - saut * .5, gr = new Uint8Array(h), d0 = Math.min(w - 2, sep + Math.round(w * .03)), d1 = Math.round(w * .97);
    for (let y = 0; y < h; y++) { const t = []; for (let x = d0; x < d1; x += 5) t.push(g[y * w + x]); t.sort((a, b) => a - b); gr[y] = L[y] < t[t.length * .7 | 0] * seuil ? 1 : 0; }
    const n = Math.max(5, Math.round(h * .035)), plein = y => { let k = 0; for (let i = 0; i < n; i++) k += gr[y + i] || 0; return k >= n * .8; };
    let haut = 0, bas = h; for (let y = 0; y < h * .5; y++) if (gr[y] && plein(y)) { haut = y; break; } for (let y = h - 1; y > h * .5; y--) if (gr[y] && plein(y - n + 1)) { bas = y + 1; break; }
    const coupes = []; const r = Math.max(6, Math.round(h * .04));
    for (let y = haut + Math.round((bas - haut) * .06); y < haut + (bas - haut) * .96; y++) {
      const v = Math.max(L[y - 1], L[y]), loc = mediane(L.slice(Math.max(0, y - r), Math.min(h, y + r)));
      if (v > loc * 1.07) { if (coupes.length && y - coupes.at(-1).fin < h * .03) coupes.at(-1).fin = y; else coupes.push({ deb: y, fin: y }); }
    }
    const bords = [haut / h, ...coupes.map(c => (c.deb + c.fin) / 2 / h), bas / h], bandes = [];
    for (let i = 1; i < bords.length; i++) if (bords[i] - bords[i - 1] > .06) bandes.push([bords[i - 1], bords[i]]);
    return { sep: sep / w, bandes, haut: haut / h, bas: bas / h };
  }

  function decoupe(c, x0, y0, x1, y1) { const d = toile(x1 - x0, y1 - y0); d.getContext('2d').drawImage(c, -Math.round(x0), -Math.round(y0)); return d; }

  /** Efface les traits du tableau : longues suites sombres horizontales ou verticales. */
  function sansTraits(c) {
    const w = c.width, h = c.height, x = c.getContext('2d'), im = x.getImageData(0, 0, w, h), d = im.data, min = Math.round(w * .09);
    const sombre = (X, Y) => d[(Y * w + X) * 4] < 215, tache = [];
    for (let y = 0; y < h; y++) for (let X = 0, s = 0; X <= w; X++) { if (X < w && sombre(X, y)) s++; else { if (s >= min) tache.push([X - s, y, s, 1]); s = 0; } }
    for (let X = 0; X < w; X++) for (let y = 0, s = 0; y <= h; y++) { if (y < h && sombre(X, y)) s++; else { if (s >= min) tache.push([X, y - s, 1, s]); s = 0; } }
    x.fillStyle = '#fff'; for (const [a, b, l, m] of tache) x.fillRect(a - 1, b - 2, l + 2, m + 4);
    return c;
  }

  /** Lit le tableau redressé. Renvoie les lignes lues, avec leur catégorie quand elle est sûre. */
  async function lire(tableau, progres = () => {}) {
    suivi = progres; const m = await pret(), s = structure(tableau), W = tableau.width, H = tableau.height;
    const net = nettoyer(tableau), x0 = s.sep ? s.sep * W + W * .006 : 0;
    const y0 = Math.max(0, (s.haut - .006) * H), y1 = Math.min(H, (s.bas + .006) * H), zone = sansTraits(decoupe(net, x0, y0, W, y1));
    // marge blanche : Tesseract lit mieux les bords
    const page = toile(zone.width + 80, zone.height + 80), g = page.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, page.width, page.height); g.drawImage(zone, 40, 40);
    await m.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '0', user_defined_dpi: '300' });
    const r = await m.recognize(page, {}, { text: true, blocks: true });
    const lignes = (r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => ({
      texte: l.text.trim(), y: ((l.bbox.y0 + l.bbox.y1) / 2 - 40 + y0) / H, confiance: l.confidence,
      mots: l.words.map(k => ({ t: k.text, c: k.confidence }))
    }));
    let noms = [];
    if (s.bandes.length === 4) noms = ['nom', 'verbe', 'adjectif', 'invariable'];
    else if (s.sep) {
      for (const [a, b] of s.bandes) {
        const t = (await m.recognize(nettoyer(decoupe(tableau, 0, a * H, s.sep * W, b * H)), {}, { text: true })).data.text.toLowerCase();
        noms.push(/inv|mots/.test(t) ? 'invariable' : /verb/.test(t) ? 'verbe' : /adj/.test(t) ? 'adjectif' : /nom/.test(t) ? 'nom' : null);
      }
    }
    for (const l of lignes) { const i = s.bandes.findIndex(([a, b], k) => l.y >= (k ? a : 0) && l.y < (k === s.bandes.length - 1 ? 1.1 : b)); l.cat = i >= 0 ? noms[i] || null : null; }
    return { lignes, structure: s, image: page };
  }

  async function finir() { if (moteur) { await moteur.terminate(); moteur = null; enCours = null; } }
  return { pret, charger, tourner, reduire, nettoyer, orientation, redresser, ajuster, structure, lire, finir };
})();

/* Transforme les lignes lues en entrées : article, mot, formes, catégorie. */
const Fiche = (() => {
  const ARTICLES = /^(une|un|les|le|la|des|se)\s+(.+)$/i, ELISION = /^([lL]|s)['’]\s*(.+)$/;
  function separer(texte) {
    const t = texte.replace(/’/g, "'").trim(); let m;
    if ((m = ELISION.exec(t))) return { article: m[1].toLowerCase() + "'", mot: m[2] };
    if ((m = ARTICLES.exec(t))) return { article: m[1].toLowerCase(), mot: m[2] };
    return { article: '', mot: t };
  }
  const propre = t => t.replace(/\/\s?[lI|](?=des\s)/g, '/').replace(/(^|[\s,;])(?:[iIl1|]\s?\/{1,2}|\/{1,3})\s?(?!(?:une?|les?|la|des)\s)(?=[a-zà-ÿœ])/g, (m, a, i, s) => a + (s[i + m.length] === 'l' ? 'il' : 'ill')).replace(/([a-zà-ÿœ])\/\/(?=[a-zà-ÿœ])/gi, '$1ll').replace(/[’‘`´]/g, "'").replace(/[|\[\]{}_~«»"“”*•=<>\\]/g, ' ').replace(/(^|\s)[-–—.:;]+(?=\s|$)/g, ' ')
    .replace(/'\s+/g, "'").replace(/\s*\/\s*/g, '/').replace(/\s+/g, ' ').trim();
  function entree(texte, cat = null) {
    const formes = texte.split('/').map(f => separer(f.trim())).filter(f => f.mot);
    if (!formes.length) return null;
    if (!cat) cat = formes[0].article && formes[0].article !== 'se' && formes[0].article !== "s'" ? 'nom' : /(er|ir|oir|re)$/.test(formes[0].mot) ? 'verbe' : 'adjectif';
    return { formes, cat };
  }
  function analyser(lignes) {
    const blocs = [];
    for (const l of lignes) {
      const t = propre(l.texte); if (!/[a-zà-ÿœ]{2}/i.test(t)) continue;
      const b = blocs.at(-1);
      if (b && b.cat === l.cat) b.texte += ' ' + t; else blocs.push({ cat: l.cat, texte: t });
    }
    const sorties = [];
    for (const b of blocs) for (const brut of propre(b.texte).split(/[,;]/)) {
      const t = brut.replace(/^[\s.\-–—'/]+|[\s.\-–—'/:]+$/g, '').replace(/\s+/g, ' ');
      if (t.replace(/[^a-zà-ÿœ]/gi, '').length < 2) continue;
      // virgule non lue : « le seigneur le maitre » contient en fait deux noms
      const morceaux = b.cat === 'nom' || !b.cat ? t.split(/\s+(?=(?:une?|les?|la|des)\s+\S|l'\S)/i) : [t];
      for (const m of morceaux) { if (m.replace(/[^a-zà-ÿœ]/gi, '').length < 2) continue; const e = entree(m.replace(/[\s.\-–—:]+$/, ''), b.cat); if (e) { if (morceaux.length > 1) e.coupe = true; sorties.push(e); } }
    }
    return sorties;
  }
  const texteForme = f => f.article ? f.article + (f.article.endsWith("'") ? '' : ' ') + f.mot : f.mot;
  const texte = e => e.formes.map(texteForme).join('/');
  return { separer, entree, analyser, texteForme, texte };
})();
