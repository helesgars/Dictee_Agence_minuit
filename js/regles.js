/* Moteur de règles : explique un mot SANS IA, et seulement quand la règle s'applique avec certitude.
   Chaque règle renvoie { id, txt, pieges:[positions], poids } ou null. */
const Regles = (() => {
  const V = 'aeiouyàâäéèêëîïôöùûüœ', V1 = `[${V}]`, C1 = `[^${V}'\\- ]`;
  const suite = (i, n) => Array.from({ length: n }, (_, k) => i + k);
  const G = t => `«\u00a0${t}\u00a0»`;
  const trouve = (re, m) => { const r = re.exec(m); return r ? { i: r.index, t: r[0], g: r } : null; };
  const nomAdj = e => /^(NOM|ADJ)$/.test(e.nature);
  const lire = m => Lexique.infos(m).filter(e => !e.exclu);
  const DESACTIVEES = new Set();       // règle retirée après relecture : ajouter son id ici
  const R = [
    { id: 'm-devant-mbp', f: (m, e) => {
      const x = trouve(/[aeioué]m(?=[bp])/, m); if (!x || !/[@§51]/.test(e.phon)) return null;
      const l = m[x.i + 2];
      return { txt: `Devant m, b ou p, le n se change en m. Ici il y a un ${l} juste après, donc on écrit ${G(x.t + l)}.`, pieges: [x.i + 1], poids: 90 };
    } },
    { id: 'cedille', f: m => {
      const x = trouve(/ç[aouâôû]/, m); if (!x) return null;
      return { txt: `Devant a, o et u, le c se prononce [k]. La cédille lui fait chanter [s] : ${G(x.t)}.`, pieges: [x.i], poids: 95 };
    } },
    { id: 'c-doux', f: (m, e) => {
      const x = trouve(/(^|[^sc])c[eiéèêy]/, m); if (!x || !/s/.test(e.phon) || /ch/.test(x.t)) return null;
      const i = x.i + x.t.length - 2;
      return { txt: `Devant e, i et y, le c se prononce déjà [s] : pas besoin de cédille.`, pieges: [i], poids: 60 };
    } },
    { id: 'gu', f: (m, e) => {
      const x = trouve(/gu[eiéèê]/, m); if (!x || !/g/.test(e.phon) || /g[8wy]/.test(e.phon)) return null;
      return { txt: `Devant e et i, le g se prononce [j]. Le u, qu'on n'entend pas, lui permet de garder le son [g] de « gare ».`, pieges: [x.i + 1], poids: 80 };
    } },
    { id: 'ge', f: (m, e) => {
      const x = trouve(/ge[aoâô]/, m); if (!x || !/Z[@§oOaE]/.test(e.phon)) return null;
      return { txt: `Devant a et o, le g se prononce comme dans « gare ». Le e, qu'on n'entend pas, le transforme en [j].`, pieges: [x.i + 1], poids: 85 };
    } },
    { id: 'ss', f: (m, e) => {
      const x = trouve(new RegExp(`${V1}ss${V1}`), m); if (!x || !/s/.test(e.phon) || /^ress|^dess/.test(m)) return null;
      return { txt: `Entre deux voyelles, un s tout seul se lirait [z]. Il en faut deux pour garder le son [s].`, pieges: [x.i + 1, x.i + 2], poids: 82 };
    } },
    { id: 's-z', f: (m, e) => {
      const x = trouve(new RegExp(`${V1}s${V1}`), m); if (!x || !/z/.test(e.phon) || /z/.test(m) || /x/.test(m) || /s/.test(e.phon)) return null;
      return { txt: `On entend [z], mais on écrit s : entre deux voyelles, un s tout seul se prononce [z].`, pieges: [x.i + 1], poids: 62 };
    } },
    { id: 'muette-revelee', f: (m, e) => {
      if (!e.revele || !nomAdj(e) || e.nombre === 'p') return null;
      const w = lire(e.revele)[0]; if (!w || !e.revele.startsWith(m.slice(0, -1))) return null;
      const c = m.at(-1), fem = w.lemme === m || w.lemme === e.lemme;
      if (c === 'x') return { txt: `Au féminin, on dit ${G(e.revele)}. Au masculin, ce mot finit par un x, même quand il n'y en a qu'un.`, pieges: [m.length - 1], poids: 88 };
      const son = c === 's' ? (/z/.test(w.phon.at(-1)) ? 'le s, qui se prononce alors [z]' : 'le s') : `le ${c}`;
      return { txt: fem ? `Le ${c} final est muet. Mets le mot au féminin : ${G(e.revele)}. On entend ${son} !` : `Le ${c} final est muet. Pense à un mot de la même famille, ${G(e.revele)} : on y entend ${son} !`, pieges: [m.length - 1], poids: 96 };
    } },
    { id: 'eux', f: (m, e) => {
      if (!/eux$/.test(m) || e.nature !== 'ADJ' || !lire(m.slice(0, -1) + 'se').some(w => w.genre === 'f')) return null;
      return { txt: `Les adjectifs qui font ${G('-euse')} au féminin s'écrivent ${G('-eux')} au masculin, même au singulier : ${G(m)}, ${G(m.slice(0, -1) + 'se')}.`, pieges: [m.length - 1], poids: 89 };
    } },
    { id: 'pluriel-aux', f: (m, e) => {
      if (!/aux$/.test(m) || e.nombre !== 'p' || !nomAdj(e) || !/(al|ail)$/.test(e.lemme)) return null;
      return { txt: `C'est le pluriel de ${G(e.lemme)} : ${G(e.lemme.endsWith('ail') ? '-ail' : '-al')} devient ici ${G('-aux')}.`, pieges: suite(m.length - 3, 3), poids: 92 };
    } },
    { id: 'adverbe-emment', f: (m, e) => {
      const x = trouve(/([ea])mment$/, m); if (!x || e.nature !== 'ADV') return null;
      const adj = m.slice(0, x.i) + x.g[1] + 'nt'; if (!lire(adj).some(w => w.nature === 'ADJ')) return null;
      return { txt: `${G(m)} vient de l'adjectif ${G(adj)}. Adjectif en ${G('-' + x.g[1] + 'nt')} : adverbe en ${G('-' + x.g[1] + 'mment')}, avec deux m.`, pieges: suite(x.i, 3), poids: 97 };
    } },
    { id: 'adverbe-ment', f: (m, e) => {
      if (!/ement$/.test(m) || e.nature !== 'ADV') return null;
      const fem = m.slice(0, -4), w = lire(fem).find(w => w.nature === 'ADJ'); if (!w) return null;
      return { txt: w.lemme !== fem ? `Pour fabriquer cet adverbe, on prend l'adjectif au féminin, ${G(fem)}, et on ajoute ${G('-ment')}.` : `Cet adverbe, c'est l'adjectif ${G(fem)} + ${G('-ment')}.`, pieges: [m.length - 5], poids: 88 };
    } },
    { id: 'prefixe-double', f: (m, e) => {
      const x = /^(il|im|ir)(?=([lmr]))/.exec(m); if (!x || x[1][1] !== x[2] || e.nature !== 'ADJ' || m.startsWith('immobilier')) return null;
      const b = m.slice(2); if (b.length < 5 || !lire(b).some(w => w.nature === 'ADJ')) return null;
      return { txt: `C'est le contraire de ${G(b)} : ${G(x[1] + '-')} + ${G(b)}. Voilà pourquoi il y a deux ${x[2]}.`, pieges: [1, 2], poids: 98 };
    } },
    { id: 'participe-e', f: (m, e) => {
      if (!/é$/.test(m) || e.nature !== 'ADJ') return null;
      const v = m.slice(0, -1) + 'er'; if (!lire(v).some(w => w.nature === 'VER' && w.mot === w.lemme)) return null;
      return { txt: `Cet adjectif vient du verbe ${G(v)}. Il s'accorde : ${G(m)}, ${G(m + 'e')} au féminin. Il finit donc par é, pas par -er.`, pieges: [m.length - 1], poids: 74 };
    } },
    { id: 'infinitif-er', f: (m, e) => {
      if (!/er$/.test(m) || e.nature !== 'VER' || e.lemme !== m || !/e$/.test(e.phon)) return null;
      return { txt: `C'est un verbe à l'infinitif. On pourrait dire « vendre » à sa place, donc le son [é] s'écrit -er.`, pieges: suite(m.length - 2, 2), poids: 40 };
    } },
    { id: 'nom-ail', f: (m, e) => {
      if (e.nature !== 'NOM' || e.nombre === 'p' || /[cg]ueil/.test(m)) return null;
      let x = trouve(/(a|e|eu|ou)il$/, m);
      if (x && e.genre === 'm' && /j$/.test(e.phon)) return { txt: `C'est un nom masculin : il finit par ${G(x.t)}, avec un seul l. Les noms féminins, eux, prennent ${G('-lle')}.`, pieges: [m.length - 1], poids: 84 };
      x = trouve(/(a|e|eu|ou)ille$/, m);
      if (x && e.genre === 'f' && /j$/.test(e.phon)) return { txt: `C'est un nom féminin : il finit par ${G(x.t)}, avec deux l et un e. Les noms masculins finissent par ${G('-il')}.`, pieges: suite(m.length - 3, 3), poids: 84 };
      return null;
    } },
    { id: 'e-double-consonne', f: (m, e) => {
      const x = trouve(/e(ll|tt|rr|ss|nn|ff)e/, m); if (!x || !/E/.test(e.phon) || /^(re|de)ss|solenn|couenn|interpell/.test(m)) return null;
      return { txt: `Devant une consonne double, le e se prononce [è] sans accent : jamais d'accent devant ${G(x.g[1])}.`, pieges: suite(x.i, 3), poids: 70 };
    } },
    { id: 'e-grave', f: (m, e) => {
      const x = trouve(new RegExp(`è(${C1}|[bcdfgptv][rl]|qu|gu|ch|gn|ph)e(s?)$`), m); if (!x || !/E/.test(e.phon)) return null;
      return { txt: `On met un accent grave quand la syllabe d'après finit par un e muet, comme dans « mère » ou « règle ».`, pieges: [x.i], poids: 66 };
    } },
    { id: 'y-deux-i', f: (m, e) => {
      const x = trouve(/[aou]y[aeiouéè]/, m); if (!x || !/(waj|8ij|[eE]j)/.test(e.phon)) return null;
      return { txt: `Entre deux voyelles, le y compte ici pour deux i. Le premier s'accroche au ${m[x.i]} pour faire ${G(m[x.i] + 'i')}, le second fait le son du début de « yoga ».`, pieges: [x.i + 1], poids: 72 };
    } },
    { id: 'h-debut', f: m => m[0] === 'h' ? { txt: `Ce mot commence par un h. On ne l'entend pas : il faut y penser avant d'écrire la première lettre.`, pieges: [0], poids: 58 } : null },
    { id: 'ph', f: (m, e) => {
      const x = trouve(/ph/, m); if (!x || !/f/.test(e.phon)) return null;
      return { txt: `Ici, le son [f] s'écrit ph, comme dans « photo » et « éléphant ».`, pieges: suite(x.i, 2), poids: 68 };
    } },
    { id: 'tion', f: (m, e) => {
      const x = trouve(/tions?$/, m); if (!x || !/sj§$/.test(e.phon) || e.nature !== 'NOM') return null;
      return { txt: `Le son [sion] s'écrit ici avec un t : ${G('-tion')}, comme dans « attention » et « addition ».`, pieges: [x.i], poids: 80 };
    } },
    { id: 'nom-te', f: (m, e) => {
      if (!/té$/.test(m) || e.nature !== 'NOM' || e.genre !== 'f' || e.nombre === 'p' || !/te$/.test(e.phon)) return null;
      return { txt: `C'est un nom féminin en -té, sans e à la fin, comme « beauté » et « liberté ».`, pieges: suite(m.length - 2, 2), poids: 76 };
    } },
    { id: 'nom-ee', f: (m, e) => {
      if (!/ée$/.test(m) || e.nature !== 'NOM' || e.genre !== 'f') return null;
      return { txt: `C'est un nom féminin qui finit par le son [é] : il prend un e muet, comme « journée » et « idée ».`, pieges: [m.length - 1], poids: 76 };
    } },
    { id: 'nom-ie', f: (m, e) => {
      if (!/ie$/.test(m) || e.nature !== 'NOM' || e.genre !== 'f' || !/i$/.test(e.phon)) return null;
      return { txt: `C'est un nom féminin qui finit par le son [i] : il prend un e muet, comme « pluie » et « bougie ».`, pieges: [m.length - 1], poids: 64 };
    } },
    { id: 'eau', f: (m, e) => {
      if (!/eau$/.test(m) || e.nature === 'VER' || !/o$/.test(e.phon)) return null;
      return { txt: `À la fin de ce mot, le son [o] s'écrit avec trois lettres : ${G('eau')}, comme dans « bateau ».`, pieges: suite(m.length - 3, 3), poids: 67 };
    } },
    { id: 'gn', f: (m, e) => {
      const x = trouve(/gn/, m); if (!x || !/N/.test(e.phon)) return null;
      return { txt: `Le son que tu entends dans « montagne » s'écrit gn.`, pieges: suite(x.i, 2), poids: 45 };
    } },
    { id: 'qu', f: (m, e) => {
      const x = trouve(/qu/, m); if (!x || !/k/.test(e.phon) || /k[w8]/.test(e.phon) || /[ck](?!h)/.test(m)) return null;
      return { txt: `Ici, le son [k] s'écrit qu. Le q a presque toujours un u derrière lui, et on n'entend pas ce u.`, pieges: suite(x.i, 2), poids: 55 };
    } }
  ];

  /** Toutes les règles sûres pour ce mot, la plus utile d'abord. */
  function appliquer(mot, cat) {
    const m = mot.toLowerCase(), e = Lexique.info(m, cat);
    if (!e || !e.phon || /['\- ]/.test(m)) return [];
    const s = [];
    for (const r of R) { if (DESACTIVEES.has(r.id)) continue; const x = r.f(m, e); if (x) s.push({ id: r.id, ...x }); }
    return s.sort((a, b) => b.poids - a.poids);
  }

  /** Lettres délicates, pour les mots sans règle : muettes finales, doubles, accents, h. */
  function lettresPieges(mot, cat) {
    const m = mot.toLowerCase(), e = Lexique.info(m, cat), p = new Set();
    for (let i = 0; i < m.length; i++) {
      if (/[^a-z'\- ]/.test(m[i])) p.add(i);
      if (i && m[i] === m[i - 1] && /[a-z]/.test(m[i])) { p.add(i); p.add(i - 1); }
      if (m[i] === 'h' && !/[cps]/.test(m[i - 1] || '')) p.add(i);
      if (m[i] === 'y') p.add(i);
    }
    const d = m.at(-1), son = { t: 't', d: 'd', s: 'sz', x: 'sz', p: 'p', c: 'ks', g: 'g', z: 'z' }[d];
    if (son && e && e.phon && !son.includes(e.phon.at(-1))) p.add(m.length - 1);
    if (d === 'e' && e && e.phon && /[aeiouy§@]$/i.test(e.phon) && V.includes(m.at(-2))) p.add(m.length - 1);
    if (!p.size) { const x = /ain|ein|eau|au|ai|ei|an|en|qu|sc|gn|ph|z|k/.exec(m); if (x) suite(x.index, x[0].length).forEach(i => p.add(i)); }
    return [...p].sort((a, b) => a - b);
  }
  return { appliquer, lettresPieges, ids: R.map(r => r.id) };
})();
if (typeof module !== 'undefined') module.exports = Regles;
