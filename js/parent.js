/* Espace parent : dictées, photo, suivi, explications, sauvegarde, réglages. */
const Parent = (() => {
  const M = Moteur; let ouvert = false, onglet = 'dictees';
  const ONGLETS = { dictees: 'Dictées', ajouter: 'Ajouter', suivi: 'Suivi', mots: 'Explications', sauvegarde: 'Sauvegarde', reglages: 'Réglages', credits: 'Crédits' };

  /* ---- code d'accès ---- */
  function demanderCode(titre) {
    return new Promise(ok => {
      let c = ''; const v = document.createElement('div'); v.className = 'voile'; v.setAttribute('role', 'dialog'); v.setAttribute('aria-modal', 'true');
      v.innerHTML = `<div class="boite"><h2>${titre}</h2><div class="points">${'<i></i>'.repeat(4)}</div><div class="code">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}</button>`).join('')}<button data-x aria-label="Annuler">${ic('croix')}</button><button data-n="0">0</button><button data-e aria-label="Effacer">${ic('retour')}</button></div>${M.reglages().code ? '<button class="b s petit" data-o>Code oublié</button>' : ''}</div>`;
      const fin = r => { v.remove(); ok(r); };
      v.onclick = async e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.x !== undefined) return fin(null); if (b.dataset.o !== undefined) return fin('oublie'); if (b.dataset.e !== undefined) c = c.slice(0, -1); else c += b.dataset.n; $$('.points i', v).forEach((p, i) => p.classList.toggle('on', i < c.length)); if (c.length === 4) setTimeout(() => fin(c), 120); };
      document.body.append(v);
    });
  }
  async function entrer() {
    if (!ouvert) {
      const r = M.reglages();
      if (!r.code) { const c = await demanderCode('Choisis un code parent'); if (!c || c === 'oublie') return; await Donnees.garder('divers', { ...r, code: c }); }
      else {
        const c = await demanderCode('Code parent'); if (!c) return;
        if (c === 'oublie') { const a = 13 + (Math.random() * 6 | 0), b = 14 + (Math.random() * 5 | 0), q = await fenetre(`<h2>Question d'adulte</h2><label class="champ">Combien font ${a} × ${b} ?<input name="r" inputmode="numeric" autocomplete="off"></label>`, [['Valider', 'ok', 'p'], ['Annuler', 'non']]); if (q.v !== 'ok' || +q.champs.r !== a * b) { if (q.v === 'ok') bandeau('Ce n\'est pas le bon résultat.'); return; } await Donnees.garder('divers', { ...r, code: '' }); bandeau('Code effacé : tu en choisiras un nouveau la prochaine fois.'); }
        else if (c !== r.code) return bandeau('Ce n\'est pas le bon code.');
      }
      ouvert = true;
    }
    aller(Donnees.un('divers', 'brouillonFiche') ? 'ajouter' : 'dictees');
  }
  function cadre(corps) {
    ecran(`<div class="page"><header><button class="rond" data-sortir aria-label="Retour au jeu">${ic('retour')}</button><h1>Espace parent</h1></header><nav class="onglets">${Object.entries(ONGLETS).map(([k, v]) => `<button data-o="${k}" class="${k === onglet ? 'on' : ''}" ${k === onglet ? 'aria-current="page"' : ''}>${v}</button>`).join('')}</nav><main>${corps}</main></div>`);
    App().onkeydown = null; App().onclick = e => { const o = e.target.closest('[data-o]'); if (o) return aller(o.dataset.o); if (e.target.closest('[data-sortir]')) { ouvert = false; Rapport.oublierPhoto(); OCR.finir(); Jeu.accueil(); } };
    $('.onglets .on').scrollIntoView({ block: 'nearest', inline: 'center' });
  }
  const sur = f => { const b = App().onclick; App().onclick = e => { b(e); f(e); }; };
  const aller = o => { onglet = o; ({ dictees, ajouter, suivi, mots, sauvegarde, reglages, credits })[o](); };

  /* ---- liste des dictées ---- */
  function rappel() {
    const s = Donnees.un('divers', 'export')?.quand, n = Donnees.tous('journal').length, j = s ? Math.floor((Date.now() - s) / 864e5) : null;
    if (!n && j === null) return ''; if (j !== null && j < 7) return '';
    return `<div class="alerte rang"><span style="flex:1 1 260px">${j === null ? 'La progression n\'a encore jamais été copiée dans un fichier.' : `La dernière sauvegarde a ${j} jours.`} C'est la seule protection si le navigateur est vidé.</span><button class="b l petit" data-o="sauvegarde">Sauvegarder</button></div>`;
  }
  function dictees() {
    const ds = M.dictees().reverse();
    cadre(`${rappel()}<div class="rang"><button class="b p" data-o="ajouter">${ic('photo')}Ajouter une dictée</button></div>${ds.map(d => { const st = d.entrees.map(e => M.statut(M.mot(e.motId))), n = k => st.filter(x => x === k).length; return `<div class="bloc"><div class="rang"><h2 style="flex:1">Dictée ${ech(d.numero)} : ${ech(d.theme)}</h2>${d.ancienne ? '<span class="puce" style="background:var(--menthe)">Ancienne, en révision</span>' : ''}</div><div class="rang">${Object.entries(M.STATUTS).map(([k, v]) => `<span class="puce ${k}">${v} : ${n(k)}</span>`).join('')}</div><p class="note">${d.entrees.length} mots. ${d.dateControle ? `Contrôle : ${Jour.joli(d.dateControle)}.` : 'Pas de date de contrôle.'}</p><div class="rang"><button class="b petit" data-mod="${d.id}">${ic('plume')}Modifier</button><button class="b petit" data-sup="${d.id}">${ic('poubelle')}Supprimer</button></div></div>`; }).join('') || '<p>Aucune dictée pour l\'instant.</p>'}`);
    sur(async e => {
      const m = e.target.closest('[data-mod]'), s = e.target.closest('[data-sup]');
      if (m) { const d = Donnees.un('dictees', m.dataset.mod); validation({ id: d.id, numero: d.numero, theme: d.theme, dateControle: d.dateControle, ancienne: d.ancienne, entrees: d.entrees.map(x => ({ id: x.id, cat: x.cat, texte: Fiche.texte(x) })) }); }
      if (s) { const d = Donnees.un('dictees', s.dataset.sup), r = await fenetre(`<h2>Supprimer la dictée ${ech(d.numero)} ?</h2><p>La progression de ses mots est gardée : si un mot revient dans une autre fiche, il la retrouvera.</p>`, [['Garder', 'non', 'p'], ['Supprimer', 'oui']]); if (r.v === 'oui') { await Donnees.oublier('dictees', d.id); dictees(); } }
    });
  }

  /* ---- ajout par photo ---- */
  let ph = null;
  function ajouter() {
    const b = Donnees.un('divers', 'brouillonFiche');
    cadre(`${b ? `<div class="alerte rang"><span style="flex:1 1 240px">Une fiche est en attente de validation (${b.fiche.entrees.length} mots).</span><button class="b p petit" data-rep>Reprendre</button><button class="b petit" data-jeter>Abandonner</button></div>` : ''}<div class="bloc"><h2>Ajouter la dictée de la semaine</h2><p>Prends la fiche en photo, bien à plat, avec tout le tableau visible. La photo est lue sur la tablette : elle n'est ni envoyée, ni gardée.</p><div class="rang"><label class="b p g">${ic('photo')}Prendre une photo<input type="file" accept="image/*" capture="environment" hidden data-f></label><label class="b g">Choisir une image<input type="file" accept="image/*" hidden data-f></label></div><p class="note">Pas de photo sous la main ?</p><div class="rang"><button class="b petit" data-main>${ic('plume')}Saisir les mots à la main</button></div></div>${Rapport.liste().length ? `<div class="bloc"><h2>Une photo mal lue ?</h2><p>Choisis la lecture concernée pour préparer un rapport à copier.</p><div class="liste">${Rapport.liste().map(l => `<button class="lig" style="text-align:left" data-lec="${l.id}"><span class="nom">${new Date(l.date).toLocaleString('fr-FR', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' })}</span><span class="note">${l.erreur ? 'Lecture interrompue' : `${pl(l.lu.length, 'mot lu', 'mots lus')}${l.ecarts ? `, ${pl(Rapport.nombre(l.ecarts), 'correction')}` : ''}`}</span></button>`).join('')}</div></div>` : ''}`);
    $$('[data-f]').forEach(i => i.onchange = () => i.files[0] && recevoir(i.files[0]));
    sur(async e => {
      const lec = e.target.closest('[data-lec]'); if (lec) return rapport(lec.dataset.lec, ajouter);
      if (e.target.closest('[data-main]')) validation({ numero: '', theme: '', dateControle: Jour.prochainLundi(), entrees: [] });
      if (e.target.closest('[data-rep]')) validation(b.fiche);
      if (e.target.closest('[data-jeter]')) { await Donnees.oublier('divers', 'brouillonFiche'); ajouter(); }
    });
    OCR.pret().catch(() => {}); Lexique.tout().catch(() => {});
  }
  const attente = (t, n = '') => { cadre(`<div class="bloc" style="justify-items:center;text-align:center;padding:50px 20px">${Dessins.portrait()}<h2>${t}</h2><p class="note" id="att">${n}</p><div class="xp" style="background:var(--menthe);width:min(420px,100%)"><i id="jauge" style="width:4%;background:var(--corail)"></i></div></div>`); return p => { const j = $('#jauge'); if (j) j.style.width = 4 + p * 96 + '%'; }; };
  const souffle = () => new Promise(r => setTimeout(r, 40));
  const echec = (e, quoi, id) => { console.error(e); cadre(`<div class="bloc"><h2>${quoi}</h2><p>${ech(e.message || e)}</p><div class="rang"><button class="b p" data-o="ajouter">Réessayer</button>${id ? '<button class="b" data-rap>Préparer un rapport</button>' : ''}</div></div>`); sur(x => { if (x.target.closest('[data-rap]')) rapport(id); }); };
  async function recevoir(f) {
    attente('Je regarde la photo…', 'Je cherche dans quel sens la lire.'); await souffle();
    Rapport.oublierPhoto(); try { ph = { c: await OCR.charger(f), q: null, manuel: 0 }; ph.taille = ph.c.origine; } catch (e) { return echec(new Error('Le format de cette image n\'est pas reconnu. Essaie une photo JPEG ou PNG.'), 'Je n\'arrive pas à ouvrir cette image'); }
    const t0 = performance.now(); try { await Lexique.tout(); ph.sens = await OCR.orientation(ph.c); ph.c = OCR.tourner(ph.c, ph.sens); } catch (e) { console.warn('orientation', e); } ph.msSens = performance.now() - t0;
    cadrage();
  }
  function cadrage() {
    cadre(`<div class="bloc"><h2>Place les 4 coins sur le tableau</h2><p>Suis le bord du tableau, colonne grise comprise. S'il y a plusieurs fiches, choisis-en une seule.</p><div class="photo"><canvas></canvas></div><div class="rang"><button class="b" data-tour>${ic('tourner')}Tourner</button><button class="b p g" data-lire>Lire les mots</button></div></div>`);
    const zone = $('.photo'), cv = $('canvas', zone), src = ph.c, l = Math.min(zone.clientWidth, 1100), hmax = Math.max(320, innerHeight * .66), e = Math.min(l / src.width, hmax / src.height), dpr = Math.min(2, devicePixelRatio || 1), g = cv.getContext('2d');
    cv.width = src.width * e * dpr; cv.height = src.height * e * dpr; cv.style.width = src.width * e + 'px'; cv.style.height = src.height * e + 'px'; const k = e * dpr, fond = OCR.reduire(src, Math.max(cv.width, cv.height));
    ph.q ||= [[.12, .2], [.88, .2], [.88, .8], [.12, .8]].map(([x, y]) => ({ x: x * src.width, y: y * src.height })); const q = ph.q; let pris = -1, dec = null;
    const dessine = () => {
      g.drawImage(fond, 0, 0, cv.width, cv.height); g.save(); g.fillStyle = '#04181d99'; g.beginPath(); g.rect(0, 0, cv.width, cv.height); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x * k, p.y * k)); g.closePath(); g.fill('evenodd'); g.strokeStyle = '#ff6f59'; g.lineWidth = 4 * dpr; g.beginPath(); q.forEach((p, i) => g[i ? 'lineTo' : 'moveTo'](p.x * k, p.y * k)); g.closePath(); g.stroke();
      q.forEach((p, i) => { g.beginPath(); g.arc(p.x * k, p.y * k, (i === pris ? 9 : 19) * dpr, 0, 7); g.fillStyle = i === pris ? '#ffd972' : '#ff6f59cc'; g.fill(); g.lineWidth = 3 * dpr; g.strokeStyle = '#fff'; g.stroke(); });
      if (pris >= 0) { const p = q[pris], r = 74 * dpr, X = p.x * k < cv.width / 2 ? cv.width - r - 10 : r + 10, Y = r + 10, z = r / 2.6 / k * dpr; g.beginPath(); g.arc(X, Y, r, 0, 7); g.clip(); g.fillStyle = '#04181d'; g.fillRect(X - r, Y - r, 2 * r, 2 * r); g.drawImage(src, p.x - z, p.y - z, 2 * z, 2 * z, X - r, Y - r, 2 * r, 2 * r); g.strokeStyle = '#ff6f59'; g.lineWidth = 2 * dpr; g.beginPath(); g.moveTo(X - r, Y); g.lineTo(X + r, Y); g.moveTo(X, Y - r); g.lineTo(X, Y + r); g.stroke(); }
      g.restore();
    };
    const pos = ev => { const r = cv.getBoundingClientRect(); return { x: (ev.clientX - r.left) / e, y: (ev.clientY - r.top) / e }; };
    zone.onpointerdown = ev => { const p = pos(ev); let m = 1e9; q.forEach((c, i) => { const d = Math.hypot(c.x - p.x, c.y - p.y); if (d < m) { m = d; pris = i; } }); if (m * e > 90) { pris = -1; return; } dec = { x: q[pris].x - p.x, y: q[pris].y - p.y }; zone.setPointerCapture(ev.pointerId); dessine(); };
    zone.onpointermove = ev => { if (pris < 0) return; const p = pos(ev); q[pris].x = Math.max(0, Math.min(src.width, p.x + dec.x)); q[pris].y = Math.max(0, Math.min(src.height, p.y + dec.y)); dessine(); };
    zone.onpointerup = zone.onpointercancel = () => { pris = -1; dessine(); }; dessine();
    sur(e2 => { if (e2.target.closest('[data-tour]')) { ph.c = OCR.tourner(ph.c, 1); ph.manuel++; ph.q = null; cadrage(); } if (e2.target.closest('[data-lire]')) lecture(); });
  }
  async function lecture() {
    const p = attente('Je lis les mots…', 'Quelques secondes, tout se passe dans la tablette.'); await souffle();
    const t0 = performance.now(), ici = ph; try {
      const T = OCR.redresser(ph.c, OCR.ajuster(ph.c, ph.q)), r = await OCR.lire(T, p), ent = Fiche.analyser(r.lignes), conf = new Map();
      for (const l of r.lignes) for (const m of l.mots) { const t = m.t.toLowerCase().replace(/[^a-zà-ÿœ]/g, ''); if (t) conf.set(t, Math.min(conf.get(t) ?? 100, m.c)); }
      const image = OCR.reduire(T, 1300).toDataURL('image/jpeg', .8);
      const lus = ent.map(e => ({ cat: e.cat, texte: Fiche.texte(e), lu: Fiche.texte(e), luCat: e.cat, faible: e.coupe || e.formes.some(f => (conf.get(f.mot.toLowerCase().replace(/[^a-zà-ÿœ]/g, '')) ?? 100) < 60) }));
      const lecture = await Rapport.lue(ici, r, lus, [ici.msSens, performance.now() - t0]); ph = null;
      validation({ numero: '', theme: '', dateControle: Jour.prochainLundi(), lecture, entrees: lus }, image);
    } catch (e) { const id = await Rapport.lue(ici, null, null, [ici.msSens, performance.now() - t0], e).catch(() => null); echec(e, 'La lecture n\'a pas abouti', id); }
  }

  /* ---- validation : rien n'entre dans le jeu sans elle ---- */
  async function validation(f, image) {
    onglet = f.id ? 'dictees' : 'ajouter'; attente('Je compare avec le dictionnaire…'); await Lexique.tout().catch(() => {});
    cadre(`<div class="bloc"><h2>${f.id ? 'Modifier la dictée' : 'Vérifie les mots'}</h2><div class="grille"><label class="champ">Numéro de la dictée<input name="numero" inputmode="numeric" value="${ech(f.numero)}" autocomplete="off"></label><label class="champ">Thème<input name="theme" value="${ech(f.theme)}" autocomplete="off"></label><label class="champ">Date du contrôle (facultatif)<input name="dateControle" type="date" value="${ech(f.dateControle || '')}"></label></div><label class="rang" style="font-size:17px"><input type="checkbox" name="ancienne" style="width:26px;height:26px" ${f.ancienne ? 'checked' : ''}>Dictée déjà faite à l'école : aller directement aux révisions</label></div>
      <div class="${image ? 'val' : ''}">${image ? `<div class="im"><img src="${image}" alt="Photo du tableau"></div>` : ''}<div style="display:grid;gap:16px" id="cats"></div></div><div id="bilan"></div><div class="rang"><button class="b p g" data-ok>${ic('ok')}Valider la dictée</button><button class="b" data-annule>Annuler</button>${f.lecture ? '<button class="b s" data-rap>La photo a été mal lue ?</button>' : ''}</div>`);
    const cats = $('#cats');
    const ligne = x => `<div class="ent" data-id="${ech(x.id || '')}" data-lu="${ech(x.lu || '')}" data-lucat="${ech(x.luCat || '')}" ${x.faible ? 'data-faible' : ''}><input class="c" value="${ech(x.texte)}" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Mot"><select class="c" aria-label="Catégorie">${Object.entries({ nom: 'Nom', verbe: 'Verbe', adjectif: 'Adjectif', invariable: 'Invariable' }).map(([k, v]) => `<option value="${k}" ${k === x.cat ? 'selected' : ''}>${v}</option>`).join('')}</select><button class="rond" style="background:var(--menthe);color:var(--encre);width:46px;height:46px" data-del aria-label="Supprimer">${ic('poubelle')}</button><div class="prop" hidden></div></div>`;
    cats.innerHTML = Object.entries(M.CATS).map(([k, n]) => `<div class="bloc" data-cat="${k}"><h3>${n} (<span class="nb"></span>)</h3><div class="ents" style="display:grid;gap:6px">${f.entrees.filter(e => e.cat === k).map(ligne).join('')}</div><div><button class="b petit" data-plus="${k}">${ic('plus')}Ajouter</button></div></div>`).join('');
    const lire = () => ({ id: f.id, lecture: f.lecture, numero: $('[name=numero]').value, theme: $('[name=theme]').value, dateControle: $('[name=dateControle]').value || null, ancienne: $('[name=ancienne]').checked, entrees: $$('.ent').map(l => ({ id: l.dataset.id || undefined, lu: l.dataset.lu || undefined, luCat: l.dataset.lucat || undefined, texte: $('input', l).value.trim(), cat: $('select', l).value })) });
    let minuteur; const brouillon = () => { clearTimeout(minuteur); minuteur = setTimeout(() => { if (!f.id && $('#cats')) Donnees.garder('divers', { id: 'brouillonFiche', fiche: lire() }); }, 400); };
    function verifier(l) {
      const t = $('input', l).value.trim(), e = t && Fiche.entree(t), p = $('.prop', l), pb = [];
      if (e) for (const x of e.formes) { const cle = x.mot; if (Biblio.fiche(cle) || Lexique.connu(cle)) continue; const parts = cle.split(/[ '-]/).filter(Boolean); if (parts.length > 1 && parts.every(m => m.length < 3 || Lexique.connu(m))) continue; pb.push(x); }
      const faible = l.hasAttribute('data-faible'), ac = e && l.dataset.lu === t ? e.formes.find(x => /[îû]/.test(x.mot) && !/^(m[uû]r|s[uû]r|d[uû]|je[uû]ne|cr[uû])$/.test(x.mot) && Lexique.jumelles(x.mot).length) : null;
      l.classList.toggle('doute', !t || pb.length > 0 || faible || !!ac); p.hidden = !(pb.length || faible || ac);
      if (pb.length) p.innerHTML = pb.map(x => { const pr = Lexique.proches(x.mot); return `<span>« ${ech(x.mot)} » n'est pas dans le dictionnaire.${pr.length ? ' Peut-être :' : ''}</span>${pr.map(m => `<button class="b petit" data-de="${ech(x.mot)}" data-par="${ech(m)}">${ech(m)}</button>`).join('')}<button class="b s petit" data-garde>C'est correct</button>`; }).join(''); else if (ac) p.innerHTML = `<span>Y a-t-il vraiment un accent sur la fiche ?</span><button class="b petit" data-de="${ech(ac.mot)}" data-par="${ech(ac.mot.replace(/î/g, 'i').replace(/û/g, 'u'))}">${ech(ac.mot.replace(/î/g, 'i').replace(/û/g, 'u'))}</button><button class="b s petit" data-garde>Oui, ${ech(ac.mot)}</button>`; else if (faible) p.innerHTML = '<span>Lecture incertaine : compare avec la photo.</span><button class="b s petit" data-garde>C\'est correct</button>';
    }
    function compte() { $$('[data-cat]').forEach(b => { $('.nb', b).textContent = $$('.ent', b).length; }); const d = $$('.ent.doute').length, n = $$('.ent').length; $('#bilan').innerHTML = `<div class="alerte ${d ? '' : 'bien'}">${n} mots. ${d ? `${d} à vérifier, en jaune.` : 'Tous sont reconnus. Compare quand même avec la fiche avant de valider.'}</div>`; }
    $$('.ent').forEach(verifier); compte(); brouillon();
    $('main').oninput = e => { const l = e.target.closest('.ent'); if (l && e.target.matches('input')) { l.removeAttribute('data-faible'); clearTimeout(l.m); l.m = setTimeout(() => { verifier(l); compte(); }, 500); } brouillon(); };
    $('main').onchange = e => { if (e.target.matches('.ent select')) { const l = e.target.closest('.ent'); $(`[data-cat=${e.target.value}] .ents`).append(l); compte(); } brouillon(); };
    sur(async e => {
      const l = e.target.closest('.ent');
      if (e.target.closest('[data-del]')) { l.remove(); compte(); brouillon(); }
      const p = e.target.closest('[data-plus]'); if (p) { const z = $('.ents', p.closest('.bloc')); z.insertAdjacentHTML('beforeend', ligne({ texte: '', cat: p.dataset.plus })); $('input', z.lastElementChild).focus(); compte(); }
      const r = e.target.closest('[data-par]'); if (r) { const i = $('input', l); i.value = i.value.replace(r.dataset.de, r.dataset.par); l.removeAttribute('data-faible'); verifier(l); compte(); brouillon(); }
      if (e.target.closest('[data-garde]')) { l.removeAttribute('data-faible'); l.classList.remove('doute'); $('.prop', l).hidden = true; compte(); }
      if (e.target.closest('[data-rap]')) { clearTimeout(minuteur); const v = lire(); await Donnees.garder('divers', { id: 'brouillonFiche', fiche: v }); await Rapport.conclure(f.lecture, v.entrees); return rapport(f.lecture, () => validation(v, image)); }
      if (e.target.closest('[data-annule]')) { clearTimeout(minuteur); if (!f.id) { const r2 = await fenetre('<h2>Abandonner cette fiche ?</h2>', [['Continuer la vérification', 'non', 'p'], ['Abandonner', 'oui']]); if (r2.v !== 'oui') return; await Donnees.oublier('divers', 'brouillonFiche'); } dictees2(); }
      if (e.target.closest('[data-ok]')) {
        const v = lire(), ent = v.entrees.filter(x => x.texte).map(x => ({ ...Fiche.entree(x.texte, x.cat), id: x.id })); if (!ent.length) return bandeau('Il faut au moins un mot.');
        if (!v.numero && !v.theme) { $('[name=numero]').focus(); return bandeau('Indique le numéro ou le thème de la dictée.'); }
        const meme = !f.id && v.numero && M.dictees().find(d => d.numero === v.numero.trim()); if (meme) { const r3 = await fenetre(`<h2>La dictée ${ech(v.numero)} existe déjà</h2><p>${ech(meme.theme)}. Que veux-tu faire ?</p>`, [['La remplacer', 'rempl', 'p'], ['En ajouter une autre', 'autre'], ['Revenir', 'non']]); if (r3.v === 'non') return; if (r3.v === 'rempl') v.id = meme.id; }
        clearTimeout(minuteur); const d = await M.enregistrerDictee({ ...v, entrees: ent }); await Donnees.oublier('divers', 'brouillonFiche'); bandeau(`Dictée ${d.numero} enregistrée : ${d.entrees.length} mots.`); dictees2();
        const rl = f.lecture && await Rapport.conclure(f.lecture, v.entrees), nb = rl ? Rapport.nombre(rl.ecarts) : 0;
        if (nb) { const q = await fenetre(`<h2>Aider à améliorer la lecture ?</h2><p>Tu as fait <b>${pl(nb, 'correction')}</b> sur cette photo. Le jeu peut préparer un rapport à copier, pour que ce soit mieux la prochaine fois.</p>`, [['Préparer le rapport', 'oui', 'p'], ['Non merci', 'non']]); if (q.v === 'oui') return rapport(f.lecture); } if (f.lecture) Rapport.oublierPhoto();
      }
    });
  }
  /* ---- rapport de lecture ---- */
  function rapport(id, retour) {
    const l = Rapport.lecture(id); if (!l) return ajouter(); onglet = 'ajouter'; const av = Rapport.aPhoto(id);
    cadre(`<div class="bloc"><h2>Rapport de lecture</h2><p>Copie ce rapport et colle-le dans ta conversation avec Claude, avec la photo si tu peux : c'est elle qui aide le plus. Rien n'est envoyé automatiquement.</p>
      <label class="champ">Qu'est-ce qui n'allait pas ? (facultatif)<textarea id="rq" rows="2" placeholder="Par exemple : une ligne entière a été oubliée"></textarea></label>
      <div class="rang"><button class="b p g" data-cop>1. Copier le rapport</button>${av ? `<button class="b g" data-img>${ic('photo')}2. Enregistrer la photo</button>` : ''}<button class="b" data-ret>${retour ? 'Retour' : 'Terminer'}</button></div>
      <p class="note">${av ? 'La photo s\'enregistre dans les téléchargements de la tablette. Vérifie qu\'on n\'y voit ni nom ni visage avant de la partager.' : 'La photo n\'est plus en mémoire, car le jeu ne la garde jamais. Si tu l\'as encore dans ta galerie, joins-la.'}</p>
      <pre id="rt" style="margin:0;white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.45 monospace;background:var(--menthe);border-radius:14px;padding:14px;user-select:text;-webkit-user-select:text;max-height:44vh;overflow:auto"></pre></div>`);
    const maj = () => { $('#rt').textContent = Rapport.texte(l, $('#rq').value); }; maj(); $('#rq').oninput = maj;
    sur(async e => {
      if (e.target.closest('[data-cop]')) bandeau(await Rapport.copier($('#rt').textContent) ? 'Rapport copié. Tu peux le coller dans la conversation.' : 'La copie est bloquée ici : appuie longuement sur le texte pour le sélectionner.');
      if (e.target.closest('[data-img]')) { try { if (await Fichiers.enregistrer(`photo-lecture-${l.date.slice(0, 10)}.jpg`, await Rapport.image(), 'image/jpeg') !== false) bandeau('Photo enregistrée dans les téléchargements.'); } catch (x) { console.warn(x); bandeau('La photo n\'a pas pu être enregistrée.'); } }
      if (e.target.closest('[data-ret]')) { if (retour) return retour(); Rapport.oublierPhoto(); dictees2(); }
    });
  }
  const dictees2 = () => { onglet = 'dictees'; dictees(); };

  /* ---- suivi ---- */
  function suivi() {
    const ms = Donnees.tous('mots').filter(m => M.entreeDe(m.id)), j = Donnees.tous('journal'), n = k => ms.filter(m => M.statut(m) === k).length, err = {}; ms.forEach(m => Object.entries(m.erreurs || {}).filter(([k]) => k !== 'article').forEach(([k, v]) => { err[k] = (err[k] || 0) + v; }));
    const t = l => Math.round(l.reduce((a, s) => a + (s.duree || 0), 0) / 6e4), sem = j.filter(s => s.jour > Jour.plus(-7)), top = Object.entries(err).sort((a, b) => b[1] - a[1]), max = Math.max(1, ...top.map(x => x[1]));
    const frag = ms.filter(m => m.rates > 0 && M.statut(m) !== 'maitrise').sort((a, b) => b.rates - a.rates || a.boite - b.boite).slice(0, 15), mait = ms.filter(m => M.statut(m) === 'maitrise');
    const TY = { apprendre: 'Apprentissage', revision: 'Révision', dictee: 'Dictée', mystere: 'Dictée mystère', decouverte: 'Test rapide', affaire: 'Affaire de la nuit', arcade: 'Mini-jeu' };
    cadre(`<div class="bloc"><h2>${mait.length} mots maîtrisés sur ${ms.length}</h2><div class="rang">${Object.entries(M.STATUTS).map(([k, v]) => `<span class="puce ${k}">${v} : ${n(k)}</span>`).join('')}</div><p>Temps passé : <b>${t(sem)} min</b> ces 7 derniers jours, ${t(j)} min depuis le début.</p><p class="note">Un mot est maîtrisé après trois réussites espacées sur plusieurs jours (deux pour un mot déjà vu à l'école).</p></div>
      <div class="bloc"><h2>Erreurs les plus fréquentes</h2>${top.length ? `<div class="barres">${top.map(([k, v]) => `<div><span>${M.TYPES[k] || k}</span><i style="width:${100 * v / max}%"></i><b>${v}</b></div>`).join('')}</div>` : '<p>Rien à signaler pour l\'instant.</p>'}</div>
      <div class="bloc"><h2>Mots fragiles</h2>${frag.length ? `<div class="liste">${frag.map(m => `<div class="lig"><span class="nom">${ech(Fiche.texte(M.entreeDe(m.id)))}</span><span class="puce ${M.statut(m)}">${M.STATUTS[M.statut(m)]}</span><span class="note">${pl(m.rates, 'erreur')}, ${pl(m.justes, 'réussite')}</span></div>`).join('')}</div>` : '<p>Aucun mot fragile.</p>'}</div>
      <div class="bloc"><h2>Mots maîtrisés</h2><p>${mait.map(m => ech(m.cle)).join(', ') || 'Les premiers arrivent après quelques jours de révision.'}</p></div>
      <div class="bloc"><h2>Dernières séances</h2><div class="liste">${j.sort((a, b) => b.quand - a.quand).slice(0, 12).map(s => `<div class="lig"><span class="nom">${TY[s.type] || s.type}${s.papier ? ' sur papier' : ''}</span><span>${s.justes} sur ${s.total}</span><span class="note">${Jour.joli(s.jour)}, ${Math.max(1, Math.round(s.duree / 6e4))} min</span></div>`).join('') || '<p>Aucune séance pour l\'instant.</p>'}</div></div>`);
  }

  /* ---- explications ---- */
  const NIV = { 0: 'Ta version', 1: 'Rédigée', 2: 'Règle automatique', 3: 'Sans règle' };
  function mots() {
    const l = [...new Map(M.dictees().flatMap(d => d.entrees).flatMap(e => e.formes.map(f => [f.mot, { mot: f.mot, cat: e.cat, article: f.article }]))).values()].sort((a, b) => a.mot.localeCompare(b.mot, 'fr')), x = l.map(m => ({ ...m, e: Biblio.expliquer(m.mot, m.cat, m.article) })), n = k => x.filter(m => m.e.niveau === k).length;
    cadre(`<div class="bloc"><h2>Explications des mots</h2><p>La bibliothèque contient <b>${Biblio.taille}</b> explications rédigées à la main. Elle n'est pas encore complète : pour les autres mots, le jeu utilise ses règles automatiques, ou propose de photographier le mot.</p><div class="rang">${Object.keys(NIV).map(k => `<span class="puce" style="background:var(--menthe)">${NIV[k]} : ${n(+k)}</span>`).join('')}</div><label class="champ">Chercher un mot, même hors des dictées<input id="ch" autocomplete="off" autocapitalize="off" spellcheck="false"></label></div><div class="liste" id="lm"></div>`);
    const rend = q => { const t = q.trim(), r = t ? x.filter(m => m.mot.toLowerCase().startsWith(t.toLowerCase())) : x; if (t.length > 1 && !x.some(m => m.mot.toLowerCase() === t.toLowerCase()) && (Biblio.fiche(t) || Lexique.connu(t))) { const g = Lexique.info(t)?.nature || ''; const cat = /^NOM/.test(g) ? 'nom' : /^VER|AUX/.test(g) ? 'verbe' : /^ADJ/.test(g) ? 'adjectif' : 'invariable'; r.unshift({ mot: t, cat, e: Biblio.expliquer(t, cat) }); } $('#lm').innerHTML = r.map(m => `<button class="lig" style="text-align:left;background:#fff" data-m="${ech(m.mot)}" data-c="${m.cat}" data-ar="${ech(m.article || '')}"><span class="nom">${ech(m.mot)}</span><span class="puce" style="background:var(--menthe)">${NIV[m.e.niveau]}</span><span style="flex:1 1 100%;font-size:16px">${ech(m.e.texte)}${m.e.phrase ? `<br><i>${ech(m.e.phrase)}</i>` : ''}</span></button>`).join('') || '<p>Aucun mot trouvé.</p>'; };
    rend(''); $('#ch').oninput = e => rend(e.target.value); Lexique.tout().catch(() => {});
    sur(async e => {
      const b = e.target.closest('[data-m]'); if (!b) return; const mot = b.dataset.m, z = Biblio.expliquer(mot, b.dataset.c, b.dataset.ar), perso = Donnees.un('perso', mot);
      const r = await fenetre(`<h2>${ech(mot)}</h2><label class="champ">Explication<textarea name="texte" rows="5">${ech(z.niveau === 3 && !perso?.texte ? '' : z.texte)}</textarea></label><label class="champ">Phrase d'exemple (avec le mot et son déterminant)<textarea name="phrase" rows="2">${ech(z.porteuse ? '' : z.phrase)}</textarea></label>`, [['Enregistrer', 'ok', 'p'], ...(perso ? [['Revenir à la version du jeu', 'orig']] : []), ['Annuler', 'non']], true);
      if (r.v === 'ok') { const base = Biblio.fiche(mot), t = r.champs.texte.trim(), p = r.champs.phrase.trim(); const auto = z.niveau === 0 ? null : z.texte; await Donnees.garder('perso', { id: mot, texte: t && t !== auto ? t : (perso?.texte && t === perso.texte ? t : ''), phrase: p && p !== z.phrase || perso?.phrase ? p : '' }); if (p && !p.toLowerCase().includes(mot.toLowerCase())) bandeau('Enregistré. Attention : la phrase ne contient pas le mot.'); mots(); }
      if (r.v === 'orig') { await Donnees.oublier('perso', mot); mots(); }
    });
  }

  /* ---- sauvegarde ---- */
  async function sauvegarde() {
    const s = Donnees.un('divers', 'export')?.quand, p = await Donnees.persistance(true);
    cadre(`<div class="bloc"><h2>Copier la progression dans un fichier</h2><p>Un seul bouton : le fichier contient les dictées, la progression, les récompenses, les réglages et tes corrections. Garde-le sur ton téléphone ou dans tes documents.</p><p><b>${s ? `Dernière sauvegarde : ${new Date(s).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}` : 'Aucune sauvegarde pour l\'instant'}</b></p><div class="rang"><button class="b p g" data-exp>Créer la sauvegarde</button></div></div>
      <div class="bloc"><h2>Reprendre une sauvegarde</h2><p>Le contenu du fichier s'affiche d'abord. Rien n'est changé sans ton accord.</p><div class="rang"><label class="b">Choisir le fichier<input type="file" id="imp" accept=".json,application/json" hidden></label></div></div>
      <div class="bloc"><h2>Stockage de la tablette</h2><p>${Donnees.memoireSeule ? '<b>Le navigateur refuse d\'enregistrer ici.</b> La progression disparaitra à la fermeture : évite la navigation privée.' : { accorde: 'Protégé : le navigateur s\'engage à ne pas effacer les données tout seul.', refuse: 'Non protégé : le navigateur pourrait effacer les données s\'il manque de place. Installer le jeu sur l\'écran d\'accueil aide à obtenir la protection.', inconnu: 'Le navigateur ne dit pas si les données sont protégées.' }[p]} La copie dans un fichier reste ta vraie sécurité.</p></div>`);
    $('#imp').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { await importer(await f.text()); } catch (x) { fenetre(`<h2>Import impossible</h2><p>${ech(x.message)}</p><p>Rien n'a été modifié.</p>`, [['Fermer', 'x', 'p']]); } e.target.value = ''; };
    sur(async e => {
      if (!e.target.closest('[data-exp]')) return; const x = JSON.stringify(Donnees.exporter()), nom = `agence-minuit-${Jour.de()}.json`;
      try { if (await Fichiers.enregistrer(nom, x) === false) return; await Donnees.garder('divers', { id: 'export', quand: Date.now() }); bandeau('Sauvegarde créée. Vérifie qu\'elle est bien dans tes téléchargements.'); sauvegarde(); } catch (err) { console.warn(err); fenetre('<h2>Le fichier n\'a pas pu être créé</h2><p>Le navigateur l\'a refusé ou tu as annulé. Tu peux réessayer.</p>', [['Fermer', 'x', 'p']]); }
    });
  }
  async function importer(texte) {
    const s = Donnees.lireFichier(texte), r = Donnees.resume(s), i = Donnees.resume(Donnees.exporter());
    const q = await fenetre(`<h2>Contenu de la sauvegarde</h2><p>Créée le <b>${new Date(r.date).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}</b></p><p><b>${pl(r.dictees, 'dictée')}</b>, <b>${pl(r.mots, 'mot')}</b> dont ${r.maitrises} maîtrisés, ${pl(r.corrections, 'explication modifiée', 'explications modifiées')}.</p><p class="note">Sur cette tablette : ${pl(i.dictees, 'dictée')}, ${pl(i.mots, 'mot')} dont ${i.maitrises} maîtrisés.</p><p><b>Fusionner</b> garde tout et retient la version la plus récente de chaque mot. <b>Remplacer</b> efface ce qu'il y a sur cette tablette.</p>`, [['Fusionner', 'fus', 'p'], ['Remplacer', 'rem'], ['Annuler', 'non']]);
    if (q.v === 'rem') { const c = await fenetre(`<h2>Tout remplacer ?</h2><p>Les ${i.dictees} dictées et la progression de cette tablette seront effacées.</p>`, [['Annuler', 'non', 'p'], ['Oui, remplacer', 'oui']]); if (c.v !== 'oui') return; await Donnees.remplacer(s); } else if (q.v === 'fus') await Donnees.fusionner(s); else return;
    bandeau('Sauvegarde reprise.'); onglet = 'dictees'; dictees();
  }

  /* ---- réglages ---- */
  function reglages() {
    const r = M.reglages(), v = Voix.lister(), et = Voix.etat(), p = M.profil();
    cadre(`<div class="bloc"><h2>Joueuse</h2><label class="champ">Pseudo (évite le vrai prénom)<input id="ps" maxlength="24" value="${ech(p.pseudo)}" autocomplete="off"></label></div>
      <div class="bloc"><h2>Voix</h2><p>Le jeu contient ${Enregistrements.nombre.toLocaleString('fr-FR')} mots et phrases enregistrés avec une voix naturelle. Pour un mot absent de ces enregistrements, c'est la voix de la tablette qui parle.</p><div class="alerte ${et === 'locale' ? 'bien' : ''}">Voix de secours : ${{ locale: 'une voix française est installée sur la tablette, utilisable sans Internet.', enligne: 'la voix française de la tablette a besoin d\'Internet. Installe une voix pour jouer hors ligne.', aucune: 'aucune voix française trouvée sur la tablette.', absente: 'ce navigateur ne sait pas parler. Ouvre le jeu dans Chrome.' }[et]}</div>${v.length ? `<label class="champ">Voix utilisée<select id="vx"><option value="">Voix naturelle du jeu (conseillée)</option>${v.map(x => `<option value="${ech(x.voiceURI)}" ${x.voiceURI === r.voix ? 'selected' : ''}>Tablette : ${ech(x.name)}${x.localService ? '' : ' (en ligne)'}</option>`).join('')}</select></label>` : ''}<label class="champ">Vitesse : <span id="vv">${Math.round(r.vitesse * 100)} %</span><input id="vi" type="range" min="0.5" max="1.2" step="0.05" value="${r.vitesse}" style="padding:0;border:0"></label><div class="rang"><button class="b" data-essai>${ic('son')}Essayer</button><button class="b" data-essai2>${ic('son')}Voix de secours</button></div><details><summary>Améliorer la voix de secours de la tablette</summary><ol style="line-height:1.7"><li>Dans le Play Store, mets à jour « Services vocaux Google » (Speech Services by Google).</li><li>Ouvre les Paramètres de la tablette et cherche « synthèse vocale ».</li><li>Comme moteur préféré, choisis celui de Google, puis touche la roue dentée à côté.</li><li>Touche « Installer les données vocales », puis « Français (France) » : télécharge la voix, écoute les différentes voix proposées et garde ta préférée.</li><li>Ferme complètement Chrome, rouvre le jeu et reviens ici.</li></ol><p class="note">Les noms des menus peuvent changer un peu selon la tablette.</p></details></div>
      <div class="bloc"><h2>Sons du jeu</h2><label class="rang"><input type="checkbox" id="so" style="width:26px;height:26px" ${r.sons === false ? '' : 'checked'}>Bruitages</label><label class="rang"><input type="checkbox" id="mu" style="width:26px;height:26px" ${r.musique === false ? '' : 'checked'}>Musique pendant les jeux d'action</label></div><div class="bloc"><h2>Séances</h2><label class="champ">Apprentissage d'une nouvelle fiche<select id="ry"><option value="tout" ${r.rythme !== 'etale' ? 'selected' : ''}>Toute la fiche d'un coup, avec pauses possibles</option><option value="etale" ${r.rythme === 'etale' ? 'selected' : ''}>Répartie en petites missions sur plusieurs jours</option></select></label><label class="champ">Durée d'une petite mission<select id="du"><option value="5" ${r.duree <= 6 ? 'selected' : ''}>Environ 5 minutes (4 mots)</option><option value="8" ${r.duree > 6 ? 'selected' : ''}>Environ 8 minutes (5 mots)</option></select></label></div>
      <div class="bloc"><h2>Code parent</h2><div class="rang"><button class="b" data-code>Changer le code</button></div></div><div class="bloc"><h2>Hors ligne</h2><p id="hl">${ech(HorsLigne.texte())}</p><p class="note">L'Agence Minuit, version ${self.VERSION}</p></div>`);
    const maj = o => Donnees.garder('divers', { ...M.reglages(), ...o });
    $('#ps').onchange = e => Donnees.garder('divers', { ...M.profil(), pseudo: e.target.value.trim() || 'Agent Lune' }); if ($('#vx')) $('#vx').onchange = e => maj({ voix: e.target.value }); $('#vi').oninput = e => { $('#vv').textContent = Math.round(e.target.value * 100) + ' %'; }; $('#vi').onchange = e => maj({ vitesse: +e.target.value }); $('#so').onchange = e => maj({ sons: e.target.checked }); $('#mu').onchange = e => maj({ musique: e.target.checked }); $('#ry').onchange = e => maj({ rythme: e.target.value }); $('#du').onchange = e => maj({ duree: +e.target.value });
    sur(async e => { if (e.target.closest('[data-essai]')) Voix.dire(['une tapisserie', 'La reine brode une grande tapisserie.', 'une tapisserie']); if (e.target.closest('[data-essai2]')) Voix.dire(['Voici la voix de la tablette, utilisée en secours.']); if (e.target.closest('[data-code]')) { const c = await demanderCode('Nouveau code parent'); if (c && c !== 'oublie') { await maj({ code: c }); bandeau('Code changé.'); } } });
  }
  function credits() {
    cadre(`<div class="bloc"><h2>L'Agence Minuit</h2><p>Version ${self.VERSION}. Jeu familial, sans publicité, sans achat, sans compte et sans intelligence artificielle : tout fonctionne avec les fichiers livrés.</p><h3>Dictionnaire</h3><p>Données tirées de <b>Lexique 3.83</b>, de Boris New et Christophe Pallier, www.lexique.org, sous licence Creative Commons Attribution, partage dans les mêmes conditions 4.0 (CC BY-SA 4.0, creativecommons.org/licenses/by-sa/4.0). Le fichier a été modifié : champs réduits, graphies en « œ » rétablies, homophones et familles recalculés, mots inadaptés marqués. Le dictionnaire adapté (dossier data/lex) est distribué sous la même licence.</p><p class="note">New, B., Pallier, C., Brysbaert, M., Ferrand, L. (2004). Lexique 2 : A New French Lexical Database. Behavior Research Methods, Instruments, &amp; Computers, 36(3), 516-524.</p><h3>Voix enregistrée</h3><p>Voix de synthèse « ff_siwis » du modèle Kokoro-82M (hexgrad, licence Apache 2.0), produite une seule fois pendant la création du jeu. Elle est issue du corpus SIWIS French Speech Synthesis Database (Honnet, Lazaridis, Garner, Yamagishi, Idiap et université d'Édimbourg, licence CC BY 4.0).</p><h3>Lecture des fiches</h3><p>Tesseract.js 7 et Tesseract OCR, avec les données de langue française, licence Apache 2.0.</p><h3>Polices</h3><p>Andika (SIL International), pensée pour les jeunes lecteurs, et Paytone One, licence SIL Open Font.</p><h3>Explications et dessins</h3><p>Rédigés et dessinés pour ce jeu. ${Biblio.taille} mots expliqués à la main.</p></div>`);
  }
  return { entrer };
})();
