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
      const c = toile(img.naturalWidth * e, img.naturalHeight * e);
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
    if (saut < .06) return { sep: 0, bandes: [] };
    // interstices blancs entre les cases grises
    const L = new Float32Array(h), x0 = Math.round(sep * .12), x1 = Math.round(sep * .9);
    for (let y = 0; y < h; y++) { const t = []; for (let x = x0; x < x1; x += 2) t.push(g[y * w + x]); L[y] = mediane(t); }
    const coupes = []; const r = Math.max(6, Math.round(h * .04));
    for (let y = Math.round(h * .06); y < h * .96; y++) {
      const v = Math.max(L[y - 1], L[y]), loc = mediane(L.slice(Math.max(0, y - r), Math.min(h, y + r)));
      if (v > loc * 1.07) { if (coupes.length && y - coupes.at(-1).fin < h * .03) coupes.at(-1).fin = y; else coupes.push({ deb: y, fin: y }); }
    }
    const bords = [0, ...coupes.map(c => (c.deb + c.fin) / 2 / h), 1], bandes = [];
    for (let i = 1; i < bords.length; i++) if (bords[i] - bords[i - 1] > .06) bandes.push([bords[i - 1], bords[i]]);
    return { sep: sep / w, bandes };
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
    const zone = sansTraits(decoupe(net, x0, 0, W, H));
    // marge blanche : Tesseract lit mieux les bords
    const page = toile(zone.width + 80, zone.height + 80), g = page.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, page.width, page.height); g.drawImage(zone, 40, 40);
    await m.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '0', user_defined_dpi: '300' });
    const r = await m.recognize(page, {}, { text: true, blocks: true });
    const lignes = (r.data.blocks || []).flatMap(b => b.paragraphs.flatMap(p => p.lines)).map(l => ({
      texte: l.text.trim(), y: ((l.bbox.y0 + l.bbox.y1) / 2 - 40) / H, confiance: l.confidence,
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
    for (const l of lignes) { const i = s.bandes.findIndex(([a, b]) => l.y >= a && l.y < b); l.cat = i >= 0 ? noms[i] || null : null; }
    return { lignes, structure: s, image: page };
  }

  async function finir() { if (moteur) { await moteur.terminate(); moteur = null; enCours = null; } }
  return { pret, charger, tourner, reduire, nettoyer, orientation, redresser, structure, lire, finir };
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
  const propre = t => t.replace(/([a-zà-ÿœ])\/\/(?=[a-zà-ÿœ])/gi, '$1ll').replace(/[’‘`´]/g, "'").replace(/[|\[\]{}_~«»"“”*•=<>\\]/g, ' ').replace(/(^|\s)[-–—.:;]+(?=\s|$)/g, ' ')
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
      const e = entree(t, b.cat); if (e) sorties.push(e);
    }
    return sorties;
  }
  const texteForme = f => f.article ? f.article + (f.article.endsWith("'") ? '' : ' ') + f.mot : f.mot;
  const texte = e => e.formes.map(texteForme).join('/');
  return { separer, entree, analyser, texteForme, texte };
})();
