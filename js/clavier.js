/* Clavier du jeu : évite le clavier de la tablette et sa correction automatique. */
const Clavier = (() => {
  const L = ['azertyuiop', 'qsdfghjklm', "wxcvbn'-"], A = 'éèêëàâçîïôùûœ'; let ecoute = null;
  /** zone : élément qui accueille le clavier ; surTexte(texte) à chaque frappe ; surOk(texte) à la validation. */
  function poser(zone, { surTexte = () => {}, surOk = () => {}, surLettre = null, ok = 'Valider', debut = '' }) {
    let t = debut, maj = false;
    const dessine = () => {
      const c = x => maj ? x.toLocaleUpperCase('fr') : x, b = x => `<button data-k="${x === "'" ? '&#39;' : x}">${c(x)}</button>`;
      zone.innerHTML = `<div class="clavier" aria-label="Clavier"><div class="acc">${[...A].map(b).join('')}</div>${L.map((l, i) => `<div>${i === 2 ? `<button data-f="maj" class="large ${maj ? 'actif' : ''}" aria-pressed="${maj}">Maj</button>` : ''}${[...l].map(b).join('')}${i === 2 ? '<button data-f="eff" class="large" aria-label="Effacer">Effacer</button>' : ''}</div>`).join('')}<div>${surLettre ? '' : `<button data-f="tout" class="large">Tout effacer</button><button data-f="esp" class="esp">Espace</button><button data-f="ok" class="ok">${ok}</button>`}</div></div>`;
    };
    const frappe = (k, f) => {
      if (f === 'maj') { maj = !maj; return dessine(); }
      if (f === 'ok') return surOk(t);
      if (f === 'eff') t = [...t].slice(0, -1).join(''); else if (f === 'tout') t = ''; else if (f === 'esp') { if (t && !t.endsWith(' ')) t += ' '; }
      else if (k) { const x = maj ? k.toLocaleUpperCase('fr') : k; if (maj) { maj = false; dessine(); } if (surLettre) return surLettre(x); if ([...t].length < 40) t += x; }
      surTexte(t);
    };
    dessine(); surTexte(t);
    zone.onpointerdown = e => { const b = e.target.closest('button'); if (b) { e.preventDefault(); frappe(b.dataset.k, b.dataset.f); } };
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
