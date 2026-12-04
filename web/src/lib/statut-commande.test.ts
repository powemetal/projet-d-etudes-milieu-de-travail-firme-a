import { describe, expect, it } from "vitest"
import {
  STATUTS_COMMANDE_HISTORIQUE,
  libelleStatutCommande,
  libelleStatutPaiement,
} from "./statut-commande"

describe("statuts de commande (#74)", () => {
  it("n'affiche dans l'historique que les commandes payées ou en paiement", () => {
    expect(STATUTS_COMMANDE_HISTORIQUE).toEqual(["PAYEE", "EN_COURS_VERSEMENTS", "EN_RETARD", "REMBOURSEE"])
  })

  it("traduit les statuts en français", () => {
    expect(libelleStatutCommande("EN_RETARD")).toBe("Paiement en retard")
    expect(libelleStatutCommande("EN_COURS_VERSEMENTS")).toBe("Versements en cours")
    expect(libelleStatutPaiement("ECHOUE")).toBe("Refusé")
    expect(libelleStatutPaiement("EN_ATTENTE")).toBe("À venir")
  })
})
