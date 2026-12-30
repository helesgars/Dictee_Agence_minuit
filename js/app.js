/* Démarrage et mode hors ligne. */
const HorsLigne = (() => {
  let etat = 'attente', memoire = false; const TX = { voix: 'Le jeu est installé. Téléchargement de la voix en cours, garde Internet…', attente: 'Préparation du mode hors ligne…', pret: 'Prêt : le jeu fonctionne entièrement sans Internet, photo comprise.', non: 'Ici, le jeu ne peut pas s\'installer hors ligne : cette page est un aperçu ou n\'est pas en HTTPS.', erreur: 'Le téléchargement pour le mode hors ligne n\'est pas terminé. Garde Internet et rouvre le jeu.' };
  function maj(e) { etat = e; const x = document.getElementById('hl'); if (x) x.textContent = texte(); }
  const texte = () => TX[etat] + (etat === 'non' && memoire ? ' Tout est cependant chargé en mémoire : tu peux couper le Wi-Fi maintenant et tout essayer, sans recharger la page.' : '');
  /** La voix a son propre cache : une mise à jour du jeu ne la retélécharge pas. */
  async function voix() {
    const nom = 'agence-minuit-voix-' + Enregistrements.version, c = await caches.open(nom);
    for (const u of Enregistrements.paquets) if (!await c.match(u)) { const r = await fetch(u); if (!r.ok) throw new Error('voix'); await c.put(u, r); }
    for (const k of await caches.keys()) if (k.startsWith('agence-minuit-voix-') && k !== nom) await caches.delete(k);
  }
  async function demarrer() {
    if (window.APERCU || !('serviceWorker' in navigator) || !isSecureContext) { maj('non'); try { await Promise.all([Lexique.tout(), OCR.pret(), Enregistrements.tout()]); memoire = true; } catch (e) { console.warn(e); } return maj('non'); }
    try {
      const avant = !!navigator.serviceWorker.controller, r = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
      const nouvelle = w => { if (!w) return; const b = document.createElement('div'); b.className = 'bandeau'; b.innerHTML = '<span>Une nouvelle version du jeu est prête.</span><button class="b petit">Mettre à jour</button>'; b.querySelector('button').onclick = () => { b.remove(); w.postMessage('activer'); }; document.body.append(b); };
      if (r.waiting && avant) nouvelle(r.waiting);
      r.addEventListener('updatefound', () => { const w = r.installing; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) nouvelle(w); if (w.state === 'redundant' && etat !== 'pret') maj('erreur'); }); });
      if (avant) navigator.serviceWorker.addEventListener('controllerchange', () => location.reload());
      navigator.serviceWorker.ready.then(async r => { maj('voix'); try { await voix(); maj('pret'); } catch (e) { console.warn(e); maj('erreur'); } });
    } catch (e) { console.warn(e); maj('erreur'); }
  }
  return { demarrer, texte };
})();
(async () => {
  try {
    await Donnees.demarrer(); await Promise.all([Biblio.charger(), Enregistrements.charger()]);
    // 0.2.0 : la voix naturelle du jeu devient le choix par défaut, une seule fois
    { const r = Donnees.un('divers', 'reglages'); if (r && !r.voix2) await Donnees.garder('divers', { ...r, voix: '', voix2: true }); }
    // 0.2.0 : les anciennes erreurs de déterminant ne comptent plus
    { const l = Donnees.tous('mots').filter(m => m.erreurs?.article); for (const m of l) { m.rates = Math.max(0, m.rates - m.erreurs.article); m.justes += m.erreurs.article; delete m.erreurs.article; } if (l.length) await Donnees.garder('mots', ...l); }
    if (!Donnees.un('divers', 'graines')) {           // premières dictées, une seule fois
      const g = await (await fetch('data/dictees.json')).json();
      if (!Donnees.tous('dictees').length) for (const d of g) await Moteur.enregistrerDictee({ ...d, entrees: d.entrees.map(([cat, t]) => Fiche.entree(t, cat)) });
      await Donnees.garder('divers', { id: 'graines', version: 1 });
    }
    await Lexique.preparer(Moteur.dictees().flatMap(d => d.entrees.flatMap(e => e.formes.map(f => f.mot))));
    Jeu.accueil(); Donnees.persistance(true);
    Enregistrements.preparer(Moteur.dictees().flatMap(d => Moteur.cartes(d.entrees)).map(Jeu.dit));
    setTimeout(async () => { await HorsLigne.demarrer(); Lexique.tout().catch(() => {}); }, 1200);
  } catch (e) {
    console.error(e); document.getElementById('app').innerHTML = '<div class="voile"><div class="boite"><h2>Le jeu n\'a pas pu démarrer</h2><p>Vérifie la connexion Internet pour ce premier chargement, puis réessaie. La progression enregistrée n\'est pas touchée.</p><button class="b p" onclick="location.reload()">Réessayer</button></div></div>';
  }
})();
