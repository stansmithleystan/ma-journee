# Ma journée

Planificateur de journée, adapté de l'artefact web « Ma journée », en deux versions :

- **Application mobile** en React Native avec Expo (SDK 58) — à la racine
- **Version web** en React (Vite), mobile first — dans [`web/`](web/)

Les deux partagent la même logique (`src/core.ts`).

**Version web en ligne :** https://stansmithleystan.github.io/ma-journee/ (déployée automatiquement sur GitHub Pages à chaque push sur `main`).

On note ce qu'on doit faire aujourd'hui, avec une heure et une catégorie, puis on active l'interrupteur de chaque activité quand elle est faite.

## Fonctionnalités

- Page de chargement de 3 secondes avec un homme qui court (animé), puis page de couverture (mascotte qui bascule en 3D, bouton « Commencer »)
- Activités du jour rangées par Matin / Après-midi / Soir / Dans la journée
- Catégories : Travail, Démarches, Sport, Révisions, Maison, Perso
- Interrupteur « fait », avec l'heure à laquelle l'activité a été faite
- Barre de progression et mascotte réveil animée
- Ajout rapide, modification, suppression avec « Annuler »
- Activités récurrentes (« Tous les jours »)
- « Reporter à demain » pour ce qui n'est pas fait
- Vue « Ma semaine » et « Bilan du jour »
- Calendrier (bouton « Aujourd'hui ») pour aller à n'importe quel jour, même lointain
- Rappels push (site / PWA) toutes les 2 heures, de 9h à 21h avec ce qu'il reste à faire
- Données enregistrées sur l'appareil (AsyncStorage)

## Structure

```
App.tsx            point d'entrée (réexporte src/App)
src/App.tsx        écran principal et logique
src/core.ts        logique commune (types, catégories, dates, jours)
src/data.ts        stockage mobile (AsyncStorage)
src/graphics.tsx   icônes SVG, mascotte, dégradés
src/intro.tsx      page de chargement et page de couverture
src/runner.tsx     animation du coureur
src/calendar.tsx   calendrier pour choisir un jour
assets/icon.svg    source de l'icône de l'application
assets/icon.png    icône et écran de démarrage (utilisés par app.json)
app.json           configuration Expo (nom, icône, identifiants iOS/Android)
web/               version web React (voir web/README.md)
firebase/          règles Firestore et Cloud Function des rappels push
```

## Lancer l'application

Prérequis : Node ≥ 22.11.

```sh
npm install
npm start            # serveur Expo : scanner le QR code avec l'app Expo Go
```

Pour compiler l'app native (Xcode ou Android Studio nécessaire) :

```sh
npm run ios          # génère ios/ puis lance sur le simulateur
npm run android      # génère android/ puis lance sur l'émulateur ou le téléphone
```

Les dossiers `ios/` et `android/` sont générés par Expo à partir de `app.json` (`npx expo prebuild`) et ne sont pas versionnés.

Autres commandes : `npm test`, `npm run lint`, `npx expo-doctor`.

## Icône

L'icône (`assets/icon.png`, tirée de `assets/icon.svg`) est déclarée dans `app.json` : Expo génère les icônes iOS et Android au moment du prebuild.

## Rappels push (version web)

Le bloc « Rappels » du site inscrit le téléphone (Firebase Cloud Messaging, collection Firestore `rappels`).
La Cloud Function planifiée `rappels` (`firebase/functions`, us-central1) envoie un signal toutes les 2 heures, de 9h à 21h, heure de Paris ;
le service worker (`web/public/sw.js`) affiche ce qui reste à faire à partir de la liste gardée sur l'appareil.
Sur iPhone, il faut d'abord ajouter le site à l'écran d'accueil (iOS 16.4 ou plus).

```sh
cd firebase
npx firebase-tools deploy --only functions,firestore:rules
```

## Version web

```sh
cd web
npm install
npm run dev
```
