# Fit Lab

Application de musculation et de cardio, en ligne sur GitHub Pages :
**https://lesotaries521-spec.github.io/fitlab/**

## Fonctions

- **Aujourd'hui** : démarrer une séance, résumé de la semaine (séances, volume, kilomètres), raccourci « Mon évolution photo », dernière séance, poids.
- **Entraînement** : séances types personnalisées (musculation et cardio), bibliothèque d'exercices + exercices personnels, séance libre.
- **Séance en cours** : séries (charge × répétitions), valeurs de la dernière fois, minuteur de repos automatique, cardio (durée, distance, allure calculée), notes.
- **Journal** : chaque séance devient un album (date, type, durée, exercices, performances, photos, notes), favoris.
- **Progrès** : 1RM estimé, charge max, volume, records, distances ; poids et mensurations avec courbes.
- **Photos** : photos de séance et de transformation (face, profils, dos, pose), galerie (chronologique, par mois, par séance, par type, favoris), étapes Début / J+30 / J+60 / J+90, comparaison avant/après avec curseur ou côte à côte.

## Confidentialité

- Les photos et les données sont enregistrées **uniquement sur l'appareil** (stockage du navigateur). Rien n'est envoyé sur internet, ni sur GitHub.
- Espace photos verrouillable par code, et Face ID / Touch ID quand l'appareil le permet.
- Aucune publication ni partage automatique ; suppression définitive et enregistrement des photos possibles.
- Les photos ne sont jamais utilisées pour entraîner une IA.

## Code

- Source : `app-src/` (React, TypeScript, Tailwind CSS, Vite).
- Publication : `app-src/publish.sh` construit l'app et copie `index.html` + `assets/` à la racine, servie par GitHub Pages.
