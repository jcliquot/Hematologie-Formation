# Hématologie Formation

Site de formation à la lecture des frottis sanguins : chaque cas clinique est relié à une lame physique, que l'apprenant lit au microscope en comptant au clavier.

## Lancer le site

Node 22 est nécessaire.

```bash
npm install
```

```bash
npm run dev
```

Comptes de démonstration (mot de passe `demo`) : `admin`, `camille`, `hugo`, `ines`, `thomas`.
`npm test` lance les tests, `npm run build` produit le site dans `dist/`.

## Contenu

| Administrateur | Apprenant |
| --- | --- |
| Création de cas : lame, clinique, valeurs et captures XN, corrigé, photos | Dossier, comptage, morphologie, conclusion, avec brouillon automatique |
| Relecture : commentaire, validation ou demande de refaire | Correction immédiate, puis avis du responsable |
| Suivi par apprenant, cellules mal reconnues, export CSV | Progression et cellules à retravailler |
| Comptes, groupes, parcours, attestations, atlas, valeurs usuelles | Parcours, attestations, atlas, compteur libre, touches personnalisables |

## Règles de correction

À faire valider par le responsable de formation (`src/domain/correction.ts`).

Il n'y a pas de note. L'apprenant voit ses écarts, et seul l'avis de l'administrateur valide un cas ou demande de le refaire.

- **Formule** : une cellule est conforme si son pourcentage est dans l'intervalle de confiance à 95 % (Clopper-Pearson, principe des tables de Rümke) autour de la référence, selon le nombre de cellules comptées. La référence est considérée comme exacte.
- **Érythroblastes** : comptés hors formule, pour 100 leucocytes, avec une tolérance de Poisson.
- **Morphologie** : anomalies reconnues, manquées et signalées à tort.
- **À montrer au biologiste** : la décision de l'apprenant est comparée à celle du corrigé. Une différence compte comme un écart.
- **Comparaison avec l'XN** : affichée à la fin du comptage, à titre indicatif. NEUT regroupe neutrophiles et granulocytes immatures, comme sur l'automate (`src/domain/comparaisonXn.ts`).
- **Erreur critique** : blastes, promyélocytes ou cellules lymphoïdes anormales manqués ou comptés à tort. Elle est signalée en tête de correction et dans les lectures à relire.
- La conclusion n'est pas notée automatiquement.

## Limites de cette version

**L'authentification est provisoire.** Tout est enregistré dans le navigateur (IndexedDB) : rien n'est partagé entre les postes, et une personne avisée peut lire les corrigés. Ne pas l'utiliser pour une évaluation réelle, ni y saisir de données de patients.

## Passer en ligne (Vercel + Supabase)

1. Créer un projet Supabase dans une région européenne et exécuter `supabase/schema.sql`. Les règles d'accès y sont vérifiées par `src/data/schema.test.ts`.
2. Désactiver l'inscription libre dans Supabase Auth, créer le premier compte et sa ligne `profils` avec le rôle `admin`.
3. Réécrire les fonctions de `src/data/repo.ts` avec le client Supabase. Les pages n'accèdent aux données que par ce fichier. `rendre`, `donnerAvis`, `marquerLu` et `enregistrerTouches` ont leur fonction SQL.
4. Placer les images dans un stockage privé. Celles du corrigé doivent suivre la même règle d'accès que la table `corriges`.
5. Créer les comptes depuis une fonction serveur : la clé `service_role` ne doit jamais se trouver dans le site.
6. Déployer sur Vercel (`npm run build`, dossier `dist`), puis reprendre les cas exportés depuis les réglages de la démo (prévoir la conversion des identifiants en UUID).

Les images et contextes doivent être anonymisés. Si des données de santé identifiables devaient être stockées, un hébergeur certifié HDS et l'avis du DPO seraient nécessaires.
