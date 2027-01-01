# L'Agence Minuit

Jeu web en français pour apprendre ses mots de dictée. Fichiers statiques, chemins relatifs, aucun service en ligne, aucune IA.

- Installer : copier tout le dossier sur un serveur web en HTTPS. Rien à compiler.
- Changer de version : modifier `js/version.js` (le mode hors ligne suit ce numéro).
- Données : tout l'accès au stockage est dans `js/donnees.js`.
- Dictées : `type: 'mots'` aujourd'hui ; le champ est prévu pour des phrases et des textes.

## Sources et licences

- `data/lex` : adapté de Lexique 3.83 (B. New, C. Pallier, lexique.org), CC BY-SA 4.0. Modifications : champs réduits, graphies en « œ », homophones et familles recalculés, mots inadaptés marqués. Même licence.
- `lib/ocr` : Tesseract.js 7.0.0, tesseract.js-core 7.0.0 et données françaises, Apache 2.0. `worker.min.js` a été corrigé (nom de langue à l'initialisation).
- `css/polices.css` : Andika et Paytone One, SIL Open Font License 1.1.
- `voix` : mots et phrases enregistrés une seule fois avec le modèle de synthèse Kokoro-82M (hexgrad, Apache 2.0), voix « ff_siwis », issue du corpus SIWIS (CC BY 4.0). Aucun modèle n'est livré ni exécuté dans le jeu.

## Modules

`jeu.js` (entrainement et dictées), `affaires.js` (enquêtes, boutique), `arcade.js` (trois jeux d'action), `sons.js` (sons fabriqués par le navigateur), `voix.js` (enregistrements, puis voix de la tablette en secours).

## Améliorer la lecture des photos

L'espace parent peut préparer un rapport de lecture (`js/rapport.js`) : texte lu, corrections, réglages du cadre. Rien n'est envoyé. Avec la photo, `outils/t7.py` montre comment rejouer la lecture et `outils/t_coins.py` mesure la lecture avec des cadres imprécis.

## Dossier `outils`

Scripts qui ont servi à fabriquer le dictionnaire, les explications et la voix, et à tester le jeu. Le jeu ne les utilise pas.

## Version 0.5.0

- Deux nouveaux jeux d'action (`js/jeux2.js`) : la nuit au musée (après 2 affaires) et le lance-pelote (après 3).
- Course sur les toits : voleur à rattraper, trampolines, aimant à pièces, quatre ambiances, ville différente à chaque partie.
- Séries de bonnes lettres (pièces doublées puis triplées), étoiles par jeu, trois défis par jour.
- Un nouveau jeu s'ajoute avec `Arcade.ajouter(id, { nom, but }, fonction)`.

## Version 0.6.0

- Le repaire de Virgule (`js/repaire.js`) : pièce à décorer, meubles, murs, sols, objets retrouvés. Un meuble s'ajoute avec une ligne dans `OBJ`.
- Boutique : compagnons, pelotes, trainées, parapluies, nouveaux vêtements et pelages (dessins dans `js/dessins.js`, prix dans `js/affaires.js`). Tout est décoratif.

## Version 0.7.0

- Dans le repaire, Virgule va vers l'objet touché et fait quelque chose : places, actions et textes dans `js/betises.js`. On peut aussi le poser au doigt sur un meuble.
- Souris et ballons dorés : seulement après de bonnes lettres ; 5 pièces à la fin de chaque mot.

## Version 0.8.0

- Téléphone : mise en page dédiée, debout et couché (fin de `css/style.css`).
- Jeux d'action : une phrase à trou donne le sens du mot. `data/contextes.json` contient les phrases des mots qui se prononcent comme un autre.
- Petits mots : contrôle sévère de la voix (`outils/courts.py`, `outils/courts_fix.py`).
