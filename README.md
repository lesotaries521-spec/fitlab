# Fit Lab

Application d'entraînement, de nutrition et de suivi des pas, en ligne sur GitHub Pages :
**https://lesotaries521-spec.github.io/fitlab/**

## Sections

- **Aujourd'hui** : pas du jour, séances de la semaine, consommation du jour (calories, macros, Nutri-Score moyen), démarrage rapide d'une séance.
- **Entraînement** : séances types personnalisées (musculation et cardio), bibliothèque d'exercices, séance en cours avec minuteur de repos.
- **Lock in** : grille annuelle de régularité (vert = entraîné, rouge = manqué), série, jours actifs, régularité, dernières séances.
- **Nutrition** : calories restantes, macros, repas Déjeuner / Midi / Souper / Collations, Nutri-Score par aliment et moyennes (pondérées par les calories). Recherche dans les aliments courants et dans tous les produits d'Open Food Facts.
- **Pas** : saisie quotidienne (depuis l'app Santé), objectif, 7 derniers jours, statistiques.

## Données

- Tout est enregistré **sur l'appareil** (stockage du navigateur). Export / import dans Réglages.
- La recherche de produits envoie seulement le mot cherché à Open Food Facts (base collaborative ouverte).
- Une app web ne peut pas lire automatiquement les pas de l'app Santé : la saisie est manuelle.

## Code

- Source : `app-src/` (React, TypeScript, Tailwind CSS, Vite).
- Publication : `app-src/publish.sh` construit l'app et copie `index.html` + `assets/` à la racine.
