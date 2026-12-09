// #145 : hors de actions.ts, qui ne peut exporter que des fonctions ("use server").
// Le message rappelle la consigne affichée sous le champ du formulaire, y compris
// le cas d'une connexion par Google ou un autre service : l'adresse du compte est
// alors celle de ce service (revue de la PR #51).
export const MESSAGE_COMPTE_INTROUVABLE =
  "Aucun compte ne correspond à ce courriel. Le professeur doit d'abord créer son compte sur le site (bouton Connexion, comme un parent), puis vous pourrez entrer le courriel de ce compte. S'il se connecte avec Google ou un autre service, utilisez l'adresse de ce service."
