/* Enregistrement de fichiers sur la tablette. */
const Fichiers = {
  /** Enregistre un fichier. L'aperçu de mise au point remplace cette fonction (voir apercu.js). */
  async enregistrer(nom, texte, type = 'application/json') {
    const a = document.createElement('a'), u = URL.createObjectURL(new Blob([texte], { type }));
    a.href = u; a.download = nom; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000);
  }
};
