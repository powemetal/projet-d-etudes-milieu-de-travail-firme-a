# Journal d'usage de l'IA

| Date | Ticket | Outil | Usage | Vérification |
|---|---|---|---|---|
| 2026-11-26 | #35 | GitHub Copilot | Mise à jour du schéma Prisma, de la migration, du seed et de la documentation du schéma | Relecture, `prisma validate`, vérification des types du seed |
| 2026-11-26 | #36 | GitHub Copilot | Installation de Zod et Vitest, `src/lib/env.ts` et son test | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #37 | GitHub Copilot | Layout racine, entête, bandeau, pied de page et page d'accueil | Vérification visuelle (ordinateur et mobile), `npm run lint`, `npm run build` |
| 2026-11-26 | #79 | GitHub Copilot | Layout et navigation /admin, tableau de bord, client Prisma, garde d'accès temporaire | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #80 | GitHub Copilot | CRUD des salles (schéma Zod, Server Actions, pages admin) | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #81 | GitHub Copilot | Gestion des professeurs (nommer/retirer, Server Actions, page admin) | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #82 | GitHub Copilot | CRUD des cours (schéma Zod, RM-01, prix en cents, Server Actions, pages admin) | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #56 | GitHub Copilot | Calcul des places restantes (`places.ts`, `places.serveur.ts`), client Prisma et tests | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #57 | GitHub Copilot | Page catalogue `/cours` avec filtre par discipline et utilitaires de formatage | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #58 | GitHub Copilot | Installation de Clerk, ClerkProvider, proxy.ts, pages de connexion/inscription, boutons dans l'entête | `npm run lint`, `npm run build` |
| 2026-11-26 | #59 | GitHub Copilot | `obtenirCompteCourant()`, création du compte à la première connexion, formulaire de profil validé par Zod et tests | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #60 | GitHub Copilot | `exigerRole`, logique des rôles, page « Accès refusé », layout `/prof` et tests | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-26 | #57 | GitHub Copilot | Correctif page blanche /cours : gestion d'erreur, error.tsx, dépannage README | Reproduction en dev, `npm test`, `npm run lint` |
| 2026-11-26 | #57 | GitHub Copilot | Correctif migrations Prisma (BOM, 3 init redondantes), .gitattributes, README | PGlite (Postgres WASM) ; seed non validé sur vrai Postgres |
| 2026-11-26 | #57 | GitHub Copilot | Seed : client Prisma périmé, ajout postinstall prisma generate, config tolérante | migrate deploy + db seed + migrate diff sur vrai Postgres local (embedded-postgres) ; migrate reset non lancé (consentement utilisateur requis) |
| 2026-11-26 | Lien admin | GitHub Copilot | Lien « Administration » dans l'entête, visible pour le rôle ADMIN | `npm test`, `npm run lint`, `npm run build` |
| 2026-11-27 | #61 | Claude Code | Page /espace-client (carte détenteur du compte), coordonnées déplacées vers /espace-client/coordonnees, redirection /compte/profil, route protégée dans proxy.ts | `tsc`, `npm run lint`, `npm test`, `npm run build`, redirections vérifiées déconnecté ; parcours connecté à tester manuellement |
| 2026-11-27 | #62 | Claude Code (Claude Opus 5.5) | Profils élèves côté serveur : `Eleve.consentementLe` (migration `eleve_consentement`), validation Zod, `listerElevesDuCompte`, Server Actions ajouter/modifier/supprimer filtrées par compte | `npx vitest run` (dont test d'isolation entre parents), `npx tsc --noEmit`, `npm run lint`, `npm run build`, `prisma migrate dev` + `db seed` sur Neon, lecture réelle de `listerElevesDuCompte` |
| 2026-11-27 | #43 (#63, #65) | Claude Code | Actions serveur du panier, réservation transactionnelle au passage à la caisse (verrou FOR UPDATE, RM-01/02/08), `calculerFacture` (RM-03/11), places ignorant les paniers, tests | `npx vitest run`, `tsc --noEmit`, `npm run lint`, `npm run build`, test de concurrence `scripts/test-concurrence-caisse.ts` sur la base de test (5 itérations, échoue bien sans verrou) |
| 2026-11-27 | #104 | Claude Code (Claude Opus 5.5) | Page panier (lignes enfant/cours, retrait, vidage, récapitulatif de `facture`), passage à la caisse, page de confirmation en lecture seule (`lireCommandeReservee`), cours Jazz complet dans le seed | `npx vitest run` (dont `formaterHeureLocale`), `npx tsc --noEmit`, `npm run lint`, `npm run build`, `db seed` sur la branche Neon de l'agent B, parcours ajout → panier → caisse → confirmation exécuté sur la base avec les fonctions serveur; rendu des pages connecté non vérifié (session Clerk requise) |
