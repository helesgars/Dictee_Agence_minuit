/* SEUL module qui touche au stockage. Pour ajouter un jour une synchronisation, tout se passe ici :
   chaque élément porte un identifiant unique (id) et une date de modification (modifie). */
const Donnees = (() => {
  const BASE = 'agence-minuit', VERSION_BASE = 1, FORMAT = 1;
  const TABLES = ['dictees', 'mots', 'perso', 'journal', 'divers'];
  let db = null, memoireSeule = false;
  const mem = Object.fromEntries(TABLES.map(t => [t, new Map()]));
  const id = () => (crypto.randomUUID ? crypto.randomUUID() : [...crypto.getRandomValues(new Uint8Array(16))].map(x => x.toString(16).padStart(2, '0')).join(''));

  function ouvrir() {
    return new Promise((ok, non) => {
      let r; try { r = indexedDB.open(BASE, VERSION_BASE); } catch (e) { return non(e); }
      r.onupgradeneeded = () => { for (const t of TABLES) if (!r.result.objectStoreNames.contains(t)) r.result.createObjectStore(t, { keyPath: 'id' }); };
      r.onsuccess = () => { r.result.onversionchange = () => r.result.close(); ok(r.result); };
      r.onerror = () => non(r.error); r.onblocked = () => non(new Error('Base occupée par un autre onglet'));
    });
  }
  async function demarrer() {
    try {
      db = await ouvrir();
      for (const t of TABLES) for (const o of await new Promise((ok, non) => { const r = db.transaction(t).objectStore(t).getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => non(r.error); })) mem[t].set(o.id, o);
    } catch (e) { console.warn('Stockage indisponible', e); memoireSeule = true; db = null; }
  }
  /** Enregistre un ou plusieurs éléments en une seule opération. */
  function garder(table, ...objets) {
    const t = Date.now();
    for (const o of objets) { o.modifie = t; mem[table].set(o.id, o); }
    return ecrire([[table, objets]]);
  }
  function ecrire(lots, vider = false) {
    if (!db) return Promise.resolve();
    return new Promise((ok, non) => {
      const x = db.transaction(TABLES, 'readwrite');
      if (vider) for (const t of TABLES) x.objectStore(t).clear();
      for (const [t, os] of lots) for (const o of os) x.objectStore(t).put(o);
      x.oncomplete = () => ok(); x.onerror = x.onabort = () => non(x.error);
    });
  }
  function oublier(table, cle) {
    mem[table].delete(cle); if (!db) return Promise.resolve();
    return new Promise((ok, non) => { const x = db.transaction(table, 'readwrite'); x.objectStore(table).delete(cle); x.oncomplete = () => ok(); x.onerror = () => non(x.error); });
  }
  const tous = t => [...mem[t].values()], un = (t, i) => mem[t].get(i);

  /* ---- sauvegarde dans un fichier ---- */
  const PRIVES = new Set(['brouillonFiche', 'brouillonDictee', 'affaire', 'lectures']);
  function exporter() {
    const contenu = {}; for (const t of TABLES) contenu[t] = tous(t).filter(o => !(t === 'divers' && PRIVES.has(o.id)));
    return { format: BASE, version: FORMAT, jeu: self.VERSION, date: new Date().toISOString(), contenu };
  }
  const MIGRATIONS = {
    // version 0 (essais) -> 1 : ajout de la date de modification
    0: s => { for (const t of TABLES) for (const o of s.contenu[t] || []) o.modifie ??= Date.parse(s.date) || 0; s.version = 1; return s; }
  };
  /** Vérifie et met à niveau un fichier. Lève une erreur claire s'il ne convient pas. */
  function lireFichier(texte) {
    let s; try { s = JSON.parse(texte); } catch { throw new Error("Ce fichier n'est pas une sauvegarde lisible."); }
    if (!s || s.format !== BASE || !s.contenu) throw new Error("Ce fichier n'est pas une sauvegarde de L'Agence Minuit.");
    s.version ??= 0;
    if (s.version > FORMAT) throw new Error('Cette sauvegarde vient d\'une version plus récente du jeu. Mets d\'abord le jeu à jour.');
    while (s.version < FORMAT) s = MIGRATIONS[s.version](s);
    for (const t of TABLES) { if (!Array.isArray(s.contenu[t])) s.contenu[t] = []; s.contenu[t] = s.contenu[t].filter(o => o && typeof o.id === 'string'); }
    for (const d of s.contenu.dictees) if (!Array.isArray(d.entrees)) throw new Error('Sauvegarde abîmée : une dictée est illisible.');
    return s;
  }
  const resume = s => ({ date: s.date, jeu: s.jeu, dictees: s.contenu.dictees.length, mots: s.contenu.mots.length, maitrises: s.contenu.mots.filter(m => m.maitriseLe).length, corrections: s.contenu.perso.length });

  async function remplacer(s) {
    const c = structuredClone(s.contenu); await ecrire(TABLES.map(t => [t, c[t]]), true);
    for (const t of TABLES) { mem[t].clear(); for (const o of c[t]) mem[t].set(o.id, o); }
  }
  /** Fusion : rien n'est effacé, la version la plus récente de chaque élément est gardée. */
  async function fusionner(s) {
    const c = structuredClone(s.contenu), renvoi = new Map(), parCle = new Map(tous('mots').map(m => [m.cle, m]));
    for (const m of c.mots) {
      const ici = parCle.get(m.cle);
      if (!ici) { mem.mots.set(m.id, m); parCle.set(m.cle, m); continue; }
      renvoi.set(m.id, ici.id);
      if ((m.modifie || 0) > (ici.modifie || 0)) mem.mots.set(ici.id, { ...m, id: ici.id });
    }
    for (const t of ['dictees', 'perso', 'journal']) for (const o of c[t]) {
      if (t === 'dictees') for (const e of o.entrees) e.motId = renvoi.get(e.motId) || e.motId;
      const ici = mem[t].get(o.id); if (!ici || (o.modifie || 0) > (ici.modifie || 0)) mem[t].set(o.id, o);
    }
    for (const o of c.divers) {
      const ici = mem.divers.get(o.id);
      if (!ici) mem.divers.set(o.id, o);
      else if (o.id === 'profil') {
        const r = (o.modifie || 0) > (ici.modifie || 0) ? o : ici, a = r === o ? ici : o;
        mem.divers.set('profil', { ...r, xp: Math.max(o.xp || 0, ici.xp || 0), badges: { ...a.badges, ...r.badges }, affaires: Math.max(o.affaires || 0, ici.affaires || 0), pieces: Math.max(o.pieces || 0, ici.pieces || 0), objets: { ...a.objets, ...r.objets }, achats: { ...a.achats, ...r.achats }, indices: Math.max(o.indices || 0, ici.indices || 0), repaire: r.repaire || a.repaire, joues: { ...a.joues, ...r.joues }, etoiles: Object.fromEntries([...new Set([...Object.keys(a.etoiles || {}), ...Object.keys(r.etoiles || {})])].map(k => [k, Math.max(a.etoiles?.[k] || 0, r.etoiles?.[k] || 0)])) });
      } else if ((o.modifie || 0) > (ici.modifie || 0)) mem.divers.set(o.id, o);
    }
    await ecrire(TABLES.map(t => [t, tous(t)]), true);
  }
  async function persistance(demander) {
    try {
      if (!navigator.storage?.persisted) return 'inconnu';
      if (await navigator.storage.persisted()) return 'accorde';
      if (demander && await navigator.storage.persist()) return 'accorde';
      return 'refuse';
    } catch { return 'inconnu'; }
  }
  return { demarrer, id, garder, oublier, tous, un, exporter, lireFichier, resume, remplacer, fusionner, persistance, get memoireSeule() { return memoireSeule; } };
})();
