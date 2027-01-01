/* Règles du jeu, sans affichage : mots, planning, répétition espacée, analyse des erreurs, récompenses. */
const Jour = {
  de: (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
  date: j => { const [a, m, d] = j.split('-').map(Number); return new Date(a, m - 1, d, 12); },
  plus: (n, j = Jour.de()) => { const d = Jour.date(j); d.setDate(d.getDate() + n); return Jour.de(d); },
  ecart: (a, b) => Math.round((Jour.date(b) - Jour.date(a)) / 864e5),
  joli: j => Jour.date(j).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' }),
  prochainLundi: () => { const d = new Date(); return Jour.plus(((8 - d.getDay()) % 7) || 7); }
};

const Biblio = (() => {
  let livre = {}, contextes = {};                    // contextes : phrases pour les mots qui se prononcent comme un autre
  // espaces insécables devant la ponctuation double et dans les guillemets
  const typo = t => t.replace(/« /g, '«\u00a0').replace(/ ([»:;!?])/g, '\u00a0$1');
  const charger = async () => { livre = await (await fetch('data/explications.json')).json(); for (const x of Object.values(livre)) { x.e = typo(x.e); x.p = typo(x.p); x.q = (x.q || []).map(typo); } try { contextes = await (await fetch('data/contextes.json')).json(); for (const k in contextes) contextes[k] = contextes[k].map(typo); } catch { contextes = {}; } };
  const fiche = m => livre[m] || livre[m.toLowerCase()] || null;
  /** Tout ce que le jeu sait dire d'un mot. Niveaux : 0 = corrigé par le parent, 1 rédigé, 2 règle, 3 à photographier. */
  function expliquer(mot, cat, article = '') {
    const n1 = fiche(mot), perso = Donnees.un('perso', mot), inf = Lexique.info(mot, cat), r = Regles.appliquer(mot, cat);
    const s = { mot, niveau: 3, texte: '', autre: '', phrase: n1?.p || '', pieges: Regles.lettresPieges(mot, cat), famille: n1?.f || [], homophones: [], syllabes: syllabes(mot, inf) };
    if (n1) { s.niveau = 1; s.texte = n1.e; s.pieges = n1.t.length ? n1.t : s.pieges; }
    else {
      if (inf) { s.famille = inf.exclu ? [] : inf.famille.filter(f => Lexique.infos(f).every(e => !e.exclu)); s.homophones = inf.exclu ? [] : inf.homophones.slice(0, 2); }
      if (r.length) { s.niveau = 2; s.texte = r[0].txt; s.regle = r[0].id; s.pieges = r[0].pieges; const b = r.find((x, i) => i && x.poids >= 60 && !x.pieges.some(p => r[0].pieges.includes(p))); if (b) { s.autre = b.txt; s.pieges = [...s.pieges, ...b.pieges]; } }
      else s.texte = 'Celui-là, on le photographie dans sa tête ! Regarde bien les lettres en couleur, ferme les yeux, et revois le mot.';
    }
    if (perso?.texte) { s.niveau = 0; s.texte = perso.texte; s.autre = ''; }
    // la phrase utilise le déterminant de la fiche : « une boussole », pas « la boussole »
    if (perso?.phrase) s.phrase = perso.phrase;
    else if (n1 && article) { const b = avecArticle([n1.p, ...n1.q], article, mot); s.phrase = b.length ? b[Math.floor(Date.now() / 864e5) % b.length] : ''; }
    const cx = contextes[mot] || contextes[mot.toLowerCase()]; if (!s.phrase && cx) { const b = article ? avecArticle(cx, article, mot) : cx; s.phrase = b[0] || ''; }
    // une phrase qui donne le sens, même si son déterminant n'est pas celui de la fiche
    s.sens = s.phrase || perso?.phrase || n1?.p || cx?.[0] || '';
    s.lecture = s.phrase;
    if (!s.phrase && article && article !== 'se' && article !== "s'") { const g = article + (article.endsWith("'") ? '' : ' ') + mot, d = PORTEUSES[[...mot].length % 2]; s.phrase = typo(`${d} ${g}.`); s.lecture = [d, g]; s.porteuse = true; }
    s.texte = typo(s.texte); s.autre = typo(s.autre); s.regles = r; return s;
  }
  const PORTEUSES = ["Dans mon carnet, j'écris :", 'Le mot de passe est :'];
  const avecArticle = (ph, article, mot) => { const g = (article + (article.endsWith("'") ? '' : ' ') + mot).toLowerCase(); return ph.filter(p => { const t = p.replace(/\u00a0/g, ' ').toLowerCase(), i = t.indexOf(g); return i >= 0 && !/[a-zà-ÿœ]/.test(t[i - 1] || ' ') && !/[a-zà-ÿœ]/.test(t[i + g.length] || ' '); }); };
  const SYLL = { croyant: 'cro-yant', payer: 'pa-yer', incroyable: 'in-cro-ya-ble', crayon: 'cra-yon', voyage: 'vo-ya-ge', ennuyeux: 'en-nu-yeux', France: 'Fran-ce' };
  function syllabes(mot, inf) {
    if (/[ '-]/.test(mot)) return [];
    const t = SYLL[mot] || inf?.syll; if (!t || t.replace(/-/g, '').length !== mot.length) return [];
    let i = 0; return t.split('-').map(p => mot.slice(i, i += p.length)).filter(Boolean);
  }
  return { charger, expliquer, fiche, get taille() { return Object.keys(livre).length; } };
})();

const Moteur = (() => {
  const DELAIS = [0, 1, 3, 7, 14, 30];
  const CATS = { nom: 'Noms', verbe: 'Verbes', adjectif: 'Adjectifs', invariable: 'Mots invariables' };
  const profil = () => Donnees.un('divers', 'profil') || { id: 'profil', pseudo: 'Agent Lune', xp: 0, badges: {}, indices: 0, compteurs: {} };
  const REGLAGES = { id: 'reglages', voix: '', sons: true, musique: true, rythme: 'tout', vitesse: .85, duree: 8, code: '' };
  const reglages = () => ({ ...REGLAGES, ...Donnees.un('divers', 'reglages') });

  /* ---- mots et dictées ---- */
  const cle = m => /^[A-ZÀ-ÝŒ]/.test(m) ? m : m.toLowerCase();
  function motPour(entree, deja) {
    const k = cle(entree.formes[0].mot); let m = Donnees.tous('mots').find(x => x.cle === k) || deja.find(x => x.cle === k);
    if (!m) { m = { id: Donnees.id(), cle: k, cat: entree.cat, boite: 0, prochaine: null, vus: 0, justes: 0, rates: 0, erreurs: {}, indice: null, maitriseLe: null, dernier: null }; deja.push(m); }
    return m;
  }
  /** Enregistre une dictée validée. Un mot déjà connu garde sa progression. */
  async function enregistrerDictee({ id, numero, theme, dateControle, ancienne, entrees }) {
    const neufs = [], avant = id && Donnees.un('dictees', id);
    const d = { ...(avant || { creeLe: Jour.de(), type: 'mots', faite: null }), id: id || Donnees.id(), numero: String(numero || '').trim(), theme: String(theme || '').trim(), dateControle: dateControle || null, ancienne: !!ancienne };
    const vus = new Set(); d.entrees = [];
    for (const e of entrees) { const m = motPour(e, neufs); if (vus.has(m.id)) continue; vus.add(m.id); d.entrees.push({ id: e.id || Donnees.id(), motId: m.id, cat: e.cat, formes: e.formes.map(f => ({ article: f.article, mot: f.mot })) }); }
    const aGarder = new Set(neufs);
    if (ancienne) for (const e of d.entrees) { const m = neufs.find(x => x.id === e.motId) || mot(e.motId); if (m && m.boite === 0) { m.boite = 1; m.prochaine = Jour.de(); m.deja = true; aGarder.add(m); } }
    if (aGarder.size) await Donnees.garder('mots', ...aGarder);
    await Donnees.garder('dictees', d); return d;
  }
  const dictees = () => Donnees.tous('dictees').sort((a, b) => (+a.numero || 0) - (+b.numero || 0) || a.creeLe.localeCompare(b.creeLe));
  const mot = i => Donnees.un('mots', i);
  const statut = m => !m || m.boite === 0 ? 'nouveau' : m.boite === 1 ? 'encours' : m.boite === 2 ? 'presque' : 'maitrise';
  const STATUTS = { nouveau: 'Nouveau', encours: 'En cours', presque: 'Presque acquis', maitrise: 'Maîtrisé' };
  /** Entrée la plus récente qui contient ce mot (pour l'article et les formes). */
  const entreeDe = motId => { for (const d of dictees().reverse()) { const e = d.entrees.find(e => e.motId === motId); if (e) return e; } return null; };
  const cartes = entrees => entrees.flatMap(e => e.formes.map((f, i) => ({ motId: e.motId, cat: e.cat, i, sur: e.formes.length, article: f.article, mot: f.mot })));

  /* ---- répétition espacée ---- */
  async function noter(motId, juste, { type = null, test = false, revision = false } = {}) {
    const m = mot(motId); if (!m) return {}; const j = Jour.de(), avant = statut(m), r = {};
    m.vus++; m.dernier = j; m.deja = false;
    if (juste) {
      m.justes++;
      if (test && m.boite === 0) { m.boite = 2; m.prochaine = Jour.plus(DELAIS[2]); }
      else if (m.boite === 0 || !m.prochaine || m.prochaine <= j) { m.boite = Math.min(5, m.boite + 1); m.prochaine = Jour.plus(DELAIS[m.boite]); }
      if (m.rates >= 2 && !m.dompte) { m.dompte = j; r.dompte = true; }
      if (statut(m) === 'maitrise' && !m.maitriseLe) {
        m.maitriseLe = j; const p = profil(); m.indice = p.indices; p.indices++; r.indice = m.indice; await Donnees.garder('divers', p);
      }
    } else if (!(test && m.boite === 0)) {
      m.rates++; if (type) m.erreurs[type] = (m.erreurs[type] || 0) + 1;
      if (m.dompte) m.dompte = null;
      m.boite = Math.max(1, m.boite - 2); m.prochaine = Jour.plus(1);
    }
    await Donnees.garder('mots', m);
    if (juste) { if (revision) await compter('revisions'); if (r.dompte) await compter('domptes'); }
    r.change = statut(m) !== avant ? statut(m) : null; return r;
  }
  const fragilite = m => m.rates * 2 - m.justes - m.boite * 1.5 + (m.prochaine && m.prochaine <= Jour.de() ? 3 : 0);
  const dus = () => Donnees.tous('mots').filter(m => m.boite > 0 && m.prochaine && m.prochaine <= Jour.de() && entreeDe(m.id)).sort((a, b) => fragilite(b) - fragilite(a) || a.prochaine.localeCompare(b.prochaine));
  function mystere(n) {
    const t = Donnees.tous('mots').filter(m => m.boite > 0 && entreeDe(m.id)).map(m => ({ m, s: fragilite(m) + Math.random() * 4 })).sort((a, b) => b.s - a.s).slice(0, n).map(x => entreeDe(x.m.id));
    return melanger(t);
  }
  const melanger = t => { t = [...t]; for (let i = t.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [t[i], t[j]] = [t[j], t[i]]; } return t; };

  /* ---- planning ---- */
  function courante() {
    const j = Jour.de(), t = dictees().filter(d => !d.ancienne);
    const avenir = t.filter(d => d.dateControle && d.dateControle >= j).sort((a, b) => a.dateControle.localeCompare(b.dateControle));
    return avenir[0] || t.filter(d => d.entrees.some(e => statut(mot(e.motId)) === 'nouveau')).at(-1) || t.at(-1) || null;
  }
  const taille = () => reglages().duree <= 6 ? 4 : 5;
  const racine = m => { const b = [...m.toLowerCase()].map(Lexique.base).join(''); return b.slice(0, 4); };
  function lies(a, b) {
    const x = a.formes[0].mot, y = b.formes[0].mot;
    if (racine(x) === racine(y) && x.length > 4 && y.length > 4) return true;
    const fx = Biblio.fiche(x)?.f || [], fy = Biblio.fiche(y)?.f || [];
    if (fx.includes(y) || fy.includes(x)) return true;
    return /ç/.test(x) && /ç/.test(y);
  }
  /** Groupes de mots à apprendre, en rapprochant ceux qui s'éclairent. */
  function groupes(d, n = taille()) {
    let reste = d.entrees.filter(e => statut(mot(e.motId)) === 'nouveau'); const g = [];
    while (reste.length) {
      const p = [reste.shift()];
      for (let i = 0; i < p.length && p.length < n; i++) for (const e of [...reste]) if (p.length < n && lies(p[i], e)) { p.push(e); reste = reste.filter(x => x !== e); }
      while (p.length < n && reste.length) { const k = reste.findIndex(e => !reste.some(f => f !== e && lies(e, f))); p.push(...reste.splice(k < 0 ? 0 : k, 1)); }
      g.push(p);
    }
    if (g.length > 1 && g.at(-1).length < 2 && n > 4) g.at(-2).push(...g.pop());
    return g;
  }
  function programme() {
    const d = courante(), j = Jour.de(), g = d ? groupes(d) : [], faits = Donnees.tous('journal').filter(s => s.jour === j);
    let aujourdhui = 0, jours = null;
    if (g.length) {
      jours = d.dateControle ? Math.max(1, Jour.ecart(j, d.dateControle)) : null;
      const appris = faits.filter(s => s.type === 'apprendre' && !s.tout).length;
      const parJour = jours ? Math.ceil((g.length + appris) / jours) : 2;
      aujourdhui = Math.max(0, Math.min(g.length, parJour - appris));
    }
    return { dictee: d, groupes: g, aujourdhui, jours, dus: dus(), objectif: faits.some(s => !['decouverte', 'arcade'].includes(s.type)), faits };
  }

  /* ---- analyse d'une réponse, sans IA ---- */
  const sansAccent = t => t.replace(/œ/g, 'oe').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const normal = t => t.replace(/[’`´]/g, "'").replace(/\s+/g, ' ').replace(/' /g, "'").trim();
  function aligner(a, b) {
    const n = a.length, m = b.length, D = Array.from({ length: n + 1 }, (_, i) => { const l = new Float32Array(m + 1); l[0] = i; return l; });
    for (let j = 0; j <= m; j++) D[0][j] = j;
    const c = (x, y) => x === y ? 0 : sansAccent(x.toLowerCase()) === sansAccent(y.toLowerCase()) ? .5 : 1.1;
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + c(a[i - 1], b[j - 1]));
    const ok = Array(n).fill(false), trop = []; let i = n, j = m;
    while (i || j) {
      if (i && j && Math.abs(D[i][j] - D[i - 1][j - 1] - c(a[i - 1], b[j - 1])) < 1e-4) { ok[i - 1] = a[i - 1] === b[j - 1]; i--; j--; }
      else if (i && Math.abs(D[i][j] - D[i - 1][j] - 1) < 1e-4) i--; else { trop.push(i); j--; }
    }
    return { ok, trop };
  }
  const muettes = (m, cat) => { const e = Lexique.info(m, cat), s = new Set(), f = m.at(-1), d = { t: 't', d: 'd', s: 'sz', x: 'sz', p: 'p', g: 'g', z: 'z', c: 'k', l: 'l', r: 'R' }[f]; if (e?.phon && ((d && !d.includes(e.phon.at(-1))) || (f === 'e' && !/[°2]$/.test(e.phon)))) s.add(m.length - 1); [...m].forEach((c, i) => { if (c === 'h' && !/[cps]/.test(m[i - 1] || '')) s.add(i); }); return s; };
  function analyserMot(attendu, saisi, cat) {
    const a = normal(attendu), b = normal(saisi);
    if (a === b) return { juste: true, ok: Array(a.length).fill(true), bonnes: a.length, total: a.length };
    const { ok, trop } = aligner(a, b), bonnes = ok.filter(Boolean).length, faux = ok.flatMap((v, i) => v ? [] : [i]);
    const r = { juste: false, saisi: b, ok, trop, bonnes, total: a.length, faux }, al = a.toLowerCase(), bl = b.toLowerCase();
    const ia = Lexique.infos(al), ib = Lexique.infos(bl), mu = muettes(al, cat);
    if (!b) r.type = 'vide';
    else if (al === bl) r.type = 'majuscule';
    else if (Lexique.memeMot(al, bl)) r.type = 'fiche';
    else if (sansAccent(al) === sansAccent(bl) && !ib.some(x => ia.some(y => y.phon === x.phon && y.lemme !== x.lemme))) r.type = 'accent';
    else if (ib.length && ib.some(x => ia.some(y => y.lemme === x.lemme && (y.nombre !== x.nombre || y.genre !== x.genre || x.mot !== y.mot)))) r.type = 'accord';
    else if (ib.some(x => x.freq >= 5 && ia.some(y => x.phon.replace(/E/g, 'e') === y.phon.replace(/E/g, 'e')))) r.type = 'homophone';
    else if (al.replace(/(.)\1/g, '$1') === bl.replace(/(.)\1/g, '$1')) r.type = 'double';
    else if (faux.length && faux.every(i => mu.has(i)) && !trop.length) r.type = 'muette';
    else if (!faux.length) r.type = 'entrop';
    else r.type = bonnes < a.length / 2 ? 'loin' : 'son';
    return r;
  }
  const ART = ['un', 'une', 'le', 'la', 'les', 'des', 'se', 'du'];
  /** Sépare l'article et le mot écrits par l'enfant, puis les analyse chacun de leur côté. */
  function analyserReponse(carte, saisie) {
    let t = normal(saisie), art = '';
    if (carte.article) {
      const m = /^(l|s)'(.*)$/i.exec(t);
      if (m) { art = m[1].toLowerCase() + "'"; t = m[2].trim(); }
      else { const i = t.indexOf(' '), p = (i > 0 ? t.slice(0, i) : t).toLowerCase(); if (ART.includes(p) && i > 0 && !carte.mot.toLowerCase().startsWith(p + ' ')) { art = p; t = t.slice(i + 1).trim(); }
        else if (i > 0 && p.length <= 3) { art = p; t = t.slice(i + 1).trim(); }
        else if (carte.article.endsWith("'") && new RegExp('^' + carte.article[0], 'i').test(t) && t.slice(1).toLowerCase() === carte.mot.toLowerCase()) { art = carte.article[0]; t = t.slice(1); } }
    }
    const mot = analyserMot(carte.mot, t, carte.cat), articleJuste = !carte.article || art === carte.article;
    // le déterminant est un simple rappel : il ne compte jamais comme une erreur
    return { saisie, mot, article: { juste: articleJuste, attendu: carte.article, ecrit: art, autre: !!art && !articleJuste }, juste: mot.juste };
  }
  const TYPES = { accent: 'Accents et cédilles', double: 'Lettres doubles', muette: 'Lettres muettes', accord: 'Accords et formes', homophone: 'Mots qui se prononcent pareil', son: 'Écriture des sons', entrop: 'Lettre en trop', majuscule: 'Majuscules', fiche: 'Autre orthographe admise', article: 'Articles', loin: 'Mot à réapprendre', vide: 'Pas écrit' };
  const faux = (a, m, x) => (a.faux || []).some(i => m[i] === x);
  function conseil(a, carte) {
    const m = carte.mot, l = (a.faux || []).map(i => m[i]), g = t => `«\u00a0${t}\u00a0»`;
    switch (a.type) {
      case 'majuscule': return /^[A-Z]/.test(m) ? "Toutes les lettres sont bonnes ! Il manque juste la majuscule : c'est un nom d'habitant ou un nom propre." : "Toutes les lettres sont bonnes ! Ici, il n'y a pas besoin de majuscule.";
      case 'fiche': return "Tu connais une autre façon d'écrire ce mot, et elle existe vraiment ! Mais ta fiche l'écrit comme ceci : c'est elle qui compte.";
      case 'accent': if (l.length === 1 && l[0] === 'ç') return "Les lettres sont là. Il manque juste la cédille sous le c."; if (faux(a, m, 'c') && a.saisi?.includes('ç')) return "Les lettres sont là. Ici, le c n'a pas besoin de cédille."; return l.length ? `Les lettres sont là. C'est l'accent qu'il faut revoir, sur ${l.map(g).join(' et ')}.` : "Les lettres sont là. C'est l'accent qu'il faut revoir.";
      case 'double': return (a.trop?.length && !a.faux.length) ? "Tu as doublé une lettre qui est toute seule dans ce mot." : `Tu as trouvé le bon son. Il y a une lettre double : ${g((l[0] || '') + (l[0] || ''))}.`;
      case 'muette': return `Tu as écrit tout ce qui s'entend. Il manque la lettre muette : ${l.map(g).join(' et ')}.`;
      case 'accord': return "C'est le bon mot, mais pas la bonne forme. Regarde bien la fin : masculin ou féminin, singulier ou pluriel, verbe ou non ?";
      case 'homophone': return `Le mot que tu as écrit existe, et il se prononce pareil ! Mais ici, le sens est différent.`;
      case 'entrop': return "Toutes les lettres du mot sont là. Il y en a juste une de trop.";
      case 'vide': return "Tu n'as rien écrit : pas de souci, on le découvre ensemble.";
      case 'papier': return 'Compare chaque lettre avec celles de ton cahier. Laquelle était différente ?';
      case 'loin': return "Celui-ci mérite qu'on le regarde de près. On y va lettre par lettre.";
      default: return `Tu y es presque. Un son s'écrit autrement ici : regarde ${l.length ? 'les lettres surlignées' : 'bien le mot'}.`;
    }
  }

  /* ---- récompenses ---- */
  const RANGS = ['Stagiaire', 'Apprentie détective', 'Enquêtrice', 'Enquêtrice de nuit', 'Inspectrice', 'Inspectrice en chef', 'Détective', 'Grande détective', 'Cheffe de l\'agence', 'Légende de Minuit'];
  const seuil = n => 60 * n * (n + 1) / 2 * 1.5;    // expérience totale pour atteindre le niveau n
  function niveau(xp = profil().xp) { let n = 0; while (xp >= seuil(n + 1)) n++; return { n: n + 1, rang: RANGS[Math.min(RANGS.length - 1, n >> 1)], part: (xp - seuil(n)) / (seuil(n + 1) - seuil(n)), manque: Math.ceil(seuil(n + 1) - xp) }; }
  async function gagner(xp) { const p = profil(), a = niveau(p.xp).n; p.xp += xp; await Donnees.garder('divers', p); return niveau(p.xp).n > a; }
  async function compter(quoi, n = 1) { const p = profil(); p.compteurs ??= {}; p.compteurs[quoi] = (p.compteurs[quoi] || 0) + n; await Donnees.garder('divers', p); }
  const BADGES = [
    { id: 'premier', nom: 'Première piste', but: 'Terminer une première mission', ok: () => Donnees.tous('journal').length >= 1 },
    { id: 'tenace', nom: 'Tenace', but: 'Réussir un mot raté au moins deux fois', ok: c => (c.domptes || 0) >= 1 },
    { id: 'tenace5', nom: 'Jamais je ne lâche', but: 'Réussir 5 mots difficiles', ok: c => (c.domptes || 0) >= 5 },
    { id: 'retour', nom: 'Retour sur les lieux', but: 'Réviser 10 anciens mots', ok: c => (c.revisions || 0) >= 10 },
    { id: 'retour50', nom: 'Mémoire d\'éléphant', but: 'Réviser 50 anciens mots', ok: c => (c.revisions || 0) >= 50 },
    { id: 'gomme', nom: 'Coup de gomme', but: 'Réécrire 10 mots après une erreur', ok: c => (c.reecrits || 0) >= 10 },
    { id: 'papier', nom: 'Encre bleue', but: 'Faire une dictée sur papier', ok: c => (c.papier || 0) >= 1 },
    { id: 'entiere', nom: 'Dossier complet', but: 'Aller au bout d\'une dictée entière', ok: c => (c.entieres || 0) >= 1 },
    { id: 'mystere', nom: 'Affaire non classée', but: 'Résoudre une dictée mystère', ok: c => (c.mysteres || 0) >= 1 },
    { id: 'affaire1', nom: 'Premier coup de filet', but: 'Résoudre une affaire de la nuit', ok: (c, p) => (p.affaires || 0) >= 1 },
    { id: 'affaire10', nom: 'Terreur des voleurs', but: 'Résoudre 10 affaires', ok: (c, p) => (p.affaires || 0) >= 10 },
    { id: 'chic', nom: 'Chat très chic', but: 'Acheter 3 articles pour Virgule', ok: (c, p) => Object.keys(p.achats || {}).length >= 3 },
    { id: 'm10', nom: 'Carnet entamé', but: 'Trouver 10 indices', ok: (c, p) => p.indices >= 10 },
    { id: 'm40', nom: 'Carnet bien rempli', but: 'Trouver 40 indices', ok: (c, p) => p.indices >= 40 },
    { id: 'm100', nom: 'Salle des archives', but: 'Trouver 100 indices', ok: (c, p) => p.indices >= 100 }
  ];
  async function verifierBadges() { const p = profil(), n = BADGES.filter(b => !p.badges[b.id] && b.ok(p.compteurs || {}, p)); if (n.length) { for (const b of n) p.badges[b.id] = Jour.de(); await Donnees.garder('divers', p); } return n; }
  const journal = s => Donnees.garder('journal', { id: Donnees.id(), jour: Jour.de(), quand: Date.now(), ...s });

  return { CATS, STATUTS, TYPES, BADGES, REGLAGES, profil, reglages, cle, enregistrerDictee, dictees, mot, statut, entreeDe, cartes, noter, dus, mystere, melanger, courante, groupes, programme, taille, analyserMot, analyserReponse, conseil, niveau, gagner, compter, verifierBadges, journal };
})();
