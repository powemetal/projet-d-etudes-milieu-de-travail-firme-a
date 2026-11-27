// Nouvelles affichées sur la page d'accueil.
// Données statiques pour l'instant; à remplacer par une source PostgreSQL plus tard.

export type Nouvelle = {
  id: string;
  titre: string;
  paragraphes: string[];
};

export const nouvelles: Nouvelle[] = [
  {
    id: "nouveaux-cours-enfants-janvier",
    titre: "Nouveaux cours pour enfants en janvier!",
    paragraphes: [
      "Le studio est super heureux d’annoncer qu’un groupe supplémentaire pour les 8-12 ans a été débloqué pour la session de janvier!",
      "Nous sommes ravis de l’engouement qu’ont vos enfants pour les cours d’Eddine et Lilia!",
      "Ne manquez pas les inscriptions pour ce nouveau cours dès le 15 décembre!",
    ],
  },
  {
    id: "bonne-retraite-antonio",
    titre: "Bonne retraite!",
    paragraphes: [
      "Aujourd’hui marque le dernier jour d’enseignement d’Antonio, notre prof de claquettes ici au studio.",
      "Nous lui souhaitons une belle retraite, il peut partir en paix sachant qu’il a marqué des générations de petits danseurs.",
      "Au revoir Antonio! *clac* *clac* *clac*",
    ],
  },
];
