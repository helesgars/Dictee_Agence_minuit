/* Petits sons et musique, fabriqués par le navigateur : aucun fichier audio. Jamais de son « négatif ». */
const Sons = (() => {
  let c = null, sortie = null, boucle = null, pas = 0;
  const actif = () => Moteur.reglages().sons !== false, musiqueOk = () => Moteur.reglages().musique !== false;
  function ctx() { if (!c) { try { c = new (window.AudioContext || window.webkitAudioContext)(); sortie = c.createGain(); sortie.gain.value = .5; sortie.connect(c.destination); } catch { return null; } } if (c.state === 'suspended') c.resume().catch(() => {}); return c; }
  function note(f, t, d, { type = 'triangle', v = .25, glisse = 0 } = {}) {
    const x = ctx(); if (!x) return; const o = x.createOscillator(), g = x.createGain(), q = x.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, q); if (glisse) o.frequency.exponentialRampToValueAtTime(f * glisse, q + d);
    g.gain.setValueAtTime(0, q); g.gain.linearRampToValueAtTime(v, q + .012); g.gain.exponentialRampToValueAtTime(.001, q + d); o.connect(g).connect(sortie); o.start(q); o.stop(q + d + .03);
  }
  const J = {
    croc: () => [0, .09].forEach(t => note(170, t, .05, { type: 'square', v: .05, glisse: .6 })), ronron: () => { for (let i = 0; i < 22; i++) note(i % 11 < 6 ? 68 : 60, i * .075, .07, { type: 'triangle', v: .16 }); }, page: () => note(2400, 0, .12, { type: 'triangle', v: .04, glisse: .4 }), plouf: () => { note(700, 0, .14, { type: 'sine', v: .16, glisse: .3 }); note(380, .1, .2, { type: 'sine', v: .12, glisse: 2 }); },
    cloche: () => { note(523, 0, 1.1, { type: 'sine', v: .2 }); note(1307, 0, .6, { type: 'sine', v: .06 }); }, fusee: () => { note(60, 0, 2.2, { type: 'sawtooth', v: .1, glisse: 5 }); note(90, 0, 2.2, { type: 'triangle', v: .14, glisse: 4 }); }, ...Object.fromEntries([523, 587, 659, 698, 784, 880, 988, 1047].map((f, i) => ['touche' + i, () => note(f, 0, .5, { v: .2 })])),
    miaou: () => { note(520, 0, .16, { type: 'triangle', v: .12, glisse: 1.5 }); note(760, .14, .3, { type: 'triangle', v: .12, glisse: .62 }); }, serie: () => [659, 880, 1175].forEach((f, i) => note(f, i * .06, .16, { v: .12 })),
    ressort: () => note(220, 0, .3, { type: 'sine', v: .2, glisse: 3.4 }), saut: () => note(300, 0, .16, { type: 'sine', v: .16, glisse: 1.9 }), piece: () => { note(1180, 0, .08, { v: .1 }); note(1570, .06, .16, { v: .1 }); },
    lettre: () => { note(523, 0, .12); note(784, .08, .22); }, pouf: () => note(240, 0, .18, { type: 'sine', v: .12, glisse: .7 }), clic: () => note(700, 0, .04, { v: .08 }),
    mot: () => [523, 659, 784, 1047].forEach((f, i) => note(f, i * .09, .28)), indice: () => [440, 554, 659].forEach((f, i) => note(f, i * .12, .3, { type: 'sine', v: .22 })),
    victoire: () => [523, 523, 523, 698, 880, 784, 698, 1047].forEach((f, i) => note(f, [0, .12, .24, .36, .6, .78, .9, 1.05][i], .35))
  };
  // contrebasse à pas de loup, en la mineur
  const BASSE = [110, 0, 131, 123, 110, 0, 98, 104, 110, 0, 147, 139, 131, 123, 117, 104], CHANT = [0, 0, 440, 0, 0, 523, 0, 494, 0, 0, 0, 392, 440, 0, 0, 0];
  function musique(oui) {
    clearInterval(boucle); boucle = null; if (!oui || !musiqueOk() || !ctx()) return; pas = 0;
    boucle = setInterval(() => { if (document.hidden) return; const i = pas % 16; if (BASSE[i]) note(BASSE[i], 0, .3, { v: .2 }); if (pas % 32 > 15 && CHANT[i]) note(CHANT[i], 0, .35, { type: 'sine', v: .06 }); if (i % 4 === 2) note(5200, 0, .03, { type: 'square', v: .012 }); pas++; }, 270);
  }
  return { enMarche: () => !!boucle, jouer: n => { if (actif()) J[n]?.(); }, musique };
})();
