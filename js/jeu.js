/* Écrans de l'enfant : la ville, les missions, la dictée, le carnet. */
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ech = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = Dessins.icone, pl = (n, m, p = m + 's') => `${n} ${n > 1 ? p : m}`;
const App = () => $('#app');
const hasard = t => t[Math.random() * t.length | 0];
function ecran(html) { Voix.taire(); App().innerHTML = html; scrollTo(0, 0); }

/** Petite fenêtre. Renvoie la valeur du bouton choisi. */
function fenetre(html, boutons, gauche) {
  return new Promise(ok => {
    const v = document.createElement('div'); v.className = 'voile'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
    v.innerHTML = `<div class="boite ${gauche ? 'gauche' : ''}">${html}<div class="rang c">${boutons.map(([t, val, c = '']) => `<button class="b ${c}" data-v="${ech(val)}">${t}</button>`).join('')}</div></div>`;
    v.onclick = e => { const b = e.target.closest('[data-v]'); if (b) { const r = { v: b.dataset.v, champs: Object.fromEntries($$('input,textarea,select', v).map(i => [i.name, i.value])) }; v.remove(); ok(r); } };
    document.body.append(v); $('button', v)?.focus({ preventScroll: true });
  });
}
function bandeau(texte, duree = 3500) { $$('.bandeau.t').forEach(b => b.remove()); const b = document.createElement('div'); b.className = 'bandeau t'; b.setAttribute('role', 'status'); b.textContent = texte; document.body.append(b); setTimeout(() => b.remove(), duree); }

const Jeu = (() => {
  const M = Moteur, art = c => c.article ? c.article + (c.article.endsWith("'") ? '' : ' ') : '';
  const dit = c => art(c) + c.mot;
  const colore = (mot, pieges) => [...mot].map((l, i) => pieges.includes(i) ? `<span class="t">${ech(l)}</span>` : ech(l)).join('');
  const motHtml = (c, p) => `<div class="mot">${c.article ? `<span class="art ${c.article.endsWith("'") ? 'el' : ''}">${ech(c.article)}</span>` : ''}${colore(c.mot, p)}</div>`;
  const gras = (phrase, mot) => { const i = phrase.toLowerCase().indexOf(mot.toLowerCase()); return i < 0 ? ech(phrase) : ech(phrase.slice(0, i)) + `<b>${ech(phrase.slice(i, i + mot.length))}</b>` + ech(phrase.slice(i + mot.length)); };
  const trou = (phrase, mot) => { const re = new RegExp(`(?<![a-zà-ÿœ])${mot.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![a-zà-ÿœ])`, 'gi'); return ech(phrase).replace(new RegExp(re.source.replace(/'/g, '&#39;'), 'gi'), '<b>…………</b>'); };
  const boutonSon = '<button class="b" data-son>' + ic('son') + 'Écouter</button>';
  const COURAGE = ['Tu as cherché la bonne lettre, et tu l\'as trouvée.', 'Bien observé, détective.', 'Ta méthode marche : regarder, comprendre, écrire.', 'Ce mot n\'a plus de secret pour toi.', 'Belle concentration !', 'Tu prends le temps de réfléchir, et ça se voit.', 'Exactement comme sur la fiche.'];
  const ELAN = ['Une erreur, c\'est un indice : elle montre où regarder.', 'Les meilleures détectives reviennent sur leurs pistes.', 'Maintenant que tu sais où regarder, tu vas y arriver.', 'C\'est comme ça qu\'on retient : en y revenant.'];

  /* ================= accueil ================= */
  function entete() {
    const p = M.profil(), n = M.niveau();
    return `<div class="tete"><div class="qui">${Dessins.portrait()}<div><b>${ech(p.pseudo)}</b><small>${n.rang}, niveau ${n.n}</small><div class="xp" role="img" aria-label="Encore ${n.manque} points avant le niveau suivant"><i style="width:${Math.max(4, n.part * 100)}%"></i></div></div></div>
      <button class="rond" data-a="carnet" aria-label="Mon carnet d'indices">${ic('carnet')}</button><button class="rond" data-a="badges" aria-label="Mes badges">${ic('etoile')}</button><button class="rond" data-a="parent" aria-label="Espace parent">${ic('cadenas')}</button></div>`;
  }
  function accueil() {
    Sons.musique(false); Dessins.habiller(M.profil().tenue);
    const pr = M.programme(), d = pr.dictee, ds = M.dictees(), reste = Donnees.un('divers', 'brouillonDictee');
    const q = ds.map(x => ({ id: x.id, titre: `Dictée ${x.numero} : ${x.theme}`, court: `Dictée ${x.numero}`, mots: x.entrees.map(e => M.statut(M.mot(e.motId))), actuel: d && x.id === d.id }));
    const toutDunCoup = M.reglages().rythme !== 'etale', nouveaux = d ? d.entrees.filter(e => M.statut(M.mot(e.motId)) === 'nouveau').length : 0; const seances = d ? Donnees.tous('journal').filter(x => x.dictee === d.id) : [], commence = seances.some(x => x.type === 'apprendre'); let mission;
    const quand = d?.dateControle && pr.jours != null ? (Jour.ecart(Jour.de(), d.dateControle) <= 0 ? "C'est le jour de la dictée." : `La dictée est ${Jour.ecart(Jour.de(), d.dateControle) === 1 ? 'demain' : Jour.joli(d.dateControle)}.`) : '';
    if (!ds.length) mission = `<h1>L'agence attend sa première enquête</h1><p class="dit">Demande à un parent d'ajouter la fiche de la semaine.</p>`;
    else if (toutDunCoup && pr.groupes.length) mission = `<h1>${commence ? `Encore ${pl(nouveaux, 'mot')} à apprendre` : `${pl(nouveaux, 'mot')} à apprendre`}</h1><div class="compte clair"><span class="vert"><b>${d.entrees.length - nouveaux}</b> acquis</span><span class="gris"><b>${nouveaux}</b> à faire</span><span class="rose"><b>${d.entrees.length}</b> en tout</span></div><p class="dit">Enquête ${ech(d.numero)} : ${ech(d.theme)}. ${quand} On passe vite sur les mots que tu sais déjà, et tu peux faire une pause quand tu veux.</p>
      <div class="rang"><button class="b p g" data-a="tout">${ic('eclair')}${commence ? 'Continuer' : 'Tout apprendre'}</button>${nouveaux > pr.groupes[0].length ? `<button class="b" data-a="apprendre">Seulement ${pl(pr.groupes[0].length, 'mot')}</button>` : ''}</div>`;
    else if (pr.aujourdhui > 0) mission = `<h1>${pr.objectif ? 'Objectif du jour atteint !' : 'Mission du jour'}</h1><p class="dit">${pr.objectif ? 'Tout ce que tu fais maintenant, c\'est en plus.' : 'Une mission suffit pour réussir ta journée.'} Enquête ${ech(d.numero)} : ${ech(d.theme)}. ${quand}</p>
      <div class="rang"><button class="b p g" data-a="apprendre">${ic('loupe')}Apprendre ${pl(pr.groupes[0].length, 'mot')}</button>${pr.aujourdhui > 1 ? `<span>${pr.aujourdhui} petites missions conseillées aujourd'hui</span>` : ''}</div>`;
    else if (toutDunCoup && commence && !seances.some(x => x.type === 'dictee') && !(d.dateControle && d.dateControle < Jour.de())) mission = `<h1>La fiche est apprise !</h1><p class="dit">Prête à vérifier avec la dictée ? ${quand}</p><div class="rang"><button class="b p g" data-a="dictee">${ic('plume')}Faire la dictée</button></div>`;
    else if (pr.dus.length) mission = `<h1>${pr.objectif ? 'Objectif du jour atteint !' : 'Mission du jour'}</h1><p class="dit">${pr.dus.length > 8 ? 'Quelques anciens mots attendent' : `${pl(pr.dus.length, 'ancien mot', 'anciens mots')} ${pr.dus.length > 1 ? 'attendent' : 'attend'}`} une petite vérification. ${quand}</p><div class="rang"><button class="b p g" data-a="reviser">${ic('eclair')}Réviser ${pl(Math.min(8, pr.dus.length), 'mot')}</button></div>`;
    else if (pr.groupes.length) mission = `<h1>Objectif du jour atteint !</h1><p class="dit">Tu peux t'arrêter là, ou prendre un peu d'avance. ${quand}</p><div class="rang"><button class="b l g" data-a="apprendre">${ic('loupe')}Encore ${pl(pr.groupes[0].length, 'mot')}</button></div>`;
    else mission = `<h1>${pr.objectif ? 'Objectif du jour atteint !' : 'La ville est calme ce soir'}</h1><p class="dit">Tous les mots de l'enquête sont appris. Entraîne-toi avec une dictée ou une affaire mystère. ${quand}</p><div class="rang"><button class="b p g" data-a="dictee">${ic('plume')}Faire la dictée</button></div>`;
    const connus = Donnees.tous('mots').filter(m => m.boite > 0).length;
    ecran(`${entete()}<div class="ville" tabindex="-1">${Dessins.ville(q)}</div><div class="bureau"><div class="in"><div class="mission">${mission}
      ${ds.length ? `<button class="b jouer-carte" data-a="jouer">${Dessins.portrait()}<span>Les affaires de la nuit<small>${Donnees.un('divers', 'affaire') ? 'Une affaire est en cours !' : 'Le jeu : poursuites, suspects et voleurs'}</small></span></button>` : ''}</div><div class="autres">
      ${reste ? `<button class="b" data-a="reprendre">${ic('plume')}<span>Reprendre ma dictée<small>Elle t'attend au mot ${Math.min(reste.n + 1, reste.cartes.length)}</small></span></button>` : ''}
      ${ds.length ? `<button class="b" data-a="dictee">${ic('plume')}<span>Faire une dictée<small>Avec la voix, au clavier ou sur papier</small></span></button>` : ''}
      ${connus ? `<button class="b" data-a="mystere">${ic('lune')}<span>Dictée mystère<small>D'anciens mots mélangés</small></span></button>` : ''}
      ${nouveaux > 5 && !toutDunCoup ? `<button class="b" data-a="test">${ic('eclair')}<span>Test rapide<small>Pour passer les mots déjà sus</small></span></button>` : ''}
      ${pr.dus.length && (pr.aujourdhui || toutDunCoup && pr.groupes.length) ? `<button class="b" data-a="reviser">${ic('tourner')}<span>Réviser<small>${pl(Math.min(8, pr.dus.length), 'ancien mot', 'anciens mots')} à vérifier</small></span></button>` : ''}
      </div></div></div>`);
    const v = $('.ville'), cible = Math.max(0, q.findIndex(x => x.actuel)), svg = $('svg', v);
    requestAnimationFrame(() => { const e = svg.getBoundingClientRect().width / svg.viewBox.baseVal.width; v.scrollLeft = (70 + cible * 300 + 106) * e - v.clientWidth / 2; });
    const go = { jouer: () => Affaires.salle(), carnet, badges, parent: () => Parent.entrer(), tout: () => d && toutApprendre(d), apprendre: () => d && apprendre(pr.groupes[0], d), reviser: () => dictee(pr.dus.slice(0, 8).map(m => M.entreeDe(m.id)), { type: 'revision', titre: 'Révision' }), dictee: choixDictee, mystere: choixMystere, test: () => testRapide(d), reprendre: () => dictee(null, reste) };
    App().onclick = e => { const b = e.target.closest('[data-a]'); if (b) return go[b.dataset.a](); const g = e.target.closest('[data-dictee]'); if (g) quartier(g.dataset.dictee); };
    App().onkeydown = e => { if (e.key === 'Enter' && e.target.dataset?.dictee) quartier(e.target.dataset.dictee); };
  }

  function page(titre, corps, retour = accueil) {
    ecran(`<div class="page"><header><button class="rond" data-retour aria-label="Retour">${ic('retour')}</button><h1>${titre}</h1></header><main>${corps}</main></div>`);
    App().onkeydown = null; App().onclick = e => { if (e.target.closest('[data-retour]')) retour(); };
  }
  function quartier(id) {
    const ds = M.dictees(), i = ds.findIndex(d => d.id === id), d = ds[i], groupes = {}; if (!d) return;
    for (const e of d.entrees) (groupes[e.cat] ??= []).push(e);
    page(Dessins.lieu(i), `<div class="bloc"><h2>Dictée ${ech(d.numero)} : ${ech(d.theme)}</h2><p>Touche un mot pour revoir son explication. Chaque mot maîtrisé allume une fenêtre du quartier.</p><div class="rang"><button class="b p" data-dic>${ic('plume')}Faire cette dictée</button></div></div>
      ${Object.entries(M.CATS).filter(([c]) => groupes[c]).map(([c, n]) => `<div class="bloc"><h3>${n}</h3><div class="rang">${groupes[c].map(e => `<button class="puce ${M.statut(M.mot(e.motId))}" style="font-size:19px;padding:9px 14px" data-mot="${e.id}">${ech(Fiche.texte(e))}</button>`).join('')}</div></div>`).join('')}
      <div class="rang">${Object.entries(M.STATUTS).map(([k, v]) => `<span class="puce ${k}">${v}</span>`).join('')}</div>`);
    const base = App().onclick; App().onclick = e => {
      base(e); const b = e.target.closest('[data-mot]'); if (b) { const x = d.entrees.find(z => z.id === b.dataset.mot); voirMot(x); }
      if (e.target.closest('[data-dic]')) choixDictee(d.id);
    };
  }
  async function voirMot(e) {
    for (const c of M.cartes([e])) { Voix.dire(dit(c)); const x = Biblio.expliquer(c.mot, c.cat, c.article); await fenetre(`${motHtml(c, x.pieges)}${explication(x)}${x.phrase ? `<p class="exemple">${gras(x.phrase, c.mot)}</p>` : ''}`, [['Fermer', 'x', 'p']]); }
  }

  /* ================= apprendre ================= */
  const explication = x => `<div class="pourquoi"><h3>${x.niveau === 3 ? 'Mémoire photo' : 'Pourquoi ça s\'écrit comme ça ?'}</h3><p>${ech(x.texte)}</p>${x.autre ? `<p>${ech(x.autre)}</p>` : ''}</div>`;
  const famille = x => x.famille.length ? `<div class="fam">Même famille : ${x.famille.slice(0, 4).map(f => `<span>${ech(f)}</span>`).join('')}</div>` : '';
  /** Compteurs toujours visibles : [nombre, libellé, couleur]. La barre reprend les mêmes couleurs. */
  const compteurs = s => s.compte ? `<div class="compte" role="status">${s.compte.map(([n, t, k]) => `<span class="${k}"><b>${n}</b> ${t}</span>`).join('')}</div>` : '';
  const jauge = s => s.compte ? s.compte.filter(c => c[3] !== false).map(([n, , k]) => `<i class="${k}" style="width:${100 * n / Math.max(1, s.total)}%"></i>`).join('') : `<i style="width:${100 * s.i / s.total}%"></i>`;
  function cadre(s, corps, clavier) {
    ecran(`<div class="jeu"><div class="barre"><button class="rond" data-quitter aria-label="Arrêter">${ic('croix')}</button><div class="av" role="progressbar" aria-valuenow="${s.i}" aria-valuemax="${s.total}">${jauge(s)}</div></div>${compteurs(s)}<div class="feuille ${clavier ? 'serre' : ''}">${corps}</div>${clavier ? '<div class="zk"></div>' : ''}</div>`);
    App().onkeydown = null;
    App().onclick = async e => {
      if (e.target.closest('[data-quitter]')) { const r = await fenetre('<h2>On fait une pause ?</h2><p>Ce que tu as déjà fait est enregistré.</p>', [['Continuer', 'non', 'p'], ['Arrêter', 'oui']]); if (r.v === 'oui') { s.stop?.(); accueil(); } }
      if (e.target.closest('[data-son]')) s.son?.(); if (e.target.closest('[data-lent]')) s.son?.(true);
    };
  }
  const attendre = (sel = '[data-suite]') => new Promise(ok => { $(sel).addEventListener('click', () => setTimeout(ok), { once: true }); });
  const temps = () => { let t = Date.now(), total = 0; return { pas() { total += Math.min(90000, Date.now() - t); t = Date.now(); }, get ms() { this.pas(); return total; } }; };

  async function apprendre(entrees, d) {
    const cs = M.cartes(entrees), chrono = temps(), s = { i: 0, total: cs.length * 4, son: null }; let justes = 0, xp = 0, vivant = true, montee = false; s.stop = () => { vivant = false; };
    const jeux = M.melanger(['melange', 'manque', 'eclair']);
    for (const c of cs) { await decouvrir(s, c); if (!vivant) return; s.i++; await observer(s, c); if (!vivant) return; s.i++; xp += 3; chrono.pas(); }
    let k = 0; for (const c of cs) { await { melange, manque, eclair }[jeux[k++ % 3]](s, c); if (!vivant) return; s.i++; xp += 3; chrono.pas(); }
    const bilan = [], parMot = {};
    for (const c of M.melanger(cs)) {
      const a = await ecrireDeMemoire(s, c); if (!vivant) return; s.i++; chrono.pas();
      (parMot[c.motId] ??= []).push(a); if (a.juste) { justes++; xp += 10; } else xp += 5;
      if (parMot[c.motId].length === c.sur) { const faux = parMot[c.motId].find(x => !x.juste); const r = await M.noter(c.motId, !faux, { type: faux && faux.mot.type }); if (faux) { const m = M.mot(c.motId); if (m.boite < 1) { m.boite = 1; await Donnees.garder('mots', m); } } bilan.push({ c, r }); }
    }
    montee = await M.gagner(xp); await M.journal({ type: 'apprendre', dictee: d.id, mots: entrees.length, justes, total: cs.length, duree: chrono.ms });
    await fin({ titre: 'Mission accomplie !', texte: `${pl(entrees.length, 'mot appris', 'mots appris')}. ${justes === cs.length ? 'Tous écrits de mémoire !' : `${justes} sur ${cs.length} écrits du premier coup, et tu as repris les autres.`}`, xp, montee, bilan });
  }
  /** Toute la fiche en une séance. Un mot écrit juste du premier coup est validé tout de suite ;
      un mot raté est expliqué, réécrit, puis revient une seule fois, un peu plus tard. */
  async function toutApprendre(d) {
    const file = M.groupes(d).flat().map(e => ({ e, reste: 0 })), aFaire = file.length, total = d.entrees.length, deja = total - aFaire, chrono = temps(); let vivant = true, faits = 0, sus = 0, fautes = 0, xp = 0, montee = false, clos = false, dernierePause = 0;
    const clore = async () => { if (clos) return; clos = true; if (faits) await M.journal({ type: 'apprendre', dictee: d.id, mots: faits, justes: sus, total: faits, duree: chrono.ms, tout: true }); };
    const s = { i: 0, total, stop: () => { vivant = false; clore(); } }, points = async n => { xp += n; if (await M.gagner(n)) montee = true; };
    const compter = enCours => { const l = enCours ? [enCours, ...file] : file, rev = l.filter(x => x.reste || x.faux).length; s.i = deja + faits; s.compte = [[deja + faits, 'acquis', 'vert'], [rev, 'à revoir', 'jaune'], [l.length - rev, 'à faire', 'gris'], [fautes, fautes > 1 ? 'erreurs' : 'erreur', 'rose', false]]; };
    while (file.length) {
      const it = file.shift(), cs = M.cartes([it.e]), neuf = !it.reste; let juste = true, vu = false;
      for (const c of cs) {
        const x = Biblio.expliquer(c.mot, c.cat, c.article); compter(it); s.son = l => Voix.dire(l ? [dit(c)] : neuf ? [dit(c), x.lecture] : [dit(c)], { lent: l });
        const p = taper(s, neuf ? 'Écris ce mot comme tu penses' : 'Et maintenant, tu t\'en souviens ?', c, `${x.phrase ? `<p class="exemple">${trou(x.phrase, c.mot)}</p>` : ''}${neuf ? '<button class="b l petit" data-vu>Je ne sais pas, montre-moi</button>' : ''}`);
        const v = $('[data-vu]'), montre = new Promise(ok => { if (v) v.onclick = () => setTimeout(() => ok(null)); }); s.son(); const t = await Promise.race([p, montre]);
        chrono.pas(); if (!vivant) return;
        if (t === null) { juste = false; vu = true; await decouvrir(s, c); if (!vivant) return; continue; }
        const a = M.analyserReponse(c, t);
        if (a.juste) bandeau(a.article.autre ? `Juste ! Petit rappel : on dit « ${dit(c)} ».` : hasard(COURAGE), 1700);
        else { juste = false; fautes++; it.faux = true; compter(it); await corriger(s, c, a); if (!vivant) return; if (neuf) await M.noter(it.e.motId, false, { type: a.mot.type, test: true }); }
        chrono.pas();
      }
      if (juste && neuf) { await M.noter(it.e.motId, true, { test: true }); faits++; sus++; await points(10); }
      else if (juste || it.reste >= 2) {      // retrouvé, ou déjà revu deux fois : la suite, ce sera demain
        await M.noter(it.e.motId, true); faits++; await points(12); }
      else { it.reste++; file.splice(Math.min(5, file.length), 0, it); }                 // revient après cinq autres mots
      if (faits - dernierePause >= 10 && file.length > 3) {
        dernierePause = faits; compter(); cadre(s, `<div class="fete">${Dessins.portrait('ravi')}</div><h1>${deja + faits} mots sur ${total}</h1><p class="exemple">${sus ? `Dont ${pl(sus, 'réussi', 'réussis')} du premier coup. ` : ''}Tu peux souffler un peu, boire un verre d'eau, ou continuer sur ta lancée.</p><div class="rang c pousse"><button class="b" data-stop>Je continue plus tard</button><button class="b p g" data-suite>Je continue</button></div>`);
        const stop = await Promise.race([attendre().then(() => false), attendre('[data-stop]').then(() => true)]); if (!vivant) return; if (stop) break;
      }
    }
    await clore(); const fini = faits >= aFaire;
    await fin({ titre: fini ? 'Toute la fiche est apprise !' : 'Bien avancé !', texte: `${pl(faits, 'mot appris', 'mots appris')}, dont ${sus} écrits du premier coup${fautes ? ` et ${pl(fautes, 'erreur corrigée', 'erreurs corrigées')}` : ''}.${fini ? ' Il ne reste plus qu\'à faire la dictée quand tu veux.' : ` Il en reste ${aFaire - faits}, ils t'attendent.`}`, xp, montee });
  }
  async function decouvrir(s, c) {
    const x = Biblio.expliquer(c.mot, c.cat, c.article); s.son = lent => Voix.dire(lent ? [dit(c)] : [dit(c), x.lecture], { lent });
    cadre(s, `<p class="consigne">Regarde, écoute, comprends</p>${motHtml(c, x.pieges)}${explication(x)}${x.phrase ? `<p class="exemple">${gras(x.phrase, c.mot)}</p>` : ''}<div class="rang c pousse">${boutonSon}<button class="b p g" data-suite>J'ai compris</button></div>`);
    s.son(); await attendre();
  }
  function observer(s, c) {
    return new Promise(ok => {
      const x = Biblio.expliquer(c.mot, c.cat, c.article), but = new Set(x.pieges.length ? x.pieges : [0]), vus = new Set(); s.son = l => Voix.dire(dit(c), { lent: l });
      cadre(s, `<p class="consigne">Touche ${but.size > 1 ? `les ${but.size} lettres pièges` : 'la lettre piège'}</p><div class="lettres">${[...c.mot].map((l, i) => l === ' ' ? '<span class="lettre fixe">&nbsp;</span>' : `<button class="lettre" data-i="${i}">${ech(l)}</button>`).join('')}</div><p class="retour" role="status"></p><div class="suite" style="display:grid;gap:14px;justify-items:center;width:100%"></div><div class="rang c pousse">${boutonSon}<button class="b p g" data-suite hidden>Continuer</button></div>`);
      const base = App().onclick; App().onclick = e => {
        base(e); if (e.target.closest('[data-suite]')) return setTimeout(ok); const b = e.target.closest('[data-i]'); if (!b) return; const i = +b.dataset.i;
        if (!but.has(i)) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); $('.retour').textContent = 'Celle-ci s\'écrit comme elle s\'entend. Cherche encore !'; return; }
        vus.add(i); b.classList.add('trouve'); $('.retour').textContent = vus.size < but.size ? `Oui ! Encore ${but.size - vus.size}.` : 'Bien vu !';
        if (vus.size === but.size) { $('.suite').innerHTML = `${x.syllabes.length > 1 ? `<div class="syll">${x.syllabes.map(y => `<span>${ech(y)}</span>`).join('')}</div>` : ''}${famille(x)}${x.homophones.length ? `<div class="fam">Se prononce pareil, mais veut dire autre chose : ${x.homophones.map(h => `<span>${ech(h)}</span>`).join('')}</div>` : ''}`; $('[data-suite]').hidden = false; }
      };
    });
  }
  function melange(s, c) {
    return new Promise(ok => {
      const L = [...c.mot], ordre = M.melanger(L.map((l, i) => ({ l, i })).filter(o => /[^ '-]/.test(o.l))); let n = 0; const saute = () => { while (n < L.length && /[ '-]/.test(L[n])) n++; }; saute(); s.son = l => Voix.dire(dit(c), { lent: l });
      cadre(s, `<p class="consigne">Remets les lettres en ordre</p><div class="lettres cases">${L.map((l, i) => /[ '-]/.test(l) ? `<span class="lettre fixe">${l === ' ' ? '&nbsp;' : ech(l)}</span>` : `<span class="lettre vide" data-c="${i}"></span>`).join('')}</div><p class="retour" role="status"></p><div class="lettres vrac">${ordre.map(o => `<button class="lettre" data-l="${ech(o.l)}">${ech(o.l)}</button>`).join('')}</div><div class="rang c pousse">${boutonSon}<button class="b" data-aide>${ic('loupe')}Un indice</button><button class="b p g" data-suite hidden>Continuer</button></div>`);
      s.son(); const base = App().onclick; App().onclick = e => {
        base(e); if (e.target.closest('[data-suite]')) return setTimeout(ok);
        if (e.target.closest('[data-aide]')) { const b = $$('.vrac .lettre:not(.pris)').find(b => b.dataset.l === L[n]); b?.classList.add('vise'); return; }
        const b = e.target.closest('.vrac .lettre'); if (!b || n >= L.length) return;
        if (b.dataset.l !== L[n]) { b.classList.remove('non'); void b.offsetWidth; b.classList.add('non'); $('.retour').textContent = 'Pas encore celle-ci. Dis le mot dans ta tête.'; return; }
        const k = $(`[data-c="${n}"]`); k.textContent = L[n]; k.className = 'lettre trouve'; b.classList.add('pris'); b.classList.remove('vise'); $('.retour').textContent = ''; n++; saute();
        if (n >= L.length) { $('.retour').textContent = hasard(COURAGE); $('[data-aide]').hidden = true; $('[data-suite]').hidden = false; }
      };
    });
  }
  function manque(s, c) {
    return new Promise(ok => {
      const x = Biblio.expliquer(c.mot, c.cat, c.article), L = [...c.mot]; let trous = x.pieges.filter(i => /[^ '-]/.test(L[i])).slice(0, 5);
      const libres = L.map((l, i) => i).filter(i => !trous.includes(i) && /[^ '-]/.test(L[i])); while (trous.length < Math.min(3, Math.ceil(L.length / 3)) && libres.length) trous.push(libres.splice(Math.random() * libres.length | 0, 1)[0]); trous.sort((a, b) => a - b);
      let n = 0, rate = 0; s.son = l => Voix.dire(dit(c), { lent: l });
      cadre(s, `<p class="consigne">Complète le mot</p><div class="lettres">${L.map((l, i) => trous.includes(i) ? `<span class="lettre vide" data-c="${i}"></span>` : `<span class="lettre fixe">${l === ' ' ? '&nbsp;' : ech(l)}</span>`).join('')}</div><p class="retour" role="status"></p><div class="rang c">${boutonSon}<button class="b p g" data-suite hidden>Continuer</button></div>`, true);
      const vise = () => $$('[data-c]').forEach(k => k.classList.toggle('vise', +k.dataset.c === trous[n])); vise(); s.son();
      Clavier.poser($('.zk'), { surLettre: l => {
        if (n >= trous.length) return; const but = L[trous[n]];
        if (l !== but) { rate++; $('.retour').textContent = rate > 1 ? `Pense à l'explication : c'est ${/[éèêëàâçîïôùûœ]/.test(but) ? 'une lettre de la rangée du haut' : `la lettre « ${but} »`}.` : 'Pas tout à fait. Réécoute le mot.'; return; }
        rate = 0; const k = $(`[data-c="${trous[n]}"]`); k.textContent = l; k.className = 'lettre trouve'; n++; vise(); $('.retour').textContent = '';
        if (n >= trous.length) { $('.retour').textContent = hasard(COURAGE); $('[data-suite]').hidden = false; $('.zk').innerHTML = ''; }
      } });
      attendre().then(ok);
    });
  }
  async function eclair(s, c) {
    const x = Biblio.expliquer(c.mot, c.cat, c.article); s.son = l => Voix.dire(dit(c), { lent: l });
    for (;;) {
      cadre(s, `<p class="consigne">Photographie ce mot dans ta tête</p>${motHtml(c, x.pieges)}<div class="rang c pousse">${boutonSon}<button class="b p g" data-suite>Cache-le, je l'écris</button></div>`); s.son(); await attendre();
      const t = await taper(s, 'Écris le mot que tu as photographié', c); const a = M.analyserReponse(c, t);
      if (a.mot.juste) { bandeau(hasard(COURAGE), 2200); return; }
      cadre(s, `<p class="consigne">${a.mot.type === 'loin' ? 'On le regarde encore une fois' : `${a.mot.bonnes} lettre${a.mot.bonnes > 1 ? 's' : ''} sur ${a.mot.total} ${a.mot.bonnes > 1 ? 'sont bonnes' : 'est bonne'}`}</p>${motCorrige(c, a)}<p class="exemple">${ech(M.conseil(a.mot, c))}</p><div class="rang c pousse"><button class="b p g" data-suite>Je réessaie</button></div>`); await attendre();
    }
  }
  /** Écran avec clavier : renvoie le texte écrit. */
  function taper(s, consigne, c, plus = '') {
    return new Promise(ok => {
      cadre(s, `<p class="consigne">${consigne}</p>${plus}<div class="saisie" aria-live="polite"></div><div class="rang c"><button class="b petit" data-son>${ic('son')}Réécouter</button><button class="b petit" data-lent>${ic('lent')}Plus lentement</button></div>`, true);
      Clavier.poser($('.zk'), { surTexte: t => { $('.saisie').textContent = t; }, surOk: t => { if (!t.trim()) { bandeau('Écris ce que tu entends, même si tu n\'es pas sûre.'); return; } ok(t); } });
    });
  }
  const rappel = (c, a) => a.article.autre ? `<p class="note">Petit rappel : ici, on dit «\u00a0${ech(dit(c))}\u00a0». Le déterminant ne compte pas comme une erreur.</p>` : '';
  const motCorrige = (c, a) => {
    const trop = new Set((a.mot.trop || []).flatMap(i => [i - 1, i])), sans = !(a.mot.faux || []).length;
    return `<div class="mot">${c.article ? `<span class="art ${c.article.endsWith("'") ? 'el' : ''}">${ech(c.article)}</span>` : ''}${[...c.mot].map((l, i) => `<span class="${a.mot.juste || (a.mot.ok[i] && !(sans && trop.has(i))) ? 'ok' : 'revoir'}">${ech(l)}</span>`).join('')}</div>`;
  };
  async function ecrireDeMemoire(s, c, intro = 'Écris') {
    const x = Biblio.expliquer(c.mot, c.cat, c.article); s.son = l => Voix.dire(dit(c), { lent: l }); const attente = taper(s, `${intro} le mot, de mémoire`, c, x.phrase ? `<p class="exemple">${trou(x.phrase, c.mot)}</p>` : ''); s.son();
    const a = M.analyserReponse(c, await attente);
    if (a.juste) { cadre(s, `<div class="fete">${Dessins.portrait('ravi')}</div><h2>${hasard(COURAGE)}</h2>${motCorrige(c, a)}${rappel(c, a)}<div class="rang c pousse"><button class="b p g" data-suite>Continuer</button></div>`); await attendre(); }
    else await corriger(s, c, a);
    return a;
  }
  /** Correction bienveillante : ce qui est juste, l'endroit à revoir, l'explication, puis la réécriture. */
  async function corriger(s, c, a) {
    const x = Biblio.expliquer(c.mot, c.cat, c.article); let lt = a.mot; s.son = l => Voix.dire(dit(c), { lent: l });
    const titre = lt.juste ? 'Le mot est parfaitement écrit !' : ['vide', 'papier', 'loin'].includes(lt.type) ? 'Regardons ce mot ensemble' : lt.bonnes === lt.total ? 'Toutes les lettres y sont !' : `${lt.bonnes} lettre${lt.bonnes > 1 ? 's' : ''} sur ${lt.total} ${lt.bonnes > 1 ? 'sont bonnes' : 'est bonne'} !`;
    const regle = !lt.juste && x.regles.find(r => r.pieges.some(p => (lt.faux || []).includes(p)));
    const plus = regle && x.niveau >= 2 && regle.txt !== x.texte ? regle.txt : x.texte;
    for (let essai = 0; ; essai++) {
      cadre(s, `<h2>${essai ? 'On regarde encore une fois' : titre}</h2>${lt.type === 'loin' ? motHtml(c, x.pieges) : motCorrige(c, a)}<div class="pourquoi"><h3>L'indice</h3>${lt.juste ? '' : `<p><b>${ech(M.conseil(lt, c))}</b></p>`}${lt.juste ? '' : `<p>${ech(plus)}</p>`}</div>${rappel(c, a)}<p class="note">${hasard(ELAN)}</p><div class="rang c pousse">${boutonSon}<button class="b p g" data-suite>${ic('plume')}Je le réécris</button></div>`); await attendre();
      const attente = taper(s, essai > 1 ? 'Recopie le mot' : 'Réécris-le en entier', c, essai > 1 ? `<div class="mot" style="font-size:36px">${ech(dit(c))}</div>` : ''); s.son();
      const b = M.analyserReponse(c, await attente); if (b.juste) { await M.compter('reecrits'); bandeau(essai ? 'Tu n\'as pas lâché, et c\'est réussi.' : 'Voilà, c\'est exactement ça. 5 points gagnés !', 2400); return; }
      a = b; lt = b.mot;
    }
  }
  async function fin({ titre, texte, xp, montee, bilan = [], extra = '', retour = accueil, bouton = 'Retour en ville' }) {
    const nb = await M.verifierBadges(), n = M.niveau(), ind = bilan.filter(b => b.r.indice != null), pr = M.programme();
    ecran(`<div class="jeu"><div class="feuille" style="margin-top:14px"><div class="fete">${Dessins.portrait('ravi')}</div><h1>${titre}</h1><p class="exemple">${texte}</p><p><b>+ ${xp} points d'expérience</b>${montee ? `, et te voilà au niveau ${n.n} : ${n.rang} !` : ''}</p>
      ${ind.length ? `<h3>${ind.length > 1 ? 'De nouveaux indices rejoignent' : 'Un nouvel indice rejoint'} ton carnet</h3><div class="rang c">${ind.map(b => { const i = Dessins.indice(b.r.indice); return `<div class="indice" style="width:140px;background:var(--menthe)">${i.svg}<span>${ech(b.c.mot)}</span></div>`; }).join('')}</div>` : ''}
      ${nb.length ? `<h3>${nb.length > 1 ? 'Badges gagnés' : 'Badge gagné'}</h3><div class="rang c">${nb.map(b => `<div class="badge" style="background:var(--menthe)">${Dessins.badge(M.BADGES.indexOf(b), true)}<div><b>${b.nom}</b><small>${b.but}</small></div></div>`).join('')}</div>` : ''}${extra}
      <div class="rang c pousse"><button class="b p g" data-suite>${bouton}</button></div></div></div>`);
    App().onclick = null; await attendre(); retour();
  }

  /* ================= dictée ================= */
  async function choixDictee(id) {
    const ds = M.dictees(), d = (typeof id === 'string' && ds.find(x => x.id === id)) || M.courante() || ds.at(-1), cs = d.entrees, T = 10, nb = Math.ceil(cs.length / T);
    page('Faire une dictée', `<div class="bloc"><label class="champ">Quelle dictée ?<select id="qd">${ds.map(x => `<option value="${x.id}" ${x.id === d.id ? 'selected' : ''}>Dictée ${ech(x.numero)} : ${ech(x.theme)}</option>`).join('')}</select></label>
      <h3>Au clavier</h3><div class="rang"><button class="b p" data-p="tout">La dictée complète (${cs.length} mots)</button>${nb > 1 ? Array.from({ length: nb }, (_, i) => `<button class="b" data-p="${i}">Partie ${i + 1}</button>`).join('') : ''}</div>
      <h3>Sur papier</h3><p>La voix dicte, tu écris dans ton cahier, puis tu compares avec la correction.</p><div class="rang"><button class="b p" data-p="tout" data-papier>La dictée complète</button>${nb > 1 ? Array.from({ length: nb }, (_, i) => `<button class="b" data-p="${i}" data-papier>Partie ${i + 1}</button>`).join('') : ''}</div></div>`);
    $('#qd').onchange = e => choixDictee(e.target.value);
    const base = App().onclick; App().onclick = e => { base(e); const b = e.target.closest('[data-p]'); if (!b) return; const p = b.dataset.p, l = p === 'tout' ? cs : cs.filter((_, i) => i % nb === +p); dictee(M.melanger(l), { type: 'dictee', dictee: d.id, entiere: p === 'tout', papier: b.dataset.papier !== undefined, titre: `Dictée ${d.numero}` }); };
  }
  function choixMystere() {
    const n = Donnees.tous('mots').filter(m => m.boite > 0).length;
    page('Dictée mystère', `<div class="bloc"><h2>Combien de mots veux-tu retrouver ?</h2><p>Ils viennent de toutes tes anciennes enquêtes. Les plus fragiles passent en premier.</p><div class="rang">${[5, 10, 20].map(k => `<button class="b p g" data-n="${k}">${k} mots</button>`).join('')}</div>${n < 20 ? `<p class="note">Pour l'instant, ${pl(n, 'mot est disponible', 'mots sont disponibles')}.</p>` : ''}</div>`);
    const base = App().onclick; App().onclick = e => { base(e); const b = e.target.closest('[data-n]'); if (b) dictee(M.mystere(+b.dataset.n), { type: 'mystere', titre: 'Dictée mystère' }); };
  }
  function testRapide(d) {
    const l = d.entrees.filter(e => M.statut(M.mot(e.motId)) === 'nouveau');
    page('Test rapide', `<div class="bloc"><h2>Tu en connais peut-être déjà !</h2><p>Écris les mots que tu entends. Ceux que tu réussis sont validés, les autres seront appris tranquillement. Ici, rien ne compte comme une erreur.</p><div class="rang"><button class="b p g" data-n="10">10 mots</button>${l.length > 10 ? `<button class="b g" data-n="99">Les ${l.length} mots</button>` : ''}</div></div>`);
    const base = App().onclick; App().onclick = e => { base(e); const b = e.target.closest('[data-n]'); if (b) dictee(M.melanger(l).slice(0, +b.dataset.n), { type: 'decouverte', dictee: d.id, titre: 'Test rapide' }); };
  }
  const NAT = { nom: 'C\'est un nom', verbe: 'C\'est un verbe', adjectif: 'C\'est un adjectif', invariable: 'C\'est un mot invariable' };
  async function dictee(entrees, o) {
    let b = entrees ? { id: 'brouillonDictee', ...o, cartes: M.cartes(entrees), rep: [], n: 0, ms: 0 } : o; if (!b.cartes.length) return accueil();
    if (!Voix.saitDire(b.cartes.flatMap(c => [dit(c), Biblio.expliquer(c.mot, c.cat, c.article).lecture].flat().filter(Boolean)))) { const r = await fenetre('<h2>La voix ne répond pas</h2><p>Certains de ces mots ne sont pas dans la voix du jeu, et cette tablette n\'a pas de voix française. Un parent peut l\'installer (l\'explication est dans l\'espace parent, onglet Réglages), ou lire les mots à voix haute.</p>', [['Un parent lit les mots', 'lire', 'p'], ['Plus tard', 'non']]); if (r.v === 'non') return accueil(); b.lecteur = true; }
    let vivant = true; const chrono = temps(), s = { i: b.n, total: b.cartes.length, stop: () => { vivant = false; b.ms += chrono.ms; Donnees.garder('divers', b); } };
    await Donnees.garder('divers', b);
    for (; b.n < b.cartes.length; b.n++) {
      const c = b.cartes[b.n], x = Biblio.expliquer(c.mot, c.cat, c.article), forme = c.sur > 1 ? (c.i ? ', deuxième forme' : ', première forme') : '', indice = x.phrase ? '' : NAT[c.cat] + '.'; s.i = b.n; s.compte = [[b.n, b.n > 1 ? 'écrits' : 'écrit', 'vert'], [b.cartes.length - b.n, 'à écrire', 'gris']];
      s.son = lent => Voix.dire(lent ? [dit(c)] : [dit(c), x.lecture || indice, dit(c)], { lent, silence: 900 });
      const plus = `${b.lecteur ? `<div class="note">Pour l'adulte : <button class="b petit" data-lire>Voir le mot</button></div>` : ''}<p class="exemple">${x.phrase ? trou(x.phrase, c.mot) : indice}</p>`;
      const titre = `${ech(b.titre)}, mot ${b.n + 1} sur ${b.cartes.length}${forme}`; let t;
      const montre = () => { const l = $('[data-lire]'); if (l) l.onclick = () => fenetre(`<div class="mot">${ech(dit(c))}</div><p>${ech(x.phrase)}</p>`, [['Cacher', 'x', 'p']]); };
      if (b.papier) { cadre(s, `<p class="consigne">${titre}</p>${plus}<h2>Écris le mot dans ton cahier</h2><div class="rang c">${boutonSon}<button class="b" data-lent>${ic('lent')}Plus lentement</button></div><div class="rang c pousse"><button class="b p g" data-suite>C'est écrit</button></div>`); montre(); s.son(); await attendre(); t = null; }
      else { const p = taper(s, titre, c, plus); montre(); s.son(); t = await p; }
      if (!vivant) return; b.rep.push(t); chrono.pas(); await Donnees.garder('divers', { ...b, n: b.n + 1, ms: b.ms + chrono.ms });
    }
    await correction(b, s, chrono);
  }
  async function correction(b, s, chrono) {
    let vivant = true; s.stop = () => { vivant = false; }; let res;
    if (b.papier) {
      s.i = s.total; s.compte = null; const faux = new Set();
      cadre(s, `<h2>Compare avec ton cahier</h2><p>Touche les mots que tu veux revoir. Les autres sont justes.</p><div class="rang c">${b.cartes.map((c, i) => `<button class="puce maitrise" style="font-size:21px;padding:9px 14px" data-r="${i}" aria-pressed="false">${ech(dit(c))}</button>`).join('')}</div><div class="rang c pousse"><button class="b p g" data-suite>J'ai comparé</button></div>`);
      $$('[data-r]').forEach(e => e.onclick = () => { const i = +e.dataset.r, f = !faux.has(i); f ? faux.add(i) : faux.delete(i); e.className = 'puce ' + (f ? 'presque' : 'maitrise'); e.setAttribute('aria-pressed', f); });
      await attendre(); if (!vivant) return; await M.compter('papier');
      res = b.cartes.map((c, i) => ({ c, a: faux.has(i) ? { juste: false, mot: { juste: false, type: 'papier', ok: [...c.mot].map(() => true), bonnes: c.mot.length, total: c.mot.length, faux: [], trop: [] }, article: {} } : { juste: true, mot: { juste: true }, article: {} } }));
    } else res = b.cartes.map((c, i) => ({ c, a: M.analyserReponse(c, b.rep[i] || '') }));
    // enregistrement mot par mot (les deux formes d'un mot comptent ensemble)
    const bilan = [], vus = new Set(), test = b.type === 'decouverte';
    for (const { c } of res) { if (vus.has(c.motId)) continue; vus.add(c.motId); const f = res.find(r => r.c.motId === c.motId && !r.a.juste); bilan.push({ c, r: await M.noter(c.motId, !f, { type: f && !b.papier ? f.a.mot.type : null, test, revision: b.type === 'revision' || b.type === 'mystere' }) }); }
    await Donnees.oublier('divers', 'brouillonDictee');
    const ok = res.filter(r => r.a.juste), ko = res.filter(r => !r.a.juste); let xp = ok.length * 10 + (test ? 0 : ko.length * 5);
    await M.journal({ type: b.type, dictee: b.dictee || null, mots: vus.size, justes: ok.length, total: res.length, duree: b.ms + chrono.ms, papier: !!b.papier });
    if (b.entiere) await M.compter('entieres'); if (b.type === 'mystere') await M.compter('mysteres'); const montee = await M.gagner(xp);
    const mots = ko.length && !test;
    let repris = 0; const suivi = () => { s.i = ok.length + repris; s.total = res.length; s.compte = [[ok.length, ok.length > 1 ? 'justes' : 'juste', 'vert'], ...(test ? [] : [[repris, repris > 1 ? 'corrigés' : 'corrigé', 'bleu']]), [ko.length - repris, test ? 'à apprendre' : 'à reprendre', 'jaune']]; }; suivi();
    cadre(s, `<h1>${ko.length ? `${pl(ok.length, 'mot juste', 'mots justes')} sur ${res.length}` : 'Tout est juste !'}</h1>${res.some(r => r.a.article.autre) ? `<p class="note">Petit rappel des déterminants (ça ne compte pas comme une erreur) : ${res.filter(r => r.a.article.autre).map(r => ech(dit(r.c))).join(', ')}.</p>` : ''}<div class="rang c">${ok.map(r => `<span class="puce maitrise" style="font-size:19px;padding:6px 12px">${ech(dit(r.c))}</span>`).join('')}</div>${ko.length ? `<p class="exemple">${test ? `${pl(ko.length, 'mot sera appris', 'mots seront appris')} pendant les prochaines missions.` : `${pl(ko.length, 'mot mérite', 'mots méritent')} un deuxième regard.${ko.length > 1 ? ' On les reprend un par un.' : ''}`}</p>` : ''}<div class="rang c pousse"><button class="b p g" data-suite>${mots ? (ko.length > 1 ? 'Je les reprends' : 'Je le reprends') : 'Continuer'}</button></div>`); await attendre(); if (!vivant) return;
    if (mots) for (const { c, a } of ko) { suivi(); await corriger(s, c, a); if (!vivant) return; repris++; }
    await fin({ titre: ko.length ? 'Belle enquête !' : 'Enquête parfaite !', texte: test ? `${pl(ok.length, 'mot déjà su', 'mots déjà sus')} : c'est du temps gagné.` : `${pl(ok.length, 'mot juste', 'mots justes')} du premier coup${ko.length ? `, ${pl(ko.length, 'repris et corrigé', 'repris et corrigés')}` : ''}.`, xp, montee, bilan });
  }

  /* ================= carnet et badges ================= */
  function carnet() {
    const ms = Donnees.tous('mots').filter(m => m.indice != null).sort((a, b) => b.indice - a.indice), total = Donnees.tous('mots').length;
    page('Mon carnet d\'indices', `<p style="font-size:20px">Chaque mot maîtrisé dévoile un indice. Tu en as <b>${ms.length}</b> sur ${total}.</p><div class="indices">${ms.map(m => { const i = Dessins.indice(m.indice); return `<button class="indice" data-m="${m.id}">${i.svg}<span>${ech(m.cle)}</span></button>`; }).join('')}${Array.from({ length: Math.min(12, total - ms.length) }, () => `<div class="indice cache"><svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 24a10 10 0 1115 9c-4 2-5 4-5 8M32 50v1" stroke="#7fa79d" stroke-width="6" fill="none" stroke-linecap="round"/></svg>À découvrir</div>`).join('')}</div>`);
    const base = App().onclick; App().onclick = e => { base(e); const b = e.target.closest('[data-m]'); if (b) { const x = M.entreeDe(b.dataset.m); if (x) voirMot(x); } };
  }
  function badges() {
    const p = M.profil(); page('Mes badges', `<p style="font-size:20px">Ils récompensent surtout l'effort : revenir sur un mot difficile vaut autant qu'un sans-faute.</p><div class="badges">${M.BADGES.map((b, i) => `<div class="badge ${p.badges[b.id] ? '' : 'non'}">${Dessins.badge(i, !!p.badges[b.id])}<div><b>${b.nom}</b><small>${b.but}</small></div></div>`).join('')}</div>`);
  }
  return { trou, NAT, accueil, page, dictee, explication, motHtml, gras, dit, ecrireDeMemoire, fin };
})();
