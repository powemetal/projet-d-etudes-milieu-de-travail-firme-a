import Link from "next/link";

export default function Accueil() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <div className="grid overflow-hidden rounded-lg border border-accent md:grid-cols-2">
        <section
          aria-labelledby="titre-nouvelles"
          className="bg-marque-fonce p-8 text-white md:min-h-96"
        >
          <h1 id="titre-nouvelles" className="text-2xl font-bold">
            Nouvelles
          </h1>
          <p className="mt-4">
            Bienvenue au Studio Pirouette ! Les inscriptions à la session
            d&apos;hiver ouvrent le 15 décembre.
          </p>
        </section>
        <div
          role="img"
          aria-label="Photo d'un cours de danse (à venir)"
          className="flex min-h-56 items-center justify-center bg-accent p-8 text-center text-marque-fonce md:min-h-96"
        >
          Photo cours de danse
        </div>
      </div>

      <div className="mt-6 flex md:justify-end">
        <Link
          href="/cours"
          className="w-full rounded bg-marque px-6 py-3 text-center font-semibold text-white hover:bg-marque-fonce md:w-auto"
        >
          Accéder aux cours
        </Link>
      </div>
    </div>
  );
}
