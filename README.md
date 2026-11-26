# Candy Casino — Grand Palais Royal 3D

Jeu vidéo 3D dans le navigateur (Three.js / WebGL + React + TypeScript) où vous incarnez le Baron des Bonbons à travers **10 salons thématiques reliés par 9 grands couloirs décorés** (`84m × 96m`), peuplés de **14 PNJ visiteurs**, avec **17 bornes de mini-jeux** et **10 coffres secrets remplis de bonbons** dissimulés dans les recoins du palais.

## Lancer le projet

```bash
npm install
npm run dev
```

Puis ouvrez `http://localhost:3000` dans votre navigateur.

## Comment jouer

- **Déplacement** : `ZQSD` / `WASD` ou **Flèches directionnelles** (relatif à la caméra)
- **Caméra** : Cliquer-glisser pour tourner/incliner, molette pour zoomer
- **Mini-carte** : Suivez votre position, les 10 salons, les 17 bornes et les 14 PNJ en haut à droite
- **Interagir** : Approchez-vous d'une borne ou d'un coffre secret et appuyez sur `E` (ou cliquez dessus)
- **Fermer / Pause** : `Échap` (`P` pour Pause, `M` pour le son)

## Les 10 Salons & 17 Mini-Jeux

1. **Salon Central** : Machine à Sous « Sucre d'Or », Roue « Caramel Royal », Dés Sucrés « Bonbon Dice », Praline « Memory Gourmand »
2. **Salon Royal · Ouest** : Blackjack « Praline 21 », Roulette « Velours Rubis »
3. **Salon Saphir · Nord-Ouest** : Plinko « Cascade Caramel »
4. **Salon Rubis · Sud-Ouest** : Démineur « Pralines Piégées »
5. **Salon Diamant · Est** : Coffres « Trésor Guimauve », Carte Royale « Plus ou Moins »
6. **Salon Topaze · Nord-Est** : Fusée « Sucre Spatial »
7. **Salon Améthyste · Sud-Est** : Duel « Rocher · Gaufre · Sucre »
8. **Salon Impérial · Nord** : Ticket « Poussière d'Or », Bonneteau « Cloches Caramel »
9. **Salon d'Or · Sanctuaire** : Tour Impériale « Escaliers d'Or »
10. **Salon Émeraude · Sud** : Loto Sucré « Keno Royal », Pièce d'Or « Pile ou Face »

## Coffres Secrets Cachés

**10 coffres dorés** sont dissimulés derrière les colonnes, lounges et recoins des salons (n'apparaissent pas sur la mini-carte). Ouvrez-les avec `E` pour remporter entre **+20 et +75 bonbons** !
