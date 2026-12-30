/* Les affaires de la nuit : un objet volé, douze suspects, des jeux d'action pour gagner les indices, une arrestation. */
const Affaires = (() => {
  const M = Moteur, D = Dessins;
  const OBJETS = ['La clé du zoo', 'La loupe du professeur Pétale', 'La lettre d\'amour du facteur', 'La boussole qui indique le gouter', 'La montre qui ralentit les lundis', 'Le masque de la cantatrice enrhumée', 'Le plan du labyrinthe municipal', 'Le gant gauche du gardien de but', 'Le parapluie qui fait pleuvoir', 'La bougie qui raconte des histoires', 'Le chapeau du maire', 'La photo de classe des pigeons', 'Les jumelles de la voisine', 'La théière qui siffle faux', 'La pièce porte-bonheur du boulanger', 'La lanterne du gardien de phare', 'La longue-vue de tante Astrid', 'Le grimoire des mille recettes de crêpes', 'Le violon du chat d\'à côté', 'Le coffret à fous rires', 'La plume qui chatouille', 'L\'empreinte du dragon', 'Le papillon de nuit apprivoisé', 'La tour du grand jeu d\'échecs'];
  const NOMS = [['Rosa Patatras', 1], ['Mila Trombone', 1], ['Zélie Crochepied', 1], ['Nina Mistral', 1], ['Lola Pirouette', 1], ['Inès Tourbillon', 1], ['Suzie Cliquetis', 1], ['Violette Zigzag', 1], ['Basile Tournevis', 0], ['Igor Chuchotis', 0], ['Oscar Vadrouille', 0], ['Hugo Babouche', 0], ['Félix Casserole', 0], ['Gaspard Ficelle', 0], ['Tino Moutarde', 0], ['Marius Pantoufle', 0]];
  const EXCUSES = ['Je voulais seulement l\'essayer !', 'Je comptais le rendre… mardi prochain.', 'C\'était pour faire une surprise à ma grand-mère !', 'Bon, d\'accord. Mais avoue que mon déguisement était réussi.', 'Sans ce chat, personne n\'aurait rien vu !', 'Je croyais que c\'était un magasin en libre-service.', 'Mes doigts ont glissé dessus. Pendant dix minutes.', 'Bien joué, détective. La prochaine fois, je courrai plus vite.'];
  const HABITS = ['#7b4a68', '#2f6f7a', '#57608f', '#7a5b34', '#3f7a5a', '#83443c'];
  const SHOP = [['beret', 'Béret d\'artiste', 'tete', 25], ['fleur', 'Fleur de nuit', 'tete', 30], ['melon', 'Chapeau melon', 'tete', 45], ['bonnet', 'Bonnet de nuit', 'tete', 50], ['haut', 'Haut-de-forme', 'tete', 80], ['casque', 'Casque de DJ', 'tete', 95], ['couronne', 'Couronne royale', 'tete', 160], ['rondes', 'Lunettes de détective', 'yeux', 40], ['monocle', 'Monocle doré', 'yeux', 60], ['etoiles', 'Lunettes de star', 'yeux', 90], ['noeud', 'Nœud papillon', 'cou', 35], ['echarpe', 'Écharpe rayée', 'cou', 55], ['cape', 'Cape de minuit', 'cou', 120], ['gris', 'Pelage gris', 'pelage', 50], ['roux', 'Pelage roux', 'pelage', 60], ['blanc', 'Pelage blanc', 'pelage', 70], ['etoile', 'Pelage ciel étoilé', 'pelage', 180],
    ['antennes', 'Antennes de martien', 'tete', 65], ['noel', 'Bonnet de fête', 'tete', 75], ['limier', 'Casquette de limier', 'tete', 110], ['pirate', 'Chapeau de pirate', 'tete', 130], ['sorciere', 'Chapeau de sorcière', 'tete', 140], ['licorne', 'Corne de licorne', 'tete', 210], ['diademe', 'Diadème de glace', 'tete', 280], ['ski', 'Masque de ski', 'yeux', 70], ['coeurs', 'Lunettes cœurs', 'yeux', 85], ['bandana', 'Bandana', 'cou', 45], ['medaille', 'Médaille d\'or', 'cou', 100], ['ailes', 'Ailes de fée', 'cou', 320], ['rose', 'Pelage barbe à papa', 'pelage', 130], ['tigre', 'Pelage tigré', 'pelage', 150], ['or', 'Pelage doré', 'pelage', 450],
    ['souris', 'Pipette la souris', 'ami', 80], ['poussin', 'Crouton le poussin', 'ami', 90], ['herisson', 'Brosse le hérisson', 'ami', 120], ['hibou', 'Hulotte le hibou', 'ami', 160], ['chauve', 'Zazou la chauve-souris', 'ami', 180], ['fantome', 'Bouh le petit fantôme', 'ami', 230], ['dragon', 'Braise le dragonneau', 'ami', 400],
    ['bleue', 'Pelote bleue', 'pelote', 30], ['menthe', 'Pelote menthe', 'pelote', 30], ['p-or', 'Pelote dorée', 'pelote', 80], ['arc', 'Pelote arc-en-ciel', 'pelote', 100], ['lune', 'Boule de lune', 'pelote', 130], ['pois', 'Parapluie à pois', 'parapluie', 40], ['pasteque', 'Parapluie pastèque', 'parapluie', 60], ['nuit', 'Parapluie de nuit', 'parapluie', 70], ['parc', 'Parapluie arc-en-ciel', 'parapluie', 90], ['bulles', 'Trainée de bulles', 'trainee', 80], ['tcoeurs', 'Trainée de cœurs', 'trainee', 100], ['tetoiles', 'Trainée d\'étoiles', 'trainee', 120], ['tarc', 'Trainée arc-en-ciel', 'trainee', 220]].sort((a, b) => a[3] - b[3]);
  // un article est rangé sous un nom unique ; certains dessins portent un nom plus court
  const DESSIN = { 'p-or': 'or', parc: 'arcenciel', tcoeurs: 'coeurs', tetoiles: 'etoiles', tarc: 'arcenciel' }, dessinDe = id => DESSIN[id] || id;
  const RAYONS = { habits: ['Vêtements', { tete: 'Sur la tête', yeux: 'Lunettes', cou: 'Autour du cou' }], pelages: ['Pelages', { pelage: 'Pelage' }], amis: ['Compagnons', { ami: 'Un ami qui suit Virgule partout' }], jeux: ['Pour les jeux', { pelote: 'Pelotes du lance-pelote', trainee: 'Trainées derrière Virgule', parapluie: 'Parapluies de la course' }] };
  let rayon = 'habits';
  const dispo = () => { const n = (M.profil().affaires || 0); return ['toits', 'ombres', ...['coffre', 'musee', 'pelote'].slice(0, n)]; };
  const OUVRE = { coffre: 1, musee: 2, pelote: 3 };             // affaires à résoudre pour ouvrir chaque jeu

  /* ---- défis du jour : trois petits buts, dont toujours un avec les mots de la dictée ---- */
  const graine = () => [...Jour.de()].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
  function defis() {
    const g = graine(), d = dispo(), jeu = d[g % d.length], appris = Donnees.tous('journal').filter(s => s.jour === Jour.de() && !['arcade', 'decouverte'].includes(s.type)).reduce((a, s) => a + (s.mots || 0), 0), p = M.profil(), n = p.defis?.jour === Jour.de() ? p.defis : { jour: Jour.de(), finis: {} };
    const L = [{ id: 'mots', t: 'Apprendre ou réviser 5 mots', but: 5, a: appris }, [{ id: 'lettres', t: 'Attraper 20 lettres', but: 20 }, { id: 'pieces', t: 'Gagner 40 pièces en jouant', but: 40 }, { id: 'serie', t: 'Réussir une série de 10 lettres', but: 10 }][g % 3], g % 4 === 3 ? { id: 'affaire', t: 'Classer une affaire', but: 1 } : { id: 'jeu-' + (n.jeu || jeu), jeu: n.jeu || jeu, t: `Faire une partie de « ${Arcade.JEUX[n.jeu || jeu].nom} »`, but: 1 }];
    return L.map(x => ({ ...x, a: Math.min(x.but, x.a ?? n[x.id] ?? 0), fini: !!n.finis[x.id] }));
  }
  /** Enregistre ce qui vient d'être joué, puis verse 15 pièces par défi terminé. Renvoie les défis tout juste réussis. */
  async function compter(faits = {}) {
    const p = M.profil(), j = Jour.de(); if (p.defis?.jour !== j) p.defis = { jour: j, finis: {} }; const n = p.defis, fixe = defis().find(x => x.jeu); if (fixe) n.jeu ??= fixe.jeu;
    for (const [k, v] of Object.entries(faits)) n[k] = k === 'serie' ? Math.max(n[k] || 0, v) : (n[k] || 0) + v; const neufs = defis().filter(x => !x.fini && x.a >= x.but);
    for (const x of neufs) { n.finis[x.id] = 1; p.pieces = (p.pieces || 0) + 15; } await Donnees.garder('divers', p); return neufs;
  }
  const annonce = l => l.length ? `Défi réussi : ${l.map(x => x.t.toLowerCase()).join(' et ')}. ${15 * l.length} pièces !` : '';
  const rangee = n => `<span class="etoiles" aria-label="${pl(n, 'étoile')} sur 3">${[1, 2, 3].map(i => `<i class="${i <= n ? 'on' : ''}">★</i>`).join('')}</span>`;

  /* ---- fabrication d'une affaire ---- */
  const TESTS = [
    ['chapeau', 'aucun', 'Un témoin raconte : « Cette personne n\'avait pas de chapeau. »'], ['chapeau', 'melon', 'On a retrouvé une photo : le voleur portait un chapeau melon tout rond.'], ['chapeau', 'beret', 'Le gardien est formel : il a vu un béret passer derrière la haie.'], ['chapeau', 'haut', 'Une ombre avec un très haut chapeau a été vue sur le mur.'],
    ['lunettes', true, 'Par terre, il y a une trace : la personne qu\'on cherche porte des lunettes.'], ['lunettes', false, 'La voisine en est sure : aucune paire de lunettes sur ce visage.'],
    ['cheveux', 'noirs', 'Virgule a trouvé un cheveu noir sur la poignée.'], ['cheveux', 'roux', 'Un cheveu roux est resté accroché à la fenêtre.'], ['cheveux', 'blonds', 'Sur le tapis, il y a un cheveu blond.'], ['cheveux', 'blancs', 'Un cheveu blanc brille sur le rebord.'],
    ['echarpe', 'rouge', 'Un fil de laine rouge est coincé dans la serrure : il vient d\'une écharpe.'], ['echarpe', 'bleue', 'Le balayeur a vu passer une écharpe bleue.'], ['echarpe', 'jaune', 'Une écharpe jaune flottait au vent, dit le pigeon. Enfin, on croit.'],
    ['moustache', true, 'Il reste une trace de moustache dans la mousse du chocolat chaud.'], ['moustache', false, 'Le barman a bien regardé : aucune moustache.']
  ];
  function suspects() {
    const h = t => t[Math.random() * t.length | 0], noms = M.melanger(NOMS), l = [], vus = new Set();
    while (l.length < 12) { const [nom, f] = noms[l.length], s = { nom, long: !!f, chapeau: h(['aucun', 'aucun', 'melon', 'beret', 'haut']), lunettes: Math.random() < .5, cheveux: h(['noirs', 'roux', 'blonds', 'blancs']), echarpe: h(['rouge', 'bleue', 'jaune']), moustache: !f && Math.random() < .6, peau: Math.random() * 5 | 0, habit: h(HABITS) }; const k = [s.chapeau, s.lunettes, s.cheveux, s.echarpe, s.moustache].join(); if (!vus.has(k)) { vus.add(k); l.push(s); } }
    return l;
  }
  function enquete() {
    for (let essai = 0; essai < 400; essai++) {
      const S = suspects(), c = Math.random() * 12 | 0; let reste = S.map((_, i) => i); const ind = [], pris = new Set();
      for (let k = 0; k < 4; k++) {
        const ok = M.melanger(TESTS.map((t, i) => i).filter(i => !pris.has(TESTS[i][0]) && S[c][TESTS[i][0]] === TESTS[i][1])).map(i => [i, reste.filter(j => S[j][TESTS[i][0]] === TESTS[i][1])]).filter(([, r]) => r.length < reste.length && (k === 3 ? r.length === 1 : r.length > 1));
        if (!ok.length) break; ok.sort((a, b) => Math.abs(a[1].length - reste.length * .55) - Math.abs(b[1].length - reste.length * .55)); ind.push(ok[0][0]); pris.add(TESTS[ok[0][0]][0]); reste = ok[0][1];
      }
      if (ind.length === 4 && reste.length === 1) return { suspects: S, coupable: c, indices: ind };
    }
    return null;
  }
  /** Mots de l'affaire : d'abord ceux de l'enquête en cours et ceux qui attendent une révision. */
  function choisirMots(n) {
    const d = M.courante(), jour = Jour.de(), e = new Map(), jouable = x => { const m = x.formes[0].mot; return m.length >= 3 && m.length <= 13; };
    const note = x => { const m = M.mot(x.motId); return (m.boite === 0 ? 1 : 2) + (m.prochaine && m.prochaine <= jour ? 2 : 0) + (m.rates > m.justes ? 1.5 : 0) + Math.random() * 2.5; };
    for (const x of d ? d.entrees : []) if (jouable(x)) e.set(x.motId, [x, note(x) + 1.5]); for (const m of M.dus()) if (!e.has(m.id)) { const x = M.entreeDe(m.id); if (jouable(x)) e.set(m.id, [x, note(x)]); }
    if (e.size < n) for (const m of Donnees.tous('mots')) if (!e.has(m.id)) { const x = M.entreeDe(m.id); if (x && jouable(x)) e.set(m.id, [x, 0]); }
    const l = [...e.values()].sort((a, b) => b[1] - a[1]).map(x => x[0]); let neufs = 0; const r = []; for (const x of l) { const nv = M.mot(x.motId).boite === 0; if (nv && neufs >= 2 && l.length > n * 2) continue; if (nv) neufs++; r.push(x.motId); if (r.length === n) break; } return M.melanger(r);
  }
  const carte = id => M.cartes([M.entreeDe(id)])[0];
  function nouvelle() {
    const p = M.profil(), q = enquete(), mots = choisirMots(4), manque = OBJETS.map((_, i) => i).filter(i => !(p.objets || {})[i]); if (!q || mots.length < 1) return null;
    while (mots.length < 4) mots.push(mots[mots.length % Math.max(1, new Set(mots).size)]);
    const d = dispo(), j = M.melanger(d); let jeux = [...j, ...M.melanger(d), ...d].slice(0, 4); for (let i = 1; i < 4; i++) if (jeux[i] === jeux[i - 1]) jeux[i] = d.find(x => x !== jeux[i - 1]);
    { const neuf = Object.keys(OUVRE).find(k => OUVRE[k] === (p.affaires || 0)); if (neuf) { jeux[0] = neuf; if (jeux[1] === neuf) jeux[1] = 'toits'; if (jeux[2] === jeux[1]) jeux[2] = 'ombres'; if (jeux[3] === jeux[2]) jeux[3] = neuf; } }
    return { id: 'affaire', ...q, objet: (manque.length ? hasard(manque) : Math.random() * 24 | 0), lieu: Math.random() * 20 | 0, mots, jeux, etape: 0, phase: 'debut', elimines: [], pieces: 0, fautes: 0, ms: 0 };
  }

  /* ---- écrans ---- */
  const bourse = () => `<span class="bourse">${ic('piece')}<b>${M.profil().pieces || 0}</b></span>`;
  async function salle() {
    Sons.musique(false); const gagnes = await compter(); const p = M.profil(), enCours = Donnees.un('divers', 'affaire'), n = p.affaires || 0, nb = Object.keys(p.objets || {}).length, assez = Donnees.tous('mots').some(m => M.entreeDe(m.id));
    ecran(`<div class="nuit"><header><button class="rond" data-a="retour" aria-label="Retour en ville">${ic('retour')}</button><h1>Les affaires de la nuit</h1>${bourse()}<button class="rond" data-a="sons" aria-label="Sons et musique" aria-pressed="${M.reglages().sons !== false}">${ic(M.reglages().sons === false ? 'croix' : 'note')}</button></header>
      <main><section class="une"><div class="chatte">${D.portrait()}${D.ami() ? `<svg class="ami" viewBox="0 0 64 64" aria-hidden="true">${D.ami().svg}</svg>` : ''}</div><div><h2>${enCours ? 'Une affaire t\'attend' : n ? 'Un nouveau vol cette nuit !' : 'Ta première affaire !'}</h2><p>${enCours ? `${OBJETS[enCours.objet]} : l'enquête continue. ${enCours.etape ? `Tu as déjà ${pl(enCours.etape, 'indice')} sur 4.` : 'Le premier indice t\'attend.'}` : 'Un objet a disparu, douze suspects, et Virgule qui court déjà sur les toits. Gagne les indices, trouve le coupable !'}</p><button class="b p g" data-a="affaire" ${assez ? '' : 'disabled'}>${ic('loupe')}${enCours ? 'Reprendre l\'affaire' : 'Mener l\'enquête'}</button></div></section>
      <section class="defis"><h2>Défis du jour</h2>${defis().map(x => `<div class="${x.fini ? 'fini' : ''}"><b>${x.t.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}</b><span class="jauge"><i style="width:${100 * x.a / x.but}%"></i></span><small>${x.fini ? 'Réussi' : x.but > 1 ? `${x.a} sur ${x.but}` : '15 pièces'}</small></div>`).join('')}</section>
      <section class="cases">${Object.entries(Arcade.JEUX).map(([k, j]) => dispo().includes(k) ? `<button data-jeu="${k}">${ic('manette')}<b>${j.nom}</b>${(p.joues || {})[k] || !(OUVRE[k] > 1) ? rangee((p.etoiles || {})[k] || 0) : '<small class="neuf">Nouveau, à essayer !</small>'}</button>` : `<button disabled>${ic('cadenas')}<b>Jeu secret</b><small>Encore ${pl(OUVRE[k] - n, 'affaire')} à résoudre</small></button>`).join('')}<button data-a="repaire" class="or">${ic('lune')}<b>Le repaire de Virgule</b><small>Une pièce à décorer comme tu veux</small></button><button data-a="boutique">${ic('etoile')}<b>La boutique de Virgule</b><small>Vêtements, compagnons et surprises</small></button><button data-a="musee">${ic('carnet')}<b>Objets retrouvés</b><small>${nb} sur ${OBJETS.length}</small></button></section></main></div>`);
    if (gagnes.length) { bandeau(annonce(gagnes)); Sons.jouer('serie'); }
    App().onkeydown = null; App().onclick = async e => {
      const b = e.target.closest('[data-a]'), j = e.target.closest('[data-jeu]'); if (j) return rapide(j.dataset.jeu); if (!b) return;
      if (b.dataset.a === 'retour') return Jeu.accueil(); if (b.dataset.a === 'boutique') return boutique(); if (b.dataset.a === 'repaire') return Repaire.ouvrir(); if (b.dataset.a === 'musee') return musee(); if (b.dataset.a === 'affaire') return mener();
      if (b.dataset.a === 'sons') { const r = M.reglages(), v = r.sons === false; await Donnees.garder('divers', { ...r, sons: v, musique: v }); salle(); }
    };
  }
  function boutique() {
    const p = M.profil(), a = p.achats || {}, t = p.tenue || {}, am = D.ami();
    const vignette = (id, g) => ['ami', 'pelote', 'trainee', 'parapluie'].includes(g) ? D.article(g, dessinDe(id)) : `<svg viewBox="-14 -26 116 130" aria-hidden="true">${D.chat(4, 0, .98, '', { [g]: id })}</svg>`;
    Jeu.page('La boutique de Virgule', `<div class="vitrine"><div class="chatte">${D.portrait('', t)}</div>${am ? `<svg class="ami" viewBox="0 0 64 64" aria-hidden="true">${am.svg}</svg>` : ''}<div><h2>${bourse().replace('bourse', 'bourse claire')}</h2><p>Touche un article pour l'acheter, puis pour le mettre ou l'enlever. Il est à toi pour toujours.</p></div></div><nav class="onglets2">${Object.entries(RAYONS).map(([k, [n]]) => `<button data-ray="${k}" aria-pressed="${k === rayon}">${n}</button>`).join('')}</nav>${Object.entries(RAYONS[rayon][1]).map(([g, n]) => `<h3>${n}</h3><div class="rayon">${SHOP.filter(s => s[2] === g).map(([id, nom, , prix]) => `<button data-art="${id}" class="${t[g] === dessinDe(id) ? 'mis' : ''}" ${!a[id] && prix > (p.pieces || 0) ? 'data-cher' : ''}>${vignette(id, g)}<b>${nom}</b><small>${t[g] === dessinDe(id) ? 'Porté' : a[id] ? 'À toi' : prix + ' pièces'}</small></button>`).join('')}</div>`).join('')}`, salle);
    const base = App().onclick; App().onclick = async e => {
      base(e); const y = scrollY, ray = e.target.closest('[data-ray]'); if (ray) { rayon = ray.dataset.ray; boutique(); return scrollTo(0, y); }
      const b = e.target.closest('[data-art]'); if (!b) return; const s = SHOP.find(x => x[0] === b.dataset.art), d = dessinDe(s[0]); let q = M.profil();
      if (!(q.achats || {})[s[0]]) { if (!await Repaire.acheter(s[0], s[1], s[3], b.firstElementChild.outerHTML)) return; q = M.profil(); q.tenue = { ...q.tenue, [s[2]]: d }; } else q.tenue = { ...q.tenue, [s[2]]: (q.tenue || {})[s[2]] === d ? null : d };
      await Donnees.garder('divers', q); D.habiller(q.tenue); boutique(); scrollTo(0, y);
    };
  }
  function musee() { const o = M.profil().objets || {}; Jeu.page('Objets retrouvés', `<p style="font-size:20px">Tout ce que tu as rendu à ses propriétaires.</p><div class="indices">${OBJETS.map((n, i) => o[i] ? `<div class="indice" style="font-weight:400">${D.objet(i)}<span>${n}</span></div>` : `<div class="indice cache"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 24a10 10 0 1115 9c-4 2-5 4-5 8M32 50v1" stroke="#7fa79d" stroke-width="6" fill="none" stroke-linecap="round"/></svg>Pas encore volé</div>`).join('')}</div>`, salle); }

  /** Carte du mot avant l'action : on l'étudie s'il est nouveau, sinon on se le rappelle. */
  async function motDePasse(c, suite) {
    const x = Biblio.expliquer(c.mot, c.cat, c.article), nouveau = M.statut(M.mot(c.motId)) === 'nouveau', s = { i: 0, total: 1, son: () => Voix.dire([Jeu.dit(c), x.lecture]) };
    if (!nouveau) return true;
    return new Promise(ok => { ecran(`<div class="jeu"><div class="feuille" style="margin-top:14px"><p class="consigne">Nouveau mot de passe : retiens-le bien !</p>${Jeu.motHtml(c, x.pieges)}${Jeu.explication(x)}<div class="rang c pousse"><button class="b" data-son>${ic('son')}Écouter</button><button class="b p g" data-suite>${suite}</button></div></div></div>`); s.son(); App().onclick = e => { if (e.target.closest('[data-son]')) s.son(); if (e.target.closest('[data-suite]')) ok(true); }; });
  }
  async function rapide(jeu) {
    const mots = choisirMots(3); let pieces = 0, i = 0, fautes = 0, lettres = 0, serie = 0; const t0 = Date.now(), n = M.profil().affaires || 0;
    for (const id of mots) { const c = carte(id); await motDePasse(c, 'C\'est parti !'); const r = await Arcade.jouer(jeu, c, { niveau: n, etape: `Mot ${++i} sur ${mots.length}.` }); if (!r) return salle(); pieces += r.pieces; fautes += r.fautes; lettres += r.lettres; serie = Math.max(serie, r.serie); }
    const p = M.profil(), et = fautes === 0 ? 3 : fautes <= 3 ? 2 : 1, avant = (p.etoiles || {})[jeu] || 0; p.pieces = (p.pieces || 0) + pieces; p.etoiles = { ...p.etoiles, [jeu]: Math.max(avant, et) }; p.joues = { ...p.joues, [jeu]: ((p.joues || {})[jeu] || 0) + 1 }; await Donnees.garder('divers', p); await M.gagner(5 * mots.length); await M.journal({ type: 'arcade', mots: mots.length, justes: mots.length, total: mots.length, duree: Math.min(9e5, Date.now() - t0) }); Sons.jouer('victoire');
    const reussis = await compter({ lettres, pieces, serie, ['jeu-' + jeu]: 1 });
    const r = await fenetre(`${D.portrait('ravi')}<h2>${et > avant && avant ? 'Nouveau record !' : 'Jolie partie !'}</h2><p class="grandes">${rangee(et)}</p><p><b>${pieces} pièces</b> gagnées. ${et === 3 ? 'Aucune lettre à côté : partie parfaite !' : 'Trois étoiles quand aucune lettre n\'est à côté.'}</p>${reussis.length ? `<p><b>${annonce(reussis)}</b></p>` : ''}`, [['Rejouer', 'oui', 'p'], ['Terminer', 'non']]); r.v === 'oui' ? rapide(jeu) : salle();
  }

  function tableau(a, haut, bas, jouable) {
    return `<div class="nuit"><header><button class="rond" data-q aria-label="Arrêter">${ic('croix')}</button><h1>${OBJETS[a.objet]}</h1><div class="pistes" aria-label="${a.etape} indices sur 4">${[0, 1, 2, 3].map(i => `<i class="${i < a.etape + (a.phase === 'tri' ? 1 : 0) ? 'on' : ''}"></i>`).join('')}</div></header><main class="tri"><div class="bulle">${haut}</div><div class="suspects">${a.suspects.map((s, i) => `<button data-s="${i}" class="${a.elimines.includes(i) ? 'out' : ''}" ${jouable && !a.elimines.includes(i) ? '' : 'disabled'} aria-pressed="false">${D.suspect(s)}<b>${s.nom}</b></button>`).join('')}</div><div class="rang c">${bas}</div></main></div>`;
  }
  const garde = a => Donnees.garder('divers', a);
  async function mener() {
    let a = Donnees.un('divers', 'affaire'); if (a && a.mots.some(m => !M.entreeDe(m))) a = null; if (!a) { a = nouvelle(); if (!a) { bandeau('Il faut quelques mots de dictée pour ouvrir une affaire.'); return salle(); } await garde(a); }
    let t = Date.now(); const temps = () => { a.ms += Math.min(24e4, Date.now() - t); t = Date.now(); };
    const attend = f => new Promise(ok => { App().onkeydown = null; App().onclick = e => { if (e.target.closest('[data-q]')) { temps(); garde(a).then(salle); return; } const r = f(e); if (r !== undefined) setTimeout(() => ok(r)); }; });
    if (a.phase === 'debut') {
      const les = /^Les /.test(OBJETS[a.objet]); ecran(`<div class="nuit"><header><button class="rond" data-q aria-label="Arrêter">${ic('croix')}</button><h1>Affaire numéro ${(M.profil().affaires || 0) + 1}</h1></header><main class="intro"><div class="vole">${D.objet(a.objet)}</div><h2>${OBJETS[a.objet]} ${les ? 'ont' : 'a'} disparu !</h2><p>Le vol a eu lieu cette nuit : <b>${D.lieu(a.lieu)}</b>. Douze suspects se trouvaient dans le quartier. Virgule file sur les toits : à chaque mot réussi, elle rapporte un indice.</p><button class="b p g" data-go>En chasse !</button></main></div>`); Sons.jouer('indice');
      await attend(e => e.target.closest('[data-go]') ? 1 : undefined); a.phase = 'action'; await garde(a);
    }
    while (a.etape < 4) {
      if (a.phase === 'action') {
        const c = carte(a.mots[a.etape]); await motDePasse(c, 'Je l\'ai retenu'); const r = await Arcade.jouer(a.jeux[a.etape], c, { niveau: M.profil().affaires || 0, etape: `Indice ${a.etape + 1} sur 4.` }); temps(); if (!r) { await garde(a); return salle(); }
        a.pieces += r.pieces; a.fautes += r.fautes; { const p = M.profil(); p.joues = { ...p.joues, [a.jeux[a.etape]]: ((p.joues || {})[a.jeux[a.etape]] || 0) + 1 }; } await compter({ lettres: r.lettres, pieces: r.pieces, serie: r.serie, ['jeu-' + a.jeux[a.etape]]: 1 }); a.phase = 'tri'; await garde(a); Sons.jouer('indice');
      }
      const [cle, val, texte] = TESTS[a.indices[a.etape]], aSortir = a.suspects.map((s, i) => i).filter(i => !a.elimines.includes(i) && a.suspects[i][cle] !== val), choix = new Set();
      ecran(tableau(a, `<h2>${texte.replace(/« /g, '«\u00a0').replace(/ »/g, '\u00a0»')}</h2><p role="status" id="aide">Touche les suspects qui <b>ne correspondent pas</b> à cet indice.</p>`, '<button class="b p g" data-ok>J\'ai trié !</button>', true));
      await attend(e => {
        const s = e.target.closest('[data-s]'); if (s) { const i = +s.dataset.s; choix.has(i) ? choix.delete(i) : choix.add(i); s.classList.toggle('choisi', choix.has(i)); s.setAttribute('aria-pressed', choix.has(i)); Sons.jouer('clic'); return; }
        if (!e.target.closest('[data-ok]')) return; const oubli = aSortir.filter(i => !choix.has(i)).length, trop = [...choix].filter(i => !aSortir.includes(i));
        if (!oubli && !trop.length) return 1;
        $('#aide').innerHTML = trop.length ? `Attention, <b>${a.suspects[trop[0]].nom}</b> correspond à l'indice : garde cette fiche. Relis bien.` : `Presque ! Il reste encore ${pl(oubli, 'suspect')} à écarter.`; trop.forEach(i => { choix.delete(i); $(`[data-s="${i}"]`).classList.remove('choisi'); }); Sons.jouer('pouf');
      });
      a.elimines.push(...aSortir); a.etape++; a.phase = 'action'; temps(); await garde(a); Sons.jouer('lettre'); $$('.choisi').forEach(x => x.classList.add('out')); await new Promise(r => setTimeout(r, 650));
    }
    const s = a.suspects[a.coupable];
    if (a.phase !== 'mandat') {
      ecran(tableau(a, `<h2>Il ne reste qu'un nom : ${s.nom} !</h2><p>Pour l'arrêter, il faut écrire le mandat : trois mots, sans aide.</p>`, `<button class="b p g" data-ok>${ic('plume')}J'écris le mandat</button>`, false)); Sons.jouer('mot'); await attend(e => e.target.closest('[data-ok]') ? 1 : undefined); a.phase = 'mandat'; a.ecrits = []; await garde(a);
    }
    // le mandat : de vraies réponses, qui comptent pour la progression
    const uniques = [...new Set(a.mots)].slice(0, 3), bilan = [], v = { i: a.ecrits.length, total: uniques.length, stop: () => { temps(); garde(a); } }; let xp = 30;
    for (const id of uniques) { if (a.ecrits.some(x => x.id === id)) continue; const c = carte(id), r = await Jeu.ecrireDeMemoire(v, c, 'Pour le mandat : écris'); a.ecrits.push({ id, juste: r.juste }); v.i++; const n = await M.noter(id, r.juste, { type: r.juste ? null : r.mot.type, revision: true }); bilan.push({ c, r: n }); temps(); await garde(a); }
    const justes = a.ecrits.filter(x => x.juste).length; xp += justes * 10 + (uniques.length - justes) * 5; const prime = 15 + justes * 5, p = M.profil(); p.affaires = (p.affaires || 0) + 1; p.pieces = (p.pieces || 0) + a.pieces + prime; p.objets = { ...p.objets, [a.objet]: Jour.de() }; await Donnees.garder('divers', p); await Donnees.oublier('divers', 'affaire');
    const montee = await M.gagner(xp); await M.journal({ type: 'affaire', mots: uniques.length, justes, total: uniques.length, duree: a.ms }); await compter({ affaire: 1 }); Sons.jouer('victoire'); const ouvert = Object.keys(OUVRE).find(k => OUVRE[k] === p.affaires);
    ecran(`<div class="nuit"><main class="intro"><div class="arrestation"><div class="coup">${D.suspect(s)}<span class="grille2"></span></div><div class="chatte">${D.portrait('ravi')}</div></div><h2>${s.nom} avoue tout !</h2><p>«\u00a0${hasard(EXCUSES)}\u00a0»</p><div class="butin"><div>${D.objet(a.objet)}<b>${OBJETS[a.objet]}</b></div><div>${ic('piece')}<b>${a.pieces + prime} pièces</b></div></div>${ouvert ? `<p><b>Nouveau jeu débloqué : ${Arcade.JEUX[ouvert].nom} !</b></p>` : ''}<button class="b p g" data-ok>Affaire classée</button></main></div>`);
    await attend(e => e.target.closest('[data-ok]') ? 1 : undefined); await Jeu.fin({ titre: 'Affaire classée !', texte: `${pl(justes, 'mot écrit', 'mots écrits')} sans faute sur le mandat.`, xp, montee, bilan, retour: salle, bouton: 'Continuer' });
  }
  return { salle, SHOP, OBJETS, enquete, TESTS, defis, rapide };
})();
