/* Clavier du jeu : évite le clavier de la tablette et sa correction automatique. */
const Clavier = (() => {
  const L = ['azertyuiop', 'qsdfghjklm', "wxcvbn'-"], A = 'éèêëàâçîïôùûœ'; let ecoute = null;
  /** zone : élément qui accueille le clavier ; surTexte(texte) à chaque frappe ; surOk(texte) à la validation. */
  function poser(zone, { surTexte = () => {}, surOk = () => {}, surLettre = null, ok = 'Valider', debut = '' }) {
    let t = debut, maj = false;
    const dessine = () => {
      const c = x => maj ? x.toLocaleUpperCase('fr') : x, b = x => `<button data-k="${x === "'" ? '&#39;' : x}">${c(x)}</button>`;
      zone.innerHTML = `<div class="clavier" aria-label="Clavier"><div class="acc">${[...A].map(b).join('')}</div>${L.map((l, i) => `<div>${i === 2 ? `<button data-f="maj" class="large ${maj ? 'actif' : ''}" aria-pressed="${maj}">Maj</button>` : ''}${[...l].map(b).join('')}</div>`).join('')}<div>${surLettre ? '' : `<button data-f="eff" class="eff">Effacer</button><button data-f="esp" class="esp">Espace</button><button data-f="ok" class="ok">${ok}</button>`}</div></div>`;
    };
    const frappe = (k, f) => {
      if (f === 'maj') { maj = !maj; return dessine(); }
      if (f === 'ok') return surOk(t);
      if (f === 'eff') t = [...t].slice(0, -1).join(''); else if (f === 'esp') { if (t && !t.endsWith(' ')) t += ' '; }
      else if (k) { const x = maj ? k.toLocaleUpperCase('fr') : k; if (maj) { maj = false; dessine(); } if (surLettre) return surLettre(x); if ([...t].length < 40) t += x; }
      surTexte(t);
    };
    dessine(); surTexte(t);
    // « Effacer » est à gauche, loin de « Valider » ; en restant appuyé, il efface en continu
    let repete = 0; const stop = () => { clearTimeout(repete); repete = 0; };
    zone.onpointerdown = e => {
      const b = e.target.closest('button'); if (!b) return; e.preventDefault(); stop(); frappe(b.dataset.k, b.dataset.f);
      if (b.dataset.f === 'eff') { const encore = () => { if (!zone.isConnected || !t) return stop(); frappe(null, 'eff'); repete = setTimeout(encore, 85); }; repete = setTimeout(encore, 480); }
    };
    zone.onpointerup = zone.onpointercancel = zone.onpointerleave = stop;
    // clavier physique, s'il y en a un
    if (ecoute) removeEventListener('keydown', ecoute);
    ecoute = e => {
      if (!zone.isConnected) { removeEventListener('keydown', ecoute); return; }
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('.voile')) return;
      if (e.key === 'Enter') { e.preventDefault(); if (!surLettre) surOk(t); } else if (e.key === 'Backspace') { e.preventDefault(); frappe(null, 'eff'); } else if (e.key === ' ') { e.preventDefault(); frappe(null, 'esp'); }
      else if (e.key.length === 1 && /[a-zà-ÿœ'’\-]/i.test(e.key)) { e.preventDefault(); const k = e.key.replace('’', "'"); if (surLettre) surLettre(k); else { t += k; surTexte(t); } }
    };
    addEventListener('keydown', ecoute);
    return { vider: () => { t = ''; surTexte(t); } };
  }
  return { poser };
})();
