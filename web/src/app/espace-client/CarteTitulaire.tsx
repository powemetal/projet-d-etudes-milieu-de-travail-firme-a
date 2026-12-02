import Link from "next/link"
import { IconeCourriel, IconeLien, IconePersonne, IconeTelephone } from "@/components/Icones"
import { classeBlocCours, classeBoutonClair, classeCarte } from "@/components/styles-cartes"

const NON_RENSEIGNE = "Non renseigné"

export type ContactUrgence = {
  nom: string | null
  telephone: string | null
  lien: string | null
}

type Props = {
  prenom: string
  nom: string
  email: string
  telephone: string | null
  contactUrgence: ContactUrgence
}

type Ligne = { libelle: string; valeur: string | null; Icone: typeof IconeCourriel }

function Coordonnees({ titre, lignes }: { titre: string; lignes: Ligne[] }) {
  return (
    <div>
      <h3 className="texte-corps-taille font-extrabold italic">{titre}</h3>
      <dl className="mt-1 flex flex-col gap-1 texte-corps-italique">
        {lignes.map(({ libelle, valeur, Icone }) => (
          <div key={libelle} className="flex items-center gap-3">
            <Icone className="h-5 w-5 text-SP4" />
            <dt className="sr-only">{libelle}</dt>
            <dd className="break-all">{valeur || NON_RENSEIGNE}</dd>
          </div>
        ))}
      </dl>
    </div>
  )
}

export default function CarteTitulaire({ prenom, nom, email, telephone, contactUrgence }: Props) {
  return (
    <article aria-labelledby="titre-titulaire" className={classeCarte}>
      <p className="texte-corps-italique">Titulaire du compte</p>
      <h2 id="titre-titulaire" className="texte-titre-2">
        {prenom} {nom}
      </h2>

      <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:max-w-4xl">
        <Coordonnees
          titre="Contact"
          lignes={[
            { libelle: "Courriel", valeur: email, Icone: IconeCourriel },
            { libelle: "Téléphone", valeur: telephone, Icone: IconeTelephone },
          ]}
        />
        <Coordonnees
          titre="Contact en cas d'urgence"
          lignes={[
            { libelle: "Nom", valeur: contactUrgence.nom, Icone: IconePersonne },
            { libelle: "Téléphone", valeur: contactUrgence.telephone, Icone: IconeTelephone },
            { libelle: "Lien avec le titulaire", valeur: contactUrgence.lien, Icone: IconeLien },
          ]}
        />
      </div>

      <div className="mt-6 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        {/* Le titulaire n'est pas un élève : il n'a jamais de cours. */}
        <p className={`${classeBlocCours} font-extrabold italic`}>Aucun cours</p>
        <Link href="/espace-client/coordonnees" className={`${classeBoutonClair} self-end text-center`}>
          Mettre à jour<span className="sr-only"> mes coordonnées</span>
        </Link>
      </div>
    </article>
  )
}
