# Capitaine Boulet

Jeu de casse-briques pirate 3D en **1920 × 1080**, réalisé avec Three.js, HTML5, CSS3 et JavaScript. Tous les modèles, effets et sons sont procéduraux : aucun modèle, texture ou fichier audio à télécharger.

## Application Windows avec installateur

Après compilation, l’installateur se trouve dans :

```text
dist/windows/Capitaine-Boulet-Installateur-1.0.0.exe
```

1. Double-cliquez sur le fichier d’installation.
2. Choisissez si nécessaire le dossier d’installation, puis suivez l’assistant.
3. Le jeu s’ouvre dans une **fenêtre Windows native redimensionnable**, avec des raccourcis dans le menu Démarrer et sur le Bureau.
4. Pour désinstaller, utilisez **Paramètres → Applications → Applications installées → Capitaine Boulet → Désinstaller**, ou le raccourci de désinstallation du menu Démarrer.

L’application installée est autonome et fonctionne **hors connexion**. Three.js est inclus dans `vendor/three.min.js`. Le bouton `⛶` du jeu active le plein écran ; `Échap` ouvre la pause du jeu.

## Version navigateur

1. Ouvrez `index.html` dans une version récente de Chrome, Edge ou Firefox.
2. Cliquez sur **Lever l'ancre**. Le bouton `⛶` active le plein écran.

Aucune installation ni compilation n'est nécessaire. Les scripts sont volontairement compatibles avec une ouverture directe en `file://`. Un petit serveur local fonctionne également :

```powershell
# Si Python est installé
python -m http.server 8080
# Puis ouvrir http://localhost:8080
```

## Commandes

| Commande | Action |
| --- | --- |
| Souris | Déplacer le ponton et viser lorsqu'un boulet est retenu |
| `Q` / `D` ou `←` / `→` | Déplacer le ponton au clavier (`A` fonctionne aussi pour les claviers QWERTY) |
| `Espace` ou clic | Lancer le boulet / tirer avec les canons latéraux |
| `P` ou `Échap` | Pause / reprendre |
| Bouton `♪` | Activer / couper l'audio |

## Règles principales

- **Caisses** : 1 impact ; **tonneaux** : 2 ; **coffres** : 3 et bonus positif garanti.
- Les **tonneaux rouges** détruisent leurs voisins et peuvent créer une réaction en chaîne.
- Chaque brique détruite a **25 %** de chances de laisser tomber un objet.
- Les filets ralentissent le boulet au premier impact et se déchirent au second.
- Les rochers demandent deux impacts et les tirs transversaux des navires peuvent dévier vos boulets.
- Un **poisson** qui touche le radeau coûte une vie. Abattre son goéland avec les canons fait tomber un bonus positif.
- Le boulet enflammé traverse les briques pendant 8 s, le ponton large dure 15 s et le rhum inverse les contrôles pendant 6 s.
- La partie comporte **dix mondes**, avec écrans de pause, défaite et victoire.

## Les dix mondes

Chaque niveau possède une formation de blocs, un décor, un éclairage et des animations propres.

1. **L’Océan du Capitaine** : mer déformée avec crêtes d’écume, île, singes et baleine.
2. **Le Quai des Corsaires** : planches cloutées, pieux, lanternes, caisses et bateaux amarrés.
3. **La Plage aux Tournois** : châteaux de sable, parasols, ballons, seaux, planches et volley.
4. **L’Accordéon Géant** : touches destructibles, soufflet, boutons de basse et grille dorée.
5. **La Bataille Navale** : deux flottes, canonnades, fumée et débris flottants.
6. **La Vallée des Méduses** : blocs-méduses, tentacules animés, coraux et lumières bioluminescentes.
7. **La Corde à Linge du Pirate** : caleçons destructibles, vêtements au vent et paniers de linge.
8. **Le Tsunami** : mur d’eau courbé, écume, pluie battante, tempête et ondes qui dévient les boulets.
9. **Les Abysses Perlés** : coraux destructibles, bulles, poissons, tortue, algues et rayons de lumière.
10. **Le Trésor du Capitaine** : pirate animé, coffre géant ouvert et plus de 500 doublons instanciés.

## Organisation

- `index.html` : canvas et structure du HUD.
- `styles.css` : interface parchemin/bois et affichage 16:9 adaptatif.
- `js/utils.js` : constantes et fabriques de géométrie.
- `js/audio.js` : synthèse Web Audio et ambiance océanique.
- `js/particles.js` : particules GPU, fumée, gerbes et ondes.
- `js/entities.js` : raquette, boulets, briques, bonus, obstacles et dangers.
- `js/environment.js` : océan déformé et coloré par la houle, île, singes, baleine et navires.
- `js/level-data.js` : formations destructibles et obstacles des dix niveaux.
- `js/level-themes.js` : décors, éclairages et animations propres à chaque monde.
- `js/game.js` : boucle à pas fixe 120 Hz, collisions, règles et niveaux.
- `js/main.js` : initialisation, plein écran et son.

Le canvas possède toujours une résolution interne de **1920 × 1080** (`pixelRatio = 1`) ; sa taille CSS s’adapte à la fenêtre sans changer le ratio 16:9. Les ombres utilisent `PCFSoftShadowMap` et une carte de 2048 px.

## Recompiler l’installateur

Prérequis : Node.js 22 ou plus récent et une connexion Internet pour le premier téléchargement d’Electron.

```powershell
npm install
npm start        # Tester dans la fenêtre Electron
npm run dist     # Compiler l’installateur NSIS
```

La configuration Electron se trouve dans `desktop/main.cjs` et `package.json`. L’installateur cible Windows x64, installe pour l’utilisateur courant et ne nécessite normalement pas de droits administrateur.
