"use client";

import { useActionState, useId } from "react";
import { classeChamp } from "@/components/styles-cartes";
import { formaterMontant } from "@/lib/catalogue";
import { soumettreDemandeAnnulation, type EtatDemandeRemboursement } from "./actions";

// #146 (RM-06) : demande d'annulation des versements restants. Le montant
// affiché est une estimation (RM-07); le serveur le recalcule (RM-09).
export default function FormulaireAnnulationVersements({
  commandeId,
  montantCents,
  classeBouton,
}: {
  commandeId: number;
  montantCents: number;
  classeBouton: string;
}) {
  const id = useId();
  const [etat, action, enCours] = useActionState<EtatDemandeRemboursement, FormData>(
    soumettreDemandeAnnulation,
    {},
  );

  return (
    <details className="mt-4">
      <summary className="cursor-pointer underline">Demander l&apos;annulation de mes versements</summary>
      <form action={action} noValidate className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="commandeId" value={commandeId} />
        <p>
          Remboursement estimé : <strong>{formaterMontant(montantCents)}</strong> (selon la politique de
          remboursement, sur les versements déjà payés). Vos versements continuent tant qu&apos;un
          administrateur n&apos;a pas traité la demande.
        </p>
        <label htmlFor={`${id}-motif`} className="font-bold">
          Motif de la demande
        </label>
        <p id={`${id}-aide`}>N&apos;inscrivez pas d&apos;informations médicales.</p>
        <textarea
          id={`${id}-motif`}
          name="motif"
          required
          minLength={5}
          maxLength={500}
          rows={3}
          aria-describedby={etat.erreur ? `${id}-aide ${id}-erreur` : `${id}-aide`}
          aria-invalid={etat.erreur ? true : undefined}
          className={`${classeChamp} border-2 border-SP5`}
        />
        {etat.erreur && (
          <p id={`${id}-erreur`} role="alert" className="font-bold text-red-700">
            {etat.erreur}
          </p>
        )}
        {etat.succes && <p role="status">{etat.succes}</p>}
        <button type="submit" disabled={enCours} className={`${classeBouton} self-start`}>
          {enCours ? "Un instant…" : "Envoyer la demande"}
        </button>
      </form>
    </details>
  );
}
