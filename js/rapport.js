/* Rapport de lecture : décrit ce que l'OCR a lu et ce que le parent a corrigé, pour pouvoir améliorer le jeu.
   Rien ne part tout seul : le parent copie le texte et enregistre la photo lui-même, s'il le souhaite. */
const Rapport = (() => {
  const MAX = 5; let photo = null;                    // la photo reste en mémoire vive, jamais dans la base
  const liste = () => Donnees.un('divers', 'lectures')?.liste || [];
  const lecture = id => liste().find(l => l.id === id) || null;
  async function garder(l) { await Donnees.garder('divers', { id: 'lectures', liste: [l, ...liste().filter(x => x.id !== l.id)].slice(0, MAX) }); return l; }
  const r3 = n => Math.round(n * 1000) / 1000;
  function creer(ph) {
    const n = navigator; return { id: Donnees.id(), date: new Date().toISOString(), jeu: self.VERSION, appareil: n.userAgent, coeurs: n.hardwareConcurrency || null, memoire: n.deviceMemory || null, ecran: `${innerWidth}x${innerHeight}@${devicePixelRatio}`,
      photo: { origine: ph.taille, travail: [ph.c.width, ph.c.height], sensTrouve: ph.sens ?? null, tournee: ph.manuel || 0, coins: (ph.q || []).map(p => [r3(p.x / ph.c.width), r3(p.y / ph.c.height)]) } };
  }
  /** Appelé après la lecture (r) ou l'échec (erreur). */
  async function lue(ph, r, entrees, ms, erreur) {
    photo = { c: ph.c, id: null }; const l = creer(ph); photo.id = l.id; l.ms = ms.map(Math.round);
    if (erreur) l.erreur = String(erreur.message || erreur);
    if (r) { l.colonne = r3(r.structure.sep); l.bandes = r.structure.bandes.map(b => b.map(r3)); l.lignes = r.lignes.map(x => ({ t: x.texte, y: r3(x.y), c: Math.round(x.confiance), k: x.cat, f: x.mots.filter(m => m.c < 75).map(m => `${m.t}:${Math.round(m.c)}`) })); l.lu = entrees.map(e => [e.cat, e.texte, e.faible ? 1 : 0]); }
    await garder(l); return l.id;
  }
  /** Compare ce qui a été lu avec ce que le parent a validé. lignes : { lu, luCat, texte, cat } */
  function comparer(l, lignes) {
    const restent = lignes.map(x => x.lu).filter(Boolean), sup = []; for (const [, t] of l.lu || []) { const i = restent.indexOf(t); if (i < 0) sup.push(t); else restent.splice(i, 1); }
    return { corriges: lignes.filter(x => x.lu && x.texte && x.lu !== x.texte).map(x => [x.lu, x.texte]), categories: lignes.filter(x => x.lu && x.luCat !== x.cat).map(x => [x.texte, x.luCat, x.cat]), ajoutes: lignes.filter(x => !x.lu && x.texte).map(x => [x.cat, x.texte]), supprimes: [...sup, ...lignes.filter(x => x.lu && !x.texte).map(x => x.lu)] };
  }
  const nombre = d => d.corriges.length + d.categories.length + d.ajoutes.length + d.supprimes.length;
  async function conclure(id, lignes) { const l = lecture(id); if (!l) return null; l.ecarts = comparer(l, lignes); l.valides = lignes.filter(x => x.texte).length; await garder(l); return l; }
  const COURT = { nom: 'N', verbe: 'V', adjectif: 'A', invariable: 'I' };
  function texte(l, mot = '') {
    const d = l.ecarts, p = l.photo, L = ['=== RAPPORT DE LECTURE, AGENCE MINUIT ===', `version ${l.jeu} | ${l.date}`, `appareil ${l.appareil} | ${l.coeurs} cœurs, ${l.memoire ?? '?'} Go | ${l.ecran}`,
      `photo ${p.origine?.join('x') || '?'} -> ${p.travail.join('x')} | sens trouvé ${p.sensTrouve} | tournée à la main ${p.tournee} fois`, `coins ${JSON.stringify(p.coins)}`, `durées (ms) sens, lecture : ${l.ms?.join(', ')}`];
    if (mot.trim()) L.push(`remarque : ${mot.trim()}`); if (l.erreur) L.push(`ERREUR : ${l.erreur}`);
    if (l.lignes) L.push(`colonne grise ${l.colonne} | bandes ${JSON.stringify(l.bandes)}`, '--- lignes lues (y, confiance, catégorie)', ...l.lignes.map(x => `${x.y} ${x.c} ${COURT[x.k] || '-'} | ${x.t}${x.f.length ? `   [faibles ${x.f.join(' ')}]` : ''}`), `--- mots compris (${l.lu.length})`, l.lu.map(([c, t, f]) => `${COURT[c]}:${t}${f ? '?' : ''}`).join(' ; '));
    if (d) L.push(`--- corrections du parent (${nombre(d)}), ${l.valides} mots validés`, ...d.corriges.map(([a, b]) => `corrigé : ${a} => ${b}`), ...d.categories.map(([t, a, b]) => `catégorie : ${t} ${COURT[a]} => ${COURT[b]}`), ...d.ajoutes.map(([c, t]) => `oublié : ${COURT[c]}:${t}`), ...d.supprimes.map(t => `en trop : ${t}`)); else L.push('--- pas encore validé');
    L.push('=== FIN ==='); return L.join('\n');
  }
  async function copier(t) {
    try { await navigator.clipboard.writeText(t); return true; } catch { const z = document.createElement('textarea'); z.value = t; z.style.cssText = 'position:fixed;opacity:0'; document.body.append(z); z.select(); let ok = false; try { ok = document.execCommand('copy'); } catch { /* refusé */ } z.remove(); return ok; }
  }
  const aPhoto = id => !!photo && photo.id === id;
  const image = () => new Promise((ok, non) => photo.c.toBlob(b => b ? ok(b) : non(new Error('image')), 'image/jpeg', .92));
  const oublierPhoto = () => { photo = null; };
  return { lue, conclure, nombre, texte, copier, liste, lecture, aPhoto, image, oublierPhoto };
})();
