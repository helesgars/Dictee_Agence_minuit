/* Dictionnaire intégré (tiré de Lexique 3.83, CC BY-SA 4.0). Chargé par morceaux, puis gardé en mémoire. */
const Lexique = (() => {
  const GROUPES = ['a', 'b', 'c', 'd', 'e', 'fg', 'hijk', 'lm', 'no', 'pq', 'r', 's', 'tuvwxyz'];
  const lignes = new Map();           // mot -> lignes brutes
  const charges = new Map();
  let complet = false;
  const base = c => c === 'œ' ? 'o' : c === 'æ' ? 'a' : c.normalize('NFD')[0];
  const groupe = m => GROUPES.find(g => g.includes(base(m[0] || 'a'))) || 'a';

  function charger(g) {
    if (!charges.has(g)) charges.set(g, fetch(`data/lex/${g}.csv`).then(r => { if (!r.ok) throw new Error('Dictionnaire indisponible'); return r.text(); }).then(t => {
      const L = t.split('\n');
      for (let i = 1; i < L.length; i++) { const l = L[i]; if (!l) continue; const m = l.slice(0, l.indexOf(';')); const d = lignes.get(m); if (d) d.push(l); else lignes.set(m, [l]); }
    }).catch(e => { charges.delete(g); throw e; }));
    return charges.get(g);
  }
  async function tout() { for (const g of GROUPES) { await charger(g); await new Promise(r => setTimeout(r)); } complet = true; }

  function decode(l) {
    const c = l.split(';');
    return { mot: c[0], phon: c[1], lemme: c[2] || c[0], nature: c[3] || '', genre: c[4] || '', nombre: c[5] || '', freq: +c[6] || 0, syll: c[7] || '',
      homophones: c[8] ? c[8].split(' ') : [], famille: c[9] ? c[9].split(' ') : [], revele: c[10] || '', exclu: c[11] === '1' };
  }
  /** Orthographes jumelles (1990) : maitre/maître, connaitre/connaître, ognon/oignon… */
  const AUTRES = { ognon: 'oignon', nénufar: 'nénuphar', 'évènement': 'événement', 'règlementer': 'réglementer', 'cèleri': 'céleri', 'crèmerie': 'crémerie', 'sècheresse': 'sécheresse' };
  function jumelles(m) {
    const s = new Set();
    for (let i = 0; i < m.length; i++) {
      const p = { i: 'î', u: 'û', 'î': 'i', 'û': 'u' }[m[i]];
      if (p) s.add(m.slice(0, i) + p + m.slice(i + 1));
    }
    for (const [a, b] of Object.entries(AUTRES)) { if (a === m) s.add(b); if (b === m) s.add(a); }
    return [...s];
  }
  const DISTINCTS = new Set(['mur', 'mûr', 'du', 'dû', 'sur', 'sûr', 'jeune', 'jeûne', 'cru', 'crû']);
  /** Vrai si a et b sont deux orthographes admises du même mot. */
  const memeMot = (a, b) => a !== b && !DISTINCTS.has(a) && jumelles(a).includes(b) && (lignes.has(a) || lignes.has(b));

  function infos(mot) {
    const m = mot.toLowerCase(); let l = lignes.get(m), v = null;
    if (!l) for (const j of jumelles(m)) if (lignes.has(j)) { l = lignes.get(j); v = j; break; }
    if (!l) return [];
    return l.map(decode).map(e => {
      if (v) { if (e.lemme === e.mot) e.lemme = m; if (e.syll && v.length === m.length) { let i = 0; e.syll = [...e.syll].map(c => c === '-' ? c : m[i++]).join(''); } e.homophones = e.homophones.filter(h => h !== v && h !== m); e.mot = m; e.jumelle = v; }
      return e;
    }).sort((a, b) => b.freq - a.freq);
  }
  const NATURES = { nom: ['NOM'], verbe: ['VER', 'AUX'], adjectif: ['ADJ'], invariable: ['ADV', 'PRE', 'CON', 'PRO', 'LIA', 'ONO'] };
  function info(mot, cat) {
    const t = infos(mot); if (!t.length) return null;
    const v = cat && t.find(e => NATURES[cat].some(n => e.nature.startsWith(n)));
    return v || (cat === 'adjectif' && t.find(e => e.nature === 'VER')) || t[0];
  }
  const connu = m => { m = m.toLowerCase(); return lignes.has(m) || jumelles(m).some(j => lignes.has(j)); };
  async function preparer(mots) { await Promise.all([...new Set(mots.map(m => groupe(m.toLowerCase())))].map(charger)); }

  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return 99;
    let p = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const c = [i]; let min = i;
      for (let j = 1; j <= b.length; j++) {
        const x = a[i - 1], y = b[j - 1], k = x === y ? 0 : base(x) === base(y) ? .4 : 1;
        c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + k); if (c[j] < min) min = c[j];
      }
      if (min > max) return 99; p = c;
    }
    return p[b.length];
  }
  /** Mots proches d'un mot inconnu. Les mots inadaptés ne sont jamais proposés. */
  function proches(mot, n = 3) {
    const m = mot.toLowerCase(), r = [];
    for (const [k, l] of lignes) {
      const d = distance(m, k, 2); if (d > 2) continue;
      const e = decode(l[0]); if (e.exclu) continue;
      r.push([d - Math.min(.35, Math.log10(1 + e.freq) / 8), k]);
    }
    return r.sort((a, b) => a[0] - b[0]).slice(0, n).map(x => x[1]);
  }
  return { charger, tout, infos, info, connu, preparer, proches, memeMot, jumelles, base, get complet() { return complet; }, get taille() { return lignes.size; } };
})();
