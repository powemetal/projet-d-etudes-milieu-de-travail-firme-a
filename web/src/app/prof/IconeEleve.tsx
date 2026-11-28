// Pictogramme « personne » de la maquette (nombre d'élèves). Décoratif : le
// nombre est toujours annoncé en texte aux lecteurs d'écran.
export default function IconeEleve() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      aria-hidden="true"
      className="h-8 w-8"
    >
      <circle cx="12" cy="7.5" r="4" />
      <path d="M4 21a8 8 0 0 1 16 0Z" />
    </svg>
  );
}
