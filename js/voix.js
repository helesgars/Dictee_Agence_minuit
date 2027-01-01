/* La voix. D'abord la voix enregistrée livrée avec le jeu (naturelle, hors ligne) ; à défaut, celle de la tablette. */
const Enregistrements = (() => {
  let table = {}, paquets = [], version = 0; const blobs = new Map(), prets = new Map(), petits = new Map();
  const net = t => t.replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  async function charger() { try { const j = await (await fetch('data/voix.json')).json(); table = j.clips; paquets = j.paquets; version = j.version; } catch (e) { console.warn('voix enregistrée absente', e); } }
  const existe = t => table[net(t)] || null;
  function paquet(i) { if (!blobs.has(i)) blobs.set(i, fetch(paquets[i]).then(r => { if (!r.ok) throw new Error('voix'); return r.blob(); }).then(b => { prets.set(i, b); return b; }).catch(e => { blobs.delete(i); throw e; })); return blobs.get(i); }
  /** Juste les octets d'un mot : sur un téléphone, inutile d'attendre tout le paquet pour l'entendre. */
  async function extrait(t, c) {
    if (petits.has(t)) return petits.get(t); const r = await fetch(paquets[c[0]], { headers: { Range: `bytes=${c[1]}-${c[1] + c[2] - 1}` }, priority: 'high' }); if (!r.ok) throw new Error('voix');
    const b = await r.blob(), x = r.status === 206 ? new Blob([b], { type: 'audio/mpeg' }) : b.slice(c[1], c[1] + c[2], 'audio/mpeg'); if (x.size !== c[2]) throw new Error('voix incomplète'); petits.set(t, x); return x;
  }
  async function clip(t) {
    const c = existe(t); if (!c) return null; const coupe = b => b.slice(c[1], c[1] + c[2], 'audio/mpeg'); if (prets.has(c[0])) return coupe(prets.get(c[0]));
    return Promise.any([paquet(c[0]).then(coupe), new Promise(r => setTimeout(r, 250)).then(() => extrait(net(t), c))]);
  }
  const preparer = async ts => { for (const i of new Set(ts.map(existe).filter(Boolean).map(c => c[0]))) await paquet(i).catch(() => {}); };      // l'un après l'autre, pour laisser passer les mots demandés
  const tout = async () => { for (let i = 0; i < paquets.length; i++) await paquet(i); };
  return { charger, existe, clip, preparer, tout, get paquets() { return paquets; }, get nombre() { return Object.keys(table).length; }, get version() { return version; } };
})();
const Voix = (() => {
  const S = window.speechSynthesis; let voix = [], jeton = 0, audio = null, averti = 0;
  const lister = () => { voix = S ? S.getVoices().filter(v => /^fr/i.test(v.lang.replace('_', '-'))) : []; };
  if (S) { lister(); try { S.addEventListener('voiceschanged', lister); } catch { S.onvoiceschanged = lister; } }
  // une voix de meilleure qualité est préférée si la tablette en propose une
  const note = v => (v.localService ? 4 : 0) + (/natur|neural|premium|enhanced|amélior|wavenet/i.test(v.name + v.voiceURI) ? 3 : 0) + (/fr[-_]FR/i.test(v.lang) ? 2 : 0) + (v.default ? 1 : 0);
  const choisie = () => { if (!voix.length) lister(); const r = Moteur.reglages(); return voix.find(v => v.voiceURI === r.voix) || [...voix].sort((a, b) => note(b) - note(a))[0] || null; };
  function synthese(texte, vitesse) {
    return new Promise(ok => {
      if (!S || !voix.length) return ok(); const u = new SpeechSynthesisUtterance(texte), v = choisie(); let fini = false; const fin = () => { if (!fini) { fini = true; clearTimeout(g); ok(); } };
      if (v) u.voice = v; u.lang = v ? v.lang.replace('_', '-') : 'fr-FR'; u.rate = vitesse; u.onend = u.onerror = fin;
      const g = setTimeout(fin, 3000 + texte.length * 220 / vitesse); S.speak(u);
    });
  }
  function lire(blob, vitesse, neuf = false) {
    return new Promise((ok, non) => {
      audio ??= new Audio(); if (neuf) { audio.pause(); audio = new Audio(); } const u = URL.createObjectURL(blob); let fini = false; const fin = e => { if (fini) return; fini = true; clearTimeout(g); audio.onended = audio.onerror = null; URL.revokeObjectURL(u); e ? non(e) : ok(); };
      const g = setTimeout(() => fin(), 15000); audio.onended = () => fin(); audio.onerror = () => fin(new Error('audio')); audio.src = u; audio.preservesPitch = true; audio.playbackRate = Math.max(.6, Math.min(1.35, vitesse)); audio.defaultPlaybackRate = audio.playbackRate; audio.play().catch(fin); audio._fin = fin;
    });
  }
  const naturelle = () => !Moteur.reglages().voix;
  async function morceau(t, v, moi) {
    if (naturelle() && Enregistrements.existe(t)) { try { const b = await Promise.race([Enregistrements.clip(t), new Promise((_, n) => setTimeout(() => n(new Error('lent')), voix.length ? 5000 : 20000))]); if (moi !== jeton) return; try { return await lire(b, v / .85); } catch (e) { if (moi !== jeton) return; console.warn('audio', t, e?.message); return await lire(b, v / .85, true); } } catch (e) { if (moi !== jeton) return; console.warn('clip', t, e?.message); } }
    if (!voix.length) lister(); if (!voix.length && Date.now() - averti > 30000) { averti = Date.now(); window.bandeau?.(Enregistrements.existe(t) ? 'La voix n\'arrive pas à se charger. Vérifie la connexion, puis touche « Réécouter ».' : 'Ce mot n\'a pas encore de voix sur cet appareil.'); }
    await synthese(t, Math.max(.35, v));
  }
  const pause = ms => new Promise(r => setTimeout(r, ms));
  /** Lit une suite de textes avec une pause entre chacun. Un nouvel appel interrompt le précédent. */
  async function dire(textes, { lent = false, silence = 700 } = {}) {
    taire(); const moi = jeton; await pause(60); const v = Moteur.reglages().vitesse * (lent ? .72 : 1);
    for (const t of [].concat(textes).flat().filter(Boolean)) { if (moi !== jeton) return; await morceau(t, v, moi); if (moi !== jeton) return; await pause(/:$/.test(t) ? 120 : silence); }
  }
  function taire() { jeton++; S?.cancel(); if (audio) { const f = audio._fin; audio.pause(); f?.(); } }
  const etat = () => { lister(); return !S ? 'absente' : !voix.length ? 'aucune' : voix.some(v => v.localService) ? 'locale' : 'enligne'; };
  /** Peut-on faire entendre tous ces textes ? */
  const saitDire = ts => voix.length > 0 || (lister(), voix.length > 0) || (naturelle() && ts.every(t => Enregistrements.existe(t)));
  return { dire, taire, etat, saitDire, lister: () => { lister(); return voix; }, choisie };
})();
