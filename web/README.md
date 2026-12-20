# Ma journée — version web

Version web (React + Vite + TypeScript), pensée **mobile first**, de l'application « Ma journée ».
Elle partage sa logique avec l'app React Native via `../src/core.ts`.
Les données sont enregistrées dans le navigateur (localStorage).

Au lancement : page de chargement de 3 secondes (un homme qui court, `src/intro.tsx`), puis page de couverture avec le bouton « Commencer ».

```sh
npm install
npm run dev       # http://localhost:5173 (et sur le réseau local pour tester sur téléphone)
npm run build     # génère dist/
npm run preview
```

Elle peut être ajoutée à l'écran d'accueil du téléphone (manifeste et icônes inclus).
