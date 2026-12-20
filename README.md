# Ma journée

Planificateur de journée en **React Native (CLI, sans Expo)**, adapté de l'artefact web « Ma journée ».

On note ce qu'on doit faire aujourd'hui, avec une heure et une catégorie, puis on active l'interrupteur de chaque activité quand elle est faite.

## Fonctionnalités

- Activités du jour rangées par Matin / Après-midi / Soir / Dans la journée
- Catégories : Travail, Démarches, Sport, Révisions, Maison, Perso
- Interrupteur « fait », avec l'heure à laquelle l'activité a été faite
- Barre de progression et mascotte réveil animée
- Ajout rapide, modification, suppression avec « Annuler »
- Activités récurrentes (« Tous les jours »)
- « Reporter à demain » pour ce qui n'est pas fait
- Vue « Ma semaine » et « Bilan du jour »
- Données enregistrées sur l'appareil (AsyncStorage)

## Structure

```
App.tsx            point d'entrée (réexporte src/App)
src/App.tsx        écran principal et logique
src/data.ts        types, catégories, dates, stockage
src/graphics.tsx   icônes SVG, mascotte, dégradés
assets/icon.svg    source de l'icône de l'application
```

## Lancer l'application

Prérequis : [environnement React Native](https://reactnative.dev/docs/set-up-your-environment) (Node ≥ 22.11, JDK 17, Android SDK, Xcode + CocoaPods pour iOS).

```sh
npm install
npm start            # Metro

# Android (émulateur ou téléphone branché)
npm run android

# iOS
cd ios && bundle install && bundle exec pod install && cd ..
npm run ios
```

## Icône

Les icônes Android (`android/app/src/main/res/mipmap-*`) et iOS (`ios/MaJournee/Images.xcassets/AppIcon.appiconset`) ont été générées à partir de `assets/icon.svg`.
