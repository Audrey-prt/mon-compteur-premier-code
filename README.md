# Mon Compteur Pro — Revamp v2.0

Revamp complet de `mon-compteur-premier-code` avec **Vite**, **TypeScript**, **CSS Glassmorphism / Néon**, **authentification locale**, **multi-compteurs**, **statistiques** et **tests Vitest**.

## Fonctionnalités

- **Stack moderne** : Vite 6, TypeScript strict, icônes `lucide`, confettis `canvas-confetti`, tests `vitest`.
- **Design Tryhard & 4 thèmes** : fond animé aurora + grille cyber, bordure conique néon animée (`@property --glow-angle`), effet spotlight au curseur, thèmes **Neon**, **Aurora**, **Sunset** et **Clair**.
- **Authentification & profils locaux** : inscription / connexion avec hachage SHA-256 salé (Web Crypto API), mode Invité 1 clic, et données isolées par utilisateur.
- **Compteurs avancés** : multi-compteurs, pas personnalisable (`1`, `5`, `10`, libre), objectifs avec barre de progression + confettis + sons synthétisés (Web Audio API), nombres négatifs optionnels, `Ctrl+Z` (annuler), historique horodaté, sparkline d'activité et export/import JSON.

## Démarrage rapide

```bash
npm install
npm run dev
```

## Scripts

- `npm run dev` — serveur de développement Vite
- `npm run build` — vérification TypeScript (`tsc --noEmit`) + build production
- `npm test` — exécution des tests unitaires Vitest
