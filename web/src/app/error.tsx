"use client"

export default function Erreur({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="text-2xl font-bold text-marque">Une erreur est survenue</h1>
      <p role="alert" className="mt-2">
        Cette page n&apos;a pas pu être affichée. Réessayez dans un instant.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded bg-marque px-4 py-2 text-white hover:bg-marque-fonce"
      >
        Réessayer
      </button>
    </div>
  )
}
