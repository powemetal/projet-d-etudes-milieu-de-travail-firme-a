"use client"

// Remplace le layout racine quand celui-ci plante (error.tsx ne couvre que ses enfants).
export default function ErreurGlobale({ retry }: { error: unknown; retry: () => void }) {
  return (
    <html lang="fr">
      <body style={{ fontFamily: "system-ui, sans-serif", margin: 0, padding: "2.5rem 1rem" }}>
        <main style={{ maxWidth: "48rem", margin: "0 auto" }}>
          <h1 style={{ fontSize: "1.5rem", fontWeight: 700 }}>Une erreur est survenue</h1>
          <p role="alert" style={{ marginTop: "0.5rem", fontSize: "1.5em" }}>
            Le site n&apos;a pas pu être affiché. Réessayez dans un instant.
          </p>
          <button
            type="button"
            onClick={() => retry()}
            style={{ marginTop: "1rem", padding: "0.5rem 1rem", cursor: "pointer" }}
          >
            Réessayer
          </button>
        </main>
      </body>
    </html>
  )
}
