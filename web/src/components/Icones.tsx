// Icônes pleines (fill="currentColor", grille 24 × 24), même style que celles
// de l'en-tête (panier, compte, clé). Décoratives : le texte voisin porte le sens.

type Props = { className?: string }

function Svg({ className = "h-5 w-5", children }: Props & { children: React.ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="currentColor"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      {children}
    </svg>
  )
}

export function IconeCourriel({ className }: Props) {
  return (
    <Svg className={className}>
      <path d="M3 4h18a1 1 0 0 1 1 1v.6l-10 6.25L2 5.6V5a1 1 0 0 1 1-1Zm-1 4v11a1 1 0 0 0 1 1h18a1 1 0 0 0 1-1V8l-9.47 5.92a1 1 0 0 1-1.06 0Z" />
    </Svg>
  )
}

export function IconeTelephone({ className }: Props) {
  return (
    <Svg className={className}>
      <path d="M6.6 2.1a1.5 1.5 0 0 1 1.75.62l2 3.1a1.5 1.5 0 0 1-.2 1.87L8.8 9.05a12.5 12.5 0 0 0 6.15 6.15l1.36-1.35a1.5 1.5 0 0 1 1.87-.2l3.1 2a1.5 1.5 0 0 1 .62 1.75l-.7 2.15A2.5 2.5 0 0 1 18.8 21.4 17 17 0 0 1 2.6 5.2a2.5 2.5 0 0 1 1.75-2.4Z" />
    </Svg>
  )
}

export function IconePersonne({ className }: Props) {
  return (
    <Svg className={className}>
      <circle cx="12" cy="7.5" r="4.5" />
      <path d="M3 20.5C3 16.4 7 13.5 12 13.5s9 2.9 9 7a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z" />
    </Svg>
  )
}

// Lien avec le titulaire (conjoint, parent…).
export function IconeLien({ className }: Props) {
  return (
    <Svg className={className}>
      <path d="M12 21.2l-1.45-1.3C5.4 15.25 2 12.2 2 8.45 2 5.4 4.4 3 7.45 3c1.75 0 3.4.8 4.55 2.1C13.15 3.8 14.8 3 16.55 3 19.6 3 22 5.4 22 8.45c0 3.75-3.4 6.8-8.55 11.45Z" />
    </Svg>
  )
}

// Groupe d'élèves (compteur d'inscrits des cartes de gestion des cours).
export function IconeGroupe({ className }: Props) {
  return (
    <Svg className={className}>
      <circle cx="8.5" cy="6.5" r="4" />
      <path d="M1 19.5c0-3.9 3.4-6.5 7.5-6.5s7.5 2.6 7.5 6.5a1 1 0 0 1-1 1H2a1 1 0 0 1-1-1Z" />
      <circle cx="17" cy="9" r="3.3" />
      <path d="M17.8 14.2c3 .4 5.2 2.4 5.2 5.3a1 1 0 0 1-1 1h-4.1c.07-.32.1-.65.1-1 0-2.1-.8-3.9-2.2-5.3h2Z" />
    </Svg>
  )
}
