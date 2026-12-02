// Classes partagées des cartes mauves (maquettes v2 EspaceClient.png, GestionCoursAdmin.png).

// Carte mauve (titulaire, enfant, formulaire d'ajout).
export const classeCarte =
  "relative rounded-[var(--rayon-carte)] bg-gradient-to-b from-SP2 to-SP5 px-6 py-5 text-SP3 sm:px-8 sm:py-6"

// Bloc clair des cours, qui s'agrandit avec le nombre de cours.
export const classeBlocCours =
  "w-full rounded-[var(--rayon-bouton)] bg-SP3 px-4 py-2 texte-corps-taille text-SP1 md:max-w-3xl"

// Bouton clair (« Mettre à jour », « Enregistrer »).
export const classeBoutonClair =
  "rounded-[var(--rayon-bouton)] bg-SP3 px-5 py-3 texte-corps-taille font-extrabold italic text-SP1 transition-colors hover:text-SP2 disabled:cursor-wait disabled:opacity-60"

// Bouton d'annulation (rouge, maquette FormulaireCreationCours.png).
export const classeBoutonAnnuler =
  "rounded-[var(--rayon-bouton)] bg-red-800 px-5 py-3 texte-corps-taille font-extrabold italic text-red-100 transition-colors hover:bg-red-900"

// Zone de message d'erreur : affichée seulement quand il y a un message.
export const classeMessageErreur =
  "rounded-[var(--rayon-bouton)] bg-SP5 px-4 py-3 text-center text-[1.5em] font-bold text-SP3"

// Champs de formulaire sur fond mauve (maquette FormulaireCreationCours.png),
// arrondis comme les cartes.
export const classeLibelleChamp = "flex flex-col gap-2 texte-corps-taille font-extrabold italic text-SP3"
export const classeChamp =
  "w-full rounded-[var(--rayon-bouton)] bg-SP3 px-4 py-3 texte-corps-taille font-normal not-italic text-SP1 outline-none focus-visible:ring-4 focus-visible:ring-SP4 aria-[invalid=true]:ring-4 aria-[invalid=true]:ring-erreur"
export const classeErreurChamp = "text-[length:calc(var(--text-sm)*1.5)] font-bold not-italic text-red-200"
