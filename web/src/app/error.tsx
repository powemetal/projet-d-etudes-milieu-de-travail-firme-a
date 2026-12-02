"use client"

export default function Erreur({ retry }: { error: unknown; retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-10">
      <h1 className="texte-titre-1 text-SP1">Une erreur est survenue</h1>
      <p role="alert" className="mt-2 text-[1.5em]">
        Cette page n&apos;a pas pu être affichée. Réessayez dans un instant.
      </p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-4 rounded bg-SP5 px-4 py-2 text-SP3 hover:text-SP4"
      >
        Réessayer
      </button>
    </div>
  )
}
