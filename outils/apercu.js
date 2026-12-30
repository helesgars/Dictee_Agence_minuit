/* Uniquement pour la version de mise au point affichée dans Claude. Ce fichier ne fait pas partie du jeu publié. */
window.APERCU = true;
Fichiers.enregistrer = async (nom, texte) => {
  const d = window.claude?.use ? await Promise.race([window.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 4000))]) : null;
  if (d) { await d.save({ filename: nom, data: texte }); return true; }
  const r = await fenetre(`<h2>Copier la sauvegarde</h2><p>Le téléchargement n'est pas possible dans cet aperçu. Copie ce texte et colle-le dans un fichier nommé ${ech(nom)}.</p><textarea rows="5" readonly style="width:100%">${ech(texte)}</textarea>`, [['Copier', 'c', 'p'], ['Fermer', 'x']]);
  if (r.v === 'c') { await navigator.clipboard.writeText(texte); return true; } return false;
};
