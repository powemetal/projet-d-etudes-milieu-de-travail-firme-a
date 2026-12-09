"use client";

import { useActionState, useId } from "react";
import { classeChamp } from "@/components/styles-cartes";
import { formaterMontant } from "@/lib/catalogue";
import { soumettreDemandeRemboursement, type EtatDemandeRemboursement } from "./actions";

// US-11 (#76) : formulaire de demande de remboursement d'une inscription.
// Le montant affiché est une estimation; le serveur le recalcule (RM-07, RM-09).
export default function FormulaireRemboursement({
  inscriptionId,
  taux,
  montantCents,
  classeBouton,
}: {
  inscriptionId: number;
  taux: number;
  montantCents: number;
  classeBouton: string;
}) {
  const id = useId();
  const [etat, action, enCours] = useActionState<EtatDemandeRemboursement, FormData>(
    soumettreDemandeRemboursement,
    {},
  );

  return (
    <details className="mt-2">
      <summary className="cursor-pointer underline">Demander un remboursement</summary>
      <form action={action} noValidate className="mt-3 flex flex-col gap-3">
        <input type="hidden" name="inscriptionId" value={inscriptionId} />
        <p>
          Montant estimé : <strong>{formaterMontant(montantCents)}</strong> ({taux} % du montant payé)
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
